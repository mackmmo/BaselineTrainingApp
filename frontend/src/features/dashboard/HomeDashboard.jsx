import {ClimbingRecords} from './ClimbingRecords.jsx';
import {Tabs,TabsList,TabsTrigger,TabsContent} from '../../components/ui/tabs.jsx';
import {WeekSchedule} from './WeekSchedule.jsx';
import {formatDuration} from '../../lib/duration.js';
import {climbingLabel} from '../sessions/ClimbingSession.jsx';
import {Button} from '../../components/ui/button.jsx';
import {Separator} from '../../components/ui/separator.jsx';
import {DashboardGrid} from './DashboardGrid.jsx';
import {AppAlert} from '../../components/app-ui.jsx';
import {AppCard,AppButton,AppLabel,AppSelect,AppInput,Table,TableHeader,TableRow,TableHead,TableBody,TableCell} from '../../components/app-ui.jsx';
import React, { useEffect, useState } from 'react';
import { SessionInspect } from '../sessions/SessionInspect.jsx';
import { defaultDashboard, dashboardRange, periodSessions, normalizeDashboard } from './dashboardData.js';
import { api } from '../../lib/api.js';
import { nextSession, goalDays, forcePRs, sessionActivityTitle } from './homeData.js';
export function HomeDashboard({
  sessions,
  assessments,
  today,
  busy,
  onBegin,
  onUnplanned,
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
  const [inspection,setInspection]=useState(null);
  function setInspectId(id,workoutId=null,editing=false){
    setInspection(id==null?null:{id,workoutId,editing});
  }
  const inspected = sessions.find(s => s.id === inspection?.id);
  const next = nextSession(sessions),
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
  const days = goal ? goalDays(today, goal.date) : null;
  const prs = forcePRs(assessments),
    pr = prs.find(x => x.id === prId) || prs[0];
  const week = periodSessions(sessions, range),
    rpes = week.filter(s => s.effort != null);
  const history = [...periodSessions(sessions,historyRange)].sort((a, b) => b.date.localeCompare(a.date) || b.id - a.id);
  const cards = {
    next: <AppCard className="panel home-next" as="section">
 <div className="next-session-clickable" onClick={e=>{if(next&&!e.target.closest('button,a,input,select,textarea'))setInspectId(next.id);}}>
 <div className="flex flex-wrap items-center justify-between gap-x-2">
  <p className="eyebrow">Next Session</p>
  <Button size="sm" variant="link" className="px-0 text-xs" disabled={busy} onClick={onUnplanned}>Unplanned Climbing Session</Button>
 </div>{next ? <><div className="home-card-line"><div><h2>{sessionActivityTitle(next)}</h2><p>{next.date}{next.date < today ? ' · Overdue' : next.date === today ? ' · Today' : ''} · {next.kind==='climbing'?`${climbingLabel(next)}${next.minutes?` · ${formatDuration(next.minutes)}`:''}`:`${formatDuration(next.minutes)} · ${next.exercises.length} ${next.exercises.length===1?'exercise':'exercises'}`}</p></div><div className="next-session-actions"><Button type="button" variant="link" size="sm" onClick={()=>setInspectId(next.id)}>View session</Button><AppButton className="primary" disabled={busy || next.kind!=='climbing'&&!next.exercises.length} onClick={() => onBegin(next)}>{next.status==='in_progress'?'Resume':'Begin'}</AppButton></div></div></> : <h2>No upcoming sessions</h2>}</div>
 <Separator className="my-4" decorative={false}/>
 <WeekSchedule sessions={sessions} today={today} busy={busy} onInspect={setInspectId} onPlan={onCalendar}/></AppCard>,
    progress: sessions.some(s => s.status === 'in_progress') && <AppCard className="panel" as="section"><h2>In progress</h2><div className="compact-history">{sessions.filter(s => s.status === 'in_progress').map(s => <article key={s.id}><div><strong>{s.name}</strong><small>{s.date}</small></div><AppButton disabled={busy} onClick={() => onBegin(s)}>Resume</AppButton></article>)}</div></AppCard>,
    ...Object.fromEntries(['sessions','time','rpe'].map(key=>{
      const indicatorRange=dashboardRange(settings.widgetPeriods?.[key]||settings,today);
      const records=periodSessions(sessions,indicatorRange),rated=records.filter(s=>s.effort!=null);
      const title={sessions:'Sessions completed',time:'Training time',rpe:'Average RPE'}[key];
      const value=key==='sessions'?records.length:key==='time'?formatDuration(records.reduce((n,s)=>n+(s.timer?.started_at!=null?(s.timer.elapsed_ms||0)/60000:(s.actual_minutes||0)),0)):rated.length?(rated.reduce((n,s)=>n+s.effort,0)/rated.length).toFixed(1):'—';
      return [key,<AppCard className="panel indicator-card" as="section"><h2>{title}</h2><p className="indicator-value">{value}</p><p className="text-xs text-muted-foreground">{indicatorRange.label}</p></AppCard>];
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
    prs: <AppCard className="panel" as="section"><h2>Personal Records</h2><Tabs defaultValue="force"><TabsList className="w-full mb-2"><TabsTrigger value="force">Finger strength</TabsTrigger><TabsTrigger value="climbing">Climbing</TabsTrigger></TabsList><TabsContent value="force"><p className="muted">All-time · matching grip and edge</p>{pr ? <><AppLabel>Setup<AppSelect value={pr.id} onChange={e => setPrId(e.target.value)}>{prs.map(g => <option key={g.id} value={g.id}>{g.label}</option>)}</AppSelect></AppLabel><Table className="pr-table"><TableHeader><TableRow><TableHead>Test</TableHead><TableHead>Left</TableHead><TableHead>Right</TableHead>{Object.keys(pr.records).some(k => k.endsWith(':both')) && <TableHead>Both hands</TableHead>}</TableRow></TableHeader><TableBody>{[['peak_force', 'Peak force'], ['ten_second', '10s average']].map(([type, label]) => <TableRow key={type}><TableHead>{label}</TableHead>{['left', 'right', ...(Object.keys(pr.records).some(k => k.endsWith(':both')) ? ['both'] : [])].map(hand => {
                const r = pr.records[type + ':' + hand];
                return <TableCell key={hand}>{r ? <><strong>{r.value} {pr.unit}</strong><small>{r.date}</small></> : '—'}</TableCell>;
              })}</TableRow>)}</TableBody></Table></> : <p>No completed peak-force or 10-second-average assessments yet.</p>}</TabsContent><TabsContent value="climbing"><ClimbingRecords sessions={sessions} onInspect={setInspectId}/></TabsContent></Tabs></AppCard>,
    history: <AppCard className="panel" as="section"><h2>Session history</h2><p className="muted">{historyRange.label}</p>{!history.length ? <p>No completed sessions in this period.</p> : <><div className="compact-history">{history.slice(0, historyLimit).map(s => <article key={s.id}><div>{s.kind==='climbing'?<Button className="h-auto p-0 whitespace-normal text-left" variant="link" onClick={()=>onBegin(s)} disabled={busy}>{s.name} · Log climbs</Button>:<strong>{s.name}</strong>}<small>{s.date} · {formatDuration(s.actual_minutes)} · RPE {s.effort ?? '—'}</small></div><AppButton type="button" className="trash-button" disabled={busy} aria-label={`Delete ${s.name} on ${s.date}`} title="Delete workout session" onClick={() => onDelete(s)}><svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true"><path d="M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7M14 10v7" /></svg></AppButton></article>)}</div>{historyLimit < history.length && <AppButton onClick={() => setHistoryLimit(n => n + 8)}>Show more</AppButton>}</>}</AppCard>
  };
  return <div className="home-dashboard dashboard-theme">{inspected && <SessionInspect initialWorkoutId={inspection.workoutId} initialEditing={inspection.editing} onBegin={onBegin} session={inspected} onEditSession={onEditSession} onDeleteSession={onDelete} onClose={() => setInspectId(null)} busy={busy} onReorder={onExerciseOrder} onDelete={onDeleteExercise} workouts={workouts} onWorkouts={onWorkouts} />}{error && <AppAlert>{error}</AppAlert>}<section className="home-session-header" aria-label="Upcoming training">{cards.next}</section><DashboardGrid assessments={assessments} settings={settings} onChange={setSettings} cards={cards} sessions={sessions} range={range} today={today} scope={scope} loading={preferencesLoading}/>{!settings.visible.length && <p className="muted">Use Add widget to build your dashboard.</p>}</div>;
}
