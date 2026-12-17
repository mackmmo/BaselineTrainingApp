import test from 'node:test';
import assert from 'node:assert/strict';
import { sessionWorkoutNames } from '../src/features/dashboard/homeData.js';

test('week snapshot reflects current workouts rather than the original session name', () => {
  const session = {
    name: 'Original workout',
    workouts: [
      { name: 'Original workout', dropped: true },
      { name: 'Strength' },
      { name: 'Hangboarding' },
    ],
  };
  assert.deepEqual(sessionWorkoutNames(session), ['Strength', 'Hangboarding']);
  assert.deepEqual(sessionWorkoutNames({ ...session, workouts: [] }), ['No workouts']);
  assert.deepEqual(sessionWorkoutNames({ name: 'Legacy session' }), ['Legacy session']);
  assert.deepEqual(
    sessionWorkoutNames({ kind: 'climbing', name: 'Outdoor bouldering', workouts: [] }),
    ['Outdoor bouldering'],
  );
});
import { sessionActivities } from '../src/features/dashboard/homeData.js';

test('mobile activities combine current exercises and exclude dropped workouts', () => {
  assert.deepEqual(
    sessionActivities({
      workouts: [
        { dropped: true, exercises: [{ activity: 'strength' }] },
        {
          exercises: [
            { activity: 'hangboarding' },
            { activity: 'hangboarding' },
            { activity: 'physical_therapy' },
          ],
        },
      ],
    }),
    ['hangboarding', 'physical_therapy'],
  );
  assert.deepEqual(sessionActivities({ kind: 'climbing', climbing_type: 'trad' }), [
    'route_climbing',
  ]);
  assert.deepEqual(sessionActivities({ kind: 'climbing', climbing_type: 'bouldering' }), [
    'bouldering',
  ]);
  assert.deepEqual(sessionActivities({ exercises: [{}] }), ['unclassified']);
  assert.deepEqual(sessionActivities({ workouts: [] }), []);
});
