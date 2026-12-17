import { Segments } from './Segments.jsx';
import {
  chartLabels,
  metrics,
  groups,
  intervals,
  hands,
  disciplines,
  media,
  boardOptions,
  scopeOptions,
} from './chartLabels.js';
import React from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '../../components/ui/dialog.jsx';
import { Button } from '../../components/ui/button.jsx';
import { Switch } from '../../components/ui/switch.jsx';
import { AppLabel, AppInput, AppSelect, AppAlert } from '../../components/app-ui.jsx';
import { dashboardPeriods, dashboardSections } from './dashboardData.js';
import { activityGroups, climbingActivities, recordFields } from './climbingRecords.js';

const types = { bar: 'Bar', line: 'Line', pie: 'Pie' };
const allActivities = Object.keys(climbingActivities);
const pair = 'grid grid-cols-1 min-[440px]:grid-cols-2 gap-3';

function Section({ title, children }) {
  return (
    <section className="space-y-3 py-4">
      <h3 className="text-sm font-semibold">{title}</h3>
      {children}
    </section>
  );
}
function Select({ label, value, options, onChange }) {
  return (
    <AppLabel className="min-w-0">
      {label}
      <AppSelect value={value} onChange={(event) => onChange(event.target.value)}>
        {Object.entries(options).map(([id, text]) => (
          <option key={id} value={id}>
            {text}
          </option>
        ))}
      </AppSelect>
    </AppLabel>
  );
}
function Options({ options, selected, onChange }) {
  return (
    <div className="grid min-[420px]:grid-cols-2 gap-x-3 gap-y-1">
      {Object.entries(options).map(([key, text]) => (
        <label key={key} className="flex min-h-8 cursor-pointer items-center gap-2 text-sm">
          <Switch
            checked={selected.includes(key)}
            onCheckedChange={(checked) =>
              onChange(checked ? [...selected, key] : selected.filter((item) => item !== key))
            }
          />
          {text}
        </label>
      ))}
    </div>
  );
}
function Activities({ selected, onChange }) {
  return (
    <div className="rounded-md border p-3">
      <div className="flex items-center justify-between">
        <span className="text-xs text-muted-foreground">
          {selected.length} of {allActivities.length} selected
        </span>
        <div>
          <Button size="xs" variant="ghost" onClick={() => onChange(allActivities)}>
            Select all
          </Button>
          <Button size="xs" variant="ghost" onClick={() => onChange([])}>
            Clear
          </Button>
        </div>
      </div>
      {Object.entries(activityGroups).map(([name, options]) => (
        <fieldset key={name} className="mt-2 min-w-0">
          <legend className="text-xs font-semibold text-muted-foreground">{name}</legend>
          <Options options={options} selected={selected} onChange={onChange} />
        </fieldset>
      ))}
      {!selected.length && (
        <p className="text-xs text-destructive">Select at least one activity.</p>
      )}
    </div>
  );
}

export function WidgetSettings({
  widget,
  chart,
  sessions = [],
  draft,
  setDraft,
  period,
  patchPeriod,
  width,
  patchChart,
  onSave,
  onCancel,
  onRemove,
  saving,
  error,
}) {
  const prs = widget === 'prs',
    finger = chart?.metric === 'finger_strength';
  const hasPeriod = chart || ['sessions', 'time', 'rpe', 'history'].includes(widget);
  const activities = prs ? (draft.prActivities ?? allActivities) : chart?.climbingActivities;
  const fields = draft.prFields ?? Object.keys(recordFields);
  const update = (changes) => setDraft((current) => ({ ...current, ...changes }));
  const labels = chart && chartLabels(chart, sessions);
  const discipline = chart?.discipline || (chart?.group === 'scope' ? 'all' : '');
  const climbingOnly = !!(discipline || activities);
  const scopeChoices = scopeOptions(
    sessions,
    chart?.medium === 'board' ? 'bouldering' : discipline,
  );
  const resetFilters = {
    scope: undefined,
    medium: undefined,
    board: undefined,
    discipline: undefined,
    climbingActivities: undefined,
  };
  const change = (changes) => {
    const next = { ...chart, ...changes };
    if (next.group === 'scope') {
      changes.discipline = next.discipline || 'all';
      changes.climbingActivities = undefined;
    } else if ((next.climbingActivities || next.discipline) && !intervals[next.group])
      changes.group = 'activity';
    patchChart(chart.id, changes);
  };
  function changeActivity(value) {
    const group =
      chart.group === 'scope' && (!value || value === 'legacy') ? 'activity' : chart.group;
    change({
      ...resetFilters,
      group,
      ...(value === 'legacy'
        ? { climbingActivities: allActivities }
        : { discipline: value || undefined }),
    });
  }
  const invalidDates =
    hasPeriod &&
    period.period === 'custom' &&
    (!period.start || !period.end || period.start > period.end);
  const invalid =
    invalidDates ||
    (!finger && activities?.length === 0) ||
    (prs && !fields.length) ||
    (chart && !chart.title.trim()) ||
    (finger && (!(Number(chart.edge_mm ?? 20) >= 0.1) || !(chart.grip ?? 'Half crimp').trim()));
  function changeMetric(metric) {
    const flexible = ['time', 'count'].includes(metric);
    const group = flexible
      ? ['time', 'count'].includes(chart.metric)
        ? chart.group
        : 'workout'
      : Object.hasOwn(intervals, chart.group)
        ? chart.group
        : 'week';
    const autoTitle = chart.title === metrics[chart.metric];
    change({
      metric,
      group,
      ...(autoTitle ? { title: metrics[metric] } : {}),
      ...(['rpe', 'finger_strength'].includes(metric) && chart.type === 'pie'
        ? { type: 'bar' }
        : {}),
      ...(metric === 'finger_strength' ? resetFilters : {}),
    });
  }
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !saving) onCancel();
      }}
    >
      <DialogContent
        onOpenAutoFocus={(event) => {
          event.preventDefault();
          event.currentTarget.querySelector('h2')?.focus({ preventScroll: true });
        }}
        aria-describedby={undefined}
        className="widget-settings flex max-h-[90dvh] flex-col gap-0 overflow-hidden p-0"
      >
        <DialogHeader className="border-b px-5 py-4 text-left">
          <DialogTitle tabIndex={-1}>
            {chart ? 'Chart settings' : dashboardSections[widget] + ' settings'}
          </DialogTitle>
        </DialogHeader>
        <div className="min-h-0 divide-y overflow-y-auto px-5">
          {prs && (
            <>
              <Section title="Climbing PRs · columns">
                <Options
                  options={recordFields}
                  selected={fields}
                  onChange={(prFields) => update({ prFields })}
                />
                {!fields.length && (
                  <p className="text-xs text-destructive">Select at least one column.</p>
                )}
              </Section>
              <Section title="Climbing activities · rows">
                <Activities
                  selected={activities}
                  onChange={(prActivities) => update({ prActivities })}
                />
              </Section>
            </>
          )}
          {chart && (
            <Section title="What to show">
              <div aria-live="polite" className="rounded-md bg-muted p-3 text-xs leading-5">
                <strong>{labels.summary}</strong>
                <p>
                  {period.period === 'custom'
                    ? [period.start, period.end].join(' – ')
                    : dashboardPeriods[period.period]}{' '}
                  · {labels.detail}
                </p>
              </div>
              <div className={pair}>
                <Select
                  label="Metric"
                  value={chart.metric}
                  options={metrics}
                  onChange={changeMetric}
                />
                <Select
                  label="Group by"
                  value={activities && !intervals[chart.group] ? 'activity' : chart.group}
                  options={
                    ['time', 'count'].includes(chart.metric)
                      ? climbingOnly
                        ? { activity: 'Activity', scope: groups.scope, ...intervals }
                        : groups
                      : intervals
                  }
                  onChange={(group) => change({ group })}
                />
              </div>
            </Section>
          )}
          {chart && !finger && (
            <Section title="Filters">
              <div className={pair}>
                <Select
                  label="Activity"
                  value={activities ? 'legacy' : discipline}
                  options={{
                    '': 'All training',
                    ...disciplines,
                    legacy: 'Specific climbing types',
                  }}
                  onChange={changeActivity}
                />
                {discipline && (
                  <Select
                    label="Scope"
                    value={chart.scope || ''}
                    options={{ '': 'All scopes', ...scopeChoices }}
                    onChange={(scope) => change({ scope: scope || undefined })}
                  />
                )}
                {discipline && (
                  <Select
                    label="Medium"
                    value={chart.medium || ''}
                    options={{
                      '': 'All media',
                      ...(discipline === 'rope'
                        ? { indoor: media.indoor, outdoor: media.outdoor }
                        : media),
                    }}
                    onChange={(medium) =>
                      change({
                        medium: medium || undefined,
                        board: undefined,
                        ...(medium === 'board' && !scopeOptions(sessions, 'bouldering')[chart.scope]
                          ? { scope: undefined }
                          : {}),
                      })
                    }
                  />
                )}
                {chart.medium === 'board' && (
                  <Select
                    label="Board"
                    value={chart.board || ''}
                    options={{ '': 'All boards', ...boardOptions }}
                    onChange={(board) => change({ board: board || undefined })}
                  />
                )}
              </div>
              {activities && (
                <Activities
                  selected={activities}
                  onChange={(climbingActivities) => change({ climbingActivities })}
                />
              )}
            </Section>
          )}
          {finger && (
            <Section title="Assessment">
              <div className={pair}>
                <Select
                  label="Test"
                  value={chart.measurement || 'ten_second'}
                  options={{ peak_force: 'Peak force', ten_second: '10-second average' }}
                  onChange={(measurement) => change({ measurement })}
                />
                <Select
                  label="Values"
                  value={chart.strength_mode || 'force'}
                  options={{ force: 'Force', relative: 'Strength to weight' }}
                  onChange={(strength_mode) => change({ strength_mode })}
                />
                <AppLabel>
                  Grip
                  <AppInput
                    maxLength={80}
                    value={chart.grip ?? 'Half crimp'}
                    onChange={(event) => change({ grip: event.target.value })}
                  />
                </AppLabel>
                <AppLabel>
                  Edge (mm)
                  <AppInput
                    type="number"
                    min="0.1"
                    step="0.1"
                    value={chart.edge_mm ?? 20}
                    onChange={(event) => change({ edge_mm: event.target.value })}
                  />
                </AppLabel>
                <Select
                  label="Hands"
                  value={chart.hand_display || 'separate'}
                  options={hands}
                  onChange={(hand_display) => change({ hand_display })}
                />
                {chart.strength_mode !== 'relative' && (
                  <Select
                    label="Force unit"
                    value={chart.unit || 'kg'}
                    options={{ kg: 'kgf', lb: 'lbf' }}
                    onChange={(unit) => change({ unit })}
                  />
                )}
              </div>
            </Section>
          )}
          {hasPeriod && (
            <Section title="Date range">
              <Select
                label="Period"
                value={period.period}
                options={dashboardPeriods}
                onChange={(period) => patchPeriod(widget, { period })}
              />
              {period.period === 'custom' && (
                <div className={pair}>
                  <AppLabel>
                    From
                    <AppInput
                      type="date"
                      value={period.start || ''}
                      onChange={(event) => patchPeriod(widget, { start: event.target.value })}
                    />
                  </AppLabel>
                  <AppLabel>
                    Through
                    <AppInput
                      type="date"
                      min={period.start || undefined}
                      value={period.end || ''}
                      onChange={(event) => patchPeriod(widget, { end: event.target.value })}
                    />
                  </AppLabel>
                </div>
              )}
            </Section>
          )}
          <Section title="Appearance">
            {chart && (
              <div className={pair}>
                <AppLabel>
                  Chart title
                  <AppInput
                    maxLength={120}
                    value={chart.title}
                    onChange={(event) => change({ title: event.target.value })}
                  />
                </AppLabel>
                <Select
                  label="Chart type"
                  value={chart.type}
                  options={finger || chart.metric === 'rpe' ? { bar: 'Bar', line: 'Line' } : types}
                  onChange={(type) => change({ type })}
                />
              </div>
            )}
            <div className="min-w-0">
              <p className="mb-2 text-sm font-medium">Widget width</p>
              <Segments
                label="Widget width"
                value={width}
                options={{ full: 'Full width', half: 'Half width', third: 'One-third width' }}
                onChange={(size) => update({ widths: { ...draft.widths, [widget]: size } })}
              />
            </div>
          </Section>
        </div>
        {error && <AppAlert>{error}</AppAlert>}
        <div className="flex flex-wrap items-center gap-2 border-t px-4 py-3">
          {onRemove && (
            <Button
              size="sm"
              variant="ghost"
              className="mr-auto text-destructive"
              disabled={saving}
              onClick={onRemove}
            >
              Remove
            </Button>
          )}
          <Button size="sm" variant="outline" disabled={saving} onClick={onCancel}>
            Cancel
          </Button>
          <Button size="sm" disabled={saving || invalid} onClick={onSave}>
            {saving ? 'Saving…' : 'Save'}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
