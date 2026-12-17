import { climbingActivities } from './climbingRecords.js';
import { boards } from '../sessions/boards.js';
import { scopes } from '../sessions/climbingScopes.js';

export const metrics = {
  time: 'Training time',
  count: 'Count',
  sessions: 'Session count',
  rpe: 'Average RPE',
  finger_strength: 'Finger strength',
};
export const intervals = { day: 'Day', week: 'Week', month: 'Month' };
export const groups = {
  activity: 'Activity',
  scope: 'Climbing scope',
  exercise: 'Exercise',
  workout: 'Workout',
  category: 'Category',
  ...intervals,
};
export const disciplines = { all: 'All climbing', bouldering: 'Bouldering', rope: 'Rope climbing' };
export const media = { indoor: 'Gym', outdoor: 'Outdoor', board: 'Board' };
export const boardOptions = boards;
export function scopeOptions(sessions, discipline) {
  const activity = discipline === 'rope' ? 'route_climbing' : discipline;
  const result = { open: 'Open climbing' };
  for (const s of scopes)
    if (!activity || activity === 'all' || s.activity === activity || s.activity === 'both')
      result[s.id] = s.name;
  for (const s of sessions) {
    if (!s.climbing_scope?.startsWith('custom:')) continue;
    if (
      activity &&
      activity !== 'all' &&
      (activity === 'bouldering') !== (s.climbing_type === 'bouldering')
    )
      continue;
    result[s.climbing_scope] = s.scope_name;
  }
  return result;
}
export function chartQuery(chart, range) {
  const { metric, group, climbingActivities, discipline, medium, board, scope } = chart;
  return {
    metric,
    group,
    climbingActivities,
    discipline,
    medium,
    board,
    scope,
    start: range.start || null,
    end: range.end,
  };
}
export const hands = {
  separate: 'Left and right',
  combined: 'Sum left + right',
  left: 'Left only',
  right: 'Right only',
};

export function chartLabels(chart, sessions = []) {
  const { metric, group, climbingActivities: selected } = chart;
  const finger = metric === 'finger_strength';
  const by =
    selected && !intervals[group] && group !== 'scope'
      ? 'climbing activity'
      : groups[group]?.toLowerCase();
  const measure =
    finger && chart.strength_mode === 'relative' ? 'Strength to weight' : metrics[metric];
  const title =
    Object.values(metrics).includes(chart.title) || !chart.title
      ? measure + ' by ' + by
      : chart.title;
  let detail = selected
    ? selected.length === Object.keys(climbingActivities).length
      ? 'All climbing'
      : selected.map((key) => climbingActivities[key]).join(', ')
    : 'All training';
  const climbing =
    chart.discipline || group === 'scope' || chart.medium || chart.scope || chart.board;
  if (climbing) {
    const name = chart.scope && (scopeOptions(sessions)[chart.scope] || 'Saved scope');
    detail = [
      disciplines[chart.discipline || 'all'],
      name,
      boards[chart.board] || media[chart.medium],
    ]
      .filter(Boolean)
      .join(' · ');
  }
  let unit = { time: 'minutes', sessions: 'sessions', rpe: '1–10', count: 'activities' }[metric];
  if (metric === 'count' && !selected && !climbing) {
    unit = ['activity', 'exercise'].includes(group)
      ? 'exercises + climbing activities'
      : 'workouts + climbing activities';
  }
  if (finger) {
    unit = chart.strength_mode === 'relative' ? '% BW' : chart.unit === 'lb' ? 'lbf' : 'kgf';
    detail = [
      chart.measurement === 'peak_force' ? 'Peak force' : '10-second average',
      hands[chart.hand_display || 'separate'],
      chart.grip || 'Half crimp',
      (chart.edge_mm || 20) + ' mm',
    ].join(' · ');
  }
  const summary = measure + ' (' + unit + ') · ' + (finger ? 'Average per ' : 'By ') + by;
  return { title, summary, detail };
}
