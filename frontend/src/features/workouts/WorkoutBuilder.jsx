import React,{useState} from 'react';
import {Plus, X, ChevronUp, ChevronDown} from 'lucide-react';
import {Button} from '../../components/ui/button.jsx';
import {Card} from '../../components/ui/card.jsx';
import {Badge} from '../../components/ui/badge.jsx';
import {ScrollArea} from '../../components/ui/scroll-area.jsx';
import {AppLabel,AppInput,AppSelect,AppAlert} from '../../components/app-ui.jsx';
import {confirmAction} from '../../components/ConfirmHost.jsx';
import {presets} from './presets.js';
import {api} from '../../lib/api.js';
import {WorkoutDetails} from './WorkoutDetails.jsx';
import {Dialog,DialogContent,DialogHeader,DialogTitle} from '../../components/ui/dialog.jsx';
import {Popover,PopoverTrigger,PopoverContent} from '../../components/ui/popover.jsx';
import {moveItem} from '../calendar/dayOrder.js';
import {configSummary} from './exerciseGuidance.js';

const newWorkout=()=>({name:'',category:'Strength',minutes:45,exercises:[]});
const allExercises=presets.flatMap(p=>p.exercises.map((x,i)=>({...x,key:`${p.id}-${i}`,variant:p.name,group:p.group,note:p.note,source:p.source})));
const library=allExercises.filter((x,i,all)=>all.findIndex(y=>y.name===x.name&&y.target===x.target&&y.group===x.group)===i);
const groups=['All',...new Set(library.map(x=>x.group))];

export function WorkoutBuilder({workouts,refresh}){
 const [draft,setDraft]=useState(newWorkout),[dirty,setDirty]=useState(false),[group,setGroup]=useState('All'),[details,setDetails]=useState(null),[busy,setBusy]=useState(false),[error,setError]=useState(''),[message,setMessage]=useState('');
 const [pickerOpen,setPickerOpen]=useState(false),[libraryOpen,setLibraryOpen]=useState(false),[added,setAdded]=useState(0);
 const visible=library.filter(x=>group==='All'||x.group===group);
 function update(patch){setDraft(d=>({...d,...patch}));setDirty(true);setMessage('');}
 async function open(workout){
  if(busy)return;
  setPickerOpen(false);
  if(workout&&workout.id===draft.id)return;
  if(dirty&&!(await confirmAction('Discard unsaved workout changes?')))return;
  setDraft(workout?structuredClone(workout):newWorkout());setDirty(false);setDetails(null);setError('');setMessage('');
 }
 function add(exercise){setAdded(n=>n+1);update({exercises:[...draft.exercises,{name:exercise.name,target:exercise.target,activity:exercise.activity||'unclassified',...(exercise.config?{config:structuredClone(exercise.config)}:{})}]});}
 async function save(e){
  e.preventDefault();setBusy(true);setError('');setMessage('');
  try{
   const saved=await api(draft.id?`workouts/${draft.id}/`:'workouts/',draft.id?'PUT':'POST',{name:draft.name.trim(),category:draft.category,minutes:Number(draft.minutes),exercises:draft.exercises});
   setDraft(saved);setDirty(false);setMessage('Workout saved.');await refresh();
  }catch(e){setError(e.message);}finally{setBusy(false);}
 }
 const libraryPanel=<Card className="workout-library-pane gap-0 rounded-lg p-0 shadow-none">
    <div className="workout-pane-heading"><h2>Exercise Library</h2><span className="text-xs text-muted-foreground">{visible.length}</span></div>
    <div className="px-3 pt-2"><Button type="button" variant="ghost" size="sm" disabled={busy} onClick={()=>{setLibraryOpen(false);setDetails({exercise:{name:'',target:''},editing:true,creating:true});}}><Plus className="size-3.5"/>Custom exercise</Button></div><div className="workout-filter"><AppLabel>Category<AppSelect value={group} onChange={e=>setGroup(e.target.value)}>{groups.map(g=><option key={g}>{g}</option>)}</AppSelect></AppLabel></div>
    <ScrollArea className="workout-library-scroll" aria-label="Exercise library">
     <ul className="workout-library-rows">{visible.map(exercise=><li key={exercise.key}>
      <Button type="button" variant="ghost" className="workout-library-name h-auto min-w-0 flex-1 justify-start whitespace-normal rounded-none px-3 py-2 text-left" onClick={()=>setDetails({exercise})} aria-label={`Inspect ${exercise.name} · ${exercise.variant}`}><span><strong>{exercise.name}</strong><small>{exercise.variant}</small></span></Button>
      <Button type="button" size="icon-sm" variant="ghost" disabled={busy} aria-label={`Add ${exercise.name} · ${exercise.variant}`} onClick={()=>add(exercise)}><Plus className="size-4"/></Button>
     </li>)}</ul>
    </ScrollArea>
   </Card>;
 return <section className="workout-workspace" aria-label="Workout management">
  <div className="page-heading workout-page-heading"><h1>Workouts</h1><div role="group" aria-label="Workout actions" className="flex flex-wrap items-center gap-2"><Button type="button" size="sm" disabled={busy} onClick={()=>open(null)}><Plus className="size-3.5"/>New workout</Button>
      <Popover open={pickerOpen} onOpenChange={setPickerOpen}>
       <PopoverTrigger asChild><Button type="button" variant="outline" size="sm" disabled={busy}>Saved workouts</Button></PopoverTrigger>
       <PopoverContent side="bottom" align="end" className="workout-picker w-80 max-w-[calc(100vw-2rem)] p-0" aria-label="Saved workouts">
        <div className="workout-pane-heading"><h3>Saved workouts</h3><Button type="button" variant="ghost" size="sm" disabled={busy} onClick={()=>open(null)}><Plus className="size-3.5"/>New</Button></div>
        <ScrollArea className="h-64" aria-label="Saved workout list">
         {workouts.length?<ul className="workout-saved-rows">{workouts.map(workout=><li key={workout.id}><Button type="button" variant="ghost" disabled={busy} aria-pressed={draft.id===workout.id} className="h-auto w-full justify-start whitespace-normal rounded-none px-3 py-3 text-left data-[selected=true]:bg-accent" data-selected={draft.id===workout.id} onClick={()=>open(workout)}><span><strong className="block text-sm font-medium">{workout.name}</strong><small className="block text-xs text-muted-foreground">{workout.exercises.length} {workout.exercises.length===1?'exercise':'exercises'} · {workout.minutes} min</small></span></Button></li>)}</ul>:<p className="workout-empty">No saved workouts.</p>}
        </ScrollArea>
       </PopoverContent>
      </Popover>

  </div></div>
  {error&&<AppAlert>{error}</AppAlert>}
  <div className="workout-columns">
   <Card as="form" className="workout-editor-pane gap-0 rounded-lg p-0 shadow-none" onSubmit={save}>
    <div className="workout-pane-heading"><h2>{draft.id?'Edit workout':'New workout'}</h2><Badge variant="secondary">{dirty?'Unsaved':draft.id?'Saved':'Draft'}</Badge></div>
    <div className="workout-editor-fields"><AppLabel>Workout name<AppInput required maxLength={120} disabled={busy} value={draft.name} placeholder="Workout name" onChange={e=>update({name:e.target.value})}/></AppLabel>
     <div className="form-row"><AppLabel>Focus<AppSelect value={draft.category} disabled={busy} onChange={e=>update({category:e.target.value})}>{['Strength','Endurance','Technique','Recovery'].map(x=><option key={x}>{x}</option>)}</AppSelect></AppLabel><AppLabel>Minutes<AppInput type="number" required min="1" max="1440" disabled={busy} value={draft.minutes} onChange={e=>update({minutes:e.target.value})}/></AppLabel></div>
    </div>
    <div className="workout-exercise-heading"><h3>Exercises <span className="text-muted-foreground">({draft.exercises.length})</span></h3><Button type="button" variant="outline" size="sm" className="mobile-library-trigger hidden max-[700px]:inline-flex" onClick={()=>{setAdded(0);setLibraryOpen(true);}}><Plus className="size-4"/>Exercise Library</Button></div>
    <ScrollArea className="workout-editor-scroll" aria-label="Workout exercises">
     {!draft.exercises.length?<p className="workout-empty">Add exercises from the library.</p>:<ol className="workout-editor-rows">{draft.exercises.map((exercise,i)=><li key={i}>
      <span className="w-6 shrink-0 text-center text-xs tabular-nums text-muted-foreground" aria-hidden="true">{i+1}</span>
      <Button type="button" variant="ghost" className="workout-editor-name h-auto min-w-0 flex-1 justify-start whitespace-normal rounded-none px-1 py-2 text-left" disabled={busy} onClick={()=>setDetails({exercise,index:i,editing:true})} aria-label={`Edit ${exercise.name}, exercise ${i+1}`}><span><strong>{exercise.name}</strong><small>{configSummary(exercise.config)||exercise.target}</small></span></Button>
      <div className="flex shrink-0 items-center" role="group" aria-label={`Reorder ${exercise.name}, exercise ${i+1}`}>
       <Button type="button" variant="ghost" size="icon-sm" disabled={busy||i===0} title="Move up" aria-label={`Move ${exercise.name} up, exercise ${i+1}`} onClick={()=>update({exercises:moveItem(draft.exercises,i,i-1)})}><ChevronUp className="size-4"/></Button>
       <Button type="button" variant="ghost" size="icon-sm" disabled={busy||i===draft.exercises.length-1} title="Move down" aria-label={`Move ${exercise.name} down, exercise ${i+1}`} onClick={()=>update({exercises:moveItem(draft.exercises,i,i+1)})}><ChevronDown className="size-4"/></Button>
      </div>
      <Button type="button" variant="ghost" size="icon-sm" disabled={busy} aria-label={`Remove ${exercise.name}, exercise ${i+1}`} onClick={()=>update({exercises:draft.exercises.filter((_,j)=>j!==i)})}><X className="size-4"/></Button>
     </li>)}</ol>}
    </ScrollArea>
    <div className="workout-editor-footer">
     {message&&<span role="status" className="text-xs text-muted-foreground">{message}</span>}
     <div className="ml-auto flex items-center gap-2">

      <Button type="submit" size="sm" disabled={busy||!draft.name.trim()||!draft.exercises.length}>{busy?'Saving…':'Save workout'}</Button>
     </div>
    </div>
   </Card>
   <div className="desktop-exercise-library">{libraryPanel}</div>
  </div>
  <Dialog open={libraryOpen} onOpenChange={setLibraryOpen}><DialogContent className="exercise-library-dialog flex flex-col gap-0 p-0" aria-describedby={undefined}><DialogHeader className="sr-only"><DialogTitle>Exercise Library</DialogTitle></DialogHeader>{libraryPanel}<div className="flex shrink-0 items-center justify-between border-t p-3"><span role="status" className="text-xs text-muted-foreground">{added?`${added} added · `:''}{draft.exercises.length} in workout</span><Button type="button" size="sm" onClick={()=>setLibraryOpen(false)}>Done</Button></div></DialogContent></Dialog>
  {details&&<WorkoutDetails exercise={details.exercise} editing={!!details.editing} creating={!!details.creating} index={details.index} count={draft.exercises.length} onClose={()=>setDetails(null)} onSave={exercise=>{if(details.creating)add(exercise);else if(details.editing)update({exercises:draft.exercises.map((x,i)=>i===details.index?exercise:x)});setDetails(null);}}/>}
 </section>;
}
