import test from 'node:test';
import assert from 'node:assert/strict';
import { overviewMonths } from '../src/features/calendar/cycleOverview.js';
test('three months span years and clip inclusive cycle boundaries', () => {
  const [dec, jan, feb] = overviewMonths(new Date(2027, 11, 15), 'quarter', [
    { start: '2027-12-26', end: '2028-01-05' },
    { start: '2028-01-05', end: '2028-02-29' },
  ]);
  assert.equal(dec.start, '2027-12-01');
  assert.equal(jan.start, '2028-01-01');
  assert.equal(feb.count, 29);
  assert.deepEqual(
    dec.spans.map((s) => [s.from, s.to]),
    [[26, 31]],
  );
  assert.deepEqual(
    jan.spans.map((s) => [s.from, s.to]),
    [
      [1, 5],
      [5, 31],
    ],
  );
  assert.equal(feb.spans[0].to, 29);
});
test('year spans January through December and starts weeks on Monday', () => {
  const rows = overviewMonths(new Date(2026, 11, 31), 'year', []);
  assert.equal(rows.length, 12);
  assert.equal(rows[0].start, '2026-01-01');
  assert.equal(rows[11].start, '2026-12-01');
  assert.equal(rows[5].offset, 0);
});
