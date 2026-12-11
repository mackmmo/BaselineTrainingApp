import React, {useState} from 'react';
import {Tabs,TabsList,TabsTrigger,TabsContent} from '../../components/ui/tabs.jsx';
import {AppButton,AppLabel,AppSelect,AppAlert} from '../../components/app-ui.jsx';
import {ClimbingPlanForm} from '../sessions/ClimbingSession.jsx';
import {api} from '../../lib/api.js';

export function DayPlanner({date,cycleId,workouts,onSaved,onAssessment,onNewWorkout,initialType='workout'}) {
 const [type,setType]=useState(initialType),[workout,setWorkout]=useState('');
 const [busy,setBusy]=useState(false),[error,setError]=useState(''),[notice,setNotice]=useState('');
 async function saved(session) {
  await onSaved(session);
  setNotice(`${session.name} scheduled.`);
 }
 return <section className="my-3 rounded-lg border p-3" aria-label="Plan a session">
  <h3 className="mb-2 text-sm font-semibold">Plan a session</h3>
  <Tabs value={type} onValueChange={value=>{setType(value);setNotice('');setError('');}}>
   <TabsList className="w-full"><TabsTrigger value="workout">Workout</TabsTrigger><TabsTrigger value="climbing">Climbing</TabsTrigger><TabsTrigger value="assessment">Assessment</TabsTrigger></TabsList>
   <TabsContent value="workout"><form className="space-y-3" onSubmit={async e=>{
    e.preventDefault();setBusy(true);setError('');setNotice('');
    try{await saved(await api('sessions/','POST',{date,workout_id:Number(workout),cycle:cycleId?Number(cycleId):null}));}
    catch(error){setError(error.message);}finally{setBusy(false);}
   }}>
    <AppLabel>Saved workout<AppSelect required disabled={busy} value={workout} onChange={e=>setWorkout(e.target.value)}><option value="" disabled>Select a workout</option>{workouts.map(w=><option key={w.id} value={w.id}>{w.name}</option>)}</AppSelect></AppLabel>
    <div className="flex flex-wrap gap-2"><AppButton disabled={busy||!workout} type="submit">Schedule workout</AppButton><AppButton type="button" variant="ghost" disabled={busy} onClick={onNewWorkout}>Create workout</AppButton></div>
   </form></TabsContent>
   <TabsContent value="climbing"><ClimbingPlanForm date={date} cycleId={cycleId} onSaved={saved}/></TabsContent>
   <TabsContent value="assessment"><AppButton onClick={()=>onAssessment({date,status:'planned',cycle:cycleId?Number(cycleId):null})}>Schedule assessment</AppButton></TabsContent>
  </Tabs>
  {error&&<AppAlert>{error}</AppAlert>}
  {notice&&<p role="status" className="mt-2 text-xs text-muted-foreground">{notice}</p>}
 </section>;
}
