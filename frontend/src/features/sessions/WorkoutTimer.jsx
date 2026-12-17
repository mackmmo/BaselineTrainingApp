import { adjustPausedTimer } from './exerciseTiming.js';
import { AppButton, Disclosure, AppLabel, AppInput } from '../../components/app-ui.jsx';
import React, { useEffect, useState } from 'react';
import { elapsedMs, startTimer, stopTimer, formatTimer, cacheTimer } from './workoutTimer.js';
export function WorkoutTimer({ user, session, onChange, disabled }) {
  const [now, setNow] = useState(Date.now),
    [cacheError, setCacheError] = useState(false);
  const finished = session.status === 'completed';
  const timer = session.timer;
  const [adjustError, setAdjustError] = useState('');
  function adjust(event) {
    event.preventDefault();
    const minutes = Number(new FormData(event.currentTarget).get('minutes'));
    const corrected = adjustPausedTimer(timer, minutes);
    const stamps = Object.values(timer.checks || {});
    if (!corrected || stamps.some((check) => check.elapsed > minutes * 60000)) {
      setAdjustError('Total time must cover the last checked item.');
      return;
    }
    setAdjustError('');
    change(corrected);
  }
  useEffect(() => {
    if (finished || timer.running_since == null) return;
    const interval = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(interval);
  }, [timer.running_since, finished]);
  function change(next) {
    setNow(Date.now());
    setCacheError(!cacheTimer(user, session.id, next));
    onChange(next);
  }
  return (
    <section className="workout-timer" aria-label="Workout timer">
      <div>
        <span>{session.kind === 'climbing' ? 'Activity time' : 'Session time'}</span>
        <strong role="timer">
          {formatTimer(
            finished && timer.started_at == null
              ? (session.actual_minutes || 0) * 60000
              : elapsedMs(timer, finished ? (timer.stopped_at ?? Date.now()) : now),
          )}
        </strong>
      </div>
      {!finished && (
        <AppButton
          disabled={disabled}
          type="button"
          onClick={() => change(timer.running_since == null ? startTimer(timer) : stopTimer(timer))}
        >
          {timer.running_since != null
            ? 'Pause timer'
            : timer.started_at == null
              ? 'Start timer'
              : 'Resume timer'}
        </AppButton>
      )}
      {!finished && timer.running_since == null && timer.started_at != null && (
        <Disclosure className="timer-adjust">
          <summary>Adjust time</summary>
          <form onSubmit={adjust} className="space-y-2">
            <AppLabel>
              Elapsed minutes
              <AppInput
                key={timer.elapsed_ms}
                name="minutes"
                type="number"
                min="1"
                max="1440"
                required
                defaultValue={Math.max(1, Math.round(timer.elapsed_ms / 60000))}
              />
            </AppLabel>
            {timer.exercise_id && (
              <p className="text-xs">
                Reducing elapsed time removes excess time from the current exercise.
              </p>
            )}
            {adjustError && <p role="alert">{adjustError}</p>}
            <AppButton disabled={disabled} type="submit" size="sm">
              Apply time
            </AppButton>
          </form>
        </Disclosure>
      )}
      {cacheError && (
        <p role="alert">Browser storage is unavailable. Save before leaving this page.</p>
      )}
    </section>
  );
}
