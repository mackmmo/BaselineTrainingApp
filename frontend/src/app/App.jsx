import {SchedulerActions} from '../features/calendar/SchedulerActions.jsx';
import {sessionActivityTitle} from '../features/dashboard/homeData.js';
import {Profile} from '../features/profile/Profile.jsx';
import {HomeCheckIn} from '../features/health/HomeCheckIn.jsx';
import {DayPlanner} from '../features/calendar/DayPlanner.jsx';
import {HealthCheck,HealthCheckPrompt} from '../features/health/HealthCheck.jsx';
import {UnplannedClimb,ClimbingCompletion,ClimbingDetails,climbingLabel} from '../features/sessions/ClimbingSession.jsx';
import {AppNavigation} from './AppNavigation.jsx';
import {inCycle} from '../features/dashboard/dashboardData.js';
import {allocateTime,currentExerciseId} from '../features/sessions/exerciseTiming.js';
import {AppAlert} from '../components/app-ui.jsx';
import {confirmAction} from '../components/ConfirmHost.jsx';
import {AppLabel,AppInput,AppButton,AppSelect,AppProgress,AppCard,AppTextarea} from '../components/app-ui.jsx';
import React, { useState, useEffect } from 'react';
import { api } from '../lib/api.js';
import { HomeDashboard } from '../features/dashboard/HomeDashboard.jsx';
import { AssessmentDialog } from '../features/assessments/AssessmentDialog.jsx';
import { WorkoutTimer } from '../features/sessions/WorkoutTimer.jsx';
import { DayActivities } from '../features/calendar/DayActivities.jsx';
import { dayActivities } from '../features/calendar/dayOrder.js';
import { ExerciseFlow } from '../features/sessions/ExerciseFlow.jsx';
import { emptyTimer, readTimer, cacheTimer, startTimer, stopTimer, timerMinutes, timerKey } from '../features/sessions/workoutTimer.js';
import { ExerciseInfo } from '../features/workouts/ExerciseInfo.jsx';
import { WorkoutBuilder } from '../features/workouts/WorkoutBuilder.jsx';
import { Assessments, protocols, hands, assessmentResult, measurements } from '../features/assessments/Assessments.jsx';
import { TrainingCalendar } from '../features/calendar/TrainingCalendar.jsx';
import { Tabs, TabsList, TabsTrigger } from '../components/ui/tabs.jsx';
import { BlockManager } from '../features/calendar/BlockManager.jsx';
import { blocksOnDate, blockColor } from '../features/calendar/calendarBlocks.js';
const dateKey = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const today = dateKey(new Date());
const longDate = k => new Date(k + 'T12:00:00').toLocaleDateString(undefined, {
  weekday: 'long',
  month: 'long',
  day: 'numeric'
});
export default function App() {
  const [pendingCheckIn,setPendingCheckIn]=useState(null);
  const [climbingComplete,setClimbingComplete]=useState(false);
  const [unplanned,setUnplanned]=useState(false);
  const [origin,setOrigin]=useState('overview');
  function backToOrigin(){
    setPage(origin);setError('');setClimbingComplete(false);
  }
  function openUnplanned(saved){
    setOrigin('overview');
    setUnplanned(false);
    setSessions(items=>[...items,saved]);
    cacheTimer(user,saved.id,saved.timer);
    setActive({...saved,effort:5,actual_minutes:''});
    setPage('session');
  }
  function saveClimbs(climbs,info){
    return run(async()=>{
      const saved=await api(`sessions/${active.id}/`,'PATCH',{climbs,...info,...(active.status==='in_progress'?{timer:active.timer}:{})});
      setActive(current=>info?saved:{...current,climbs:saved.climbs});
      setSessions(items=>items.map(item=>item.id===saved.id?saved:item));
      setClimbingComplete(false);
    });
  }
  const [user, setUser] = useState(undefined),
    [page, setPage] = useState('overview'),
    [error, setError] = useState(''),
    [busy, setBusy] = useState(false);
  const [workouts, setWorkouts] = useState([]),
    [sessions, setSessions] = useState([]),
    [cycles, setCycles] = useState([]),
    [cycleId, setCycleId] = useState('');
  const [month, setMonth] = useState(new Date(new Date().getFullYear(), new Date().getMonth(), 1)),
    [selected, setSelected] = useState(null),
    [active, setActive] = useState(null);
  const [register, setRegister] = useState(false),
    [signupCodeRequired, setSignupCodeRequired] = useState(false);
  const [assessments, setAssessments] = useState([]),
    [assessmentDraft, setAssessmentDraft] = useState(null);
  const [mobileDetail, setMobileDetail] = useState(false);
  const [planType,setPlanType]=useState('workout');
  const [calendarTab, setCalendarTab] = useState('day'),
    [cycleRange, setCycleRange] = useState(null),
    [rangeAnchor, setRangeAnchor] = useState(null);
  function pickCalendarDay(key) {
    setSelected(key);
    if (window.matchMedia('(max-width:700px)').matches && (calendarTab === 'day' || rangeAnchor)) setMobileDetail(true);
    if (calendarTab === 'cycles') {
      if (!rangeAnchor) {
        setRangeAnchor(key);
        setCycleRange({
          start: key,
          end: key
        });
      } else {
        setCycleRange({
          start: key < rangeAnchor ? key : rangeAnchor,
          end: key > rangeAnchor ? key : rangeAnchor
        });
        setRangeAnchor(null);
      }
    }
  }
  async function refresh() {
    const [w, s, c, a] = await Promise.all([api('workouts/'), api('sessions/'), api('cycles/'), api('assessments/')]);
    setWorkouts(w);
    setSessions(s);
    setCycles(c);
    setAssessments(a);
  }
  async function run(fn) {
    setBusy(true);
    setError('');
    try {
      await fn();
      return true;
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }
  useEffect(() => {
    run(async () => {
      const a = await api('auth/');
      setUser(a.user);
      setSignupCodeRequired(a.signup_code_required);
      if (a.user) await refresh();
    });
  }, []);
  const cycle = cycles.find(c => c.id === Number(cycleId));
  const shown = sessions.filter(s=>inCycle(s,cycle));
  const shownAssessments = assessments.filter(a=>inCycle(a,cycle));
  function openAssessment(record) {
    setAssessmentDraft(record);
    setError('');
  }
  const completed = shown.filter(s => s.status === 'completed');
  const minutes = completed.reduce((n, s) => n + (s.actual_minutes || 0), 0);

  async function begin(s,checkInDone=false) {
    await run(async () => {
      if(!checkInDone&&s.status==='planned'&&s.kind!=='climbing'){
        const now=new Date(),date=`${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,'0')}-${String(now.getDate()).padStart(2,'0')}`;
        const check=await api(`sessions/${s.id}/check-in/?date=${date}`);
        if(check.due){setPendingCheckIn({session:s,...check});return;}
      }
      let timer = s.status === 'completed' ? {
        ...emptyTimer(),
        ...s.timer
      } : readTimer(user, s.id, s.timer);
      if (s.status === 'planned') timer = startTimer(emptyTimer());
      if(s.status !== 'completed') timer=allocateTime(timer,currentExerciseId(s));
      const next = s.status !== 'completed' ? await api(`sessions/${s.id}/`, 'PATCH', {
        status: 'in_progress',
        timer
      }) : s;
      if (s.status !== 'completed') cacheTimer(user, s.id, timer);
      setSessions(items=>items.map(item=>item.id===next.id?next:item));
      setActive({
        ...next,
        timer,
        results: next.exercises.map((_, i) => ({
          done: false,
          actual: '',
          ...next.results[i]
        })),
        actual_minutes: next.actual_minutes ?? '',
        effort: next.effort || 5
      });
      setOrigin(page);
      setPage('session');
    });
  }
  async function abortSession(session) {
    if(busy||!(await confirmAction(session.unplanned?'Cancel this unplanned climb? Its time and logged climbs will be removed.':'Abort this session? It will return to planned on the same day. Its recorded time and exercise results will be cleared.')))return;
    await run(async()=>{
      const saved=await api(`sessions/${session.id}/abort/`,'POST',{});
      if(saved){
        cacheTimer(user,session.id,{...emptyTimer(),...saved.timer});
        setSessions(items=>items.map(item=>item.id===saved.id?saved:item));
      }else{
        try{localStorage.removeItem(timerKey(user,session.id));}catch{}
        setSessions(items=>items.filter(item=>item.id!==session.id));
      }
      setActive(null);backToOrigin();
      await refresh();
    });
  }
  async function deleteSession(session) {
    const message = `Delete "${session.name}" on ${session.date}?${session.status !== 'planned' ? ' Its logged results will also be deleted.' : ''} This cannot be undone.`;
    if (busy || !(await confirmAction(message))) return;
    await run(async () => {
      await api(`sessions/${session.id}/`, 'DELETE');
      setSessions(items => items.filter(x => x.id !== session.id));
      try {
        localStorage.removeItem(timerKey(user, session.id));
      } catch {}
      if (active?.id === session.id) {
        setActive(null);
        if (page === 'session') {
          setSelected(session.date);
          backToOrigin();
        }
      }
      await refresh();
    });
  }
  function nav(p) {
    setPage(p);
    setError('');
    if (p === 'calendar') {setMobileDetail(false);setCalendarTab('day');if(!selected)setSelected(dateKey(new Date()));}
  }
  function updateResult(i, field, value) {
    setActive(a => ({
      ...a,
      results: a.results.map((r, j) => i === j ? {
        ...r,
        [field]: value
      } : r)
    }));
  }
  async function saveSession(finish = false, results = active.results, climbs) {
    await run(async () => {
      const timer = allocateTime(finish ? stopTimer(active.timer) : active.timer,finish ? null : currentExerciseId(active,results));
      const minutes = timer.started_at == null ? active.actual_minutes === '' ? null : Number(active.actual_minutes) : timerMinutes(timer);
      if (minutes > 1440) throw new Error('Workout timer exceeds 24 hours. Pause the timer and use Adjust time to correct the duration.');
      const saved = await api(`sessions/${active.id}/`, 'PATCH', {
        results,
        actual_minutes: minutes,
        timer,
        effort: Number(active.effort),
        notes: active.notes,
        ...(climbs!==undefined?{climbs}:{}),
        status: finish ? 'completed' : 'in_progress'
      });
      cacheTimer(user, active.id, timer);
      setActive({
        ...saved,
        timer
      });
      await refresh();
      if (finish) {
        setClimbingComplete(false);
        setSelected(saved.date);
        backToOrigin();
      }
    });
  }
  async function deleteExercise(session, index) {
    if (busy || !(await confirmAction(`Drop "${session.exercises[index].name}" from this session? Any result for this exercise will be removed.`))) return;
    await run(async () => {
      const isActive = page === 'session' && active?.id === session.id;
      const saved = await api(`sessions/${session.id}/`, 'PATCH', {
        delete_exercise: index,
        ...(isActive ? {
          results: active.results,
          timer: allocateTime(active.timer,null)
        } : {})
      });
      if (isActive) {
        const timer=allocateTime(saved.timer,currentExerciseId(saved));
        await api(`sessions/${saved.id}/`,'PATCH',{timer});
        cacheTimer(user,saved.id,timer);
        setActive(a=>({...a,...saved,timer}));
      }
      await refresh();
    });
  }
  async function editSessionWorkouts(session, change) {
    if (busy) return;
    if (change.operation === 'drop') {
      const name=session.workouts.find(workout=>workout.id===change.id)?.name||'workout';
      if(!(await confirmAction(`Drop “${name}” from ${session.date}? Recorded results will be kept.`)))return;
    }
    return run(async () => {
      const isActive = page === 'session' && active?.id === session.id;
      if (isActive) await api(`sessions/${session.id}/`, 'PATCH', {
        results: active.results,
        timer: allocateTime(active.timer,null),
        notes: active.notes,
        effort: Number(active.effort)
      });
      const saved = await api(`sessions/${session.id}/workouts/`, 'POST', change);
      if (isActive) {
        const timer=allocateTime(saved.timer,currentExerciseId(saved));
        await api(`sessions/${saved.id}/`,'PATCH',{timer});
        cacheTimer(user,saved.id,timer);
        setActive(a=>({...saved,timer,actual_minutes:a.actual_minutes,effort:a.effort}));
      }
      await refresh();
    });
  }
  async function editSession(session, changes) {
    return run(async () => {
      await api(`sessions/${session.id}/`, 'PATCH', changes);
      await refresh();
    });
  }
  const reorderExercises = (session, order) => run(async () => {
    await api(`sessions/${session.id}/`, 'PATCH', {
      exercise_order: order
    });
    await refresh();
  });
  const notice = error && <AppAlert>{error}</AppAlert>;
  if (user === undefined) return <main className="loading">{notice || 'Loading…'}</main>;
  if (!user) return <main className="login"><section className="signin"><div className="brand"><img src="/baseline-logo.png" alt="Baseline" /><span>TRAINING</span></div><h1>{register ? 'Create account' : 'Sign in'}</h1>{notice}<form onSubmit={e => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        run(async () => {
          const a = await api('auth/', 'POST', {
            username: f.get('username'),
            password: f.get('password'),
            register,
            signup_code: f.get('signup_code')
          });
          setUser(a.user);
          await refresh();
        });
      }}><AppLabel>Username<AppInput name="username" autoComplete="username" required maxLength={150} /></AppLabel><AppLabel>Password<AppInput name="password" type="password" autoComplete={register ? 'new-password' : 'current-password'} required minLength={register ? 8 : 1} /></AppLabel><>{register && signupCodeRequired && <AppLabel>Signup code<AppInput name="signup_code" type="password" autoComplete="off" required /></AppLabel>}</><AppButton className="primary" disabled={busy}>{busy ? 'Please wait…' : register ? 'Create account' : 'Sign in'}</AppButton></form><AppButton className="text-button" onClick={() => {
        setRegister(!register);
        setError('');
      }}>{register ? 'Sign in' : 'Create account'}</AppButton></section></main>;
  return <div className={'app ' + (page === 'calendar' ? 'calendar-app ' + (mobileDetail ? 'mobile-detail-open' : '') : '')}><AppNavigation page={page} onNavigate={nav} busy={busy} onSignOut={() => run(async () => {
        await api('auth/', 'DELETE');
        setUser(null);
        setActive(null);
        setCycleId('');
        setPage('overview');
      })}/><main className={page === 'planner' ? 'planner-page' : ''}>{notice}<div className={page === 'overview' ? 'page-heading home-landing-header' : 'page-heading'} hidden={page === 'planner'}><div><h1 className={page==='session'?'session-main-title':undefined}>{page === 'calendar' ? 'Scheduler' : page === 'planner' ? 'Workouts' : page==='profile'?'Profile':page==='health'?'Health check':page === 'overview' ? `Welcome back, ${user}` : active ? sessionActivityTitle(active) : 'Session'}</h1>{page==='overview'&&<><p className="home-date">{longDate(today)}</p></>}</div>{page === 'calendar' && (cycles.length ? <AppLabel className="cycle-picker">Training cycle<AppSelect value={cycleId} onChange={e => setCycleId(e.target.value)}><option value="">All training</option>{cycles.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</AppSelect></AppLabel> : null)}</div>
  {page === 'calendar' && <><SchedulerActions onSession={type=>{const date=selected||dateKey(new Date());setSelected(date);setMonth(new Date(date+'T12:00:00'));setPlanType(type);setCalendarTab('day');setRangeAnchor(null);setMobileDetail(true);}} onCycle={()=>{setCalendarTab('cycles');setCycleRange(null);setRangeAnchor(null);setMobileDetail(false);}} onManageCycles={()=>{setCalendarTab('cycles');setMobileDetail(true);}} cycleMode={calendarTab==='cycles'&&!mobileDetail} picking={!!rangeAnchor}/><div className={'calendar-layout ' + (selected ? 'has-selection' : '')}><TrainingCalendar month={month} setMonth={setMonth} selected={selected} onPick={pickCalendarDay} sessions={shown} assessments={shownAssessments} cycles={cycle ? [cycle] : cycles} calendarTab={calendarTab} setCalendarTab={setCalendarTab} setMobileDetail={setMobileDetail} cycleRange={cycleRange} rangeAnchor={rangeAnchor} /><aside className="detail"><AppButton type="button" className="mobile-detail-back min-[701px]:hidden" onClick={() => setMobileDetail(false)}>← Back to scheduler</AppButton><Tabs value={calendarTab} onValueChange={setCalendarTab} className="calendar-panel-tabs"><TabsList className="w-full"><TabsTrigger value="day">Sessions</TabsTrigger><TabsTrigger value="cycles">Cycle planner</TabsTrigger></TabsList></Tabs><div className="calendar-panel-body"><div hidden={calendarTab !== 'cycles'}><AppButton className="mobile-range-picker" type="button" onClick={() => setMobileDetail(false)}>Choose dates on calendar</AppButton><BlockManager cycles={cycles} onChanged={refresh} range={cycleRange} picking={!!rangeAnchor} onRangeChange={r => {
                  setCycleRange(r);
                  setRangeAnchor(null);
                  if (r) {
                    const d = new Date(r.start + 'T12:00:00');
                    setMonth(new Date(d.getFullYear(), d.getMonth(), 1));
                  }
                }} /></div><div hidden={calendarTab !== 'day'}>{selected ? <><h2>{longDate(selected)}</h2><div className="selected-blocks">{blocksOnDate(cycle ? [cycle] : cycles, selected).map(b => <div key={b.id}><span className="block-swatch" style={{
                        background: blockColor(b)
                      }} /><span><strong>{b.name}</strong><small>{b.start} – {b.end}</small></span></div>)}</div><p className="muted">{shown.filter(s => s.date === selected).length} sessions · {shownAssessments.filter(a => a.date === selected).length} assessments</p><DayPlanner initialType={planType} key={`${selected}:${cycleId}:${planType}`} date={selected} cycleId={cycleId} workouts={workouts} onSaved={refresh} onAssessment={openAssessment} onNewWorkout={()=>nav('planner')} /><DayActivities onEditSession={editSession} workouts={workouts} onWorkouts={editSessionWorkouts} sessions={sessions} assessments={assessments} date={selected} cycleId={cycleId} busy={busy} onBegin={begin} onDelete={deleteSession} onAssessment={openAssessment} onDeleteAssessment={async a => {
                    if (await confirmAction('Delete this assessment and any recorded result?')) run(async () => {
                      await api(`assessments/${a.id}/`, 'DELETE');
                      await refresh();
                    });
                  }} onReorder={items => run(async () => {
                    await api('day-order/', 'PUT', {
                      date: selected,
                      items
                    });
                    await refresh();
                  })} onExerciseOrder={reorderExercises} onDeleteExercise={deleteExercise} /></> : <div className="empty"><p>Select a day to plan a workout, climbing session, or assessment.</p></div>}</div></div></aside></div></>}
  <div hidden={page !== 'planner'}><WorkoutBuilder key={user} workouts={workouts} refresh={refresh} /></div>
  {page==='session'&&active?.status==='in_progress'&&<div className="flex justify-end mb-2"><AppButton variant="ghost" size="sm" disabled={busy} onClick={()=>abortSession(active)}>Abort session</AppButton></div>}
  {page === 'session' && active && active.kind!=='climbing' && <section className="session"><AppButton className="text-button" onClick={backToOrigin}>Back to {origin==='calendar'?'Scheduler':'Home'}</AppButton><p className="mono">{longDate(active.date)} · {active.results.filter(r => r.done).length}/{active.exercises.length} complete</p><AppProgress max={active.exercises.length} value={active.results.filter(r => r.done).length} /><WorkoutTimer key={active.id} user={user} session={active} disabled={busy || active.status === 'completed'} onChange={timer => setActive(a => ({
          ...a,
          timer
        }))} /><ExerciseFlow onDrop={id => editSessionWorkouts(active, {
          operation: 'drop',
          id
        })} onDelete={i => deleteExercise(active, i)} session={active} busy={busy} onResult={updateResult} onComplete={i => saveSession(false, active.results.map((r, j) => i === j ? {
          ...r,
          done: true
        } : r))} />{(active.status === 'completed' || active.results.every(r => r.done)) && <AppCard className="panel" as="div"><h2>Session log</h2><div className="form-row">{active.timer.started_at == null && <AppLabel>Actual minutes (if not timed)<AppInput type="number" min="1" max="1440" disabled={active.status === 'completed'} value={active.actual_minutes} onChange={e => setActive({
                ...active,
                actual_minutes: e.target.value
              })} /></AppLabel>}<AppLabel>Effort (1–10)<AppInput type="number" min="1" max="10" disabled={active.status === 'completed'} value={active.effort} onChange={e => setActive({
                ...active,
                effort: e.target.value
              })} /></AppLabel></div><AppLabel>Notes<AppTextarea disabled={active.status === 'completed'} value={active.notes} onChange={e => setActive({
              ...active,
              notes: e.target.value
            })} /></AppLabel>{active.status !== 'completed' ? <div className="actions"><AppButton disabled={busy} onClick={() => saveSession()}>Save</AppButton><AppButton className="primary" disabled={busy || !active.results.every(r => r.done)} onClick={() => saveSession(true)}>Finish session</AppButton></div> : <p className="complete">Completed.</p>}<AppButton className="text-button danger" disabled={busy} onClick={() => deleteSession(active)}>Delete session</AppButton></AppCard>}{active.status !== 'completed' && !active.results.every(r => r.done) && <AppButton disabled={busy} onClick={() => saveSession()}>Save progress</AppButton>}</section>}
  {page==='session'&&active?.kind==='climbing'&&<section className="session"><AppButton variant="link" onClick={backToOrigin}>Back to {origin==='calendar'?'Scheduler':'Home'}</AppButton><p className="text-sm">{longDate(active.date)} · {climbingLabel(active)}</p><WorkoutTimer key={active.id} user={user} session={active} disabled={busy||active.status==='completed'} onChange={timer=>setActive(a=>({...a,timer}))}/><AppCard className="panel"><div className="flex gap-2 mb-2">
      {active.climbs.length<200&&<AppButton className="primary" disabled={busy} onClick={()=>{setError('');setClimbingComplete('add');}}>Log climb</AppButton>}
      {active.status==='completed'&&<AppButton disabled={busy} onClick={()=>{setError('');setClimbingComplete('session');}}>Edit session</AppButton>}
      {active.status!=='completed'&&!!active.climbs.length&&<AppButton disabled={busy} onClick={()=>{setError('');setClimbingComplete('edit');}}>Edit log ({active.climbs.length})</AppButton>}
    </div><ClimbingDetails session={active} showType={false}/><AppLabel>Effort (1–10)<AppInput type="number" min="1" max="10" value={active.effort} disabled={busy||active.status==='completed'} onChange={e=>setActive(a=>({...a,effort:e.target.value}))}/></AppLabel><AppLabel>Notes<AppTextarea value={active.notes} disabled={busy||active.status==='completed'} onChange={e=>setActive(a=>({...a,notes:e.target.value}))}/></AppLabel>{active.status!=='completed'&&<div className="flex flex-wrap gap-2"><AppButton disabled={busy} onClick={()=>saveSession()}>Save progress</AppButton><AppButton disabled={busy||Number(active.effort)<1||Number(active.effort)>10} onClick={()=>{const timer=stopTimer(active.timer);cacheTimer(user,active.id,timer);setActive(a=>({...a,timer}));setError('');setClimbingComplete('finish');}}>Complete session</AppButton></div>}</AppCard></section>}
  {page==='session'&&climbingComplete&&active?.kind==='climbing'&&<ClimbingCompletion mode={climbingComplete} session={active} busy={busy} error={error} onClose={()=>setClimbingComplete(false)} onComplete={climbingComplete==='finish'?rows=>saveSession(true,[],rows):saveClimbs}/>}

  {page==='health'&&<HealthCheck/>}
  {page==='profile'&&<Profile/>}
  {pendingCheckIn&&<HealthCheckPrompt session={pendingCheckIn.session} cycleName={pendingCheckIn.cycle_name} onClose={()=>setPendingCheckIn(null)} onContinue={async()=>{const session=pendingCheckIn.session;setPendingCheckIn(null);await begin(session,true);}}/>}
  {page === 'overview' && <><HomeCheckIn user={user} blocked={busy||unplanned||!!pendingCheckIn}/>{unplanned&&<UnplannedClimb date={dateKey(new Date())} onSaved={openUnplanned} onClose={()=>setUnplanned(false)}/>}<HomeDashboard onUnplanned={()=>setUnplanned(true)} scope="All training" workouts={workouts} onWorkouts={editSessionWorkouts} onEditSession={editSession} onExerciseOrder={reorderExercises} onDeleteExercise={deleteExercise} sessions={sessions} assessments={assessments} today={today} busy={busy} onBegin={begin} onDelete={deleteSession} onCalendar={date=>{nav('calendar');if(typeof date==='string'){setSelected(date);setMonth(new Date(date+'T12:00:00'));setMobileDetail(true);setCalendarTab('day');}}} /></>}
  {assessmentDraft && <AssessmentDialog record={assessmentDraft} cycles={cycles} cycleId={cycleId} onClose={() => setAssessmentDraft(null)} onChanged={refresh} />}
  </main></div>;
}
