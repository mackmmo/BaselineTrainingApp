import test from 'node:test';
import assert from 'node:assert/strict';
import {assessmentChartData} from '../src/features/dashboard/assessmentChartData.js';
const record={status:'completed',date:'2026-12-11',protocol:'force_sensor',measurement:'ten_second',grip:'Half crimp',edge_mm:20,hand:'separate',unit:'kg',left_load:40,right_load:50,bodyweight:80};
const range={start:'2026-12-01',end:'2026-12-31'};
test('separate force series convert units and reject mismatched setups and scheduled results',()=>{
 const rows=[record,{...record,status:'planned'},{...record,edge_mm:10},{...record,grip:'Open hand'},{...record,measurement:'peak_force'}];
 const result=assessmentChartData(rows,{unit:'lb'},range);
 assert.equal(result.data.length,1);assert.ok(Math.abs(result.data[0].left-88.1849)<0.001);
 assert.ok(Math.abs(result.data[0].right-110.2311)<0.001);
});
test('relative force uses historical bodyweight and combined requires both sides',()=>{
 const result=assessmentChartData([record,{...record,bodyweight:null},{...record,hand:'left',load:70}],{strength_mode:'relative',hand_display:'combined'},range);
 assert.equal(result.data[0].combined,1.125);assert.equal(result.missingWeight,1);
 const separate=assessmentChartData([record],{strength_mode:'relative'},range);
 assert.equal(separate.data[0].left,0.5);assert.equal(separate.data[0].right,0.625);
 assert.equal(assessmentChartData([{...record,left_load:0,right_load:0}],{hand_display:'combined'},range).data[0].combined,0);
 assert.equal(assessmentChartData([{...record,left_load:null}],{hand_display:'combined'},range).data.length,0);
});
test('date grouping averages within the selected period without filling missing hands',()=>{
 const result=assessmentChartData([record,{...record,date:'2026-12-12',hand:'left',load:60},{...record,date:'2025-12-11'}],{group:'week'},range);
 assert.deepEqual(result.data,[{label:'2026-12-07',left:50,right:50}]);
});
test('S:W zoom uses pound intervals from the latest plotted weight without rescaling past results',()=>{
 const latest={...record,date:'2026-12-12',unit:'lb',bodyweight:150,left_load:85,right_load:96};
 const ignored={...latest,date:'2026-12-13',bodyweight:200,left_load:null,right_load:null};
 const {scale,data}=assessmentChartData([latest,ignored,record],{strength_mode:'relative'},range);
 assert.equal(data[0].left,0.5);
 assert.equal(scale.weightLb,150);
 assert.deepEqual(scale.domain,[64/150,97/150]);
 assert.ok(Math.abs((scale.grid[1]-scale.grid[0])*150-1)<1e-9);
 assert.equal(assessmentChartData([latest],{},range).scale,null);
});
test('S:W includes outliers, zero and combined readings above bodyweight',()=>{
 const chart={strength_mode:'relative',hand_display:'combined'};
 const {scale}=assessmentChartData([record,{...record,date:'2026-12-12',left_load:0,right_load:0}],chart,range);
 assert.ok(Math.abs(scale.weightLb-176.37)<0.01);
 assert.equal(scale.domain[0],0);
 assert.ok(scale.domain[1]>1.125);
 assert.ok(scale.grid.length<=56);
 assert.equal(assessmentChartData([{...record,bodyweight:null}],chart,range).scale,null);
});
