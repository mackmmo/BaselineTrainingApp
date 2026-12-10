import React from 'react';
import {ExerciseInfo} from './ExerciseInfo';
import {moveItem} from './dayOrder';

export function SessionExercises({session,busy,onReorder,onDelete,workouts=[],onWorkouts}) {
 const blocks=session.workouts||[{id:null,name:session.name,exercises:session.exercises,results:session.results}];
 const editable=session.status!=='completed';
 return <div className="session-plan">{blocks.map(block=>{
   const indices=session.exercises.map((e,i)=>({e,i})).filter(({e})=>block.id==null||e.workout_id===block.id);
   return <section className="session-workout" key={block.id||'legacy'}>
     <div className="home-card-line"><strong>{block.name}{block.dropped?' · Dropped':''}</strong>{editable&&!block.dropped&&onWorkouts&&<button type="button" className="text-button danger" disabled={busy} onClick={()=>onWorkouts(session,{operation:'drop',id:block.id})}>Drop workout</button>}</div>
     {block.dropped?<details><summary>Recorded results</summary>{block.exercises.map((e,i)=>block.results[i]?.done&&<p key={e.id||i}>{e.name}: {block.results[i].actual||'Complete'}</p>)}</details>:<ul className="day-exercise-list">{indices.map(({e:exercise,i},localIndex)=><li key={exercise.id||i}>
       <div className="day-exercise-row"><details><summary>{exercise.name}</summary><p>{exercise.target}</p><ExerciseInfo exercise={exercise} showConfig/></details>
       {editable&&<span className="day-move-controls">{[-1,1].map(delta=><button key={delta} type="button" aria-label={`Move ${exercise.name} ${delta<0?'up':'down'}`} disabled={busy||localIndex+delta<0||localIndex+delta>=indices.length} onClick={()=>onReorder(session,moveItem(session.exercises.map((_,j)=>j),i,indices[localIndex+delta].i))}>{delta<0?'↑':'↓'}</button>)}
       {onDelete&&<button type="button" className="danger" disabled={busy} aria-label={`Delete ${exercise.name}`} onClick={()=>onDelete(session,i)}><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true"><path d="M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7M14 10v7"/></svg></button>}</span>}</div>
     </li>)}</ul>}
   </section>;
 })}{editable&&onWorkouts&&<form className="session-add-workout" onSubmit={e=>{e.preventDefault();const id=Number(new FormData(e.currentTarget).get('workout'));if(id)onWorkouts(session,{operation:'add',workout_id:id});}}><label>Add workout<select name="workout" required disabled={busy} defaultValue=""><option value="" disabled>Select workout</option>{workouts.map(w=><option key={w.id} value={w.id}>{w.name}</option>)}</select></label><button disabled={busy||!workouts.length}>Add</button></form>}</div>;
}
