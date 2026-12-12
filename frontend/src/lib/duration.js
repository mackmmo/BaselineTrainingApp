export function formatDuration(minutes) {
 const total=Math.max(0,Math.round(Number(minutes)||0));
 const hours=Math.floor(total/60), remainder=total%60;
 return hours?`${hours}h${remainder?` ${remainder}m`:''}`:`${total}m`;
}
export function sessionMinutes(session){
 if(session.status!=='completed')return plannedMinutes(session);
 if(session.actual_minutes>0)return Number(session.actual_minutes);
 if(session.timer?.elapsed_ms>0)return Math.max(1,Math.round(session.timer.elapsed_ms/60000));
 return plannedMinutes(session);
}

export function sessionDuration(session){
 const minutes=sessionMinutes(session);
 if(!minutes)return '—';
 const estimate=session.status==='completed'&&!session.actual_minutes&&!session.timer?.elapsed_ms;
 return formatDuration(minutes)+(estimate?' est.':'');
}

export function plannedMinutes(session) {
 if(session.kind==='climbing'||!Array.isArray(session.workouts))return Math.max(0,Number(session.minutes)||0);
 return session.workouts.filter(w=>!w.dropped).reduce((sum,w)=>sum+Math.max(0,Number(w.minutes)||0),0);
}
