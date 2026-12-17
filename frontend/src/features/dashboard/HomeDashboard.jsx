import React, { useState } from 'react';
import { AppCard, AppButton, AppAlert } from '../../components/app-ui.jsx';
import { GoalWidget } from '../calendar/Goals.jsx';
import { SessionInspect } from '../sessions/SessionInspect.jsx';
import { DashboardGrid } from './DashboardGrid.jsx';
import { History } from './History.jsx';
import { PersonalRecords } from './PersonalRecords.jsx';
import { UpcomingTraining } from './UpcomingTraining.jsx';
import { useDashboardPreferences } from './useDashboardPreferences.js';
import {
  dashboardRange,
  dashboardSections,
  periodSessions,
  indicatorValue,
} from './dashboardData.js';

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
}) {
  const preferences = useDashboardPreferences();
  const { settings, loadError } = preferences;
  const rangeForWidget = (key) => dashboardRange(settings.widgetPeriods?.[key] || settings, today);
  const historyRange = rangeForWidget('history');
  const [sessionSelection, setSessionSelection] = useState(null);

  function selectSessionDetails(id, workoutId = null, editing = false) {
    setSessionSelection(id == null ? null : { id, workoutId, editing });
  }

  const inspectedSession = sessions.find((session) => session.id === sessionSelection?.id);

  const historySessions = periodSessions(sessions, historyRange).sort(
    (first, second) => second.date.localeCompare(first.date) || second.id - first.id,
  );
  const inProgressSessions = sessions.filter((session) => session.status === 'in_progress');

  function renderIndicator(key) {
    const range = rangeForWidget(key);
    const value = indicatorValue(key, periodSessions(sessions, range));
    return (toolbar) => (
      <AppCard className="panel indicator-card" as="section">
        {toolbar}
        <h2>{dashboardSections[key]}</h2>
        <p className="indicator-value">{value}</p>
        <p className="text-xs text-muted-foreground">{range.label}</p>
      </AppCard>
    );
  }

  // The grid supplies a toolbar to each visible card. The schedule stays above the grid.
  const cards = {
    sessions: renderIndicator('sessions'),
    time: renderIndicator('time'),
    rpe: renderIndicator('rpe'),
    progress:
      inProgressSessions.length > 0 &&
      ((toolbar) => (
        <AppCard className="panel" as="section">
          {toolbar}
          <h2>In progress</h2>
          <div className="compact-history">
            {inProgressSessions.map((session) => (
              <article key={session.id}>
                <div>
                  <strong>{session.name}</strong>
                  <small>{session.date}</small>
                </div>
                <AppButton disabled={busy} onClick={() => onBegin(session)}>
                  Resume
                </AppButton>
              </article>
            ))}
          </div>
        </AppCard>
      )),

    goal: (toolbar) => (
      <AppCard className="panel" as="section">
        {toolbar}
        <GoalWidget goals={goals} today={today} onEdit={onGoal} />
      </AppCard>
    ),

    prs: (toolbar) => (
      <AppCard className="panel" as="section">
        {toolbar}
        <PersonalRecords
          sessions={sessions}
          assessments={assessments}
          activities={settings.prActivities}
          fields={settings.prFields}
          onInspect={selectSessionDetails}
        />
      </AppCard>
    ),
    history: (toolbar) => (
      <AppCard className="panel" as="section">
        {toolbar}
        <History
          sessions={historySessions}
          range={historyRange}
          onInspect={selectSessionDetails}
          busy={busy}
          onDelete={onDelete}
        />
      </AppCard>
    ),
  };
  return (
    <div className="home-dashboard dashboard-theme">
      {inspectedSession && (
        <SessionInspect
          initialWorkoutId={sessionSelection.workoutId}
          initialEditing={sessionSelection.editing}
          onBegin={onBegin}
          session={inspectedSession}
          onEditSession={onEditSession}
          onDeleteSession={onDelete}
          onClose={() => selectSessionDetails(null)}
          busy={busy}
          onReorder={onExerciseOrder}
          onDelete={onDeleteExercise}
          workouts={workouts}
          onWorkouts={onWorkouts}
        />
      )}
      {loadError && <AppAlert>{loadError}</AppAlert>}
      <section className="home-session-header" aria-label="Upcoming training">
        <UpcomingTraining
          sessions={sessions}
          assessments={assessments}
          today={today}
          busy={busy}
          completedId={completedId}
          onUnplanned={onUnplanned}
          onBegin={onBegin}
          renderDay={renderDay}
          onEditDay={onEditDay}
        />
      </section>
      <DashboardGrid
        assessments={assessments}
        preferences={preferences}
        cards={cards}
        sessions={sessions}
        today={today}
      />
    </div>
  );
}
