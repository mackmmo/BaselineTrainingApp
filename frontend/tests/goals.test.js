import test from 'node:test';
import assert from 'node:assert/strict';
import { goalMarkers, goalsOn, pickGoalDate } from '../src/features/calendar/goals.js';
import { overviewMonths } from '../src/features/calendar/cycleOverview.js';

test('selecting a period keeps the goal as its start and supports restarting earlier', () => {
  const range = { period: true, date: '2026-12-30', field: 'end', end: '' };
  const complete = pickGoalDate(range, '2027-01-02');
  assert.deepEqual(complete, { date: range.date, end: '2027-01-02', field: 'date' });
  assert.equal(pickGoalDate(range, range.date).end, range.date);
  assert.deepEqual(pickGoalDate(range, '2026-12-29'), {
    date: '2026-12-29',
    end: '',
    field: 'end',
  });
  assert.equal(pickGoalDate({ ...complete, period: true }, '2027-01-04').end, '');
});

test('the goal date shows both the target and the first day of performance', () => {
  const goal = {
    id: 1,
    name: 'Trip',
    date: '2027-01-08',
    performance_start: '2027-01-08',
    performance_end: '2027-01-10',
  };
  assert.deepEqual(goalsOn([goal], '2027-01-07'), []);
  assert.deepEqual(goalsOn([goal], goal.date), [goal]);
  assert.deepEqual(goalsOn([goal], goal.performance_end), [goal]);
  assert.deepEqual(
    goalMarkers([goal]).map((m) => m.start),
    [goal.date, goal.date],
  );
});

test('legacy goals retain their independent inclusive performance range until edited', () => {
  const goal = {
    id: 2,
    name: 'Trip',
    date: '2027-01-08',
    performance_start: '2026-12-24',
    performance_end: '2027-01-03',
  };
  const goals = [goal, { id: 3, date: '2027-01-08' }];
  for (const date of ['2026-12-24', '2027-01-01', '2027-01-03'])
    assert.deepEqual(goalsOn(goals, date), [goal]);
  assert.equal(goalsOn(goals, '2027-01-04').length, 0);
  assert.equal(goalsOn(goals, '2027-01-08').length, 2);
  const [dec, jan] = overviewMonths(new Date(2026, 11, 1), 'quarter', goalMarkers(goals));
  assert.deepEqual(
    dec.spans.map((s) => [s.from, s.to]),
    [[24, 31]],
  );
  assert.deepEqual(
    jan.spans.map((s) => [s.from, s.to]),
    [
      [8, 8],
      [1, 3],
      [8, 8],
    ],
  );
});
