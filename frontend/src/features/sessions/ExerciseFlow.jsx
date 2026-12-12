import {prescriptionSummary} from '../workouts/prescription.js';
import {MoreHorizontal} from 'lucide-react';
import {Popover,PopoverTrigger,PopoverContent} from '../../components/ui/popover.jsx';
import {formatTimer} from './workoutTimer.js';
import {AppCard,AppLabel,AppInput,AppButton,Disclosure} from '../../components/app-ui.jsx';
import React, { useEffect, useRef, useState } from 'react';
import { ExerciseInfo } from '../workouts/ExerciseInfo.jsx';
export function ExerciseFlow({
  session,
  busy,
  onResult,
  onComplete,
  onDelete,
  onDrop
}) {
  const [optionsOpen,setOptionsOpen]=useState(false);
  const index = session.exercises.findIndex((_, i) => !session.results[i]?.done);
  const finished = session.status === 'completed';
  const heading = useRef(null);
  useEffect(() => {
    heading.current?.focus();
  }, [index]);
  const exercise = session.exercises[index];
  const next = session.exercises.find((_, i) => i > index && !session.results[i]?.done);
  const workoutExercises=session.exercises.filter(e=>e.workout_id===exercise?.workout_id);
  const workoutIndex=workoutExercises.indexOf(exercise);
  const workoutName=exercise?.workout_name||session.workouts?.find(w=>!w.dropped)?.name||'Workout';
  return <div className="exercise-flow">
    {!finished && exercise ? <section aria-label="Current workout" className="space-y-3">
      <header className="flex items-start justify-between gap-3">
        <div><p className="text-xs text-muted-foreground mb-1">Current workout</p><h2 className="text-xl font-semibold leading-tight">{workoutName}</h2></div>
        <Popover open={optionsOpen} onOpenChange={setOptionsOpen}><PopoverTrigger asChild><AppButton type="button" variant="ghost" size="icon" aria-label="Workout options" disabled={busy}><MoreHorizontal/></AppButton></PopoverTrigger><PopoverContent align="end" className="w-48 p-1">
          <AppButton type="button" variant="ghost" className="w-full justify-start text-sm" disabled={busy} onClick={()=>{setOptionsOpen(false);onDelete(index);}}>Drop exercise</AppButton>
          {exercise.workout_id&&<AppButton type="button" variant="ghost" className="w-full justify-start text-sm" disabled={busy} onClick={()=>{setOptionsOpen(false);onDrop(exercise.workout_id);}}>Drop workout</AppButton>}
        </PopoverContent></Popover>
      </header>
      <AppCard className="exercise" key={index} as="article">
        <p className="text-xs text-muted-foreground">Exercise {workoutIndex+1} of {workoutExercises.length}</p>
        <h3 className="text-lg font-semibold leading-snug" ref={heading} tabIndex={-1}>{exercise.name}</h3>
        <p className="text-sm whitespace-pre-wrap">{prescriptionSummary(exercise)}</p>
        <ExerciseInfo exercise={exercise} showConfig />
        <Disclosure><summary className="text-sm">Log result (optional)</summary><AppLabel>Result<AppInput maxLength={200} disabled={busy} placeholder="e.g. 5 × 10s at +10 kg" value={session.results[index]?.actual || ''} onChange={e => onResult(index, 'actual', e.target.value)} /></AppLabel></Disclosure>
        <AppButton className="primary exercise-complete" disabled={busy} onClick={() => onComplete(index)}>Complete</AppButton>
      </AppCard>
      <aside className="rounded-lg border bg-muted/30 px-3 py-2" aria-label="Next up">
        <p className="text-xs font-medium text-muted-foreground">Next up</p>
        <p className="text-sm font-medium mt-1">{next?next.name:'Finish session'}</p>
        {next&&next.workout_id!==exercise.workout_id&&<p className="text-xs text-muted-foreground">{next.workout_name||'Next workout'}</p>}
      </aside>
    </section> : !finished && <h2 className="exercise-flow-done" ref={heading} tabIndex={-1}>No remaining exercises</h2>}
    {session.workouts?.filter(w => w.dropped).map(w => <Disclosure className="exercise-review" key={w.id}><summary>{w.name} · Dropped</summary>{w.exercises.map((e, i) => w.results[i]?.done && <p key={e.id || i}>{e.name}: {w.results[i].actual || 'Complete'}</p>)}</Disclosure>)}
    {session.results.some(r => r.done) && <Disclosure className="exercise-review" open={finished}>
      <summary>Completed exercises ({session.results.filter(r => r.done).length})</summary>
      {session.exercises.map((x, i) => session.results[i]?.done && <article key={i}>
        <strong>{i + 1}. {x.name}</strong>{session.timer?.exercise_ms?.[x.id]!=null&&<p className="text-xs text-muted-foreground">{formatTimer(session.timer.exercise_ms[x.id])}</p>}<p className="mono">{prescriptionSummary(x)}</p>
        <ExerciseInfo exercise={x} showConfig />
        <AppLabel>Result<AppInput maxLength={200} disabled={busy || finished} value={session.results[i]?.actual || ''} onChange={e => onResult(i, 'actual', e.target.value)} /></AppLabel>
      </article>)}
    </Disclosure>}
  </div>;
}
