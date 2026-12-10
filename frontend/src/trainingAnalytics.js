import {activityLabel} from './activityTypes.js';
export function chartData(sessions,range,chart){
 const sums=new Map();
 const add=(key,value)=>{const p=sums.get(key)||{label:key,value:0,count:0};p.value+=value;p.count++;sums.set(key,p);};
 const bucket=date=>{if(chart.group==='month')return date.slice(0,7);if(chart.group==='week'){const d=new Date(date+'T12:00:00Z');d.setUTCDate(d.getUTCDate()-((d.getUTCDay()+6)%7));return d.toISOString().slice(0,10);}return date;};
 for(const s of sessions.filter(s=>s.status==='completed'&&(!range.start||s.date>=range.start)&&s.date<=range.end)){
  if(chart.metric!=='time'){if(chart.metric==='sessions')add(bucket(s.date),1);else if(s.effort!=null)add(bucket(s.date),s.effort);continue;}
  for(const w of s.workouts||[])for(const e of w.exercises){const ms=s.timer?.exercise_ms?.[e.id];if(!(ms>0))continue;const key=chart.group==='activity'?activityLabel(e.activity):chart.group==='exercise'?e.name:chart.group==='workout'?w.name:chart.group==='category'?w.category:bucket(s.date);add(key,ms/60000);}
 }
 return [...sums.values()].map(p=>({...p,value:chart.metric==='rpe'?p.value/p.count:p.value})).sort((a,b)=>['day','week','month'].includes(chart.group)?a.label.localeCompare(b.label):b.value-a.value);
}
