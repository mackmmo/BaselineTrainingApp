import { useTrainingData } from '../../providers/TrainingProvider.jsx';
import { useReducer } from 'react';
import { api } from '../../lib/api.js';
import { longDate } from '../../lib/dates.js';
import { confirmAction } from '../../components/ConfirmHost.jsx';
import { timerKey } from '../sessions/workoutTimer.js';
import { inCycle } from '../dashboard/dashboardData.js';
import { initialSchedule, schedulerReducer } from './schedulerState.js';

const isMobile = () => window.matchMedia('(max-width:700px)').matches;

// Calendar filters are local to Scheduler. Home reads the full collections.
export function useScheduler({ page }) {
  const {
    username,
    isBusy,
    runTrainingAction,
    refreshTrainingData,
    cycles,
    sessions,
    setSessions,
    assessments,
    setAssessments,
    goals,
    setGoals,
  } = useTrainingData();
  const [state, dispatch] = useReducer(schedulerReducer, undefined, initialSchedule);
  const cycle = cycles.find((row) => String(row.id) === state.cycleId);
  const sortedGoals = [...goals].sort(
    (first, second) => first.date.localeCompare(second.date) || first.id - second.id,
  );

  function saveGoal(saved, id) {
    setGoals((rows) => [...rows.filter((row) => row.id !== id), ...(saved ? [saved] : [])]);
    // A goal edited from Home should leave the current calendar selection alone.
    dispatch({ type: 'savedGoal', date: page === 'calendar' ? saved?.date : null });
  }

  function editDay(date) {
    dispatch({ type: 'editDay', date, mobile: isMobile() });
    window.scrollTo(0, 0);
  }

  function closePlanner() {
    dispatch({ type: 'planning', mode: false });
  }

  async function planSaved() {
    await refreshTrainingData();
    closePlanner();
  }

  async function deleteAssessment(record) {
    if (!(await confirmAction('Delete this assessment and any recorded result?'))) return;
    return runTrainingAction(async () => {
      await api(`assessments/${record.id}/`, 'DELETE');
      await refreshTrainingData();
    });
  }

  async function deletePlannedDay(plan) {
    const climbs = sessions.filter(
      (session) => plan.sessions.includes(session.id) && session.kind === 'climbing',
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
    if (isBusy || !(await confirmAction(message))) return;
    await runTrainingAction(async () => {
      await api('sessions/planned-day/', 'DELETE', plan);
      setSessions((rows) => rows.filter((row) => !plan.sessions.includes(row.id)));
      setAssessments((rows) => rows.filter((row) => !plan.assessments.includes(row.id)));
      for (const id of plan.sessions) {
        try {
          localStorage.removeItem(timerKey(username, id));
        } catch {}
      }
      await refreshTrainingData();
    });
  }
  function reorderDay(date, items) {
    return runTrainingAction(async () => {
      await api('day-order/', 'PUT', { date, items });
      await refreshTrainingData();
    });
  }

  return {
    ...state,
    goals: sortedGoals,
    cycles,
    visibleCycles: cycle ? [cycle] : cycles,
    visibleSessions: sessions.filter((row) => inCycle(row, cycle)),
    visibleAssessments: assessments.filter((row) => inCycle(row, cycle)),
    enter: (today) => dispatch({ type: 'enter', today }),
    editDay,
    selectDate: (date) => dispatch({ type: 'selectDate', date }),
    setMonth: (month) => dispatch({ type: 'month', month }),
    changeView: (view) => dispatch({ type: 'view', view }),
    openMonth: (month) => dispatch({ type: 'openMonth', month }),
    pickDay: (date) => dispatch({ type: 'pick', date, mobile: isMobile() }),
    openSchedule: (choice) => dispatch({ type: 'schedule', choice }),
    filterCycle: (id) =>
      dispatch({ type: 'filter', cycle: cycles.find((row) => String(row.id) === id) }),
    changeCycleMode: (mode) => dispatch({ type: 'cycleMode', mode }),
    pickDates: () => dispatch({ type: 'pickDates' }),
    changeRange: (range) => dispatch({ type: 'range', range }),
    openPlanner: () => dispatch({ type: 'planning', mode: 'day' }),
    closePlanner,
    planSaved,
    refreshCycles: refreshTrainingData,
    editGoal: (goal) => dispatch({ type: 'goal', goal }),
    saveGoal,
    deleteAssessment,
    deletePlannedDay,
    reorderDay,
  };
}
