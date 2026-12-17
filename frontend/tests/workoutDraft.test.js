import { test } from 'node:test';
import assert from 'node:assert/strict';
import { appendExercises } from '../src/features/workouts/workoutDraft.js';

test('combines library exercises without replacing workout metadata or partial custom entries', () => {
  const draft = {
    id: 7,
    name: 'Tuesday',
    category: 'Strength',
    minutes: 60,
    exercises: [
      { name: 'Custom', target: '' },
      { name: '', target: '' },
    ],
  };
  const exercise = { name: 'Wrist extension', target: '30 reps' };
  const first = appendExercises(draft, [exercise]);
  const next = appendExercises(first, [{ name: 'Hangs', target: '5 sets' }]);
  assert.equal(next.id, 7);
  assert.equal(next.name, 'Tuesday');
  assert.equal(next.minutes, 60);
  assert.equal(next.category, 'Strength');
  assert.deepEqual(
    next.exercises.map((x) => x.name),
    ['Custom', 'Wrist extension', 'Hangs'],
  );
  next.exercises[1].target = '20 reps';
  assert.equal(exercise.target, '30 reps');
  assert.equal(draft.exercises.length, 2);
});

test('starts an empty draft with selected exercises and permits intentional repeats', () => {
  const item = { name: 'Hangs', target: '5 sets' };
  const first = appendExercises({ name: '', exercises: [{ name: '', target: '' }] }, [item]);
  assert.deepEqual(first.exercises, [item]);
  assert.equal(appendExercises(first, [item]).exercises.length, 2);
});
