import React,{useEffect,useRef} from 'react';
import {SessionExercises} from './SessionExercises';

export function SessionInspect({session,onClose,...props}){
 const dialog=useRef(null);
 useEffect(()=>{const el=dialog.current;el.showModal();const previous=document.body.style.overflow;document.body.style.overflow='hidden';return()=>{el.close();document.body.style.overflow=previous;};},[]);
 return <dialog ref={dialog} className="session-inspect" aria-labelledby="inspect-session-title" onCancel={onClose}>
   <div className="details-heading"><h2 id="inspect-session-title">{session.name}</h2><button type="button" aria-label="Close session details" onClick={onClose}>×</button></div>
   <p className="muted">{session.date} · {session.exercises.length} exercises</p>
   <SessionExercises session={session} {...props}/>
 </dialog>;
}
