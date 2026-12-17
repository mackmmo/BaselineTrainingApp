import React from 'react';
import { prescriptionSummary } from '../workouts/prescription.js';
import { formatTimer } from './workoutTimer.js';
import { AppCard, AppInput, AppLabel, AppButton, Disclosure } from '../../components/app-ui.jsx';
import { ExerciseInfo } from '../workouts/ExerciseInfo.jsx';
import { CompletionBubble } from './CompletionBubble.jsx';

export function ExerciseFlow({
  session,
  workoutId,
  busy,
  onResult,
  onComplete,
  onDelete,
  onDrop,
  undoable,
}) {
  const finished = session.status === 'completed';
  const times = session.timer.exercise_ms || {};
  const blocks = session.workouts?.length
    ? session.workouts
    : [{ name: session.name, exercises: session.exercises }];
  return (
    <div className="space-y-3">
      {blocks
        .filter((block) => workoutId == null || block.id === workoutId)
        .map((block) => {
          const total = block.exercises.reduce((sum, e) => sum + (times[e.id] || 0), 0);
          return (
            <AppCard key={block.id || 'legacy'} className="panel gap-1">
              <div className="flex items-center justify-between gap-2 border-b pb-2">
                <div className="min-w-0">
                  <h2 className="break-words text-base font-semibold">{block.name}</h2>
                  {total > 0 && (
                    <small className="text-muted-foreground tabular-nums">
                      {formatTimer(total)} elapsed
                    </small>
                  )}
                </div>
                {block.dropped ? (
                  <small>Dropped</small>
                ) : (
                  !finished &&
                  block.id && (
                    <AppButton
                      variant="ghost"
                      disabled={busy}
                      className="text-xs text-destructive"
                      onClick={() => onDrop(block.id)}
                    >
                      Drop workout
                    </AppButton>
                  )
                )}
              </div>
              <ul className="divide-y">
                {block.exercises.map((exercise, local) => {
                  const i = session.exercises.findIndex((e) => e.id === exercise.id);
                  const result = block.dropped ? block.results[local] : session.results[i];
                  if (!result || (block.dropped && !result.done)) return null;
                  return (
                    <li key={exercise.id} className="flex items-start py-1">
                      <CompletionBubble
                        name={exercise.name}
                        checked={result.done}
                        disabled={busy || block.dropped || (finished && !undoable)}
                        onToggle={() => onComplete(i)}
                      />
                      <div className="min-w-0 flex-1 pt-2">
                        <div className="flex items-start justify-between gap-2">
                          <strong
                            className={
                              result.done ? 'text-muted-foreground line-through' : 'font-semibold'
                            }
                          >
                            {exercise.name}
                          </strong>
                          {result.done && times[exercise.id] != null && (
                            <small className="tabular-nums text-muted-foreground">
                              {formatTimer(times[exercise.id])}
                            </small>
                          )}
                        </div>
                        <p className="text-xs text-muted-foreground">
                          {prescriptionSummary(exercise)}
                        </p>
                        <Disclosure>
                          <summary>{result.actual || 'Details & result'}</summary>
                          <ExerciseInfo exercise={exercise} showConfig />
                          <AppLabel>
                            Result
                            <AppInput
                              maxLength={200}
                              value={result.actual || ''}
                              disabled={busy || finished || block.dropped}
                              onChange={(e) => onResult(i, 'actual', e.target.value)}
                            />
                          </AppLabel>
                          {!result.done && !finished && (
                            <AppButton
                              variant="ghost"
                              className="text-destructive"
                              disabled={busy}
                              onClick={() => onDelete(i)}
                            >
                              Drop exercise
                            </AppButton>
                          )}
                        </Disclosure>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </AppCard>
          );
        })}
    </div>
  );
}
