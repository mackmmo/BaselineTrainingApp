import React from 'react';
import {ExerciseInfo} from './ExerciseInfo';
import {moveItem} from './dayOrder';
function MoveControls({name, index, count, busy, onMove}) {
  return <span className="day-move-controls">
    <button type="button" aria-label={`Move ${name} up`} disabled={busy || index === 0} onClick={() => onMove(index - 1)}>↑</button>
    <button type="button" aria-label={`Move ${name} down`} disabled={busy || index === count - 1} onClick={() => onMove(index + 1)}>↓</button>
  </span>;
}

export function SessionExercises({session,busy,onReorder}) {
 return <ul className="day-exercise-list">{session.exercises.map((exercise, i) => <li key={`${session.id}-${i}-${exercise.name}`}>
        <div className="day-exercise-row"><details><summary>{exercise.name}</summary><p>{exercise.target}</p><ExerciseInfo exercise={exercise} showConfig/></details>
        {session.status !== 'completed' && <MoveControls name={exercise.name} index={i} count={session.exercises.length} busy={busy} onMove={to => onReorder(session, moveItem(session.exercises.map((_,j) => j), i, to))}/>}</div>
      </li>)}</ul>;
}
