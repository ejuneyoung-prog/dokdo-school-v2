'use strict';
const{test}=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const E=require('../assets/survival.js'),D=require('../assets/course-data.js'),{table}=require('../tools/survival_sim.cjs');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const run=(seed=1,perk='none',nights=0)=>{const s=E.fresh();s.nights=nights;a.ok(E.start(s,perk,seed));return s;};
const nightOf=(threat,o={})=>{const s=run(4),g=s.run;Object.assign(g,{day:3,threat,phase:'dusk',hp:10},o.g);Object.assign(g.made,o.made);Object.assign(g.bag,o.bag);E.sleep(s);return s;};
test('a day is two choices between two things, and the rest float away',()=>{
 const s=run(),g=s.run;a.equal(g.drift.length,2);a.equal(new Set(g.drift).size,2);for(let i=0;i<2;i++){a.equal(g.phase,'day');E.rest(s);}a.equal(g.phase,'dusk');a.equal(E.grab(s,0),null);a.equal(E.rest(s),null);
});
const shown=(p,n,hit,what)=>a.ok(Math.abs(hit/n*100-p)<4.5,what+' 화면 '+p+'% 실제 '+(hit/n*100).toFixed(1)+'%');
test('the percentage on every button is the real chance, in tens, and the reward is what was written',()=>{
 const N=1500;
 for(const day of[1,5])for(const id in E.DRIFT){let hit=0,p=0;for(let i=0;i<N;i++){const s=run(i),g=s.run,b={...g.bag};g.day=day;g.drift[0]=id;p=E.driftOdds(g,id);const o=E.grab(s,0);if(o.k==='good'){hit++;for(const k in E.DRIFT[id].gain)a.equal(g.bag[k],b[k]+E.DRIFT[id].gain[k]);}else a.ok(!Object.keys(E.DRIFT[id].gain).some(k=>k!=='wood'&&g.bag[k]>b[k]));if(!E.DRIFT[id].far)a.equal(o.hp,0);}a.equal(p%10,0);shown(p,N,hit,id+day);}
 for(const id in E.EVENTS)for(const c of['a','b']){const e=E.EVENTS[id][c];let hit=0,p=0;for(let i=0;i<N;i++){const s=run(i),g=s.run;g.ev=id;Object.assign(g.bag,{wood:5,rope:5,food:5,water:5});g.hp=6;g.raft=3;p=E.eventOdds(g,c);const o=E.choose(s,c);if(o.k==='good')hit++;}a.equal(p%10,0);a.ok(e.y&&(e.ok>=100||e.n),id+c);if(p>=100)a.equal(hit,N);else shown(p,N,hit,id+c);}
 for(const t of['rain','cold','wind','surge'])for(const[c,made]of[['a',0],['b',0],['a',2]]){let hit=0,p=0;for(let i=0;i<N;i++){const s=nightOf(t,{made:{roof:made,anchor:made},bag:{wood:5,rope:5},g:{rng:i}});p=E.nightOdds(s.run,c);if(E.night(s,c).k==='good')hit++;}shown(p,N,hit,t+c+made);}
 for(const e of E.NIGHTS)for(const c of['a','b']){const s=nightOf('calm',{g:{step:''}});s.run.step='scene';s.run.scene=e.id;const p=E.nightOdds(s.run,c);a.ok(p===100||p%10===0);}
});
test('the forecast is honest and never the same night twice in a row',()=>{
 let hit=0,said=0;for(let i=0;i<3000;i++){const g=run(i).run;a.equal(g.sky[0][1]+g.sky[1][1],100);a.equal(g.sky[0][1]%10,0);said+=g.sky[0][1]/100;if(g.threat===g.sky[0][0])hit++;}a.ok(Math.abs(hit-said)<120,hit+' vs '+said);
 for(let i=0;i<300;i++){const s=run(i),g=s.run,t=g.threat;g.phase='night';g.step='dawn';E.dawn(s);if(t!=='calm')a.notEqual(g.threat,t);}
});
test('cold nights hurt the body, rough seas break the raft, and either one ends the try with its reason',()=>{
 for(const[t,k,other]of[['rain','hp','raft'],['cold','hp','raft'],['wind','raft','hp'],['surge','raft','hp']]){let lost=0;for(let i=0;i<300;i++){const s=nightOf(t,{g:{rng:i}}),b={hp:s.run.hp,raft:s.run.raft};E.night(s,'a');a.equal(s.run[other],b[other],t);lost+=b[k]-s.run[k];}a.ok(lost>60,t+lost);}
 for(let i=0;i<40;i++){const s=nightOf('surge',{g:{rng:i}});s.run.raft=1;E.night(s,'a');if(s.run.phase==='end'){a.equal(s.run.end,'down');a.match(s.run.why,/부서졌어요/);return;}}a.fail('the raft never broke');
});
test('nobody goes down in the first two days',()=>{for(let i=0;i<300;i++){const s=run(i),g=s.run;let n=0;while(g.day<=2&&n++<40){a.notEqual(g.phase,'end');if(g.phase==='day')g.ev?E.choose(s,E.canEvent(g,'b')?'b':'a'):E.grab(s,1);else if(g.phase==='dusk')E.sleep(s);else if(g.step==='dawn')E.dawn(s);else E.night(s,E.canNight(g,'b')&&g.step==='scene'?'b':'a');}}});
test('making things costs no turn, mends the raft, and a shelter wears out',()=>{
 const s=run(),g=s.run;Object.assign(g.bag,{wood:9,rope:9});g.raft=2;const acts=g.acts;E.make(s,'raft');a.equal(g.raft,4);E.make(s,'raft');a.equal(g.raft,5);a.equal(E.canMake(g,'raft'),false);E.make(s,'roof');a.equal(g.acts,acts);a.equal(g.made.roof,2);
 const t=nightOf('rain',{made:{roof:2}});E.night(t,'a');a.equal(t.run.made.roof,1);
});
test('a day brings an event, unseen ones come first, and some choices come back the next day',()=>{
 const s=run(3);for(let k=0;k<4;k++){while(s.run&&s.run.day<=3&&s.run.phase!=='end'){const g=s.run;g.hp=10;g.raft=5;Object.assign(g.bag,{food:9,water:9});if(g.phase==='day')g.ev?E.choose(s,E.canEvent(g,'b')?'b':'a'):E.grab(s,0);else if(g.phase==='dusk')E.sleep(s);else if(g.step==='dawn')E.dawn(s);else E.night(s,E.canNight(g,'a')?'a':'b');}if(k===1)a.ok(new Set(s.seen).size>=7,'첫 두 판에서 거의 겹치지 않는다 '+s.seen);s.run=null;a.ok(E.start(s,'none',k+9));}
 const t=run(5),g=t.run;g.ev='gull';E.choose(t,'a');a.equal(g.next,'birdback');g.phase='night';g.step='dawn';E.dawn(t);a.equal(g.ev,'birdback');a.equal(g.next,'');
 for(const id in E.EVENTS)for(const c of['a','b']){const n=E.EVENTS[id][c].win.next;if(n)a.ok(E.FOLLOW.includes(n));}
 a.equal(new Set(E.ASKS).size,5);for(const x of E.ASKS)a.ok(x.length<=30);
});
test('the two choices always give different kinds of things, and hunger always meets food',()=>{
 const kind=o=>o.win.next?'later':o.win.part?'part':o.win.food||o.win.water?'eat':o.win.hp?'rest':o.win.wood||o.win.rope?'mat':'guard';
 for(const id in E.EVENTS)a.notEqual(kind(E.EVENTS[id].a),kind(E.EVENTS[id].b),id);for(const e of E.NIGHTS)a.ok(e.la&&e.lb&&e.la!==e.lb,e.id);
 for(let i=0;i<400;i++){const s=run(i),g=s.run;for(const day of[1,3,5]){g.day=day;if(i%2)Object.assign(g.bag,{food:0,water:i%3?0:2});g.acts=2;g.phase='day';E.rest(s);a.notEqual(E.KIND[g.drift[0]],E.KIND[g.drift[1]]);if(g.bag.food<1)a.ok(g.drift.some(k=>E.DRIFT[k].gain.food));}}
});
test('parts never overflow, and the words never promise a part that did not come',()=>{
 for(const id in E.EVENTS)for(const c of['a','b'])if(E.EVENTS[id][c].win.part)for(let i=0;i<60;i++){const s=run(i),g=s.run;g.ev=id;Object.assign(g.bag,{part:E.PARTS,rope:3});const o=E.choose(s,c);a.equal(g.bag.part,E.PARTS);if(o.k==='good')a.match(o.text,/부품 대신/);}
});
test('only every other night asks a second time, a shelter needs no choice, and one try stays short',()=>{
 const s=nightOf('wind',{bag:{rope:1}});a.equal(E.canNight(s.run,'b'),false);a.equal(E.night(s,'b'),null);
 const t=nightOf('wind',{bag:{rope:2}});E.night(t,'b');a.ok(t.run.bag.rope<=0);
 const u=nightOf('rain',{bag:{wood:9},made:{roof:2}});a.equal(E.canNight(u.run,'b'),false);
 for(const[day,step]of[[1,'dawn'],[2,'scene'],[3,'dawn'],[4,'scene']]){const v=nightOf('calm',{g:{day}});E.night(v,'a');a.equal(v.run.step,step);}
 let most=0;for(let i=1;i<200;i++){const x=run(i);let taps=0,n=0;while(x.run.phase!=='end'&&x.run.day<=5&&n++<80){const g=x.run;if(g.phase==='day'){taps++;g.ev?E.choose(x,E.canEvent(g,'a')?'a':'b'):E.grab(x,0);}else if(g.phase==='dusk')E.sleep(x);else if(g.step==='dawn')E.dawn(x);else{taps++;E.night(x,E.canNight(g,'a')?'a':'b');}}a.ok(n<80);most=Math.max(most,taps);}a.ok(most<=17,'누르는 횟수 '+most);
});
test('morning takes food and water, and hunger costs strength',()=>{
 const s=nightOf('calm',{bag:{food:1,water:0}});s.run.step='dawn';s.run.hp=8;const o=E.dawn(s);a.equal(o.lack,1);a.equal(s.run.hp,6);a.equal(s.nights,1);
 const b=nightOf('rain',{bag:{food:5,water:5},made:{barrel:1}});b.run.step='dawn';b.run.wet=1;E.dawn(b);a.equal(b.run.bag.water,7);
});
test('the rescue ship needs both the signal and the fifth night',()=>{
 for(const[day,radio,end]of[[5,1,'saved'],[4,1,''],[5,0,'']]){const s=nightOf('calm',{bag:{food:5,water:5},made:{radio},g:{day}});s.run.day=day;s.run.step='dawn';E.dawn(s);a.equal(s.run.end,end);a.equal(s.wins,end?1:0);}
});
test('a failed try still opens the next start, and locked ones stay locked',()=>{
 const s=E.fresh();a.equal(E.start(s,'body',1),false);s.nights=15;a.ok(E.start(s,'body',1));a.equal(s.run.hp,13);a.equal(run(1,'note',25).run.bag.part,1);a.equal(run(1,'rope',8).run.made.anchor,2);a.equal(run(1,'jug',3).run.made.barrel,1);
 const f=nightOf('calm',{bag:{food:0,water:0}});f.run.hp=1;f.run.step='dawn';E.dawn(f);a.match(f.run.why,/먹을 것/);a.equal(f.run.end,'down');a.equal(f.plays,1);a.ok(E.close(f));a.equal(f.run,null);
});
test('the radio quiz is once a day, costs no turn, sends what is missing most, and cannot be re-rolled',()=>{
 const s=run(),g=s.run;Object.assign(g.bag,{food:5,water:0});const acts=g.acts;E.radioCall(s,true);a.equal(g.bag.water,1);a.equal(g.acts,acts);a.equal(E.radioCall(s,true),null);const t=run();E.radioCall(t,false);a.equal(t.run.quiz,0);
 const q=E.pickQuestion(D,[],Math.random,[920102]);a.equal(q.id,920102);a.equal(E.pickQuestion(D,[920102],Math.random,[920058],q.id).id,920102,'보던 문제는 새로 고쳐도 그대로');
 for(const id in E.EVENTS)for(const x of E.EVENTS[id].q||[])a.equal(E.pickQuestion(D,[],Math.random,[x]).id,x,id+' 에 맞는 문제가 있다');
});
test('a save made at any moment opens again exactly as it was; a damaged one starts clean',()=>{
 for(let seed=1;seed<60;seed++){const s=run(seed);let k=seed;const R=()=>(k=(k*16807+11)%2147483647)/2147483647;
  for(let i=0;i<90&&s.run.phase!=='end';i++){const now=JSON.parse(JSON.stringify(s));const back=JSON.parse(JSON.stringify(E.cleanSave(now)));now.run.last=back.run.last=null;a.deepEqual(back,now);const g=s.run;
   if(g.phase==='day'){const m=Object.keys(E.CRAFT).find(x=>E.canMake(g,x));m&&R()<.6?E.make(s,m):g.ev?E.choose(s,E.canEvent(g,'a')&&R()<.6?'a':E.canEvent(g,'b')?'b':'a'):E.grab(s,Math.floor(R()*2));}else if(g.phase==='dusk')E.sleep(s);else if(g.step==='dawn')E.dawn(s);else E.night(s,['a','b'].filter(c=>E.canNight(g,c))[0]);}}
 for(const bad of[null,[],{v:2},{v:1,run:{phase:'day',rng:1}},{v:1,run:{phase:'night',rng:1,step:'x',sky:[['rain',60],['wind',40]],threat:'rain',drift:['plank','rope','constructor']}},{v:1,perk:'note',nights:'<b>'}]){const s=E.cleanSave(bad);a.equal(s.run,null);a.equal(s.perk,'none');a.equal(s.nights,0);}
});
test('difficulty: pressing anything seldom works, care works about half the time, watching the forecast works best',()=>{
 const[r,st,p]=table(1200,'none');a.ok(r.win>.15&&r.win<.38,'random '+r.win);a.ok(st.win>.42&&st.win<.66,'steady '+st.win);a.ok(p.win>.6&&p.win<.8,'plan '+p.win);a.ok(p.win>st.win+.06,'예보를 본 사람이 이긴다 '+p.win+' '+st.win);
 for(const k of['jug','rope','body','note'])a.ok(table(600,k)[2].win>=p.win-.03,k);
});
test('questions need no picture and carry their source; nothing leaves the device',()=>{
 let k=5;const R=()=>(k=(k*16807+11)%2147483647)/2147483647,asked=[];for(let i=0;i<40;i++){const q=E.pickQuestion(D,asked,R);a.ok(!asked.includes(q.id));asked.push(q.id);a.equal(q.choices.filter(c=>c.right).length,1);const o=D.questions.find(x=>x.id===q.id);a.equal(o.requiresMaterial,false);a.match(q.src[0].url,/^https:\/\//);}
 a.doesNotMatch(read('assets/survival.js'),/fetch\(|XMLHttpRequest|sendBeacon|WebSocket|gtag/);const page=read('survival.html');a.match(page,/지어낸 이야기예요/);a.match(page,/만지지 말고 어른에게 알려요/);a.match(page,/실제로 잰 지형이 아니에요/);
 for(const m of read('assets/survival.css').matchAll(/font(?:-size)?:[^;}]*?(\d+)px/g))a.ok(+m[1]>=14,m[0]);
});
test('a night never spills water that is not there',()=>{
 for(let i=0;i<500;i++){const s=nightOf('rain',{g:{rng:i,day:2},bag:{water:0}});E.night(s,'a');if(s.run.phase==='end')continue;a.notEqual(s.run.scene,'jug');a.doesNotMatch(s.run.last.text,/막아 줄 것이 없/);}
});
test('nothing teaches touching wildlife, diving for things, chasing dolphins, or calling for help on a radio that cannot send',()=>{
 const t=read('assets/survival.js')+read('survival.html');a.doesNotMatch(t,/줄을 풀어 주|손을 뻗어 (?:건|잡)|몸과 짐을 묶|돌고래를 따라|물속에서|본부|무전/);a.match(t,/멀리서 조용히 지켜본다/);a.match(t,/듣기만 되는 라디오/);
});
test('the background music is made on the spot, slow, sparse and never loud',()=>{
 a.equal(E.TUNE.length,8);for(let i=1;i<E.TUNE.length;i++)a.ok(E.TUNE[i][1]-E.TUNE[i-1][1]>=3,'at least three seconds between notes');a.ok(E.TUNE.every(n=>n[0]<=330));a.ok(E.TUNE_LEN>E.TUNE.at(-1)[1]);
 const t=read('assets/survival.js');a.doesNotMatch(t,/\.mp3|new Audio\(/);a.match(t,/mus\.set\([^;]*s\.sound\)/,'follows the sound switch');a.match(t,/document\.hidden\)\{if\(ac\)ac\.suspend/,'stops when the page is left');
});
