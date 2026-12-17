import { Switch } from '../../components/ui/switch.jsx';
import { ScopeFields } from '../sessions/ScopeFields.jsx';
import { cleanParams, scopeSummary } from '../sessions/climbingScopes.js';
import { activityTypes, activityLabel } from './activityTypes.js';
import {
  AppLabel,
  AppInput,
  AppTextarea,
  AppSelect,
  AppButton,
  Disclosure,
} from '../../components/app-ui.jsx';
import React, { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '../../components/ui/dialog.jsx';
import { ExerciseInfo } from './ExerciseInfo.jsx';
import {
  prescriptionFields,
  prescriptionFor,
  prescriptionSummary,
  withPrescription,
} from './prescription.js';
export function WorkoutDetails({
  exercise,
  editing,
  creating = false,
  owned,
  copy,
  onLibrarySave,
  onClose,
  onSave,
}) {
  const [shared, setShared] = useState((owned && exercise.record.is_shared) || false);
  const [saving, setSaving] = useState(false),
    [error, setError] = useState('');
  const library = creating || owned || copy;
  const [activity, setActivity] = useState(exercise.activity || 'unclassified');
  const climbing = library && ['bouldering', 'route_climbing'].includes(activity);
  const [scoped, setScoped] = useState(!!exercise.scoped);
  const [params, setParams] = useState(exercise.scope_params || {});
  const [prescription, setPrescription] = useState(() => prescriptionFor(exercise));
  const [name, setName] = useState(exercise.name);
  const [primaryKeys] = useState(() =>
    Object.keys(prescriptionFields).filter(
      (key) =>
        prescription[key] ||
        [
          'sets',
          'weight',
          'rest_seconds',
          prescription.hold_seconds ? 'hold_seconds' : 'reps',
        ].includes(key),
    ),
  );
  const field = ([key, label]) => (
    <AppLabel key={key}>
      {label}
      <AppInput
        maxLength={80}
        placeholder="—"
        value={prescription[key] ?? ''}
        onChange={(e) => setPrescription((p) => ({ ...p, [key]: e.target.value }))}
      />
    </AppLabel>
  );
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !saving) onClose();
      }}
    >
      <DialogContent
        className="sm:max-w-xl max-h-[90dvh] overflow-y-auto"
        aria-describedby={undefined}
      >
        <DialogHeader>
          <DialogTitle>
            {copy
              ? 'Copy from @' + exercise.record.creator
              : owned
                ? 'Edit library exercise'
                : creating
                  ? 'Create custom exercise'
                  : editing
                    ? 'Edit exercise'
                    : 'Exercise details'}
          </DialogTitle>
        </DialogHeader>
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (!editing || saving) return;
            const { scoped: oldScope, scope_params: oldParams, ...base } = exercise;
            const result = withPrescription(
              { ...base, name: name.trim(), activity },
              climbing
                ? {
                    duration_minutes: prescription.duration_minutes || '',
                    notes: scoped
                      ? scopeSummary(activity, cleanParams(params))
                      : prescription.notes || '',
                  }
                : prescription,
            );
            if (climbing) {
              result.scoped = scoped;
              if (scoped) result.scope_params = cleanParams(params);
            }
            const action = e.nativeEvent.submitter?.value || (library ? 'library' : 'apply');
            if (action === 'library' || (action === 'add' && creating)) {
              setSaving(true);
              try {
                await onLibrarySave(result, shared);
              } catch (err) {
                setError(err.message);
                setSaving(false);
                return;
              }
            }
            setSaving(true);
            try {
              await onSave(result, action);
            } catch (err) {
              setError(err.message);
              setSaving(false);
            }
          }}
        >
          {editing ? (
            <AppLabel>
              Exercise name
              <AppInput
                required
                maxLength={120}
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </AppLabel>
          ) : (
            <>
              <p className="eyebrow">{exercise.group}</p>
              <h3>{exercise.name}</h3>
              <p className="details-prescription">{prescriptionSummary(exercise)}</p>
            </>
          )}
          {editing ? (
            <AppLabel>
              Activity
              <AppSelect value={activity} onChange={(e) => setActivity(e.target.value)}>
                {Object.entries(activityTypes).map(([key, label]) => (
                  <option key={key} value={key}>
                    {label}
                  </option>
                ))}
              </AppSelect>
            </AppLabel>
          ) : (
            <p className="text-xs text-muted-foreground">{activityLabel(exercise.activity)}</p>
          )}
          {editing && climbing && (
            <div className="space-y-3 py-2">
              <label className="flex items-center gap-2 text-sm">
                <Switch checked={scoped} onCheckedChange={setScoped} />
                Use as a climbing scope
              </label>
              <AppLabel>
                Duration (min)
                <AppInput
                  type="number"
                  min="1"
                  max="1440"
                  value={prescription.duration_minutes ?? ''}
                  onChange={(e) =>
                    setPrescription({ ...prescription, duration_minutes: e.target.value })
                  }
                />
              </AppLabel>
              {scoped ? (
                <ScopeFields activity={activity} params={params} onChange={setParams} />
              ) : (
                <AppLabel>
                  Notes
                  <AppTextarea
                    maxLength={1000}
                    value={prescription.notes || ''}
                    onChange={(e) => setPrescription({ ...prescription, notes: e.target.value })}
                  />
                </AppLabel>
              )}
            </div>
          )}
          {editing && !climbing && (
            <fieldset className="space-y-3">
              <legend className="text-sm font-semibold">Prescription</legend>
              <div className="grid min-[420px]:grid-cols-2 gap-x-3 gap-y-1">
                {Object.entries(prescriptionFields)
                  .filter(([key]) => primaryKeys.includes(key))
                  .map(field)}
                <AppLabel>
                  Load unit
                  <AppSelect
                    value={prescription.unit || 'kg'}
                    onChange={(e) => setPrescription((p) => ({ ...p, unit: e.target.value }))}
                  >
                    <option value="kg">kg</option>
                    <option value="lb">lb</option>
                  </AppSelect>
                </AppLabel>
              </div>
              {primaryKeys.length < Object.keys(prescriptionFields).length && (
                <Disclosure>
                  <summary className="text-xs">More fields</summary>
                  <div className="grid grid-cols-2 gap-x-3 gap-y-1">
                    {Object.entries(prescriptionFields)
                      .filter(([key]) => !primaryKeys.includes(key))
                      .map(field)}
                  </div>
                </Disclosure>
              )}
              <AppLabel>
                Prescription notes
                <AppTextarea
                  maxLength={1000}
                  value={prescription.notes || ''}
                  onChange={(e) => setPrescription((p) => ({ ...p, notes: e.target.value }))}
                />
              </AppLabel>
            </fieldset>
          )}
          {!climbing && <ExerciseInfo exercise={exercise} />}
          {editing && onLibrarySave && (
            <label className="flex items-center gap-2 my-3 text-sm">
              <Switch
                checked={shared}
                disabled={saving}
                onCheckedChange={(value) => setShared(value === true)}
              />
              Share with all users when saved to library
            </label>
          )}
          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}
          <div className="details-actions flex-wrap">
            {editing ? (
              <>
                {!library && (
                  <AppButton type="submit" value="apply" disabled={saving || !name.trim()}>
                    Apply changes
                  </AppButton>
                )}
                {onLibrarySave && (
                  <AppButton type="submit" value="library" disabled={saving || !name.trim()}>
                    {saving
                      ? 'Saving…'
                      : owned
                        ? 'Save changes'
                        : copy
                          ? 'Save copy'
                          : 'Save to library'}
                  </AppButton>
                )}
                {creating && (
                  <AppButton type="submit" value="add" disabled={saving || !name.trim()}>
                    Save & add to workout
                  </AppButton>
                )}
              </>
            ) : (
              <AppButton type="button" onClick={onClose}>
                Close
              </AppButton>
            )}
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
