import test from 'node:test';
import assert from 'node:assert/strict';
import { toggleExercise } from '../src/features/sessions/checklist.js';
import { startTimer, stopTimer, emptyTimer } from '../src/features/sessions/workoutTimer.js';

test('check in any order, include rest, exclude pauses, undo and merge adjacent splits', () => {
  const session = {
    timer: startTimer(emptyTimer(), 1000),
    exercises: ['a', 'b', 'c'].map((id) => ({ id })),
    results: [{ done: false }, { done: false }, { done: false }],
  };
  Object.assign(session, toggleExercise(session, 1, 11000));
  session.timer = startTimer(stopTimer(session.timer, 21000), 31000);
  Object.assign(session, toggleExercise(session, 0, 41000));
  assert.deepEqual(session.timer.exercise_ms, { b: 10000, a: 20000 });
  Object.assign(session, toggleExercise(JSON.parse(JSON.stringify(session)), 1, 43000));
  assert.deepEqual(session.timer.exercise_ms, { a: 30000 });
  assert.equal(session.timer.checks.b, undefined);
  Object.assign(session, toggleExercise(session, 2, 51000));
  assert.equal(session.finish, false);
  Object.assign(session, toggleExercise(session, 1, 61000));
  assert.equal(session.finish, true);
  assert.equal(session.timer.running_since, null);
  assert.equal(session.timer.elapsed_ms, 50000);
  assert.deepEqual(session.timer.exercise_ms, { a: 30000, c: 10000, b: 10000 });
});

test('climbing session includes rest, excludes pauses and stops before RPE', () => {
  let timer = startTimer(emptyTimer(), 1000);
  timer = stopTimer(timer, 9000);
  timer = startTimer(timer, 14000);
  const finished = stopTimer(timer, 24000);
  assert.equal(finished.elapsed_ms, 18000);
  assert.equal(finished.stopped_at, 24000);
  assert.equal(finished.running_since, null);
});
