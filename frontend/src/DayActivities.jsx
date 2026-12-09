import React from 'react';
import {ExerciseInfo} from './ExerciseInfo';
import {protocols, hands, measurements, assessmentResult} from './Assessments';
import {dayActivities, moveItem} from './dayOrder';

function MoveControls({name, index, count, busy, onMove}) {
  return <span className="day-move-controls">
    <button type="button" aria-label={`Move ${name} up`} disabled={busy || index === 0} onClick={() => onMove(index - 1)}>↑</button>
    <button type="button" aria-label={`Move ${name} down`} disabled={busy || index === count - 1} onClick={() => onMove(index + 1)}>↓</button>
  </span>;
}

export function DayActivities({sessions, assessments, date, cycleId, busy, onBegin, onDelete, onAssessment, onDeleteAssessment, onReorder, onExerciseOrder}) {
  const all = dayActivities(sessions, assessments, date);
  const visible = all.filter(x => !cycleId || x.record.cycle === Number(cycleId));
  function moveActivity(index, to) {
    // Keep hidden cycles in their original slots when moving filtered activities.
    const reordered = moveItem(visible, index, to);
    let cursor = 0;
    onReorder(all.map(x => visible.includes(x) ? reordered[cursor++].key : x.key));
  }
  return <div className="day-activity-list">{visible.map(({record:s, kind, key}, index) => <article className="workout-card" key={key}>
    <div className="card-top"><span className="eyebrow">{kind === 'session' ? s.category : 'Assessment'}</span><MoveControls name={kind === 'session' ? s.name : protocols[s.protocol]} index={index} count={visible.length} busy={busy} onMove={to => moveActivity(index, to)}/></div>
    {kind === 'session' ? <>
      <h3>{s.name}</h3><p className="mono">{s.minutes} MIN · {s.exercises.length} EXERCISES</p>
      <ul className="day-exercise-list">{s.exercises.map((exercise, i) => <li key={`${s.id}-${i}-${exercise.name}`}>
        <div className="day-exercise-row"><details><summary>{exercise.name}</summary><p>{exercise.target}</p><ExerciseInfo exercise={exercise} showConfig/></details>
        {s.status !== 'completed' && <MoveControls name={exercise.name} index={i} count={s.exercises.length} busy={busy} onMove={to => onExerciseOrder(s, moveItem(s.exercises.map((_,j) => j), i, to))}/>}</div>
      </li>)}</ul>
      <button className="primary" disabled={busy} onClick={() => onBegin(s)}>{s.status === 'completed' ? 'View results' : s.status === 'in_progress' ? 'Resume' : 'Start'}</button>
      <button className="text-button danger" disabled={busy} onClick={() => onDelete(s)}>Delete session</button>
    </> : <>
      <details className="day-assessment-details"><summary>{protocols[s.protocol]} · {measurements[s.measurement] || 'Custom'}</summary>
        <p>{s.edge_mm} mm · {s.grip} · {hands[s.hand]}{s.duration_seconds ? ` · ${s.duration_seconds}s` : ''}</p>
        {s.status === 'completed' && <p className="mono">Result: {assessmentResult(s)}</p>}
      </details>
      <div className="actions"><button disabled={busy} onClick={() => onAssessment({...s,status:'completed'})}>{s.status === 'completed' ? 'View results' : 'Record results'}</button>
        {s.status === 'planned' && <button disabled={busy} onClick={() => onAssessment(s)}>Edit schedule</button>}
        <button className="text-button danger" disabled={busy} onClick={() => onDeleteAssessment(s)}>Delete assessment</button></div>
    </>}
  </article>)}</div>;
}
