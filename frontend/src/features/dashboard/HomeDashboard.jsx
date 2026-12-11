import {activityTypes, activityShortLabels} from '../workouts/activityTypes.js';
import {climbingLabel} from '../sessions/ClimbingSession.jsx';
import {Button} from '../../components/ui/button.jsx';
import {Separator} from '../../components/ui/separator.jsx';
import {Dialog,DialogContent,DialogHeader,DialogTitle} from '../../components/ui/dialog.jsx';
import {DashboardGrid} from './DashboardGrid.jsx';
import {AppAlert} from '../../components/app-ui.jsx';
import {AppCard,AppButton,AppLabel,AppSelect,AppInput,Table,TableHeader,TableRow,TableHead,TableBody,TableCell} from '../../components/app-ui.jsx';
import React, { useEffect, useState } from 'react';
import { SessionInspect, SessionDetails } from '../sessions/SessionInspect.jsx';
import { defaultDashboard, dashboardRange, periodSessions, normalizeDashboard } from './dashboardData.js';
import { api } from '../../lib/api.js';
import { nextUnstarted, goalDays, forcePRs, upcomingWeek, weekDates, sessionWorkoutNames, sessionActivities } from './homeData.js';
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
    return {key,weekday:date.toLocaleDateString(undefined,{weekday:'long',timeZone:'UTC'}),label:date.toLocaleDateString(undefined,{month:'short',day:'numeric',timeZone:'UTC'}),sessions:upcoming.filter(s=>s.date===key),workoutNames:upcoming.filter(s=>s.date===key).flatMap(sessionWorkoutNames),activities:[...new Set(upcoming.filter(s=>s.date===key).flatMap(sessionActivities))]};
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
 {upcomingDays.map(day=><Button key={day.key} type="button" variant="ghost" disabled={busy} className="week-snapshot-day h-auto flex-col items-stretch justify-start gap-0.5 whitespace-normal px-1 py-2 text-left max-[700px]:min-h-24 max-[700px]:gap-px max-[700px]:px-0.5 max-[700px]:py-1" data-today={day.key===today} aria-label={`View ${day.weekday}, ${day.label}`} onClick={()=>{setSelectedWeekDay(day.key);}}>
  <span className="week-snapshot-weekday font-semibold">{day.weekday.slice(0,3)}</span><span className="week-snapshot-date text-xs font-normal text-muted-foreground">{Number(day.key.slice(-2))}</span>
  {day.workoutNames.length?day.workoutNames.slice(0,2).map((name,index)=><span key={index} className="week-snapshot-session max-[700px]:hidden" title={day.workoutNames.join(', ')}><span className="week-snapshot-name text-xs font-medium">{name}</span></span>):<span className="text-xs font-normal text-muted-foreground" aria-label="No sessions">—</span>}
 {day.workoutNames.length>2&&<span className="text-xs text-muted-foreground max-[700px]:hidden">+{day.workoutNames.length-2}</span>}
 <span className="hidden max-[700px]:flex flex-wrap justify-center gap-x-1 gap-y-0.5 border-t pt-1 text-[10px] leading-tight">
 {day.activities.map(activity=><span key={activity} title={activityTypes[activity]} aria-label={activityTypes[activity]} className="rounded bg-muted px-0.5 font-medium">{activityShortLabels[activity]}</span>)}
 {day.sessions.length>0&&!day.activities.length&&<span className="text-muted-foreground">Empty</span>}
 </span>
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
  return <div className="home-dashboard dashboard-theme">{inspected && <SessionInspect session={inspected} onEditSession={onEditSession} onDeleteSession={onDelete} onClose={() => setInspectId(null)} busy={busy} onReorder={onExerciseOrder} onDelete={onDeleteExercise} workouts={workouts} onWorkouts={onWorkouts} />}{error && <AppAlert>{error}</AppAlert>}{selectedWeekDay&&<Dialog open onOpenChange={open=>{if(!open)setSelectedWeekDay(null);}}><DialogContent className="sm:max-w-2xl" aria-describedby={undefined}><DialogHeader><DialogTitle>{new Date(selectedWeekDay+'T12:00:00Z').toLocaleDateString(undefined,{weekday:'long',month:'short',day:'numeric',timeZone:'UTC'})}</DialogTitle></DialogHeader>
 {daySessions.length?daySessions.map(session=><section key={session.id} className="week-day-session"><h3>{session.name}</h3><p className="text-xs text-muted-foreground">{session.status==='completed'?'Completed':session.status==='in_progress'?'In progress':'Scheduled'}</p>
 <SessionDetails session={session} busy={busy} onEditSession={onEditSession} onDeleteSession={onDelete} onReorder={onExerciseOrder} onDelete={onDeleteExercise} workouts={workouts} onWorkouts={onWorkouts}/>
 </section>):<p className="text-sm text-muted-foreground">No sessions scheduled.</p>}
 <Button type="button" variant="outline" onClick={()=>onCalendar(selectedWeekDay)}>Open day in calendar</Button>
 </DialogContent></Dialog>}<section className="home-session-header" aria-label="Upcoming training">{cards.next}</section><DashboardGrid settings={settings} onChange={setSettings} cards={cards} sessions={sessions} range={range} today={today} scope={scope} loading={preferencesLoading}/>{!settings.visible.length && <p className="muted">Use Add widget to build your dashboard.</p>}</div>;
}
