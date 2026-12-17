import { SessionEffort } from './SessionEffort.jsx';
import { RouteName } from './RouteName.jsx';
import { RouteTagPicker } from './RouteTagPicker.jsx';
import { sessionMinutes } from '../../lib/duration.js';
import { problemGrades, routeGrades, climbOutcomes } from './climbingLog.js';
import React, { useState } from 'react';
import { Plus, X } from 'lucide-react';
import { Button } from '../../components/ui/button.jsx';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '../../components/ui/dialog.jsx';
import { AppLabel, AppInput, AppSelect, AppAlert, AppTextarea } from '../../components/app-ui.jsx';
import { climbingLabel } from './ClimbingSession.jsx';

function focusHeading(event) {
  event.preventDefault();
  event.currentTarget.querySelector('h2')?.focus({ preventScroll: true });
}
export function ClimbingCompletion({
  session,
  busy,
  error,
  onClose,
  onComplete,
  onDelete,
  mode,
  previousList = [],
}) {
  const finish = mode === 'finish';
  const append = mode === 'add';
  const editing = mode === 'session';
  const previous = session.climbs || [];
  const bouldering = session.climbing_type === 'bouldering';
  const grades = bouldering ? problemGrades : routeGrades;
  const system = bouldering ? 'v' : 'yds';

  const [info, setInfo] = useState(() => ({
    effort: finish ? null : (session.effort ?? ''),
    notes: session.notes || '',
    actual_minutes:
      session.actual_minutes || (session.timer?.elapsed_ms ? sessionMinutes(session) : ''),
    name: session.name,
  }));

  function blank() {
    return { name: '', grade: '', grade_system: system, outcome: 'redpoint', tags: [] };
  }

  const [initialRows] = useState(() => {
    if (append) return [blank()];
    if (!previous.length) return editing || finish ? [] : [blank()];
    return previous.map((row) => ({
      ...row,
      grade_system: system,
      grade: row.grade_system === system ? row.grade : '',
      outcome: row.outcome === 'sent' ? 'redpoint' : row.outcome,
    }));
  });
  const [rows, setRows] = useState(initialRows);

  function patch(index, changes) {
    setRows((items) => items.map((row, i) => (i === index ? { ...row, ...changes } : row)));
  }

  // Adding a climb submits the entire log. Only the finish dialog also supplies a final effort rating.
  function submit(event) {
    event.preventDefault();
    if (append) return onComplete([...previous, ...rows]);
    if (finish) return onComplete(rows, { effort: info.effort });
    if (!editing) return onComplete(rows);

    // Leave the existing log alone when only session details changed.
    const changedClimbs = rows === initialRows ? undefined : rows;
    onComplete(changedClimbs, {
      ...info,
      name: info.name.trim(),
      effort: Number(info.effort),
      actual_minutes: Number(info.actual_minutes),
    });
  }

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !busy) onClose();
      }}
    >
      <DialogContent
        onOpenAutoFocus={focusHeading}
        className="climb-form sm:max-w-xl max-h-[90dvh] overflow-y-auto"
        aria-describedby="climbing-completion-description"
      >
        <DialogHeader>
          <DialogTitle tabIndex={-1}>
            {editing
              ? 'Edit climbing session'
              : finish
                ? 'Finish activity'
                : bouldering
                  ? 'Problems & grades'
                  : 'Routes & grades'}
          </DialogTitle>
          <DialogDescription id="climbing-completion-description">
            {climbingLabel(session)}
          </DialogDescription>
        </DialogHeader>
        {error && <AppAlert>{error}</AppAlert>}
        <form className="space-y-3" onSubmit={submit}>
          <fieldset disabled={busy} className="space-y-3">
            {finish && (
              <>
                <SessionEffort
                  value={info.effort}
                  onChange={(effort) => setInfo({ ...info, effort })}
                />
              </>
            )}
            {editing && (
              <>
                <AppLabel>
                  Session name
                  <AppInput
                    required
                    maxLength={120}
                    value={info.name}
                    onChange={(event) => setInfo({ ...info, name: event.target.value })}
                  />
                </AppLabel>
                <div className="grid grid-cols-2 gap-2">
                  <AppLabel>
                    RPE (1–10)
                    <AppInput
                      required
                      type="number"
                      min="1"
                      max="10"
                      value={info.effort}
                      onChange={(event) => setInfo({ ...info, effort: event.target.value })}
                    />
                  </AppLabel>
                  <AppLabel>
                    Actual minutes
                    <AppInput
                      required
                      type="number"
                      min="1"
                      max="1440"
                      value={info.actual_minutes}
                      onChange={(event) => setInfo({ ...info, actual_minutes: event.target.value })}
                    />
                  </AppLabel>
                </div>
                <AppLabel>
                  Notes
                  <AppTextarea
                    value={info.notes}
                    onChange={(event) => setInfo({ ...info, notes: event.target.value })}
                  />
                </AppLabel>
              </>
            )}
            {append && session.load_previous && (
              <div className="space-y-1">
                <AppLabel>
                  Previous {bouldering ? 'problems' : 'routes'}
                  {session.scope_name ? ' · ' + session.scope_name : ''}
                  <AppSelect
                    value=""
                    disabled={!previousList.length || rows.length + previous.length >= 200}
                    onChange={(e) => {
                      const item = previousList[Number(e.target.value)];
                      setRows((items) => [
                        ...items.filter((row) => row.name || row.grade || row.tags?.length),
                        { ...blank(), ...item, outcome: 'attempted' },
                      ]);
                    }}
                  >
                    <option disabled value="">
                      {previousList.length ? 'Select to log' : 'No matching climbs yet'}
                    </option>
                    {previousList.map((item, i) => (
                      <option key={i} value={i}>
                        {item.name} · {item.grade}
                      </option>
                    ))}
                  </AppSelect>
                </AppLabel>
              </div>
            )}
            {rows.map((row, i) => (
              <div key={i} className="rounded border p-3 space-y-3">
                <div className="flex items-start gap-2">
                  <RouteName
                    sessionId={session.id}
                    label={bouldering ? 'Problem' : 'Route'}
                    value={row.name || ''}
                    onChange={(name) => patch(i, { name })}
                    onSelect={(match) => patch(i, match)}
                  />
                  <Button
                    type="button"
                    size="icon"
                    variant="ghost"
                    aria-label={`Remove climb ${i + 1}`}
                    onClick={() => setRows((items) => items.filter((_, j) => j !== i))}
                  >
                    <X />
                  </Button>
                </div>
                <div>
                  <AppLabel>
                    {bouldering ? 'V grade' : 'YDS grade'}
                    <AppSelect
                      required={!editing || rows !== initialRows}
                      value={row.grade}
                      onChange={(e) => patch(i, { grade: e.target.value })}
                    >
                      <option value="" disabled>
                        Select grade
                      </option>
                      {row.grade && !grades.includes(row.grade) && (
                        <option value={row.grade}>{row.grade}</option>
                      )}
                      {grades.map((grade) => (
                        <option key={grade} value={grade}>
                          {grade}
                        </option>
                      ))}
                    </AppSelect>
                  </AppLabel>
                </div>
                <div
                  role="group"
                  aria-label={`Outcome for climb ${i + 1}`}
                  className="grid grid-cols-4 gap-1"
                >
                  {Object.entries(climbOutcomes).map(([value, label]) => (
                    <Button
                      key={value}
                      type="button"
                      size="sm"
                      variant={row.outcome === value ? 'default' : 'outline'}
                      aria-pressed={row.outcome === value}
                      className="px-1 text-xs"
                      onClick={() => patch(i, { outcome: value })}
                    >
                      {label}
                    </Button>
                  ))}
                </div>
                <RouteTagPicker
                  tags={row.tags || []}
                  onChange={(tags) => patch(i, { tags })}
                  disabled={busy}
                  climbNumber={i + 1}
                />
              </div>
            ))}
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={rows.length + (append ? previous.length : 0) >= 200}
              onClick={() => setRows((items) => [...items, blank()])}
            >
              <Plus />
              Add climb
            </Button>
            <div className="flex flex-wrap gap-2">
              <Button
                type="submit"
                disabled={
                  (finish && !info.effort) ||
                  (append && !rows.length) ||
                  (editing && !info.name.trim())
                }
              >
                {finish ? 'Finish activity' : append ? 'Save climbs' : 'Save changes'}
              </Button>
              {onDelete && (
                <Button
                  type="button"
                  variant="ghost"
                  className="text-destructive"
                  onClick={onDelete}
                >
                  Delete session
                </Button>
              )}
              <Button type="button" variant="ghost" onClick={onClose}>
                Back
              </Button>
            </div>
          </fieldset>
        </form>
      </DialogContent>
    </Dialog>
  );
}
