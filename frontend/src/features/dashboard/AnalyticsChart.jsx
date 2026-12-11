import {Button} from '../../components/ui/button.jsx';
import React,{useEffect,useState} from 'react';
import {api} from '../../lib/api.js';
import {AppCard} from '../../components/app-ui.jsx';
const colors=['#496745','#849b64','#bb9750','#617f91','#a57068','#8b7a9c','#777b58'];
export function AnalyticsChart({chart,sessions,range,controls}){
 const [result,setResult]=useState(null),[error,setError]=useState(''),[loading,setLoading]=useState(true),[retry,setRetry]=useState(0);
 useEffect(()=>{let active=true;setLoading(true);setError('');setResult(null);
 api('analytics/','POST',{metric:chart.metric,group:chart.group,start:range.start||null,end:range.end}).then(value=>{if(active)setResult(value);}).catch(e=>{if(active)setError(e.message);}).finally(()=>{if(active)setLoading(false);});
 return ()=>{active=false;};},[chart.metric,chart.group,range.start,range.end,sessions,retry]);
 const data=result?.data||[],total=data.reduce((n,p)=>n+p.value,0),max=Math.max(1,...data.map(p=>p.value));
 const unit=result?.unit||(chart.metric==='time'?'min':chart.metric==='rpe'?'RPE':chart.metric==='count'?'count':'sessions');let offset=0;
 const type=chart.metric==='rpe'&&chart.type==='pie'?'bar':chart.type;
 return <AppCard className="panel" as="section">{controls}<h2>{chart.title}</h2><p className="text-xs text-muted-foreground">{range.label} · {unit}{chart.metric==='time'?' · logged training time':''}</p>
 {chart.metric==='count'&&<p className="text-xs text-muted-foreground">{['activity','exercise'].includes(chart.group)?'Completed exercises + climbing sessions':'Completed workouts + climbing sessions'} · dropped workouts excluded</p>}
 {result?.unallocated_minutes>0&&<p className="text-xs text-muted-foreground">{result.unallocated_minutes.toFixed(1)} min cannot be assigned to this grouping. Shown as unallocated{['day','week','month'].includes(chart.group)?' within each date total':''}.</p>}
 {chart.metric==='rpe'&&chart.type==='pie'&&<p className="text-xs text-muted-foreground">Average RPE is shown as bars; it isn't a share of a total.</p>}
 {error?<div role="alert" className="py-3 text-sm"><p>{error}</p><Button type="button" variant="outline" size="sm" onClick={()=>setRetry(n=>n+1)}>Retry</Button></div>:loading?<p role="status" className="py-6 text-sm text-muted-foreground">Loading chart…</p>:!data.length?<p className="py-6 text-sm text-muted-foreground">No matching data in this period.</p>:<div className="analytics-body" data-chart={type}>
 {type==='pie'&&<svg viewBox="0 0 120 120" className="analytics-pie" role="img" aria-label={chart.title}>{data.map((p,i)=>{const share=p.value/total*100,start=offset;offset+=share;return <circle key={p.label} cx="60" cy="60" r="42" fill="none" stroke={colors[i%colors.length]} strokeWidth="22" pathLength="100" strokeDasharray={`${share} ${100-share}`} strokeDashoffset={-start} transform="rotate(-90 60 60)"><title>{p.label}: {p.value.toFixed(1)} {unit}</title></circle>;})}</svg>}
 {type==='line'&&<svg viewBox="0 0 400 140" className="analytics-line" role="img" aria-label={chart.title}><path d="M20 10V120H380" fill="none" stroke="#bbb"/><polyline fill="none" stroke={colors[0]} strokeWidth="2" points={data.map((p,i)=>`${20+i*360/Math.max(1,data.length-1)},${120-p.value/max*105}`).join(' ')}/>{data.map((p,i)=><circle key={p.label} cx={20+i*360/Math.max(1,data.length-1)} cy={120-p.value/max*105} r="3" fill={colors[0]}><title>{p.label}: {p.value.toFixed(1)} {unit}</title></circle>)}</svg>}
 <ul className="analytics-values">{data.map((p,i)=><li key={p.label}><div className="analytics-value-label"><span>{p.label}</span><span className="shrink-0 tabular-nums">{p.value.toFixed(chart.metric==='count'||chart.metric==='sessions'?0:1)} {unit}{type==='pie'?` · ${(100*p.value/total).toFixed(0)}%`:''}</span></div>{type==='bar'&&<div className="mt-1 h-2 rounded bg-muted"><div className="h-full rounded" style={{width:`${p.value/max*100}%`,background:colors[i%colors.length]}}/></div>}</li>)}</ul>
 </div>}
 </AppCard>;
}
