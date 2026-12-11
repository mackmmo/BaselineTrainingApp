import {ActivityIcon} from '../../components/ActivityIcon.jsx';
import React,{useState} from 'react';
import {ChevronRight,Plus} from 'lucide-react';
import {Tabs,TabsList,TabsTrigger,TabsContent} from '../../components/ui/tabs.jsx';
import {Button} from '../../components/ui/button.jsx';
import {formatDuration,plannedMinutes} from '../../lib/duration.js';
import {weekDates,sessionWorkoutNames,dayActivityTypes} from './homeData.js';

export function WeekSchedule({sessions,today,busy,onInspect,onPlan}) {
 const [selected,setSelected]=useState(today);
 const days=weekDates(today).map(date=>({date,sessions:sessions.filter(s=>s.date===date).sort((a,b)=>(a.position||0)-(b.position||0)||a.id-b.id)}));
 const totals=days.map(day=>day.sessions.reduce((sum,s)=>sum+plannedMinutes(s),0));
 const maximum=Math.max(1,...totals);
 const value=days.some(d=>d.date===selected)?selected:today;
 const dateLabel=date=>new Date(date+'T12:00:00Z').toLocaleDateString(undefined,{month:'short',day:'numeric',timeZone:'UTC'});
 return <section aria-label="Week schedule" className="week-strip">
  <div className="mb-3 flex items-center justify-between gap-2"><p className="eyebrow m-0">Week Schedule</p><span className="text-xs text-muted-foreground" title={`${dateLabel(days[0].date)} – ${dateLabel(days[6].date)}`}>This Week</span></div>
  <Tabs value={value} onValueChange={setSelected}>
   <TabsList className="week-strip-tabs" aria-label="Days of the week">
    {days.map((day,index)=>{
     const weekday=new Date(day.date+'T12:00:00Z').toLocaleDateString(undefined,{weekday:'short',timeZone:'UTC'});
     const missing=day.sessions.some(s=>plannedMinutes(s)===0);
     return <TabsTrigger key={day.date} value={day.date} className="week-strip-day" aria-label={`${weekday} ${dateLabel(day.date)}, ${day.sessions.length?`${formatDuration(totals[index])}${missing?', some durations not set':''}`:'no sessions'}`} aria-current={day.date===today?'date':undefined}>
      <span className="week-strip-weekday">{weekday}</span>
      <span className="week-strip-ring">
       <svg viewBox="0 0 40 40" className="size-full" aria-hidden="true"><circle cx="20" cy="20" r="17" fill="none" stroke="currentColor" strokeWidth="2.5" opacity=".12"/>{totals[index]>0&&<circle cx="20" cy="20" r="17" fill="none" stroke="currentColor" strokeWidth="2.5" pathLength="100" strokeDasharray={`${totals[index]/maximum*100} 100`} strokeLinecap="round" transform="rotate(-90 20 20)"/>}</svg>
       <span>{Number(day.date.slice(-2))}</span>
      </span>
      <span className={`week-strip-dot ${day.sessions.length?'has-sessions':''}`} aria-hidden="true"/>
     </TabsTrigger>;
    })}
   </TabsList>
   <div className="week-strip-activities">
    {days.map(day=><div key={day.date} className="week-strip-activity-group" aria-label={`Activities for ${dateLabel(day.date)}`}>
     {dayActivityTypes(day.sessions).map(activity=><ActivityIcon key={activity} activity={activity}/>)}
    </div>)}
   </div>
   {days.map((day,index)=><TabsContent key={day.date} value={day.date} className="mt-2 min-w-0">
    <div className="mb-1 flex items-center justify-between"><span className="text-xs font-medium">{new Date(day.date+'T12:00:00Z').toLocaleDateString(undefined,{weekday:'long',timeZone:'UTC'})}{totals[index]>0&&` · ${formatDuration(totals[index])}`}</span>{onPlan&&<Button variant="ghost" size="sm" className="h-7 px-2 text-xs" onClick={()=>onPlan(day.date)}><Plus className="size-3"/>Add</Button>}</div>
    {day.sessions.length?<div className="divide-y">{day.sessions.map(session=><Button key={session.id} variant="ghost" disabled={busy} className="h-auto w-full justify-between gap-2 rounded-sm px-1 py-2 text-left whitespace-normal" onClick={()=>onInspect(session.id)}><span className="min-w-0 text-sm font-medium">{sessionWorkoutNames(session).join(' · ')}</span><span className="flex shrink-0 items-center gap-1 text-xs font-normal text-muted-foreground">{plannedMinutes(session)>0?formatDuration(plannedMinutes(session)):'—'}<ChevronRight className="size-3.5"/></span></Button>)}</div>:<p className="py-3 text-sm text-muted-foreground">Nothing planned.</p>}
   </TabsContent>)}
  </Tabs>
 </section>;
}
