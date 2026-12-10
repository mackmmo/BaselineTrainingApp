import test from 'node:test';import assert from 'node:assert/strict';
import {allocateTime,exerciseElapsed} from './exerciseTiming.js';import {startTimer,stopTimer,emptyTimer} from './workoutTimer.js';import {chartData} from './trainingAnalytics.js';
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
test('time charts filter dates, retain dropped workout time, and exclude untimed history',()=>{
 const s={status:'completed',date:'2026-12-10',timer:{exercise_ms:{a:60000,b:120000}},workouts:[{name:'PT',category:'Recovery',dropped:true,exercises:[{id:'a',name:'Shoulder'}]},{name:'Hangs',category:'Strength',exercises:[{id:'b',name:'Repeaters'}]}]};
 const data=chartData([s,{...s,date:'2026-11-01'},{...s,timer:{}}],{start:'2026-12-01',end:'2026-12-31'},{metric:'time',group:'workout'});assert.deepEqual(data.map(x=>[x.label,x.value]),[['Hangs',2],['PT',1]]);
});

import {inCycle} from './dashboardData.js';
test('cycle scope includes unassigned dates but excludes another assigned cycle',()=>{const c={id:1,start:'2026-12-01',end:'2026-12-31'};assert.equal(inCycle({date:'2026-12-10',cycle:null},c),true);assert.equal(inCycle({date:'2026-12-10',cycle:2},c),false);assert.equal(inCycle({date:'2026-11-10',cycle:null},c),false);assert.equal(inCycle({date:'2026-11-10',cycle:1},c),true);});

import {presets} from './presets.js';
test('library activities distinguish PT, strength, hangs, and climbing',()=>{
 for(const [id,activity] of [['perfect-repeat','bouldering'],['hang-20','hangboarding'],['pushup-standard','strength'],['lockoff-90','physical_therapy']])assert.equal(presets.find(p=>p.id===id).exercises[0].activity,activity);
});
test('activity distribution keeps unknown time and does not infer from names',()=>{
 const s={status:'completed',date:'2026-12-10',timer:{exercise_ms:{a:60000,b:120000,c:30000}},workouts:[{exercises:[{id:'a',name:'Same',activity:'physical_therapy'},{id:'b',name:'Same',activity:'strength'},{id:'c',name:'Hangboard'}]}]};
 const rows=chartData([s],{start:null,end:'2026-12-10'},{metric:'time',group:'activity'});
 assert.deepEqual(rows.map(r=>[r.label,r.value]),[['Strength',2],['Physical Therapy',1],['Unclassified',0.5]]);
});
