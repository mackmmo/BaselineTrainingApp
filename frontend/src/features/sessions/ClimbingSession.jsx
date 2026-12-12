import {boards} from './boards.js';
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
export const climbingLabel=s=>boards[s.board_type]||`${s.climbing_location==='indoor'?'Indoor':'Outdoor'} · ${climbingTypes[s.climbing_type]||''}`;
export function ClimbingDetails({session,showType=true}){
 return <div className="space-y-3">{showType&&<p className="text-sm">{climbingLabel(session)}{session.minutes>0&&` · ${formatDuration(session.minutes)}`}</p>}{session.climbs?.length?<ul className="space-y-2">{session.climbs.map((r,i)=><li key={i} className="border-b pb-2 text-sm"><strong>{r.name||'Unnamed climb'}</strong><div>{r.grade} ({r.grade_system.toUpperCase()}) · {outcomeLabel(r.outcome)}</div><RouteTagList tags={r.tags}/></li>)}</ul>:session.status==='completed'?<p className="text-sm text-muted-foreground">No routes or grades logged.</p>:null}{session.notes&&<p className="text-sm whitespace-pre-wrap">{session.notes}</p>}</div>;
}
export function ClimbingPlanForm({date,cycleId,onSaved,immediate=false}){
 const [hours,setHours]=useState(0),[minutes,setMinutes]=useState(0);
 const [location,setLocation]=useState('indoor'),[style,setStyle]=useState('bouldering');
 const [board,setBoard]=useState('moon'),[name,setName]=useState('');
 const [busy,setBusy]=useState(false),[error,setError]=useState('');
 const isBoard=location==='board';
 async function submit(event){
  event.preventDefault();
  setBusy(true);setError('');
  try{
   const fallback=isBoard?boards[board]:(location==='indoor'?'Indoor ':'Outdoor ')+climbingTypes[style].toLowerCase();
   const saved=await api('sessions/','POST',{
    name:name.trim()||fallback,date,kind:'climbing',climbing_location:location,climbing_type:style,
    board_type:isBoard?board:'',cycle:cycleId?Number(cycleId):null,
    ...(immediate?{start_now:true}:{minutes:Number(hours)*60+Number(minutes)})
   });
   await onSaved(saved);
  }catch(err){setError(err.message);}finally{setBusy(false);}
 }
 return <form className="space-y-3" onSubmit={submit}>
  {error&&<AppAlert>{error}</AppAlert>}
  <fieldset disabled={busy} className="space-y-3">
   <div className="form-row">
    <AppLabel>Location<AppSelect value={location} onChange={event=>{setLocation(event.target.value);setStyle('bouldering');}}>
     <option value="indoor">Indoor</option><option value="outdoor">Outdoor</option><option value="board">Board</option>
    </AppSelect></AppLabel>
    {isBoard?<AppLabel>Board type<AppSelect value={board} onChange={event=>setBoard(event.target.value)}>
     {Object.entries(boards).map(([id,label])=><option key={id} value={id}>{label}</option>)}
    </AppSelect></AppLabel>:<AppLabel>Climbing type<AppSelect value={style} onChange={event=>setStyle(event.target.value)}>
     {(location==='indoor'?['bouldering','rope']:['bouldering','sport','trad']).map(type=><option key={type} value={type}>{climbingTypes[type]}</option>)}
    </AppSelect></AppLabel>}
   </div>
   <AppLabel>Name (optional)<AppInput maxLength={120} value={name} onChange={event=>setName(event.target.value)}/></AppLabel>
   {!immediate&&<div className="grid grid-cols-2 gap-2">
    <AppLabel>Hours<AppInput required type="number" min="0" max="24" value={hours} onChange={event=>setHours(event.target.value)}/></AppLabel>
    <AppLabel>Minutes<AppInput required type="number" min={Number(hours)>0?0:1} max={Number(hours)===24?0:59} value={minutes} onChange={event=>setMinutes(event.target.value)}/></AppLabel>
   </div>}
   <Button disabled={busy} type="submit">{immediate?'Begin':'Schedule climbing'}</Button>
  </fieldset>
 </form>;
}

export function UnplannedClimb({date,onSaved,onClose}){
 return <Dialog open onOpenChange={open=>{if(!open)onClose();}}>
  <DialogContent aria-describedby={undefined}>
   <DialogHeader><DialogTitle>Unplanned Climbing Session</DialogTitle></DialogHeader>
   <ClimbingPlanForm immediate date={date} onSaved={onSaved}/>
  </DialogContent>
 </Dialog>;
}
export function ClimbingCompletion({session,busy,error,onClose,onComplete,mode}) {
 const finish=mode==='finish',append=mode==='add';
 const previous=session.climbs||[];
 const bouldering=session.climbing_type==='bouldering';
 const system=bouldering?'v':'yds';
 const blank=()=>({name:'',grade:'',grade_system:system,outcome:'redpoint',tags:[]});
 const [rows,setRows]=useState(()=>!append&&previous.length?session.climbs.map(row=>({...row,grade_system:system,grade:row.grade_system===system?row.grade:'',outcome:row.outcome==='sent'?'redpoint':row.outcome})):[blank()]);
 const patch=(index,key,value)=>setRows(items=>items.map((row,i)=>i===index?{...row,[key]:value}:row));
 return <Dialog open onOpenChange={open=>{if(!open&&!busy)onClose();}}>
  <DialogContent className="sm:max-w-xl max-h-[90dvh] overflow-y-auto" aria-describedby="climbing-completion-description">
   <DialogHeader><DialogTitle>{bouldering?'Problems & grades':'Routes & grades'}</DialogTitle><DialogDescription id="climbing-completion-description">{finish?'Optional · ':''}{climbingLabel(session)}</DialogDescription></DialogHeader>
   {error&&<AppAlert>{error}</AppAlert>}
   <form className="space-y-3" onSubmit={e=>{e.preventDefault();onComplete(append?[...previous,...rows]:rows);}}>
    <fieldset disabled={busy} className="space-y-3">
     {rows.map((row,i)=><div key={i} className="rounded border p-3 space-y-3">
      <div className="flex items-end gap-2"><AppLabel className="flex-1">{bouldering?'Problem':'Route'} (optional)<AppInput maxLength={120} value={row.name} onChange={e=>patch(i,'name',e.target.value)}/></AppLabel><Button type="button" size="icon" variant="ghost" aria-label={`Remove climb ${i+1}`} onClick={()=>setRows(items=>items.filter((_,j)=>j!==i))}><X/></Button></div>
      <div>
       <AppLabel>{bouldering?'V grade':'YDS grade'}{bouldering?<AppInput required maxLength={30} pattern="V(B|[0-9]{1,2})(\+|-)?" placeholder="V4" value={row.grade} onChange={e=>patch(i,'grade',e.target.value.toUpperCase())}/>:<AppSelect required value={row.grade} onChange={e=>patch(i,'grade',e.target.value)}><option value="" disabled>Select grade</option>{routeGrades.map(grade=><option key={grade} value={grade}>{grade}</option>)}</AppSelect>}</AppLabel>
      </div>
      <div role="group" aria-label={`Outcome for climb ${i+1}`} className="grid grid-cols-4 gap-1">
       {Object.entries(climbOutcomes).map(([value,label])=><Button key={value} type="button" size="sm" variant={row.outcome===value?'default':'outline'} aria-pressed={row.outcome===value} className="px-1 text-xs" onClick={()=>patch(i,'outcome',value)}>{label}</Button>)}
      </div>
      <RouteTagPicker tags={row.tags||[]} onChange={tags=>patch(i,'tags',tags)} disabled={busy} climbNumber={i+1}/>
     </div>)}
     <Button type="button" variant="outline" size="sm" disabled={rows.length+(append?previous.length:0)>=200} onClick={()=>setRows(items=>[...items,blank()])}><Plus/>Add climb</Button>
     <div className="flex flex-wrap gap-2">
      <Button type="submit" disabled={append&&!rows.length}>{finish?'Save & complete':append?'Save climbs':'Save changes'}</Button>
      {finish&&<Button type="button" variant="outline" onClick={()=>onComplete(undefined)}>{previous.length?'Complete as logged':'Skip & complete'}</Button>}
      <Button type="button" variant="ghost" onClick={onClose}>Back</Button>
     </div>
    </fieldset>
   </form>
  </DialogContent>
 </Dialog>;
}
