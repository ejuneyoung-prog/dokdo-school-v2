'use strict';
const test=require('node:test'),a=require('node:assert/strict');
const {limits}=require('../assets/account-entry.js');
const base={child:false,age:true,named:false,member:false,accountRecords:false};
const ko=p=>[p.title,...p.list,p.go,p.note].map(x=>x[0]).join(' ');
test('A guest is told the limits before starting, and a named learner is not',()=>{
 const p=limits(base);a.equal(p.kind,'nickname');a.match(ko(p),/이 기기에만/);a.match(ko(p),/명예의 전당/);
 a.equal(limits({...base,named:true}),null);
});
test('A nickname without an age band still has limits, because nothing is sent yet',()=>{a.equal(limits({...base,named:true,age:false}).kind,'age');});
test('While account records are off the note never promises that signing in keeps the record',()=>{
 for(const named of[false,true])for(const member of[false,true])for(const child of[false,true]){const p=limits({child,named,member,accountRecords:false});if(p)a.doesNotMatch(ko(p),/로그인/);}
});
test('Once account records are on the note is about signing in',()=>{
 a.equal(limits({...base,accountRecords:true}).kind,'login');a.equal(limits({...base,named:true,accountRecords:true}).kind,'login');a.equal(limits({...base,member:true,accountRecords:true}),null);
});
test('A child is pointed to a guardian and never to signing in',()=>{
 for(const accountRecords of[false,true]){const p=limits({...base,child:true,accountRecords});a.equal(p.kind,'child');a.match(ko(p),/보호자/);a.doesNotMatch(ko(p),/로그인/);}
});
