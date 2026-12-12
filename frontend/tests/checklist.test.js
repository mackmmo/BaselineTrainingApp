import test from 'node:test';
import assert from 'node:assert/strict';
import {toggleExercise,finishClimbing,stamp,intervals,climbChecks} from '../src/features/sessions/checklist.js';
import {startTimer,stopTimer,emptyTimer} from '../src/features/sessions/workoutTimer.js';

test('check in any order, include rest, exclude pauses, undo and merge adjacent splits',()=>{
 const session={timer:startTimer(emptyTimer(),1000),exercises:['a','b','c'].map(id=>({id})),results:[{done:false},{done:false},{done:false}]};
 Object.assign(session,toggleExercise(session,1,11000));
 session.timer=startTimer(stopTimer(session.timer,21000),31000);
 Object.assign(session,toggleExercise(session,0,41000));
 assert.deepEqual(session.timer.exercise_ms,{b:10000,a:20000});
 Object.assign(session,toggleExercise(JSON.parse(JSON.stringify(session)),1,43000));
 assert.deepEqual(session.timer.exercise_ms,{a:30000});
 assert.equal(session.timer.checks.b,undefined);
 Object.assign(session,toggleExercise(session,2,51000));
 assert.equal(session.finish,false);
 Object.assign(session,toggleExercise(session,1,61000));
 assert.equal(session.finish,true);
 assert.equal(session.timer.running_since,null);
 assert.equal(session.timer.elapsed_ms,50000);
 assert.deepEqual(session.timer.exercise_ms,{a:30000,c:10000,b:10000});
});
test('manual climbing finish ends at last check and allows untimed logs',()=>{
 const timer=startTimer(emptyTimer(),1000);
 const rows=[{check:stamp(timer,9000)},{},{check:stamp(timer,5000)}];
 assert.deepEqual(intervals(climbChecks(rows)),{0:4000,2:4000});
 assert.equal(finishClimbing(timer,rows,24000).elapsed_ms,8000);
 delete rows[0].check;
 assert.equal(finishClimbing(timer,rows,24000).elapsed_ms,4000);
 assert.equal(finishClimbing(timer,[],24000).elapsed_ms,23000);
});
