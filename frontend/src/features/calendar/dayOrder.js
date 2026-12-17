import { formatDuration, sessionDuration } from '../../lib/duration.js';
import { reviewedTimes } from '../sessions/exerciseTiming.js';

export function dayActivities(sessions, assessments, date) {
  return [
    ...sessions.map((record) => ({ record, kind: 'session', key: `session-${record.id}` })),
    ...assessments.map((record) => ({
      record,
      kind: 'assessment',
      key: `assessment-${record.id}`,
    })),
  ]
    .filter((x) => x.record.date === date)
    .sort(
      (a, b) =>
        (a.record.position || 0) - (b.record.position || 0) ||
        (a.kind === b.kind ? a.record.id - b.record.id : a.kind === 'session' ? -1 : 1),
    );
}
export function moveItem(items, from, to) {
  const next = [...items];
  if (from < 0 || to < 0 || from >= next.length || to >= next.length) return next;
  next.splice(to, 0, next.splice(from, 1)[0]);
  return next;
}

export function daySessions(sessions, date) {
  return dayActivities(sessions, [], date).map((item) => item.record);
}

export function dayCompleted(sessions, date, assessments = []) {
  const training = sessions.filter((s) => s.date === date);
  const items = training.length ? training : assessments.filter((a) => a.date === date);
  return items.length > 0 && items.every((s) => s.status === 'completed');
}

export function plannedTraining(sessions, date) {
  return daySessions(sessions, date).find((s) => s.kind !== 'climbing' && s.status === 'planned');
}

export function dayWorkouts(session) {
  if (session.kind === 'climbing' || !session.workouts?.length)
    return [{ id: null, name: session.name }];
  return session.workouts.filter((w) => !w.dropped);
}

export function shiftWeek(date, delta) {
  const d = new Date(date + 'T12:00:00Z');
  d.setUTCDate(d.getUTCDate() + 7 * delta);
  return d.toISOString().slice(0, 10);
}

// A stored record owns timing and edits, but may contribute several workout rows.
export function workoutRows(records) {
  let number = 0;
  return records.flatMap((record) => {
    const times = reviewedTimes(record);
    return dayWorkouts(record).map((workout) => {
      const exercises = workout.exercises ?? record.exercises ?? [];
      const elapsed = exercises.reduce((sum, e) => sum + (times[e.id] || 0), 0);
      let duration;
      if (!(record.workouts?.length > 1)) duration = sessionDuration(record);
      else if (record.status === 'completed')
        duration = elapsed ? formatDuration(elapsed / 60000) : '';
      else duration = workout.minutes ? formatDuration(workout.minutes) : '';
      return {
        record,
        workout,
        number: ++number,
        duration,
        exerciseCount: record.kind === 'climbing' ? null : exercises.length,
        key: record.id + '-' + (workout.id ?? 'legacy'),
      };
    });
  });
}

// Expand storage groups before sorting so another activity can sit between workouts.
export function scheduleItems(sessions, assessments, date) {
  return dayActivities(sessions, assessments, date)
    .flatMap((item) => {
      if (item.kind === 'assessment') return [item];
      const rows = workoutRows([item.record]);
      if (!rows.length) return [item];
      return rows.map((row) => ({
        ...row,
        kind: 'workout',
        key: row.workout.id == null ? item.key : 'workout-' + row.workout.id,
      }));
    })
    .sort(
      (a, b) =>
        (a.workout?.day_position ?? a.record.position ?? 0) -
        (b.workout?.day_position ?? b.record.position ?? 0),
    );
}

export function reorderedKeys(all, visible, index, to) {
  const reordered = moveItem(visible, index, to);
  let cursor = 0;
  return all.map((item) => (visible.includes(item) ? reordered[cursor++].key : item.key));
}

export function plannedDay(items, date, cycleId) {
  const planned = items.filter((item) => item.record.status === 'planned');
  if (!planned.length) return null;
  const ids = (values) => [...new Set(values)].sort((a, b) => a - b);
  return {
    date,
    cycle: cycleId ? Number(cycleId) : null,
    sessions: ids(
      planned.filter((item) => item.kind !== 'assessment').map((item) => item.record.id),
    ),
    assessments: ids(
      planned.filter((item) => item.kind === 'assessment').map((item) => item.record.id),
    ),
    workouts: ids(planned.map((item) => item.workout?.id).filter((id) => id != null)),
  };
}
