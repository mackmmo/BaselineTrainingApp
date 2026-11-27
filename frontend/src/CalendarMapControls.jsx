import React from 'react';
import {heatColor,metricNumber} from './calendarMetrics.js';
const layerLabels={heatmap:'Heatmap',workouts:'Workouts',assessments:'Assessments',cycles:'Cycle bands',values:'Recorded values',grid:'Grid lines',legend:'Color scale'};
export function CalendarMapControls({layers,setLayers,metric,options,setMetric,heat,heatEnabled}){
 const controls=<>
  <label>Data layer<select value={metric.id} onChange={e=>setMetric(e.target.value)}>{options.map(m=><option value={m.id} key={m.id}>{m.label}</option>)}</select></label>
  <fieldset><legend>Layers</legend>{Object.entries(layerLabels).map(([key,label])=><label className="map-layer-check" key={key}><input type="checkbox" checked={layers[key]} onChange={e=>setLayers({...layers,[key]:e.target.checked})}/>{label}</label>)}</fieldset>
 </>;
 return <>
 <details className="map-controls" onKeyDown={e=>{if(e.key==='Escape'){e.currentTarget.open=false;e.currentTarget.querySelector('summary').focus();}}}>
  <summary aria-label="Map controls" title="Map controls"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><path d="m3 8 9-5 9 5-9 5Z M3 12l9 5 9-5 M3 16l9 5 9-5"/></svg></summary>
  <div className="map-control-panel"><div className="map-control-heading"><strong>Calendar layers</strong><button type="button" aria-label="Close map controls" onClick={e=>{const details=e.currentTarget.closest('details');details.open=false;details.querySelector('summary').focus();}}>×</button></div>{controls}</div>
 </details>
 {heatEnabled&&layers.legend&&<div className="map-scale" title={metric.description}><strong>{metric.label}</strong><div><span>{metricNumber(heat.min)}</span><i style={{background:`linear-gradient(90deg,${[0,.25,.5,.75,1].map(t=>heatColor(heat.min+t*(heat.max-heat.min),heat.min,heat.max)).join(',')})`}}/><span>{metricNumber(heat.max)} {metric.unit}</span></div><small>Interpolated between readings</small></div>}
 </>;
}
