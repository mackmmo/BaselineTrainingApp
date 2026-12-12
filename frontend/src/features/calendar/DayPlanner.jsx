import React, {useState} from 'react';
import {Tabs,TabsList,TabsTrigger,TabsContent} from '../../components/ui/tabs.jsx';
import {AppButton,AppLabel,AppSelect,AppAlert} from '../../components/app-ui.jsx';
import {ClimbingPlanForm} from '../sessions/ClimbingSession.jsx';
import {api} from '../../lib/api.js';

export function DayPlanner({date,cycleId,workouts,onSaved,onAssessment,onNewWorkout,sessions}) {
 const [destination,setDestination]=useState('');
 const targets=sessions.filter(s=>s.date===date&&s.kind!=='climbing'&&s.status==='planned');
 const target=targets.find(s=>String(s.id)===destination);
 const [type,setType]=useState('workout'),[workout,setWorkout]=useState('');
 const [busy,setBusy]=useState(false),[error,setError]=useState('');
 return <section className="my-3" aria-label="Plan a session">
  <Tabs value={type} onValueChange={value=>{setType(value);setError('');}}>
   <TabsList className="w-full"><TabsTrigger value="workout">Workout</TabsTrigger><TabsTrigger value="climbing">Climbing</TabsTrigger><TabsTrigger value="assessment">Assessment</TabsTrigger></TabsList>
   <TabsContent value="workout"><form className="space-y-3" onSubmit={async e=>{
    e.preventDefault();setBusy(true);setError('');
    try{await onSaved(target?await api(`sessions/${target.id}/workouts/`,'POST',{operation:'add',workout_id:Number(workout)}):await api('sessions/','POST',{date,workout_id:Number(workout),cycle:cycleId?Number(cycleId):null}));}
    catch(error){setError(error.message);}finally{setBusy(false);}
   }}>
    {targets.length>0&&<AppLabel>Session<AppSelect disabled={busy} value={target?destination:''} onChange={event=>setDestination(event.target.value)}>
     <option value="">New session</option>
     {targets.map(s=><option key={s.id} value={s.id}>{s.name}</option>)}
    </AppSelect></AppLabel>}
    <AppLabel>Saved workout<AppSelect required disabled={busy} value={workout} onChange={e=>setWorkout(e.target.value)}><option value="" disabled>Select a workout</option>{workouts.map(w=><option key={w.id} value={w.id}>{w.name}</option>)}</AppSelect></AppLabel>
    <div className="flex flex-wrap gap-2"><AppButton disabled={busy||!workout} type="submit">{target?'Add to session':'Schedule workout'}</AppButton><AppButton type="button" variant="ghost" disabled={busy} onClick={onNewWorkout}>Create workout</AppButton></div>
   </form></TabsContent>
   <TabsContent value="climbing"><ClimbingPlanForm date={date} cycleId={cycleId} onSaved={onSaved}/></TabsContent>
   <TabsContent value="assessment"><AppButton onClick={()=>onAssessment({date,status:'planned',cycle:cycleId?Number(cycleId):null})}>Schedule assessment</AppButton></TabsContent>
  </Tabs>
  {error&&<AppAlert>{error}</AppAlert>}
 </section>;
}
