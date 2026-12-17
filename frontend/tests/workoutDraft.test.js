import test from 'node:test';
import assert from 'node:assert/strict';
import {
  appendExercises,
  createWorkoutDraft,
  exerciseForDraft,
  workoutPayload,
} from '../src/features/workouts/workoutDraft.js';

test('editing an owned workout keeps its ID and isolates nested changes from saved records', () => {
  const saved = { id: 8, exercises: [{ prescription: { sets: 3 } }] };
  const draft = createWorkoutDraft(saved);
  draft.exercises[0].prescription.sets = 4;
  assert.equal(draft.id, 8);
  assert.equal(saved.exercises[0].prescription.sets, 3);
});

test('a shared workout starts as a private copy and sends only editable fields', () => {
  const original = { id: 7, creator: 'climber', is_shared: true, ...createWorkoutDraft() };
  const copy = createWorkoutDraft(original, true);
  assert.equal(copy.id, undefined);
  assert.equal(copy.copiedFrom, 'climber');
  copy.name = '  Pulls  ';
  copy.minutes = '30';
  assert.deepEqual(workoutPayload(copy), {
    name: 'Pulls',
    category: 'Strength',
    minutes: 30,
    exercises: [],
    is_shared: false,
  });
  assert.equal(original.is_shared, true);
});

test('adding an exercise twice gives each row its own settings without library metadata', () => {
  const exercise = {
    name: 'Pulls',
    target: '3 sets',
    config: { weight: 20 },
    prescription: { sets: 3 },
    record: { id: 1 },
    key: 1,
  };
  const first = exerciseForDraft(exercise);
  const second = exerciseForDraft(exercise);
  first.config.weight = 40;
  first.prescription.sets = 5;
  assert.deepEqual(second, {
    name: 'Pulls',
    target: '3 sets',
    activity: 'unclassified',
    config: { weight: 20 },
    prescription: { sets: 3 },
  });
});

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
