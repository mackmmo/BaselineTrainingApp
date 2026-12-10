import React,{useState,useRef} from 'react';
import {GripVertical,Plus,X} from 'lucide-react';
import {Button} from './components/ui/button';
import {AppLabel,AppInput,AppSelect,AppAlert} from './components/app-ui';
import {dashboardRange,dashboardSections,defaultWidgetWidths} from './dashboardData';
import {AnalyticsChart} from './AnalyticsChart';
import {moveItem} from './dayOrder';
import {api} from './api';
export function DashboardGrid({settings,onChange,cards,sessions,range,today,scope,loading}){
 const [draft,setDraft]=useState(null),[saving,setSaving]=useState(false),[error,setError]=useState(''),[target,setTarget]=useState(null);const drag=useRef(null);
 const editing=!!draft,value=draft||settings,charts=value.charts||[];
 const widthFor=key=>value.widths?.[key]||defaultWidgetWidths[key]||(key.startsWith('chart:')?'half':'full');
 const previewRange=editing?dashboardRange(value,today):range;
 const keys=[...value.order.filter(k=>!['next','upcoming'].includes(k)&&value.visible.includes(k)&&cards[k]),...charts.map(c=>'chart:'+c.id)];
 const order=[...new Set([...(value.layout||[]).filter(k=>keys.includes(k)),...keys])];
 const move=(from,to)=>setDraft(d=>({...d,layout:moveItem(order,from,to)}));
 const patchChart=(id,patch)=>setDraft(d=>({...d,charts:d.charts.map(c=>c.id===id?{...c,...patch}:c)}));
 function start(){setDraft({...settings,charts:settings.charts||[],widths:{...defaultWidgetWidths,...settings.widths}});setError('');}
 return <section className="dashboard-builder"><div className="flex flex-wrap items-center justify-end gap-2 mb-3"><div className="mr-auto text-xs"><strong>{previewRange.label}</strong><div>{scope}</div></div>
 {!editing?<Button size="sm" variant="outline" disabled={loading} onClick={start}>Edit dashboard</Button>:<>
 <Button size="sm" variant="outline" disabled={saving||charts.length>=12} onClick={()=>setDraft(d=>({...d,charts:[...d.charts,{id:crypto.randomUUID(),title:'Training time',metric:'time',group:'activity',type:'bar'}]}))}><Plus/>Add chart</Button>
 <Button size="sm" variant="outline" disabled={saving} onClick={()=>setDraft(d=>({...d,layout:[],widths:{...defaultWidgetWidths}}))}>Reset layout</Button>
 <Button size="sm" disabled={saving||charts.some(c=>!c.title.trim())} onClick={async()=>{setSaving(true);setError('');try{onChange(await api('dashboard-preferences/','PUT',{...draft,layout:order}));setDraft(null);}catch(e){setError(e.message);}finally{setSaving(false);}}}>Save dashboard</Button>
 <Button size="sm" variant="outline" disabled={saving} onClick={()=>setDraft(null)}>Cancel</Button></>}
 </div>{error&&<AppAlert>{error}</AppAlert>}
 {editing&&<div className="panel chart-settings mb-3"><AppLabel>Reporting period<AppSelect disabled={saving} value={draft.period} onChange={e=>setDraft(d=>({...d,period:e.target.value}))}><option value="week">This week</option><option value="month">This month</option><option value="28days">Last 28 days</option><option value="all">All dates in selected scope</option><option value="custom">Custom dates</option></AppSelect></AppLabel>
 {draft.period==='custom'&&<div className="form-row"><AppLabel>From<AppInput type="date" value={draft.start||''} onChange={e=>setDraft(d=>({...d,start:e.target.value}))}/></AppLabel><AppLabel>Through<AppInput type="date" min={draft.start||undefined} value={draft.end||''} onChange={e=>setDraft(d=>({...d,end:e.target.value}))}/></AppLabel></div>}
 <div className="flex flex-wrap gap-3">{Object.entries(dashboardSections).filter(([key])=>!['next','upcoming'].includes(key)).map(([key,label])=><AppLabel key={key} className="check"><AppInput type="checkbox" disabled={saving} checked={draft.visible.includes(key)} onChange={e=>setDraft(d=>({...d,visible:e.target.checked?[...d.visible,key]:d.visible.filter(k=>k!==key)}))}/>{label}</AppLabel>)}</div></div>}

 <div className="dashboard-widget-grid">{order.map((key,index)=>{const chart=charts.find(c=>'chart:'+c.id===key),name=chart?.title||dashboardSections[key];return <div key={key} data-widget={key} className={'dashboard-widget '+(widthFor(key)==='half'?'widget-half':'widget-full')+(target===index?' widget-drop-target':'')}>
 {editing&&<div className="widget-toolbar">
 <Button size="icon-sm" variant="ghost" disabled={saving} style={{touchAction:'none'}} aria-label={`Move ${name}`} title="Drag to move; arrow keys also move" onPointerDown={e=>{if(e.button!==0)return;drag.current={index,to:index};e.currentTarget.setPointerCapture(e.pointerId);}} onPointerMove={e=>{if(!drag.current)return;const items=[...e.currentTarget.closest('.dashboard-widget-grid').querySelectorAll('[data-widget]')];const to=items.findIndex(el=>{const r=el.getBoundingClientRect();return e.clientX>=r.left&&e.clientX<=r.right&&e.clientY>=r.top&&e.clientY<=r.bottom;});if(to>=0){drag.current.to=to;setTarget(to);}if(e.clientY>window.innerHeight-45)window.scrollBy(0,12);if(e.clientY<45)window.scrollBy(0,-12);}} onPointerUp={()=>{if(drag.current)move(drag.current.index,drag.current.to);drag.current=null;setTarget(null);}} onPointerCancel={()=>{drag.current=null;setTarget(null);}} onKeyDown={e=>{if(['ArrowUp','ArrowLeft','ArrowDown','ArrowRight'].includes(e.key)){e.preventDefault();move(index,index+(['ArrowUp','ArrowLeft'].includes(e.key)?-1:1));}}}><GripVertical/></Button>
 <span className="min-w-0 flex-1 truncate text-xs">{name}</span><div className="w-28 shrink-0"><AppSelect aria-label={`Width of ${name}`} disabled={saving} value={widthFor(key)} onChange={e=>setDraft(d=>({...d,widths:{...d.widths,[key]:e.target.value}}))}><option value="half">Half width</option><option value="full">Full width</option></AppSelect></div>
 {chart&&<Button size="icon-sm" variant="ghost" aria-label={`Remove chart ${name}`} disabled={saving} onClick={()=>setDraft(d=>({...d,charts:d.charts.filter(c=>c.id!==chart.id)}))}><X/></Button>}
 </div>}
 {editing&&chart&&<div className="chart-settings"><AppLabel>Chart title<AppInput maxLength={120} value={chart.title} onChange={e=>patchChart(chart.id,{title:e.target.value})}/></AppLabel><div className="form-row"><AppLabel>Metric<AppSelect value={chart.metric} onChange={e=>patchChart(chart.id,{metric:e.target.value,group:e.target.value==='time'?'activity':'week'})}><option value="time">Exercise time</option><option value="sessions">Session count</option><option value="rpe">Average RPE</option></AppSelect></AppLabel><AppLabel>Group by<AppSelect value={chart.group} onChange={e=>patchChart(chart.id,{group:e.target.value})}>{(chart.metric==='time'?['activity','exercise','workout','category','day','week','month']:['day','week','month']).map(g=><option key={g}>{g}</option>)}</AppSelect></AppLabel><AppLabel>Chart<AppSelect value={chart.type} onChange={e=>patchChart(chart.id,{type:e.target.value})}>{['bar','pie','line'].map(t=><option key={t}>{t}</option>)}</AppSelect></AppLabel></div></div>}
 {chart?<AnalyticsChart chart={chart} sessions={sessions} range={previewRange}/>:editing?<div className="widget-preview" inert={true}>{cards[key]}</div>:cards[key]}
 </div>;})}</div>
 </section>;
}
