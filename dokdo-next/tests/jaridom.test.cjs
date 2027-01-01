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
  a.ok(g.state==='play'&&!g.tails,n+' fish at '+x+','+y+' -> '+g.hit);}
});
test('a rescue never drops the shoal below where this sea began',()=>{
 const g=calm(J.create(4));J.grow(g,249);a.equal(g.sea,4);g.state='crash';a.equal(J.kept(g),200);J.rescue(g,true);a.equal(g.me.n,200);
 g.me.n=150;g.state='crash';J.rescue(g,true);a.equal(g.me.n,150);
});
test('a scattered shoal comes back far from the player',()=>{
 const g=J.create(6);g.junk=[];for(let i=0;i<60;i++){const r=g.rivals[0];r.wait=.01;r.x=g.me.x+5;r.y=g.me.y;g.me.inv=9;g.state='play';g.food.length=0;J.step(g,1/60,{want:0});a.ok(Math.hypot(r.x-g.me.x,r.y-g.me.y)>400);}
});

// ── 바다마다 다른 규칙 ──
const at=(sea,seed)=>{const g=J.create(seed||3,sea);if(g.pick)J.choose(g,'dash');g.me.inv=0;return calm(g);};
const hunter=(g,dx,dy)=>{const h=g.hunters[0];g.hunters=[h];Object.assign(h,{x:g.me.x+dx,y:g.me.y+dy,mode:'hunt',t:6,a:0});return h;};
test('each sea has its own rule and the first one has no hunters',()=>{
 a.equal(new Set(J.SEAS.map(s=>s.rule)).size,5);a.equal(J.SEAS[0].hunters,0);
 const see=[0,1,2,3,4].map(i=>{const g=J.create(5,i);return[g.kelp.length>0,g.caves.length>0,g.pick,!!J.flowAt(g,J.W/2+J.FLOWS[0].r,J.H/2)].join();});
 a.deepEqual(see,['false,false,false,false','true,false,false,false','false,true,false,false','false,true,true,false','false,false,true,true']);
 for(let i=1;i<5;i++){a.ok(J.SEAS[i].junk>J.SEAS[i-1].junk);a.ok(J.SEAS[i].rivals>=J.SEAS[i-1].rivals);}
});
test('a big fish that catches the shoal scatters a few, and the kelp hides it',()=>{
 let g=at(1);let n=g.me.n;g.kelp=[];hunter(g,20,0);J.step(g,1/60,{});a.equal(g.state,'play');a.ok(g.me.n<n&&g.me.n>n*.7);a.ok(g.events.some(e=>e.k==='bite'));
 g=at(1);n=g.me.n;g.kelp=[{x:g.me.x,y:g.me.y,r:92,ph:0}];const h=hunter(g,20,0);J.step(g,1/60,{});a.equal(g.me.n,n);a.equal(h.mode,'rest');a.ok(g.events.some(e=>e.k==='lost'));
});
test('going through a cave brings friends; coming back out of the same side does not',()=>{
 for(const through of[true,false]){const g=at(2),k=g.caves[0],m=g.me;g.hunters=[];m.x=k.x+Math.cos(k.a)*(k.r+40);m.y=k.y+Math.sin(k.a)*(k.r+40);m.trail=[{x:m.x,y:m.y}];m.rem=0;
  g.food=[];let got=false;for(let i=0;i<60*6&&!got;i++){g.food.length=0;k.full=9;m.inv=1;const back=!through&&(k.out||(k.out=Math.hypot(m.x-k.x,m.y-k.y)<k.r-40));J.step(g,1/60,{want:back?k.a:k.a+Math.PI});got=g.events.some(e=>e.k==='cave');a.ok(k.rocks.every(r=>Math.hypot(r.x-m.x,r.y-m.y)>r.r));}
  a.equal(got,through);}
});
test('the fourth sea waits for one of three talents and each one changes the swim',()=>{
 const g=J.create(4,3);a.equal(g.pick,true);const t=g.t;J.step(g,1/60,{});a.equal(g.t,t);a.equal(J.choose(g,'fly'),false);a.equal(J.choose(g,'dash'),true);a.equal(J.choose(g,'wide'),false);
 const lost=id=>{const h=calm(J.create(4,3));J.choose(h,id);h.hunters=[];h.caves=[];const n=h.me.n;for(let i=0;i<120;i++){h.food.length=0;h.shrimp.length=0;J.step(h,1/60,{want:i/40,boost:true});}return n-h.me.n;};
 a.equal(lost('dash'),0);a.ok(lost('hide')>=3);
 const pull=id=>{const h=calm(J.create(4,3));J.choose(h,id);h.hunters=[];h.caves=[];const f={x:h.me.x+90,y:h.me.y,ph:0,kind:0};h.food=[f];J.step(h,1/60,{want:Math.PI});return f.x<h.me.x+89.9&&Math.abs(f.x-h.me.x-90)>3;};
 a.equal(pull('wide'),true);a.equal(pull('dash'),false);
 const h=calm(J.create(4,3));J.choose(h,'hide');h.me.inv=0;J.step(h,1/60,{boost:true});a.equal(J.hidden(h),true);J.step(h,1/60,{boost:false});h.caves=[];a.equal(J.hidden(h),false);
});
test('the current carries a shoal that goes with it and slows one that fights it',()=>{
 const run=s=>{const g=at(4),m=g.me;g.hunters=[];m.x=J.W/2+J.FLOWS[0].r;m.y=J.H/2;m.a=m.want=s*Math.PI/2;m.trail=[{x:m.x,y:m.y}];const y=m.y;for(let i=0;i<20;i++){g.food.length=0;J.step(g,1/60,{want:s*Math.PI/2});m.inv=1;}return Math.abs(m.y-y);};
 a.ok(run(1)>run(-1)*2);
});
test('touching my own tail scatters a few without a question, and circling costs more each time',()=>{
 const b=calm(J.create(8,4));J.choose(b,'dash');b.hunters=[];const l=[];for(let i=0;i<60*14&&b.state==='play';i++){b.food.length=0;b.shrimp.length=0;const n=b.me.n;J.step(b,1/60,{want:b.t*2.6});if(b.events.some(e=>e.k==='tail'))l.push(n-b.me.n);b.events.length=0;}
 a.equal(b.state,'play');a.ok(l.length>=2,'tails '+l);a.ok(l[0]<=10);a.ok(l[1]>l[0]);
});
test('a shoal left alone at the edge does not stay forever, and the record still counts',()=>{
 for(const s of[1,2,3]){const g=J.create(s);for(let i=0;i<60*70&&g.state==='play';i++)J.step(g,1/60,{want:null});a.notEqual(g.state,'play');}
 const g=calm(J.create(2));J.grow(g,20);for(let i=0;i<60*70&&g.state==='play';i++)J.step(g,1/60,{want:-Math.PI/2});a.equal(g.state,'over');a.equal(g.idle,true);a.ok(g.peak>=21);a.equal(J.record({best:5},g).save.best,g.peak);
});
test('an old save keeps its best, seas and wins',()=>{
 a.deepEqual(J.cleanSave({best:212,sea:5,wins:3,time:388,sound:true}),{best:212,sea:5,wins:3,time:388,sound:true});
 a.equal(J.KEY,'dk-jaridom-v1');a.deepEqual(J.SEAS.map(s=>s.goal),[30,75,130,200,300]);
});
test('the seas get harder one by one, and going round in circles never beats an unskilled swimmer',()=>{
 const{play}=require('./jaridom-bot.cjs'),N=20,rate=(k,sea)=>{let c=0;for(let i=1;i<=N;i++)c+=play(k,i*13+sea,sea,.6,{one:true,max:110}).clear;return c/N;};
 const poor=[0,2,4].map(s=>rate('poor',s));a.ok(poor[0]>=.9,'first sea '+poor);a.ok(poor[0]>poor[1]&&poor[1]>poor[2],poor.join());
 for(const s of[0,4])a.ok(rate('circle',s)<=.1,'circles in sea '+(s+1));
});
