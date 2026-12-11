import test from 'node:test';
import assert from 'node:assert/strict';
import {sessionWorkoutNames} from '../src/features/dashboard/homeData.js';

test('week snapshot reflects current workouts rather than the original session name', () => {
  const session = {name:'Original workout', workouts:[{name:'Original workout', dropped:true}, {name:'Strength'}, {name:'Hangboarding'}]};
  assert.deepEqual(sessionWorkoutNames(session), ['Strength', 'Hangboarding']);
  assert.deepEqual(sessionWorkoutNames({...session, workouts:[]}), ['No workouts']);
  assert.deepEqual(sessionWorkoutNames({name:'Legacy session'}), ['Legacy session']);
  assert.deepEqual(sessionWorkoutNames({kind:'climbing', name:'Outdoor bouldering', workouts:[]}), ['Outdoor bouldering']);
});
