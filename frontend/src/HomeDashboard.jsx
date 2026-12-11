import {climbingLabel} from './ClimbingSession';
import {Button} from './components/ui/button';
import {Separator} from './components/ui/separator';
import {Dialog,DialogContent,DialogHeader,DialogTitle} from './components/ui/dialog';
import {DashboardGrid} from './DashboardGrid';
import {AppAlert} from './components/app-ui';
import {AppCard,AppButton,AppLabel,AppSelect,AppInput,Table,TableHeader,TableRow,TableHead,TableBody,TableCell} from './components/app-ui';
import React, { useEffect, useState } from 'react';
import { SessionInspect } from './SessionInspect';
import { defaultDashboard, dashboardRange, periodSessions, normalizeDashboard } from './dashboardData';
import { api } from './api';
import { SessionExercises } from './SessionExercises';
import { nextUnstarted, goalDays, forcePRs, upcomingWeek, weekDates } from './homeData.js';
export function HomeDashboard({
  sessions,
  assessments,
  today,
  busy,
  onBegin,
  onDelete,
  onCalendar,
  onExerciseOrder,
  onDeleteExercise,
  onEditSession,
  workouts,
  onWorkouts,
  scope
}) {
  const [settings, setSettings] = useState(defaultDashboard),
    [preferencesLoading, setPreferencesLoading] = useState(true);
  useEffect(() => {
    api('dashboard-preferences/').then(saved => {
      if (saved) setSettings(normalizeDashboard(saved));
    }).catch(e => setError(e.message)).finally(() => setPreferencesLoading(false));
  }, []);
  const range = dashboardRange(settings.widgetPeriods?.summary||settings, today);
  const historyRange=dashboardRange(settings.widgetPeriods?.history||settings,today);
  const [inspectId, setInspectId] = useState(null);
  const inspected = sessions.find(s => s.id === inspectId);
  const [selectedWeekDay,setSelectedWeekDay]=useState(null);
  const next = nextUnstarted(sessions),
    completed = sessions.filter(s => s.status === 'completed');
  const [goal, setGoal] = useState(null),
    [draft, setDraft] = useState({
      name: '',
      date: ''
    }),
    [editing, setEditing] = useState(false),
    [saving, setSaving] = useState(false),
    [error, setError] = useState(''),
    [prId, setPrId] = useState(''),
    [historyLimit, setHistoryLimit] = useState(8);
  useEffect(() => {
    api('training-goal/').then(g => {
      setGoal(g);
      if (g) setDraft(g);
    }).catch(e => setError(e.message));
  }, []);
  const upcoming = upcomingWeek(sessions,today);
  const upcomingDays=weekDates(today).map(key=>{
    const date=new Date(key+'T12:00:00Z');
    return {key,weekday:date.toLocaleDateString(undefined,{weekday:'long',timeZone:'UTC'}),label:date.toLocaleDateString(undefined,{month:'short',day:'numeric',timeZone:'UTC'}),sessions:upcoming.filter(s=>s.date===key)};
  });
  const daySessions=sessions.filter(s=>s.date===selectedWeekDay).sort((a,b)=>(a.position||0)-(b.position||0)||a.id-b.id);
  const days = goal ? goalDays(today, goal.date) : null;
  const prs = forcePRs(assessments),
    pr = prs.find(x => x.id === prId) || prs[0];
  const week = periodSessions(sessions, range),
    rpes = week.filter(s => s.effort != null);
  const history = [...periodSessions(sessions,historyRange)].sort((a, b) => b.date.localeCompare(a.date) || b.id - a.id);
  const cards = {
    next: <AppCard className="panel home-next" as="section">
 <div className="next-session-clickable" onClick={e=>{if(next&&!e.target.closest('button,a,input,select,textarea'))setInspectId(next.id);}}>
 <p className="eyebrow">Next Session</p>{next ? <><div className="home-card-line"><div><h2>{next.name}</h2><p>{next.date}{next.date < today ? ' · Overdue' : next.date === today ? ' · Today' : ''} · {next.kind==='climbing'?climbingLabel(next):`${next.minutes} min · ${next.exercises.length} exercises`}</p></div><div className="next-session-actions"><Button type="button" variant="link" size="sm" onClick={()=>setInspectId(next.id)}>View session</Button><AppButton className="primary" disabled={busy || next.kind!=='climbing'&&!next.exercises.length} onClick={() => onBegin(next)}>Begin</AppButton></div></div></> : <h2>No upcoming sessions</h2>}</div>
 <Separator className="my-4" decorative={false}/>
 <section aria-label="Week schedule"><div className="mb-3 flex flex-wrap items-center justify-between gap-2"><p className="eyebrow m-0">Week Schedule</p><span className="text-xs text-muted-foreground">{upcomingDays[0].label} – {upcomingDays[6].label}</span></div>
 <div><div className="week-snapshot-grid">
 {upcomingDays.map(day=><Button key={day.key} type="button" variant="ghost" disabled={busy} className="week-snapshot-day h-auto flex-col items-stretch justify-start whitespace-normal px-1 py-2 text-left" data-today={day.key===today} aria-label={`View ${day.weekday}, ${day.label}`} onClick={()=>{setSelectedWeekDay(day.key);}}>
  <span className="week-snapshot-weekday font-semibold">{day.weekday.slice(0,3)}</span><span className="week-snapshot-date text-xs font-normal text-muted-foreground">{Number(day.key.slice(-2))}</span>
  {day.sessions.length?day.sessions.slice(0,2).map(s=><span key={s.id} className="week-snapshot-session" title={s.name}><span className="week-snapshot-name text-xs font-medium">{s.name}</span></span>):<span className="text-xs font-normal text-muted-foreground" aria-label="No sessions">—</span>}
 {day.sessions.length>2&&<span className="text-xs text-muted-foreground">+{day.sessions.length-2}</span>}
 </Button>)}
 </div></div>
</section></AppCard>,
    progress: sessions.some(s => s.status === 'in_progress') && <AppCard className="panel" as="section"><h2>In progress</h2><div className="compact-history">{sessions.filter(s => s.status === 'in_progress').map(s => <article key={s.id}><div><strong>{s.name}</strong><small>{s.date}</small></div><AppButton disabled={busy} onClick={() => onBegin(s)}>Resume</AppButton></article>)}</div></AppCard>,
    ...Object.fromEntries(['sessions','time','rpe'].map(key=>{
      const indicatorRange=dashboardRange(settings.widgetPeriods?.[key]||settings,today);
      const records=periodSessions(sessions,indicatorRange),rated=records.filter(s=>s.effort!=null);
      const title={sessions:'Sessions completed',time:'Training time',rpe:'Average RPE'}[key];
      const value=key==='sessions'?records.length:key==='time'?records.reduce((n,s)=>n+(s.timer?.started_at!=null?(s.timer.elapsed_ms||0)/60000:(s.actual_minutes||0)),0).toFixed(0):rated.length?(rated.reduce((n,s)=>n+s.effort,0)/rated.length).toFixed(1):'—';
      return [key,<AppCard className="panel indicator-card" as="section"><h2>{title}</h2><p className="indicator-value">{value}{key==='time'&&<small> min</small>}</p><p className="text-xs text-muted-foreground">{indicatorRange.label}</p></AppCard>];
    })),
    goal: <AppCard className="panel" as="section"><div className="home-card-line"><h2>Training goal</h2>{goal && !editing && <AppButton onClick={() => setEditing(true)}>Edit</AppButton>}</div>{goal && !editing ? <><h3>{goal.name}</h3><strong className="goal-countdown">{days > 0 ? `${Math.floor(days / 7)} weeks · ${days % 7} days` : days === 0 ? 'Starts today' : 'Goal date reached'}</strong><p className="muted">{goal.date}</p></> : <form onSubmit={async e => {
        e.preventDefault();
        setSaving(true);
        setError('');
        try {
          const saved = await api('training-goal/', 'PUT', draft);
          setGoal(saved);
          setEditing(false);
        } catch (e) {
          setError(e.message);
        } finally {
          setSaving(false);
        }
      }}><AppLabel>Goal<AppInput required maxLength={120} value={draft.name} onChange={e => setDraft({
            ...draft,
            name: e.target.value
          })} /></AppLabel><AppLabel>Start date<AppInput required type="date" value={draft.date} onChange={e => setDraft({
            ...draft,
            date: e.target.value
          })} /></AppLabel><AppButton disabled={saving}>Save goal</AppButton>{goal && <AppButton type="button" onClick={() => {
          setEditing(false);
          setDraft(goal);
        }}>Cancel</AppButton>}</form>}</AppCard>,
    prs: <AppCard className="panel" as="section"><h2>Force PRs</h2><p className="muted">All-time · matching grip and edge</p>{pr ? <><AppLabel>Setup<AppSelect value={pr.id} onChange={e => setPrId(e.target.value)}>{prs.map(g => <option key={g.id} value={g.id}>{g.label}</option>)}</AppSelect></AppLabel><Table className="pr-table"><TableHeader><TableRow><TableHead>Test</TableHead><TableHead>Left</TableHead><TableHead>Right</TableHead>{Object.keys(pr.records).some(k => k.endsWith(':both')) && <TableHead>Both hands</TableHead>}</TableRow></TableHeader><TableBody>{[['peak_force', 'Peak force'], ['ten_second', '10s average']].map(([type, label]) => <TableRow key={type}><TableHead>{label}</TableHead>{['left', 'right', ...(Object.keys(pr.records).some(k => k.endsWith(':both')) ? ['both'] : [])].map(hand => {
                const r = pr.records[type + ':' + hand];
                return <TableCell key={hand}>{r ? <><strong>{r.value} {pr.unit}</strong><small>{r.date}</small></> : '—'}</TableCell>;
              })}</TableRow>)}</TableBody></Table></> : <p>No completed peak-force or 10-second-average assessments yet.</p>}</AppCard>,
    history: <AppCard className="panel" as="section"><h2>Session history</h2><p className="muted">{historyRange.label}</p>{!history.length ? <p>No completed sessions in this period.</p> : <><div className="compact-history">{history.slice(0, historyLimit).map(s => <article key={s.id}><div><strong>{s.name}</strong><small>{s.date} · {s.actual_minutes} min · RPE {s.effort ?? '—'}</small></div><AppButton type="button" className="trash-button" disabled={busy} aria-label={`Delete ${s.name} on ${s.date}`} title="Delete workout session" onClick={() => onDelete(s)}><svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true"><path d="M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7M14 10v7" /></svg></AppButton></article>)}</div>{historyLimit < history.length && <AppButton onClick={() => setHistoryLimit(n => n + 8)}>Show more</AppButton>}</>}</AppCard>
  };
  return <div className="home-dashboard dashboard-theme">{inspected && <SessionInspect session={inspected} onClose={() => setInspectId(null)} busy={busy} onReorder={onExerciseOrder} onDelete={onDeleteExercise} workouts={workouts} onWorkouts={onWorkouts} />}{error && <AppAlert>{error}</AppAlert>}{selectedWeekDay&&<Dialog open onOpenChange={open=>{if(!open)setSelectedWeekDay(null);}}><DialogContent className="sm:max-w-2xl" aria-describedby={undefined}><DialogHeader><DialogTitle>{new Date(selectedWeekDay+'T12:00:00Z').toLocaleDateString(undefined,{weekday:'long',month:'short',day:'numeric',timeZone:'UTC'})}</DialogTitle></DialogHeader>
 {daySessions.length?daySessions.map(session=><section key={session.id} className="week-day-session"><h3>{session.name}</h3><p className="text-xs text-muted-foreground">{session.status==='completed'?'Completed':session.status==='in_progress'?'In progress':'Scheduled'}</p>
 {session.status!=='completed'&&<form onSubmit={e=>{e.preventDefault();const data=new FormData(e.currentTarget);onEditSession(session,{name:data.get('name').trim(),date:data.get('date')});}}><div className="form-row"><AppLabel>Session name<AppInput name="name" required maxLength={120} disabled={busy} defaultValue={session.name}/></AppLabel><AppLabel>Date<AppInput name="date" type="date" required disabled={busy} defaultValue={session.date}/></AppLabel></div><AppButton disabled={busy}>Save session</AppButton></form>}
 <SessionExercises session={session} busy={busy} onReorder={onExerciseOrder} onDelete={onDeleteExercise} workouts={workouts} onWorkouts={onWorkouts}/>
 <AppButton className="text-button danger" disabled={busy} onClick={()=>onDelete(session)}>Delete session</AppButton>
 </section>):<p className="text-sm text-muted-foreground">No sessions scheduled.</p>}
 <Button type="button" variant="outline" onClick={()=>onCalendar(selectedWeekDay)}>Open day in calendar</Button>
 </DialogContent></Dialog>}<section className="home-session-header" aria-label="Upcoming training">{cards.next}</section><DashboardGrid settings={settings} onChange={setSettings} cards={cards} sessions={sessions} range={range} today={today} scope={scope} loading={preferencesLoading}/>{!settings.visible.length && <p className="muted">Use Add widget to build your dashboard.</p>}</div>;
}
