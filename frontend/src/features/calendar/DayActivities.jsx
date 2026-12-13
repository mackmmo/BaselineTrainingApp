import {ChevronRight} from 'lucide-react';
import {futurePlan} from '../dashboard/homeData.js';
import {AppButton} from '../../components/app-ui.jsx';
import React,{useState} from 'react';
import {SessionDetails} from '../sessions/SessionInspect.jsx';
import { DragHandle } from '../../components/DragHandle.jsx';
import { protocols, hands, measurements, assessmentResult } from '../assessments/Assessments.jsx';
import { scheduleItems, reorderedKeys } from './dayOrder.js';
export function DayActivities({
  sessions,hasGoals,initialFocus,onInspect,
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
  const [focus,setFocus]=useState(initialFocus?.key);
  const [expanded,setExpanded]=useState(null);
  const all=scheduleItems(sessions,assessments,date);
  const visible=all.filter(item=>!cycleId||item.record.cycle===Number(cycleId));
  if(!visible.length)return hasGoals?null:<p className="py-3 text-sm text-muted-foreground">Nothing scheduled.</p>;

  return <div className="divide-y" data-sort-list>{visible.map((item,index)=>{
    const {record:s,kind,key,workout,duration,exerciseCount}=item;
    const test=kind==='assessment';
    const title=test?[protocols[s.protocol]||'Assessment',measurements[s.measurement]||'Custom'].join(' · '):workout?.name||'No workouts';
    const status={completed:'Completed',in_progress:'In progress',planned:'Planned'}[s.status];
    const meta=[duration,exerciseCount!=null&&exerciseCount+(exerciseCount===1?' exercise':' exercises'),
      test&&s.edge_mm&&s.edge_mm+' mm',test&&s.grip,status].filter(Boolean).join(' · ');
    const open=expanded===key;
    const grouped=!test&&s.workouts?.filter(w=>!w.dropped).length>1;
    function select(){
      if(onInspect) return onInspect(date,{key});
      setFocus(key);
      setExpanded(open?null:key);
    }
    return <article className="py-1" key={key} data-sort-item>
     <div className="flex items-center gap-1">
      {visible.length>1&&<DragHandle name={title} index={index} count={visible.length} disabled={busy}
       onMove={to=>onReorder(date,reorderedKeys(all,visible,index,to))}/>}
      <AppButton type="button" variant="ghost" aria-current={focus===key?'true':undefined}
       aria-haspopup={onInspect?'dialog':undefined} aria-expanded={onInspect?undefined:open}
       className="h-auto min-w-0 flex-1 justify-between gap-2 whitespace-normal py-2 text-left aria-[current=true]:bg-accent aria-[current=true]:ring-1 aria-[current=true]:ring-primary/30"
       onClick={select}>
       <span className="flex min-w-0 flex-col gap-1">
        <strong className="break-words">{title}</strong>
        <small className="font-normal text-muted-foreground">{meta}</small>
       </span>
       <ChevronRight aria-hidden="true" className={open?'rotate-90':''}/>
      </AppButton>
     </div>
     {open&&<div className="my-1 rounded-md border p-2">
      {test?<div className="space-y-2 text-sm">
       <p>{hands[s.hand]}{s.duration_seconds ? ' · '+s.duration_seconds+'s' : ''}</p>
       {s.status==='completed'&&<p>{assessmentResult(s)}</p>}
       <div className="flex flex-wrap gap-2">
        <AppButton disabled={busy} onClick={()=>onAssessment({...s,status:'completed'})}>{s.status==='completed'?'View results':'Record results'}</AppButton>
        {s.status==='planned'&&<AppButton disabled={busy} onClick={()=>onAssessment(s)}>Edit schedule</AppButton>}
        <AppButton className="text-button danger" disabled={busy} onClick={()=>onDeleteAssessment(s)}>Delete assessment</AppButton>
       </div>
      </div>:<>
       <SessionDetails inlineDay session={s} focusedId={grouped?workout?.id:null} busy={busy}
        onEditSession={onEditSession} onDeleteSession={onDelete} onBegin={onBegin}
        onStart={!futurePlan(s,today)&&s.status!=='completed'?()=>onBegin(s):undefined}
        onReorder={onExerciseOrder} onDelete={onDeleteExercise} workouts={workouts} onWorkouts={onWorkouts}/>
       {s.status==='completed'&&<AppButton variant="link" size="sm" disabled={busy} onClick={()=>onBegin(s)}>{grouped?'All results':'Results'}</AppButton>}
      </>}
     </div>}
    </article>;
  })}</div>;
}
