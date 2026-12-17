import test from 'node:test';
import assert from 'node:assert/strict';
import { sessionDuration } from '../src/lib/duration.js';
import { chartLabels, scopeOptions, chartQuery } from '../src/features/dashboard/chartLabels.js';

test('scope filters retain IDs while captions use human labels', () => {
  const sessions = [
    { climbing_scope: 'custom:5', scope_name: 'Roof', climbing_type: 'bouldering' },
  ];
  const chart = {
    title: 'Count',
    metric: 'count',
    group: 'scope',
    discipline: 'bouldering',
    scope: 'custom:5',
    medium: 'board',
    board: 'kilter',
  };
  const labels = chartLabels(chart, sessions);
  assert.equal(labels.title, 'Count by climbing scope');
  assert.equal(labels.detail, 'Bouldering · Roof · Kilter Board');
  assert.match(labels.summary, /activities/);
  assert.equal(scopeOptions(sessions, 'rope')['custom:5'], undefined);
  assert.equal(scopeOptions(sessions, 'bouldering').doubles, undefined);
  assert.equal(scopeOptions(sessions, 'rope')['wall-crawl'], 'Wall Crawl');
  assert.equal(scopeOptions(sessions, 'all').open, 'Open climbing');
  assert.deepEqual(JSON.parse(JSON.stringify(chartQuery(chart, { end: '2026-12-13' }))), {
    metric: 'count',
    group: 'scope',
    discipline: 'bouldering',
    scope: 'custom:5',
    medium: 'board',
    board: 'kilter',
    start: null,
    end: '2026-12-13',
  });
});
import { historyEntries } from '../src/features/dashboard/historyData.js';

test('schedule prioritizes logged minutes, then timer, then a marked estimate', () => {
  const s = { status: 'completed', minutes: 90, kind: 'climbing' };
  assert.equal(sessionDuration({ ...s, status: 'planned', actual_minutes: 50 }), '1h 30m');
  assert.equal(sessionDuration({ ...s, actual_minutes: 68 }), '1h 8m');
  assert.equal(sessionDuration({ ...s, timer: { elapsed_ms: 2040000 } }), '34m');
  assert.equal(sessionDuration(s), '1h 30m est.');
  assert.equal(sessionDuration({ ...s, minutes: 0 }), '—');
});
test('history filters reflect completed records and edits', () => {
  const board = {
    status: 'completed',
    kind: 'climbing',
    name: 'Board',
    actual_minutes: 72,
    effort: 7,
    climbs: [{ name: 'Line', grade: 'V4' }],
  };
  const sessions = [
    board,
    {
      status: 'completed',
      name: 'Training',
      workouts: [
        {
          name: 'Pulls',
          results: [{ done: true }, { done: false }],
          exercises: [{ name: 'A' }, { name: 'B' }],
        },
        { name: 'Skipped', dropped: true },
      ],
    },
    { status: 'planned' },
  ];
  assert.equal(historyEntries(sessions).length, 4);
  assert.deepEqual(
    historyEntries(sessions, 'exercises').map((x) => x.title),
    ['A'],
  );
  assert.deepEqual(
    historyEntries(sessions, 'workouts').map((x) => x.title),
    ['Pulls'],
  );
  assert.ok(historyEntries(sessions).every((row) => row.kind !== 'sessions'));
  assert.equal(historyEntries(sessions)[0].detail, '1h 12m · RPE 7');
  board.effort = 9;
  assert.match(historyEntries(sessions)[0].detail, /RPE 9/);
});
test('chart captions distinguish count units, hands and selected boards', () => {
  const chart = { title: 'Training time', group: 'exercise', metric: 'count' };
  assert.match(chartLabels(chart).summary, /exercises/);
  const board = chartLabels({ ...chart, climbingActivities: ['board:kilter'] });
  assert.match(board.detail, /Kilter/);
  assert.match(board.summary, /activities/);
  assert.equal(board.title, 'Count by climbing activity');
  const force = chartLabels({
    ...chart,
    metric: 'finger_strength',
    group: 'month',
    strength_mode: 'relative',
    hand_display: 'combined',
  });
  assert.match(force.summary, /% BW/);
  assert.match(force.detail, /Sum left/);
});
