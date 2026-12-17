import React, { useState } from 'react';
import { format, parseISO } from 'date-fns';
import { Calendar } from '../../components/ui/calendar.jsx';
import { Flag, Plus } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '../../components/ui/dialog.jsx';
import { Button } from '../../components/ui/button.jsx';
import { Switch } from '../../components/ui/switch.jsx';
import { AppAlert, AppInput, AppLabel } from '../../components/app-ui.jsx';
import { confirmAction } from '../../components/ConfirmHost.jsx';
import { api } from '../../lib/api.js';
import { goalDays } from '../dashboard/homeData.js';
import { goalDate, goalsOn, pickGoalDate } from './goals.js';

export function GoalDialog({ goal, onClose, onSaved }) {
  const [period, setPeriod] = useState(!!goal.performance_start);
  const [{ date, end, field }, setRange] = useState({
    date: goal.date,
    end: goal.performance_end >= goal.date ? goal.performance_end : '',
    field: 'date',
  });
  const [month, setMonth] = useState(() => parseISO(goal.date));
  const days = period && end ? goalDays(date, end) + 1 : 0;
  function focusDate(next) {
    setRange((range) => ({ ...range, field: next }));
    setMonth(parseISO(next === 'end' && end ? end : date));
  }
  function togglePeriod(enabled) {
    setPeriod(enabled);
    setRange((range) => ({
      ...range,
      field: enabled ? 'end' : 'date',
      end: range.end >= date ? range.end : '',
    }));
    setMonth(parseISO(enabled && end >= date ? end : date));
  }
  function selectDay(_, day) {
    setRange(pickGoalDate({ date, end, period, field }, format(day, 'yyyy-MM-dd')));
    setMonth(day);
  }
  const [busy, setBusy] = useState(false),
    [error, setError] = useState('');
  async function save(data) {
    if (!data && !(await confirmAction('Delete “' + goal.name + '” and its performance period?')))
      return;
    setBusy(true);
    setError('');
    try {
      const saved = await api(
        goal.id ? 'goals/' + goal.id + '/' : 'goals/',
        !data ? 'DELETE' : goal.id ? 'PUT' : 'POST',
        data,
      );
      onSaved(saved, goal.id);
    } catch (e) {
      setError(e.message);
      setBusy(false);
    }
  }
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !busy) onClose();
      }}
    >
      <DialogContent
        aria-describedby={undefined}
        className="widget-settings max-h-[94dvh] overflow-y-auto p-4 sm:max-w-sm"
        onOpenAutoFocus={(e) => {
          e.preventDefault();
          e.currentTarget.querySelector('h2')?.focus();
        }}
      >
        <DialogHeader>
          <DialogTitle tabIndex={-1}>{goal.id ? 'Edit goal' : 'Add goal'}</DialogTitle>
        </DialogHeader>
        <form
          className="min-w-0 space-y-3"
          onSubmit={(event) => {
            event.preventDefault();
            if (busy || (period && !end)) return;
            const name = new FormData(event.currentTarget).get('name').trim();
            if (!name) {
              setError('Enter a goal name.');
              return;
            }
            save({
              name,
              date,
              performance_start: period ? date : null,
              performance_end: period ? end : null,
            });
          }}
        >
          <AppLabel>
            Goal
            <AppInput defaultValue={goal.name || ''} name="name" required maxLength={120} />
          </AppLabel>
          <div className="flex items-center justify-between text-sm">
            <label className="flex items-center gap-2 font-medium">
              <Switch checked={period} onCheckedChange={togglePeriod} />
              Performance period
            </label>
            <span aria-live="polite" className="text-muted-foreground">
              {days > 0 && days + (days === 1 ? ' day' : ' days')}
            </span>
          </div>
          <div className="overflow-hidden rounded-lg border">
            <div className="flex border-b" aria-live="polite">
              {(period ? ['date', 'end'] : ['date']).map((key) => {
                const value = key === 'date' ? date : end;
                return (
                  <Button
                    key={key}
                    type="button"
                    variant="ghost"
                    aria-pressed={key === field}
                    onClick={() => focusDate(key)}
                    className="h-auto flex-1 flex-col items-start gap-0.5 rounded-none border-b-2 border-transparent px-2 py-2 aria-pressed:border-primary aria-pressed:bg-accent"
                  >
                    <span className="text-xs text-muted-foreground">
                      {key === 'date' ? (period ? 'Goal / start' : 'Goal date') : 'End'}
                    </span>
                    {value ? goalDate(value) : 'Select date'}
                  </Button>
                );
              })}
            </div>
            <Calendar
              mode={period ? 'range' : 'single'}
              weekStartsOn={1}
              month={month}
              onMonthChange={setMonth}
              captionLayout="dropdown"
              startMonth={new Date(Math.min(2000, month.getFullYear()), 0)}
              endMonth={new Date(Math.max(new Date().getFullYear() + 20, month.getFullYear()), 11)}
              selected={
                period
                  ? { from: parseISO(date), to: end ? parseISO(end) : undefined }
                  : parseISO(date)
              }
              onSelect={selectDay}
              className="w-full p-2 [--cell-size:2rem] [&_.rdp-day]:aspect-auto [&_.rdp-day_button]:h-9 [&_.rdp-day_button]:min-w-0 [&_.rdp-month]:gap-2 [&_.rdp-week]:mt-1"
            />
          </div>
          {error && <AppAlert>{error}</AppAlert>}
          <div className="flex flex-wrap justify-end gap-2">
            {goal.id && (
              <Button
                type="button"
                variant="ghost"
                className="mr-auto text-destructive"
                disabled={busy}
                onClick={() => save(null)}
              >
                Delete
              </Button>
            )}
            <Button type="button" variant="outline" disabled={busy} onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={busy || (period && !end)}>
              Save goal
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function GoalRow({ goal, onEdit, today }) {
  const days = today ? goalDays(today, goal.date) : null;
  return (
    <Button
      variant="ghost"
      className="flex h-auto w-full items-start justify-start gap-2 px-1 py-2 text-left whitespace-normal"
      onClick={() => onEdit(goal)}
    >
      <Flag className="mt-0.5 shrink-0 text-amber-700" aria-hidden="true" />
      <span className="min-w-0 flex-1 break-words">
        <strong>{goal.name}</strong>
        <span className="block text-xs font-normal text-muted-foreground">
          {'Goal · ' + goalDate(goal.date)}
        </span>
        {goal.performance_start && (
          <span className="block text-xs font-normal text-violet-700">
            Performance · {goalDate(goal.performance_start)} – {goalDate(goal.performance_end)}
          </span>
        )}
      </span>
      {days !== null && days >= 0 && (
        <strong className="text-xs">
          {days ? (days >= 7 ? Math.floor(days / 7) + 'w ' : '') + (days % 7) + 'd' : 'Today'}
        </strong>
      )}
    </Button>
  );
}

export function DayGoals({ goals, date, onEdit }) {
  return goalsOn(goals, date).map((goal) => <GoalRow key={goal.id} goal={goal} onEdit={onEdit} />);
}

export function GoalWidget({ goals, today, onEdit }) {
  const active = goals.filter((g) => g.date >= today || g.performance_end >= today);
  const past = goals.filter((g) => !active.includes(g)).reverse();
  const row = (g) => <GoalRow key={g.id} goal={g} today={today} onEdit={onEdit} />;
  return (
    <>
      <div className="home-card-line">
        <h2>Training goals</h2>
        <Button size="sm" variant="outline" onClick={() => onEdit({ date: today })}>
          <Plus />
          Add goal
        </Button>
      </div>
      <div className="max-h-64 divide-y overflow-auto">{active.map(row)}</div>
      {!active.length && <p className="py-2 text-sm text-muted-foreground">No upcoming goals.</p>}
      {!!past.length && (
        <details>
          <summary className="cursor-pointer py-2 text-xs font-medium">
            Past goals ({past.length})
          </summary>
          {past.map(row)}
        </details>
      )}
    </>
  );
}
