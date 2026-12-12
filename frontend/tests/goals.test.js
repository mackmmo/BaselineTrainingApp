import test from 'node:test';
import assert from 'node:assert/strict';
import {goalMarkers,goalsOn} from '../src/features/calendar/goals.js';
import {overviewMonths} from '../src/features/calendar/cycleOverview.js';

test('a goal has one target and an independent inclusive performance range',()=>{
 const goal={id:2,name:'Trip',date:'2027-01-08',performance_start:'2026-12-24',performance_end:'2027-01-03'};
 const goals=[goal,{id:3,date:'2027-01-08'}];
 for(const date of ['2026-12-24','2027-01-01','2027-01-03'])assert.deepEqual(goalsOn(goals,date),[goal]);
 assert.equal(goalsOn(goals,'2027-01-04').length,0);
 assert.equal(goalsOn(goals,'2027-01-08').length,2);
 const [dec,jan]=overviewMonths(new Date(2026,11,1),'quarter',goalMarkers(goals));
 assert.deepEqual(dec.spans.map(s=>[s.from,s.to]),[[24,31]]);
 assert.deepEqual(jan.spans.map(s=>[s.from,s.to]),[[8,8],[1,3],[8,8]]);
});
