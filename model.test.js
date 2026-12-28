import {test} from 'node:test';import assert from 'node:assert/strict';import {inspect,minutes} from './model.js';
const settings={open:'09:00',close:'17:00',minStaff:1,maxHours:40,minRest:10,days:[true,false,false,false,false,false,false]};
const workers=[{id:'a',name:'Alex'},{id:'b',name:'Jamie'}];
const shift=(id,worker,day,start,end)=>({id,worker,day,start,end});
test('exact uncovered intervals with adjacent shifts',()=>{const r=inspect({workers,settings,shifts:[shift('1','a',0,'09:00','11:30'),shift('2','b',0,'12:00','17:00')]});assert.deepEqual(r.gaps,[{day:0,from:690,to:720,active:0,required:1}]);assert.equal(r.uncoveredHours,.5);assert.equal(r.totalHours,7.5)});
test('overlap detected and same employee counted once for coverage',()=>{const r=inspect({workers,settings:{...settings,minStaff:2},shifts:[shift('1','a',0,'09:00','17:00'),shift('2','a',0,'10:00','12:00')]});assert.equal(r.gaps[0].active,1);assert.equal(r.uncoveredHours,8);assert.equal(r.warnings.filter(w=>w.kind==='collision').length,1)});
test('rest, closed day, weekly hour and invalid warnings',()=>{const r=inspect({workers,settings:{...settings,maxHours:5,minRest:16},shifts:[shift('1','a',0,'15:00','17:00'),shift('2','a',1,'07:00','12:00'),shift('3','a',1,'23:00','10:00')]});for(const kind of ['invalid','rest','outside','hours'])assert.ok(r.warnings.some(w=>w.kind===kind))});
test('invalid time rejected',()=>{assert.ok(Number.isNaN(minutes('24:00')));assert.throws(()=>inspect({workers,settings:{...settings,close:'08:00'},shifts:[]}))});
