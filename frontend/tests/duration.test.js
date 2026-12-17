import test from 'node:test';
import assert from 'node:assert/strict';
import {
  formatDuration,
  plannedMinutes,
  dayDuration,
  weeklyShares,
  sessionMinutes,
} from '../src/lib/duration.js';
test('duration formatting handles hour boundaries and rounding', () => {
  assert.equal(formatDuration(45), '45m');
  assert.equal(formatDuration(120), '2h');
  assert.equal(formatDuration(135), '2h 15m');
  assert.equal(formatDuration(59.8), '1h');
  assert.equal(formatDuration(null), '0m');
});
test('planned minutes use climbing estimates and exclude dropped workouts', () => {
  assert.equal(plannedMinutes({ kind: 'climbing', minutes: 150 }), 150);
  assert.equal(
    plannedMinutes({
      minutes: 45,
      workouts: [{ minutes: 60 }, { minutes: 30 }, { minutes: 90, dropped: true }],
    }),
    90,
  );
  assert.equal(plannedMinutes({ minutes: 45 }), 45);
  assert.equal(plannedMinutes({ workouts: [] }), 0);
});

test('day total combines estimates and logged time once per session', () => {
  const plan = {
    status: 'planned',
    workouts: [
      { minutes: 15 },
      { minutes: 10 },
      { minutes: 45 },
      { minutes: 45 },
      { minutes: 30, dropped: true },
    ],
  };
  const logged = { status: 'completed', kind: 'climbing', minutes: 120, actual_minutes: 75 };
  assert.deepEqual(dayDuration([plan]), { label: 'Est. total', value: '1h 55m' });
  assert.deepEqual(dayDuration([plan, logged]), { label: 'Est. total', value: '3h 10m' });
  assert.deepEqual(dayDuration([logged]), { label: 'Logged total', value: '1h 15m' });
  assert.equal(dayDuration([]), null);
});

test('rings share the weekly total across completed and planned sessions', () => {
  const logged = sessionMinutes({ status: 'completed', minutes: 120, actual_minutes: 60 });
  const planned = sessionMinutes({ status: 'planned', kind: 'climbing', minutes: 180 });
  assert.deepEqual(weeklyShares([logged, 0, planned, 0, 0, 0, 0]), [0.25, 0, 0.75, 0, 0, 0, 0]);
  assert.deepEqual(weeklyShares([0, 0, 0, 0, 0, 0, 0]), [0, 0, 0, 0, 0, 0, 0]);
  assert.deepEqual(weeklyShares([0, 0, 0, 0, 0, 0, 45]), [0, 0, 0, 0, 0, 0, 1]);
});
