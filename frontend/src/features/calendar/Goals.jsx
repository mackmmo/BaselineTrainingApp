import React,{useState} from 'react';
import {Flag,Plus} from 'lucide-react';
import {Dialog,DialogContent,DialogHeader,DialogTitle} from '../../components/ui/dialog.jsx';
import {Button} from '../../components/ui/button.jsx';
import {Switch} from '../../components/ui/switch.jsx';
import {AppAlert,AppInput,AppLabel} from '../../components/app-ui.jsx';
import {confirmAction} from '../../components/ConfirmHost.jsx';
import {api} from '../../lib/api.js';
import {goalDays} from '../dashboard/homeData.js';
import {goalDate,goalsOn} from './goals.js';

export function GoalDialog({goal,onClose,onSaved}){
 const [period,setPeriod]=useState(!!goal.performance_start);
 const [date,setDate]=useState(goal.date);
 const [start,setStart]=useState(goal.performance_start||'');
 const [end,setEnd]=useState(goal.performance_end||'');
 const [busy,setBusy]=useState(false),[error,setError]=useState('');
 async function save(data){
  if(!data&&!await confirmAction('Delete “'+goal.name+'” and its performance period?'))return;
  setBusy(true);setError('');
  try{
   const saved=await api(goal.id?'goals/'+goal.id+'/':'goals/',!data?'DELETE':goal.id?'PUT':'POST',data);
   onSaved(saved,goal.id);
  }catch(e){setError(e.message);setBusy(false);}
 }
 return <Dialog open onOpenChange={open=>{if(!open&&!busy)onClose();}}>
  <DialogContent aria-describedby={undefined} className="widget-settings max-h-[90dvh] overflow-y-auto" onOpenAutoFocus={e=>{e.preventDefault();e.currentTarget.querySelector('h2')?.focus();}}>
   <DialogHeader><DialogTitle tabIndex={-1}>{goal.id?'Edit goal':'Add goal'}</DialogTitle></DialogHeader>
   <form className="space-y-4" onSubmit={event=>{
    event.preventDefault();
    const name=new FormData(event.currentTarget).get('name').trim();
    if(!name){setError('Enter a goal name.');return;}
    save({name,date,performance_start:period?start:null,performance_end:period?end:null});
   }}>
    <AppLabel>Goal<AppInput defaultValue={goal.name||''} name="name" required maxLength={120}/></AppLabel>
    <AppLabel>Goal date<AppInput type="date" required value={date} onChange={e=>setDate(e.target.value)}/></AppLabel>
    <label className="flex items-center gap-2 text-sm font-medium"><Switch checked={period} onCheckedChange={setPeriod}/>Performance period</label>
    {period&&<div className="grid gap-3 min-[440px]:grid-cols-2">
     <AppLabel>Start<AppInput type="date" required value={start} onChange={e=>setStart(e.target.value)}/></AppLabel>
     <AppLabel>End<AppInput type="date" required min={start||undefined} value={end} onChange={e=>setEnd(e.target.value)}/></AppLabel>
    </div>}
    {error&&<AppAlert>{error}</AppAlert>}
    <div className="flex flex-wrap justify-end gap-2">
     {goal.id&&<Button type="button" variant="ghost" className="mr-auto text-destructive" disabled={busy} onClick={()=>save(null)}>Delete</Button>}
     <Button type="button" variant="outline" disabled={busy} onClick={onClose}>Cancel</Button>
     <Button type="submit" disabled={busy}>Save goal</Button>
    </div>
   </form>
  </DialogContent>
 </Dialog>;
}

function GoalRow({goal,onEdit,today}){
 const days=today?goalDays(today,goal.date):null;
 return <Button variant="ghost" className="flex h-auto w-full items-start justify-start gap-2 px-1 py-2 text-left whitespace-normal" onClick={()=>onEdit(goal)}>
  <Flag className="mt-0.5 shrink-0 text-amber-700" aria-hidden="true"/>
  <span className="min-w-0 flex-1 break-words">
   <strong>{goal.name}</strong>
   <span className="block text-xs font-normal text-muted-foreground">{'Goal · '+goalDate(goal.date)}</span>
   {goal.performance_start&&<span className="block text-xs font-normal text-violet-700">Performance · {goalDate(goal.performance_start)} – {goalDate(goal.performance_end)}</span>}
  </span>
  {days!==null&&days>=0&&<strong className="text-xs">{days?(days>=7?Math.floor(days/7)+'w ':'')+days%7+'d':'Today'}</strong>}
 </Button>;
}

export function DayGoals({goals,date,onEdit}){
 return goalsOn(goals,date).map(goal=><GoalRow key={goal.id} goal={goal} onEdit={onEdit}/>);
}

export function GoalWidget({goals,today,onEdit}){
 const active=goals.filter(g=>g.date>=today||g.performance_end>=today);
 const past=goals.filter(g=>!active.includes(g)).reverse();
 const row=g=><GoalRow key={g.id} goal={g} today={today} onEdit={onEdit}/>;
 return <>
  <div className="home-card-line"><h2>Training goals</h2><Button size="sm" variant="outline" onClick={()=>onEdit({date:today})}><Plus/>Add goal</Button></div>
  <div className="max-h-64 divide-y overflow-auto">{active.map(row)}</div>
  {!active.length&&<p className="py-2 text-sm text-muted-foreground">No upcoming goals.</p>}
  {!!past.length&&<details><summary className="cursor-pointer py-2 text-xs font-medium">Past goals ({past.length})</summary>{past.map(row)}</details>}
 </>;
}
