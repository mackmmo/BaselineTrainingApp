import {climbingActivities} from './climbingRecords.js';

export const metrics={time:'Training time',count:'Count',sessions:'Session count',rpe:'Average RPE',finger_strength:'Finger strength'};
export const intervals={day:'Day',week:'Week',month:'Month'};
export const groups={activity:'Activity',exercise:'Exercise',workout:'Workout',category:'Category',...intervals};
export const hands={separate:'Left and right',combined:'Sum left + right',left:'Left only',right:'Right only'};

export function chartLabels(chart){
 const {metric,group,climbingActivities:selected}=chart;
 const finger=metric==='finger_strength';
 const by=selected&&!intervals[group]?'climbing activity':groups[group]?.toLowerCase();
 const measure=finger&&chart.strength_mode==='relative'?'Strength to weight':metrics[metric];
 const title=Object.values(metrics).includes(chart.title)||!chart.title?measure+' by '+by:chart.title;
 let detail=selected?(selected.length===Object.keys(climbingActivities).length?'All climbing':selected.map(key=>climbingActivities[key]).join(', ')):'All training';
 let unit={time:'minutes',sessions:'sessions',rpe:'1–10',count:'sessions'}[metric];
 if(metric==='count'&&!selected){
  unit=['activity','exercise'].includes(group)?'exercises + climbing sessions':'workouts + climbing sessions';
 }
 if(finger){
  unit=chart.strength_mode==='relative'?'% BW':chart.unit==='lb'?'lbf':'kgf';
  detail=[chart.measurement==='peak_force'?'Peak force':'10-second average',hands[chart.hand_display||'separate'],chart.grip||'Half crimp',(chart.edge_mm||20)+' mm'].join(' · ');
 }
 const summary=measure+' ('+unit+') · '+(finger?'Average per ':'By ')+by;
 return {title,summary,detail};
}
