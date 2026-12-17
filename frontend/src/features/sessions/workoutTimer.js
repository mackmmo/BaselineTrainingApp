// elapsed_ms holds time accrued before the current run. Add the current running interval only when reading the clock.
export const emptyTimer = () => ({
  elapsed_ms: 0,
  started_at: null,
  stopped_at: null,
  running_since: null,
  updated_at: 0,
});
export function elapsedMs(timer, now = Date.now()) {
  return (
    Math.max(0, timer.elapsed_ms || 0) +
    (timer.running_since == null ? 0 : Math.max(0, now - timer.running_since))
  );
}
export function startTimer(timer = emptyTimer(), now = Date.now()) {
  return timer.running_since != null
    ? timer
    : {
        ...timer,
        started_at: timer.started_at ?? now,
        stopped_at: null,
        running_since: now,
        updated_at: now,
      };
}
export function stopTimer(timer, now = Date.now()) {
  return {
    ...timer,
    elapsed_ms: elapsedMs(timer, now),
    running_since: null,
    stopped_at: timer.started_at == null ? null : now,
    updated_at: now,
  };
}
export const timerKey = (user, id) => `baseline:workout-timer:v1:${user}:${id}`;
// A pause can be newer than the last server save. Compare timestamps before restoring local state.
export function readTimer(user, id, saved = {}) {
  const fallback = { ...emptyTimer(), ...saved };
  try {
    const cached = JSON.parse(localStorage.getItem(timerKey(user, id)));
    if (
      cached &&
      Number.isFinite(cached.elapsed_ms) &&
      cached.elapsed_ms >= 0 &&
      ['started_at', 'stopped_at', 'running_since'].every(
        (k) => cached[k] === null || Number.isFinite(cached[k]),
      ) &&
      cached.updated_at > fallback.updated_at
    )
      return cached;
  } catch {}
  return fallback;
}
export function cacheTimer(user, id, timer) {
  try {
    localStorage.setItem(timerKey(user, id), JSON.stringify(timer));
    return true;
  } catch {
    return false;
  }
}
export function timerMinutes(timer, now = Date.now()) {
  const elapsed = elapsedMs(timer, now);
  return elapsed > 0 ? Math.max(1, Math.round(elapsed / 60000)) : null;
}
export function formatTimer(ms) {
  const seconds = Math.floor(ms / 1000);
  return `${String(Math.floor(seconds / 3600)).padStart(2, '0')}:${String(Math.floor(seconds / 60) % 60).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;
}

// An explicit start from Up Next resumes the shared clock between sibling workouts.
// Opening a paused record elsewhere leaves the athlete's pause intact.
export function timerForEntry(session, user, fromQueue, now = Date.now()) {
  if (session.status === 'completed') return { ...emptyTimer(), ...session.timer };
  const saved =
    session.status === 'planned' ? emptyTimer() : readTimer(user, session.id, session.timer);
  const timer = saved.started_at == null || fromQueue ? startTimer(saved, now) : saved;
  return { ...timer, exercise_id: null };
}
