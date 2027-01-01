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
 a.equal(look(),'1|4|raft|load|vest');a.ok(E.home(s).won);a.equal(E.depart(s,4),true,'the windy water opens');s.run=null;
 Object.assign(s.bag,E.STAGES[4].need);a.ok(E.build(s));a.equal(look(),'1|5|small|load|vest');a.equal(E.depart(s,5),true,'the last water stays open');a.equal(s.run.stage,4);
});
test('each save hides its own meaning behind the signs, and every meaning is used once',()=>{
 const seen=new Set();for(let seed=1;seed<60;seed++){const s=ready(seed);for(const st of[1,2,3,4]){const ids=E.STAGES[st].signs.map(x=>E.nature(s,st,x[0]).id);a.equal(new Set(ids).size,6);if(st===1)seen.add(ids.join());a.deepEqual(ids,E.STAGES[st].signs.map(x=>E.nature(s,st,x[0]).id));}}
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
  for(let i=0;i<200&&s.stage<5;i++){
   const back=E.cleanSave(JSON.parse(JSON.stringify(s)));if(back.run)delete back.run.last;const now=JSON.parse(JSON.stringify(s));if(now.run){delete now.run.last;now.run.seen=now.run.seen||0;now.run.won=now.run.won||0;}a.deepEqual(back,now);
   const p=E.pending(s);if(p){E.decide(s,R()<.5?p.a[0]:p.b[0]);continue;}if(!s.run){for(const k in E.needs(s))s.bag[k]+=2;if(!E.build(s))E.depart(s,Math.floor(R()*1e9));continue;}
   const r=s.run;if(r.phase==='fork')r.step&&R()<.2?E.home(s):E.go(s,Math.floor(R()*r.opts.length));else if(r.phase==='event')E.meet(s,R()<.5?'a':'b');else if(r.phase==='rock')E.spot(s,r.rocks[Math.floor(R()*3)]);else if(r.phase==='quiz')E.rescue(s,R()<.5);else E.home(s);
  }}
});
test('a damaged save falls back safely and never invents progress',()=>{
 for(const bad of[null,'x',[],{},{v:2,stage:9},{v:1,stage:'<b>',bag:{wood:-4,rope:'9'},tools:'x',run:{phase:'fork',rng:1,stage:1,opts:['?']}}]){const s=E.cleanSave(bad,7);a.equal(s.stage,1);a.equal(s.boat,'');a.equal(s.run,null);a.equal(s.bag.wood,0);a.equal(s.seed,7);}
 const s=E.cleanSave({v:1,stage:99,boat:'<img>',style:'load',first:'food',suit:'x',rocks:['samhyeong'],bag:{wood:1e9}});a.equal(s.stage,10);a.equal(s.boat,'raft');a.equal(s.suit,'vest');a.equal(s.bag.wood+s.store.wood,9999);
});
test('difficulty: every stage takes more trips and fails more often than the one before',()=>{
 const[random,careful,notes,kid]=table(500,{},['random','careful','notes','kid']);for(const x of[random,careful,notes,kid])a.equal(x.done,1);
 for(const x of[random,notes,kid])for(const k of[2,3,4])a.ok(x['f'+k]>x['f'+(k-1)]-.3,x.who+' falls '+[1,2,3,4].map(i=>x['f'+i].toFixed(1)));
 for(const k of[2,3,4])a.ok(kid['s'+k]>kid['s'+(k-1)],'kid trips at '+k);
 a.ok(notes.s1>=2&&notes.s1<=3&&kid.s1<=3&&kid.f1<4,'stage one ends in two or three trips');a.ok(kid.f4>15);
 a.ok(careful.trips>notes.trips*1.35&&random.trips>notes.trips*1.8,'the notebook itself must matter');
});
test('no trick beats playing: one step at a time never ends, and never turning back costs far more',()=>{
 const[one,never]=table(120,{limit:60},['onestep','never']),[kid]=table(300,{},['kid']);a.equal(one.done,0);a.ok(never.trips>kid.trips*1.4&&never.falls>kid.falls*5);
});
test('stage two: at low tide two marked signs trade meanings, and the notebook follows the meaning',()=>{
 for(let seed=1;seed<40;seed++){const s=ready(seed,{stage:2,style:'light'}),[x,y]=E.swaps(s);a.notEqual(x,y);a.equal(E.nature(s,2,x).good,1);a.equal(E.nature(s,2,y).good,0);a.deepEqual(E.swaps(s),[x,y]);
  E.depart(s,seed);s.run.turn=0;const other=E.STAGES[2].signs.map(q=>q[0]).find(q=>q!==x&&q!==y);
  for(const[step,low]of[[0,false],[2,false],[3,true],[5,true],[6,false],[9,true]]){s.run.step=step;a.equal(E.lowTide(s.run),low);a.equal(E.meaning(s,x),low?y:x);a.equal(E.meaning(s,y),low?x:y);a.equal(E.meaning(s,other),other);}
  s.run.step=3;s.run.met=1;s.run.opts=[x,y];const o=E.go(s,0);a.equal(o.key,y);a.equal(s.notes[2][y][o.k],1);a.equal(s.notes[2][x],undefined);}
});
test('stage three: the fog covers a step every two steps and the way home costs that much',()=>{
 const s=ready(3,{stage:3,style:'light',suit:'vest'});E.depart(s,2);a.deepEqual([0,1,2,5,8].map(x=>(s.run.step=x,E.covered(s.run))),[0,0,1,2,4]);
 s.run.hp=5;s.run.got.clue=4;const o=E.home(s);a.equal(o.fell,false);a.equal(o.fog,4);a.equal(s.bag.clue,4);
 for(const[ok,left]of[[true,8],[false,6]]){const q=ready(3,{stage:3,style:'light',suit:'vest'});q.bag.clue=4;E.depart(q,2);Object.assign(q.run,{step:8,hp:3});q.run.got.clue=4;a.deepEqual(E.home(q),{quiz:true});const z=E.cleanSave(JSON.parse(JSON.stringify(q)));a.ok(E.rescue(z,ok));a.equal(E.home(z).fell,!ok);a.equal(z.bag.clue,left);}
 const h=ready(3,{stage:3,style:'light',helped:1});E.depart(h,2);Object.assign(h.run,{phase:'event',event:'thanks',step:6,met:1,at:6});a.ok(E.meet(h,'a'));a.equal(E.covered(h.run),0);a.equal(h.helped,2);
});
test('stage four: against the wind costs two and finds one more, with the wind costs nothing',()=>{
 const s=ready(3,{stage:4,style:'load',suit:'vest',tools:['flag']});E.depart(s,2);s.run.turn=1;a.equal(E.windOf(s.run),1);a.deepEqual([0,1,2].map(i=>E.sail(s.run,i)),[-1,0,1]);s.run.step=2;a.equal(E.windOf(s.run),-1);s.run.calm=4;a.equal(E.windOf(s.run),0);
 for(const[i,hp]of[[0,-2],[1,-1],[2,0]]){let k=0,q,o;do{q=ready(++k,{stage:4,style:'load',tools:['flag']});E.depart(q,k);q.run.turn=1;q.run.hp=7;q.run.at=6;o=E.go(q,i);}while(o.k!=='find');a.equal(o.hp,hp);a.equal(Object.values(o.got).reduce((x,y)=>x+y,0),i?2:3);}
});
test('leftovers stay in the store: they pay for tools but never for the next stage',()=>{
 const s=ready(2);s.bag={wood:20,rope:20,buoy:20,cloth:20,clue:0};a.ok(E.build(s));a.equal(Object.values(s.bag).reduce((x,y)=>x+y,0),0);a.equal(s.store.wood,15);a.equal(s.store.buoy,18);E.decide(s,'load');a.equal(E.canBuild(s),false);a.ok(E.make(s,'staff'));a.equal(s.store.wood,12);a.equal(s.bag.wood,0);
});
test('a save from before the new rules keeps its finish, its things and the trip it was on',()=>{
 const bag={wood:31,rope:12,buoy:5,cloth:7,clue:2},old={v:1,stage:4,boat:'raft',style:'load',suit:'vest',first:'food',seed:77,bag,tools:['staff','line'],notes:{1:{bird:{find:3,big:1,rest:0,quiet:0,nest:0,hit:0}}},rocks:['sutdol','chotdae','samhyeong'],trips:14,falls:3,best:9,asked:[],lastEvent:'net',sound:true,run:{stage:3,step:8,hp:2,got:{wood:1,rope:0,buoy:0,cloth:0,clue:6},rng:5,opts:['echo','dark'],trail:[['echo','find',2,0]],phase:'fork',food:0,quiz:0,peek:0,event:'',met:1,rocks:[]}};
 const s=E.cleanSave(old);a.deepEqual([s.stage,s.boat,s.style,s.suit],[4,'raft','load','vest']);a.deepEqual(s.store,bag);a.equal(s.rocks.length,3);a.equal(s.best,9);a.ok(s.run,'the trip goes on');a.equal(E.covered(s.run),0,'an old trip keeps its old rule');const o=E.home(s);a.equal(o.fell,false);a.equal(s.store.wood,32);a.deepEqual(E.cleanSave(JSON.parse(JSON.stringify(s))).store,s.store,'moved only once');
 const two=E.cleanSave({...old,stage:2,suit:'',rocks:[],run:null});a.deepEqual(two.bag,bag,'an unfinished stage keeps what it gathered');
 const rock=E.cleanSave({...old,stage:3,rocks:[],bag:{...bag,clue:7},run:{...old.run,phase:'rock',got:{},rocks:['sutdol','chotdae','dongnip']}});a.equal(rock.run.phase,'rock');
});
test('the first fork of the first trip shows only kind signs',()=>{for(let i=1;i<50;i++){const s=ready(i);E.depart(s,i);a.ok(s.run.opts.length===2&&s.run.opts.every(x=>E.nature(s,1,x).good));}});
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
