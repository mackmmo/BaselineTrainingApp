import React,{useEffect,useRef,useState} from 'react';
import {ExerciseInfo} from './ExerciseInfo';
import {configLabels} from './exerciseGuidance';
export function WorkoutDetails({exercise,editing,index,count,onClose,onSave}){
  const dialog=useRef(null);
  const [config,setConfig]=useState(exercise.config||{});
  const [name,setName]=useState(exercise.name),[target,setTarget]=useState(exercise.target);
  useEffect(()=>{const el=dialog.current;el.showModal();const previousOverflow=document.body.style.overflow;document.body.style.overflow='hidden';return()=>{el.close();document.body.style.overflow=previousOverflow;};},[]);
  return <dialog ref={dialog} className="workout-details" aria-labelledby="workout-details-title" onCancel={onClose} onClose={onClose} onClick={e=>{if(e.target===dialog.current){const r=dialog.current.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)onClose();}}}>
    <div className="details-heading"><h2 id="workout-details-title">Workout Details</h2><button type="button" aria-label="Close workout details" onClick={onClose} autoFocus>×</button></div>
    <form onSubmit={e=>{e.preventDefault();onSave({...exercise,name:name.trim(),target:target.trim(),config},Number(e.nativeEvent.submitter?.value||0));}}>
      {editing?<><label>Exercise name<input required maxLength={120} value={name} onChange={e=>setName(e.target.value)}/></label><label>Target<textarea required maxLength={200} value={target} onChange={e=>setTarget(e.target.value)}/></label></>:<><p className="eyebrow">{exercise.group}</p><h3>{exercise.name}</h3><p className="details-prescription">{exercise.target}</p>{exercise.note&&<p className="muted">{exercise.note}</p>}<p className="preset-source">{exercise.source}</p></>}
      <ExerciseInfo exercise={exercise}/>
      {editing&&<fieldset><legend>Workout settings</legend><div className="form-row">{Object.entries(configLabels).filter(([k])=>k!=='notes').map(([key,label])=><label key={key}>{label}<input type="number" step={['sets','reps'].includes(key)?'1':'0.1'} min={key==='weight'?'-99999':key==='rest_seconds'?'0':['sets','reps'].includes(key)?'1':'0.1'} max="99999" placeholder="Use target" value={config[key]??''} onChange={e=>setConfig({...config,[key]:e.target.value===''?null:Number(e.target.value)})}/></label>)}<label>Load unit<select value={config.unit||'kg'} onChange={e=>setConfig({...config,unit:e.target.value})}><option value="kg">kg</option><option value="lb">lb</option></select></label></div><label>Exercise notes<textarea maxLength={1000} value={config.notes||''} onChange={e=>setConfig({...config,notes:e.target.value})}/></label></fieldset>}
      <div className="details-actions">{editing?<><button className="primary" disabled={!name.trim()||!target.trim()}>Apply changes</button><button value="-1" disabled={index===0||!name.trim()||!target.trim()}>Move up</button><button value="1" disabled={index===count-1||!name.trim()||!target.trim()}>Move down</button></>:<button type="button" onClick={onClose}>Close</button>}</div>
    </form>
  </dialog>;
}
