import React from 'react';
import {nextWorkout} from './nextWorkout.js';
import {ExerciseInfo} from './ExerciseInfo';
export function NextWorkout({sessions,today,busy,onStart,onCalendar,onPlan}){
 const workout=nextWorkout(sessions,today);
 if(!workout)return <section className="next-workout panel"><h2>No upcoming workout</h2><div className="actions"><button className="primary" onClick={()=>onCalendar()}>Schedule a workout</button><button onClick={onPlan}>Workouts</button></div></section>;
 return <section className="next-workout panel"><p className="eyebrow">{workout.status==='in_progress'?'In progress':workout.date===today?'Today':'Up next'} · {new Date(workout.date+'T12:00:00').toLocaleDateString(undefined,{weekday:'long',month:'short',day:'numeric',year:'numeric'})}</p><h2>{workout.name}</h2><p className="muted">{workout.minutes} min · {workout.exercises.length} exercises</p><div className="actions"><button className="primary" disabled={busy} onClick={()=>onStart(workout)}>{workout.status==='in_progress'?'Resume workout':'Start workout'}</button><button disabled={busy} onClick={()=>onCalendar(workout.date)}>View in calendar</button></div><ol className="next-exercises">{workout.exercises.map((exercise,index)=><li key={index}><strong>{exercise.name}</strong><p>{exercise.target}</p><ExerciseInfo exercise={exercise} showConfig/></li>)}</ol></section>;
}
