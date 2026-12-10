export function nextUnstarted(sessions){return sessions.filter(s=>s.status==='planned').sort((a,b)=>a.date.localeCompare(b.date)||(a.position||0)-(b.position||0)||a.id-b.id)[0]||null;}
export function goalDays(today,date){return Math.round((Date.parse(date+'T00:00:00Z')-Date.parse(today+'T00:00:00Z'))/86400000);}
export function forcePRs(rows){
 const groups=new Map();
 for(const a of rows){if(a.status!=='completed'||a.protocol!=='force_sensor'||!['peak_force','ten_second'].includes(a.measurement))continue;
 const id=JSON.stringify([a.grip.trim().toLowerCase(),Number(a.edge_mm),a.unit]);
 if(!groups.has(id))groups.set(id,{id,label:`${a.grip} · ${Number(a.edge_mm)} mm · ${a.unit==='kg'?'kgf':'lbf'}`,unit:a.unit==='kg'?'kgf':'lbf',records:{}});
 for(const hand of a.hand==='separate'?['left','right']:[a.hand]){
 const value=a.hand==='separate'?a[hand+'_load']:a.load;
 if(value==null||value===''||!Number.isFinite(Number(value)))continue;
 const key=a.measurement+':'+hand,group=groups.get(id),previous=group.records[key];
 if(!previous||Number(value)>previous.value)group.records[key]={value:Number(value),date:a.date};
 }
 }
 return [...groups.values()].sort((a,b)=>a.label.localeCompare(b.label));
}

export function upcomingWeek(sessions,today){
 const end=new Date(today+'T12:00:00Z');end.setUTCDate(end.getUTCDate()+6);
 const through=end.toISOString().slice(0,10);
 return sessions.filter(s=>s.status==='planned'&&s.date>=today&&s.date<=through).sort((a,b)=>a.date.localeCompare(b.date)||(a.position||0)-(b.position||0)||a.id-b.id);
}
