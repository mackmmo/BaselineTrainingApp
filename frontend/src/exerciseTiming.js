import {elapsedMs} from './workoutTimer.js';
export const currentExerciseId = (session, results=session.results) => session.exercises.find((_,i)=>!results[i]?.done)?.id ?? null;
export function allocateTime(timer, nextId=timer.exercise_id??null, now=Date.now()) {
 const total=elapsedMs(timer,now), times={...(timer.exercise_ms||{})};
 if(timer.exercise_id && timer.exercise_anchor_ms!=null) times[timer.exercise_id]=(times[timer.exercise_id]||0)+Math.max(0,total-timer.exercise_anchor_ms);
 return {...timer,exercise_ms:times,exercise_id:nextId,exercise_anchor_ms:total,updated_at:now};
}
export function exerciseElapsed(timer,id,now=Date.now()) {
 return (timer.exercise_ms?.[id]||0)+(timer.exercise_id===id?Math.max(0,elapsedMs(timer,now)-(timer.exercise_anchor_ms??elapsedMs(timer,now))):0);
}
