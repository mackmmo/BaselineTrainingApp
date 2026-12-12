import {sessionDuration} from '../../lib/duration.js';
import {AppCard,AppButton,Disclosure} from '../../components/app-ui.jsx';
import React,{useState} from 'react';
import {SessionInspect} from '../sessions/SessionInspect.jsx';
import {Search} from 'lucide-react';
import { DragHandle } from '../../components/DragHandle.jsx';
import { SessionExercises } from '../sessions/SessionExercises.jsx';
import { protocols, hands, measurements, assessmentResult } from '../assessments/Assessments.jsx';
import { dayActivities, moveItem } from './dayOrder.js';
export function DayActivities({
  sessions,
  assessments,
  date,
  cycleId,
  busy,
  onBegin,
  onEditSession,
  onDelete,
  onAssessment,
  onDeleteAssessment,
  onReorder,
  onExerciseOrder,
  onDeleteExercise,
  workouts,
  onWorkouts
}) {
  const [inspectId,setInspectId]=useState(null);
  const inspected=sessions.find(s=>s.id===inspectId);
  const all = dayActivities(sessions, assessments, date);
  const visible = all.filter(x => !cycleId || x.record.cycle === Number(cycleId));
  function moveActivity(index, to) {
    // Keep hidden cycles in their original slots when moving filtered activities.
    const reordered = moveItem(visible, index, to);
    let cursor = 0;
    onReorder(all.map(x => visible.includes(x) ? reordered[cursor++].key : x.key));
  }
  return <div className="day-activity-list" data-sort-list>{inspected&&<SessionInspect onEditSession={onEditSession} onDeleteSession={onDelete} onBegin={onBegin} session={inspected} onClose={()=>setInspectId(null)} busy={busy} onReorder={onExerciseOrder} onDelete={onDeleteExercise} workouts={workouts} onWorkouts={onWorkouts}/>}{visible.map(({
      record: s,
      kind,
      key
    }, index) => <AppCard className="workout-card" key={key} data-sort-item as="article">
    <div className="card-top"><span className="eyebrow">{kind === 'session' ? s.category : 'Assessment'}</span><DragHandle name={kind === 'session' ? s.name : protocols[s.protocol]} index={index} count={visible.length} disabled={busy} onMove={to => moveActivity(index, to)} /></div>
    {kind === 'session' ? <>
      <div className="flex items-center justify-between gap-2"><h3 className="min-w-0"><AppButton variant="link" className="h-auto p-0 text-left whitespace-normal font-semibold" onClick={()=>setInspectId(s.id)}>{s.name}</AppButton></h3><AppButton variant="ghost" size="icon" aria-label={`View session details for ${s.name}`} onClick={()=>setInspectId(s.id)}><Search aria-hidden="true"/></AppButton></div><>{s.kind!=='climbing'&&<p className="mono">{sessionDuration(s)} · {s.exercises.length} EXERCISES</p>}</>
      <SessionExercises session={s} busy={busy} onReorder={onExerciseOrder} onDelete={onDeleteExercise} workouts={workouts} onWorkouts={onWorkouts} />
      <AppButton className="primary" disabled={busy || s.kind!=='climbing' && s.status === 'planned' && !s.exercises.length} onClick={() => onBegin(s)}>{s.status === 'completed' ? 'View results' : s.status === 'in_progress' ? 'Resume' : 'Start'}</AppButton>
      <AppButton className="text-button danger" disabled={busy} onClick={() => onDelete(s)}>Delete session</AppButton>
    </> : <>
      <Disclosure className="day-assessment-details"><summary>{protocols[s.protocol]} · {measurements[s.measurement] || 'Custom'}</summary>
        <p>{s.edge_mm} mm · {s.grip} · {hands[s.hand]}{s.duration_seconds ? ` · ${s.duration_seconds}s` : ''}</p>
        {s.status === 'completed' && <p className="mono">Result: {assessmentResult(s)}</p>}
      </Disclosure>
      <div className="actions"><AppButton disabled={busy} onClick={() => onAssessment({
            ...s,
            status: 'completed'
          })}>{s.status === 'completed' ? 'View results' : 'Record results'}</AppButton>
        {s.status === 'planned' && <AppButton disabled={busy} onClick={() => onAssessment(s)}>Edit schedule</AppButton>}
        <AppButton className="text-button danger" disabled={busy} onClick={() => onDeleteAssessment(s)}>Delete assessment</AppButton></div>
    </>}
  </AppCard>)}</div>;
}
