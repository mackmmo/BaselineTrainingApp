import React from 'react';
import { AppButton, AppLabel, AppSelect } from '../../components/app-ui.jsx';
import { longDate } from '../../lib/dates.js';
import { ScheduleMenu } from './ScheduleMenu.jsx';
import { TrainingCalendar } from './TrainingCalendar.jsx';
import { BlockManager } from './BlockManager.jsx';
import { DayGoals } from './Goals.jsx';
import { goalsOn } from './goals.js';
import { DayActivities } from './DayActivities.jsx';
import { DayPlanner } from './DayPlanner.jsx';
import { dayCompleted } from './dayOrder.js';
import { blocksOnDate, blockColor } from './calendarBlocks.js';

export function SchedulerActions({ scheduler }) {
  const { openSchedule, cycles, cycleId, filterCycle } = scheduler;
  return (
    <>
      <ScheduleMenu onChoose={openSchedule} />
      {cycles.length > 0 && (
        <AppLabel className="cycle-picker">
          <AppSelect
            aria-label="Training cycle"
            value={cycleId}
            onChange={(event) => filterCycle(event.target.value)}
          >
            <option value="">All training</option>
            {cycles.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </AppSelect>
        </AppLabel>
      )}
    </>
  );
}

// The week strip always summarizes the whole day, even when Scheduler has a cycle selected.
export function DaySummary({ date, scheduler, sessions, assessments, busy, onEditDay }) {
  const { goals, reorderDay } = scheduler;
  return (
    <>
      <DayGoals goals={goals} date={date} onEdit={() => onEditDay(date)} />
      <DayActivities
        summary
        key={date}
        date={date}
        sessions={sessions}
        assessments={assessments}
        hasGoals={goalsOn(goals, date).length > 0}
        busy={busy}
        onReorder={reorderDay}
      />
    </>
  );
}

function ScheduledDay({
  scheduler,
  sessionFlow,
  today,
  workouts,
  sessions,
  assessments,
  busy,
  onNewWorkout,
}) {
  const {
    selected: date,
    cycleId,
    goals,
    visibleCycles,
    planning,
    visibleSessions,
    editGoal,
    deleteAssessment,
    deletePlannedDay,
    reorderDay,
    openPlanner,
    closePlanner,
    planSaved,
  } = scheduler;
  const {
    beginSession,
    deleteSession,
    editSession,
    editSessionWorkouts,
    deleteExercise,
    reorderExercises,
    openAssessment,
  } = sessionFlow;
  const completedDay = dayCompleted(sessions, date, assessments);
  return (
    <>
      <div className="selected-blocks">
        {blocksOnDate(visibleCycles, date).map((b) => (
          <div key={b.id}>
            <span
              className="block-swatch"
              style={{
                background: blockColor(b),
              }}
            />
            <span>
              <strong>{b.name}</strong>
              <small>
                {b.start} – {b.end}
              </small>
            </span>
          </div>
        ))}
      </div>
      {planning ? (
        <>
          <AppButton variant="link" className="px-0" onClick={closePlanner}>
            ← Day schedule
          </AppButton>
          <DayPlanner
            allowAssessment={!completedDay}
            key={date + ':' + cycleId + ':' + planning}
            initialScope={planning === 'limit' ? 'limit' : ''}
            sessions={visibleSessions}
            date={date}
            cycleId={cycleId}
            workouts={workouts}
            onSaved={planSaved}
            onAssessment={(record) => {
              closePlanner();
              openAssessment(record);
            }}
            onNewWorkout={onNewWorkout}
          />
        </>
      ) : (
        <>
          <div className="my-3 flex gap-2">
            <AppButton className="primary" onClick={openPlanner}>
              Add activity
            </AppButton>
            <AppButton onClick={() => editGoal({ date })}>Add goal</AppButton>
          </div>
          <DayGoals goals={goals} date={date} onEdit={editGoal} />
          <DayActivities
            onDeletePlan={deletePlannedDay}
            key={date + cycleId}
            today={today}
            hasGoals={goalsOn(goals, date).length > 0}
            onEditSession={editSession}
            workouts={workouts}
            onWorkouts={editSessionWorkouts}
            sessions={sessions}
            assessments={assessments}
            date={date}
            cycleId={cycleId}
            busy={busy}
            onBegin={beginSession}
            onDelete={deleteSession}
            onAssessment={openAssessment}
            onDeleteAssessment={deleteAssessment}
            onReorder={reorderDay}
            onExerciseOrder={reorderExercises}
            onDeleteExercise={deleteExercise}
          />
        </>
      )}
    </>
  );
}

export function SchedulerScreen({ scheduler, ...dayProps }) {
  const {
    view,
    tab,
    selected,
    goals,
    editGoal,
    month,
    setMonth,
    pickDay,
    visibleSessions,
    visibleAssessments,
    visibleCycles,
    changeView,
    openMonth,
    cycleRange,
    rangeAnchor,
    planning,
    cycleMode,
    changeCycleMode,
    pickDates,
    cycles,
    refreshCycles,
    changeRange,
  } = scheduler;
  return (
    <div
      className={
        'calendar-layout ' +
        (view !== 'month' ? 'calendar-overview ' : '') +
        (selected ? 'has-selection' : '')
      }
    >
      <TrainingCalendar
        goals={goals}
        onGoal={editGoal}
        month={month}
        setMonth={setMonth}
        selected={selected}
        onPick={pickDay}
        sessions={visibleSessions}
        assessments={visibleAssessments}
        cycles={visibleCycles}
        calendarTab={tab}
        view={view}
        setView={changeView}
        onOpenMonth={openMonth}
        cycleRange={cycleRange}
        rangeAnchor={rangeAnchor}
      />
      {view === 'month' && (
        <aside className="detail">
          {tab === 'cycles' && (
            <AppButton
              variant="link"
              className="max-[700px]:hidden px-0"
              onClick={() => changeView('month')}
            >
              ← Day schedule
            </AppButton>
          )}
          {!planning && (
            <AppButton
              type="button"
              className="mobile-detail-back min-[701px]:hidden"
              onClick={() => changeView('month')}
            >
              ← Back to scheduler
            </AppButton>
          )}
          <div className="calendar-panel-body">
            {tab === 'cycles' && (
              <BlockManager
                mode={cycleMode}
                onMode={changeCycleMode}
                onPickDates={pickDates}
                cycles={cycles}
                onChanged={refreshCycles}
                range={cycleRange}
                picking={!!rangeAnchor}
                onRangeChange={changeRange}
              />
            )}
            <div hidden={tab !== 'day'}>
              {selected ? (
                <>
                  <h2>{longDate(selected)}</h2>
                  <ScheduledDay scheduler={scheduler} {...dayProps} />
                </>
              ) : (
                <div className="empty">
                  <p>Select a day to plan a workout, climbing session, or assessment.</p>
                </div>
              )}
            </div>
          </div>
        </aside>
      )}
    </div>
  );
}
