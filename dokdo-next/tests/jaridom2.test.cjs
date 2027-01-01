'use strict';
const{test}=require('node:test'),a=require('node:assert/strict'),fs=require('fs'),path=require('path');
const J=require('../assets/jaridom2.js'),D=require('../assets/course-data.js'),bot=require('./jaridom2-bot.cjs');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
// 검사하려는 것만 남긴 조용한 바다: 다른 물고기와 쓰레기를 멀리 치운다. 먹이·쓰레기는 모자라면 다시 채워지므로 구석에 둔다.
const quiet=g=>{g.fish.length=0;g.spawn=-1e9;g.inv=0;g.food=Array.from({length:J.PLANKTON+J.SHRIMP},(_,i)=>({k:i<J.PLANKTON?'plankton':'shrimp',x:30,y:30,ph:0}));g.bad=Array.from({length:40},()=>({k:'bag',x:J.W-30,y:J.H-30,a:0,ph:0}));return g;};
const stay={a:null};

test('a run starts as one small fish among smaller and bigger ones, with nothing dangerous nearby',()=>{
 for(let s=1;s<40;s++){const g=J.create(s);a.equal(g.me.m,J.START);a.equal(g.fish.length,J.RIVALS);
  a.ok(g.fish.filter(f=>J.beats(g.me,f)).length>=3,'something to chase');a.equal(g.fish.filter(f=>J.beats(f,g.me)).length,1,'only one to run from at first');a.equal(g.bad.length,5,'little litter at first');
  a.ok(g.food.filter(f=>f.k==='plankton').length>=J.PLANKTON-12&&J.PLANKTON>=240,'plenty to eat');for(const f of g.food)a.ok(Math.hypot(f.x-g.me.x,f.y-g.me.y)>70,'the first bite is one it swims to');a.ok(g.food.filter(f=>f.k==='shrimp').length>=7);
  for(const f of g.fish)a.ok(Math.hypot(f.x-g.me.x,f.y-g.me.y)>250);for(const b of g.bad)a.ok(Math.hypot(b.x-g.me.x,b.y-g.me.y)>190);}
});
test('plankton adds one and Dokdo shrimp adds eight',()=>{
 const g=quiet(J.create(3));g.food.push({k:'plankton',x:g.me.x,y:g.me.y,ph:0});J.step(g,1/60,stay);a.equal(g.me.m,J.START+1);
 g.food.push({k:'shrimp',x:g.me.x,y:g.me.y,ph:0});J.step(g,1/60,stay);a.equal(g.me.m,J.START+1+8);
 a.deepEqual(g.events.map(e=>e.k),['shrimp']);
});
test('swallowing litter makes the fish smaller: a bag 4, a bottle 6, a net 12 and a slow moment',()=>{
 const g=quiet(J.create(4));g.me.m=40;
 for(const[k,v]of[['bag',4],['bottle',6],['net',12]]){const was=g.me.m;g.bad.push({k,x:g.me.x,y:g.me.y,a:0,ph:0});J.step(g,1/60,stay);a.equal(g.me.m,was-v,k);}
 a.ok(g.slow>0);a.equal(g.hurt,3);
 g.me.m=6;g.bad.push({k:'net',x:g.me.x,y:g.me.y,a:0,ph:0});J.step(g,1/60,stay);a.equal(g.me.m,5,'litter never ends the run by itself');a.equal(g.state,'play');
});
test('bigger fish are slower and a fish must be a fifth bigger to win',()=>{
 a.ok(J.speedOf(10)>J.speedOf(60));a.ok(J.speedOf(60)>J.speedOf(250));a.ok(J.radius(250)>J.radius(60));
 a.equal(J.beats({m:12},{m:10}),true);a.equal(J.beats({m:11.9},{m:10}),false);
});
test('bumping a smaller fish grows me, and it leaves food that grows whoever eats it',()=>{
 const g=quiet(J.create(5));g.me.m=40;g.fish.push({id:99,x:g.me.x+4,y:g.me.y,a:0,m:20,kind:0,think:9,tx:0,ty:0,care:true});
 const before=g.food.length;J.step(g,1/60,stay);
 a.equal(g.fish.length,0);a.equal(g.ate,1);a.ok(Math.abs(g.me.m-46)<1e-9,'a third of its size at once');
 const bits=g.food.filter(f=>f.k==='bit');a.ok(bits.length>=1);a.ok(Math.abs(bits.reduce((t,b)=>t+b.v,0)-10)<1e-9,'half of its size is left as food');
 const was=g.me.m,b=bits[0];g.me.x=b.x;g.me.y=b.y;J.step(g,1/60,stay);a.ok(g.me.m>was,'eating what is left grows me');
 a.ok(g.events.some(e=>e.t==='eat'&&e.k==='bit'));a.ok(g.food.length>=before);
});
test('a fish of about my size just swims past',()=>{
 const g=quiet(J.create(6));g.me.m=40;g.fish.push({id:99,x:g.me.x+2,y:g.me.y,a:0,m:36,kind:1,think:9,tx:g.me.x,ty:g.me.y,care:true});
 J.step(g,1/60,stay);a.equal(g.fish.length,1);a.equal(g.state,'play');
});
test('a bigger fish ends the swim, unless the question is answered: once, with half the size',()=>{
 const g=quiet(J.create(7));g.me.m=40;g.fish.push({id:99,x:g.me.x+4,y:g.me.y,a:0,m:90,kind:4,think:9,tx:0,ty:0,care:true});
 J.step(g,1/60,stay);a.equal(g.state,'ask');a.equal(g.by,'방어');const t=g.t;J.step(g,1,stay);a.equal(g.t,t,'time waits for the answer');
 a.equal(J.rescue(g,true),true);a.equal(g.state,'play');a.equal(g.me.m,20);a.ok(g.inv>0);
 for(const f of g.fish)if(J.beats(f,g.me))a.ok(Math.hypot(f.x-g.me.x,f.y-g.me.y)>200,'comes back away from bigger fish');
 g.inv=0;g.fish.length=0;g.fish.push({id:98,x:g.me.x+4,y:g.me.y,a:0,m:90,kind:4,think:9,tx:0,ty:0,care:true});J.step(g,1/60,stay);a.equal(g.state,'over','only one rescue a run');a.equal(g.won,false);
 const h=quiet(J.create(8));h.fish.push({id:99,x:h.me.x+4,y:h.me.y,a:0,m:90,kind:4,think:9,tx:0,ty:0,care:true});J.step(h,1/60,stay);a.equal(J.rescue(h,false),false);a.equal(h.state,'over');
});
test('just after starting or coming back, nothing can hurt me',()=>{
 const g=quiet(J.create(9));g.inv=2;g.fish.push({id:99,x:g.me.x+4,y:g.me.y,a:0,m:90,kind:4,think:9,tx:0,ty:0,care:true});g.bad.push({k:'net',x:g.me.x,y:g.me.y,a:0,ph:0});
 J.step(g,1/60,stay);a.equal(g.state,'play');a.equal(g.me.m,J.START);
});
test('the dash is faster, costs size, leaves food behind, and is refused to a tiny fish',()=>{
 const g=quiet(J.create(10));g.me.m=50;g.me.a=0;const x=g.me.x;for(let i=0;i<60;i++)J.step(g,1/60,{a:0});const plain=g.me.x-x;
 const h=quiet(J.create(10));h.me.m=50;h.me.a=0;const hx=h.me.x;for(let i=0;i<60;i++)J.step(h,1/60,{a:0,boost:true});
 a.ok(h.me.x-hx>plain*1.5);a.ok(Math.abs(h.me.m-48)<.01,'two a second');a.ok(h.food.some(f=>f.k==='bit'));
 const s=quiet(J.create(11));for(let i=0;i<60;i++)J.step(s,1/60,{a:0,boost:true});a.equal(s.me.m,J.START);a.equal(s.boosting,false);
});
test('reaching 300 wins, and the names grow with the fish',()=>{
 const g=quiet(J.create(12));g.me.m=299.5;g.food.push({k:'plankton',x:g.me.x,y:g.me.y,ph:0});J.step(g,1/60,stay);a.equal(g.state,'over');a.equal(g.won,true);a.equal(g.me.m,J.GOAL);a.equal(g.peak,J.GOAL);
 a.equal(J.rankOf(10),'새끼 자리돔');a.equal(J.rankOf(29.9),'새끼 자리돔');a.equal(J.rankOf(30),'날쌘 자리돔');a.equal(J.rankOf(300),'독도 바다 으뜸');
 a.deepEqual(J.nextRank(10),[30,'날쌘 자리돔']);a.equal(J.nextRank(300),null);a.equal(J.RANKS[J.RANKS.length-1][0],J.GOAL);
});
test('the sea keeps its food, its litter and its fish, and nobody leaves it',()=>{
 const g=J.create(21);g.inv=1e9;for(let i=0;i<1800;i++)J.step(g,1/30,{a:i/40});
 a.ok(g.food.filter(f=>f.k==='plankton').length>=J.PLANKTON);a.equal(g.bad.length>=J.litterWant(g),true);a.ok(g.fish.length>=J.RIVALS-3);
 for(const f of[g.me,...g.fish]){a.ok(f.x>=0&&f.x<=J.W&&f.y>=0&&f.y<=J.H);a.ok(Number.isFinite(f.m)&&f.m>0);}
 const big=J.create(23);big.inv=1e9;big.fish[0].m=5000;J.step(big,1/30,{a:0});a.ok(big.fish.every(f=>f.m<=J.CAP),'other fish do not grow without end');
 const top=J.board(g);a.equal(top.filter(x=>x.me).length,1);for(let i=1;i<top.length;i++)a.ok(top[i-1].m>=top[i].m);
});
test('there is always something smaller to chase and something bigger to fear until the end',()=>{
 const g=quiet(J.create(22));g.spawn=0;g.me.m=120;for(let i=0;i<J.RIVALS;i++)J.step(g,2.3/1+0,stay),J.step(g,.05,stay);
 for(let i=0;i<2000&&g.fish.length<J.RIVALS;i++){g.fish.forEach(f=>{f.tx=f.x;f.ty=f.y;f.think=9;});J.step(g,.05,stay);}
 a.equal(g.fish.length,J.RIVALS);a.ok(g.fish.filter(f=>J.beats(g.me,f)).length>=3);a.ok(g.fish.filter(f=>J.beats(f,g.me)).length>=1);
});
test('the sea starts gentle and gets rougher as the fish grows: more litter, more big fish, faster fish',()=>{
 const g=J.create(31),at=m=>{g.peak=m;g.me.m=m;return[J.litterWant(g),J.bigWant(g),J.rivalPace(g)];};
 a.deepEqual(at(10),[5,1,.6]);const end=at(240);a.ok(end[0]>=20);a.equal(end[1],3);a.ok(end[2]>=1);
 let last=at(10);for(const m of[20,30,50,80,120,150,200,240,300]){const now=at(m);for(let i=0;i<3;i++)a.ok(now[i]>=last[i],'never easier as it grows: '+m);last=now;}
 g.peak=200;g.me.m=40;a.equal(J.hard(g),J.hard(Object.assign(J.create(1),{peak:200})),'shrinking does not make the sea gentle again');
 // 처음에는 나보다 큰 물고기도 나보다 훨씬 느리다
 const s=J.create(32);a.ok(J.speedOf(20)*J.rivalPace(s)<J.speedOf(10)*.7);
});
test('careless play is never caught while the fish is small',()=>{
 for(let i=0;i<40;i++){const g=J.create(i*7919+3);while(g.t<400&&g.state==='play')J.step(g,1/30,bot.aim(g,'greedy'));a.ok(g.won||g.me.m>=80,'seed '+i+' was caught at '+Math.floor(g.me.m));}
});
test('steering is forgiving: a wide mouth, a narrow miss on litter, a gentle push, and a slow drift when let go',()=>{
 const g=quiet(J.create(33)),r=J.radius(g.me.m);g.food.push({k:'plankton',x:g.me.x+r+J.REACH-3,y:g.me.y,ph:0});J.step(g,1/600,stay);a.equal(g.me.m,J.START+1,'food near the mouth is eaten');
 const f=quiet(J.create(33));f.fish.push({id:9,x:f.me.x+600,y:f.me.y,a:0,m:8,kind:0,think:99,tx:f.me.x+600,ty:f.me.y,care:true});const fr=J.radius(8);f.food.push({k:'plankton',x:f.me.x+600+fr+12,y:f.me.y,ph:0});J.step(f,1/600,stay);a.equal(f.fish[0].m,8,'other fish must touch their food');
 const h=quiet(J.create(34));h.me.m=40;const hr=J.radius(40);h.bad.push({k:'net',x:h.me.x,y:h.me.y+hr+1,a:0,ph:0});J.step(h,1/600,stay);a.equal(h.me.m,40,'brushing past litter does not count');
 const run=inp=>{const q=quiet(J.create(35));q.me.a=0;const x=q.me.x;for(let i=0;i<60;i++)J.step(q,1/60,inp);return q.me.x-x;};
 const full=run({a:0}),soft=run({a:0,power:.4}),idle=run({a:null});
 a.ok(soft<full*.5&&soft>full*.3,'a gentle push is slow');a.ok(Math.abs(idle-full*J.DRIFT)<1,'letting go drifts');a.ok(idle>0);
 const t=quiet(J.create(36));t.me.a=0;for(let i=0;i<24;i++)J.step(t,1/60,{a:Math.PI});a.ok(Math.abs(Math.abs(t.me.a)-Math.PI)<.01,'it turns round in under half a second');
});
test('the same seed plays the same game',()=>{
 const run=s=>{const g=J.create(s);for(let i=0;i<600;i++)J.step(g,1/30,{a:i/25});return[g.me.x,g.me.y,g.me.m,g.fish.map(f=>f.m).join()].join('|');};
 a.equal(run(77),run(77));a.notEqual(run(77),run(78));
});
test('careful play usually wins in a few minutes, careless play rarely, and standing still never',()=>{
 const n=24,R=who=>Array.from({length:n},(_,i)=>bot.play(who,i*7919+3));
 const c=R('careful'),g=R('greedy'),s=R('still'),rate=x=>x.filter(r=>r.won).length/n,avg=x=>x.reduce((t,r)=>t+r.t,0)/x.length;
 a.ok(rate(c)>=.65,'careful '+rate(c));a.ok(rate(g)<rate(c)-.1,'greedy '+rate(g));a.equal(rate(s),0);
 const wins=c.filter(r=>r.won);a.ok(avg(wins)>60&&avg(wins)<300,'a win takes '+avg(wins).toFixed(0)+'s');
});
test('questions come from the course, sea ones first, never one that needs a picture, and not twice in a row',()=>{
 const R=J.rng(5),seen=[];for(let i=0;i<30;i++){const q=J.pickQuestion(D,seen,R);a.ok(q);a.ok(!seen.includes(q.id));seen.push(q.id);
  const src=D.questions.find(x=>x.id===q.id);a.ok(!src.requiresMaterial);a.equal(q.choices.filter(c=>c.right).length,1);a.equal(q.choices.find(c=>c.right).text,src.ko.choices[src.answer]);a.ok(q.src.length>=1);}
 a.equal(J.pickQuestion(null,[],R),null);a.equal(J.pickQuestion({questions:[]},[],R),null);
});
test('a damaged or hostile save is read safely, and a run is recorded',()=>{
 for(const bad of[null,7,'x',[],{best:'9',plays:-3,wins:1e99,used:'no',sound:0},{best:{},used:[1,'2',3.5,4]}]){const s=J.cleanSave(bad);
  a.ok(Number.isInteger(s.best)&&s.best>=0&&s.best<=9999);a.ok(Number.isInteger(s.plays));a.ok(Number.isInteger(s.wins)&&s.wins<=99999);a.ok(Array.isArray(s.used)&&s.used.every(Number.isInteger));a.equal(typeof s.sound,'boolean');}
 const g=J.create(1);g.peak=123.7;g.ate=4;g.won=true;const r=J.record({best:50,plays:2},g);a.equal(r.newBest,true);a.deepEqual([r.save.best,r.save.plays,r.save.wins,r.save.ate],[123,3,1,4]);
 const r2=J.record(r.save,Object.assign(J.create(2),{peak:60}));a.equal(r2.newBest,false);a.equal(r2.save.best,123);
 a.notEqual(J.KEY,'dk-jaridom-v1','the second game keeps its own record');
});
test('the page loads nothing from outside, says what is fact and what is imagined, and is on the games page',()=>{
 const h=read('jaridom2.html'),js=read('assets/jaridom2.js');
 a.match(h,/script-src 'self'/);a.doesNotMatch(h,/<script[^>]+src="https?:/);a.doesNotMatch(js,/fetch\(|XMLHttpRequest|sendBeacon|WebSocket/);
 a.match(h,/<b>사실<\/b>/);a.match(h,/<b>상상<\/b>/);a.match(h,/놀이를 위해 지어낸 것/);
 for(const u of['korea.kr/briefing/policyBriefingView.do?newsId=148782503','dokdo.re.kr/home/cms/cmsCont.do?cntnts_sn=134','dokdo.re.kr/home/cms/cmsCont.do?cntnts_sn=82','kbmaeil.com/article/201805040221061'])a.ok(h.includes(u),u);
 const first=read('jaridom.html')+read('assets/fishing.js');for(const m of h.matchAll(/href="(https:[^"]+)"/g))a.ok(first.includes(m[1]),'a source the site already cites: '+m[1]);
 for(const k of J.KINDS)a.ok(read('assets/fishing.js').includes(k.name),k.name+' is a fish the fishing game already sources');
 a.doesNotMatch(h+js,/죽|시체|잡아먹/,'kind words for children');
 a.match(read('assets/games.js'),/href="\.\/jaridom2\.html" id="jari2-card-link"/);a.match(read('tools/check_site.py'),/'jaridom2\.html'/);
 a.ok(read('jaridom2.html').indexOf('assets/joystick.js')<read('jaridom2.html').indexOf('assets/jaridom2.js'));
});
