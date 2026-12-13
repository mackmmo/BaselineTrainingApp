import {daySessions,workoutRows,shiftWeek} from '../calendar/dayOrder.js';
import {DayGoals} from '../calendar/Goals.jsx';
import {goalsOn} from '../calendar/goals.js';
import React,{useState} from 'react';
import {Plus,ChevronRight,ChevronLeft} from 'lucide-react';
import {Button} from '../../components/ui/button.jsx';
import {formatDuration,sessionMinutes} from '../../lib/duration.js';
import {weekDates} from './homeData.js';

export function WeekSchedule({sessions,goals,onGoal,today,busy,onDay}) {
 const [selectedDate,setSelectedDate]=useState(today);
 const days=weekDates(selectedDate).map(date=>({date,sessions:daySessions(sessions,date)}));
 const totals=days.map(day=>day.sessions.reduce((sum,s)=>sum+sessionMinutes(s),0));
 const maximum=Math.max(1,...totals);
 const selected=days.find(day=>day.date===selectedDate);
 const rows=workoutRows(selected.sessions);
 const selectedTotal=totals[days.indexOf(selected)];
 const dayLabel=date=>new Date(date+'T12:00:00Z').toLocaleDateString(undefined,{weekday:'long',month:'short',day:'numeric',timeZone:'UTC'});
 const dateLabel=date=>new Date(date+'T12:00:00Z').toLocaleDateString(undefined,{month:'short',day:'numeric',timeZone:'UTC'});
 return <section aria-label="Week schedule" className="week-strip">
  <div className="mb-2 flex flex-wrap items-center justify-between gap-1">
   <p className="eyebrow m-0">Week Schedule</p>
   <div className="flex items-center">
    <Button variant="ghost" size="icon" aria-label="Previous week" onClick={()=>setSelectedDate(shiftWeek(selectedDate,-1))}><ChevronLeft/></Button>
    <Button variant="ghost" size="sm" className="px-1 text-xs" aria-label="Go to today" title="Go to today" onClick={()=>setSelectedDate(today)}>
     {days.some(d=>d.date===today)?'This Week':dateLabel(days[0].date)+' – '+dateLabel(days[6].date)}
    </Button>
    <Button variant="ghost" size="icon" aria-label="Next week" onClick={()=>setSelectedDate(shiftWeek(selectedDate,1))}><ChevronRight/></Button>
   </div>
  </div>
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
    <Button variant="ghost" size="sm" onClick={()=>onDay(selected.date,null,true)}><Plus/>Add</Button>
   </div>
   <DayGoals goals={goals} date={selected.date} onEdit={onGoal}/>
   {selected.sessions.length&&!rows.length?<Button variant="ghost" onClick={()=>onDay(selected.date)}>View day</Button>:rows.length?<div className="divide-y">{rows.map(({record,workout,key,duration,number})=>
    <Button key={key} variant="ghost" disabled={busy} className="h-auto min-h-10 w-full justify-between gap-2 rounded-sm px-1 py-2 text-left whitespace-normal" onClick={()=>onDay(selected.date,{id:record.id,workoutId:workout.id})}>
     <span className="min-w-0 break-words">{rows.length>1&&<span className="block text-xs font-normal text-muted-foreground">Workout {number}</span>}{workout.name}</span>
     <span className="flex shrink-0 items-center gap-1 text-xs font-normal text-muted-foreground">{duration}<ChevronRight className="size-4"/></span>
    </Button>
   )}</div>:!goalsOn(goals,selected.date).length&&<p className="py-2 text-sm text-muted-foreground">Nothing planned.</p>}
  </div>
 </section>;
}
