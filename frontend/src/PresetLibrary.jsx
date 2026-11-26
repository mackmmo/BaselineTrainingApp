import React,{useState} from 'react';
import {presets} from './presets';
export function PresetLibrary({onSelect}){
  const [focus,setFocus]=useState('All');
  return <section className="preset-library"><div className="preset-heading"><div><h2>Presets</h2></div><label>Focus<select value={focus} onChange={e=>setFocus(e.target.value)}>{['All','Strength','Technique','Endurance'].map(x=><option key={x}>{x}</option>)}</select></label></div><div className="preset-grid">{presets.filter(p=>focus==='All'||p.category===focus).map(p=><article className="preset-card" key={p.id}><p className="eyebrow">{p.category} · {p.minutes} MIN{p.estimated?' EST.':''}</p><h3>{p.name}</h3><details><summary>Exercises ({p.exercises.length})</summary><ul>{p.exercises.map(x=><li key={x.name}><strong>{x.name}</strong><small>{x.target}</small></li>)}</ul></details><button onClick={()=>onSelect({name:p.name,category:p.category,minutes:p.minutes,exercises:p.exercises.map(x=>({...x}))})}>Use preset</button></article>)}</div></section>;
}
