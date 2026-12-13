import {chartLabels} from './chartLabels.js';
import {WidgetSettings} from './WidgetSettings.jsx';
import React,{useState,useRef} from 'react';
import {GripVertical,Plus,Settings2} from 'lucide-react';
import {Popover,PopoverContent,PopoverTrigger} from '../../components/ui/popover.jsx';
import {Button} from '../../components/ui/button.jsx';
import {AppAlert} from '../../components/app-ui.jsx';
import {dashboardRange,dashboardSections,defaultWidgetWidths} from './dashboardData.js';
import {AnalyticsChart} from './AnalyticsChart.jsx';
import {moveItem} from '../calendar/dayOrder.js';
import {api} from '../../lib/api.js';
export function DashboardGrid({settings,onChange,cards,sessions,assessments,range,today,scope,loading}){
 const [draft,setDraft]=useState(null),[saving,setSaving]=useState(false),[error,setError]=useState(''),[target,setTarget]=useState(null),[editingKey,setEditingKey]=useState(null),[addOpen,setAddOpen]=useState(false);const drag=useRef(null);
 const editing=!!draft,value=settings,charts=value.charts||[];
 const widthFor=key=>value.widths?.[key]||defaultWidgetWidths[key]||(key.startsWith('chart:')?'half':'full');
 const periodFor=key=>value.widgetPeriods?.[key]||settings;
 async function persist(next){setSaving(true);setError('');try{onChange(await api('dashboard-preferences/','PUT',next));setDraft(null);setEditingKey(null);}catch(e){setError(e.message);}finally{setSaving(false);}}
 const patchPeriod=(key,patch)=>setDraft(d=>({...d,widgetPeriods:{...d.widgetPeriods,[key]:{period:d.period,start:d.start,end:d.end,...d.widgetPeriods?.[key],...patch}}}));
 const keys=[...value.order.filter(k=>!['next','upcoming'].includes(k)&&value.visible.includes(k)&&cards[k]),...charts.map(c=>'chart:'+c.id)];
 const order=[...new Set([...(value.layout||[]).filter(k=>keys.includes(k)),...keys])];
 const move=(from,to)=>persist({...settings,layout:moveItem(order,from,to)});
 const patchChart=(id,patch)=>setDraft(d=>({...d,charts:d.charts.map(c=>c.id===id?{...c,...patch}:c)}));
 function start(key){setEditingKey(key);setDraft({...settings,charts:settings.charts||[],widths:{...defaultWidgetWidths,...settings.widths}});setError('');}
 const current=draft?.charts.find(chart=>'chart:'+chart.id===editingKey);
 const existing=!current||charts.some(chart=>chart.id===current.id);
 function remove(){
  const { [editingKey]:removedWidth,...widths }=settings.widths||{};
  const { [editingKey]:removedPeriod,...widgetPeriods }=settings.widgetPeriods||{};
  persist(current?{...settings,widths,widgetPeriods,layout:order.filter(key=>key!==editingKey),charts:charts.filter(chart=>chart.id!==current.id)}
   :{...settings,visible:settings.visible.filter(key=>key!==editingKey)});
 }
 return <section className="dashboard-builder">
 {draft&&<WidgetSettings sessions={sessions} widget={editingKey} chart={current} draft={draft} setDraft={setDraft}
  period={draft.widgetPeriods?.[editingKey]||draft} patchPeriod={patchPeriod}
  width={draft.widths?.[editingKey]||widthFor(editingKey)} patchChart={patchChart}
  saving={saving} error={error} onCancel={()=>{setError('');setDraft(null);setEditingKey(null);}}
  onRemove={existing?remove:null} onSave={()=>persist({...draft,layout:existing?order:[...order,editingKey]})}/>}
 <div className="flex justify-end mb-3">
 <Popover open={addOpen} onOpenChange={setAddOpen}><PopoverTrigger asChild><Button size="sm" variant="outline" disabled={loading||saving||editing}><Plus/>Add widget</Button></PopoverTrigger><PopoverContent align="end" className="w-56 space-y-1">
 <Button variant="ghost" className="w-full justify-start" disabled={charts.length>=12} onClick={()=>{setAddOpen(false);setError('');const id=crypto.randomUUID();setDraft({...settings,charts:[...charts,{id,title:'Training time',metric:'time',group:'activity',type:'bar'}]});setEditingKey('chart:'+id);}}>Chart</Button>
 {Object.entries(dashboardSections).filter(([key])=>!['next','upcoming'].includes(key)&&!value.visible.includes(key)).map(([key,label])=><Button key={key} variant="ghost" className="w-full justify-start" onClick={()=>{setAddOpen(false);persist({...settings,visible:[...settings.visible,key]});}}>{label}</Button>)}
 </PopoverContent></Popover></div>{!editing&&error&&<AppAlert>{error}</AppAlert>}
 <div className="dashboard-widget-grid">{order.map((key,index)=>{const chart=charts.find(c=>'chart:'+c.id===key),name=chart?chartLabels(chart).title:dashboardSections[key];const controls=<>
 {<div className="widget-toolbar">
 <Button size="icon-sm" variant="ghost" disabled={loading||saving||editing} style={{touchAction:'none'}} aria-label={`Move ${name}`} title="Drag to move; arrow keys also move" onPointerDown={e=>{if(e.button!==0)return;drag.current={index,to:index};e.currentTarget.setPointerCapture(e.pointerId);}} onPointerMove={e=>{if(!drag.current)return;const items=[...e.currentTarget.closest('.dashboard-widget-grid').querySelectorAll('[data-widget]')];const to=items.findIndex(el=>{const r=el.getBoundingClientRect();return e.clientX>=r.left&&e.clientX<=r.right&&e.clientY>=r.top&&e.clientY<=r.bottom;});if(to>=0){drag.current.to=to;setTarget(to);}if(e.clientY>window.innerHeight-45)window.scrollBy(0,12);if(e.clientY<45)window.scrollBy(0,-12);}} onPointerUp={()=>{if(drag.current)move(drag.current.index,drag.current.to);drag.current=null;setTarget(null);}} onPointerCancel={()=>{drag.current=null;setTarget(null);}} onKeyDown={e=>{if(['ArrowUp','ArrowLeft','ArrowDown','ArrowRight'].includes(e.key)){e.preventDefault();move(index,index+(['ArrowUp','ArrowLeft'].includes(e.key)?-1:1));}}}><GripVertical/></Button>
 <Button size="icon-sm" variant="ghost" disabled={loading||saving||(editing&&editingKey!==key)} aria-label={`Settings for ${name}`} onClick={()=>editingKey===key?(setDraft(null),setEditingKey(null)):start(key)}><Settings2/></Button>
 </div>}
 </>;
 return <div key={key} data-widget={key} className={'dashboard-widget '+(widthFor(key)==='half'?'widget-half':widthFor(key)==='third'?'widget-third':'widget-full')+(target===index?' widget-drop-target':'')}>
 {chart?<AnalyticsChart assessments={assessments} chart={chart} sessions={sessions} range={dashboardRange(periodFor(key),today)} controls={controls}/>:React.cloneElement(cards[key],{},<>{controls}{cards[key].props.children}</>)}
 </div>;})}</div>
 </section>;
}
