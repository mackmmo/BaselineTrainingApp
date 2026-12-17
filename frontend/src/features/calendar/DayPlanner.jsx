import { plannedTraining } from './dayOrder.js';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '../../components/ui/dialog.jsx';
import { formatDuration } from '../../lib/duration.js';
import React, { useState } from 'react';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '../../components/ui/tabs.jsx';
import { AppButton, AppLabel, AppSelect, AppAlert } from '../../components/app-ui.jsx';
import { ClimbingPlanForm } from '../sessions/ClimbingPlanForm.jsx';
import { api } from '../../lib/api.js';

export function UnplannedSession({ date, workouts, onSaved, onNewWorkout, onClose }) {
  const [busy, setBusy] = useState(false);
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !busy) onClose();
      }}
    >
      <DialogContent
        className="climb-form max-h-[92dvh] overflow-y-auto"
        aria-describedby={undefined}
        onOpenAutoFocus={(e) => {
          e.preventDefault();
          e.currentTarget.querySelector('h2')?.focus();
        }}
      >
        <DialogHeader>
          <DialogTitle tabIndex={-1}>Unplanned session</DialogTitle>
        </DialogHeader>
        <DayPlanner
          immediate
          date={date}
          workouts={workouts}
          onSaved={onSaved}
          onNewWorkout={onNewWorkout}
          onBusy={setBusy}
        />
      </DialogContent>
    </Dialog>
  );
}

export function DayPlanner({
  date,
  cycleId,
  workouts,
  onSaved,
  onAssessment,
  onNewWorkout,
  sessions = [],
  completed = false,
  immediate = false,
  onBusy,
  initialScope = '',
}) {
  const locked = completed && !immediate;
  const target = immediate || locked ? null : plannedTraining(sessions, date);
  const [type, setType] = useState(initialScope ? 'climbing' : 'workout'),
    [workout, setWorkout] = useState('');
  const [busy, setBusy] = useState(false),
    [error, setError] = useState('');
  const available = immediate ? workouts.filter((w) => w.exercises?.length) : workouts;
  const selected = available.find((w) => String(w.id) === workout);
  function saving(value) {
    setBusy(value);
    onBusy?.(value);
  }
  if (locked)
    return (
      <p className="my-3 text-sm text-muted-foreground">
        Session completed. Choose another day to schedule an activity.
      </p>
    );
  return (
    <section className="my-3" aria-label={immediate ? 'Start a session' : 'Plan a session'}>
      <Tabs
        value={type}
        onValueChange={(value) => {
          if (busy) return;
          setType(value);
          setError('');
        }}
      >
        <TabsList className="w-full">
          <TabsTrigger value="workout">Workout</TabsTrigger>
          <TabsTrigger value="climbing">Climbing</TabsTrigger>
          {!immediate && <TabsTrigger value="assessment">Assessment</TabsTrigger>}
        </TabsList>
        <TabsContent value="workout">
          <form
            className="space-y-3"
            onSubmit={async (e) => {
              e.preventDefault();
              if (busy || !selected) return;
              saving(true);
              setError('');
              try {
                await onSaved(
                  target
                    ? await api(`sessions/${target.id}/workouts/`, 'POST', {
                        operation: 'add',
                        workout_id: Number(workout),
                      })
                    : await api('sessions/', 'POST', {
                        date,
                        workout_id: Number(workout),
                        ...(immediate ? { start_now: true } : {}),
                        cycle: cycleId ? Number(cycleId) : null,
                      }),
                );
              } catch (error) {
                setError(error.message);
              } finally {
                saving(false);
              }
            }}
          >
            <AppLabel>
              Saved workout
              <AppSelect
                required
                disabled={busy}
                value={workout}
                onChange={(e) => setWorkout(e.target.value)}
              >
                <option value="" disabled>
                  Select a workout
                </option>
                {available.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.name}
                  </option>
                ))}
              </AppSelect>
            </AppLabel>
            {immediate && selected && (
              <p className="text-sm text-muted-foreground">
                {formatDuration(selected.minutes)} · {selected.exercises.length}{' '}
                {selected.exercises.length === 1 ? 'exercise' : 'exercises'}
              </p>
            )}
            <div className="flex flex-wrap gap-2">
              <AppButton
                className={immediate ? 'primary' : ''}
                disabled={busy || !selected}
                type="submit"
              >
                {immediate ? 'Begin' : 'Add workout'}
              </AppButton>
              <AppButton type="button" variant="ghost" disabled={busy} onClick={onNewWorkout}>
                Create workout
              </AppButton>
            </div>
          </form>
        </TabsContent>
        <TabsContent value="climbing">
          <ClimbingPlanForm
            initialScope={initialScope}
            immediate={immediate}
            onBusy={saving}
            date={date}
            cycleId={cycleId}
            onSaved={onSaved}
          />
        </TabsContent>
        {!immediate && (
          <TabsContent value="assessment">
            <AppButton
              onClick={() =>
                onAssessment({ date, status: 'planned', cycle: cycleId ? Number(cycleId) : null })
              }
            >
              Schedule assessment
            </AppButton>
          </TabsContent>
        )}
      </Tabs>
      {error && <AppAlert>{error}</AppAlert>}
    </section>
  );
}
