import test from 'node:test';
import assert from 'node:assert/strict';
import {formatDuration,plannedMinutes} from '../src/lib/duration.js';
test('duration formatting handles hour boundaries and rounding',()=>{
 assert.equal(formatDuration(45),'45m');
 assert.equal(formatDuration(120),'2h');
 assert.equal(formatDuration(135),'2h 15m');
 assert.equal(formatDuration(59.8),'1h');
 assert.equal(formatDuration(null),'0m');
});
test('planned minutes use climbing estimates and exclude dropped workouts',()=>{
 assert.equal(plannedMinutes({kind:'climbing',minutes:150}),150);
 assert.equal(plannedMinutes({minutes:45,workouts:[{minutes:60},{minutes:30},{minutes:90,dropped:true}]}),90);
 assert.equal(plannedMinutes({minutes:45}),45);
 assert.equal(plannedMinutes({workouts:[]}),0);
});
