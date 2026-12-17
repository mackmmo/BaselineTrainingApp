import React from 'react';
import { longDate } from '../../lib/dates.js';
import {
  AppLabel,
  AppButton,
  AppProgress,
  AppCard,
  AppTextarea,
} from '../../components/app-ui.jsx';
import { previousClimbs } from './climbingScopes.js';
import { FinishSession } from './SessionEffort.jsx';
import { ClimbingCompletion } from './ClimbingCompletion.jsx';
import { ClimbList, ClimbingDetails, climbingLabel } from './ClimbingSession.jsx';
import { WorkoutTimer } from './WorkoutTimer.jsx';
import { UpNext } from './UpNext.jsx';
import { ExerciseFlow } from './ExerciseFlow.jsx';

// Render the active item and the handoff between items. Start prompts also run on Home and Scheduler.
export function SessionScreen({ sessionFlow, page, user, busy, error, sessions }) {
  const {
    activeSession,
    origin,
    queue,
    upcoming,
    currentWorkout,
    visibleResults,
    checkedCount,
    undoable,
    backToOrigin,
    startQueued,
    abortSession,
    updateTimer,
    updateNotes,
    updateResult,
    checkExercise,
    finishWorkout,
    requestRating,
    saveProgress,
    complete,
    canFinishWorkout,
    ratingOpen,
    closeRating,
    climbLogMode,
    openClimbLog,
    closeClimbLog,
    saveClimbs,
    editSessionWorkouts,
    deleteExercise,
  } = sessionFlow;
  return (
    <>
      {page === 'queue' && (
        <section className="session">
          <UpNext items={queue} onStart={startQueued} busy={busy} />
          <AppButton variant="link" disabled={busy} onClick={backToOrigin}>
            Back to {origin === 'calendar' ? 'Scheduler' : 'Home'}
          </AppButton>
        </section>
      )}
      {page === 'session' && activeSession?.status === 'in_progress' && (
        <div className="flex justify-end mb-2">
          <AppButton
            variant="ghost"
            size="sm"
            disabled={busy}
            onClick={() => abortSession(activeSession)}
          >
            Abort session
          </AppButton>
        </div>
      )}
      {page === 'session' && activeSession && activeSession.kind !== 'climbing' && (
        <section className="session">
          <AppButton className="text-button" onClick={backToOrigin}>
            Back to {origin === 'calendar' ? 'Scheduler' : 'Home'}
          </AppButton>
          <p className="mono">
            {longDate(activeSession.date)} · {checkedCount}/{visibleResults.length} complete
          </p>
          <AppProgress max={visibleResults.length} value={checkedCount} />
          <WorkoutTimer
            key={activeSession.id}
            user={user}
            session={activeSession}
            disabled={busy}
            onChange={updateTimer}
          />
          <ExerciseFlow
            workoutId={currentWorkout?.id}
            session={activeSession}
            busy={busy}
            undoable={undoable}
            onDrop={(id) => editSessionWorkouts(activeSession, { operation: 'drop', id })}
            onDelete={(i) => deleteExercise(activeSession, i)}
            onResult={updateResult}
            onComplete={checkExercise}
          />
          {activeSession.status === 'completed' ? (
            <div className="flex items-center justify-between gap-2 py-3">
              <p role="status" className="text-sm font-semibold">
                Session complete · RPE {activeSession.effort}
              </p>
              <AppButton className="primary" onClick={backToOrigin}>
                Done
              </AppButton>
            </div>
          ) : (
            <AppCard className="panel">
              <AppLabel>
                Notes
                <AppTextarea
                  value={activeSession.notes}
                  onChange={(e) => updateNotes(e.target.value)}
                />
              </AppLabel>
              <div className="flex items-center gap-3">
                <AppButton disabled={busy} onClick={saveProgress}>
                  Save progress
                </AppButton>
                <AppButton
                  className="primary"
                  disabled={busy || !canFinishWorkout}
                  onClick={finishWorkout}
                >
                  Finish workout
                </AppButton>
              </div>
            </AppCard>
          )}
          <UpNext items={upcoming} />
        </section>
      )}
      {page === 'session' && activeSession?.kind === 'climbing' && (
        <section className="session">
          <AppButton variant="link" onClick={backToOrigin}>
            Back to {origin === 'calendar' ? 'Scheduler' : 'Home'}
          </AppButton>
          <p className="text-sm">
            {longDate(activeSession.date)} · {climbingLabel(activeSession)}
          </p>
          <WorkoutTimer
            key={activeSession.id}
            user={user}
            session={activeSession}
            disabled={busy}
            onChange={updateTimer}
          />
          <AppCard className="panel">
            <ClimbingDetails session={activeSession} showType={false} />
            <div className="flex flex-wrap gap-2 my-2">
              {activeSession.climbs.length < 200 && (
                <AppButton className="primary" disabled={busy} onClick={() => openClimbLog('add')}>
                  Log climb
                </AppButton>
              )}
              {activeSession.status === 'completed' ? (
                <AppButton disabled={busy} onClick={() => openClimbLog('session')}>
                  Edit session
                </AppButton>
              ) : (
                activeSession.climbs.length > 0 && (
                  <AppButton disabled={busy} onClick={() => openClimbLog('edit')}>
                    Edit log ({activeSession.climbs.length})
                  </AppButton>
                )
              )}
            </div>
            {activeSession.status === 'completed' && <p>RPE {activeSession.effort}</p>}
            <AppLabel>
              Notes
              <AppTextarea
                value={activeSession.notes}
                disabled={busy || activeSession.status === 'completed'}
                onChange={(e) => updateNotes(e.target.value)}
              />
            </AppLabel>
            {activeSession.status !== 'completed' && (
              <div className="flex flex-wrap gap-2">
                <AppButton disabled={busy} onClick={saveProgress}>
                  Save progress
                </AppButton>
                <AppButton className="primary" disabled={busy} onClick={requestRating}>
                  Finish activity
                </AppButton>
              </div>
            )}
          </AppCard>
          <UpNext items={upcoming} />
          <ClimbList
            climbs={activeSession.climbs}
            completed={activeSession.status === 'completed'}
          />
        </section>
      )}
      {page === 'session' && ratingOpen && activeSession && (
        <FinishSession busy={busy} error={error} onClose={closeRating} onFinish={complete} />
      )}
      {page === 'session' && climbLogMode && activeSession?.kind === 'climbing' && (
        <ClimbingCompletion
          previousList={activeSession.load_previous ? previousClimbs(sessions, activeSession) : []}
          mode={climbLogMode}
          session={activeSession}
          busy={busy}
          error={error}
          onClose={closeClimbLog}
          onComplete={
            climbLogMode === 'finish'
              ? (climbs, { effort }) => complete(effort, climbs)
              : saveClimbs
          }
        />
      )}
    </>
  );
}
