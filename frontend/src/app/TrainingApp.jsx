import { useScheduler } from '../features/calendar/useScheduler.js';
import {
  SchedulerActions,
  SchedulerScreen,
  DaySummary,
} from '../features/calendar/SchedulerScreen.jsx';
import { useSession } from '../features/sessions/useSession.js';
import { SessionScreen } from '../features/sessions/SessionScreen.jsx';
import { longDate } from '../lib/dates.js';
import { ChooseMedium } from '../features/sessions/ClimbingPlanForm.jsx';
import { GoalDialog } from '../features/calendar/Goals.jsx';
import { sessionActivityTitle } from '../features/dashboard/homeData.js';
import { Profile } from '../features/profile/Profile.jsx';
import { HomeCheckIn } from '../features/health/HomeCheckIn.jsx';
import { UnplannedSession } from '../features/calendar/DayPlanner.jsx';
import { HealthCheck, HealthCheckPrompt } from '../features/health/HealthCheck.jsx';
import { AppNavigation } from './AppNavigation.jsx';
import { AppAlert } from '../components/app-ui.jsx';

import React, { useState } from 'react';
import { useTrainingData } from '../providers/TrainingProvider.jsx';
import { useToday } from '../hooks/useToday.js';
import { HomeDashboard } from '../features/dashboard/HomeDashboard.jsx';
import { AssessmentDialog } from '../features/assessments/AssessmentDialog.jsx';
import { WorkoutBuilder } from '../features/workouts/WorkoutBuilder.jsx';

const pageTitles = {
  calendar: 'Scheduler',
  planner: 'Workouts',
  profile: 'Profile',
  health: 'Health check',
  queue: 'Activity complete',
};

function pageTitle(page, username, activeSession) {
  if (page === 'overview') return `Welcome back, ${username}`;
  if (page === 'session' && activeSession) return sessionActivityTitle(activeSession);
  return pageTitles[page] ?? 'Session';
}

export function TrainingApp() {
  const today = useToday();
  const [page, setPage] = useState('overview');
  const [isUnplannedDialogOpen, setUnplannedDialogOpen] = useState(false);
  const {
    username,
    signOut,
    isBusy,
    trainingError,
    clearTrainingError,
    workouts,
    sessions,
    assessments,
    cycles,
  } = useTrainingData();
  const scheduler = useScheduler({ page });
  const sessionFlow = useSession({ page, setPage, selectScheduleDate: scheduler.selectDate });
  const {
    activeSession,
    completedSessionId,
    beginSession,
    deleteSession,
    editSession,
    editSessionWorkouts,
    deleteExercise,
    reorderExercises,
    assessmentDraft,
    assessmentChanged,
    sessionAwaitingLocation,
    pendingCheckIn,
  } = sessionFlow;

  function navigateTo(destination) {
    setPage(destination);
    clearTrainingError();
    if (destination === 'calendar') scheduler.enter(today);
    else scheduler.closePlanner();
  }

  function editScheduledDay(date) {
    setPage('calendar');
    clearTrainingError();
    scheduler.editDay(date);
  }

  function renderDaySummary(date) {
    return (
      <DaySummary
        date={date}
        scheduler={scheduler}
        sessions={sessions}
        assessments={assessments}
        busy={isBusy}
        onEditDay={editScheduledDay}
      />
    );
  }
  return (
    <div
      className={
        'app ' +
        (page === 'calendar'
          ? 'calendar-app ' + (scheduler.mobileDetail ? 'mobile-detail-open' : '')
          : '')
      }
    >
      <AppNavigation page={page} onNavigate={navigateTo} busy={isBusy} onSignOut={signOut} />
      <main className={page === 'planner' ? 'planner-page' : ''}>
        {trainingError && <AppAlert>{trainingError}</AppAlert>}
        <div
          className={page === 'overview' ? 'page-heading home-landing-header' : 'page-heading'}
          hidden={page === 'planner'}
        >
          <div>
            <h1 className={page === 'session' ? 'session-main-title' : undefined}>
              {pageTitle(page, username, activeSession)}
            </h1>
            {page === 'overview' && (
              <>
                <p className="home-date">{longDate(today)}</p>
              </>
            )}
          </div>

          {page === 'calendar' && <SchedulerActions scheduler={scheduler} />}
        </div>
        {page === 'calendar' && (
          <SchedulerScreen
            scheduler={scheduler}
            sessionFlow={sessionFlow}
            today={today}
            workouts={workouts}
            sessions={sessions}
            assessments={assessments}
            busy={isBusy}
            onNewWorkout={() => navigateTo('planner')}
          />
        )}
        <div hidden={page !== 'planner'}>
          <WorkoutBuilder />
        </div>

        <SessionScreen
          sessionFlow={sessionFlow}
          page={page}
          user={username}
          busy={isBusy}
          error={trainingError}
          sessions={sessions}
        />
        {page === 'health' && <HealthCheck />}
        {page === 'profile' && <Profile />}
        {sessionAwaitingLocation && (
          <ChooseMedium
            session={sessionAwaitingLocation}
            error={trainingError}
            onClose={sessionFlow.cancelLocationSelection}
            onBegin={(data) => beginSession(sessionAwaitingLocation, { setup: data })}
          />
        )}
        {pendingCheckIn && (
          <HealthCheckPrompt
            session={pendingCheckIn.session}
            cycleName={pendingCheckIn.cycle_name}
            onClose={sessionFlow.closeCheckIn}
            onContinue={sessionFlow.continueCheckIn}
          />
        )}
        {page === 'overview' && (
          <>
            <HomeCheckIn
              user={username}
              blocked={isBusy || isUnplannedDialogOpen || scheduler.planning || !!pendingCheckIn}
            />
            {isUnplannedDialogOpen && (
              <UnplannedSession
                date={today}
                workouts={workouts}
                onNewWorkout={() => {
                  setUnplannedDialogOpen(false);
                  navigateTo('planner');
                }}
                onSaved={(saved) => {
                  setUnplannedDialogOpen(false);
                  sessionFlow.openUnplannedSession(saved);
                }}
                onClose={() => setUnplannedDialogOpen(false)}
              />
            )}
            <HomeDashboard
              completedId={completedSessionId}
              renderDay={renderDaySummary}
              onEditDay={editScheduledDay}
              goals={scheduler.goals}
              onGoal={scheduler.editGoal}
              onUnplanned={() => setUnplannedDialogOpen(true)}
              workouts={workouts}
              onWorkouts={editSessionWorkouts}
              onEditSession={editSession}
              onExerciseOrder={reorderExercises}
              onDeleteExercise={deleteExercise}
              sessions={sessions}
              assessments={assessments}
              today={today}
              busy={isBusy}
              onBegin={beginSession}
              onDelete={deleteSession}
            />
          </>
        )}
        {scheduler.goalDraft && (
          <GoalDialog
            goal={scheduler.goalDraft}
            onClose={() => scheduler.editGoal(null)}
            onSaved={scheduler.saveGoal}
          />
        )}
        {assessmentDraft && (
          <AssessmentDialog
            record={assessmentDraft}
            cycles={cycles}
            cycleId={scheduler.cycleId}
            onClose={sessionFlow.closeAssessment}
            onChanged={assessmentChanged}
          />
        )}
      </main>
    </div>
  );
}
