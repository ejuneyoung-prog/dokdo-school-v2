'use strict';
const{test}=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const E=require('../assets/survival.js'),D=require('../assets/course-data.js'),{table}=require('../tools/survival_sim.cjs');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const run=(seed=1,perk='none',nights=0)=>{const s=E.fresh();s.nights=nights;a.ok(E.start(s,perk,seed));return s;};
const nightOf=(threat,o={})=>{const s=run(4),g=s.run;Object.assign(g,{day:3,threat,phase:'dusk',hp:10},o.g);Object.assign(g.made,o.made);Object.assign(g.bag,o.bag);E.sleep(s);return s;};
test('a day is two choices between two things, and the rest float away',()=>{
 const s=run(),g=s.run;a.equal(g.drift.length,2);a.equal(new Set(g.drift).size,2);for(let i=0;i<2;i++){a.equal(g.phase,'day');E.rest(s);}a.equal(g.phase,'dusk');a.equal(E.grab(s,0),null);a.equal(E.rest(s),null);
});
test('near things are safe, far things can hurt, and what is written is what you get',()=>{
 for(const id in E.DRIFT){const d=E.DRIFT[id];if(d.blur||d.bird)continue;let hurt=0;for(let i=0;i<400;i++){const s=run(i),g=s.run,before={...g.bag};g.drift[0]=id;const o=E.grab(s,0);if(o.hp<0)hurt++;for(const k in d.gain)a.equal(g.bag[k],before[k]+d.gain[k]);}a.ok(Math.abs(hurt/4-(d.risk||0))<8,id+' '+hurt/4);}
});
test('the forecast is honest: the likely night comes about as often as it says',()=>{
 let hit=0,said=0;for(let i=0;i<3000;i++){const g=run(i).run;a.equal(g.sky[0][1]+g.sky[1][1],100);said+=g.sky[0][1]/100;if(g.threat===g.sky[0][0])hit++;}a.ok(Math.abs(hit-said)<120,hit+' vs '+said);
 const s=run(2);s.run.drift[0]='bird';E.grab(s,0);a.equal(s.run.tip,1);a.equal(s.run.birds,1);
});
test('the right defence softens its own storm only, and wears out',()=>{
 const mean=(threat,made)=>{let t=0;for(let i=0;i<400;i++){const s=nightOf(threat,{made,g:{rng:i}});t+=E.night(s,'a').hp;}return t/400;};
 a.ok(mean('rain',{roof:2})>-1);a.ok(mean('rain',{anchor:2})<-1.5);a.ok(mean('wind',{anchor:2})>-1);
 const s=nightOf('rain',{made:{roof:2}});E.night(s,'a');a.equal(s.run.made.roof,1);
});
test('at night materials help at a price, a shelter needs no choice, and only every other night asks again',()=>{
 const s=nightOf('wind',{bag:{rope:1}});a.equal(E.canNight(s.run,'b'),false);a.equal(E.night(s,'b'),null);
 const t=nightOf('wind',{bag:{rope:2}});E.night(t,'b');a.equal(t.run.bag.rope,0);
 const u=nightOf('rain',{bag:{wood:9},made:{roof:2}});a.equal(E.canNight(u.run,'b'),false);a.equal(E.canNight(u.run,'c'),false);
 for(const[day,step]of[[1,'dawn'],[2,'scene'],[3,'dawn'],[4,'scene']]){const v=nightOf('calm',{g:{day}});E.night(v,'a');a.equal(v.run.step,step);}
 let most=0,sum=0,n=0;for(let i=1;i<200;i++){const x=run(i);let taps=0;while(x.run.phase!=='end'&&x.run.day<=5){const g=x.run;if(g.phase==='day'){taps++;E.grab(x,0);}else if(g.phase==='dusk')E.sleep(x);else if(g.step==='dawn')E.dawn(x);else{if(g.step==='scene'||E.canNight(g,'b'))taps++;E.night(x,E.canNight(g,'a')?'a':'b');}}if(x.run.phase!=='end'||x.run.day>=5){sum+=taps;n++;most=Math.max(most,taps);}}a.ok(most<=17&&sum/n<=16,'choices in one try '+most+' '+sum/n);
});
test('morning takes food and water, and hunger costs strength',()=>{
 const s=nightOf('calm',{bag:{food:1,water:0},g:{step:'dawn'}});s.run.step='dawn';s.run.hp=8;const o=E.dawn(s);a.equal(o.lack,1);a.equal(s.run.hp,7);a.equal(s.nights,1);
 const b=nightOf('rain',{bag:{food:5,water:5},made:{barrel:1}});b.run.step='dawn';b.run.wet=1;E.dawn(b);a.equal(b.run.bag.water,7);
});
test('the rescue ship needs both the radio and the fifth night',()=>{
 for(const[day,radio,end]of[[5,1,'saved'],[4,1,''],[5,0,'']]){const s=nightOf('calm',{bag:{food:5,water:5},made:{radio},g:{day}});s.run.day=day;s.run.step='dawn';E.dawn(s);a.equal(s.run.end,end);a.equal(s.wins,end?1:0);}
});
test('a failed try still opens the next start, and locked ones stay locked',()=>{
 const s=E.fresh();a.equal(E.start(s,'body',1),false);s.nights=15;a.ok(E.start(s,'body',1));a.equal(s.run.hp,13);a.equal(run(1,'note',25).run.bag.part,1);a.equal(run(1,'rope',8).run.made.anchor,2);a.equal(run(1,'jug',3).run.made.barrel,1);
 const f=nightOf('rain',{g:{hp:1,day:6}});f.run.hp=1;f.run.rng=3;f.run.made.roof=0;E.night(f,'a');a.equal(f.run.end,'down');a.equal(f.plays,1);a.ok(E.close(f));a.equal(f.run,null);
});
test('headquarters answers once a day and does not cost an action',()=>{
 const s=run(),g=s.run,w=g.bag.water;E.radioCall(s,true,'water');a.equal(g.bag.water,w+2);a.equal(g.acts,2);a.equal(E.radioCall(s,true,'water'),null);const t=run();E.radioCall(t,false);a.equal(t.run.quiz,0);
});
test('a save made at any moment opens again exactly as it was; a damaged one starts clean',()=>{
 for(let seed=1;seed<60;seed++){const s=run(seed);let k=seed;const R=()=>(k=(k*16807+11)%2147483647)/2147483647;
  for(let i=0;i<90&&s.run.phase!=='end';i++){const now=JSON.parse(JSON.stringify(s));const back=JSON.parse(JSON.stringify(E.cleanSave(now)));now.run.last=back.run.last=null;a.deepEqual(back,now);const g=s.run;
   if(g.phase==='day'){const m=Object.keys(E.CRAFT).find(x=>E.canMake(g,x));m&&R()<.6?E.make(s,m):E.grab(s,Math.floor(R()*2));}else if(g.phase==='dusk')E.sleep(s);else if(g.step==='dawn')E.dawn(s);else E.night(s,['a','b'].filter(c=>E.canNight(g,c))[0]);}}
 for(const bad of[null,[],{v:2},{v:1,run:{phase:'day',rng:1}},{v:1,run:{phase:'night',rng:1,step:'x',sky:[['rain',60],['wind',40]],threat:'rain',drift:['plank','rope','constructor']}},{v:1,perk:'note',nights:'<b>'}]){const s=E.cleanSave(bad);a.equal(s.run,null);a.equal(s.perk,'none');a.equal(s.nights,0);}
});
test('difficulty: even careless play sometimes makes it, a little care nearly always does',()=>{
 const[r,st,p]=table(600,'none');a.ok(r.win>.25&&r.win<.55,'random '+r.win);a.ok(st.win>.8,'steady '+st.win);a.ok(p.win>.93,'plan '+p.win);
 for(const k of['jug','rope','body','note'])a.ok(table(600,k)[2].win>=p.win-.02,k);
});
test('questions need no picture and carry their source; nothing leaves the device',()=>{
 let k=5;const R=()=>(k=(k*16807+11)%2147483647)/2147483647,asked=[];for(let i=0;i<40;i++){const q=E.pickQuestion(D,asked,R);a.ok(!asked.includes(q.id));asked.push(q.id);a.equal(q.choices.filter(c=>c.right).length,1);const o=D.questions.find(x=>x.id===q.id);a.equal(o.requiresMaterial,false);a.match(q.src[0].url,/^https:\/\//);}
 a.doesNotMatch(read('assets/survival.js'),/fetch\(|XMLHttpRequest|sendBeacon|WebSocket|gtag/);const page=read('survival.html');a.match(page,/지어낸 이야기예요/);a.match(page,/만지지 말고 어른에게 알려요/);a.match(page,/실제로 잰 지형이 아니에요/);
 for(const m of read('assets/survival.css').matchAll(/font(?:-size)?:[^;}]*?(\d+)px/g))a.ok(+m[1]>=14,m[0]);
});
test('a night never spills water that is not there',()=>{
 for(let i=0;i<500;i++){const s=nightOf('rain',{g:{rng:i,day:2},bag:{water:0}});E.night(s,'a');if(s.run.phase==='end')continue;a.notEqual(s.run.scene,'jug');a.doesNotMatch(s.run.last.text,/막아 줄 것이 없/);}
});
test('the game never rewards touching a caught bird or reaching into the dark sea',()=>{const t=read('assets/survival.js');a.doesNotMatch(t,/줄을 풀어 주|손을 뻗어|몸과 짐을 묶/);a.match(t,/바닷새를 본부에 알리기/);});
test('the background music is made on the spot, slow, sparse and never loud',()=>{
 a.equal(E.TUNE.length,8);for(let i=1;i<E.TUNE.length;i++)a.ok(E.TUNE[i][1]-E.TUNE[i-1][1]>=3,'at least three seconds between notes');a.ok(E.TUNE.every(n=>n[0]<=330));a.ok(E.TUNE_LEN>E.TUNE.at(-1)[1]);
 const t=read('assets/survival.js');a.doesNotMatch(t,/\.mp3|new Audio\(/);a.match(t,/mus\.set\([^;]*s\.sound\)/,'follows the sound switch');a.match(t,/document\.hidden\)\{if\(ac\)ac\.suspend/,'stops when the page is left');
});
