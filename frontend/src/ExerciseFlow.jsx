import React, {useEffect, useRef} from 'react';
import {ExerciseInfo} from './ExerciseInfo';

export function ExerciseFlow({session, busy, onResult, onComplete}) {
  const index = session.exercises.findIndex((_, i) => !session.results[i]?.done);
  const finished = session.status === 'completed';
  const heading = useRef(null);
  useEffect(() => { heading.current?.focus(); }, [index]);
  const exercise = session.exercises[index];
  const next = session.exercises.find((_, i) => i > index && !session.results[i]?.done);
  return <div className="exercise-flow">
    {!finished && exercise ? <article className="exercise" key={index}>
      <p className="eyebrow">Exercise {index + 1} of {session.exercises.length}</p>
      <h2 ref={heading} tabIndex={-1}>{exercise.name}</h2>
      <p className="mono">{exercise.target}</p>
      <ExerciseInfo exercise={exercise} showConfig/>
      <label>Result (optional)<input maxLength={200} disabled={busy} placeholder="e.g. 5 × 10s at +10 kg" value={session.results[index]?.actual || ''} onChange={e => onResult(index, 'actual', e.target.value)}/></label>
      <button className="primary exercise-complete" disabled={busy} onClick={() => onComplete(index)}>Complete</button>
      <p className="muted exercise-up-next">{next ? `Next: ${next.name}` : 'Next: finish workout'}</p>
    </article> : !finished && <h2 className="exercise-flow-done" ref={heading} tabIndex={-1}>Exercises complete</h2>}
    {session.results.some(r => r.done) && <details className="exercise-review" open={finished}>
      <summary>Completed exercises ({session.results.filter(r => r.done).length})</summary>
      {session.exercises.map((x, i) => session.results[i]?.done && <article key={i}>
        <strong>{i + 1}. {x.name}</strong><p className="mono">{x.target}</p>
        <ExerciseInfo exercise={x} showConfig/>
        <label>Result<input maxLength={200} disabled={busy || finished} value={session.results[i]?.actual || ''} onChange={e => onResult(i, 'actual', e.target.value)}/></label>
      </article>)}
    </details>}
  </div>;
}
