import { test } from 'node:test';
import assert from 'node:assert/strict';
import { blocksOnDate, blockColor } from '../src/features/calendar/calendarBlocks.js';
test('inclusive block boundaries across month/year changes and overlapping single days', () => {
  const blocks = [
    { id: 1, start: '2026-12-28', end: '2027-01-03' },
    { id: 2, start: '2027-01-01', end: '2027-01-01' },
  ];
  assert.deepEqual(blocksOnDate(blocks, '2026-12-27'), []);
  assert.deepEqual(
    blocksOnDate(blocks, '2026-12-28').map((b) => b.id),
    [1],
  );
  assert.deepEqual(
    blocksOnDate(blocks, '2027-01-01').map((b) => b.id),
    [1, 2],
  );
  assert.deepEqual(
    blocksOnDate(blocks, '2027-01-03').map((b) => b.id),
    [1],
  );
  assert.deepEqual(blocksOnDate(blocks, '2027-01-04'), []);
  assert.equal(blockColor({}), '#687d52');
  assert.equal(blockColor({ color: '#ffffff' }), '#ffffff');
});
