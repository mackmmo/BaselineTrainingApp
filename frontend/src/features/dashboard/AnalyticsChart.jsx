import {assessmentChartData} from './assessmentChartData.js';
import {Button} from '../../components/ui/button.jsx';
import React,{useEffect,useState,lazy,Suspense} from 'react';
import {api} from '../../lib/api.js';
import {AppCard} from '../../components/app-ui.jsx';
import {DataChart} from '../../components/charts/DataChart.jsx';
const AssessmentPlot=lazy(()=>import('../../components/charts/AssessmentPlot.jsx'));
export function AnalyticsChart({chart,sessions,assessments=[],range,controls}){
 const [result,setResult]=useState(null),[error,setError]=useState(''),[loading,setLoading]=useState(true),[retry,setRetry]=useState(0);
 useEffect(()=>{if(chart.metric==='finger_strength')return;let active=true;setLoading(true);setError('');setResult(null);
 api('analytics/','POST',{metric:chart.metric,group:chart.group,start:range.start||null,end:range.end}).then(value=>{if(active)setResult(value);}).catch(e=>{if(active)setError(e.message);}).finally(()=>{if(active)setLoading(false);});
 return ()=>{active=false;};},[chart.metric,chart.group,range.start,range.end,sessions,retry]);
 if(chart.metric==='finger_strength'){
  const result=assessmentChartData(assessments,chart,range);
  return <AppCard className="panel" as="section">{controls}<h2>{chart.title}</h2><p className="text-xs text-muted-foreground">{range.label} · {chart.measurement==='peak_force'?'Peak force':'10-second average'} · {result.unit}</p><p className="text-xs text-muted-foreground">{chart.grip||'Half crimp'} · {chart.edge_mm||20} mm · mean per {chart.group||'day'}</p>{result.missingWeight>0&&<p className="text-xs text-muted-foreground">{result.missingWeight} assessments missing bodyweight omitted.</p>}{result.data.length?<Suspense fallback={<p>Loading chart…</p>}><AssessmentPlot {...result} type={chart.type==='bar'?'bar':'line'}/></Suspense>:<p className="py-6 text-sm text-muted-foreground">No matching assessments in this period.</p>}</AppCard>;
 }
 const data=result?.data||[];
 const unit=result?.unit||(chart.metric==='time'?'min':chart.metric==='rpe'?'RPE':chart.metric==='count'?'count':'sessions');
 const type=chart.metric==='rpe'&&chart.type==='pie'?'bar':chart.type;
 return <AppCard className="panel" as="section">{controls}<h2>{chart.title}</h2><p className="text-xs text-muted-foreground">{range.label} · {chart.metric==='time'?'logged training time':unit}</p>
 {chart.metric==='count'&&<p className="text-xs text-muted-foreground">{['activity','exercise'].includes(chart.group)?'Completed exercises + climbing sessions':'Completed workouts + climbing sessions'} · dropped workouts excluded</p>}
 {result?.unallocated_minutes>0&&<p className="text-xs text-muted-foreground">{result.unallocated_minutes.toFixed(1)} min cannot be assigned to this grouping. Shown as unallocated{['day','week','month'].includes(chart.group)?' within each date total':''}.</p>}
 {chart.metric==='rpe'&&chart.type==='pie'&&<p className="text-xs text-muted-foreground">Average RPE is shown as bars; it isn't a share of a total.</p>}
 {error?<div role="alert" className="py-3 text-sm"><p>{error}</p><Button type="button" variant="outline" size="sm" onClick={()=>setRetry(n=>n+1)}>Retry</Button></div>:loading?<p role="status" className="py-6 text-sm text-muted-foreground">Loading chart…</p>:!data.length?<p className="py-6 text-sm text-muted-foreground">No matching data in this period.</p>:<DataChart data={data} type={type} title={chart.title} unit={unit} integer={['count','sessions'].includes(chart.metric)} dateAxis={['day','week','month'].includes(chart.group)} domain={chart.metric==='rpe'?[0,10]:[0,'auto']}/>}

 </AppCard>;
}
