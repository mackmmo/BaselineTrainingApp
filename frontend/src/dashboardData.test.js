import test from 'node:test';
import assert from 'node:assert/strict';
import {dashboardRange,periodSessions} from './dashboardData.js';

test('dashboard periods span month/year boundaries and include both boundary dates',()=>{
 assert.equal(dashboardRange({period:'week'},'2027-01-03').start,'2026-12-28');
 assert.equal(dashboardRange({period:'28days'},'2027-01-03').start,'2026-12-07');
 assert.equal(dashboardRange({period:'month'},'2027-01-03').start,'2027-01-01');
 const range=dashboardRange({period:'custom',start:'2026-12-01',end:'2026-12-09'},'2026-12-09');
 const rows=[{id:1,date:'2026-12-01',status:'completed'},{id:2,date:'2026-12-09',status:'completed'},{id:3,date:'2026-12-10',status:'completed'},{id:4,date:'2026-12-09',status:'planned'}];
 assert.deepEqual(periodSessions(rows,range).map(s=>s.id),[1,2]);
 assert.deepEqual(periodSessions(rows,dashboardRange({period:'all'},'2026-12-09')).map(s=>s.id),[1,2]);
});
