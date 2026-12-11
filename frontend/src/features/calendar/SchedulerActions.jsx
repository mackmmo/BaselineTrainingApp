import React from 'react';
import {Button} from '../../components/ui/button.jsx';
export function SchedulerActions({onSession,onCycle,onManageCycles,cycleMode,picking}){
 return <section className="mb-3 rounded-lg border bg-card p-3" aria-label="Planning actions">
  <div className="flex flex-wrap items-end justify-between gap-3">
   <div><h2 className="text-sm font-semibold mb-2">Plan a session</h2><div className="flex flex-wrap gap-2"><Button size="sm" onClick={()=>onSession('workout')}>Workout</Button><Button size="sm" variant="outline" onClick={()=>onSession('climbing')}>Climbing</Button><Button size="sm" variant="outline" onClick={()=>onSession('assessment')}>Assessment</Button></div></div>
   <div className="flex flex-wrap gap-2"><Button size="sm" variant="outline" onClick={onCycle}>Plan a training cycle</Button><Button size="sm" variant="ghost" onClick={onManageCycles}>Manage cycles</Button></div>
  </div>
  {cycleMode&&<p role="status" className="mt-3 text-sm font-medium">{picking?'Select the cycle end date below.':'Select the cycle start date below.'}</p>}
 </section>;
}
