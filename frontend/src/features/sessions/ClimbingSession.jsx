import {CompletionBubble} from './CompletionBubble.jsx';
import {climbChecks,intervals} from './checklist.js';
import {formatTimer} from './workoutTimer.js';
import {RouteName} from './RouteName.jsx';
import {boards} from './boards.js';
import {RouteTagPicker,RouteTagList} from './RouteTagPicker.jsx';
import {sessionDuration,sessionMinutes} from '../../lib/duration.js';
import {problemGrades,routeGrades,climbOutcomes,outcomeLabel} from './climbingLog.js';
import React,{useState} from 'react';
import {Plus,X} from 'lucide-react';
import {Button} from '../../components/ui/button.jsx';
import {Dialog,DialogContent,DialogHeader,DialogTitle,DialogDescription} from '../../components/ui/dialog.jsx';
import {AppLabel,AppInput,AppSelect,AppAlert,AppTextarea} from '../../components/app-ui.jsx';
import {api} from '../../lib/api.js';
export const climbingTypes={bouldering:'Bouldering',rope:'Rope climbing',sport:'Sport',trad:'Trad'};
export const climbingLabel=s=>boards[s.board_type]||`${s.climbing_location==='indoor'?'Gym':'Outdoor'} · ${climbingTypes[s.climbing_type]||''}`;
export function ClimbingDetails({session,showType=true,onToggle,busy}){
 const times=intervals(climbChecks(session.climbs||[]));
 return <div className="space-y-3">{showType&&<p className="text-sm">{climbingLabel(session)}{sessionMinutes(session)>0&&` · ${sessionDuration(session)}`}{session.effort&&` · RPE ${session.effort}`}</p>}{session.climbs?.length?<ul className="space-y-2">{session.climbs.map((r,i)=><li key={i} className="flex items-start border-b pb-2 text-sm">
 {onToggle&&<CompletionBubble name={r.name||r.grade+' climb '+(i+1)} checked={!!r.check} disabled={busy} onToggle={()=>onToggle(i)}/>}
 <div className="min-w-0 flex-1 break-words pt-2">
 {r.check&&<small className="float-right tabular-nums text-muted-foreground">{formatTimer(times[i])} elapsed</small>}
 <strong>{r.name||'Unnamed climb'}</strong><div>{r.grade} ({r.grade_system.toUpperCase()}) · {outcomeLabel(r.outcome)}</div><RouteTagList tags={r.tags}/></div></li>)}</ul>:session.status==='completed'?<p className="text-sm text-muted-foreground">No routes or grades logged.</p>:null}{showType&&session.notes&&<p className="text-sm whitespace-pre-wrap">{session.notes}</p>}</div>;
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
   const fallback=isBoard?boards[board]:(location==='indoor'?'Gym ':'Outdoor ')+climbingTypes[style].toLowerCase();
   const saved=await api('sessions/','POST',{
    name:name.trim()||fallback,date,kind:'climbing',climbing_location:location,climbing_type:style,
    board_type:isBoard?board:'',cycle:cycleId?Number(cycleId):null,
    ...(immediate?{start_now:true}:{minutes:Number(hours)*60+Number(minutes)})
   });
   await onSaved(saved);
  }catch(err){setError(err.message);}finally{setBusy(false);}
 }
 return <form className="climb-form space-y-3" onSubmit={submit}>
  {error&&<AppAlert>{error}</AppAlert>}
  <fieldset disabled={busy} className="space-y-3">
   <div className="form-row">
    <AppLabel>Location<AppSelect value={location} onChange={event=>{setLocation(event.target.value);setStyle('bouldering');}}>
     <option value="indoor">Gym</option><option value="outdoor">Outdoor</option><option value="board">Board</option>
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

function focusHeading(event){
 event.preventDefault();
 event.currentTarget.querySelector('h2')?.focus({preventScroll:true});
}
export function UnplannedClimb({date,onSaved,onClose}){
 return <Dialog open onOpenChange={open=>{if(!open)onClose();}}>
  <DialogContent onOpenAutoFocus={focusHeading} className="climb-form" aria-describedby={undefined}>
   <DialogHeader><DialogTitle tabIndex={-1}>Unplanned Climbing Session</DialogTitle></DialogHeader>
   <ClimbingPlanForm immediate date={date} onSaved={onSaved}/>
  </DialogContent>
 </Dialog>;
}
export function ClimbingCompletion({session,busy,error,onClose,onComplete,onDelete,mode}) {
 const finish=mode==='finish',append=mode==='add';
 const editing=mode==='session';
 const [info,setInfo]=useState(()=>({effort:session.effort??'',notes:session.notes||'',actual_minutes:session.actual_minutes||(session.timer?.elapsed_ms?sessionMinutes(session):''),name:session.name}));
 const grades=session.climbing_type==='bouldering'?problemGrades:routeGrades;
 const previous=session.climbs||[];
 const bouldering=session.climbing_type==='bouldering';
 const system=bouldering?'v':'yds';
 const blank=()=>({name:'',grade:'',grade_system:system,outcome:'redpoint',tags:[]});
 const [initialRows]=useState(()=>!append&&previous.length?session.climbs.map(row=>({...row,grade_system:system,grade:row.grade_system===system?row.grade:'',outcome:row.outcome==='sent'?'redpoint':row.outcome})):editing?[]:[blank()]);
 const [rows,setRows]=useState(initialRows);
 const patch=(index,key,value)=>setRows(items=>items.map((row,i)=>i===index?{...row,[key]:value}:row));
 return <Dialog open onOpenChange={open=>{if(!open&&!busy)onClose();}}>
  <DialogContent onOpenAutoFocus={focusHeading} className="climb-form sm:max-w-xl max-h-[90dvh] overflow-y-auto" aria-describedby="climbing-completion-description">
   <DialogHeader><DialogTitle tabIndex={-1}>{editing?'Edit climbing session':bouldering?'Problems & grades':'Routes & grades'}</DialogTitle><DialogDescription id="climbing-completion-description">{finish?'Optional · ':''}{climbingLabel(session)}</DialogDescription></DialogHeader>
   {error&&<AppAlert>{error}</AppAlert>}
   <form className="space-y-3" onSubmit={e=>{e.preventDefault();onComplete(append?[...previous,...rows]:editing&&rows===initialRows?undefined:rows,editing?{...info,name:info.name.trim(),effort:Number(info.effort),actual_minutes:Number(info.actual_minutes)}:undefined);}}>
    <fieldset disabled={busy} className="space-y-3">
     {editing&&<>
      <AppLabel>Session name<AppInput required maxLength={120} value={info.name} onChange={event=>setInfo({...info,name:event.target.value})}/></AppLabel>
      <div className="grid grid-cols-2 gap-2">
       <AppLabel>RPE (1–10)<AppInput required type="number" min="1" max="10" value={info.effort} onChange={event=>setInfo({...info,effort:event.target.value})}/></AppLabel>
       <AppLabel>Actual minutes<AppInput required type="number" min="1" max="1440" value={info.actual_minutes} onChange={event=>setInfo({...info,actual_minutes:event.target.value})}/></AppLabel>
      </div>
      <AppLabel>Notes<AppTextarea value={info.notes} onChange={event=>setInfo({...info,notes:event.target.value})}/></AppLabel>
     </>}
     {rows.map((row,i)=><div key={i} className="rounded border p-3 space-y-3">
      <div className="flex items-start gap-2">
       <RouteName sessionId={session.id} label={bouldering?'Problem':'Route'} value={row.name||''}
        onChange={name=>patch(i,'name',name)}
        onSelect={match=>setRows(items=>items.map((item,index)=>index===i?{...item,...match}:item))}/>
       <Button type="button" size="icon" variant="ghost" aria-label={`Remove climb ${i+1}`} onClick={()=>setRows(items=>items.filter((_,j)=>j!==i))}><X/></Button></div>
      <div>
       <AppLabel>{bouldering?'V grade':'YDS grade'}<AppSelect required={!editing||rows!==initialRows} value={row.grade} onChange={e=>patch(i,'grade',e.target.value)}><option value="" disabled>Select grade</option>{row.grade&&!grades.includes(row.grade)&&<option value={row.grade}>{row.grade}</option>}{grades.map(grade=><option key={grade} value={grade}>{grade}</option>)}</AppSelect></AppLabel>
      </div>
      <div role="group" aria-label={`Outcome for climb ${i+1}`} className="grid grid-cols-4 gap-1">
       {Object.entries(climbOutcomes).map(([value,label])=><Button key={value} type="button" size="sm" variant={row.outcome===value?'default':'outline'} aria-pressed={row.outcome===value} className="px-1 text-xs" onClick={()=>patch(i,'outcome',value)}>{label}</Button>)}
      </div>
      <RouteTagPicker tags={row.tags||[]} onChange={tags=>patch(i,'tags',tags)} disabled={busy} climbNumber={i+1}/>
     </div>)}
     <Button type="button" variant="outline" size="sm" disabled={rows.length+(append?previous.length:0)>=200} onClick={()=>setRows(items=>[...items,blank()])}><Plus/>Add climb</Button>
     <div className="flex flex-wrap gap-2">
      <Button type="submit" disabled={(append&&!rows.length)||(editing&&!info.name.trim())}>{finish?'Save & complete':append?'Save climbs':'Save changes'}</Button>
      {finish&&<Button type="button" variant="outline" onClick={()=>onComplete(undefined)}>{previous.length?'Complete as logged':'Skip & complete'}</Button>}
      {onDelete&&<Button type="button" variant="ghost" className="text-destructive" onClick={onDelete}>Delete session</Button>}
      <Button type="button" variant="ghost" onClick={onClose}>Back</Button>
     </div>
    </fieldset>
   </form>
  </DialogContent>
 </Dialog>;
}
