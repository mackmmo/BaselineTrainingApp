import test from 'node:test';
import assert from 'node:assert/strict';
import { reorderExercises } from '../src/features/workouts/reorderExercises.js';
test('reorder preserves configuration and supports both ends and duplicate names', () => {
  const a = { name: 'Hang', config: { weight: 10 } },
    b = { name: 'Hang', config: { weight: 20 } },
    c = { name: 'Row' };
  const list = [a, b, c];
  assert.deepEqual(reorderExercises(list, 0, 3), [b, c, a]);
  assert.deepEqual(reorderExercises(list, 2, 0), [c, a, b]);
  assert.deepEqual(reorderExercises(list, 0, 2), [b, a, c]);
  assert.equal(reorderExercises(list, 1, 2), list);
  assert.equal(reorderExercises(list, 0, -1), list);
  assert.equal(reorderExercises(list, 2, 4), list);
  assert.deepEqual(list, [a, b, c]);
});
