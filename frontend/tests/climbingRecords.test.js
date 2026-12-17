import test from 'node:test';
import assert from 'node:assert/strict';
import { climbingRecords, gradeRank } from '../src/features/dashboard/climbingRecords.js';
const session = (id, location, type, climbs, extra = {}) => ({
  id,
  date: '2026-12-11',
  kind: 'climbing',
  status: 'completed',
  climbing_location: location,
  climbing_type: type,
  climbs,
  ...extra,
});
const climb = (grade, outcome = 'redpoint', grade_system = 'v') => ({
  grade,
  outcome,
  grade_system,
});
test('board sends are separate from the gym and each other', () => {
  const rows = climbingRecords(
    ['moon', 'kilter'].map((board_type, index) =>
      session(index, 'board', 'bouldering', [climb('V' + (index + 4))], { board_type }),
    ),
  );
  assert.equal(rows.find((row) => row.label === 'MoonBoard').records.send.grade, 'V4');
  assert.equal(rows.find((row) => row.label === 'Kilter Board').records.send.grade, 'V5');
  assert.deepEqual(rows[0].records, {});
});
test('grade ordering is numerical and supports V modifiers and YDS letters', () => {
  assert.ok(gradeRank('V10', 'v') > gradeRank('V9', 'v'));
  assert.ok(gradeRank('V4+', 'v') > gradeRank('V4', 'v'));
  assert.ok(gradeRank('VB', 'v') < gradeRank('V0', 'v'));
  assert.ok(gradeRank('5.10a', 'yds') > gradeRank('5.9', 'yds'));
  assert.ok(gradeRank('5.12d', 'yds') > gradeRank('5.12a', 'yds'));
  assert.equal(gradeRank('6c', 'french'), null);
});
test('records separate environments and disciplines and ignore attempts and incomplete sessions', () => {
  const rows = climbingRecords([
    session(1, 'indoor', 'bouldering', [
      climb('V9', 'flash'),
      climb('V10'),
      climb('V15', 'attempted'),
    ]),
    session(2, 'outdoor', 'bouldering', [climb('V7', 'onsight')]),
    session(3, 'indoor', 'rope', [climb('5.12a', 'flash', 'yds')]),
    session(4, 'outdoor', 'sport', [climb('5.13b', 'redpoint', 'yds')]),
    session(5, 'outdoor', 'trad', [climb('5.10c', 'sent', 'yds')]),
    session(6, 'indoor', 'bouldering', [climb('V17')], { status: 'planned' }),
    session(7, 'outdoor', 'sport', [climb('6c', 'sent', 'french')]),
  ]);
  assert.equal(rows[0].records.send.grade, 'V10');
  assert.equal(rows[0].records.flash.grade, 'V9');
  assert.equal(rows[0].records.onsight, undefined);
  assert.equal(rows[2].records.send.grade, 'V7');
  assert.equal(rows[2].records.onsight.grade, 'V7');
  assert.equal(rows[1].records.flash.grade, '5.12a');
  assert.equal(rows[3].records.send.grade, '5.13b');
  assert.equal(rows[4].records.send.grade, '5.10c');
});
test('ties retain the earliest achievement and empty categories remain available', () => {
  const rows = climbingRecords([
    session(1, 'outdoor', 'bouldering', [climb('V5')]),
    session(2, 'outdoor', 'bouldering', [climb('V5')], { date: '2026-11-01' }),
  ]);
  assert.equal(rows[2].records.send.sessionId, 2);
  assert.deepEqual(rows[0].records, {});
  assert.equal(climbingRecords([]).length, 9);
  const rowsForBoards = climbingRecords(
    [session(3, 'board', 'bouldering', [climb('V8')], { board_type: 'moon' })],
    ['board:tension', 'board:spray'],
  );
  assert.deepEqual(
    rowsForBoards.map((row) => row.label),
    ['Tension Board', 'Home Spray Wall'],
  );
});
