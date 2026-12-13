import {futurePlan} from '../dashboard/homeData.js';
import {sessionDuration} from '../../lib/duration.js';
import {AppButton,Disclosure} from '../../components/app-ui.jsx';
import React,{useState} from 'react';
import {SessionDetails} from '../sessions/SessionInspect.jsx';
import { DragHandle } from '../../components/DragHandle.jsx';
import { protocols, hands, measurements, assessmentResult } from '../assessments/Assessments.jsx';
import { dayActivities, dayWorkouts, moveItem } from './dayOrder.js';
export function DayActivities({
  sessions,hasGoals,initialFocus,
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
  const [focus,setFocus]=useState(initialFocus);
  const all = dayActivities(sessions, assessments, date);
  const visible = all.filter(x => !cycleId || x.record.cycle === Number(cycleId));
  function moveActivity(index, to) {
    // Keep hidden cycles in their original slots when moving filtered activities.
    const reordered = moveItem(visible, index, to);
    let cursor = 0;
    onReorder(all.map(x => visible.includes(x) ? reordered[cursor++].key : x.key));
  }
  if(!visible.length)return hasGoals?null:<p className="py-4 text-sm text-muted-foreground">Nothing scheduled.</p>;
  const groups=visible.filter(x=>x.kind==='session').map(x=>x.record);
  return <div className="divide-y" data-sort-list>{visible.map(({record:s,kind,key},index)=>{
   const rows=kind==='session'?dayWorkouts(s):[];
   const open=focus?.id===s.id;
   const focusedId=open&&rows.length>1?rows.find(w=>w.id===focus.workoutId)?.id:null;
   return <article className="py-3" key={key} data-sort-item>
    <div className="flex items-center gap-2">
    {visible.length>1&&<DragHandle name={kind==='session'?s.name:protocols[s.protocol]} index={index} count={visible.length} disabled={busy} onMove={to=>moveActivity(index,to)}/>}
    {kind==='session'?<div className="min-w-0 flex-1">
     {groups.length>1&&<p className="text-xs font-semibold text-muted-foreground">Session {groups.indexOf(s)+1}</p>}
     {(rows.length?rows:[{id:null,name:'No workouts'}]).map(w=>
      <AppButton key={w.id??'legacy'} variant="ghost" aria-expanded={open&&(!focusedId||focusedId===w.id)}
       className="h-auto min-h-9 w-full justify-start whitespace-normal text-left px-1"
       onClick={()=>setFocus(open&&(!focusedId||focusedId===w.id)?null:{id:s.id,workoutId:w.id})}>
       <strong className="max-w-full break-words">{w.name}</strong>
      </AppButton>)}
     <small className="font-normal text-muted-foreground">{sessionDuration(s)}{s.kind!=='climbing'&&' · '+s.exercises.length+(s.exercises.length===1?' exercise':' exercises')}{s.status==='completed'&&' · Completed'}{s.status==='in_progress'&&' · In progress'}</small>
     {s.status==='completed'&&<AppButton variant="link" size="sm" disabled={busy} onClick={()=>onBegin(s)}>Results</AppButton>}
    </div>:<div className="min-w-0 flex-1">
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
    </div>
    {kind==='session'&&open&&<div className="mt-2 rounded-md border p-2">
     {focusedId&&<div className="flex items-center justify-between gap-2"><strong>{rows.find(w=>w.id===focusedId).name}</strong>
      <AppButton variant="link" size="sm" onClick={()=>setFocus({id:s.id})}>Full session</AppButton></div>}
     <SessionDetails inlineDay key={focusedId??'all'} session={s} focusedId={focusedId} busy={busy}
      onEditSession={onEditSession} onDeleteSession={onDelete} onBegin={onBegin}
      onStart={!futurePlan(s,today)&&s.status!=='completed'?()=>onBegin(s):undefined}
      onReorder={onExerciseOrder} onDelete={onDeleteExercise} workouts={workouts} onWorkouts={onWorkouts}/>
    </div>}
  </article>;
  })}</div>;
}
