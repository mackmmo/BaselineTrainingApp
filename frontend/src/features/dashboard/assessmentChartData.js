const poundsPerKg=2.2046226218;

function relativeScale(data,series,weightLb){
 const loads=data.flatMap(row=>Object.keys(series).map(key=>row[key])).filter(Number.isFinite).map(ratio=>ratio*weightLb);
 const peak=Math.max(...loads);
 const low=Math.max(0,Math.floor(Math.min(peak*2/3,Math.min(...loads)-1)));
 const high=Math.max(low+5,Math.ceil(peak)+1);
 const step=Math.ceil((high-low)/55);
 const labelStep=Math.ceil((high-low)/step/5);
 const grid=Array.from({length:Math.floor((high-low)/step)+1},(_,index)=>(low+index*step)/weightLb);
 return {domain:[low/weightLb,high/weightLb],grid,ticks:grid.filter((_,index)=>index%labelStep===0),step,weightLb};
}

export function assessmentChartData(assessments,chart,range){
 const hand=chart.hand_display||'separate',relative=chart.strength_mode==='relative',unit=chart.unit||'kg';
 const series=hand==='separate'?{left:'Left',right:'Right'}:hand==='combined'?{combined:'Left + right'}:{[hand]:hand==='left'?'Left':'Right'};
 const buckets=new Map();let missingWeight=0,reference=null;
 for(const a of assessments){
  if(a.status!=='completed'||a.protocol!=='force_sensor'||a.measurement!==(chart.measurement||'ten_second')||a.date>range.end||(range.start&&a.date<range.start))continue;
  if(a.grip.trim().toLowerCase()!==(chart.grip||'Half crimp').trim().toLowerCase()||Number(a.edge_mm)!==Number(chart.edge_mm||20))continue;
  if(relative&&!(Number(a.bodyweight)>0)){missingWeight++;continue;}
  const result=value=>value==null||value===''?null:relative?Number(value)/Number(a.bodyweight):Number(value)*(a.unit===unit?1:unit==='lb'?poundsPerKg:1/poundsPerKg);
  const left=result(a.hand==='separate'?a.left_load:a.hand==='left'?a.load:null),right=result(a.hand==='separate'?a.right_load:a.hand==='right'?a.load:null);
  const values=hand==='combined'?{combined:left!==null&&right!==null?left+right:null}:{left,right};
  let label=a.date;
  if(chart.group==='month')label=a.date.slice(0,7);
  if(chart.group==='week'){const d=new Date(a.date+'T12:00:00Z');d.setUTCDate(d.getUTCDate()-((d.getUTCDay()+6)%7));label=d.toISOString().slice(0,10);}
  for(const key of Object.keys(series))if(values[key]!=null){
   if(relative&&(!reference||a.date>reference.date))reference=a;
   if(!buckets.has(label))buckets.set(label,{label,sums:{},counts:{}});
   const b=buckets.get(label);b.sums[key]=(b.sums[key]||0)+values[key];b.counts[key]=(b.counts[key]||0)+1;
  }
 }
 const data=[...buckets.values()].sort((a,b)=>a.label.localeCompare(b.label)).map(b=>({label:b.label,...Object.fromEntries(Object.keys(series).map(key=>[key,b.counts[key]?b.sums[key]/b.counts[key]:null]))}));
 const scale=reference?relativeScale(data,series,Number(reference.bodyweight)*(reference.unit==='kg'?poundsPerKg:1)):null;
 return {data,series,missingWeight,scale,unit:relative?'% BW':unit==='kg'?'kgf':'lbf'};
}
