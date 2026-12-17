import { ChooseMedium } from '../features/sessions/ClimbingPlanForm.jsx';
import { previousClimbs } from '../features/sessions/climbingScopes.js';
import { FinishSession } from '../features/sessions/SessionEffort.jsx';
import { GoalDialog, DayGoals } from '../features/calendar/Goals.jsx';
import { goalsOn } from '../features/calendar/goals.js';
import { ScheduleMenu } from '../features/calendar/ScheduleMenu.jsx';
import { toggleExercise } from '../features/sessions/checklist.js';
import { sessionActivityTitle, futurePlan } from '../features/dashboard/homeData.js';
import { Profile } from '../features/profile/Profile.jsx';
import { HomeCheckIn } from '../features/health/HomeCheckIn.jsx';
import { DayPlanner, UnplannedSession } from '../features/calendar/DayPlanner.jsx';
import { HealthCheck, HealthCheckPrompt } from '../features/health/HealthCheck.jsx';
import { ClimbingCompletion } from '../features/sessions/ClimbingCompletion.jsx';
import {
  ClimbList,
  ClimbingDetails,
  climbingLabel,
} from '../features/sessions/ClimbingSession.jsx';
import { AppNavigation } from './AppNavigation.jsx';
import { inCycle } from '../features/dashboard/dashboardData.js';

import { AppAlert } from '../components/app-ui.jsx';
import { confirmAction } from '../components/ConfirmHost.jsx';
import {
  AppLabel,
  AppInput,
  AppButton,
  AppSelect,
  AppProgress,
  AppCard,
  AppTextarea,
} from '../components/app-ui.jsx';
import React, { useState, useEffect } from 'react';
import { api } from '../lib/api.js';
import { HomeDashboard } from '../features/dashboard/HomeDashboard.jsx';
import { AssessmentDialog } from '../features/assessments/AssessmentDialog.jsx';
import { WorkoutTimer } from '../features/sessions/WorkoutTimer.jsx';
import { dayCompleted } from '../features/calendar/dayOrder.js';
import { DayActivities } from '../features/calendar/DayActivities.jsx';
import { activityQueue, workoutFinished } from '../features/sessions/activityQueue.js';
import { UpNext } from '../features/sessions/UpNext.jsx';
import { ExerciseFlow } from '../features/sessions/ExerciseFlow.jsx';
import {
  emptyTimer,
  readTimer,
  cacheTimer,
  startTimer,
  stopTimer,
  timerMinutes,
  timerKey,
} from '../features/sessions/workoutTimer.js';
import { WorkoutBuilder } from '../features/workouts/WorkoutBuilder.jsx';
import { TrainingCalendar } from '../features/calendar/TrainingCalendar.jsx';

import { BlockManager } from '../features/calendar/BlockManager.jsx';
import { blocksOnDate, blockColor } from '../features/calendar/calendarBlocks.js';
const dateKey = (d) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

const longDate = (k) =>
  new Date(k + 'T12:00:00').toLocaleDateString(undefined, {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  });
export default function App() {
  // Use local dates so the current training day changes at midnight, including after sleep.
  const [today, setToday] = useState(() => dateKey(new Date()));
  useEffect(() => {
    let wake;
    function updateDay() {
      const now = new Date();
      setToday(dateKey(now));
      clearTimeout(wake);
      wake = setTimeout(
        updateDay,
        new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1) - now,
      );
    }
    updateDay();
    window.addEventListener('focus', updateDay);
    document.addEventListener('visibilitychange', updateDay);
    return () => {
      clearTimeout(wake);
      window.removeEventListener('focus', updateDay);
      document.removeEventListener('visibilitychange', updateDay);
    };
  }, []);
  const [pendingCheckIn, setPendingCheckIn] = useState(null);
  const [ratingOpen, setRatingOpen] = useState(false);
  const [climbLogMode, setClimbLogMode] = useState(false);
  const [unplanned, setUnplanned] = useState(false);
  const [origin, setOrigin] = useState('overview');
  function backToOrigin() {
    setPage(origin);
    setError('');
    setClimbLogMode(false);
  }
  function openUnplanned(saved) {
    setUndoable(false);
    setOrigin('overview');
    setUnplanned(false);
    setSessions((items) => [...items, saved]);
    cacheTimer(user, saved.id, saved.timer);
    setWorkoutId(activityQueue([saved], [], saved.date)[0]?.workout?.id ?? null);
    setActive({ ...saved, actual_minutes: '' });
    setPage('session');
  }
  function openClimbLog(mode) {
    setError('');
    setClimbLogMode(mode);
  }

  function saveClimbs(climbs, info) {
    return run(async () => {
      const payload = { climbs, ...info };
      if (active.status === 'in_progress') payload.timer = active.timer;

      const saved = await api(`sessions/${active.id}/`, 'PATCH', payload);
      // Keep unsaved notes and the running clock when only the log changed.
      setActive((current) => (info ? saved : { ...current, climbs: saved.climbs }));
      setSessions((items) => items.map((item) => (item.id === saved.id ? saved : item)));
      setClimbLogMode(false);
    });
  }
  const [user, setUser] = useState(undefined),
    [page, setPage] = useState('overview'),
    [error, setError] = useState(''),
    [busy, setBusy] = useState(false);
  const [completedId, setCompletedId] = useState(null);
  useEffect(() => {
    if (page === 'overview' && completedId !== null) {
      const timeout = setTimeout(() => setCompletedId(null), 1500);
      return () => clearTimeout(timeout);
    }
  }, [page, completedId]);
  const [workouts, setWorkouts] = useState([]),
    [sessions, setSessions] = useState([]),
    [cycles, setCycles] = useState([]),
    [cycleId, setCycleId] = useState('');
  const [month, setMonth] = useState(new Date(new Date().getFullYear(), new Date().getMonth(), 1)),
    [selected, setSelected] = useState(null),
    [active, setActive] = useState(null);
  const [register, setRegister] = useState(false),
    [signupCodeRequired, setSignupCodeRequired] = useState(false);
  const [assessments, setAssessments] = useState([]),
    [assessmentDraft, setAssessmentDraft] = useState(null);
  const [mobileDetail, setMobileDetail] = useState(false);
  const [calendarView, setCalendarView] = useState('month');
  const [goals, setGoals] = useState([]),
    [goalDraft, setGoalDraft] = useState(null);
  const sortedGoals = goals.slice().sort((a, b) => a.date.localeCompare(b.date) || a.id - b.id);
  function saveGoal(saved, id) {
    setGoals((rows) => [...rows.filter((row) => row.id !== id), ...(saved ? [saved] : [])]);
    setGoalDraft(null);
    if (saved && page === 'calendar') {
      setSelected(saved.date);
      setMonth(new Date(saved.date + 'T12:00:00'));
      changeView('month');
      setMobileDetail(true);
    }
  }
  const scheduleDate =
    calendarView === 'month' && selected?.startsWith(dateKey(month).slice(0, 7))
      ? selected
      : dateKey(new Date(month.getFullYear(), month.getMonth(), 1));
  function openSchedule(tab) {
    if (tab === 'goal') {
      const date =
        selected && selected.slice(0, 7) === dateKey(month).slice(0, 7)
          ? selected
          : dateKey(new Date(month.getFullYear(), month.getMonth(), 1));
      setGoalDraft({ date });
      return;
    }
    setSelected(scheduleDate);
    setCalendarView('month');
    setPlanning(tab === 'limit' ? 'limit' : tab === 'day');
    setRangeAnchor(null);
    setCycleRange(null);
    setCycleMode('manage');
    setCalendarTab(tab === 'limit' ? 'day' : tab);
    setMobileDetail(true);
  }
  function changeView(view) {
    setCalendarView(view);
    setPlanning(false);
    setCalendarTab('day');
    setMobileDetail(false);
    setRangeAnchor(null);
  }
  const [cycleMode, setCycleMode] = useState('manage');
  const [planning, setPlanning] = useState(false);
  const [undoable, setUndoable] = useState(false);
  const [calendarTab, setCalendarTab] = useState('day'),
    [cycleRange, setCycleRange] = useState(null),
    [rangeAnchor, setRangeAnchor] = useState(null);
  function pickCalendarDay(key) {
    setPlanning(false);
    setSelected(key);
    if (window.matchMedia('(max-width:700px)').matches && (calendarTab === 'day' || rangeAnchor))
      setMobileDetail(true);
    if (calendarTab === 'cycles' && cycleMode === 'manage') {
      setCalendarTab('day');
      return;
    }
    if (calendarTab === 'cycles') {
      if (!rangeAnchor) {
        setRangeAnchor(key);
        setCycleRange({
          start: key,
          end: key,
        });
      } else {
        setCycleRange({
          start: key < rangeAnchor ? key : rangeAnchor,
          end: key > rangeAnchor ? key : rangeAnchor,
        });
        setRangeAnchor(null);
      }
    }
  }
  async function refresh() {
    const [w, s, c, a, g] = await Promise.all([
      api('workouts/'),
      api('sessions/'),
      api('cycles/'),
      api('assessments/'),
      api('goals/'),
    ]);
    setGoals(g);
    setWorkouts(w);
    setSessions(s);
    setCycles(c);
    setAssessments(a);
  }
  async function run(fn) {
    setBusy(true);
    setError('');
    try {
      await fn();
      return true;
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }
  useEffect(() => {
    run(async () => {
      const a = await api('auth/');
      setUser(a.user);
      setSignupCodeRequired(a.signup_code_required);
      if (a.user) await refresh();
    });
  }, []);
  const cycle = cycles.find((c) => c.id === Number(cycleId));
  const shown = sessions.filter((s) => inCycle(s, cycle));
  const shownAssessments = assessments.filter((a) => inCycle(a, cycle));
  function openAssessment(record) {
    setAssessmentDraft(record);
    setError('');
  }

  const [mediumPlan, setMediumPlan] = useState(null);
  const [workoutId, setWorkoutId] = useState(null);
  const [handoff, setHandoff] = useState(null);
  const running = page === 'session' && active?.status === 'in_progress';
  const currentWorkout =
    running && active.workouts?.find((w) => w.id === workoutId && !w.dropped && w.exercises.length);
  const visibleResults = currentWorkout
    ? active.results.filter((_, i) => active.exercises[i]?.workout_id === currentWorkout.id)
    : (active?.results ?? []);
  const checkedCount = visibleResults.filter((row) => row.done).length;
  const currentKey = currentWorkout ? 'workout-' + currentWorkout.id : 'session-' + active?.id;
  const upcoming = running ? activityQueue(sessions, assessments, active.date, currentKey) : [];
  const queue =
    page === 'queue' && handoff
      ? activityQueue(sessions, assessments, handoff.date, handoff.afterKey)
      : [];

  // Use the saved response here. React won't apply the state updates until the next render.
  function advance(date, afterKey, nextSessions, nextAssessments) {
    if (!activityQueue(nextSessions, nextAssessments, date, afterKey).length) return false;
    if (page === 'calendar' || page === 'overview') setOrigin(page);
    setHandoff({ date, afterKey });
    setPage('queue');
    window.scrollTo(0, 0);
    return true;
  }

  function startQueued(item) {
    if (item.kind === 'assessment') {
      openAssessment({ ...item.record, status: 'completed' });
    } else {
      begin(item.record, false, null, item.workout?.id);
    }
  }

  async function assessmentChanged(saved) {
    const previous = assessments.find((row) => row.id === saved?.id);
    if (previous?.status !== 'planned' || saved?.status !== 'completed') return refresh();
    const updated = assessments.map((row) => (row.id === saved.id ? saved : row));
    setAssessments(updated);
    const queued = advance(saved.date, 'assessment-' + saved.id, sessions, updated);
    if (!queued && page === 'queue') backToOrigin();
  }

  // Location and health prompts happen before timing. A queued start keeps the original return page.
  async function begin(s, checkInDone = false, setup = null, requestedId = null) {
    await run(async () => {
      const date = dateKey(new Date());
      if (futurePlan(s, date))
        throw new Error('This session is scheduled for ' + s.date + '. Move it to today to begin.');
      if (s.kind === 'climbing' && s.status === 'planned' && !s.climbing_location && !setup) {
        setMediumPlan(s);
        return;
      }
      if (!checkInDone && s.status === 'planned' && s.kind !== 'climbing') {
        const check = await api(`sessions/${s.id}/check-in/?date=${date}`);
        if (check.due) {
          setPendingCheckIn({ session: s, requestedId, ...check });
          return;
        }
      }
      let timer =
        s.status === 'completed'
          ? {
              ...emptyTimer(),
              ...s.timer,
            }
          : readTimer(user, s.id, s.timer);
      if (s.status === 'planned') timer = startTimer(emptyTimer());
      if (s.status !== 'completed') {
        if (timer.started_at == null || page === 'queue') timer = startTimer(timer);
        timer = { ...timer, exercise_id: null };
      }
      setUndoable(false);
      const next =
        s.status !== 'completed'
          ? await api(`sessions/${s.id}/`, 'PATCH', {
              ...setup,
              status: 'in_progress',
              timer,
            })
          : s;
      if (s.status !== 'completed') cacheTimer(user, s.id, timer);
      setSessions((items) => items.map((item) => (item.id === next.id ? next : item)));
      setActive({
        ...next,
        timer,
        results: next.exercises.map((_, i) => ({
          done: false,
          actual: '',
          ...next.results[i],
        })),
        actual_minutes: next.actual_minutes ?? '',
      });
      setMediumPlan(null);
      const first = activityQueue([next], [], next.date)[0];
      setWorkoutId(requestedId ?? first?.workout?.id ?? null);
      if (page !== 'queue') setOrigin(page);
      window.scrollTo(0, 0);
      setPage('session');
    });
  }
  async function abortSession(session) {
    if (
      busy ||
      !(await confirmAction(
        session.unplanned
          ? 'Cancel this unplanned session? Its time and logged results will be removed.'
          : 'Abort this session? It will return to planned on the same day. Its recorded time and exercise results will be cleared.',
      ))
    )
      return;
    await run(async () => {
      const saved = await api(`sessions/${session.id}/abort/`, 'POST', {});
      if (saved) {
        cacheTimer(user, session.id, { ...emptyTimer(), ...saved.timer });
        setSessions((items) => items.map((item) => (item.id === saved.id ? saved : item)));
      } else {
        try {
          localStorage.removeItem(timerKey(user, session.id));
        } catch {}
        setSessions((items) => items.filter((item) => item.id !== session.id));
      }
      setActive(null);
      backToOrigin();
      await refresh();
    });
  }
  async function deleteSession(session) {
    const message = `Delete "${session.name}" on ${session.date}?${session.status !== 'planned' ? ' Its logged results will also be deleted.' : ''} This cannot be undone.`;
    if (busy || !(await confirmAction(message))) return;
    await run(async () => {
      await api(`sessions/${session.id}/`, 'DELETE');
      setSessions((items) => items.filter((x) => x.id !== session.id));
      try {
        localStorage.removeItem(timerKey(user, session.id));
      } catch {}
      if (active?.id === session.id) {
        setActive(null);
        if (page === 'session') {
          setSelected(session.date);
          backToOrigin();
        }
      }
      await refresh();
    });
  }
  function nav(p) {
    setPlanning(false);
    setPage(p);
    setError('');
    if (p === 'calendar') {
      setCalendarView('month');
      setMobileDetail(false);
      setRangeAnchor(null);
      setCalendarTab('day');
      if (!selected) setSelected(dateKey(new Date()));
    }
  }
  function editScheduledDay(date) {
    nav('calendar');
    setCycleId('');
    setSelected(date);
    setMonth(new Date(date + 'T12:00:00'));
    setMobileDetail(window.matchMedia('(max-width:700px)').matches);
    window.scrollTo(0, 0);
  }
  function updateResult(i, field, value) {
    setActive((a) => ({
      ...a,
      results: a.results.map((r, j) =>
        i === j
          ? {
              ...r,
              [field]: value,
            }
          : r,
      ),
    }));
  }
  function checkExercise(index) {
    if (busy) return;
    const { results, timer, finish } = toggleExercise(active, index);
    const checkedBlock = workoutFinished({ ...active, results }, currentWorkout);
    const correcting = active.status === 'completed' || workoutFinished(active, currentWorkout);
    const updatedTimer =
      finish || checkedBlock ? stopTimer(timer) : correcting ? startTimer(timer) : timer;
    saveSession({ results, timer: updatedTimer });
  }
  function finishWorkout() {
    if (active.results.every((row) => row.done)) return requestRating();
    // Sibling workouts share a record. Pause it until the next Start.
    return saveSession({ timer: stopTimer(active.timer), finishBlock: true });
  }

  // Stop the session before opening RPE so time spent filling out the form is excluded.
  async function requestRating(results = active.results, timer = stopTimer(active.timer)) {
    setError('');
    cacheTimer(user, active.id, timer);
    setActive((current) => ({ ...current, results, timer }));
    if (!(await saveSession({ results, timer }))) return;

    if (active.kind === 'climbing' && !active.climbs.length) {
      setClimbLogMode('finish');
    } else {
      setRatingOpen(true);
    }
  }

  // A block can finish while its parent training record stays open for later workouts.
  async function saveSession({
    finish = false,
    finishBlock = false,
    results = active.results,
    timer = active.timer,
    climbs,
    effort,
  } = {}) {
    return run(async () => {
      if (finish && (!Number.isInteger(effort) || effort < 1 || effort > 10))
        throw new Error('Enter an RPE from 1 to 10.');
      const minutes =
        timer.started_at == null
          ? Number(active.actual_minutes) || null
          : (timerMinutes(timer) ?? (finish ? 1 : null));
      if (minutes > 1440)
        throw new Error(
          'Workout timer exceeds 24 hours. Pause the timer and use Adjust time to correct the duration.',
        );
      const saved = await api(`sessions/${active.id}/`, 'PATCH', {
        results,
        actual_minutes: minutes,
        timer,
        ...(finish ? { effort } : {}),
        notes: active.notes,
        ...(climbs !== undefined ? { climbs } : {}),
        status: finish ? 'completed' : 'in_progress',
      });
      cacheTimer(user, active.id, timer);
      setActive({
        ...saved,
        timer,
      });
      const updated = sessions.map((row) => (row.id === saved.id ? saved : row));
      setSessions(updated);
      if (!finish && saved.id === completedId) setCompletedId(null);
      if (finishBlock) advance(saved.date, currentKey, updated, assessments);
      if (finish) {
        if (active.status !== 'completed') setCompletedId(saved.id);
        setRatingOpen(false);
        setClimbLogMode(false);
        setSelected(saved.date);
        if (advance(saved.date, currentKey, updated, assessments)) return;
        if (active.kind === 'climbing') backToOrigin();
        else setUndoable(true);
      }
    });
  }
  async function deleteExercise(session, index) {
    if (
      busy ||
      !(await confirmAction(
        `Drop "${session.exercises[index].name}" from this session? Any result for this exercise will be removed.`,
      ))
    )
      return;
    await run(async () => {
      const isActive = page === 'session' && active?.id === session.id;
      const saved = await api(`sessions/${session.id}/`, 'PATCH', {
        delete_exercise: index,
        ...(isActive
          ? {
              results: active.results,
              timer: active.timer,
            }
          : {}),
      });
      if (isActive) {
        const timer = saved.timer;
        cacheTimer(user, saved.id, timer);
        setActive((a) => ({ ...a, ...saved, timer }));
      }
      await refresh();
    });
  }
  async function editSessionWorkouts(session, change) {
    if (busy) return;
    if (change.operation === 'drop') {
      const name = session.workouts.find((workout) => workout.id === change.id)?.name || 'workout';
      if (
        !(await confirmAction(
          `Drop “${name}” from ${session.date}? Recorded results will be kept.`,
        ))
      )
        return;
    }
    return run(async () => {
      const isActive = page === 'session' && active?.id === session.id;
      const droppingCurrent =
        isActive && change.operation === 'drop' && change.id === currentWorkout?.id;
      if (isActive)
        await api(`sessions/${session.id}/`, 'PATCH', {
          results: active.results,
          timer: droppingCurrent ? stopTimer(active.timer) : active.timer,
          notes: active.notes,
        });
      const saved = await api(`sessions/${session.id}/workouts/`, 'POST', change);
      if (isActive) {
        const timer = saved.timer;
        cacheTimer(user, saved.id, timer);
        setActive((a) => ({ ...saved, timer, actual_minutes: a.actual_minutes, effort: a.effort }));
        if (droppingCurrent) {
          const updated = sessions.map((row) => (row.id === saved.id ? saved : row));
          advance(saved.date, currentKey, updated, assessments);
        }
      }
      await refresh();
    });
  }
  async function editSession(session, changes) {
    return run(async () => {
      await api(`sessions/${session.id}/`, 'PATCH', changes);
      await refresh();
    });
  }
  const reorderExercises = (session, order) =>
    run(async () => {
      await api(`sessions/${session.id}/`, 'PATCH', {
        exercise_order: order,
      });
      await refresh();
    });
  async function deletePlannedDay(plan) {
    const climbs = sessions.filter(
      (s) => plan.sessions.includes(s.id) && s.kind === 'climbing',
    ).length;
    const counts = [
      [plan.workouts.length, 'workout'],
      [climbs, 'climb'],
      [plan.assessments.length, 'assessment'],
    ]
      .filter(([count]) => count)
      .map(([count, label]) => count + ' ' + label + (count === 1 ? '' : 's'));
    const scope = plan.cycle ? ' in ' + cycle.name : '';
    const message =
      'Delete the planned session for ' +
      longDate(plan.date) +
      scope +
      '? ' +
      (counts.length ? 'This removes ' + counts.join(', ') + '. ' : '') +
      'Completed and in-progress items stay. This cannot be undone.';
    if (busy || !(await confirmAction(message))) return;
    await run(async () => {
      await api('sessions/planned-day/', 'DELETE', plan);
      setSessions((rows) => rows.filter((row) => !plan.sessions.includes(row.id)));
      setAssessments((rows) => rows.filter((row) => !plan.assessments.includes(row.id)));
      for (const id of plan.sessions) {
        try {
          localStorage.removeItem(timerKey(user, id));
        } catch {}
      }
      await refresh();
    });
  }
  function reorderDay(date, items) {
    return run(async () => {
      await api('day-order/', 'PUT', { date, items });
      await refresh();
    });
  }
  // Home and Scheduler share day ordering, but only Scheduler exposes planning controls.
  function renderDay(date) {
    const home = page === 'overview';
    if (home)
      return (
        <>
          <DayGoals goals={sortedGoals} date={date} onEdit={() => editScheduledDay(date)} />
          <DayActivities
            summary
            key={date}
            date={date}
            sessions={sessions}
            assessments={assessments}
            hasGoals={goalsOn(goals, date).length > 0}
            busy={busy}
            onReorder={reorderDay}
          />
        </>
      );
    const completedDay = dayCompleted(sessions, date, assessments);
    const dayCycles = cycle ? [cycle] : cycles;
    const dayCycleId = cycleId;
    return (
      <>
        <div className="selected-blocks">
          {blocksOnDate(dayCycles, date).map((b) => (
            <div key={b.id}>
              <span
                className="block-swatch"
                style={{
                  background: blockColor(b),
                }}
              />
              <span>
                <strong>{b.name}</strong>
                <small>
                  {b.start} – {b.end}
                </small>
              </span>
            </div>
          ))}
        </div>
        {planning ? (
          <>
            <AppButton variant="link" className="px-0" onClick={() => setPlanning(false)}>
              ← Day schedule
            </AppButton>
            <DayPlanner
              completed={completedDay}
              key={date + ':' + dayCycleId + ':' + planning}
              initialScope={planning === 'limit' ? 'limit' : ''}
              sessions={shown}
              date={date}
              cycleId={dayCycleId}
              workouts={workouts}
              onSaved={async () => {
                await refresh();
                setPlanning(false);
              }}
              onAssessment={(record) => {
                setPlanning(false);
                openAssessment(record);
              }}
              onNewWorkout={() => nav('planner')}
            />
          </>
        ) : (
          <>
            <div className="my-3 flex gap-2">
              {!completedDay && (
                <AppButton className="primary" onClick={() => setPlanning(true)}>
                  Add activity
                </AppButton>
              )}
              <AppButton onClick={() => setGoalDraft({ date })}>Add goal</AppButton>
            </div>
            <DayGoals goals={sortedGoals} date={date} onEdit={setGoalDraft} />
            <DayActivities
              onDeletePlan={deletePlannedDay}
              key={date + dayCycleId}
              today={today}
              hasGoals={goalsOn(goals, date).length > 0}
              onEditSession={editSession}
              workouts={workouts}
              onWorkouts={editSessionWorkouts}
              sessions={sessions}
              assessments={assessments}
              date={date}
              cycleId={dayCycleId}
              busy={busy}
              onBegin={begin}
              onDelete={deleteSession}
              onAssessment={openAssessment}
              onDeleteAssessment={async (a) => {
                if (await confirmAction('Delete this assessment and any recorded result?'))
                  run(async () => {
                    await api(`assessments/${a.id}/`, 'DELETE');
                    await refresh();
                  });
              }}
              onReorder={reorderDay}
              onExerciseOrder={reorderExercises}
              onDeleteExercise={deleteExercise}
            />
          </>
        )}
      </>
    );
  }
  const notice = error && <AppAlert>{error}</AppAlert>;
  if (user === undefined) return <main className="loading">{notice || 'Loading…'}</main>;
  if (!user)
    return (
      <main className="login">
        <section className="signin">
          <div className="brand">
            <img src="/baseline-logo.png" alt="Baseline" />
            <span>TRAINING</span>
          </div>
          <h1>{register ? 'Create account' : 'Sign in'}</h1>
          {notice}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const f = new FormData(e.currentTarget);
              run(async () => {
                const a = await api('auth/', 'POST', {
                  username: f.get('username'),
                  password: f.get('password'),
                  register,
                  signup_code: f.get('signup_code'),
                });
                setUser(a.user);
                await refresh();
              });
            }}
          >
            <AppLabel>
              Username
              <AppInput name="username" autoComplete="username" required maxLength={150} />
            </AppLabel>
            <AppLabel>
              Password
              <AppInput
                name="password"
                type="password"
                autoComplete={register ? 'new-password' : 'current-password'}
                required
                minLength={register ? 8 : 1}
              />
            </AppLabel>
            <>
              {register && signupCodeRequired && (
                <AppLabel>
                  Signup code
                  <AppInput name="signup_code" type="password" autoComplete="off" required />
                </AppLabel>
              )}
            </>
            <AppButton className="primary" disabled={busy}>
              {busy ? 'Please wait…' : register ? 'Create account' : 'Sign in'}
            </AppButton>
          </form>
          <AppButton
            className="text-button"
            onClick={() => {
              setRegister(!register);
              setError('');
            }}
          >
            {register ? 'Sign in' : 'Create account'}
          </AppButton>
        </section>
      </main>
    );
  return (
    <div
      className={
        'app ' +
        (page === 'calendar' ? 'calendar-app ' + (mobileDetail ? 'mobile-detail-open' : '') : '')
      }
    >
      <AppNavigation
        page={page}
        onNavigate={nav}
        busy={busy}
        onSignOut={() =>
          run(async () => {
            await api('auth/', 'DELETE');
            setGoals([]);
            setGoalDraft(null);
            setCompletedId(null);
            setUser(null);
            setActive(null);
            setCycleId('');
            setPage('overview');
          })
        }
      />
      <main className={page === 'planner' ? 'planner-page' : ''}>
        {notice}
        <div
          className={page === 'overview' ? 'page-heading home-landing-header' : 'page-heading'}
          hidden={page === 'planner'}
        >
          <div>
            <h1 className={page === 'session' ? 'session-main-title' : undefined}>
              {page === 'calendar'
                ? 'Scheduler'
                : page === 'planner'
                  ? 'Workouts'
                  : page === 'profile'
                    ? 'Profile'
                    : page === 'health'
                      ? 'Health check'
                      : page === 'overview'
                        ? `Welcome back, ${user}`
                        : page === 'queue'
                          ? 'Activity complete'
                          : active
                            ? sessionActivityTitle(active)
                            : 'Session'}
            </h1>
            {page === 'overview' && (
              <>
                <p className="home-date">{longDate(today)}</p>
              </>
            )}
          </div>
          {page === 'calendar' && (
            <>
              <ScheduleMenu
                completed={dayCompleted(sessions, scheduleDate, assessments)}
                onChoose={openSchedule}
              />
              {cycles.length > 0 && (
                <AppLabel className="cycle-picker">
                  <AppSelect
                    aria-label="Training cycle"
                    value={cycleId}
                    onChange={(e) => {
                      const id = e.target.value;
                      setCycleId(id);
                      const chosen = cycles.find((c) => String(c.id) === id);
                      if (chosen) {
                        setMonth(new Date(chosen.start + 'T12:00:00'));
                        setSelected(chosen.start);
                      }
                    }}
                  >
                    <option value="">All training</option>
                    {cycles.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </AppSelect>
                </AppLabel>
              )}
            </>
          )}
        </div>
        {page === 'calendar' && (
          <>
            <div
              className={
                'calendar-layout ' +
                (calendarView !== 'month' ? 'calendar-overview ' : '') +
                (selected ? 'has-selection' : '')
              }
            >
              <TrainingCalendar
                goals={sortedGoals}
                onGoal={setGoalDraft}
                month={month}
                setMonth={setMonth}
                selected={selected}
                onPick={pickCalendarDay}
                sessions={shown}
                assessments={shownAssessments}
                cycles={cycle ? [cycle] : cycles}
                calendarTab={calendarTab}
                view={calendarView}
                setView={changeView}
                onOpenMonth={(date) => {
                  setMonth(date);
                  setSelected(dateKey(date));
                  changeView('month');
                }}
                cycleRange={cycleRange}
                rangeAnchor={rangeAnchor}
              />
              {calendarView === 'month' && (
                <aside className="detail">
                  {calendarTab === 'cycles' && (
                    <AppButton
                      variant="link"
                      className="max-[700px]:hidden px-0"
                      onClick={() => changeView('month')}
                    >
                      ← Day schedule
                    </AppButton>
                  )}
                  {!planning && (
                    <AppButton
                      type="button"
                      className="mobile-detail-back min-[701px]:hidden"
                      onClick={() => {
                        setMobileDetail(false);
                        setPlanning(false);
                        setCalendarTab('day');
                        setRangeAnchor(null);
                      }}
                    >
                      ← Back to scheduler
                    </AppButton>
                  )}
                  <div className="calendar-panel-body">
                    {calendarTab === 'cycles' && (
                      <BlockManager
                        mode={cycleMode}
                        onMode={setCycleMode}
                        onPickDates={() => setMobileDetail(false)}
                        cycles={cycles}
                        onChanged={refresh}
                        range={cycleRange}
                        picking={!!rangeAnchor}
                        onRangeChange={(r) => {
                          setCycleRange(r);
                          setRangeAnchor(null);
                          if (r) {
                            const d = new Date(r.start + 'T12:00:00');
                            setMonth(new Date(d.getFullYear(), d.getMonth(), 1));
                          }
                        }}
                      />
                    )}
                    <div hidden={calendarTab !== 'day'}>
                      {selected ? (
                        <>
                          <h2>{longDate(selected)}</h2>
                          {renderDay(selected)}
                        </>
                      ) : (
                        <div className="empty">
                          <p>Select a day to plan a workout, climbing session, or assessment.</p>
                        </div>
                      )}
                    </div>
                  </div>
                </aside>
              )}
            </div>
          </>
        )}
        <div hidden={page !== 'planner'}>
          <WorkoutBuilder key={user} workouts={workouts} refresh={refresh} />
        </div>
        {page === 'queue' && (
          <section className="session">
            <UpNext items={queue} onStart={startQueued} busy={busy} />
            <AppButton variant="link" disabled={busy} onClick={backToOrigin}>
              Back to {origin === 'calendar' ? 'Scheduler' : 'Home'}
            </AppButton>
          </section>
        )}
        {page === 'session' && active?.status === 'in_progress' && (
          <div className="flex justify-end mb-2">
            <AppButton
              variant="ghost"
              size="sm"
              disabled={busy}
              onClick={() => abortSession(active)}
            >
              Abort session
            </AppButton>
          </div>
        )}
        {page === 'session' && active && active.kind !== 'climbing' && (
          <section className="session">
            <AppButton className="text-button" onClick={backToOrigin}>
              Back to {origin === 'calendar' ? 'Scheduler' : 'Home'}
            </AppButton>
            <p className="mono">
              {longDate(active.date)} · {checkedCount}/{visibleResults.length} complete
            </p>
            <AppProgress max={visibleResults.length} value={checkedCount} />
            <WorkoutTimer
              key={active.id}
              user={user}
              session={active}
              disabled={busy}
              onChange={(timer) => setActive((current) => ({ ...current, timer }))}
            />
            <ExerciseFlow
              workoutId={currentWorkout?.id}
              session={active}
              busy={busy}
              undoable={undoable}
              onDrop={(id) => editSessionWorkouts(active, { operation: 'drop', id })}
              onDelete={(i) => deleteExercise(active, i)}
              onResult={updateResult}
              onComplete={checkExercise}
            />
            {active.status === 'completed' ? (
              <div className="flex items-center justify-between gap-2 py-3">
                <p role="status" className="text-sm font-semibold">
                  Session complete · RPE {active.effort}
                </p>
                <AppButton className="primary" onClick={backToOrigin}>
                  Done
                </AppButton>
              </div>
            ) : (
              <AppCard className="panel">
                <AppLabel>
                  Notes
                  <AppTextarea
                    value={active.notes}
                    onChange={(e) => setActive({ ...active, notes: e.target.value })}
                  />
                </AppLabel>
                <div className="flex items-center gap-3">
                  <AppButton disabled={busy} onClick={() => saveSession()}>
                    Save progress
                  </AppButton>
                  <AppButton
                    className="primary"
                    disabled={
                      busy ||
                      !(
                        active.results.every((r) => r.done) ||
                        workoutFinished(active, currentWorkout)
                      )
                    }
                    onClick={finishWorkout}
                  >
                    Finish workout
                  </AppButton>
                </div>
              </AppCard>
            )}
            <UpNext items={upcoming} />
          </section>
        )}
        {page === 'session' && active?.kind === 'climbing' && (
          <section className="session">
            <AppButton variant="link" onClick={backToOrigin}>
              Back to {origin === 'calendar' ? 'Scheduler' : 'Home'}
            </AppButton>
            <p className="text-sm">
              {longDate(active.date)} · {climbingLabel(active)}
            </p>
            <WorkoutTimer
              key={active.id}
              user={user}
              session={active}
              disabled={busy}
              onChange={(timer) => setActive((current) => ({ ...current, timer }))}
            />
            <AppCard className="panel">
              <ClimbingDetails session={active} showType={false} />
              <div className="flex flex-wrap gap-2 my-2">
                {active.climbs.length < 200 && (
                  <AppButton
                    className="primary"
                    disabled={busy}
                    onClick={() => openClimbLog('add')}
                  >
                    Log climb
                  </AppButton>
                )}
                {active.status === 'completed' ? (
                  <AppButton disabled={busy} onClick={() => openClimbLog('session')}>
                    Edit session
                  </AppButton>
                ) : (
                  active.climbs.length > 0 && (
                    <AppButton disabled={busy} onClick={() => openClimbLog('edit')}>
                      Edit log ({active.climbs.length})
                    </AppButton>
                  )
                )}
              </div>
              {active.status === 'completed' && <p>RPE {active.effort}</p>}
              <AppLabel>
                Notes
                <AppTextarea
                  value={active.notes}
                  disabled={busy || active.status === 'completed'}
                  onChange={(e) => setActive({ ...active, notes: e.target.value })}
                />
              </AppLabel>
              {active.status !== 'completed' && (
                <div className="flex flex-wrap gap-2">
                  <AppButton disabled={busy} onClick={() => saveSession()}>
                    Save progress
                  </AppButton>
                  <AppButton className="primary" disabled={busy} onClick={() => requestRating()}>
                    Finish activity
                  </AppButton>
                </div>
              )}
            </AppCard>
            <UpNext items={upcoming} />
            <ClimbList climbs={active.climbs} completed={active.status === 'completed'} />
          </section>
        )}
        {page === 'session' && ratingOpen && active && (
          <FinishSession
            busy={busy}
            error={error}
            onClose={() => setRatingOpen(false)}
            onFinish={(effort) => saveSession({ finish: true, effort })}
          />
        )}
        {page === 'session' && climbLogMode && active?.kind === 'climbing' && (
          <ClimbingCompletion
            previousList={active.load_previous ? previousClimbs(sessions, active) : []}
            mode={climbLogMode}
            session={active}
            busy={busy}
            error={error}
            onClose={() => setClimbLogMode(false)}
            onComplete={
              climbLogMode === 'finish'
                ? (climbs, { effort }) => saveSession({ finish: true, climbs, effort })
                : saveClimbs
            }
          />
        )}

        {page === 'health' && <HealthCheck />}
        {page === 'profile' && <Profile />}
        {mediumPlan && (
          <ChooseMedium
            session={mediumPlan}
            error={error}
            onClose={() => {
              setError('');
              setMediumPlan(null);
            }}
            onBegin={(data) => begin(mediumPlan, false, data)}
          />
        )}
        {pendingCheckIn && (
          <HealthCheckPrompt
            session={pendingCheckIn.session}
            cycleName={pendingCheckIn.cycle_name}
            onClose={() => setPendingCheckIn(null)}
            onContinue={async () => {
              const session = pendingCheckIn.session;
              setPendingCheckIn(null);
              await begin(session, true, null, pendingCheckIn.requestedId);
            }}
          />
        )}
        {page === 'overview' && (
          <>
            <HomeCheckIn user={user} blocked={busy || unplanned || planning || !!pendingCheckIn} />
            {unplanned && (
              <UnplannedSession
                date={today}
                workouts={workouts}
                onNewWorkout={() => {
                  setUnplanned(false);
                  nav('planner');
                }}
                onSaved={openUnplanned}
                onClose={() => setUnplanned(false)}
              />
            )}
            <HomeDashboard
              completedId={completedId}
              renderDay={renderDay}
              onEditDay={editScheduledDay}
              goals={sortedGoals}
              onGoal={setGoalDraft}
              onUnplanned={() => setUnplanned(true)}
              scope="All training"
              workouts={workouts}
              onWorkouts={editSessionWorkouts}
              onEditSession={editSession}
              onExerciseOrder={reorderExercises}
              onDeleteExercise={deleteExercise}
              sessions={sessions}
              assessments={assessments}
              today={today}
              busy={busy}
              onBegin={begin}
              onDelete={deleteSession}
            />
          </>
        )}
        {goalDraft && (
          <GoalDialog goal={goalDraft} onClose={() => setGoalDraft(null)} onSaved={saveGoal} />
        )}
        {assessmentDraft && (
          <AssessmentDialog
            record={assessmentDraft}
            cycles={cycles}
            cycleId={cycleId}
            onClose={() => setAssessmentDraft(null)}
            onChanged={assessmentChanged}
          />
        )}
      </main>
    </div>
  );
}
