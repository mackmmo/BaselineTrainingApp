import { prescriptionSummary } from '../workouts/prescription.js';
import { ClimbingDetails } from './ClimbingSession.jsx';
import { activityTypes } from '../workouts/activityTypes.js';
import { AppButton, Disclosure, AppLabel, AppSelect } from '../../components/app-ui.jsx';
import React, { useState } from 'react';
import { WorkoutDetails } from '../workouts/WorkoutDetails.jsx';
import { DragHandle } from '../../components/DragHandle.jsx';
import { ExerciseInfo } from '../workouts/ExerciseInfo.jsx';
import { moveItem } from '../calendar/dayOrder.js';
export function SessionExercises({
  session,
  focusedId,
  compact = false,
  busy,
  onReorder,
  onDelete,
  onWorkouts,
  readOnly = false,
}) {
  const [editing, setEditing] = useState(null);
  if (session.kind === 'climbing') return <ClimbingDetails session={session} />;
  const blocks = session.workouts || [
    {
      id: null,
      name: session.name,
      exercises: session.exercises,
      results: session.results,
    },
  ];
  const editable = !readOnly && session.status !== 'completed';
  return (
    <div className="session-plan">
      {editing && (
        <WorkoutDetails
          editing
          exercise={editing}
          onClose={() => setEditing(null)}
          onSave={async (exercise) => {
            const saved = await onWorkouts(session, {
              operation: 'edit_exercise',
              id: editing.workout_id,
              exercise_id: editing.id,
              exercise,
            });
            if (!saved)
              throw new Error('Could not save this exercise. Check the session and retry.');
            setEditing(null);
          }}
        />
      )}
      {blocks
        .filter((block) => !focusedId || block.id === focusedId)
        .map((block) => {
          const indices = session.exercises
            .map((e, i) => ({
              e,
              i,
            }))
            .filter(({ e }) => block.id == null || e.workout_id === block.id);
          return (
            <section className={compact ? 'py-1' : 'session-workout'} key={block.id || 'legacy'}>
              <div className="home-card-line">
                {(!compact || (!focusedId && blocks.length > 1)) && (
                  <strong>
                    {focusedId
                      ? block.exercises.length +
                        (block.exercises.length === 1 ? ' exercise' : ' exercises')
                      : block.name}
                    {block.dropped ? ' · Dropped' : ''}
                  </strong>
                )}
                {editable && !block.dropped && onWorkouts && (
                  <AppButton
                    type="button"
                    className="text-button danger"
                    disabled={busy}
                    onClick={() =>
                      onWorkouts(session, {
                        operation: 'drop',
                        id: block.id,
                      })
                    }
                  >
                    Drop workout
                  </AppButton>
                )}
              </div>
              {block.dropped ? (
                <Disclosure>
                  <summary>Recorded results</summary>
                  {block.exercises.map(
                    (e, i) =>
                      block.results[i]?.done && (
                        <p key={e.id || i}>
                          {e.name}: {block.results[i].actual || 'Complete'}
                        </p>
                      ),
                  )}
                </Disclosure>
              ) : (
                <ul className="day-exercise-list" data-sort-list>
                  {indices.map(({ e: exercise, i }, localIndex) => (
                    <li key={exercise.id || i} data-sort-item>
                      <div className="day-exercise-row">
                        <Disclosure>
                          <summary>{exercise.name}</summary>
                          <p>{prescriptionSummary(exercise)}</p>
                          {!readOnly && !editable && onWorkouts && exercise.id && (
                            <AppLabel>
                              Activity
                              <AppSelect
                                disabled={busy}
                                value={exercise.activity || 'unclassified'}
                                onChange={(e) =>
                                  onWorkouts(session, {
                                    operation: 'classify',
                                    exercise_id: exercise.id,
                                    activity: e.target.value,
                                  })
                                }
                              >
                                {Object.entries(activityTypes).map(([key, label]) => (
                                  <option key={key} value={key}>
                                    {label}
                                  </option>
                                ))}
                              </AppSelect>
                            </AppLabel>
                          )}
                          <ExerciseInfo exercise={exercise} showConfig />
                          {editable && onDelete && (
                            <AppButton
                              type="button"
                              className="text-button danger drop-exercise"
                              disabled={busy}
                              onClick={() => onDelete(session, i)}
                            >
                              Drop exercise
                            </AppButton>
                          )}
                        </Disclosure>
                        {editable &&
                          onWorkouts &&
                          exercise.id &&
                          !block.results[localIndex]?.done && (
                            <AppButton
                              variant="ghost"
                              size="sm"
                              disabled={busy}
                              aria-label={'Edit ' + exercise.name}
                              onClick={() => setEditing(exercise)}
                            >
                              Edit
                            </AppButton>
                          )}
                        {editable && onReorder && (
                          <div className="exercise-row-actions">
                            <DragHandle
                              name={exercise.name}
                              index={localIndex}
                              count={indices.length}
                              disabled={busy}
                              onMove={(to) =>
                                onReorder(
                                  session,
                                  moveItem(
                                    session.exercises.map((_, j) => j),
                                    i,
                                    indices[to].i,
                                  ),
                                )
                              }
                            />
                          </div>
                        )}
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          );
        })}
    </div>
  );
}
