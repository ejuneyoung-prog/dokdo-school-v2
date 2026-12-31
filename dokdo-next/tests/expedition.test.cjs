'use strict';
const{test}=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const E=require('../assets/expedition.js'),D=require('../assets/course-data.js'),{play,table}=require('../tools/expedition_sim.cjs');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const ready=(seed,o={})=>Object.assign(E.fresh(seed),{first:'water'},o);
const fork=(s,hp=9)=>{s.run.hp=hp;s.run.phase='fork';s.run.opts=E.STAGES[s.run.stage].signs.slice(0,3).map(x=>x[0]);return s;};

test('the saved boxes the world reads keep their names and values through the three stages',()=>{
 const s=E.fresh(5),look=()=>[s.v,s.stage,s.boat,s.style,s.suit].join('|');a.equal(E.KEY,'dokdo-expedition-v1');a.equal(look(),'1|1|||');
 a.equal(E.depart(s,1),false,'the first choice comes first');a.equal(E.decide(s,'load'),false);a.ok(E.decide(s,'food'));
 a.equal(E.build(s),false);Object.assign(s.bag,E.STAGES[1].need);a.ok(E.build(s));a.equal(look(),'1|2|raft||');
 a.ok(E.decide(s,'load'));Object.assign(s.bag,E.STAGES[2].need);a.ok(E.build(s));a.equal(look(),'1|3|raft|load|vest');
 for(const r of E.ROCKS){if(!s.run)E.depart(s,3);s.run.phase='rock';s.run.rocks=E.ROCKS.map(x=>x.id);s.run.got.clue=r.need;a.equal(E.spot(s,r.id).k,'rock');}
 a.equal(look(),'1|4|raft|load|vest');a.ok(E.home(s).won);a.equal(E.depart(s,4),true,'the misty water stays open after the last stage');
});
test('each save hides its own meaning behind the signs, and every meaning is used once',()=>{
 const seen=new Set();for(let seed=1;seed<60;seed++){const s=ready(seed);for(const st of[1,2,3]){const ids=E.STAGES[st].signs.map(x=>E.nature(s,st,x[0]).id);a.equal(new Set(ids).size,6);if(st===1)seen.add(ids.join());a.deepEqual(ids,E.STAGES[st].signs.map(x=>E.nature(s,st,x[0]).id));}}
 a.ok(seen.size>40);for(const n of E.NATURE)a.equal(E.KINDS.reduce((t,k)=>t+n[k],0),100,n.id);
});
test('what happened on a path is written in the notebook',()=>{
 const s=ready(9);E.depart(s,77);const id=s.run.opts[0],o=E.go(s,0);a.equal(s.notes[1][id][o.k],1);a.equal(o.sign,id);a.equal(s.run.trail.length,1);
});
test('going home keeps everything; falling loses half, or a quarter with the safety line',()=>{
 for(const[tools,left]of[[[],5],[['line'],7]]){const s=ready(3,{tools});E.depart(s,1);a.equal(E.home(s),null,'nothing to bring home before the first step');fork(s);E.go(s,0);s.run.got={wood:10,rope:0,buoy:0,cloth:0,clue:0};s.run.phase='fallen';const o=E.home(s);a.equal(o.fell,true);a.equal(s.bag.wood,left);a.equal(s.falls,1);}
 const s=ready(3);E.depart(s,1);s.run.step=1;s.run.got.wood=10;E.home(s);a.equal(s.bag.wood,10);a.equal(s.falls,0);
});
test('a tired explorer gets one question: right goes on, and the second time there is none',()=>{
 let s,i=0;do{s=ready(++i);E.depart(s,i);fork(s,1);E.go(s,0);}while(s.run.phase!=='quiz');
 a.equal(E.go(s,0),null);a.equal(E.home(s),null);a.ok(E.rescue(s,true));a.equal(s.run.hp,2);a.notEqual(s.run.phase,'quiz');
 i=0;do{s=ready(++i);E.depart(s,i);s.run.quiz=1;fork(s,1);E.go(s,0);}while(s.run.hp>0);a.equal(s.run.phase,'fallen');
 i=0;do{s=ready(++i);E.depart(s,i);fork(s,1);E.go(s,0);}while(s.run.phase!=='quiz');E.rescue(s,false);a.equal(s.run.phase,'fallen');
});
test('the first choices and the tools change later expeditions',()=>{
 a.equal(E.maxHp(ready(1)),E.maxHp(ready(1,{first:'food'}))+2);
 const f=ready(1,{first:'food'});E.depart(f,2);a.equal(E.eat(f),false,'not when already full');f.run.hp=2;a.ok(E.eat(f));a.equal(f.run.hp,5);a.equal(E.eat(f),false);
 const l=ready(1,{stage:2,style:'light',tools:['flag']});E.depart(l,2);a.equal(l.run.opts.length,3);let s,i=0,o;
 do{s=ready(++i,{stage:2,style:'light'});E.depart(s,i);o=E.go(s,0);}while(o.k!=='quiet');a.equal(o.hp,0,'two free steps');
 const hit=x=>{let k=0,q,v;do{q=ready(++k,{stage:2,...x});E.depart(q,k);q.run.step=3;q.run.met=1;q.run.hp=8;v=E.go(q,0);}while(v.k!=='hit');return v.hp;};
 a.equal(hit({style:'light'}),-3);a.equal(hit({style:'load'}),-4);a.equal(hit({style:'light',tools:['staff']}),-2);
 const m=ready(1);a.equal(E.make(m,'staff'),false);m.bag.wood=3;m.bag.rope=1;a.ok(E.make(m,'staff'));a.equal(m.bag.wood,0);m.bag.wood=9;m.bag.rope=9;a.equal(E.make(m,'staff'),false,'once is enough');
});
test('a wrong rock costs strength and can be tried again only after another step',()=>{
 const s=ready(4,{stage:3,style:'light',suit:'vest'});E.depart(s,8);s.run.step=2;s.run.hp=9;s.run.phase='rock';s.run.rocks=['chotdae','sutdol','dongnip'];s.bag.clue=4;s.run.got.clue=5;
 a.equal(E.spot(s,'dongnip').k,'miss');a.equal(s.run.hp,7);a.equal(s.run.phase,'fork');E.go(s,0);if(s.run.phase==='quiz')return;a.equal(s.run.phase,'rock');
 a.equal(E.spot(s,'sutdol').k,'rock');a.ok(s.bag.clue>=0&&s.run.got.clue>=0);a.deepEqual(s.rocks,['sutdol']);
});
test('a save made at any moment opens again exactly as it was',()=>{
 for(let seed=1;seed<80;seed++){const s=E.fresh(seed);let k=seed;const R=()=>(k=(k*16807+11)%2147483647)/2147483647;
  for(let i=0;i<120&&s.stage<4;i++){
   const back=E.cleanSave(JSON.parse(JSON.stringify(s)));if(back.run)delete back.run.last;const now=JSON.parse(JSON.stringify(s));if(now.run){delete now.run.last;now.run.seen=now.run.seen||0;now.run.won=now.run.won||0;}a.deepEqual(back,now);
   const p=E.pending(s);if(p){E.decide(s,R()<.5?p.a[0]:p.b[0]);continue;}if(!s.run){for(const k in E.needs(s))s.bag[k]+=2;if(!E.build(s))E.depart(s,Math.floor(R()*1e9));continue;}
   const r=s.run;if(r.phase==='fork')r.step&&R()<.2?E.home(s):E.go(s,Math.floor(R()*r.opts.length));else if(r.phase==='event')E.meet(s,R()<.5?'a':'b');else if(r.phase==='rock')E.spot(s,r.rocks[Math.floor(R()*3)]);else if(r.phase==='quiz')E.rescue(s,R()<.5);else E.home(s);
  }}
});
test('a damaged save falls back safely and never invents progress',()=>{
 for(const bad of[null,'x',[],{},{v:2,stage:9},{v:1,stage:'<b>',bag:{wood:-4,rope:'9'},tools:'x',run:{phase:'fork',rng:1,stage:1,opts:['?']}}]){const s=E.cleanSave(bad,7);a.equal(s.stage,1);a.equal(s.boat,'');a.equal(s.run,null);a.equal(s.bag.wood,0);a.equal(s.seed,7);}
 const s=E.cleanSave({v:1,stage:99,boat:'<img>',style:'load',first:'food',suit:'x',rocks:['samhyeong'],bag:{wood:1e9}});a.equal(s.stage,10);a.equal(s.boat,'raft');a.equal(s.suit,'vest');a.equal(s.bag.wood,9999);
});
test('difficulty: careless picking fails many times, and reading the notebook clearly helps',()=>{
 const[random,careful,notes]=table(400);for(const x of[random,careful,notes])a.equal(x.done,1);
 a.ok(random.falls>=5,'careless falls '+random.falls);a.ok(notes.falls<1);a.ok(random.trips>notes.trips*1.8,random.trips+' vs '+notes.trips);a.ok(careful.trips>notes.trips*1.35,'the notebook itself must matter: '+careful.trips+' vs '+notes.trips);
 a.ok(notes.s1>=3&&notes.s1<=7&&notes.s2<=5&&notes.s3<=6);
});
test('no opening choice is plainly the wrong one',()=>{
 const t=[];for(const first of['water','food'])for(const style of['load','light'])t.push(table(400,{first,style})[2].trips);a.ok(Math.max(...t)<Math.min(...t)*1.3,t.map(x=>x.toFixed(1)).join());
});
test('questions need no picture and carry their source',()=>{
 let k=5;const R=()=>(k=(k*16807+11)%2147483647)/2147483647,asked=[];for(let i=0;i<40;i++){const q=E.pickQuestion(D,asked,R);a.ok(!asked.includes(q.id));asked.push(q.id);a.equal(q.choices.filter(c=>c.right).length,1);const o=D.questions.find(x=>x.id===q.id);a.equal(o.requiresMaterial,false);a.equal(q.choices.find(c=>c.right).text,o.ko.choices[o.answer]);a.match(q.src[0].url,/^https:\/\//);}a.equal(E.pickQuestion(null,[],R),null);
});
test('rock facts are the ones the app already cites, and the screen says what is made up',()=>{
 const cards=JSON.parse(read('gangchi.html').match(/<script type="application\/json" id="facts">([\s\S]*?)<\/script>/)[1]).cards;
 for(const id of['chotdae','samhyeong']){const r=E.ROCKS.find(x=>x.id===id),card=cards.find(x=>x.title===r.name);a.equal(r.fact,card.body);a.deepEqual(E.SRC[r.src],[card.source_name,card.source_url]);}
 for(const k of['sutdol','arch','reserve'])a.deepEqual(E.SRC[k],[D.sources[k].title,D.sources[k].url]);
 const page=read('expedition.html');for(const k in E.SRC)a.ok(page.replace(/&amp;/g,'&').includes(E.SRC[k][1]),k);a.match(page,/지어낸 이야기예요/);a.match(page,/천연보호구역이라 돌, 풀, 동물은 가져가지 않아요/);
 a.doesNotMatch(read('assets/expedition.js'),/fetch\(|XMLHttpRequest|sendBeacon|WebSocket|gtag/);
});
test('nothing on the screen is smaller than 14px',()=>{for(const m of read('assets/expedition.css').matchAll(/font(?:-size)?:[^;}]*?(\d+)px/g))a.ok(+m[1]>=14,m[0]);});
