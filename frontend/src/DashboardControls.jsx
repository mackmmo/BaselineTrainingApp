import React,{useState} from 'react';
import {api} from './api';
import {DragHandle} from './DragHandle';
import {moveItem} from './dayOrder';
import {dashboardSections,defaultDashboard} from './dashboardData';

export function DashboardControls({settings,onChange,range,scope,loading}){
 const [draft,setDraft]=useState(settings),[saving,setSaving]=useState(false),[error,setError]=useState(''),[open,setOpen]=useState(false);
 return <div className="dashboard-controls"><div className="home-card-line"><div><strong>{range.label}</strong><small>{scope} · summary and history</small></div><button disabled={loading} aria-expanded={open} onClick={()=>{setDraft(settings);setError('');setOpen(!open);}}>Customize</button></div>
 {open&&<form onSubmit={async e=>{e.preventDefault();setSaving(true);setError('');try{onChange(await api('dashboard-preferences/','PUT',draft));setOpen(false);}catch(e){setError(e.message);}finally{setSaving(false);}}}>
 {error&&<p className="error" role="alert">{error}</p>}
 <label>Reporting period<select value={draft.period} onChange={e=>setDraft({...draft,period:e.target.value})}><option value="week">This week</option><option value="month">This month</option><option value="28days">Last 28 days</option><option value="all">All time</option><option value="custom">Custom dates</option></select></label>
 {draft.period==='custom'&&<div className="form-row"><label>From<input type="date" required value={draft.start||''} onChange={e=>setDraft({...draft,start:e.target.value})}/></label><label>Through<input type="date" required min={draft.start||undefined} value={draft.end||''} onChange={e=>setDraft({...draft,end:e.target.value})}/></label></div>}
 <ul className="dashboard-section-options" data-sort-list>{draft.order.map((key,index)=><li key={key} data-sort-item><label className="check"><input type="checkbox" checked={draft.visible.includes(key)} onChange={e=>setDraft({...draft,visible:e.target.checked?[...draft.visible,key]:draft.visible.filter(x=>x!==key)})}/>{dashboardSections[key]}</label><DragHandle name={dashboardSections[key]} index={index} count={draft.order.length} disabled={saving} onMove={to=>setDraft({...draft,order:moveItem(draft.order,index,to)})}/></li>)}</ul>
 <div className="actions"><button className="primary" disabled={saving}>Save dashboard</button><button type="button" disabled={saving} onClick={()=>setDraft(defaultDashboard)}>Reset layout</button><button type="button" disabled={saving} onClick={()=>setOpen(false)}>Cancel</button></div>
 </form>}</div>;
}
