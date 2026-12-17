import test from 'node:test';
import assert from 'node:assert/strict';
import {
  activityChanges,
  applyChartChanges,
  canSaveWidget,
  chartGroupOptions,
  metricChanges,
} from '../src/features/dashboard/settings/widgetRules.js';

const chart = {
  metric: 'time',
  title: 'Training time',
  group: 'scope',
  type: 'pie',
  discipline: 'bouldering',
  medium: 'board',
  board: 'kilter',
  scope: 'open',
};
const dateRange = { period: 'week' };

test('finger strength clears climbing filters, uses a time interval and replaces pie charts', () => {
  const updated = applyChartChanges(chart, metricChanges(chart, 'finger_strength'));
  assert.equal(updated.title, 'Finger strength');
  assert.equal(updated.type, 'bar');
  assert.equal(updated.group, 'week');
  for (const field of ['discipline', 'medium', 'board', 'scope'])
    assert.equal(updated[field], undefined);
  assert.equal(chart.board, 'kilter');
});

test('custom titles and compatible intervals survive a metric change', () => {
  const custom = { ...chart, title: 'Weekly volume', group: 'month' };
  const updated = applyChartChanges(custom, metricChanges(custom, 'rpe'));
  assert.equal(updated.title, custom.title);
  assert.equal(updated.group, 'month');
  assert.deepEqual(Object.keys(chartGroupOptions(updated)), ['day', 'week', 'month']);
});

test('specific climbing types and scope grouping are mutually exclusive', () => {
  const specific = applyChartChanges(chart, activityChanges(chart, 'specificTypes'));
  assert.equal(specific.group, 'activity');
  assert.ok(specific.climbingActivities.length);
  assert.equal(specific.board, undefined);
  const scoped = applyChartChanges(specific, { group: 'scope' });
  assert.equal(scoped.discipline, 'all');
  assert.equal(scoped.climbingActivities, undefined);
  assert.equal(chartGroupOptions(scoped).exercise, undefined);
});

test('custom dates must be complete and ordered for widgets with a date range', () => {
  const custom = { period: 'custom', start: '2026-02-01' };
  const valid = (end) => canSaveWidget({ widgetKey: 'time', dateRange: { ...custom, end } });
  assert.equal(valid(null), false);
  assert.equal(valid('2026-01-01'), false);
  assert.equal(valid(custom.start), true);
  assert.equal(canSaveWidget({ widgetKey: 'goal', dateRange: custom }), true);
});

test('record widgets require a column and an activity', () => {
  const records = {
    widgetKey: 'prs',
    selectedRecordFields: ['grade'],
    selectedRecordActivities: ['kilter'],
  };
  assert.equal(canSaveWidget(records), true);
  assert.equal(canSaveWidget({ ...records, selectedRecordFields: [] }), false);
  assert.equal(canSaveWidget({ ...records, selectedRecordActivities: [] }), false);
});

test('assessment settings validate the chart title, grip and edge size', () => {
  const valid = (changes) =>
    canSaveWidget({ dateRange, chart: { metric: 'finger_strength', title: 'Force', ...changes } });
  assert.equal(valid({}), true);
  assert.equal(valid({ title: ' ' }), false);
  assert.equal(valid({ grip: ' ' }), false);
  assert.equal(valid({ edge_mm: '0' }), false);
});
