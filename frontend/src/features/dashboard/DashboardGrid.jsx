import {dashboardPeriods} from './dashboardData.js';
import React,{useState,useRef} from 'react';
import {GripVertical,Plus,X,Settings2} from 'lucide-react';
import {Popover,PopoverContent,PopoverTrigger} from '../../components/ui/popover.jsx';
import {Button} from '../../components/ui/button.jsx';
import {AppLabel,AppInput,AppSelect,AppAlert} from '../../components/app-ui.jsx';
import {dashboardRange,dashboardSections,defaultWidgetWidths} from './dashboardData.js';
import {AnalyticsChart} from './AnalyticsChart.jsx';
import {moveItem} from '../calendar/dayOrder.js';
import {api} from '../../lib/api.js';
export function DashboardGrid({settings,onChange,cards,sessions,assessments,range,today,scope,loading}){
 const [draft,setDraft]=useState(null),[saving,setSaving]=useState(false),[error,setError]=useState(''),[target,setTarget]=useState(null),[editingKey,setEditingKey]=useState(null),[addOpen,setAddOpen]=useState(false);const drag=useRef(null);
 const editing=!!draft,value=draft||settings,charts=value.charts||[];
 const widthFor=key=>value.widths?.[key]||defaultWidgetWidths[key]||(key.startsWith('chart:')?'half':'full');
 const periodFor=key=>value.widgetPeriods?.[key]||settings;
 async function persist(next){setSaving(true);setError('');try{onChange(await api('dashboard-preferences/','PUT',next));setDraft(null);setEditingKey(null);}catch(e){setError(e.message);}finally{setSaving(false);}}
 const patchPeriod=(key,patch)=>setDraft(d=>({...d,widgetPeriods:{...d.widgetPeriods,[key]:{period:d.period,start:d.start,end:d.end,...d.widgetPeriods?.[key],...patch}}}));
 const keys=[...value.order.filter(k=>!['next','upcoming'].includes(k)&&value.visible.includes(k)&&cards[k]),...charts.map(c=>'chart:'+c.id)];
 const order=[...new Set([...(value.layout||[]).filter(k=>keys.includes(k)),...keys])];
 const move=(from,to)=>persist({...settings,layout:moveItem(order,from,to)});
 const patchChart=(id,patch)=>setDraft(d=>({...d,charts:d.charts.map(c=>c.id===id?{...c,...patch}:c)}));
 function start(key){setEditingKey(key);setDraft({...settings,charts:settings.charts||[],widths:{...defaultWidgetWidths,...settings.widths}});setError('');}
 return <section className="dashboard-builder"><div className="flex justify-end mb-3">
 <Popover open={addOpen} onOpenChange={setAddOpen}><PopoverTrigger asChild><Button size="sm" variant="outline" disabled={loading||saving||editing}><Plus/>Add widget</Button></PopoverTrigger><PopoverContent align="end" className="w-56 space-y-1">
 <Button variant="ghost" className="w-full justify-start" disabled={charts.length>=12} onClick={()=>{setAddOpen(false);const id=crypto.randomUUID();setDraft({...settings,charts:[...charts,{id,title:'Training time',metric:'time',group:'activity',type:'bar'}]});setEditingKey('chart:'+id);}}>Chart</Button>
 {Object.entries(dashboardSections).filter(([key])=>!['next','upcoming'].includes(key)&&!value.visible.includes(key)).map(([key,label])=><Button key={key} variant="ghost" className="w-full justify-start" onClick={()=>{setAddOpen(false);persist({...settings,visible:[...settings.visible,key]});}}>{label}</Button>)}
 </PopoverContent></Popover></div>{error&&<AppAlert>{error}</AppAlert>}
 <div className="dashboard-widget-grid">{order.map((key,index)=>{const chart=charts.find(c=>'chart:'+c.id===key),name=chart?.title||dashboardSections[key];const controls=<>
 {<div className="widget-toolbar">
 <Button size="icon-sm" variant="ghost" disabled={loading||saving||editing} style={{touchAction:'none'}} aria-label={`Move ${name}`} title="Drag to move; arrow keys also move" onPointerDown={e=>{if(e.button!==0)return;drag.current={index,to:index};e.currentTarget.setPointerCapture(e.pointerId);}} onPointerMove={e=>{if(!drag.current)return;const items=[...e.currentTarget.closest('.dashboard-widget-grid').querySelectorAll('[data-widget]')];const to=items.findIndex(el=>{const r=el.getBoundingClientRect();return e.clientX>=r.left&&e.clientX<=r.right&&e.clientY>=r.top&&e.clientY<=r.bottom;});if(to>=0){drag.current.to=to;setTarget(to);}if(e.clientY>window.innerHeight-45)window.scrollBy(0,12);if(e.clientY<45)window.scrollBy(0,-12);}} onPointerUp={()=>{if(drag.current)move(drag.current.index,drag.current.to);drag.current=null;setTarget(null);}} onPointerCancel={()=>{drag.current=null;setTarget(null);}} onKeyDown={e=>{if(['ArrowUp','ArrowLeft','ArrowDown','ArrowRight'].includes(e.key)){e.preventDefault();move(index,index+(['ArrowUp','ArrowLeft'].includes(e.key)?-1:1));}}}><GripVertical/></Button>
 <Button size="icon-sm" variant="ghost" disabled={loading||saving||(editing&&editingKey!==key)} aria-label={`Settings for ${name}`} onClick={()=>editingKey===key?(setDraft(null),setEditingKey(null)):start(key)}><Settings2/></Button>
 </div>}
 {editingKey===key&&chart&&<div className="chart-settings"><AppLabel>Chart title<AppInput maxLength={120} value={chart.title} onChange={e=>patchChart(chart.id,{title:e.target.value})}/></AppLabel><div className="form-row"><AppLabel>Metric<AppSelect value={chart.metric} onChange={e=>patchChart(chart.id,{metric:e.target.value,group:['time','count'].includes(e.target.value)?(['time','count'].includes(chart.metric)?chart.group:'workout'):'week',type:['rpe','finger_strength'].includes(e.target.value)&&chart.type==='pie'?'bar':chart.type})}><option value="time">Training time</option><option value="count">Count</option><option value="sessions">Session count</option><option value="rpe">Average RPE</option><option value="finger_strength">Finger strength</option></AppSelect></AppLabel><AppLabel>Group by<AppSelect value={chart.group} onChange={e=>patchChart(chart.id,{group:e.target.value})}>{(['time','count'].includes(chart.metric)?['activity','exercise','workout','category','day','week','month']:['day','week','month']).map(g=><option key={g}>{g}</option>)}</AppSelect></AppLabel><AppLabel>Chart<AppSelect value={['rpe','finger_strength'].includes(chart.metric)&&chart.type==='pie'?'bar':chart.type} onChange={e=>patchChart(chart.id,{type:e.target.value})}>{(['rpe','finger_strength'].includes(chart.metric)?['bar','line']:['bar','pie','line']).map(t=><option key={t}>{t}</option>)}</AppSelect></AppLabel></div></div>}
 {editingKey===key&&chart?.metric==='finger_strength'&&<div className="chart-settings grid grid-cols-2 gap-3">
 <AppLabel>Test<AppSelect value={chart.measurement||'ten_second'} onChange={e=>patchChart(chart.id,{measurement:e.target.value})}><option value="peak_force">Peak force</option><option value="ten_second">10-second average</option></AppSelect></AppLabel>
 <AppLabel>Values<AppSelect value={chart.strength_mode||'force'} onChange={e=>patchChart(chart.id,{strength_mode:e.target.value})}><option value="force">Force</option><option value="relative">Strength to weight</option></AppSelect></AppLabel>
 <AppLabel>Hand display<AppSelect value={chart.hand_display||'separate'} onChange={e=>patchChart(chart.id,{hand_display:e.target.value})}><option value="separate">Left / right side by side</option><option value="combined">Sum left + right</option><option value="left">Left only</option><option value="right">Right only</option></AppSelect></AppLabel>
 <AppLabel>Grip<AppInput maxLength={80} value={chart.grip??'Half crimp'} onChange={e=>patchChart(chart.id,{grip:e.target.value})}/></AppLabel>
 <AppLabel>Edge (mm)<AppInput type="number" min="0.1" step="0.1" value={chart.edge_mm??20} onChange={e=>patchChart(chart.id,{edge_mm:e.target.value})}/></AppLabel>
 <AppLabel>Force unit<AppSelect value={chart.unit||'kg'} onChange={e=>patchChart(chart.id,{unit:e.target.value})}><option value="kg">kgf</option><option value="lb">lbf</option></AppSelect></AppLabel>
 </div>}
 {editingKey===key&&<div className="chart-settings space-y-3">
 <AppLabel>Width<AppSelect disabled={saving} value={widthFor(key)} onChange={e=>setDraft(d=>({...d,widths:{...d.widths,[key]:e.target.value}}))}><option value="third">Third width</option><option value="half">Half width</option><option value="full">Full width</option></AppSelect></AppLabel>
 {(chart||['sessions','time','rpe','history'].includes(key))&&<><AppLabel>Period<AppSelect value={periodFor(key).period} onChange={e=>patchPeriod(key,{period:e.target.value})}>{Object.entries(dashboardPeriods).map(([value,label])=><option key={value} value={value}>{label}</option>)}</AppSelect></AppLabel>
 {periodFor(key).period==='custom'&&<div className="form-row"><AppLabel>From<AppInput type="date" value={periodFor(key).start||''} onChange={e=>patchPeriod(key,{start:e.target.value})}/></AppLabel><AppLabel>Through<AppInput type="date" min={periodFor(key).start||undefined} value={periodFor(key).end||''} onChange={e=>patchPeriod(key,{end:e.target.value})}/></AppLabel></div>}</>}
 <div className="flex gap-2"><Button size="sm" disabled={saving||(chart&&(!chart.title.trim()||(chart.metric==='finger_strength'&&(!(Number(chart.edge_mm??20)>0)||!(chart.grip??'Half crimp').trim()))))||(periodFor(key).period==='custom'&&(!periodFor(key).start||!periodFor(key).end||periodFor(key).start>periodFor(key).end))} onClick={()=>persist({...draft,layout:order})}>Save</Button><Button size="sm" variant="outline" disabled={saving} onClick={()=>{setDraft(null);setEditingKey(null);}}>Cancel</Button><Button size="sm" variant="ghost" disabled={saving} onClick={()=>persist(chart?{...settings,charts:(settings.charts||[]).filter(c=>c.id!==chart.id)}:{...settings,visible:settings.visible.filter(k=>k!==key)})}><X/>Remove</Button></div>
 </div>}
 </>;
 return <div key={key} data-widget={key} className={'dashboard-widget '+(widthFor(key)==='half'?'widget-half':widthFor(key)==='third'?'widget-third':'widget-full')+(target===index?' widget-drop-target':'')}>
 {chart?<AnalyticsChart assessments={assessments} chart={chart} sessions={sessions} range={dashboardRange(periodFor(key),today)} controls={controls}/>:React.cloneElement(cards[key],{},<>{controls}{cards[key].props.children}</>)}
 </div>;})}</div>
 </section>;
}
