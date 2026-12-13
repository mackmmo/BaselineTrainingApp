import {ChevronRight} from 'lucide-react';
import {futurePlan} from '../dashboard/homeData.js';
import {AppButton,Disclosure} from '../../components/app-ui.jsx';
import React,{useState} from 'react';
import {SessionDetails} from '../sessions/SessionInspect.jsx';
import { DragHandle } from '../../components/DragHandle.jsx';
import { protocols, hands, measurements, assessmentResult } from '../assessments/Assessments.jsx';
import { dayActivities, workoutRows, moveItem } from './dayOrder.js';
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
  const [focus,setFocus]=useState(initialFocus ? {...initialFocus,collapsed:true} : null);
  const all = dayActivities(sessions, assessments, date);
  const visible = all.filter(x => !cycleId || x.record.cycle === Number(cycleId));
  function moveActivity(index, to) {
    // Keep hidden cycles in their original slots when moving filtered activities.
    const reordered = moveItem(visible, index, to);
    let cursor = 0;
    onReorder(all.map(x => visible.includes(x) ? reordered[cursor++].key : x.key));
  }
  if(!visible.length)return hasGoals?null:<p className="py-4 text-sm text-muted-foreground">Nothing scheduled.</p>;
  const workoutsForDay=workoutRows(visible.filter(x=>x.kind==='session').map(x=>x.record));
  return <div className="divide-y" data-sort-list>{visible.map(({record:s,kind,key},index)=>{
   const rows=workoutsForDay.filter(row=>row.record===s);
   const grouped=rows.length>1;
   const open=!focus?.collapsed && focus?.id===s.id && (focus.all || focus.workoutId==null ||
    rows.some(row=>row.workout.id===focus.workoutId));
   const full=open&&grouped&&focus.all;
   function details(focusedId){
    return <div className="mt-2 rounded-md border p-2">
     {grouped&&!full&&<AppButton variant="link" size="sm" onClick={()=>setFocus({id:s.id,all:true})}>View all {rows.length} workouts</AppButton>}
     <SessionDetails inlineDay key={focusedId??'all'} session={s} focusedId={focusedId} busy={busy}
      onEditSession={onEditSession} onDeleteSession={onDelete} onBegin={onBegin}
      onStart={!futurePlan(s,today)&&s.status!=='completed'?()=>onBegin(s):undefined}
      onReorder={onExerciseOrder} onDelete={onDeleteExercise} workouts={workouts} onWorkouts={onWorkouts}/>
    </div>;
   }
   return <article className="py-2" key={key} data-sort-item>
    <div className="flex items-start gap-2">
    {visible.length>1&&<DragHandle name={kind==='session'?rows.map(r=>r.workout.name).join(', ')||s.name:protocols[s.protocol]} index={index} count={visible.length} disabled={busy} onMove={to=>moveActivity(index,to)}/>}
    {kind==='session'?<div className="min-w-0 flex-1 divide-y">
     {rows.map(({workout,number,duration,exerciseCount,key})=>{
      const selected=focus?.id===s.id && focus.workoutId===workout.id && !focus.all;
      const expanded=selected && !focus.collapsed;
      const meta=[duration,exerciseCount!=null&&exerciseCount+(exerciseCount===1?' exercise':' exercises'),
       s.status==='completed'?'Completed':s.status==='in_progress'?'In progress':''].filter(Boolean).join(' · ');
      return <div key={key} className="py-1">
       <AppButton type="button" variant="ghost" aria-current={selected?'true':undefined} aria-expanded={expanded}
        className="h-auto w-full justify-between gap-2 whitespace-normal py-2 text-left aria-[current=true]:bg-accent aria-[current=true]:ring-1 aria-[current=true]:ring-primary/30"
        onClick={()=>setFocus({id:s.id,workoutId:workout.id,collapsed:expanded})}>
        <span className="flex min-w-0 flex-col gap-1">
         {workoutsForDay.length>1&&<span className="text-xs font-medium text-muted-foreground">Workout {number}</span>}
         <strong className="break-words">{workout.name}</strong>
         {meta&&<small className="font-normal text-muted-foreground">{meta}</small>}
        </span>
        <ChevronRight aria-hidden="true" className={expanded?'rotate-90':''}/>
       </AppButton>
       {expanded&&details(grouped?workout.id:null)}
      </div>;
     })}
     {!rows.length&&<AppButton variant="ghost" onClick={()=>setFocus(open?null:{id:s.id})}>No workouts</AppButton>}
     {(full||(!rows.length&&open))&&details(null)}
     {s.status==='completed'&&<AppButton variant="link" size="sm" disabled={busy} onClick={()=>onBegin(s)}>{grouped?'All results':'Results'}</AppButton>}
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
  </article>;
  })}</div>;
}
