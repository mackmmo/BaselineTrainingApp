import { scheduleItems } from '../calendar/dayOrder.js';

// A workout's results live on its parent session, indexed by exercise ID.
export function workoutFinished(session, workout) {
  if (!workout?.exercises?.length) return false;
  return workout.exercises.every((exercise) => {
    const index = session.exercises.findIndex((row) => row.id === exercise.id);
    return session.results?.[index]?.done;
  });
}

export function activityQueue(sessions, assessments, date, afterKey) {
  const items = scheduleItems(sessions, assessments, date);
  const index = items.findIndex((item) => item.key === afterKey);
  // If someone started in the middle, keep earlier unfinished items at the end.
  const ordered = [...items.slice(index + 1), ...items.slice(0, Math.max(index, 0))];
  return ordered.filter(({ kind, record, workout }) => {
    if (record.status === 'completed') return false;
    if (kind === 'assessment' || record.kind === 'climbing') return true;
    if (kind !== 'workout' || !record.exercises?.length || workout?.exercises?.length === 0)
      return false;
    if (!workoutFinished(record, workout)) return true;
    // A paused session may still need its final RPE saved.
    return (
      record !== items[index]?.record &&
      record.results.every((row) => row.done) &&
      items.find((item) => item.record === record)?.workout === workout
    );
  });
}
