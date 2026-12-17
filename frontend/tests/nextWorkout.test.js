import test from 'node:test';
import assert from 'node:assert/strict';
import { nextWorkout } from '../src/features/dashboard/nextWorkout.js';
test('home chooses next upcoming workout and prioritizes an unfinished workout', () => {
  const sessions = [
    { id: 1, date: '2026-11-25', status: 'planned' },
    { id: 2, date: '2026-11-26', status: 'completed' },
    { id: 3, date: '2026-11-27', status: 'planned' },
    { id: 4, date: '2026-11-26', status: 'planned' },
  ];
  assert.equal(nextWorkout(sessions, '2026-11-26').id, 4);
  assert.equal(
    nextWorkout([...sessions, { id: 5, date: '2026-11-24', status: 'in_progress' }], '2026-11-26')
      .id,
    5,
  );
  assert.equal(nextWorkout(sessions, '2026-11-28'), null);
  assert.equal(nextWorkout([], '2026-11-26'), null);
  assert.equal(sessions[0].id, 1);
});
