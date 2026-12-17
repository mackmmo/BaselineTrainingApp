import { ChevronRight, Trash2 } from 'lucide-react';
import { futurePlan } from '../dashboard/homeData.js';
import { AppButton } from '../../components/app-ui.jsx';
import React, { useState } from 'react';
import { SessionDetails } from '../sessions/SessionInspect.jsx';
import { DragHandle } from '../../components/DragHandle.jsx';
import { protocols, hands, measurements, assessmentResult } from '../assessments/Assessments.jsx';
import { scheduleItems, reorderedKeys, plannedDay } from './dayOrder.js';
export function DayActivities({
  sessions,
  hasGoals,
  summary = false,
  assessments,
  date,
  today,
  cycleId,
  busy,
  onBegin,
  onEditSession,
  onDelete,
  onAssessment,
  onDeleteAssessment,
  onDeletePlan,
  onReorder,
  onExerciseOrder,
  onDeleteExercise,
  workouts,
  onWorkouts,
}) {
  const [expanded, setExpanded] = useState(null);
  const all = scheduleItems(sessions, assessments, date);
  const visible = all.filter((item) => !cycleId || item.record.cycle === Number(cycleId));
  if (!visible.length)
    return hasGoals ? null : (
      <p className="py-3 text-sm text-muted-foreground">Nothing scheduled.</p>
    );

  const plan = !summary && plannedDay(visible, date, cycleId);
  return (
    <>
      <div className="divide-y" data-sort-list>
        {visible.map((item, index) => {
          const { record: s, kind, key, workout, duration, exerciseCount } = item;
          const test = kind === 'assessment';
          const title = test
            ? [protocols[s.protocol] || 'Assessment', measurements[s.measurement] || 'Custom'].join(
                ' · ',
              )
            : workout?.name || 'No workouts';
          const status = { completed: 'Completed', in_progress: 'In progress', planned: 'Planned' }[
            s.status
          ];
          const meta = [
            duration,
            exerciseCount != null &&
              exerciseCount + (exerciseCount === 1 ? ' exercise' : ' exercises'),
            test && s.edge_mm && s.edge_mm + ' mm',
            test && s.grip,
            status,
          ]
            .filter(Boolean)
            .join(' · ');
          const open = expanded === key;
          const grouped = !test && s.workouts?.filter((w) => !w.dropped).length > 1;
          function select() {
            setExpanded(open ? null : key);
          }
          return (
            <article className="py-1" key={key} data-sort-item>
              <div className="flex items-center gap-1">
                {visible.length > 1 && (
                  <DragHandle
                    name={title}
                    index={index}
                    count={visible.length}
                    disabled={busy}
                    onMove={(to) => onReorder(date, reorderedKeys(all, visible, index, to))}
                  />
                )}
                {summary ? (
                  <div className="flex min-w-0 flex-1 items-center justify-between gap-2 py-1.5 text-sm">
                    <span className="min-w-0 break-words font-medium">{title}</span>
                    <span className="shrink-0 text-xs tabular-nums text-muted-foreground">
                      {[duration, s.status !== 'planned' && status].filter(Boolean).join(' · ')}
                    </span>
                  </div>
                ) : (
                  <AppButton
                    type="button"
                    variant="ghost"
                    aria-expanded={open}
                    className="h-auto min-w-0 flex-1 justify-between gap-2 whitespace-normal py-2 text-left aria-expanded:bg-accent"
                    onClick={select}
                  >
                    <span className="flex min-w-0 flex-col gap-1">
                      <strong className="break-words">{title}</strong>
                      <small className="font-normal text-muted-foreground">{meta}</small>
                    </span>
                    <ChevronRight aria-hidden="true" className={open ? 'rotate-90' : ''} />
                  </AppButton>
                )}
              </div>
              {open && (
                <div className="my-1 px-2 py-1">
                  {test ? (
                    <div className="space-y-2 text-sm">
                      <p>
                        {hands[s.hand]}
                        {s.duration_seconds ? ' · ' + s.duration_seconds + 's' : ''}
                      </p>
                      {s.status === 'completed' && <p>{assessmentResult(s)}</p>}
                      <div className="flex flex-wrap gap-2">
                        <AppButton
                          disabled={busy}
                          onClick={() => onAssessment({ ...s, status: 'completed' })}
                        >
                          {s.status === 'completed' ? 'View results' : 'Record results'}
                        </AppButton>
                        {s.status === 'planned' && (
                          <AppButton disabled={busy} onClick={() => onAssessment(s)}>
                            Edit schedule
                          </AppButton>
                        )}
                        <AppButton
                          className="text-button danger"
                          disabled={busy}
                          onClick={() => onDeleteAssessment(s)}
                        >
                          Delete assessment
                        </AppButton>
                      </div>
                    </div>
                  ) : (
                    <>
                      <SessionDetails
                        inlineDay
                        session={s}
                        focusedId={grouped ? workout?.id : null}
                        busy={busy}
                        onEditSession={onEditSession}
                        onDeleteSession={onDelete}
                        onBegin={onBegin}
                        onStart={
                          !futurePlan(s, today) && s.status !== 'completed'
                            ? () => onBegin(s, { workoutId: workout?.id })
                            : undefined
                        }
                        onReorder={onExerciseOrder}
                        onDelete={onDeleteExercise}
                        workouts={workouts}
                        onWorkouts={onWorkouts}
                      />
                      {s.status === 'completed' && (
                        <AppButton
                          variant="link"
                          size="sm"
                          disabled={busy}
                          onClick={() => onBegin(s)}
                        >
                          {grouped ? 'All results' : 'Results'}
                        </AppButton>
                      )}
                    </>
                  )}
                </div>
              )}
            </article>
          );
        })}
      </div>
      {plan && (
        <div className="mt-1 flex justify-end border-t pt-2">
          <AppButton
            type="button"
            variant="ghost"
            size="sm"
            className="danger text-xs"
            disabled={busy}
            onClick={() => onDeletePlan(plan)}
          >
            <Trash2 aria-hidden="true" />
            Delete planned session
          </AppButton>
        </div>
      )}
    </>
  );
}
