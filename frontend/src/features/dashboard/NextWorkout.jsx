import { prescriptionSummary } from '../workouts/prescription.js';
import { AppCard, AppButton } from '../../components/app-ui.jsx';
import React from 'react';
import { nextWorkout } from './nextWorkout.js';
import { ExerciseInfo } from '../workouts/ExerciseInfo.jsx';
export function NextWorkout({ sessions, today, busy, onStart, onCalendar, onPlan }) {
  const workout = nextWorkout(sessions, today);
  if (!workout)
    return (
      <AppCard className="next-workout panel" as="section">
        <h2>No upcoming workout</h2>
        <div className="actions">
          <AppButton className="primary" onClick={() => onCalendar()}>
            Schedule a workout
          </AppButton>
          <AppButton onClick={onPlan}>Workouts</AppButton>
        </div>
      </AppCard>
    );
  return (
    <AppCard className="next-workout panel" as="section">
      <p className="eyebrow">
        {workout.status === 'in_progress'
          ? 'In progress'
          : workout.date === today
            ? 'Today'
            : 'Up next'}{' '}
        ·{' '}
        {new Date(workout.date + 'T12:00:00').toLocaleDateString(undefined, {
          weekday: 'long',
          month: 'short',
          day: 'numeric',
          year: 'numeric',
        })}
      </p>
      <h2>{workout.name}</h2>
      <p className="muted">
        {workout.minutes} min · {workout.exercises.length} exercises
      </p>
      <div className="actions">
        <AppButton className="primary" disabled={busy} onClick={() => onStart(workout)}>
          {workout.status === 'in_progress' ? 'Resume workout' : 'Start workout'}
        </AppButton>
        <AppButton disabled={busy} onClick={() => onCalendar(workout.date)}>
          View in calendar
        </AppButton>
      </div>
      <ol className="next-exercises">
        {workout.exercises.map((exercise, index) => (
          <li key={index}>
            <strong>{exercise.name}</strong>
            <p>{prescriptionSummary(exercise)}</p>
            <ExerciseInfo exercise={exercise} showConfig />
          </li>
        ))}
      </ol>
    </AppCard>
  );
}
