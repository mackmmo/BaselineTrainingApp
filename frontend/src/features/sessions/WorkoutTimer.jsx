import {allocateTime,exerciseElapsed,currentExerciseId} from './exerciseTiming.js';
import {AppButton,Disclosure,AppLabel,AppInput} from '../../components/app-ui.jsx';
import React, { useEffect, useState } from 'react';
import { elapsedMs, startTimer, stopTimer, formatTimer, cacheTimer } from './workoutTimer.js';
export function WorkoutTimer({
  user,
  session,
  onChange,
  disabled
}) {
  const [now, setNow] = useState(Date.now),
    [cacheError, setCacheError] = useState(false);
  const timer = session.timer;
  useEffect(() => {
    if (disabled || timer.running_since == null) return;
    const interval = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(interval);
  }, [timer.running_since, disabled]);
  function change(next) {
    setNow(Date.now());
    setCacheError(!cacheTimer(user, session.id, next));
    onChange(next);
  }
  return <section className="workout-timer" aria-label="Workout timer"><div><span>Session time</span><strong role="timer">{formatTimer(disabled && timer.started_at == null ? (session.actual_minutes || 0) * 60000 : elapsedMs(timer, disabled ? timer.stopped_at ?? Date.now() : now))}</strong>{currentExerciseId(session)&&<small>Current exercise · {formatTimer(exerciseElapsed(timer,currentExerciseId(session),now))}</small>}</div>{!disabled && <AppButton type="button" onClick={() => change(timer.running_since == null ? startTimer(timer) : stopTimer(timer))}>{timer.running_since != null ? 'Pause timer' : timer.started_at == null ? 'Start timer' : 'Resume timer'}</AppButton>}{!disabled && timer.running_since == null && timer.started_at != null && <Disclosure className="timer-adjust"><summary>Adjust time</summary><AppLabel>Elapsed minutes<AppInput type="number" min="1" max="1440" step="1" value={Math.max(1, Math.round(timer.elapsed_ms / 60000))} onChange={e => {
          const minutes = Number(e.target.value);
          if (Number.isInteger(minutes) && minutes >= 1 && minutes <= 1440) change({
            ...allocateTime(timer),
            exercise_anchor_ms: minutes * 60000,
            elapsed_ms: minutes * 60000,
            updated_at: Date.now()
          });
        }} /></AppLabel></Disclosure>}{cacheError && <p role="alert">Browser storage is unavailable. Save before leaving this page.</p>}</section>;
}
