'use strict';
const{test}=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const V=require('../assets/village.js'),read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const ALL=Array.from({length:27},(_,k)=>[k%3,(k/3|0)%3,k/9|0]),n=x=>x.filter(Boolean).length;
test('an old save keeps its place: a finished island starts as the head, nobody loses progress',()=>{
 a.equal(V.clean(null,{ended:754,bag:[40,40,20,5,5],quiz:5}).rank,5);a.equal(V.clean(undefined,{ended:0,bag:[9],quiz:1}).rank,1);a.equal(V.clean(undefined,{ended:0,bag:[9],quiz:0}).rank,0);a.equal(V.clean(undefined,{}).rank,0);
 const t=read('assets/tycoon.js');a.match(t,/key='dokdo\.paw\.island\.1'/);a.match(t,/lv\?\.length==7/);
});
test('a save opens again as it was, and a damaged one cannot break the rules',()=>{
 const v=V.fresh(7);Object.assign(v,{rank:5,told:5,day:4,stars:2,val:[1,0,1]});V.offer(v);a.deepEqual(V.clean(JSON.parse(JSON.stringify(v)),{}),v);V.choose(v,v.offer[0],[1,1,1,1,1,1,1]);a.deepEqual(V.clean(JSON.parse(JSON.stringify(v)),{}),v);
 const b=V.clean({rank:99,hold:['x',-1,500,3],plan:'constructor',offer:['toString','clean','sea'],val:'x',day:-4,left:'9',wait:{clean:1e9}},{});a.equal(b.rank,5);a.deepEqual(b.hold,[3]);a.equal(b.plan,'');a.deepEqual(b.offer,[]);a.equal(b.day,1);a.equal(b.wait.clean,9);
});
test('each job is asked for its own work, and every rank can be reached',()=>{
 const v=V.fresh(1),s={bag:[8,0,0,0,0],quiz:0};a.equal(V.promote(v,s),false);s.quiz=1;a.ok(V.promote(v,s));
 for(let r=1;r<5;r++){a.equal(v.rank,r);a.equal(v.n,0);v.n=V.RANKS[r].goal-1;a.equal(V.promote(v,s),false);v.n++;a.ok(V.promote(v,s));}a.equal(v.rank,5);v.n=99;a.equal(V.promote(v,s),false);a.equal(new Set(V.RANKS.map(r=>r.job)).size,6);
});
test('sorting: empty it first, a wrong bin costs nothing, only the first try counts',()=>{
 const v=V.fresh(1);v.hold=[10,4,2];a.equal(V.sortTry(v,0),'wet');a.equal(V.sortTry(v,'pour'),'poured');a.equal(V.sortTry(v,0),'right');a.equal(V.sortTry(v,1),'wrong');a.equal(v.hold.length,2);a.equal(V.sortTry(v,3,true),'late');a.equal(v.run,0);a.equal(V.sortTry(v,2),'right');a.equal(V.sortTry(v,2),null);
});
test('a shelter is crossed only by a path that touches it, and never opens on the cat',()=>{
 const z=V.SHELTERS[0];a.ok(V.crosses(z,[z[0]-60,z[1]],[z[0]+60,z[1]]));a.equal(V.crosses(z,[z[0]-60,z[1]+20],[z[0]+60,z[1]+20]),false);a.ok(V.crosses(z,[z[0]-60,z[1]],[z[0],z[1]]));
 const v=V.fresh(3);for(let i=0;i<300;i++){const c=[104+i%266,168+i%50];a.equal(V.inside(V.pickShelter(v,c),c),false);}
});
test('waves: two places can always be held, and guessing helps less and less',()=>{
 const luck=[0,1,2,3].map(t=>{let r=0;for(let i=0;i<1500;i++){const v=V.fresh(i*77+t);v.waves=t;const w=V.makeWave(v),h=ALL.map(x=>n(V.held(w,x)));a.ok(Math.max(...h)>=2);r+=h.filter(x=>x>1).length/27/1500;}return r;});
 for(let t=1;t<4;t++)a.ok(luck[t]<luck[t-1]-.04,luck.join());
 // 자신 있는 곳만 누르는 방법은 셋째 파도부터 통하지 않는다.
 for(let i=0;i<300;i++){const v=V.fresh(i);v.waves=2;const w=V.makeWave(v);a.ok(n(V.held(w,w.home))<2);}
 const v=V.fresh(1);V.waved(v,2);V.waved(v,3);a.equal(v.waves,2);V.waved(v,1);a.equal(v.waves,1);V.waved(v,0);V.waved(v,0);a.equal(v.waves,0);
});
test('the days of the head get harder, what is put off grows, and seven days make a story',()=>{
 for(const id in V.PLANS){const v=V.fresh(1);let last=0;for(v.day=1;v.day<=7;v.day++){const x=V.target(v,id);a.ok(x>=last);last=x;}v.day=1;a.ok(last>V.target(v,id),id);}
 const v=V.fresh(5);let end=null,seen=new Set();for(let d=1;d<=7;d++){a.equal(v.day,d);const o=V.offer(v);a.equal(new Set(o).size,3);if(d===1)a.ok(o.includes('ship'));a.ok(!o.includes(v.last));const skip=o[1],was=v.wait[skip]||0;a.equal(V.choose(v,'nothing',[1,1,1,1,1,1,1]),false);a.ok(V.choose(v,o[0],[1,1,1,1,1,1,1]));a.ok(v.wait[skip]>was||was===6);seen.add(o[0]);v.got=99;const r=V.closeDay(v);a.ok(r.won);end=r.end;}
 a.ok(seen.size>=3);a.equal(end.stars,7);a.equal(v.best,7);a.equal(v.term,2);a.equal(v.day,1);a.ok(V.ending({stars:1,val:[1,0,0]}).i===3);a.equal(V.ending({stars:5,val:[1,3,1]}).i,1);
});
test('the protest broadcast uses only sourced grounds, asks more as days go by, and never fights',()=>{
 const D=require('../assets/course-data.js'),urls=Object.values(D.sources).map(x=>x.url);for(const p of V.PROOFS){a.ok(urls.includes(p.src[1]),p.src[1]);a.equal(p.line.split('___').length,2);a.equal(new Set(p.pick).size,3);a.ok(p.why);}
 const v=V.fresh(3);let last=0;for(v.day=1;v.day<=7;v.day++){const c=V.cast(v);a.ok(c.lines.length>=last);last=c.lines.length;a.equal(new Set(c.lines.map(l=>l.i)).size,c.lines.length);for(const l of c.lines)a.deepEqual(l.order.slice().sort(),[0,1,2]);}a.equal(last,3);
 a.doesNotMatch(read('assets/village.js')+read('assets/tycoon.js'),/들이받|공격|물리쳐|쪽바리|왜놈/);
});
test('tending shows on the island, every facility has its own power, nothing leaves the device',()=>{
 const v=V.fresh(1);a.equal(V.bloom(v),0);v.care=60;a.equal(V.bloom(v),30);a.equal(new Set(V.POWER.map(f=>f(2))).size,7);a.ok(V.cap([0,0,3,0,0,0,1])>V.cap([0,0,1,0,0,0,1]));
 const t=read('assets/tycoon.js')+read('assets/village.js');a.doesNotMatch(t,/fetch\(|XMLHttpRequest|sendBeacon|WebSocket|gtag/);a.match(t,/내가 바로 독도 이장/);a.match(t,/가상의 독도예요/);
 for(const m of read('assets/tycoon.css').matchAll(/font(?:-size)?:[^;}]*?(\d+)px/g))a.ok(+m[1]>=14,m[0]);
});
test('every letter the game draws is in its own font',()=>{
 const t=read('tycoon.html'),b=Buffer.from(t.match(/base64,([A-Za-z0-9+/=]+)/)[1],'base64');a.ok(b.length>30000);a.match(t,/village\.js[\s\S]*tycoon\.js/);
});
