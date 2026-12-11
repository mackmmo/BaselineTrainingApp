import React,{useState} from 'react';
import {createRoot} from 'react-dom/client';
import {WeekSchedule} from '../src/features/dashboard/WeekSchedule.jsx';
import {SessionInspect} from '../src/features/sessions/SessionInspect.jsx';
import {TooltipProvider} from '../src/components/ui/tooltip.jsx';
import {weekDates} from '../src/features/dashboard/homeData.js';
import '../src/styles/theme.css';

const date=new Date();
const today=`${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}-${String(date.getDate()).padStart(2,'0')}`;
const days=weekDates(today);
const sessions=[
 [0,'Finger strength',45,'training'],[1,'Indoor bouldering',90,'climbing'],
 [2,'Shoulder PT',20,'training'],[3,'Strength',60,'training'],
 [4,'Indoor rope climbing',150,'climbing'],[4,'Recovery',15,'training'],
 [6,'Outdoor sport climbing',240,'climbing'],
].map(([day,name,minutes,kind],index)=>({id:index+1,date:days[day],name,minutes,kind,status:'planned',exercises:[],results:[],...(kind==='climbing'?{climbing_location:day===6?'outdoor':'indoor',climbing_type:day===6?'sport':day===1?'bouldering':'rope',climbs:[]}:{workouts:[{id:index+1,name,minutes,exercises:[],results:[]}]})}));
function Preview(){
 const [inspect,setInspect]=useState(null);
 return <TooltipProvider><main className="mx-auto max-w-2xl p-4 sm:p-8"><p className="mb-4 text-xs text-muted-foreground">Local layout preview · sample sessions</p><section className="rounded-xl border bg-card p-4 sm:p-5"><WeekSchedule sessions={sessions} today={today} onInspect={id=>setInspect(sessions.find(s=>s.id===id))}/></section>{inspect&&<SessionInspect session={inspect} onClose={()=>setInspect(null)}/>}</main></TooltipProvider>;
}
if(import.meta.env.DEV)createRoot(document.getElementById('root')).render(<Preview/>);
