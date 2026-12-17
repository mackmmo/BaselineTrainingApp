import test from 'node:test';
import assert from 'node:assert/strict';
import {
  dayCompleted,
  plannedDay,
  scheduleItems,
  reorderedKeys,
  daySessions,
  dayActivities,
  moveItem,
  dayWorkouts,
  plannedTraining,
  shiftWeek,
  workoutRows,
} from '../src/features/calendar/dayOrder.js';

test('mixed day ordering keeps session and assessment IDs distinct and respects saved positions', () => {
  const sessions = [
    { id: 1, date: '2026-12-09', position: 2 },
    { id: 2, date: '2026-12-10', position: 0 },
  ];
  const assessments = [{ id: 1, date: '2026-12-09', position: 1 }];
  const rows = dayActivities(sessions, assessments, '2026-12-09');
  assert.deepEqual(
    rows.map((x) => x.key),
    ['assessment-1', 'session-1'],
  );
  assert.deepEqual(
    moveItem(rows, 1, 0).map((x) => x.key),
    ['session-1', 'assessment-1'],
  );
  assert.equal(rows[0].key, 'assessment-1');
  assert.deepEqual(moveItem(rows, 0, -1), rows);
});

test('week navigation keeps the weekday through month and year boundaries', () => {
  assert.equal(shiftWeek('2026-12-28', 1), '2027-01-04');
  assert.equal(shiftWeek('2027-01-04', -1), '2026-12-28');
});
test('adding a workout picks the first planned training record in day order', () => {
  const date = '2026-12-12';
  const rows = ['completed', 'in_progress', 'planned', 'planned', 'planned'].map((status, id) => ({
    date,
    id,
    status,
    position: id,
  }));
  rows[2].kind = 'climbing';
  rows[4].position = 1;
  assert.equal(plannedTraining(rows, date).id, 4);
  assert.equal(plannedTraining(rows.slice(0, 3), date), undefined);
  assert.equal(plannedTraining(rows, '2026-12-13'), undefined);
});
test('weekly workout rows keep their IDs and exclude dropped workouts', () => {
  const workouts = [
    { id: 1, name: 'Pulls' },
    { id: 2, dropped: true },
    { id: 3, name: 'Pulls' },
  ];
  assert.deepEqual(
    dayWorkouts({ workouts }).map((w) => w.id),
    [1, 3],
  );
  assert.equal(dayWorkouts({ kind: 'climbing', name: 'Limit', workouts: [] })[0].name, 'Limit');
});

test('one day numbers workouts across stored records without counting tests or dropped blocks', () => {
  const date = '2026-12-12';
  const training = {
    date,
    id: 1,
    status: 'completed',
    actual_minutes: 20,
    timer: { elapsed_ms: 1200000, exercise_ms: { a: 900000, b: 300000 } },
    workouts: [
      { id: 1, name: 'Block Pulls', exercises: [{ id: 'a' }] },
      { id: 2, dropped: true },
      { id: 3, name: 'Power', exercises: [{ id: 'b' }] },
    ],
  };
  const climb = {
    date,
    id: 2,
    kind: 'climbing',
    status: 'completed',
    name: 'TB2',
    actual_minutes: 142,
  };
  const rows = workoutRows(daySessions([climb, training], date));
  assert.deepEqual(
    rows.map((r) => [r.number, r.workout.name, r.duration, r.exerciseCount]),
    [
      [1, 'Block Pulls', '15m', 1],
      [2, 'Power', '5m', 1],
      [3, 'TB2', '2h 22m', null],
    ],
  );
  assert.deepEqual(
    rows.map((r) => [r.record.id, r.workout.id]),
    [
      [1, 1],
      [1, 3],
      [2, null],
    ],
  );
});

test('a climb and assessment can split workouts without moving hidden cycle items', () => {
  const date = '2026-12-13';
  const sessions = [
    {
      id: 1,
      date,
      cycle: 1,
      workouts: [
        { id: 10, name: 'Warmup', day_position: 0 },
        { id: 11, name: 'Lock offs', day_position: 3 },
        { id: 12, dropped: true },
      ],
    },
    { id: 2, date, cycle: 1, kind: 'climbing', name: 'Wall crawl', position: 2 },
  ];
  const assessments = [{ id: 1, cycle: 2, date, position: 1 }];
  const items = scheduleItems(sessions, assessments, date);
  assert.deepEqual(
    items.map((i) => i.key),
    ['workout-10', 'assessment-1', 'session-2', 'workout-11'],
  );
  assert.deepEqual(
    reorderedKeys(
      items,
      items.filter((i) => i.record.cycle === 1),
      2,
      0,
    ),
    ['workout-11', 'assessment-1', 'workout-10', 'session-2'],
  );
  assert.deepEqual(reorderedKeys(items, items, 1, 3), [
    'workout-10',
    'session-2',
    'workout-11',
    'assessment-1',
  ]);
});

test('delete plan includes each planned parent once and keeps active and logged items', () => {
  const date = '2026-12-13';
  const sessions = [
    { date, id: 1, status: 'planned', workouts: [{ id: 12 }, { id: 3 }, { id: 6, dropped: true }] },
    { date, id: 2, status: 'in_progress' },
    { date, id: 3, status: 'completed' },
    { date, id: 4, status: 'planned', kind: 'climbing' },
  ];
  const items = scheduleItems(
    sessions,
    [
      { date, id: 1, status: 'completed' },
      { date, id: 2, status: 'planned' },
    ],
    date,
  );
  assert.deepEqual(plannedDay(items, date, '7'), {
    date,
    cycle: 7,
    sessions: [1, 4],
    workouts: [3, 12],
    assessments: [2],
  });
  assert.equal(
    plannedDay(
      items.filter((i) => i.record.status !== 'planned'),
      date,
    ),
    null,
  );
});

test('only a fully completed day locks scheduled workouts', () => {
  const date = '2026-12-13';
  const done = { date, status: 'completed' };
  assert.equal(dayCompleted([], date), false);
  assert.equal(dayCompleted([], date, [done]), true);
  assert.equal(dayCompleted([], date, [{ date, status: 'planned' }]), false);
  assert.equal(dayCompleted([done], date, [{ date, status: 'planned' }]), true);
  assert.equal(dayCompleted([done, { ...done, kind: 'climbing' }], date), true);
  assert.equal(dayCompleted([done, { date: '2026-12-14', status: 'planned' }], date), true);
  for (const status of ['planned', 'in_progress']) {
    assert.equal(dayCompleted([done, { date, status }], date), false);
  }
});
