import { ClimbingPlanForm } from './ClimbingPlanForm.jsx';
import { recordedMs, splitTotal, reviewedTimes } from './exerciseTiming.js';
import { emptyTimer } from './workoutTimer.js';
import { ClimbingCompletion } from './ClimbingCompletion.jsx';
import { sessionDuration } from '../../lib/duration.js';
import React, { useState } from 'react';
import { AppButton, AppLabel, AppInput, AppTextarea } from '../../components/app-ui.jsx';
import { SessionExercises } from './SessionExercises.jsx';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '../../components/ui/dialog.jsx';
export function SessionInspect({
  session,
  onClose,
  initialWorkoutId,
  initialEditing = false,
  ...props
}) {
  const [focusedId, setFocusedId] = useState(initialWorkoutId);
  const focused = session.workouts?.find((block) => block.id === focusedId && !block.dropped);
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent className="sm:max-w-xl max-h-[90dvh] overflow-y-auto">
        <DialogHeader className="text-left pr-6">
          {focused && (
            <AppButton
              variant="link"
              className="h-auto justify-start p-0 text-xs"
              onClick={() => setFocusedId(null)}
            >
              ← Full session
            </AppButton>
          )}
          <DialogTitle className="break-words">{focused?.name || session.name}</DialogTitle>
          <DialogDescription>
            {session.date} ·{' '}
            {focused
              ? session.name
              : session.kind === 'climbing'
                ? 'Climbing'
                : session.exercises.length + ' exercises'}
          </DialogDescription>
        </DialogHeader>
        <SessionDetails
          key={session.id}
          session={session}
          initialEditing={initialEditing}
          focusedId={focused?.id}
          {...props}
        />
      </DialogContent>
    </Dialog>
  );
}

export function SessionDetails({
  session,
  onEditSession,
  onDeleteSession,
  initialEditing = false,
  focusedId,
  inlineDay = false,
  ...props
}) {
  const [editing, setEditing] = useState(initialEditing);
  const [saveError, setSaveError] = useState('');
  const splits = session.timer?.exercise_ms || {};
  const multiple = session.workouts?.length > 1;
  const deleteLabel = inlineDay && !multiple ? 'Delete workout' : 'Delete session';
  const names = new Map(
    (session.workouts || []).flatMap((block) => block.exercises.map((e) => [e.id, e.name])),
  );
  const focusedBlock = focusedId && session.workouts?.find((w) => w.id === focusedId);
  const visibleSplits = Object.entries(splits).filter(
    ([id]) => !focusedBlock || focusedBlock.exercises.some((e) => String(e.id) === id),
  );
  const valid = reviewedTimes(session);
  const completed = session.status === 'completed';
  async function save(changes) {
    setSaveError('');
    if (await onEditSession(session, changes)) setEditing(false);
    else setSaveError('Could not save. Check the session details and try again.');
  }
  if (editing && session.status === 'planned' && session.kind === 'climbing' && onEditSession) {
    return (
      <div className="space-y-2">
        {saveError && <p role="alert">{saveError}</p>}
        <ClimbingPlanForm session={session} onSaved={save} />
        <AppButton variant="ghost" disabled={props.busy} onClick={() => setEditing(false)}>
          Cancel
        </AppButton>
        {onDeleteSession && (
          <AppButton variant="ghost" disabled={props.busy} onClick={() => onDeleteSession(session)}>
            {deleteLabel}
          </AppButton>
        )}
      </div>
    );
  }
  if (editing && completed && session.kind === 'climbing' && onEditSession) {
    return (
      <ClimbingCompletion
        mode="session"
        session={session}
        busy={props.busy}
        error={saveError}
        onClose={() => setEditing(false)}
        onComplete={(climbs, info) => save({ ...info, climbs })}
        onDelete={onDeleteSession && (() => onDeleteSession(session))}
      />
    );
  }
  const canEdit =
    onEditSession ||
    onDeleteSession ||
    (session.kind !== 'climbing' && (props.onWorkouts || props.onDelete || props.onReorder));
  return (
    <>
      {(canEdit || props.onStart) && (
        <div className="mb-2 flex justify-end gap-2">
          {canEdit && (
            <AppButton
              type="button"
              disabled={props.busy}
              onClick={() => setEditing((value) => !value)}
            >
              {editing ? 'Done editing' : 'Edit'}
            </AppButton>
          )}
          {!editing && props.onStart && (
            <AppButton
              type="button"
              className="primary"
              disabled={
                props.busy ||
                (session.kind !== 'climbing' &&
                  session.status === 'planned' &&
                  !session.exercises.length)
              }
              onClick={props.onStart}
            >
              {session.status === 'in_progress' ? 'Resume' : 'Begin'}
            </AppButton>
          )}
        </div>
      )}
      {completed &&
        session.kind !== 'climbing' &&
        (editing && onEditSession ? (
          <form
            className="space-y-3"
            onSubmit={(event) => {
              event.preventDefault();
              const data = new FormData(event.currentTarget);
              const edits = { effort: Number(data.get('effort')), notes: data.get('notes') };
              const exercise_ms = { ...splits };
              let changed = false;
              for (const [id, ms] of visibleSplits) {
                const value = data.get('split-' + id);
                if (value !== null && value !== String(Number((ms / 60000).toFixed(2)))) {
                  exercise_ms[id] = Math.round(Number(value) * 60000);
                  changed = true;
                }
              }
              if (changed) {
                if (splitTotal(exercise_ms) > recordedMs(session)) {
                  setSaveError('Exercise times exceed the recorded session duration.');
                  return;
                }
                edits.timer = {
                  ...emptyTimer(),
                  ...session.timer,
                  exercise_ms,
                  exercise_id: null,
                  exercise_anchor_ms: recordedMs(session),
                  updated_at: Date.now(),
                };
              }
              save(edits);
            }}
          >
            <AppLabel>
              Session RPE (1–10)
              <AppInput
                name="effort"
                type="number"
                min="1"
                max="10"
                required
                defaultValue={session.effort}
              />
            </AppLabel>
            <AppLabel>
              Notes
              <AppTextarea name="notes" defaultValue={session.notes} />
            </AppLabel>
            {visibleSplits.length > 0 && (
              <details open={splitTotal(splits) > recordedMs(session)}>
                <summary className="cursor-pointer text-sm font-medium">
                  Exercise minutes · {sessionDuration(session)} total
                </summary>
                <div className="mt-2 space-y-2">
                  {visibleSplits.map(([id, ms]) => (
                    <AppLabel key={id} className="grid grid-cols-[1fr_6rem] items-center">
                      <span>
                        {names.get(id) || 'Removed exercise'}
                        {ms > 0 && valid[id] == null && (
                          <small className="block text-destructive">Review time</small>
                        )}
                      </span>
                      <AppInput
                        type="number"
                        min="0"
                        step="any"
                        required
                        name={'split-' + id}
                        defaultValue={Number((ms / 60000).toFixed(2))}
                      />
                    </AppLabel>
                  ))}
                </div>
              </details>
            )}
            {saveError && <p role="alert">{saveError}</p>}
            <AppButton disabled={props.busy}>Save changes</AppButton>
          </form>
        ) : (
          <div className="text-sm">
            {!inlineDay && (
              <p>
                {sessionDuration(session)} · RPE {session.effort ?? '—'}
              </p>
            )}
            <p className="whitespace-pre-wrap">{session.notes}</p>
          </div>
        ))}
      {!focusedId && editing && session.status !== 'completed' && onEditSession && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const data = new FormData(e.currentTarget);
            onEditSession(session, {
              name: data.get('name').trim(),
              date: data.get('date'),
              ...(session.kind === 'climbing' && !session.unplanned
                ? { minutes: Number(data.get('hours')) * 60 + Number(data.get('minutes')) }
                : {}),
            });
          }}
        >
          <div className="form-row">
            <AppLabel>
              {inlineDay ? 'Plan name' : 'Session name'}
              <AppInput
                name="name"
                required
                maxLength={120}
                disabled={props.busy}
                defaultValue={session.name}
              />
            </AppLabel>
            <AppLabel>
              Date
              <AppInput
                name="date"
                type="date"
                required
                disabled={props.busy}
                defaultValue={session.date}
              />
            </AppLabel>
          </div>
          {session.kind === 'climbing' && !session.unplanned && (
            <div className="form-row">
              <AppLabel>
                Hours
                <AppInput
                  name="hours"
                  required
                  type="number"
                  min="0"
                  max="24"
                  disabled={props.busy}
                  defaultValue={Math.floor(session.minutes / 60)}
                />
              </AppLabel>
              <AppLabel>
                Minutes
                <AppInput
                  name="minutes"
                  required
                  type="number"
                  min="0"
                  max="59"
                  disabled={props.busy}
                  defaultValue={session.minutes % 60}
                />
              </AppLabel>
            </div>
          )}
          <AppButton disabled={props.busy}>{inlineDay ? 'Save changes' : 'Save session'}</AppButton>
        </form>
      )}
      <SessionExercises
        compact={inlineDay}
        focusedId={focusedId}
        session={session}
        {...props}
        readOnly={!editing}
      />
      {session.kind === 'climbing' && session.status === 'completed' && props.onBegin && (
        <AppButton disabled={props.busy} onClick={() => props.onBegin(session)}>
          Log climbs
        </AppButton>
      )}
      {!focusedId && editing && onDeleteSession && (
        <AppButton
          className="text-button danger"
          disabled={props.busy}
          onClick={() => onDeleteSession(session)}
        >
          {deleteLabel}
        </AppButton>
      )}
    </>
  );
}
