import test from 'node:test';
import assert from 'node:assert/strict';
import { dashboardRange, periodSessions } from '../src/features/dashboard/dashboardData.js';

test('dashboard periods span month/year boundaries and include both boundary dates', () => {
  assert.equal(dashboardRange({ period: 'week' }, '2027-01-03').start, '2026-12-28');
  assert.equal(dashboardRange({ period: '28days' }, '2027-01-03').start, '2026-12-07');
  assert.equal(dashboardRange({ period: 'month' }, '2027-01-03').start, '2027-01-01');
  const range = dashboardRange(
    { period: 'custom', start: '2026-12-01', end: '2026-12-09' },
    '2026-12-09',
  );
  const rows = [
    { id: 1, date: '2026-12-01', status: 'completed' },
    { id: 2, date: '2026-12-09', status: 'completed' },
    { id: 3, date: '2026-12-10', status: 'completed' },
    { id: 4, date: '2026-12-09', status: 'planned' },
  ];
  assert.deepEqual(
    periodSessions(rows, range).map((s) => s.id),
    [1, 2],
  );
  assert.deepEqual(
    periodSessions(rows, dashboardRange({ period: 'all' }, '2026-12-09')).map((s) => s.id),
    [1, 2],
  );
});

import { normalizeDashboard } from '../src/features/dashboard/dashboardData.js';
test('legacy summary becomes three independent indicators without losing chart layout or periods', () => {
  const old = {
    order: ['next', 'upcoming', 'progress', 'summary', 'goal', 'prs', 'history'],
    visible: ['summary', 'history'],
    layout: ['chart:a', 'summary', 'history'],
    charts: [{ id: 'a' }],
    widths: { summary: 'full' },
    widgetPeriods: { summary: { period: 'month', start: null, end: null } },
  };
  const migrated = normalizeDashboard(old);
  assert.deepEqual(migrated.visible, ['sessions', 'time', 'rpe', 'history']);
  assert.deepEqual(migrated.layout, ['chart:a', 'sessions', 'time', 'rpe', 'history']);
  assert.equal(migrated.widths.sessions, 'third');
  assert.equal(migrated.widgetPeriods.rpe.period, 'month');
  assert.deepEqual(old.visible, ['summary', 'history']);
  assert.deepEqual(normalizeDashboard(migrated), migrated);
  assert.deepEqual(normalizeDashboard({ ...old, visible: ['history'] }).visible, ['history']);
});

test('named reporting ranges use correct calendar boundaries', () => {
  assert.deepEqual(dashboardRange({ period: 'lastweek' }, '2027-01-03'), {
    start: '2026-12-21',
    end: '2026-12-27',
    label: 'Last Week',
  });
  assert.deepEqual(dashboardRange({ period: 'lastweek' }, '2027-01-04'), {
    start: '2026-12-28',
    end: '2027-01-03',
    label: 'Last Week',
  });
  assert.deepEqual(dashboardRange({ period: 'year' }, '2026-12-11'), {
    start: '2026-01-01',
    end: '2026-12-11',
    label: 'This Year',
  });
  assert.equal(dashboardRange({ period: 'month' }, '2026-12-11').label, 'Month to Date');
  assert.equal(dashboardRange({ period: 'week' }, '2026-12-11').label, 'This Week');
  assert.equal(dashboardRange({ period: '28days' }, '2026-12-11').label, 'Last 28 Days');
});
