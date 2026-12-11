import {RouteTagPicker,RouteTagList} from './RouteTagPicker.jsx';
import {formatDuration} from '../../lib/duration.js';
import {routeGrades,climbOutcomes,outcomeLabel} from './climbingLog.js';
import React,{useState} from 'react';
import {Plus,X} from 'lucide-react';
import {Button} from '../../components/ui/button.jsx';
import {Dialog,DialogContent,DialogHeader,DialogTitle,DialogDescription} from '../../components/ui/dialog.jsx';
import {AppLabel,AppInput,AppSelect,AppAlert} from '../../components/app-ui.jsx';
import {api} from '../../lib/api.js';
export const climbingTypes={bouldering:'Bouldering',rope:'Rope climbing',sport:'Sport',trad:'Trad'};
export const climbingLabel=s=>`${s.climbing_location==='indoor'?'Indoor':'Outdoor'} · ${climbingTypes[s.climbing_type]||''}`;
export function ClimbingDetails({session,showType=true}){
 return <div className="space-y-3">{showType&&<p className="text-sm">{climbingLabel(session)}{session.minutes>0&&` · ${formatDuration(session.minutes)}`}</p>}{session.climbs?.length?<ul className="space-y-2">{session.climbs.map((r,i)=><li key={i} className="border-b pb-2 text-sm"><strong>{r.name||'Unnamed climb'}</strong><div>{r.grade} ({r.grade_system.toUpperCase()}) · {outcomeLabel(r.outcome)}</div><RouteTagList tags={r.tags}/></li>)}</ul>:session.status==='completed'?<p className="text-sm text-muted-foreground">No routes or grades logged.</p>:null}{session.notes&&<p className="text-sm whitespace-pre-wrap">{session.notes}</p>}</div>;
}
export function ClimbingPlanForm({date,cycleId,onSaved}){
 const [hours,setHours]=useState(0),[minutes,setMinutes]=useState(0);
 const [value,setValue]=useState({name:'',date,kind:'climbing',climbing_location:'indoor',climbing_type:'bouldering',cycle:cycleId?Number(cycleId):null}),[busy,setBusy]=useState(false),[error,setError]=useState('');
 return <form className="space-y-3" onSubmit={async e=>{e.preventDefault();setBusy(true);setError('');try{const saved=await api('sessions/','POST',{...value,minutes:Number(hours)*60+Number(minutes),name:value.name.trim()||`${value.climbing_location==='indoor'?'Indoor':'Outdoor'} ${climbingTypes[value.climbing_type].toLowerCase()}`});await onSaved(saved);}catch(e){setError(e.message);}finally{setBusy(false);}}}>{error&&<AppAlert>{error}</AppAlert>}<fieldset disabled={busy} className="space-y-3"><AppLabel>Name (optional)<AppInput maxLength={120} value={value.name} onChange={e=>setValue({...value,name:e.target.value})}/></AppLabel><div className="form-row"><AppLabel>Location<AppSelect value={value.climbing_location} onChange={e=>setValue({...value,climbing_location:e.target.value,climbing_type:'bouldering'})}><option value="indoor">Indoor</option><option value="outdoor">Outdoor</option></AppSelect></AppLabel><AppLabel>Climbing type<AppSelect value={value.climbing_type} onChange={e=>setValue({...value,climbing_type:e.target.value})}>{(value.climbing_location==='indoor'?['bouldering','rope']:['bouldering','sport','trad']).map(t=><option key={t} value={t}>{climbingTypes[t]}</option>)}</AppSelect></AppLabel></div><div className="grid grid-cols-2 gap-2"><AppLabel>Hours<AppInput required type="number" min="0" max="24" value={hours} onChange={e=>setHours(e.target.value)}/></AppLabel><AppLabel>Minutes<AppInput required type="number" min={Number(hours)>0?0:1} max="59" value={minutes} onChange={e=>setMinutes(e.target.value)}/></AppLabel></div><Button disabled={busy} type="submit">Schedule climbing</Button></fieldset></form>;
}
export function ClimbingCompletion({session,busy,error,onClose,onComplete}) {
 const bouldering=session.climbing_type==='bouldering';
 const system=bouldering?'v':'yds';
 const blank=()=>({name:'',grade:'',grade_system:system,outcome:'redpoint',tags:[]});
 const [rows,setRows]=useState(()=>session.climbs?.length?session.climbs.map(row=>({...row,grade_system:system,grade:row.grade_system===system?row.grade:'',outcome:row.outcome==='sent'?'redpoint':row.outcome})):[blank()]);
 const patch=(index,key,value)=>setRows(items=>items.map((row,i)=>i===index?{...row,[key]:value}:row));
 return <Dialog open onOpenChange={open=>{if(!open&&!busy)onClose();}}>
  <DialogContent className="sm:max-w-xl" aria-describedby="climbing-completion-description">
   <DialogHeader><DialogTitle>{bouldering?'Problems & grades':'Routes & grades'}</DialogTitle><DialogDescription id="climbing-completion-description">Optional · {climbingLabel(session)}</DialogDescription></DialogHeader>
   {error&&<AppAlert>{error}</AppAlert>}
   <form className="space-y-3" onSubmit={e=>{e.preventDefault();onComplete(rows);}}>
    <fieldset disabled={busy} className="space-y-3">
     {rows.map((row,i)=><div key={i} className="rounded border p-3 space-y-3">
      <div className="flex items-end gap-2"><AppLabel className="flex-1">{bouldering?'Problem':'Route'} (optional)<AppInput maxLength={120} value={row.name} onChange={e=>patch(i,'name',e.target.value)}/></AppLabel><Button type="button" size="icon" variant="ghost" aria-label={`Remove climb ${i+1}`} onClick={()=>setRows(items=>items.filter((_,j)=>j!==i))}><X/></Button></div>
      <div>
       <AppLabel>{bouldering?'V grade':'YDS grade'}{bouldering?<AppInput required maxLength={30} pattern="V(B|[0-9]{1,2})([+-])?" placeholder="V4" value={row.grade} onChange={e=>patch(i,'grade',e.target.value.toUpperCase())}/>:<AppSelect required value={row.grade} onChange={e=>patch(i,'grade',e.target.value)}><option value="" disabled>Select grade</option>{routeGrades.map(grade=><option key={grade} value={grade}>{grade}</option>)}</AppSelect>}</AppLabel>
      </div>
      <div role="group" aria-label={`Outcome for climb ${i+1}`} className="grid grid-cols-4 gap-1">
       {Object.entries(climbOutcomes).map(([value,label])=><Button key={value} type="button" size="sm" variant={row.outcome===value?'default':'outline'} aria-pressed={row.outcome===value} className="px-1 text-xs" onClick={()=>patch(i,'outcome',value)}>{label}</Button>)}
      </div>
      <RouteTagPicker tags={row.tags||[]} onChange={tags=>patch(i,'tags',tags)} disabled={busy} climbNumber={i+1}/>
     </div>)}
     <Button type="button" variant="outline" size="sm" disabled={rows.length>=200} onClick={()=>setRows(items=>[...items,blank()])}><Plus/>Add climb</Button>
     <div className="flex flex-wrap gap-2"><Button type="submit" disabled={!rows.length}>Save & complete</Button><Button type="button" variant="outline" onClick={()=>onComplete([])}>Skip & complete</Button><Button type="button" variant="ghost" onClick={onClose}>Back</Button></div>
    </fieldset>
   </form>
  </DialogContent>
 </Dialog>;
}
