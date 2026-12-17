import test from 'node:test';
import assert from 'node:assert/strict';
import { dropIndex } from '../src/lib/dragOrder.js';
import { moveItem } from '../src/features/calendar/dayOrder.js';

test('drag insertion handles both directions, row heights and list boundaries', () => {
  const mids = [20, 80, 150];
  assert.equal(dropIndex(mids, 200, 0), 2);
  assert.equal(dropIndex(mids, -10, 2), 0);
  assert.equal(dropIndex(mids, 80, 1), 1);
  assert.equal(dropIndex(mids, 100, 0), 1);
  assert.equal(dropIndex(mids, 50, 2), 1);
  assert.deepEqual(moveItem(['a', 'b', 'c'], 0, dropIndex(mids, 200, 0)), ['b', 'c', 'a']);
});
