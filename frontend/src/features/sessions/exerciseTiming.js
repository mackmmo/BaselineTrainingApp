import { elapsedMs } from './workoutTimer.js';
export const currentExerciseId = (session, results = session.results) =>
  session.exercises.find((_, i) => !results[i]?.done)?.id ?? null;
export function allocateTime(timer, nextId = timer.exercise_id ?? null, now = Date.now()) {
  const total = elapsedMs(timer, now),
    times = { ...(timer.exercise_ms || {}) };
  if (timer.exercise_id && timer.exercise_anchor_ms != null)
    times[timer.exercise_id] =
      (times[timer.exercise_id] || 0) + Math.max(0, total - timer.exercise_anchor_ms);
  return {
    ...timer,
    exercise_ms: times,
    exercise_id: nextId,
    exercise_anchor_ms: total,
    updated_at: now,
  };
}
export function exerciseElapsed(timer, id, now = Date.now()) {
  return (
    (timer.exercise_ms?.[id] || 0) +
    (timer.exercise_id === id
      ? Math.max(0, elapsedMs(timer, now) - (timer.exercise_anchor_ms ?? elapsedMs(timer, now)))
      : 0)
  );
}

export const splitTotal = (times) => Object.values(times).reduce((sum, value) => sum + value, 0);

export function recordedMs(session) {
  return session.timer?.elapsed_ms || Number(session.actual_minutes || 0) * 60000;
}

// Don't invent a split when the original allocations cannot fit the recorded total.
export function reviewedTimes(session) {
  const total = recordedMs(session);
  const times = session.timer?.exercise_ms || {};
  const possible = Object.fromEntries(
    Object.entries(times).filter(([, ms]) => ms <= 86400000 && (!total || ms <= total)),
  );
  return total && splitTotal(possible) > total ? {} : possible;
}

export function adjustPausedTimer(timer, minutes, now = Date.now()) {
  const settled = allocateTime(timer, timer.exercise_id, now);
  const total = minutes * 60000;
  const excess = splitTotal(settled.exercise_ms) - total;
  if (excess > 0) {
    const id = timer.exercise_id;
    if (!id || !(settled.exercise_ms[id] >= excess)) return null;
    settled.exercise_ms[id] -= excess;
  }
  return { ...settled, elapsed_ms: total, exercise_anchor_ms: total };
}
