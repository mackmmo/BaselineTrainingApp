import test from 'node:test';
import assert from 'node:assert/strict';
import { activityQueue } from '../src/features/sessions/activityQueue.js';
import { startTimer, stopTimer, emptyTimer } from '../src/features/sessions/workoutTimer.js';
import { toggleExercise } from '../src/features/sessions/checklist.js';

const date = '2026-12-16';
const climb = (id, name, position) => ({
  id,
  date,
  name,
  position,
  status: 'planned',
  kind: 'climbing',
});
const keys = (sessions, assessments, after) =>
  activityQueue(sessions, assessments, date, after).map((item) => item.key);

test('warmup queues Wall Crawl then Perfect repeats in day order, even with zero logged climbs', () => {
  const warmup = climb(3, 'Basic Bouldering Warmup', 0);
  const crawl = climb(1, 'Wall Crawl', 1);
  const repeats = climb(2, 'Perfect repeats', 2);
  const rows = [repeats, warmup, crawl, { ...climb(4, 'Other day', 3), date: '2026-12-17' }];
  assert.deepEqual(keys(rows, [], 'session-3'), ['session-1', 'session-2']);
  warmup.status = 'completed';
  assert.deepEqual(keys(rows, [], 'session-1'), ['session-2']);
  crawl.status = 'completed';
  assert.deepEqual(keys(rows, [], 'session-2'), []);
});

test('assessments and climbs can sit between sibling workouts, with no duplicate or dropped items', () => {
  const exercises = [{ id: 10 }, { id: 11 }];
  const training = {
    id: 1,
    date,
    exercises,
    status: 'in_progress',
    results: [{ done: true }, { done: false }],
    workouts: [
      { id: 4, day_position: 0, exercises: [exercises[0]] },
      { id: 5, day_position: 3, exercises: [exercises[1]] },
      { id: 6, day_position: 4, dropped: true, exercises: [] },
    ],
  };
  const sessions = [training, climb(2, 'Wall Crawl', 2)];
  const assessment = { id: 1, date, position: 1, status: 'planned' };
  assert.deepEqual(keys(sessions, [assessment], 'workout-4'), [
    'assessment-1',
    'session-2',
    'workout-5',
  ]);
  assert.deepEqual(keys(sessions, [assessment], 'assessment-1'), ['session-2', 'workout-5']);
  assessment.status = 'completed';
  assert.deepEqual(keys(sessions, [assessment], 'workout-5'), ['session-2']);
  training.status = 'completed';
  assert.deepEqual(keys(sessions, [assessment], 'session-2'), []);
});

test('a break between sibling workouts does not inflate either exercise interval', () => {
  const session = {
    exercises: [{ id: 1 }, { id: 2 }],
    results: [{}, {}],
    timer: startTimer(emptyTimer(), 0),
  };
  const first = toggleExercise(session, 0, 60000);
  const paused = stopTimer(first.timer, 60000);
  const resumed = startTimer(paused, 900000);
  const last = toggleExercise({ ...session, results: first.results, timer: resumed }, 1, 1020000);
  assert.equal(last.timer.elapsed_ms, 180000);
  assert.deepEqual(last.timer.exercise_ms, { 1: 60000, 2: 120000 });
});
