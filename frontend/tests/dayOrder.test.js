import test from 'node:test';
import assert from 'node:assert/strict';
import {dayActivities, moveItem} from '../src/features/calendar/dayOrder.js';

test('mixed day ordering keeps session and assessment IDs distinct and respects saved positions', () => {
  const sessions = [{id:1,date:'2026-12-09',position:2}, {id:2,date:'2026-12-10',position:0}];
  const assessments = [{id:1,date:'2026-12-09',position:1}];
  const rows = dayActivities(sessions, assessments, '2026-12-09');
  assert.deepEqual(rows.map(x => x.key), ['assessment-1','session-1']);
  assert.deepEqual(moveItem(rows, 1, 0).map(x => x.key), ['session-1','assessment-1']);
  assert.equal(rows[0].key, 'assessment-1');
  assert.deepEqual(moveItem(rows, 0, -1), rows);
});
