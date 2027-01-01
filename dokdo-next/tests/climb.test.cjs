'use strict';
const {test}=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const M=require('../assets/app-model.js'),C=M.Course,R=require('../assets/personal-records.js');
const NOW=Date.parse('2027-01-01T03:00:00Z'),fresh=()=>{const s=M.fresh(NOW);M.selectProfile(s,'10-11',false,NOW);return s;};
const round=(s,right)=>{const items=C.lesson(s.learningProfile,s.m,'ko',5,Math.random,'climb');items.forEach((q,i)=>M.answer(s,q,i<right,{mode:'climb',now:NOW}));return{items,out:M.finish(s,NOW,[],'climb',right).climb};};
test('도전은 하 → 중 → 상 → 최상 차례로만 오르고, 다섯 문제 가운데 넷을 맞혀야 한다',()=>{
 const s=fresh(),names=[];let r=round(s,3);a.equal(r.out.climbed,false);a.equal(r.out.step,0);
 for(let k=0;k<4;k++){names.push(C.climbState(s.learningProfile).name.ko);r=round(s,4);a.equal(r.items.length,5);a.equal(new Set(r.items.map(q=>q.familyId)).size,5);a.equal(r.out.climbed,true);a.equal(r.out.step,k+1);M.validate(s);}
 a.deepEqual(names,['하','중','상','최상']);a.equal(r.out.done,true);a.equal(r.out.asked,25);a.equal(r.out.right,19);a.equal(r.out.rate,76);
 a.equal(round(s,0).out.rate,76,'통과한 뒤의 정답률은 굳는다');
});
test('단계마다 난이도가 맞고, 240문항이 한 단계에만 들어간다',()=>{
 const pools=[0,1,2,3].map(C.climbPool);a.deepEqual(pools.map(p=>p.length),[60,60,60,60]);a.equal(new Set(pools.flat().map(q=>q.id)).size,240);
 a.ok(pools[0].concat(pools[1]).every(q=>q.difficulty<=2));a.ok(pools[2].every(q=>q.difficulty===3));a.ok(pools[3].every(q=>q.difficulty===4));
 const rank=require('../tools/content/miss-rank.json');a.deepEqual(pools[1].map(q=>q.id).sort(),rank.missed);
});
test('다시 푼 답과 중간에 나간 판도 규칙대로 센다',()=>{
 const s=fresh(),q=C.lesson(s.learningProfile,s.m,'ko',5,Math.random,'climb')[0];M.answer(s,q,false,{mode:'climb',now:NOW});M.answer(s,q,true,{mode:'climb',retry:true,now:NOW});
 a.deepEqual([C.climbState(s.learningProfile).asked,C.climbState(s.learningProfile).right],[1,0]);
});
test('도전 기록은 백업과 계정 저장에 남고, 낮아진 백업과 망가진 값은 거절한다',()=>{
 const s=fresh();round(s,5);a.deepEqual(R.validate({version:1,school:s,game:null}).school.learningProfile.course.climb,s.learningProfile.course.climb);
 const low=M.Core.clone(s);low.learningProfile.course.climb.step=0;a.throws(()=>M.parseImport(M.backupText(low,'ko',NOW),s,NOW));
 for(const bad of [{step:5,right:0,asked:0},{step:1,right:3,asked:2},{step:-1,right:0,asked:0},[]]){const x=M.Core.clone(s);x.learningProfile.course.climb=bad;a.throws(()=>M.validate(x));}
});
test('명예의 전당은 정답률 순이고, 예전 최고 단계 기록은 이 명단에 섞지 않는다',()=>{
 const w={};vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../assets/leaderboard.js'),'utf8'),{window:w,globalThis:w,AbortController,setTimeout,clearTimeout,fetch:()=>{throw Error('network');}});
 const L=w.DokdoLeaderboard,t=(nick,level,at)=>({nick,level,at});
 a.deepEqual(Array.from(L.rankClimbers([t('가','최상 80%','2027-01-01'),t('나','독코민 12단계','2026-12-01'),t('다','최상 95%','2027-01-03'),t('라','최상 95%','2027-01-02'),t('마','최상 999%','x')]),r=>r.nick),['라','다','가']);
});
