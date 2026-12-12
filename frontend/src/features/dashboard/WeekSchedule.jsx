import {DayGoals} from '../calendar/Goals.jsx';
import {goalsOn} from '../calendar/goals.js';
import React,{useState} from 'react';
import {Plus,ChevronRight} from 'lucide-react';
import {Button} from '../../components/ui/button.jsx';
import {formatDuration,sessionMinutes,sessionDuration} from '../../lib/duration.js';
import {weekDates,sessionWorkoutNames} from './homeData.js';

export function WeekSchedule({sessions,goals,onGoal,today,busy,onInspect,onPlan}) {
 const days=weekDates(today).map(date=>({date,sessions:sessions.filter(s=>s.date===date).sort((a,b)=>(a.position||0)-(b.position||0)||a.id-b.id)}));
 const totals=days.map(day=>day.sessions.reduce((sum,s)=>sum+sessionMinutes(s),0));
 const maximum=Math.max(1,...totals);
 const [selectedDate,setSelectedDate]=useState(today);
 const selected=days.find(day=>day.date===selectedDate)??days.find(day=>day.date===today);
 const selectedTotal=totals[days.indexOf(selected)];
 const dayLabel=date=>new Date(date+'T12:00:00Z').toLocaleDateString(undefined,{weekday:'long',month:'short',day:'numeric',timeZone:'UTC'});
 const dateLabel=date=>new Date(date+'T12:00:00Z').toLocaleDateString(undefined,{month:'short',day:'numeric',timeZone:'UTC'});
 return <section aria-label="Week schedule" className="week-strip">
  <div className="mb-3 flex items-center justify-between gap-2"><p className="eyebrow m-0">Week Schedule</p><span className="text-xs text-muted-foreground" title={`${dateLabel(days[0].date)} – ${dateLabel(days[6].date)}`}>This Week</span></div>
  <div className="week-strip-tabs" role="group" aria-label="Days of the week">
    {days.map((day,index)=>{
     const weekday=new Date(day.date+'T12:00:00Z').toLocaleDateString(undefined,{weekday:'short',timeZone:'UTC'});
     const missing=day.sessions.some(s=>sessionMinutes(s)===0);
     return <Button key={day.date} onClick={()=>setSelectedDate(day.date)} type="button" variant="ghost" className="week-strip-day" aria-label={`${weekday} ${dateLabel(day.date)}, ${day.sessions.length?`${formatDuration(totals[index])}${missing?', some durations not set':''}`:'no sessions'}`} aria-pressed={day===selected} aria-current={day.date===today?'date':undefined}>
      <span className="week-strip-weekday">{weekday}</span>
      <span className="week-strip-ring">
       <svg viewBox="0 0 40 40" className="size-full" aria-hidden="true"><circle cx="20" cy="20" r="17" fill="none" stroke="currentColor" strokeWidth="2.5" opacity=".12"/>{totals[index]>0&&<circle cx="20" cy="20" r="17" fill="none" stroke="currentColor" strokeWidth="2.5" pathLength="100" strokeDasharray={`${totals[index]/maximum*100} 100`} strokeLinecap="round" transform="rotate(-90 20 20)"/>}</svg>
       <span>{Number(day.date.slice(-2))}</span>
      </span>
      <span className={`week-strip-dot ${day.date===today?'is-today':''}`} aria-hidden="true"/>
     </Button>;
    })}
  </div>
  <div className="mt-3 border-t pt-2" aria-label="Selected day" role="region">
   <div className="flex items-center justify-between gap-2">
    <span aria-live="polite" className="text-sm font-medium">{dayLabel(selected.date)}{selectedTotal>0&&<span className="ml-2 text-xs text-muted-foreground">{formatDuration(selectedTotal)}</span>}</span>
    <Button variant="ghost" size="sm" onClick={()=>onPlan(selected.date)}><Plus/>Add</Button>
   </div>
   <DayGoals goals={goals} date={selected.date} onEdit={onGoal}/>
   {selected.sessions.length?<div className="divide-y">{selected.sessions.map(session=>{
    return <Button key={session.id} variant="ghost" disabled={busy} className="h-auto min-h-10 w-full justify-between gap-2 rounded-sm px-1 py-2 text-left whitespace-normal" onClick={()=>onInspect(session.id)}>
     <span className="min-w-0 break-words">{sessionWorkoutNames(session).join(' · ')}</span>
     <span className="flex shrink-0 items-center gap-1 text-xs font-normal text-muted-foreground">{session.status==='completed'&&session.effort&&`RPE ${session.effort} · `}{sessionDuration(session)}<ChevronRight className="size-4"/></span>
    </Button>;
   })}</div>:!goalsOn(goals,selected.date).length&&<p className="py-2 text-sm text-muted-foreground">Nothing planned.</p>}
  </div>
 </section>;
}
