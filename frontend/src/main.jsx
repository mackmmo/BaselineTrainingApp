import React, {useState,useEffect} from 'react';
import {createRoot} from 'react-dom/client';
import {api} from './api';
import './style.css';
import {HomeDashboard} from './HomeDashboard';
import {AssessmentDialog} from './AssessmentDialog';
import {WorkoutTimer} from './WorkoutTimer.jsx';
import {DayActivities} from './DayActivities';
import {dayActivities} from './dayOrder';
import {ExerciseFlow} from './ExerciseFlow.jsx';
import {emptyTimer,readTimer,cacheTimer,startTimer,stopTimer,timerMinutes,timerKey} from './workoutTimer.js';
import {ExerciseInfo} from './ExerciseInfo';
import {WorkoutBuilder} from './WorkoutBuilder';
import {Assessments,protocols,hands,assessmentResult,measurements} from './Assessments';
import {CalendarViewport} from './CalendarViewport';
import {CalendarMapControls} from './CalendarMapControls';
import {BlockManager} from './BlockManager';
import {baseMetrics,assessmentSeries,metricData,heatColor,metricNumber,heatForDate} from './calendarMetrics.js';
import {blocksOnDate,blockColor} from './calendarBlocks.js';

const dateKey=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const today=dateKey(new Date());
const longDate=k=>new Date(k+'T12:00:00').toLocaleDateString(undefined,{weekday:'long',month:'long',day:'numeric'});

function App(){
  const [user,setUser]=useState(undefined),[page,setPage]=useState('overview'),[error,setError]=useState(''),[busy,setBusy]=useState(false);
  const [workouts,setWorkouts]=useState([]),[sessions,setSessions]=useState([]),[cycles,setCycles]=useState([]),[cycleId,setCycleId]=useState('');
  const [month,setMonth]=useState(new Date(new Date().getFullYear(),new Date().getMonth(),1)),[selected,setSelected]=useState(null),[active,setActive]=useState(null);
  const [scheduleWorkout,setScheduleWorkout]=useState(''),[register,setRegister]=useState(false),[signupCodeRequired,setSignupCodeRequired]=useState(false);
  const [assessments,setAssessments]=useState([]),[assessmentDraft,setAssessmentDraft]=useState(null);
  const [layers,setLayers]=useState({heatmap:true,workouts:true,assessments:true,cycles:true,values:true,grid:true,legend:true});
  const [visualization,setVisualization]=useState('off');
  const [mobileDetail,setMobileDetail]=useState(false);
  const [calendarTab,setCalendarTab]=useState('day'),[cycleRange,setCycleRange]=useState(null),[rangeAnchor,setRangeAnchor]=useState(null);
  function pickCalendarDay(key){setSelected(key);if(window.matchMedia('(max-width:700px)').matches&&(calendarTab==='day'||rangeAnchor))setMobileDetail(true);if(calendarTab==='cycles'){if(!rangeAnchor){setRangeAnchor(key);setCycleRange({start:key,end:key});}else{setCycleRange({start:key<rangeAnchor?key:rangeAnchor,end:key>rangeAnchor?key:rangeAnchor});setRangeAnchor(null);}}}
  async function refresh(){const [w,s,c,a]=await Promise.all([api('workouts/'),api('sessions/'),api('cycles/'),api('assessments/')]);setWorkouts(w);setSessions(s);setCycles(c);setAssessments(a);}
  async function run(fn){setBusy(true);setError('');try{await fn();}catch(e){setError(e.message);}finally{setBusy(false);}}
  useEffect(()=>{run(async()=>{const a=await api('auth/');setUser(a.user);setSignupCodeRequired(a.signup_code_required);if(a.user)await refresh();});},[]);
  const shown=cycleId?sessions.filter(s=>s.cycle===Number(cycleId)):sessions;
  const shownAssessments=assessments.filter(a=>!cycleId||a.cycle===Number(cycleId));
  function openAssessment(record){setAssessmentDraft(record);setError('');}
  const metricOptions=[...baseMetrics,...assessmentSeries(shownAssessments)];
  const metric=metricOptions.find(m=>m.id===visualization)||baseMetrics[0];
  const heat=metricData(metric,shown);
  const calendarWeeks=Math.ceil((((month.getDay()+6)%7)+new Date(month.getFullYear(),month.getMonth()+1,0).getDate())/7);
  const heatEnabled=layers.heatmap&&metric.id!=='off';
  const completed=shown.filter(s=>s.status==='completed');
  const minutes=completed.reduce((n,s)=>n+(s.actual_minutes||0),0);
  const cycle=cycles.find(c=>c.id===Number(cycleId));
  async function begin(s){await run(async()=>{
    let timer=s.status==='completed'?{...emptyTimer(),...s.timer}:readTimer(user,s.id,s.timer);
    if(s.status==='planned')timer=startTimer(timer);
    const next=s.status==='planned'?await api(`sessions/${s.id}/`,'PATCH',{status:'in_progress',timer}):s;
    if(s.status!=='completed')cacheTimer(user,s.id,timer);
    setActive({...next,timer,results:next.exercises.map((_,i)=>({done:false,actual:'',...next.results[i]})),actual_minutes:next.actual_minutes??'',effort:next.effort||5});setPage('session');
  });}
  async function deleteSession(session){
    const message=`Delete "${session.name}" on ${session.date}?${session.status!=='planned'?' Its logged results will also be deleted.':''} This cannot be undone.`;
    if(busy||!window.confirm(message))return;
    await run(async()=>{await api(`sessions/${session.id}/`,'DELETE');setSessions(items=>items.filter(x=>x.id!==session.id));try{localStorage.removeItem(timerKey(user,session.id));}catch{}if(active?.id===session.id){setActive(null);if(page==='session'){setSelected(session.date);setPage('calendar');}}await refresh();});
  }
  function nav(p){setPage(p);setError('');if(p==='calendar')setMobileDetail(false);}
  function updateResult(i,field,value){setActive(a=>({...a,results:a.results.map((r,j)=>i===j?{...r,[field]:value}:r)}));}
  async function saveSession(finish=false,results=active.results){await run(async()=>{
    const timer=finish?stopTimer(active.timer):active.timer;
    const minutes=timer.started_at==null?(active.actual_minutes===''?null:Number(active.actual_minutes)):timerMinutes(timer);
    if(minutes>1440)throw new Error('Workout timer exceeds 24 hours. Pause the timer and use Adjust time to correct the duration.');
    const saved=await api(`sessions/${active.id}/`,'PATCH',{results,actual_minutes:minutes,timer,effort:Number(active.effort),notes:active.notes,status:finish?'completed':'in_progress'});
    cacheTimer(user,active.id,timer);setActive({...saved,timer});await refresh();if(finish){setSelected(saved.date);setPage('overview');}
  });}
  async function deleteExercise(session,index){
    if(busy||!window.confirm(`Delete "${session.exercises[index].name}" from this session? Any result for this exercise will be removed.`))return;
    await run(async()=>{
      const isActive=page==='session'&&active?.id===session.id;
      const saved=await api(`sessions/${session.id}/`,'PATCH',{delete_exercise:index,...(isActive?{results:active.results}: {})});
      if(isActive)setActive(a=>({...a,exercises:saved.exercises,results:saved.results,workouts:saved.workouts}));
      await refresh();
    });
  }
  async function editSessionWorkouts(session,change){
    if(busy)return;
    if(change.operation==='drop'&&!window.confirm('Drop this workout from the session? Recorded results will be kept.'))return;
    await run(async()=>{
      const isActive=page==='session'&&active?.id===session.id;
      if(isActive)await api(`sessions/${session.id}/`,'PATCH',{results:active.results,timer:active.timer,notes:active.notes,effort:Number(active.effort)});
      const saved=await api(`sessions/${session.id}/workouts/`,'POST',change);
      if(isActive)setActive(a=>({...saved,timer:a.timer,actual_minutes:a.actual_minutes,effort:a.effort}));
      await refresh();
    });
  }
  async function editSession(session,changes){await run(async()=>{await api(`sessions/${session.id}/`,'PATCH',changes);await refresh();});}
  const reorderExercises = (session,order)=>run(async()=>{await api(`sessions/${session.id}/`,'PATCH',{exercise_order:order});await refresh();});
  function stats(){return <div className="stats"><div><span>Scheduled</span><strong>{shown.filter(s=>s.status==='planned').length}</strong></div><div><span>Completed</span><strong>{completed.length}<small> / {shown.length}</small></strong></div><div><span>Training time</span><strong>{minutes}<small> min</small></strong></div></div>;}
  const notice=error&&<div className="error" role="alert">{error}</div>;
  if(user===undefined)return <main className="loading">{notice||'Loading…'}</main>;
  if(!user)return <main className="login"><section className="signin"><div className="brand"><img src="/baseline-logo.png" alt="Baseline"/><span>TRAINING</span></div><h1>{register?'Create account':'Sign in'}</h1>{notice}<form onSubmit={e=>{e.preventDefault();const f=new FormData(e.currentTarget);run(async()=>{const a=await api('auth/','POST',{username:f.get('username'),password:f.get('password'),register,signup_code:f.get('signup_code')});setUser(a.user);await refresh();});}}><label>Username<input name="username" autoComplete="username" required maxLength={150}/></label><label>Password<input name="password" type="password" autoComplete={register?'new-password':'current-password'} required minLength={register?8:1}/></label><>{register&&signupCodeRequired&&<label>Signup code<input name="signup_code" type="password" autoComplete="off" required/></label>}</><button className="primary" disabled={busy}>{busy?'Please wait…':register?'Create account':'Sign in'}</button></form><button className="text-button" onClick={()=>{setRegister(!register);setError('');}}>{register?'Sign in':'Create account'}</button></section></main>;
  return <div className={'app '+(page==='calendar'?'calendar-app '+(mobileDetail?'mobile-detail-open':''):'')}><header><button className="brand" onClick={()=>nav('overview')}><img src="/baseline-logo.png" alt="Baseline"/><span>TRAINING</span></button><nav aria-label="Main navigation">{[['overview','Home'],['calendar','Calendar'],['planner','Workouts']].map(([p,label])=><button key={p} className={page===p?'current':''} onClick={()=>nav(p)}>{label}</button>)}</nav><button className="signout" disabled={busy} onClick={()=>run(async()=>{await api('auth/','DELETE');setUser(null);setActive(null);setCycleId('');setPage('overview');})}>Sign out</button></header><main className={page==='planner'?'planner-page':''}>{notice}<div className="page-heading"><div><h1>{page==='calendar'?'Calendar':page==='planner'?'Workouts':page==='overview'?'Home':active?.name||'Workout'}</h1></div>{page!=='session'&&page!=='planner'&&<label className="cycle-picker">Training cycle<select value={cycleId} onChange={e=>setCycleId(e.target.value)}><option value="">All training</option>{cycles.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></label>}</div>
  {page==='calendar'&&<><div className={'calendar-layout '+(selected?'has-selection':'')}><section className={'calendar map-layout-map '+(heatEnabled&&layers.legend?'has-color-scale':'')}><div className="mobile-calendar-tools"><button type="button" onClick={()=>{setCalendarTab(calendarTab==='cycles'?'day':'cycles');setMobileDetail(calendarTab!=='cycles');}}> {calendarTab==='cycles'?'Done choosing dates':'Cycle planner'}</button>{calendarTab==='cycles'&&<span>{rangeAnchor?'Choose end date':'Choose start date'}</span>}</div><div className="calendar-toolbar"><h2>{month.toLocaleDateString(undefined,{month:'long',year:'numeric'})}</h2><div className="month-buttons"><button aria-label="Previous month" onClick={()=>setMonth(new Date(month.getFullYear(),month.getMonth()-1,1))}>‹</button><button onClick={()=>{setMonth(new Date(new Date().getFullYear(),new Date().getMonth(),1));setSelected(today);}}>Today</button><button aria-label="Next month" onClick={()=>setMonth(new Date(month.getFullYear(),month.getMonth()+1,1))}>›</button></div></div><CalendarMapControls layers={layers} setLayers={setLayers} metric={metric} options={metricOptions} setMetric={setVisualization} heat={heat} heatEnabled={heatEnabled}/>
<CalendarViewport weeks={calendarWeeks}><div className="weekdays">{['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].map(d=><span key={d}>{d}</span>)}</div><div className={'grid '+(layers.grid?'':'no-grid-lines')} style={{gridTemplateRows:`repeat(${calendarWeeks},minmax(0,1fr))`}}>{Array.from({length:calendarWeeks*7},(_,i)=>{const d=new Date(month.getFullYear(),month.getMonth(),1-((month.getDay()+6)%7)+i),key=dateKey(d),items=dayActivities(shown,shownAssessments,key).map(item=>item.kind==='assessment'?{...item.record,id:item.key,name:`Assessment: ${protocols[item.record.protocol]}`,assessment:true}:{...item.record,id:item.key});const visibleItems=items.filter(item=>item.assessment?layers.assessments:layers.workouts);const blocks=layers.cycles?blocksOnDate(cycle? [cycle]:cycles,key):[];const dayHeat=heatForDate(key,heat);const heatValue=dayHeat.value;const heatLabel=heatEnabled?`, ${metric.label}: ${heatValue==null?'No data':(dayHeat.interpolated?'Interpolated ':'')+metricNumber(heatValue)+' '+metric.unit}`:'';return <button key={key} title={heatEnabled?heatLabel.slice(2):undefined} style={heatEnabled&&heatValue!=null?{'--day-heat':dayHeat.background}:undefined} aria-label={`${longDate(key)}, ${items.length} events${heatLabel}${blocks.length?`, training blocks: ${blocks.map(b=>b.name).join(", ")}`:""}`} aria-pressed={selected===key} onClick={()=>pickCalendarDay(key)} className={'day '+(heatEnabled&&heatValue!=null?'heat-day ':'')+(calendarTab==='cycles'&&cycleRange&&key>=cycleRange.start&&key<=cycleRange.end?'range-picked ':'')+(selected===key?'selected ':'')+(d.getMonth()!==month.getMonth()?'outside ':'')+(key===today?'today':'')}><span className="day-number">{d.getDate()}{layers.values&&heatEnabled&&heatValue!=null&&!dayHeat.interpolated&&<small className="heat-value">{metricNumber(heatValue)}</small>}</span>{layers.cycles&&<span className="day-blocks">{blocks.slice(0,2).map(b=><span key={b.id} className="day-block" style={{background:blockColor(b)}} title={`${b.name}: ${b.start} – ${b.end}`}><span>{key===b.start||d.getDay()===1||d.getDate()===1?b.name:"\u00a0"}</span></span>)}{blocks.length>2&&<span className="block-overflow">+{blocks.length-2} blocks</span>}</span>}<span className="day-activities">{visibleItems.map(s=><span key={s.id} className="day-workout" title={s.name}>{s.name}</span>)}</span></button>;})}</div></CalendarViewport></section><aside className="detail"><button type="button" className="mobile-detail-back" onClick={()=>setMobileDetail(false)}>← Back to calendar</button><div className="calendar-panel-tabs" role="tablist" aria-label="Calendar panel"><button type="button" role="tab" aria-selected={calendarTab==='day'} onClick={()=>setCalendarTab('day')}>Day details</button><button type="button" role="tab" aria-selected={calendarTab==='cycles'} onClick={()=>setCalendarTab('cycles')}>Cycle planner</button></div><div className="calendar-panel-body"><div hidden={calendarTab!=='cycles'}><button className="mobile-range-picker" type="button" onClick={()=>setMobileDetail(false)}>Choose dates on calendar</button><BlockManager cycles={cycles} onChanged={refresh} range={cycleRange} picking={!!rangeAnchor} onRangeChange={r=>{setCycleRange(r);setRangeAnchor(null);if(r){const d=new Date(r.start+'T12:00:00');setMonth(new Date(d.getFullYear(),d.getMonth(),1));}}}/></div><div hidden={calendarTab!=='day'}>{selected?<><button className="text-button back" onClick={()=>setSelected(null)}>Back to calendar</button><h2>{longDate(selected)}</h2>{heatEnabled&&<div className="selected-metric"><strong>{heatForDate(selected,heat).value!=null?(heatForDate(selected,heat).interpolated?'Interpolated: ':'')+metricNumber(heatForDate(selected,heat).value)+' '+metric.unit:'No data'}</strong><p>{metric.label}</p><small>{metric.description}</small></div>}<div className="selected-blocks">{blocksOnDate(cycle?[cycle]:cycles,selected).map(b=><div key={b.id}><span className="block-swatch" style={{background:blockColor(b)}}/><span><strong>{b.name}</strong><small>{b.start} – {b.end}</small></span></div>)}</div><p className="muted">{shown.filter(s=>s.date===selected).length} workouts · {shownAssessments.filter(a=>a.date===selected).length} assessments</p><DayActivities workouts={workouts} onWorkouts={editSessionWorkouts} sessions={sessions} assessments={assessments} date={selected} cycleId={cycleId} busy={busy} onBegin={begin} onDelete={deleteSession} onAssessment={openAssessment} onDeleteAssessment={a=>{if(window.confirm('Delete this assessment and any recorded result?'))run(async()=>{await api(`assessments/${a.id}/`,'DELETE');await refresh();});}} onReorder={items=>run(async()=>{await api('day-order/','PUT',{date:selected,items});await refresh();})} onExerciseOrder={reorderExercises} onDeleteExercise={deleteExercise}/><button className="assessment-schedule-button" disabled={busy} onClick={()=>openAssessment({date:selected,status:'planned',cycle:cycleId?Number(cycleId):null})}>Schedule assessment</button><form className="schedule" onSubmit={e=>{e.preventDefault();const f=new FormData(e.currentTarget);run(async()=>{await api('sessions/','POST',{date:selected,workout_id:Number(f.get('workout')),cycle:cycleId?Number(cycleId):null});await refresh();});}}><label>Add a workout<select name="workout" required value={scheduleWorkout} onChange={e=>setScheduleWorkout(e.target.value)}><option value="" disabled>Select a workout</option>{workouts.map(w=><option key={w.id} value={w.id}>{w.name}</option>)}</select></label><button disabled={busy||!workouts.length}>Schedule</button>{!workouts.length&&<button type="button" className="text-button" onClick={()=>nav('planner')}>New workout</button>}</form></>:<div className="empty"><p>Select a day.</p></div>}</div></div></aside></div></>}
  <div hidden={page!=='planner'}><WorkoutBuilder key={user} workouts={workouts} refresh={refresh} onSchedule={id=>{setScheduleWorkout(String(id));setSelected(today);setCalendarTab('day');nav('calendar');setMobileDetail(true);}}/></div>
  {page==='session'&&active&&<section className="session"><button className="text-button" onClick={()=>nav('calendar')}>Back to calendar</button><p className="mono">{longDate(active.date)} · {active.results.filter(r=>r.done).length} / {active.exercises.length} EXERCISES COMPLETE</p><progress max={active.exercises.length} value={active.results.filter(r=>r.done).length}/><WorkoutTimer key={active.id} user={user} session={active} disabled={busy||active.status==='completed'} onChange={timer=>setActive(a=>({...a,timer}))}/><p className="save-note">Session timer · progress saved after each exercise.</p><ExerciseFlow onDrop={id=>editSessionWorkouts(active,{operation:'drop',id})} onDelete={i=>deleteExercise(active,i)} session={active} busy={busy} onResult={updateResult} onComplete={i=>saveSession(false,active.results.map((r,j)=>i===j?{...r,done:true}:r))}/>{(active.status==='completed'||active.results.every(r=>r.done))&&<div className="panel"><h2>Session log</h2><div className="form-row">{active.timer.started_at==null&&<label>Actual minutes (if not timed)<input type="number" min="1" max="1440" disabled={active.status==='completed'} value={active.actual_minutes} onChange={e=>setActive({...active,actual_minutes:e.target.value})}/></label>}<label>Effort (1–10)<input type="number" min="1" max="10" disabled={active.status==='completed'} value={active.effort} onChange={e=>setActive({...active,effort:e.target.value})}/></label></div><label>Notes<textarea disabled={active.status==='completed'} value={active.notes} onChange={e=>setActive({...active,notes:e.target.value})}/></label>{active.status!=='completed'?<div className="actions"><button disabled={busy} onClick={()=>saveSession()}>Save</button><button className="primary" disabled={busy||!active.results.every(r=>r.done)} onClick={()=>saveSession(true)}>Finish session</button></div>:<p className="complete">Completed.</p>}<button className="text-button danger" disabled={busy} onClick={()=>deleteSession(active)}>Delete session</button></div>}{active.status!=='completed'&&!active.results.every(r=>r.done)&&<button disabled={busy} onClick={()=>saveSession()}>Save progress</button>}</section>}
  {page==='overview'&&<>{stats()}<HomeDashboard workouts={workouts} onWorkouts={editSessionWorkouts} onEditSession={editSession} onExerciseOrder={reorderExercises} onDeleteExercise={deleteExercise} sessions={shown} assessments={assessments} today={today} busy={busy} onBegin={begin} onDelete={deleteSession} onCalendar={()=>nav('calendar')}/></>}
  {assessmentDraft&&<AssessmentDialog record={assessmentDraft} cycles={cycles} cycleId={cycleId} onClose={()=>setAssessmentDraft(null)} onChanged={refresh}/>}
  </main></div>;
}
createRoot(document.getElementById('root')).render(<App/>);
