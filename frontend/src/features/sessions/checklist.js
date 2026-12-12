import {elapsedMs,stopTimer} from './workoutTimer.js';
import {splitTotal} from './exerciseTiming.js';

export function stamp(timer,now=Date.now()){
 return {at:now,elapsed:elapsedMs(timer,now)};
}

// Offsets use the session clock, so a pause never gets credited to a check.
export function intervals(checks,baseline=0){
 let previous=baseline;
 const times={};
 for(const [id,check] of Object.entries(checks).sort((a,b)=>a[1].elapsed-b[1].elapsed)){
  times[id]=Math.max(0,check.elapsed-previous);
  previous=Math.max(previous,check.elapsed);
 }
 return times;
}

export function toggleExercise(session,index,now=Date.now()){
 const id=session.exercises[index].id;
 const timer=session.timer;
 const checks={...timer.checks};
 const exercise_ms={...timer.exercise_ms};
 // Keep legacy splits and dropped work, then rebuild stamped intervals in time order.
 for(const key of Object.keys(checks))delete exercise_ms[key];
 delete exercise_ms[id];
 const done=!session.results[index].done;
 if(done)checks[id]=stamp(timer,now);
 else delete checks[id];
 Object.assign(exercise_ms,intervals(checks,splitTotal(exercise_ms)));
 const results=session.results.map((row,i)=>i===index?{...row,done}:row);
 const finish=results.every(row=>row.done);
 const updated={...timer,exercise_id:null,checks,exercise_ms,updated_at:now};
 return {results,timer:finish?stopTimer(updated,now):updated,finish};
}

export function climbChecks(rows){
 return Object.fromEntries(rows.flatMap((row,i)=>row.check?[[i,row.check]]:[]));
}
export function finishClimbing(timer,rows,now=Date.now()){
 const last=Object.values(climbChecks(rows)).sort((a,b)=>b.elapsed-a.elapsed||b.at-a.at)[0];
 const stopped=stopTimer(timer,now);
 return last?{...stopped,elapsed_ms:last.elapsed,stopped_at:last.at}:stopped;
}
