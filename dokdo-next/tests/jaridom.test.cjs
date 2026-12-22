'use strict';
const{test}=require('node:test'),a=require('node:assert/strict');
const J=require('../assets/jaridom.js'),D=require('../assets/course-data.js');
// 쓰레기는 모자라면 다시 채워지므로, 구석에 놓인 아주 작은 것으로 자리를 채워 둔다.
const calm=g=>{g.junk=Array.from({length:60},()=>({x:20,y:20,k:'bag',r:1,vx:0,vy:0,ph:0}));g.rivals.forEach(r=>r.wait=1e9);return g;};
test('a run starts with one fish and the shoal follows the path the leader swam',()=>{
 const g=calm(J.create(3));a.equal(g.me.n,1);g.food.length=0;J.grow(g,9);
 const path=[];for(let i=0;i<240;i++){g.food.length=0;J.step(g,1/60,{want:Math.sin(i/30)});path.push([g.me.x,g.me.y]);}
 for(let k=1;k<=J.rows(g.me.n);k++){const p=J.at(g.me,17*k);a.ok(Math.min(...path.map(([x,y])=>Math.hypot(x-p.x,y-p.y)))<3,'row '+k+' left the path');}
});
test('rows sit an even distance apart however fast the frames come',()=>{
 for(const dt of[1/120,1/60,1/24]){const g=calm(J.create(5));J.grow(g,19);for(let t=0;t<4;t+=dt){g.food.length=0;J.step(g,dt,{want:0});}
  const p=[1,2,3,4].map(k=>J.at(g.me,17*k));for(let i=1;i<4;i++)a.ok(Math.abs(Math.hypot(p[i].x-p[i-1].x,p[i].y-p[i-1].y)-17)<.6);}
});
test('plankton adds one, Dokdo shrimp adds five, and each goal opens the next sea',()=>{
 const g=calm(J.create(7));g.food=[{x:g.me.x,y:g.me.y,ph:0,kind:0}];g.shrimp.length=0;J.step(g,1/60,{});a.equal(g.me.n,2);
 calm(g);g.shrimp=[{x:g.me.x,y:g.me.y,a:0,ph:0}];g.food.length=0;J.step(g,1/60,{});a.equal(g.me.n,7);
 J.grow(g,J.SEAS[0].goal-g.me.n);a.equal(g.sea,1);a.ok(g.junk.length>=J.SEAS[1].junk);
 J.grow(g,1000);a.equal(g.state,'over');a.equal(g.won,true);a.equal(g.me.n,300);
});
test('nothing dangerous appears next to the player',()=>{
 for(let s=1;s<40;s++){const g=J.create(s);for(const j of g.junk)a.ok(Math.hypot(j.x-g.me.x,j.y-g.me.y)>300);for(const r of g.rivals)a.ok(Math.hypot(r.x-g.me.x,r.y-g.me.y)>300);}
});
test('a crash waits for the answer: right keeps half, wrong ends, and the pause is safe',()=>{
 const g=calm(J.create(9));J.grow(g,20);g.junk.push({x:g.me.x,y:g.me.y,k:'net',r:30,vx:0,vy:0,ph:0});J.step(g,1/60,{});
 a.equal(g.state,'crash');a.equal(g.hit,'net');const t=g.t;J.step(g,1,{});a.equal(g.t,t);
 const n=g.me.n;J.rescue(g,true);a.equal(g.state,'play');a.equal(g.me.n,Math.ceil(n/2));a.ok(g.me.inv>0);a.equal(g.peak,n);
 for(const j of g.junk)a.ok(Math.hypot(j.x-g.me.x,j.y-g.me.y)>=160);
 g.state='crash';J.rescue(g,false);a.equal(g.state,'over');a.equal(g.won,false);
});
test('another shoal that runs into mine scatters into food; the bigger shoal wins head on',()=>{
 const g=calm(J.create(11));J.grow(g,25);for(let i=0;i<200;i++){g.food.length=0;g.shrimp.length=0;J.step(g,1/60,{want:0});}
 const p=J.at(g.me,60),r=g.rivals[0];r.wait=0;r.x=p.x;r.y=p.y;const before=g.me.n;J.step(g,1/60,{});
 a.equal(g.state,'play');a.ok(r.wait>0);a.equal(g.me.n>=before,true);a.ok(g.events.some(e=>e.k==='scatter'));
});
test('a sprint trades fish for speed and stops at the smallest shoal',()=>{
 const g=calm(J.create(13));J.grow(g,9);for(let i=0;i<60*8;i++){g.food.length=0;g.shrimp.length=0;J.step(g,1/60,{want:i/40,boost:true});g.me.inv=1;}
 a.equal(g.me.n,J.BOOST_MIN);
});
test('questions never need a hidden picture, are not repeated, and carry their source',()=>{
 const used=[];let k=0;const R=()=>(k=(k*16807+11)%2147483647)/2147483647;
 for(let i=0;i<60;i++){const q=J.pickQuestion(D,used,R);a.ok(q);a.ok(!used.includes(q.id));used.push(q.id);a.equal(q.choices.filter(c=>c.right).length,1);
  const o=D.questions.find(x=>x.id===q.id);a.equal(o.requiresMaterial,false);a.equal(q.choices.find(c=>c.right).text,o.ko.choices[o.answer]);a.match(q.src[0].url,/^https:\/\//);}
 a.equal(J.pickQuestion(null,[],R),null);
});
test('the record keeps the best and survives a damaged save',()=>{
 a.deepEqual(J.cleanSave('x'),{best:0,sea:0,wins:0,time:0,sound:true});
 a.deepEqual(J.cleanSave({best:1e9,sea:'<b>',wins:-3,time:NaN,sound:false}),{best:300,sea:0,wins:0,time:0,sound:false});
 const g=J.create(1);g.peak=44;g.sea=1;let r=J.record({best:60},g);a.equal(r.newBest,false);a.equal(r.save.best,60);a.equal(r.save.sea,2);
 g.peak=300;g.won=true;g.t=200;r=J.record(r.save,g);a.equal(r.save.wins,1);a.equal(r.save.time,200);
});
test('turning round at the edge of the sea goes inward and never runs over the tail',()=>{
 for(const n of[20,40,100])for(const[x,y,dir,w]of[[1200,20,0,Math.PI+.15],[1200,2380,0,Math.PI-.15],[20,1200,Math.PI/2,-Math.PI/2-.15],[2380,1200,Math.PI/2,-Math.PI/2+.15]]){
  const g=calm(J.create(2)),m=g.me;J.grow(g,n-1);m.x=x;m.y=y;m.a=dir;m.trail=[];for(let i=400;i>=0;i--)m.trail.push({x:x-Math.cos(dir)*i*4,y:y-Math.sin(dir)*i*4});m.rem=0;
  for(let i=0;i<180&&g.state==='play';i++){g.food.length=0;g.shrimp.length=0;J.step(g,1/60,{want:w});}
  a.ok(g.state==='play',n+' fish at '+x+','+y+' -> '+g.hit);}
});
test('a rescue never drops the shoal below where this sea began',()=>{
 const g=calm(J.create(4));J.grow(g,249);a.equal(g.sea,4);g.state='crash';a.equal(J.kept(g),200);J.rescue(g,true);a.equal(g.me.n,200);
 g.me.n=150;g.state='crash';J.rescue(g,true);a.equal(g.me.n,150);
});
test('a scattered shoal comes back far from the player',()=>{
 const g=J.create(6);g.junk=[];for(let i=0;i<60;i++){const r=g.rivals[0];r.wait=.01;r.x=g.me.x+5;r.y=g.me.y;g.me.inv=9;g.state='play';g.food.length=0;J.step(g,1/60,{want:0});a.ok(Math.hypot(r.x-g.me.x,r.y-g.me.y)>400);}
});
