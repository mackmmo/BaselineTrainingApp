import {futurePlan} from '../dashboard/homeData.js';
import {sessionDuration} from '../../lib/duration.js';
import {AppButton,Disclosure} from '../../components/app-ui.jsx';
import React,{useState} from 'react';
import {SessionInspect} from '../sessions/SessionInspect.jsx';
import { DragHandle } from '../../components/DragHandle.jsx';
import { protocols, hands, measurements, assessmentResult } from '../assessments/Assessments.jsx';
import { dayActivities, moveItem } from './dayOrder.js';
export function DayActivities({
  sessions,hasGoals,
  assessments,
  date,today,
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
  if(!visible.length)return hasGoals?null:<p className="py-4 text-sm text-muted-foreground">Nothing scheduled.</p>;
  return <div className="divide-y" data-sort-list>{inspected&&<SessionInspect onEditSession={onEditSession} onDeleteSession={onDelete} onBegin={onBegin}
      onStart={!futurePlan(inspected,today)&&inspected.status!=='completed'?()=>{
       setInspectId(null);
       onBegin(inspected);
      }:undefined}
      session={inspected} onClose={()=>setInspectId(null)} busy={busy} onReorder={onExerciseOrder} onDelete={onDeleteExercise} workouts={workouts} onWorkouts={onWorkouts}/>}{visible.map(({
      record: s,
      kind,
      key
    }, index) => <article className="flex items-center gap-2 py-3" key={key} data-sort-item>
    {visible.length>1&&<DragHandle name={kind==='session'?s.name:protocols[s.protocol]} index={index} count={visible.length} disabled={busy} onMove={to=>moveActivity(index,to)}/>}
    {kind==='session'?<>
     <AppButton variant="ghost" className="h-auto flex-1 min-w-0 flex-col items-start gap-1 px-1 whitespace-normal text-left" onClick={()=>setInspectId(s.id)}>
      <strong className="max-w-full break-words">{s.kind==='climbing'?s.name:s.workouts?.filter(w=>!w.dropped).map(w=>w.name).join(' · ')||s.name}</strong>
      <small className="font-normal text-muted-foreground">{sessionDuration(s)}{s.kind!=='climbing'&&' · '+s.exercises.length+(s.exercises.length===1?' exercise':' exercises')}{s.status==='completed'&&' · Completed'}{s.status==='in_progress'&&' · In progress'}</small>
     </AppButton>
     {s.status==='completed'&&<AppButton disabled={busy} onClick={()=>onBegin(s)}>Results</AppButton>}
    </>:<div className="min-w-0 flex-1">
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
    </div>}
  </article>)}</div>;
}
