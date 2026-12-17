import { useTrainingData } from '../../providers/TrainingProvider.jsx';
import { useState, useEffect } from 'react';
import { api } from '../../lib/api.js';
import { dateKey } from '../../lib/dates.js';
import { confirmAction } from '../../components/ConfirmHost.jsx';
import { futurePlan } from '../dashboard/homeData.js';
import { toggleExercise } from './checklist.js';
import { activityQueue, workoutFinished } from './activityQueue.js';
import {
  emptyTimer,
  timerForEntry,
  cacheTimer,
  startTimer,
  stopTimer,
  timerMinutes,
  timerKey,
} from './workoutTimer.js';

// The provider owns saved records. The active session also holds unsaved notes and timer changes.
export function useSession({ page, setPage, selectScheduleDate }) {
  const {
    username,
    isBusy,
    runTrainingAction,
    refreshTrainingData,
    clearTrainingError,
    sessions,
    setSessions,
    assessments,
    setAssessments,
  } = useTrainingData();
  const [pendingCheckIn, setPendingCheckIn] = useState(null);
  const [ratingOpen, setRatingOpen] = useState(false);
  const [climbLogMode, setClimbLogMode] = useState(false);
  const [origin, setOrigin] = useState('overview');
  const [activeSession, setActiveSession] = useState(null);
  const [assessmentDraft, setAssessmentDraft] = useState(null);
  const [undoable, setUndoable] = useState(false);
  const [sessionAwaitingLocation, setSessionAwaitingLocation] = useState(null);
  const [workoutId, setWorkoutId] = useState(null);
  const [handoff, setHandoff] = useState(null);
  const [completedSessionId, setCompletedSessionId] = useState(null);
  useEffect(() => {
    if (page === 'overview' && completedSessionId !== null) {
      const timeout = setTimeout(() => setCompletedSessionId(null), 1500);
      return () => clearTimeout(timeout);
    }
  }, [page, completedSessionId]);

  function updateTimer(timer) {
    setActiveSession((current) => ({ ...current, timer }));
  }

  function updateNotes(notes) {
    setActiveSession((current) => ({ ...current, notes }));
  }

  const isSessionInProgress = page === 'session' && activeSession?.status === 'in_progress';
  const currentWorkout =
    isSessionInProgress &&
    activeSession.workouts?.find(
      (workout) => workout.id === workoutId && !workout.dropped && workout.exercises.length,
    );
  const visibleResults = currentWorkout
    ? activeSession.results.filter(
        (_, exerciseIndex) =>
          activeSession.exercises[exerciseIndex]?.workout_id === currentWorkout.id,
      )
    : (activeSession?.results ?? []);
  const checkedCount = visibleResults.filter((row) => row.done).length;
  const currentKey = currentWorkout
    ? 'workout-' + currentWorkout.id
    : 'session-' + activeSession?.id;
  const upcoming = isSessionInProgress
    ? activityQueue(sessions, assessments, activeSession.date, currentKey)
    : [];
  const queue =
    page === 'queue' && handoff
      ? activityQueue(sessions, assessments, handoff.date, handoff.afterKey)
      : [];
  function backToOrigin() {
    setPage(origin);
    clearTrainingError();
    setClimbLogMode(false);
  }
  function openUnplannedSession(saved) {
    setUndoable(false);
    setOrigin('overview');
    setSessions((items) => [...items, saved]);
    cacheTimer(username, saved.id, saved.timer);
    setWorkoutId(activityQueue([saved], [], saved.date)[0]?.workout?.id ?? null);
    setActiveSession({ ...saved, actual_minutes: '' });
    setPage('session');
  }
  function openClimbLog(mode) {
    clearTrainingError();
    setClimbLogMode(mode);
  }

  function saveClimbs(climbs, info) {
    return runTrainingAction(async () => {
      const payload = { climbs, ...info };
      if (activeSession.status === 'in_progress') payload.timer = activeSession.timer;

      const saved = await api(`sessions/${activeSession.id}/`, 'PATCH', payload);
      // Keep unsaved notes and the running clock when only the log changed.
      setActiveSession((current) => (info ? saved : { ...current, climbs: saved.climbs }));
      setSessions((items) => items.map((item) => (item.id === saved.id ? saved : item)));
      setClimbLogMode(false);
    });
  }
  function openAssessment(record) {
    setAssessmentDraft(record);
    clearTrainingError();
  }

  // Use the saved response here. React won't apply the state updates until the next render.
  function advance(date, afterKey, nextSessions, nextAssessments) {
    if (!activityQueue(nextSessions, nextAssessments, date, afterKey).length) return false;
    if (page === 'calendar' || page === 'overview') setOrigin(page);
    setHandoff({ date, afterKey });
    setPage('queue');
    window.scrollTo(0, 0);
    return true;
  }

  // Assessments collect results directly. Timed items share the same start path as Home.
  function startQueued(item) {
    if (item.kind === 'assessment') {
      openAssessment({ ...item.record, status: 'completed' });
    } else {
      return beginSession(item.record, { workoutId: item.workout?.id });
    }
  }

  async function assessmentChanged(saved) {
    const previous = assessments.find((row) => row.id === saved?.id);
    if (previous?.status !== 'planned' || saved?.status !== 'completed')
      return refreshTrainingData();
    const updated = assessments.map((row) => (row.id === saved.id ? saved : row));
    setAssessments(updated);
    const queued = advance(saved.date, 'assessment-' + saved.id, sessions, updated);
    if (!queued && page === 'queue') backToOrigin();
  }

  // Location and health prompts happen before timing. A queued start keeps the original return page.
  async function beginSession(
    session,
    { checkInDone = false, setup, workoutId: requestedId } = {},
  ) {
    await runTrainingAction(async () => {
      const date = dateKey(new Date());
      if (futurePlan(session, date))
        throw new Error(
          'This session is scheduled for ' + session.date + '. Move it to today to begin.',
        );
      if (
        session.kind === 'climbing' &&
        session.status === 'planned' &&
        !session.climbing_location &&
        !setup
      ) {
        setSessionAwaitingLocation(session);
        return;
      }
      if (!checkInDone && session.status === 'planned' && session.kind !== 'climbing') {
        const check = await api(`sessions/${session.id}/check-in/?date=${date}`);
        if (check.due) {
          setPendingCheckIn({ session, requestedId, ...check });
          return;
        }
      }
      const timer = timerForEntry(session, username, page === 'queue');
      setUndoable(false);
      const next =
        session.status !== 'completed'
          ? await api(`sessions/${session.id}/`, 'PATCH', {
              ...setup,
              status: 'in_progress',
              timer,
            })
          : session;
      if (session.status !== 'completed') cacheTimer(username, session.id, timer);
      setSessions((items) => items.map((item) => (item.id === next.id ? next : item)));
      setActiveSession({
        ...next,
        timer,
        results: next.exercises.map((_, exerciseIndex) => ({
          done: false,
          actual: '',
          ...next.results[exerciseIndex],
        })),
        actual_minutes: next.actual_minutes ?? '',
      });
      setSessionAwaitingLocation(null);
      const first = activityQueue([next], [], next.date)[0];
      setWorkoutId(requestedId ?? first?.workout?.id ?? null);
      if (page !== 'queue') setOrigin(page);
      window.scrollTo(0, 0);
      setPage('session');
    });
  }
  async function abortSession(session) {
    if (
      isBusy ||
      !(await confirmAction(
        session.unplanned
          ? 'Cancel this unplanned session? Its time and logged results will be removed.'
          : 'Abort this session? It will return to planned on the same day. Its recorded time and exercise results will be cleared.',
      ))
    )
      return;
    await runTrainingAction(async () => {
      const saved = await api(`sessions/${session.id}/abort/`, 'POST', {});
      if (saved) {
        cacheTimer(username, session.id, { ...emptyTimer(), ...saved.timer });
        setSessions((items) => items.map((item) => (item.id === saved.id ? saved : item)));
      } else {
        try {
          localStorage.removeItem(timerKey(username, session.id));
        } catch {}
        setSessions((items) => items.filter((item) => item.id !== session.id));
      }
      setActiveSession(null);
      backToOrigin();
      await refreshTrainingData();
    });
  }
  async function deleteSession(session) {
    const message = `Delete "${session.name}" on ${session.date}?${session.status !== 'planned' ? ' Its logged results will also be deleted.' : ''} This cannot be undone.`;
    if (isBusy || !(await confirmAction(message))) return;
    await runTrainingAction(async () => {
      await api(`sessions/${session.id}/`, 'DELETE');
      setSessions((items) => items.filter((record) => record.id !== session.id));
      try {
        localStorage.removeItem(timerKey(username, session.id));
      } catch {}
      if (activeSession?.id === session.id) {
        setActiveSession(null);
        if (page === 'session') {
          selectScheduleDate(session.date);
          backToOrigin();
        }
      }
      await refreshTrainingData();
    });
  }
  function updateResult(exerciseIndex, field, value) {
    setActiveSession((current) => ({
      ...current,
      results: current.results.map((result, index) =>
        index === exerciseIndex ? { ...result, [field]: value } : result,
      ),
    }));
  }

  function checkExercise(index) {
    if (isBusy) return;
    const { results, timer, finish } = toggleExercise(activeSession, index);
    const checkedBlock = workoutFinished({ ...activeSession, results }, currentWorkout);
    const correcting =
      activeSession.status === 'completed' || workoutFinished(activeSession, currentWorkout);
    const updatedTimer =
      finish || checkedBlock ? stopTimer(timer) : correcting ? startTimer(timer) : timer;
    saveSession({ results, timer: updatedTimer });
  }
  const canFinishWorkout =
    isSessionInProgress &&
    (activeSession.results.every((row) => row.done) ||
      workoutFinished(activeSession, currentWorkout));

  function finishWorkout() {
    if (!canFinishWorkout) return;
    if (activeSession.results.every((row) => row.done)) return requestRating();
    // Sibling workouts share a record. Pause it until the next Start.
    return saveSession({ timer: stopTimer(activeSession.timer), finishBlock: true });
  }

  // Stop the session before opening RPE so time spent filling out the form is excluded.
  async function requestRating() {
    const results = activeSession.results;
    const timer = stopTimer(activeSession.timer);
    clearTrainingError();
    cacheTimer(username, activeSession.id, timer);
    setActiveSession((current) => ({ ...current, results, timer }));
    if (!(await saveSession({ results, timer }))) return;

    if (activeSession.kind === 'climbing' && !activeSession.climbs.length) {
      setClimbLogMode('finish');
    } else {
      setRatingOpen(true);
    }
  }

  // A block can finish while its parent training record stays open for later workouts.
  async function saveSession({
    finish = false,
    finishBlock = false,
    results = activeSession.results,
    timer = activeSession.timer,
    climbs,
    effort,
  } = {}) {
    return runTrainingAction(async () => {
      if (finish && (!Number.isInteger(effort) || effort < 1 || effort > 10))
        throw new Error('Enter an RPE from 1 to 10.');
      const minutes =
        timer.started_at == null
          ? Number(activeSession.actual_minutes) || null
          : (timerMinutes(timer) ?? (finish ? 1 : null));
      if (minutes > 1440)
        throw new Error(
          'Workout timer exceeds 24 hours. Pause the timer and use Adjust time to correct the duration.',
        );
      const saved = await api(`sessions/${activeSession.id}/`, 'PATCH', {
        results,
        actual_minutes: minutes,
        timer,
        ...(finish ? { effort } : {}),
        notes: activeSession.notes,
        ...(climbs !== undefined ? { climbs } : {}),
        status: finish ? 'completed' : 'in_progress',
      });
      cacheTimer(username, activeSession.id, timer);
      setActiveSession({
        ...saved,
        timer,
      });
      const updated = sessions.map((row) => (row.id === saved.id ? saved : row));
      setSessions(updated);
      if (!finish && saved.id === completedSessionId) setCompletedSessionId(null);
      if (finishBlock) advance(saved.date, currentKey, updated, assessments);
      if (finish) {
        if (activeSession.status !== 'completed') setCompletedSessionId(saved.id);
        setRatingOpen(false);
        setClimbLogMode(false);
        selectScheduleDate(saved.date);
        if (advance(saved.date, currentKey, updated, assessments)) return;
        if (activeSession.kind === 'climbing') backToOrigin();
        else setUndoable(true);
      }
    });
  }
  async function deleteExercise(session, index) {
    if (
      isBusy ||
      !(await confirmAction(
        `Drop "${session.exercises[index].name}" from this session? Any result for this exercise will be removed.`,
      ))
    )
      return;
    await runTrainingAction(async () => {
      const isActive = page === 'session' && activeSession?.id === session.id;
      const saved = await api(`sessions/${session.id}/`, 'PATCH', {
        delete_exercise: index,
        ...(isActive
          ? {
              results: activeSession.results,
              timer: activeSession.timer,
            }
          : {}),
      });
      if (isActive) {
        const timer = saved.timer;
        cacheTimer(username, saved.id, timer);
        setActiveSession((current) => ({ ...current, ...saved, timer }));
      }
      await refreshTrainingData();
    });
  }
  async function editSessionWorkouts(session, change) {
    if (isBusy) return;
    if (change.operation === 'drop') {
      const name = session.workouts.find((workout) => workout.id === change.id)?.name || 'workout';
      if (
        !(await confirmAction(
          `Drop “${name}” from ${session.date}? Recorded results will be kept.`,
        ))
      )
        return;
    }
    return runTrainingAction(async () => {
      const isActive = page === 'session' && activeSession?.id === session.id;
      const droppingCurrent =
        isActive && change.operation === 'drop' && change.id === currentWorkout?.id;
      if (isActive)
        await api(`sessions/${session.id}/`, 'PATCH', {
          results: activeSession.results,
          timer: droppingCurrent ? stopTimer(activeSession.timer) : activeSession.timer,
          notes: activeSession.notes,
        });
      const saved = await api(`sessions/${session.id}/workouts/`, 'POST', change);
      if (isActive) {
        const timer = saved.timer;
        cacheTimer(username, saved.id, timer);
        setActiveSession((current) => ({
          ...saved,
          timer,
          actual_minutes: current.actual_minutes,
          effort: current.effort,
        }));
        if (droppingCurrent) {
          const updated = sessions.map((row) => (row.id === saved.id ? saved : row));
          advance(saved.date, currentKey, updated, assessments);
        }
      }
      await refreshTrainingData();
    });
  }
  async function editSession(session, changes) {
    return runTrainingAction(async () => {
      await api(`sessions/${session.id}/`, 'PATCH', changes);
      await refreshTrainingData();
    });
  }
  const reorderExercises = (session, order) =>
    runTrainingAction(async () => {
      await api(`sessions/${session.id}/`, 'PATCH', {
        exercise_order: order,
      });
      await refreshTrainingData();
    });

  return {
    activeSession,
    completedSessionId,
    openUnplannedSession,
    beginSession,
    deleteSession,
    editSession,
    editSessionWorkouts,
    deleteExercise,
    reorderExercises,
    openAssessment,
    assessmentDraft,
    closeAssessment: () => setAssessmentDraft(null),
    assessmentChanged,
    sessionAwaitingLocation,
    cancelLocationSelection: () => {
      clearTrainingError();
      setSessionAwaitingLocation(null);
    },
    pendingCheckIn,
    closeCheckIn: () => setPendingCheckIn(null),
    continueCheckIn: () => {
      setPendingCheckIn(null);
      return beginSession(pendingCheckIn.session, {
        checkInDone: true,
        workoutId: pendingCheckIn.requestedId,
      });
    },
    origin,
    queue,
    upcoming,
    currentWorkout,
    visibleResults,
    checkedCount,
    undoable,
    backToOrigin,
    startQueued,
    abortSession,
    updateTimer,
    updateNotes,
    updateResult,
    checkExercise,
    canFinishWorkout,
    finishWorkout,
    requestRating,
    saveProgress: () => saveSession(),
    complete: (effort, climbs) => saveSession({ finish: true, effort, climbs }),
    ratingOpen,
    closeRating: () => setRatingOpen(false),
    climbLogMode,
    openClimbLog,
    closeClimbLog: () => setClimbLogMode(false),
    saveClimbs,
  };
}
