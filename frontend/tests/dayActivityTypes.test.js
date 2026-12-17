import test from 'node:test';
import assert from 'node:assert/strict';
import { dayActivityTypes } from '../src/features/dashboard/homeData.js';

test('day icons combine activities across sessions, deduplicate, and ignore dropped workouts', () => {
  const sessions = [
    {
      workouts: [
        {
          exercises: [
            { activity: 'hangboarding' },
            { activity: 'strength' },
            { activity: 'strength' },
          ],
        },
        { dropped: true, exercises: [{ activity: 'recovery' }] },
      ],
    },
    { kind: 'climbing', climbing_type: 'bouldering' },
    { kind: 'climbing', climbing_type: 'sport' },
    { exercises: [{ activity: 'physical_therapy' }, { activity: 'unknown' }] },
  ];
  assert.deepEqual(dayActivityTypes(sessions), [
    'hangboarding',
    'strength',
    'bouldering',
    'route_climbing',
    'physical_therapy',
    'unclassified',
  ]);
  assert.deepEqual(dayActivityTypes([]), []);
});
