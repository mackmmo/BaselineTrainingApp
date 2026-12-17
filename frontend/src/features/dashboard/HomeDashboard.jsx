import { Plus } from 'lucide-react';
import { GoalWidget } from '../calendar/Goals.jsx';
import { ClimbingRecords } from './ClimbingRecords.jsx';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '../../components/ui/tabs.jsx';
import { WeekSchedule } from './WeekSchedule.jsx';
import { formatDuration } from '../../lib/duration.js';
import { climbingLabel } from '../sessions/ClimbingSession.jsx';
import { Button } from '../../components/ui/button.jsx';
import { Separator } from '../../components/ui/separator.jsx';
import { DashboardGrid } from './DashboardGrid.jsx';
import { AppAlert } from '../../components/app-ui.jsx';
import {
  AppCard,
  AppButton,
  AppLabel,
  AppSelect,
  Table,
  TableHeader,
  TableRow,
  TableHead,
  TableBody,
  TableCell,
} from '../../components/app-ui.jsx';
import React, { useEffect, useRef, useState } from 'react';
import { History } from './History.jsx';
import { SessionInspect } from '../sessions/SessionInspect.jsx';
import {
  defaultDashboard,
  dashboardRange,
  periodSessions,
  normalizeDashboard,
} from './dashboardData.js';
import { api } from '../../lib/api.js';
import { nextSession, futurePlan, forcePRs, sessionActivityTitle } from './homeData.js';

function nextSessionSummary(session, today) {
  const parts = [session.date];
  if (session.date < today) parts.push('Overdue');
  if (session.date === today) parts.push('Today');

  if (session.kind === 'climbing') {
    parts.push(climbingLabel(session));
    if (session.minutes) parts.push(formatDuration(session.minutes));
  } else {
    const count = session.exercises.length;
    parts.push(
      formatDuration(session.minutes),
      `${count} ${count === 1 ? 'exercise' : 'exercises'}`,
    );
  }
  return parts.join(' · ');
}

export function HomeDashboard({
  sessions,
  goals,
  onGoal,
  completedId,
  assessments,
  today,
  busy,
  onBegin,
  onUnplanned,
  onDelete,
  renderDay,
  onEditDay,
  onExerciseOrder,
  onDeleteExercise,
  onEditSession,
  workouts,
  onWorkouts,
  scope,
}) {
  const [settings, setSettings] = useState(defaultDashboard),
    [preferencesLoading, setPreferencesLoading] = useState(true);
  useEffect(() => {
    api('dashboard-preferences/')
      .then((saved) => {
        if (saved) setSettings(normalizeDashboard(saved));
      })
      .catch((e) => setError(e.message))
      .finally(() => setPreferencesLoading(false));
  }, []);
  const range = dashboardRange(settings.widgetPeriods?.summary || settings, today);
  const historyRange = dashboardRange(settings.widgetPeriods?.history || settings, today);
  const [inspection, setInspection] = useState(null);

  function setInspectId(id, workoutId = null, editing = false) {
    setInspection(id == null ? null : { id, workoutId, editing });
  }

  const inspected = sessions.find((s) => s.id === inspection?.id);
  const next = nextSession(sessions);
  const [selectedDate, selectDate] = useState(today);
  const dayRef = useRef(null);

  function viewNextSession() {
    selectDate(next.date);
    requestAnimationFrame(() => {
      dayRef.current?.focus({ preventScroll: true });
      dayRef.current?.scrollIntoView({ block: 'start' });
    });
  }

  const upcoming = futurePlan(next, today);
  const doneToday =
    (!next || next.date > today) &&
    sessions.some((s) => s.status === 'completed' && s.date === today);
  const [error, setError] = useState(''),
    [prId, setPrId] = useState('');
  const prs = forcePRs(assessments),
    pr = prs.find((x) => x.id === prId) || prs[0];
  const history = [...periodSessions(sessions, historyRange)].sort(
    (a, b) => b.date.localeCompare(a.date) || b.id - a.id,
  );
  const cards = {
    next: (
      <AppCard className="panel home-next" as="section">
        <div
          className="next-session-clickable"
          onClick={(e) => {
            if (next && !e.target.closest('button,a,input,select,textarea')) viewNextSession();
          }}
        >
          <div className="flex flex-wrap items-center justify-between gap-x-2">
            <p className="eyebrow">
              {doneToday ? 'Today complete' : upcoming ? 'Upcoming' : 'Next Session'}
            </p>
            <Button
              size="sm"
              variant="link"
              className="px-0 text-xs"
              disabled={busy}
              onClick={onUnplanned}
            >
              Unplanned session <Plus aria-hidden="true" />
            </Button>
          </div>
          {next ? (
            <>
              <div className="home-card-line">
                <div>
                  <h2>
                    {doneToday ? 'Next · ' : ''}
                    {sessionActivityTitle(next)}
                  </h2>
                  <p>{nextSessionSummary(next, today)}</p>
                </div>
                <div className="next-session-actions">
                  {!upcoming && (
                    <AppButton
                      className="primary"
                      disabled={busy || (next.kind !== 'climbing' && !next.exercises.length)}
                      onClick={() => onBegin(next)}
                    >
                      {next.status === 'in_progress' ? 'Resume' : 'Begin'}
                    </AppButton>
                  )}
                </div>
              </div>
            </>
          ) : (
            <h2>No upcoming sessions</h2>
          )}
        </div>

        <Separator className="my-4" decorative={false} />

        <WeekSchedule
          completedId={completedId}
          selectedDate={selectedDate}
          selectDate={selectDate}
          dayRef={dayRef}
          assessments={assessments}
          renderDay={renderDay}
          onEditDay={onEditDay}
          sessions={sessions}
          today={today}
          busy={busy}
        />
      </AppCard>
    ),
    progress: sessions.some((s) => s.status === 'in_progress') && (
      <AppCard className="panel" as="section">
        <h2>In progress</h2>
        <div className="compact-history">
          {sessions
            .filter((s) => s.status === 'in_progress')
            .map((s) => (
              <article key={s.id}>
                <div>
                  <strong>{s.name}</strong>
                  <small>{s.date}</small>
                </div>
                <AppButton disabled={busy} onClick={() => onBegin(s)}>
                  Resume
                </AppButton>
              </article>
            ))}
        </div>
      </AppCard>
    ),
    ...Object.fromEntries(
      ['sessions', 'time', 'rpe'].map((key) => {
        const indicatorRange = dashboardRange(settings.widgetPeriods?.[key] || settings, today);
        const records = periodSessions(sessions, indicatorRange),
          rated = records.filter((s) => s.effort != null);
        const title = { sessions: 'Sessions completed', time: 'Training time', rpe: 'Average RPE' }[
          key
        ];
        const value =
          key === 'sessions'
            ? records.length
            : key === 'time'
              ? formatDuration(
                  records.reduce(
                    (n, s) =>
                      n +
                      (s.timer?.started_at != null
                        ? (s.timer.elapsed_ms || 0) / 60000
                        : s.actual_minutes || 0),
                    0,
                  ),
                )
              : rated.length
                ? (rated.reduce((n, s) => n + s.effort, 0) / rated.length).toFixed(1)
                : '—';
        return [
          key,
          <AppCard className="panel indicator-card" as="section">
            <h2>{title}</h2>
            <p className="indicator-value">{value}</p>
            <p className="text-xs text-muted-foreground">{indicatorRange.label}</p>
          </AppCard>,
        ];
      }),
    ),
    goal: (
      <AppCard className="panel" as="section">
        <GoalWidget goals={goals} today={today} onEdit={onGoal} />
      </AppCard>
    ),
    prs: (
      <AppCard className="panel" as="section">
        <h2>Personal Records</h2>
        <Tabs defaultValue="force">
          <TabsList className="w-full mb-2">
            <TabsTrigger value="force">Finger strength</TabsTrigger>
            <TabsTrigger value="climbing">Climbing</TabsTrigger>
          </TabsList>
          <TabsContent value="force">
            <p className="muted">All-time · matching grip and edge</p>
            {pr ? (
              <>
                <AppLabel>
                  Setup
                  <AppSelect value={pr.id} onChange={(e) => setPrId(e.target.value)}>
                    {prs.map((g) => (
                      <option key={g.id} value={g.id}>
                        {g.label}
                      </option>
                    ))}
                  </AppSelect>
                </AppLabel>
                <Table className="pr-table">
                  <TableHeader>
                    <TableRow>
                      <TableHead>Test</TableHead>
                      <TableHead>Left</TableHead>
                      <TableHead>Right</TableHead>
                      {Object.keys(pr.records).some((k) => k.endsWith(':both')) && (
                        <TableHead>Both hands</TableHead>
                      )}
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {[
                      ['peak_force', 'Peak force'],
                      ['ten_second', '10s average'],
                    ].map(([type, label]) => (
                      <TableRow key={type}>
                        <TableHead>{label}</TableHead>
                        {[
                          'left',
                          'right',
                          ...(Object.keys(pr.records).some((k) => k.endsWith(':both'))
                            ? ['both']
                            : []),
                        ].map((hand) => {
                          const r = pr.records[type + ':' + hand];
                          return (
                            <TableCell key={hand}>
                              {r ? (
                                <>
                                  <strong>
                                    {r.value} {pr.unit}
                                  </strong>
                                  <small>{r.date}</small>
                                </>
                              ) : (
                                '—'
                              )}
                            </TableCell>
                          );
                        })}
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </>
            ) : (
              <p>No completed peak-force or 10-second-average assessments yet.</p>
            )}
          </TabsContent>
          <TabsContent value="climbing">
            <ClimbingRecords
              activities={settings.prActivities}
              fields={settings.prFields}
              sessions={sessions}
              onInspect={setInspectId}
            />
          </TabsContent>
        </Tabs>
      </AppCard>
    ),
    history: (
      <AppCard className="panel" as="section">
        <History
          sessions={history}
          range={historyRange}
          onInspect={setInspectId}
          busy={busy}
          onDelete={onDelete}
        />
      </AppCard>
    ),
  };
  return (
    <div className="home-dashboard dashboard-theme">
      {inspected && (
        <SessionInspect
          initialWorkoutId={inspection.workoutId}
          initialEditing={inspection.editing}
          onBegin={onBegin}
          session={inspected}
          onEditSession={onEditSession}
          onDeleteSession={onDelete}
          onClose={() => setInspectId(null)}
          busy={busy}
          onReorder={onExerciseOrder}
          onDelete={onDeleteExercise}
          workouts={workouts}
          onWorkouts={onWorkouts}
        />
      )}
      {error && <AppAlert>{error}</AppAlert>}
      <section className="home-session-header" aria-label="Upcoming training">
        {cards.next}
      </section>
      <DashboardGrid
        assessments={assessments}
        settings={settings}
        onChange={setSettings}
        cards={cards}
        sessions={sessions}
        range={range}
        today={today}
        scope={scope}
        loading={preferencesLoading}
      />
    </div>
  );
}
