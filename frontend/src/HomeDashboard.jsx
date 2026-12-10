import {Button} from './components/ui/button';
import {Popover,PopoverTrigger,PopoverContent} from './components/ui/popover';
import {ScrollArea} from './components/ui/scroll-area';
import {Dialog,DialogContent,DialogHeader,DialogTitle} from './components/ui/dialog';
import {ChevronDown} from 'lucide-react';
import {DashboardGrid} from './DashboardGrid';
import {AppAlert} from './components/app-ui';
import {AppCard,AppButton,AppLabel,AppSelect,AppInput,Table,TableHeader,TableRow,TableHead,TableBody,TableCell} from './components/app-ui';
import React, { useEffect, useState } from 'react';
import { SessionInspect } from './SessionInspect';
import { defaultDashboard, dashboardRange, periodSessions } from './dashboardData';
import { api } from './api';
import { SessionExercises } from './SessionExercises';
import { nextUnstarted, goalDays, forcePRs, upcomingWeek } from './homeData.js';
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
      if (saved) setSettings(saved);
    }).catch(e => setError(e.message)).finally(() => setPreferencesLoading(false));
  }, []);
  const range = dashboardRange(settings, today);
  const [inspectId, setInspectId] = useState(null);
  const inspected = sessions.find(s => s.id === inspectId);
  const [upcomingId, setUpcomingId] = useState('');
  const [upcomingOpen,setUpcomingOpen]=useState(false);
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
  const upcomingDays=Array.from({length:7},(_,offset)=>{
    const date=new Date(today+'T12:00:00Z');date.setUTCDate(date.getUTCDate()+offset);
    const key=date.toISOString().slice(0,10);
    return {key,weekday:date.toLocaleDateString(undefined,{weekday:'long',timeZone:'UTC'}),label:date.toLocaleDateString(undefined,{month:'short',day:'numeric',timeZone:'UTC'}),sessions:upcoming.filter(s=>s.date===key)};
  });
  const editingSession = sessions.find(s => s.status==='planned'&&s.id === Number(upcomingId));
  const days = goal ? goalDays(today, goal.date) : null;
  const prs = forcePRs(assessments),
    pr = prs.find(x => x.id === prId) || prs[0];
  const week = periodSessions(sessions, range),
    rpes = week.filter(s => s.effort != null);
  const history = [...week].sort((a, b) => b.date.localeCompare(a.date) || b.id - a.id);
  const cards = {
    next: <AppCard className="panel home-next" as="section"><div className="flex items-center justify-between gap-3"><p className="eyebrow">Next Session</p><Popover open={upcomingOpen} onOpenChange={setUpcomingOpen}><PopoverTrigger asChild><Button type="button" variant="link" size="sm" className="h-auto px-0 text-xs" disabled={busy}>Upcoming sessions<ChevronDown className="size-3"/></Button></PopoverTrigger><PopoverContent align="end" className="w-96 max-w-[calc(100vw-2rem)] p-0" aria-label="Upcoming sessions">
 <div className="border-b px-3 py-2 text-sm font-semibold">Upcoming sessions <span className="ml-1 text-xs font-normal text-muted-foreground">Next 7 days</span></div>
 <ScrollArea className="h-80 max-h-[65dvh] [&_[data-slot=scroll-area-viewport]>div]:!block">
  {upcomingDays.map(day=><section key={day.key} aria-labelledby={`upcoming-${day.key}`} className="border-b last:border-b-0">
   <div className="flex items-baseline justify-between gap-3 bg-muted/50 px-3 py-2"><h3 id={`upcoming-${day.key}`} className="text-sm font-semibold">{day.weekday}{day.key===today?' · Today':''}</h3><span className="text-xs text-muted-foreground">{day.label}</span></div>
   {day.sessions.length?<ul className="m-0 list-none p-1">{day.sessions.map(s=><li key={s.id}><Button type="button" variant="ghost" disabled={busy} className="h-auto w-full justify-between gap-3 whitespace-normal px-2 py-2 text-left" onClick={()=>{setUpcomingOpen(false);setUpcomingId(String(s.id));}} aria-label={`Edit ${s.name} on ${day.weekday}, ${day.label}`}><span className="min-w-0 break-words text-sm">{s.name}</span><span className="shrink-0 text-xs text-muted-foreground">{s.minutes} min</span></Button></li>)}</ul>:<p className="m-0 px-3 py-2 text-xs text-muted-foreground">No sessions</p>}
  </section>)}
 </ScrollArea>
</PopoverContent></Popover></div>{next ? <><div className="home-card-line"><div><h2>{next.name}</h2><p>{next.date}{next.date < today ? ' · Overdue' : next.date === today ? ' · Today' : ''} · {next.minutes} min · {next.exercises.length} exercises</p></div><div className="next-session-actions"><AppButton type="button" className="inspect-session-button" aria-label="Inspect next session" title="Session details" onClick={() => setInspectId(next.id)}><svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5" /><path d="m16 16 5 5" /></svg></AppButton><AppButton className="primary" disabled={busy || !next.exercises.length} onClick={() => onBegin(next)}>Begin</AppButton></div></div></> : <><h2>No upcoming sessions</h2><AppButton onClick={onCalendar}>Open calendar</AppButton></>}</AppCard>,
    progress: sessions.some(s => s.status === 'in_progress') && <AppCard className="panel" as="section"><h2>In progress</h2><div className="compact-history">{sessions.filter(s => s.status === 'in_progress').map(s => <article key={s.id}><div><strong>{s.name}</strong><small>{s.date}</small></div><AppButton disabled={busy} onClick={() => onBegin(s)}>Resume</AppButton></article>)}</div></AppCard>,
    summary: <AppCard className="panel" as="section"><h2>Period summary</h2><p className="muted">{range.label} · {scope}</p><dl className="home-week"><div><dt>Sessions completed</dt><dd>{week.length}</dd></div><div><dt>Logged minutes</dt><dd>{week.reduce((sum, s) => sum + (s.actual_minutes || 0), 0)}</dd></div><div><dt>Avg RPE</dt><dd>{rpes.length ? (rpes.reduce((sum, s) => sum + s.effort, 0) / rpes.length).toFixed(1) : '—'}</dd></div></dl></AppCard>,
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
    history: <AppCard className="panel" as="section"><h2>Session history</h2><p className="muted">{range.label}</p>{!history.length ? <p>No completed sessions in this period.</p> : <><div className="compact-history">{history.slice(0, historyLimit).map(s => <article key={s.id}><div><strong>{s.name}</strong><small>{s.date} · {s.actual_minutes} min · RPE {s.effort ?? '—'}</small></div><AppButton type="button" className="trash-button" disabled={busy} aria-label={`Delete ${s.name} on ${s.date}`} title="Delete workout session" onClick={() => onDelete(s)}><svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true"><path d="M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7M14 10v7" /></svg></AppButton></article>)}</div>{historyLimit < history.length && <AppButton onClick={() => setHistoryLimit(n => n + 8)}>Show more</AppButton>}</>}</AppCard>
  };
  return <div className="home-dashboard">{inspected && <SessionInspect session={inspected} onClose={() => setInspectId(null)} busy={busy} onReorder={onExerciseOrder} onDelete={onDeleteExercise} workouts={workouts} onWorkouts={onWorkouts} />}{error && <AppAlert>{error}</AppAlert>}{editingSession&&<Dialog open onOpenChange={open=>{if(!open)setUpcomingId('');}}><DialogContent className="sm:max-w-2xl" aria-describedby={undefined}><DialogHeader><DialogTitle>{editingSession.name}</DialogTitle></DialogHeader><div key={editingSession.id}><form onSubmit={e => {
          e.preventDefault();
          const data = new FormData(e.currentTarget);
          onEditSession(editingSession, {
            name: data.get('name').trim(),
            date: data.get('date')
          });
        }}><div className="form-row"><AppLabel>Session name<AppInput name="name" required maxLength={120} disabled={busy} defaultValue={editingSession.name} /></AppLabel><AppLabel>Date<AppInput name="date" type="date" required disabled={busy} defaultValue={editingSession.date} /></AppLabel></div><AppButton disabled={busy}>Save session</AppButton></form><SessionExercises session={editingSession} busy={busy} onReorder={onExerciseOrder} onDelete={onDeleteExercise} workouts={workouts} onWorkouts={onWorkouts} /><AppButton className="text-button danger" disabled={busy} onClick={() => onDelete(editingSession)}>Delete session</AppButton></div></DialogContent></Dialog>}<section className="home-session-header" aria-label="Upcoming training">{cards.next}</section><DashboardGrid settings={settings} onChange={setSettings} cards={cards} sessions={sessions} range={range} today={today} scope={scope} loading={preferencesLoading}/>{!settings.visible.length && <p className="muted">Choose sections in Edit dashboard to build your dashboard.</p>}</div>;
}
