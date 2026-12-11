import {formatTimer} from './workoutTimer.js';
import {AppCard,AppLabel,AppInput,AppButton,Disclosure} from '../../components/app-ui.jsx';
import React, { useEffect, useRef } from 'react';
import { ExerciseInfo } from '../workouts/ExerciseInfo.jsx';
export function ExerciseFlow({
  session,
  busy,
  onResult,
  onComplete,
  onDelete,
  onDrop
}) {
  const index = session.exercises.findIndex((_, i) => !session.results[i]?.done);
  const finished = session.status === 'completed';
  const heading = useRef(null);
  useEffect(() => {
    heading.current?.focus();
  }, [index]);
  const exercise = session.exercises[index];
  const next = session.exercises.find((_, i) => i > index && !session.results[i]?.done);
  return <div className="exercise-flow">
    {!finished && exercise ? <AppCard className="exercise" key={index} as="article">
      <p className="eyebrow">{exercise.workout_name} · Exercise {index + 1} of {session.exercises.length}</p>
      <h2 ref={heading} tabIndex={-1}>{exercise.name}</h2>
      <p className="mono">{exercise.target}</p>
      <ExerciseInfo exercise={exercise} showConfig />
      <AppLabel>Result (optional)<AppInput maxLength={200} disabled={busy} placeholder="e.g. 5 × 10s at +10 kg" value={session.results[index]?.actual || ''} onChange={e => onResult(index, 'actual', e.target.value)} /></AppLabel>
      <AppButton className="primary exercise-complete" disabled={busy} onClick={() => onComplete(index)}>Complete</AppButton>
      <AppButton type="button" className="text-button danger" disabled={busy} onClick={() => onDelete(index)}>Drop exercise</AppButton>
      <p className="muted exercise-up-next">{next ? `Next: ${next.name}` : 'Next: finish session'}</p>
    </AppCard> : !finished && <h2 className="exercise-flow-done" ref={heading} tabIndex={-1}>No remaining exercises</h2>}
    {!finished && exercise?.workout_id && <AppButton type="button" className="text-button danger" disabled={busy} onClick={() => onDrop(exercise.workout_id)}>Drop {exercise.workout_name}</AppButton>}
    {session.workouts?.filter(w => w.dropped).map(w => <Disclosure className="exercise-review" key={w.id}><summary>{w.name} · Dropped</summary>{w.exercises.map((e, i) => w.results[i]?.done && <p key={e.id || i}>{e.name}: {w.results[i].actual || 'Complete'}</p>)}</Disclosure>)}
    {session.results.some(r => r.done) && <Disclosure className="exercise-review" open={finished}>
      <summary>Completed exercises ({session.results.filter(r => r.done).length})</summary>
      {session.exercises.map((x, i) => session.results[i]?.done && <article key={i}>
        <strong>{i + 1}. {x.name}</strong>{session.timer?.exercise_ms?.[x.id]!=null&&<p className="text-xs text-muted-foreground">{formatTimer(session.timer.exercise_ms[x.id])}</p>}<p className="mono">{x.target}</p>
        <ExerciseInfo exercise={x} showConfig />
        <AppLabel>Result<AppInput maxLength={200} disabled={busy || finished} value={session.results[i]?.actual || ''} onChange={e => onResult(i, 'actual', e.target.value)} /></AppLabel>
      </article>)}
    </Disclosure>}
  </div>;
}
