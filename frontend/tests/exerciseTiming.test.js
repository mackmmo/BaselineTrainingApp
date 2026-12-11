import test from 'node:test';import assert from 'node:assert/strict';
import {allocateTime,exerciseElapsed} from '../src/features/sessions/exerciseTiming.js';import {startTimer,stopTimer,emptyTimer} from '../src/features/sessions/workoutTimer.js';
test('automatic exercise allocation excludes pauses and survives serialized resume',()=>{
 let t=allocateTime(startTimer(emptyTimer(),1000),'a',1000);
 t=allocateTime(t,'b',11000);assert.equal(t.exercise_ms.a,10000);
 t=stopTimer(t,16000);assert.equal(exerciseElapsed(t,'b',20000),5000);
 t=JSON.parse(JSON.stringify(t));t=startTimer(t,26000);t=allocateTime(t,null,31000);
 assert.deepEqual(t.exercise_ms,{a:10000,b:10000});assert.equal(exerciseElapsed(t,'b',50000),10000);
});
test('legacy session time stays unallocated and repeated settlements do not double count',()=>{
 let t=allocateTime({elapsed_ms:60000,running_since:1000},'a',11000);assert.deepEqual(t.exercise_ms,{});
 t=allocateTime(t,'a',21000);t=allocateTime(t,'a',21000);assert.equal(t.exercise_ms.a,10000);
});


import {inCycle} from '../src/features/dashboard/dashboardData.js';
test('cycle scope includes unassigned dates but excludes another assigned cycle',()=>{const c={id:1,start:'2026-12-01',end:'2026-12-31'};assert.equal(inCycle({date:'2026-12-10',cycle:null},c),true);assert.equal(inCycle({date:'2026-12-10',cycle:2},c),false);assert.equal(inCycle({date:'2026-11-10',cycle:null},c),false);assert.equal(inCycle({date:'2026-11-10',cycle:1},c),true);});

import {presets} from '../src/features/workouts/presets.js';
test('library activities distinguish PT, strength, hangs, and climbing',()=>{
 for(const [id,activity] of [['perfect-repeat','bouldering'],['hang-20','hangboarding'],['pushup-standard','strength'],['lockoff-90','physical_therapy']])assert.equal(presets.find(p=>p.id===id).exercises[0].activity,activity);
});

import {activityTypes} from '../src/features/workouts/activityTypes.js';
test('every library exercise has a concrete analytics activity',()=>{
 for(const preset of presets) for(const exercise of preset.exercises){
  assert.ok(Object.hasOwn(activityTypes,exercise.activity),`${preset.id}: ${exercise.name} needs a valid activity`);
  assert.notEqual(exercise.activity,'unclassified',`${preset.id}: ${exercise.name} needs classification`);
 }
});
