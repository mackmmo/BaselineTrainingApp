import React,{useEffect,useState} from 'react';
import {elapsedMs,startTimer,stopTimer,formatTimer,cacheTimer} from './workoutTimer.js';
export function WorkoutTimer({user,session,onChange,disabled}){
 const [now,setNow]=useState(Date.now),[cacheError,setCacheError]=useState(false);
 const timer=session.timer;
 useEffect(()=>{if(disabled||timer.running_since==null)return;const interval=setInterval(()=>setNow(Date.now()),1000);return()=>clearInterval(interval);},[timer.running_since,disabled]);
 function change(next){setNow(Date.now());setCacheError(!cacheTimer(user,session.id,next));onChange(next);}
 return <section className="workout-timer" aria-label="Workout timer"><div><span>Workout time</span><strong role="timer">{formatTimer(disabled&&timer.started_at==null?(session.actual_minutes||0)*60000:elapsedMs(timer,disabled?timer.stopped_at??Date.now():now))}</strong></div>{!disabled&&<button type="button" onClick={()=>change(timer.running_since==null?startTimer(timer):stopTimer(timer))}>{timer.running_since!=null?'Pause timer':timer.started_at==null?'Start timer':'Resume timer'}</button>}{!disabled&&timer.running_since==null&&timer.started_at!=null&&<details className="timer-adjust"><summary>Adjust time</summary><label>Elapsed minutes<input type="number" min="1" max="1440" step="1" value={Math.max(1,Math.round(timer.elapsed_ms/60000))} onChange={e=>{const minutes=Number(e.target.value);if(Number.isInteger(minutes)&&minutes>=1&&minutes<=1440)change({...timer,elapsed_ms:minutes*60000,updated_at:Date.now()});}}/></label></details>}{cacheError&&<p role="alert">Browser storage is unavailable. Save before leaving this page.</p>}</section>;
}
