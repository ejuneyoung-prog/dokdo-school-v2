'use strict';
const{test}=require('node:test'),a=require('node:assert/strict'),fs=require('fs'),path=require('path');
const J=require('../assets/jaridom2.js'),D=require('../assets/course-data.js'),bot=require('./jaridom2-bot.cjs');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
/* 검사하려는 것만 남긴 조용한 바다: 물고기는 새로 오지 못하게 먼 곳에 비슷한 크기로 채우고, 먹이와 쓰레기는 닿지 않는 데 둔다 */
const quiet=(stage=0,seed=3)=>{const g=J.create(seed,stage),m=g.me;g.inv=0;g.fish=Array.from({length:J.RIVALS},(_,i)=>({id:900+i,x:m.x+600,y:m.y+600,a:0,m:m.m,kind:0,think:1e9,tx:m.x+600,ty:m.y+600}));g.food=Array.from({length:J.PLANKTON+J.SHRIMP},(_,i)=>({k:i<J.PLANKTON?'plankton':'shrimp',x:m.x+500,y:m.y-500,ph:0}));g.bad=Array.from({length:40},()=>({k:'bag',x:m.x-500,y:m.y+500,a:0,ph:0}));g.itemT=g.rushT=g.sweepT=1e9;g.kelp=[];g.flows=[];g.pals=[];return g;};
const still={a:0,power:0},put=(g,f)=>{g.fish[0]=Object.assign({id:1,x:g.me.x,y:g.me.y,a:0,kind:4,think:1e9,tx:g.me.x,ty:g.me.y},f);};

test('the sea grows with the fish: five seas, each wider, each with other fish and its own rule',()=>{
 a.equal(J.STAGES.length,5);for(let i=1;i<5;i++){const p=J.STAGES[i-1],s=J.STAGES[i];a.ok(s.size>p.size);a.equal(s.cm[0],p.cm[1],'the length goes on without a jump');a.ok(s.pace>p.pace&&s.big>=p.big&&s.bad>p.bad&&s.see>p.see,'each sea is rougher');a.notDeepEqual(s.large,p.large);a.ok(s.tip&&s.sea!==p.sea);}
 a.deepEqual(J.STAGES[0].cm,[.5,1.5]);a.equal(J.STAGES[4].cm[1],17);a.ok(J.STAGES[1].kelp&&J.STAGES[2].flow&&J.STAGES[3].dash&&J.STAGES[4].pals&&J.STAGES[4].net);
});
test('full-grown in one sea, it enters the next as a small fish again, longer than before and with one heart back',()=>{
 const g=quiet(0);g.hearts=1;g.me.m=99.9;const r=J.radius(g.me.m);g.food[0].x=g.me.x;g.food[0].y=g.me.y;J.step(g,1/60,still);
 a.equal(g.stage,0,'eating alone never jumps to the next sea');a.ok(g.gate&&g.events.some(e=>e.t==='full'),'the way opens instead');a.ok(Math.hypot(g.gate.x-g.me.x,g.gate.y-g.me.y)>200);for(let i=0;i<60;i++)J.step(g,1/60,still);a.equal(g.stage,0);a.ok(g.me.m<=100);g.me.x=g.gate.x;g.me.y=g.gate.y;J.step(g,1/60,still);
 a.equal(g.stage,1);a.equal(g.gate,null);a.equal(g.me.m,J.START);a.ok(J.radius(g.me.m)<r/2,'small on the screen');a.ok(J.cmOf(1,g.me.m)>=1.5);a.equal(g.hearts,2);a.ok(g.events.some(e=>e.t==='stage'&&e.zoom>2));a.ok(g.inv>2);a.equal(g.state,'play');
 const last=quiet(4);last.me.m=99.99;last.food[0].k='shrimp';last.food[0].x=last.me.x;last.food[0].y=last.me.y;J.step(last,1/60,still);a.equal(last.won,true);a.equal(last.state,'over');a.ok(Math.abs(last.best-17)<1e-9);
});
test('a swim starts safely in every sea, with plenty to eat close by',()=>{for(let st=0;st<5;st++)for(let s=1;s<12;s++){const g=J.create(s,st),me=g.me;a.ok(g.food.filter(f=>Math.hypot(f.x-me.x,f.y-me.y)<400).length>=25);for(const f of g.fish)a.ok(Math.hypot(f.x-me.x,f.y-me.y)>280);for(const b of g.bad)a.ok(Math.hypot(b.x-me.x,b.y-me.y)>280);a.ok(g.inv>2);}});
test('eating grows it and fills the dash; litter shrinks it a little and never ends the swim',()=>{
 const g=quiet(0);g.energy=50;g.food[0].x=g.me.x;g.food[0].y=g.me.y;J.step(g,1/60,still);a.ok(g.me.m>J.START&&g.energy>50);
 for(const k of['bag','bottle','net']){const q=quiet(0);q.me.m=50;q.bad[0]={k,x:q.me.x,y:q.me.y,a:0,ph:0};J.step(q,1/60,still);a.equal(q.me.m,50+J.BAD[k]);a.equal(q.hurt,1);}
 const t=quiet(0);for(let i=0;i<30;i++){t.bad[0]={k:'net',x:t.me.x,y:t.me.y,a:0,ph:0};J.step(t,1/60,still);}a.equal(t.state,'play');a.ok(t.me.m>=7);
});
test('letting go never stops it: it keeps swimming the way it was going',()=>{const g=quiet(0),x=g.me.x;for(let i=0;i<60;i++)J.step(g,1/60,{a:null});a.ok(g.me.x-x>J.speedOf(g.me.m)*.65);for(let i=0;i<1500;i++)J.step(g,1/60,{a:null});const W=J.STAGES[0].size;a.ok(g.me.x>10&&g.me.x<W-10);});
test('the dash is fast, uses its own energy and not the body, and comes back by itself',()=>{
 const run=b=>{const g=quiet(0),x=g.me.x;for(let i=0;i<60;i++)J.step(g,1/60,{a:0,boost:b});return[g.me.x-x,g];};const[p]=run(false),[q,h]=run(true);a.ok(q>p*1.6);a.equal(h.me.m,J.START);a.ok(h.energy<80);
 let out=false;for(let i=0;i<600;i++){h.food.length=0;J.step(h,1/60,{a:Math.PI/2*(i%4),boost:true});out=out||!h.boosting;}a.ok(out,'it runs out');h.me.x=h.me.y=750;for(let i=0;i<600;i++)J.step(h,1/60,{a:i/30});a.ok(h.energy>80);
});
test('every item does what its card says',()=>{
 a.ok(J.ITEM_IDS.length>=10);for(const k of J.ITEM_IDS){const I=J.ITEMS[k];a.ok(I.icon&&I.name&&I.tip);}
 let g=quiet(2);J.take(g,'boost');g.energy=40;for(let i=0;i<30;i++)J.step(g,1/60,{a:0});a.ok(g.boosting&&g.energy>=40,'no energy used');
 g=quiet(2);J.take(g,'shield');put(g,{m:60});J.step(g,1/60,still);a.equal(g.hearts,J.HEARTS);a.equal(g.fx.shield,0);a.ok(g.events.some(e=>e.t==='shield'));
 g=quiet(0);J.take(g,'magnet');g.food[0].x=g.me.x+220;g.food[0].y=g.me.y;for(let i=0;i<40;i++)J.step(g,1/60,{a:Math.PI,power:.35});a.ok(g.me.m>J.START,'food comes');
 const eat=tw=>{const q=quiet(0);if(tw)J.take(q,'twice');q.food[0].x=q.me.x;q.food[0].y=q.me.y;J.step(q,1/60,still);return q.me.m-J.START;};a.ok(Math.abs(eat(true)-2*eat(false))<1e-9);
 const far=sl=>{const q=quiet(2);if(sl)J.take(q,'slow');q.fish[0].tx=q.fish[0].x+900;const x=q.fish[0].x;for(let i=0;i<30;i++)J.step(q,1/60,still);return q.fish[0].x-x;};a.ok(far(true)<far(false)*.5);
 g=quiet(0);g.bad[0]={k:'bag',x:g.me.x+200,y:g.me.y,a:0,ph:0};J.take(g,'sweep');a.ok(!g.bad.some(b=>Math.hypot(b.x-g.me.x,b.y-g.me.y)<400));
 g=quiet(0);g.hearts=1;J.take(g,'heart');a.equal(g.hearts,2);g.hearts=3;J.take(g,'heart');a.equal(g.hearts,3);
 const seen=new Set();for(let s=1;s<30;s++){const q=J.create(s);q.hearts=2;q.inv=1e9;for(let i=0;i<900;i++){J.step(q,1/30,{a:i/20});for(const o of q.items)seen.add(o.k);}}a.equal(seen.size,J.ITEM_IDS.length,'all of them turn up');
});
test('doubling makes it look and count twice as big for a while, then it is safe for a moment',()=>{
 const g=quiet(2);g.me.m=40;const r=J.bodyOf(g.me);put(g,{m:100,x:g.me.x+400,tx:g.me.x+400});a.equal(J.beats(g.fish[0],g.me),true);J.take(g,'giant');for(let i=0;i<40;i++)J.step(g,1/60,still);a.ok(J.bodyOf(g.me)>r*1.7);a.equal(J.beats(g.me,g.fish[0]),true,'even big ones lose');
 g.fish[0].x=g.me.x;g.fish[0].y=g.me.y;J.step(g,1/60,still);a.equal(g.ate,1);a.equal(g.hearts,3);g.fx.giant=.01;J.step(g,1/60,still);J.step(g,1/60,still);a.ok(g.inv>1);for(let i=0;i<60;i++)J.step(g,1/60,still);a.ok(J.bodyOf(g.me)<J.radius(g.me.m)*1.1);
});
test('five seconds of star: nothing can hurt it, and big fish are pushed away',()=>{
 a.equal(J.ITEMS.star.sec,5);const g=quiet(3);J.take(g,'star');put(g,{m:150});g.bad[0]={k:'net',x:g.me.x,y:g.me.y,a:0,ph:0};J.step(g,1/60,still);a.equal(g.hearts,3);a.equal(g.me.m,J.START);a.ok(g.events.some(e=>e.t==='shove'));a.ok(Math.hypot(g.fish[0].x-g.me.x,g.fish[0].y-g.me.y)>25);a.equal(J.bump(g,'방어 떼',0,0),false);
 for(let i=0;i<299;i++)J.step(g,1/60,still);J.step(g,1/60,still);J.step(g,1/60,still);a.ok(g.inv>1,'a moment of safety when it ends');for(let i=0;i<100;i++)J.step(g,1/60,still);put(g,{m:150});g.inv=0;J.step(g,1/60,still);a.equal(g.hearts,2,'only for five seconds');
});
test('the sea lion comes when called, clears the big fish and not the small ones, and guards until it leaves',()=>{
 const g=quiet(3);g.me.m=40;for(let i=0;i<3;i++)g.fish[i]={id:i+1,x:g.me.x+150+i*60,y:g.me.y+120,a:0,m:120,kind:4,think:1e9,tx:g.me.x+150+i*60,ty:g.me.y+120};g.fish[3]={id:9,x:g.me.x-200,y:g.me.y-90,a:0,m:15,kind:0,think:1e9,tx:g.me.x-200,ty:g.me.y-90};
 J.take(g,'call');a.ok(g.ally);a.equal(J.bump(g,'돌돔',0,0),false);let n=0;for(let i=0;i<300;i++){J.step(g,1/60,{a:i/30,power:.35});n+=g.events.filter(e=>e.t==='saved').length;}a.ok(n>=3,'cleared '+n);a.ok(g.fish.some(f=>f.id===9),'small ones are left for me');a.equal(g.hearts,3);
 for(let i=0;i<200;i++)J.step(g,1/60,still);a.equal(g.ally,null);
});
test('when several big fish are after me, something that saves me appears ahead',()=>{for(let s=1;s<20;s++){const g=quiet(3,s);g.me.m=30;for(let i=0;i<3;i++)g.fish[i]={id:i,x:g.me.x-200-i*20,y:g.me.y+i*30,a:0,m:100,kind:4,think:1e9,tx:0,ty:0,mode:'hunt',at:'me'};a.equal(J.hunters(g),3);g.itemT=0;J.step(g,1/60,still);const o=g.items[0];a.ok(['star','call','giant','shield'].includes(o.k));a.ok(Math.abs(Math.atan2(o.y-g.me.y,o.x-g.me.x))<.6&&Math.hypot(o.x-g.me.x,o.y-g.me.y)<340);}});
test('other fish want shrimp too: they grow on it, but they are not clever and miss many',()=>{
 const g=quiet(2);g.fish[0]={id:1,x:g.me.x+500,y:g.me.y-500,a:0,m:50,kind:4,think:1e9,tx:g.me.x+500,ty:g.me.y-500};J.step(g,1/60,still);a.ok(g.fish[0].m>55);a.ok(g.events.some(e=>e.t==='rival'));
 for(let i=1;i<5;i++)a.ok(J.STAGES[i].smart>J.STAGES[i-1].smart);a.ok(J.STAGES[4].smart<.5);
});
test('a bump costs a heart and some size, then it swims on; only the third one asks a question',()=>{
 const g=quiet(1);g.me.m=40;for(let n=1;n<=3;n++){g.inv=0;put(g,{m:90});J.step(g,1/60,still);a.equal(g.hearts,3-n);a.equal(g.state,n<3?'play':'ask');a.ok(n>2||g.inv>1);}
 a.equal(J.rescue(g,true),true);a.equal(g.state,'play');a.equal(g.hearts,2);a.equal(g.stage,1,'the same sea');for(let n=0;n<2;n++){g.inv=0;put(g,{m:90});J.step(g,1/60,still);}a.equal(g.state,'over','once in each sea');
 const h=quiet(1);h.hearts=1;put(h,{m:90});J.step(h,1/60,still);a.equal(J.rescue(h,false),false);a.equal(h.state,'over');
 const s=quiet(1);s.me.m=60;put(s,{m:20});J.step(s,1/60,still);a.equal(s.ate,1);a.ok(s.me.m>60);a.ok(s.food.some(f=>f.k==='bit'));
});
test('kelp hides it, currents carry it, and dashing out of hiding shows it again',()=>{
 const g=quiet(1);g.kelp=[{x:g.me.x,y:g.me.y,r:100,ph:0}];put(g,{m:90});J.step(g,1/60,still);J.step(g,1/60,still);a.equal(g.hidden,true);const hp=g.hearts;J.step(g,1/60,still);a.equal(g.hearts,hp);J.step(g,1/60,{a:0,boost:true});a.equal(g.hidden,false);
 const f=quiet(2);f.flows=[{y:f.me.y,h:200,v:150}];const x=f.me.x;for(let i=0;i<30;i++)J.step(f,1/60,{a:0});const n=quiet(2),x2=n.me.x;for(let i=0;i<30;i++)J.step(n,1/60,{a:0});a.ok(f.me.x-x>n.me.x-x2+60);
});
test('the yellowtail rush is announced in time to leave its way, and the big net has a gap',()=>{
 const g=quiet(3);g.rushT=0;J.step(g,1/60,still);a.ok(g.events.some(e=>e.t==='rush'));a.ok(g.rush.warn>1.3);let hit=0;for(let i=0;i<300&&g.rush;i++){J.step(g,1/60,{a:Math.PI/2});hit+=g.events.filter(e=>e.t==='bump').length;}a.equal(hit,0,'swimming aside at once is enough');
 const s=quiet(3);s.rushT=0;for(let i=0;i<300;i++){J.step(s,1/60,{a:s.rush?s.rush.dir>0?0:Math.PI:0,power:.35});if(s.hearts<3)break;}a.equal(s.hearts,2,'staying in the way is not');
 const n=quiet(4);n.sweep={x:n.me.x-60,dir:1,y:n.me.y,hole:150,half:430};for(let i=0;i<90;i++)J.step(n,1/60,{a:Math.PI,power:.35});a.equal(n.hearts,3,'through the gap');
 const b=quiet(4);b.sweep={x:b.me.x-60,dir:1,y:b.me.y-300,hole:150,half:430};for(let i=0;i<90&&b.hearts===3;i++)J.step(b,1/60,{a:Math.PI,power:.35});a.equal(b.hearts,2);
});
test('friends follow, help it grow, and scatter in its place',()=>{const g=quiet(4);g.inv=0;for(let i=0;i<5;i++)g.pals.push({x:g.me.x,y:g.me.y,a:0,ph:0,on:false});J.step(g,1/60,still);a.equal(g.pals.filter(p=>p.on).length,5);for(let i=0;i<60;i++)J.step(g,1/60,{a:0});a.ok(g.pals.filter(p=>p.on).every(p=>Math.hypot(p.x-g.me.x,p.y-g.me.y)<330));put(g,{m:90});J.step(g,1/60,still);a.equal(g.hearts,3);a.ok(g.pals.filter(p=>p.on).length<=2);});
test('push control: anywhere on the screen, a small push is enough, and the anchor follows so turning back is quick',()=>{
 const o={x:100,y:500};a.equal(J.dragVector(o,104,503),null);const v=J.dragVector(o,140,500);a.ok(Math.abs(v.a)<1e-9&&v.power===1);a.ok(J.dragVector({x:0,y:0},15,0).power<.6);
 J.dragVector(o,300,500);a.equal(o.x,244,'the anchor trails the finger');const back=J.dragVector(o,230,500);a.ok(Math.abs(Math.abs(back.a)-Math.PI)<1e-9,'a short pull back turns it round');a.deepEqual(J.MODES,['drag','follow','stick']);
});
test('the sea stays stocked and everyone stays inside it, in every sea',()=>{for(let st=0;st<5;st++){const g=J.create(21+st,st);for(let i=0;i<1500&&g.stage===st;i++){g.inv=1;J.step(g,1/30,{a:i/40});g.me.m=Math.min(g.me.m,80);}const W=J.STAGES[g.stage].size;a.ok(g.food.length>=J.PLANKTON*.9&&g.food.length<J.PLANKTON*3);a.ok(g.fish.length>=J.RIVALS-3);for(const f of[g.me,...g.fish]){a.ok(f.x>=0&&f.x<=W&&f.y>=0&&f.y<=W);a.ok(Number.isFinite(f.m)&&f.m>0);}}});
test('the same seed plays the same game',()=>{const run=s=>{const g=J.create(s,2);for(let i=0;i<500;i++)J.step(g,1/30,{a:i/25});return[g.me.x,g.me.y,g.me.m,g.hearts,g.fish.map(f=>f.m).join()].join('|');};a.equal(run(77),run(77));a.notEqual(run(77),run(78));});
test('careful play grows up in a few minutes, chasing food alone usually stops on the way, standing still never makes it',()=>{
 const n=10,R=who=>Array.from({length:n},(_,i)=>bot.play(who,i*7919+3,0,420)),c=R('careful'),g=R('greedy'),s=R('still'),rate=x=>x.filter(r=>r.won).length/n;
 a.ok(rate(c)>=.8,'careful '+rate(c));a.ok(rate(g)<=.5,'greedy '+rate(g));a.ok(g.every(r=>r.stage>=1),'everyone sees the second sea');a.equal(rate(s),0);const t=c.filter(r=>r.won).reduce((q,r)=>q+r.t,0)/c.filter(r=>r.won).length;a.ok(t>150&&t<420,'grown up after '+t.toFixed(0)+'s');
});
test('questions come from the course, sea ones first, never one that needs a picture, and not twice in a row',()=>{
 const R=J.rng(5),seen=[];for(let i=0;i<30;i++){const q=J.pickQuestion(D,seen,R);a.ok(q);a.ok(!seen.includes(q.id));seen.push(q.id);
  const src=D.questions.find(x=>x.id===q.id);a.ok(!src.requiresMaterial);a.equal(q.choices.filter(c=>c.right).length,1);a.equal(q.choices.find(c=>c.right).text,src.ko.choices[src.answer]);a.ok(q.src.length>=1);}
 a.equal(J.pickQuestion(null,[],R),null);a.equal(J.pickQuestion({questions:[]},[],R),null);
});
test('a damaged or older save is read safely, and a swim is recorded',()=>{
 for(const bad of[null,7,'x',[],{best:'9',plays:-3,wins:1e99,used:'no',mm:'a',sea:99,mode:'<b>'},{best:{},used:[1,'2',3.5,4]}]){const s=J.cleanSave(bad);for(const k of['best','mm','sea','plays','wins','ate'])a.ok(Number.isInteger(s[k])&&s[k]>=0);a.ok(s.sea<=4&&s.mm<=170);a.ok(J.MODES.includes(s.mode));a.ok(s.used.every(Number.isInteger));}
 a.equal(J.cleanSave({best:213,plays:4}).best,213,'the first version record is kept');
 const g=J.create(1,2);g.best=6.24;g.ate=4;const r=J.record({best:213,plays:2,mm:30},g);a.equal(r.newBest,true);a.deepEqual([r.save.best,r.save.mm,r.save.sea,r.save.plays,r.save.ate],[213,62,2,3,4]);a.equal(J.record(r.save,Object.assign(J.create(2),{best:1})).newBest,false);
});
test('the page loads nothing from outside, says what is fact and what is imagined, and is on the games page',()=>{
 const h=read('jaridom2.html'),js=read('assets/jaridom2.js');
 a.match(h,/script-src 'self'/);a.doesNotMatch(h,/<script[^>]+src="https?:/);a.doesNotMatch(js,/fetch\(|XMLHttpRequest|sendBeacon|WebSocket/);a.match(h,/<b>사실<\/b>/);a.match(h,/<b>상상<\/b>/);a.match(h,/놀이를 위해 지어낸 것/);
 for(const u of['korea.kr/briefing/policyBriefingView.do?newsId=148782503','dokdo.re.kr/home/cms/cmsCont.do?cntnts_sn=134','dokdo.re.kr/home/cms/cmsCont.do?cntnts_sn=82','kbmaeil.com/article/201805040221061','koreascience.kr/article/JAKO202217157870614.pdf','fishbase.se/summary/Chromis-notata.html'])a.ok(h.includes(u),u);
 for(const k of J.KINDS)a.ok(read('assets/fishing.js').includes(k.name)||read('jaridom.html').includes(k.name),k.name+' is a fish the site already sources');
 a.doesNotMatch(h+js,/죽|시체|잡아먹/,'kind words for children');a.match(read('assets/games.js'),/href="\.\/jaridom2\.html" id="jari2-card-link"/);a.match(read('tools/check_site.py'),/'jaridom2\.html'/);
});
