'use strict';
const{test}=require('node:test'),a=require('node:assert/strict'),fs=require('fs'),path=require('path');
const J=require('../assets/jaridom2.js'),D=require('../assets/course-data.js'),bot=require('./jaridom2-bot.cjs');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
/* 검사하려는 것만 남긴 조용한 바다: 물고기는 새로 오지 못하게 먼 곳에 비슷한 크기로 채우고, 먹이와 쓰레기는 닿지 않는 데 둔다 */
const quiet=(stage=0,seed=3)=>{const g=J.create(seed,stage),m=g.me;g.inv=0;g.fish=Array.from({length:J.RIVALS},(_,i)=>({id:900+i,x:m.x+600,y:m.y+600,a:0,m:m.m,kind:0,think:1e9,tx:m.x+600,ty:m.y+600}));g.food=Array.from({length:J.PLANKTON+J.SHRIMP},(_,i)=>({k:i<J.PLANKTON?'plankton':'shrimp',x:m.x+500,y:m.y-500,ph:0}));g.bad=Array.from({length:40},()=>({k:'bag',x:m.x-500,y:m.y+500,a:0,ph:0}));g.itemT=g.rushT=g.sweepT=1e9;g.kelp=[];g.flows=[];g.pals=[];return g;};
const still={a:0,power:0},put=(g,f)=>{g.fish[0]=Object.assign({id:1,x:g.me.x,y:g.me.y,a:0,kind:4,think:1e9,tx:g.me.x,ty:g.me.y},f);};

test('twenty-four seas: full-grown, it becomes the next one, and after the shark come the whales',()=>{
 a.equal(J.STAGES.length,24);const order=[...new Set(J.STAGES.map(s=>s.who))];a.deepEqual(order,J.SPECIES.map((_,i)=>i),'each fish once, in order');a.equal(J.SPECIES[0].name,'자리돔');a.deepEqual(J.SPECIES.slice(-4).map(s=>s.name),['청새치','청상아리','밍크고래','참고래']);
 J.STAGES.forEach((s,i)=>{const P=J.SPECIES[s.who];a.ok(s.cm[0]<s.cm[1]&&s.cm[1]<=P.max);a.ok(s.tip&&s.sea);const p=J.STAGES[i-1];if(p&&p.who===s.who)a.equal(s.cm[0],p.cm[1]);if(!J.STAGES[i+1]||J.STAGES[i+1].who!==s.who)a.equal(s.cm[1],P.max,P.name+' grows all the way');a.ok(!s.large.concat(s.small).some(k=>!J.KINDS[k]));});
 a.equal(new Set(J.STAGES.map(s=>s.sea)).size,24);for(const k of['air','kelp','flow','dash','pals','net','jelly','whirl','dark','storm','boss'])a.ok(J.STAGES.some(s=>s[k]),k);
 for(const P of J.SPECIES)a.ok(P.fact&&P.gift&&J.KINDS[P.kind].name===P.name);
});
test('size wins, not the kind: a small shark loses to a damselfish',()=>{
 const g=quiet(4);g.me.m=50;put(g,{m:20,kind:9});a.equal(J.labelOf(g,g.fish[0]),'새끼 청상아리');J.step(g,1/60,still);a.equal(g.ate,1);a.equal(g.hearts,3);a.ok(J.STAGES.slice(0,5).some(s=>s.small.includes(9)));
 const h=quiet(4);put(h,{m:90,kind:9});J.step(h,1/60,still);a.equal(h.hearts,2,'a big one still wins');
});
test('a new fish is announced, with its own hearts and gift',()=>{
 const go=st=>{const g=quiet(st);g.hearts=1;g.me.m=100;g.gate={x:g.me.x,y:g.me.y};J.step(g,1/60,still);return g;};const g=go(4);a.equal(g.stage,5);a.ok(g.events.some(e=>e.t==='stage'&&e.fresh));a.equal(g.hearts,4);a.equal(J.maxHp(g),4);a.ok(go(5).events.some(e=>e.t==='stage'&&!e.fresh));
 const f=quiet(9);put(f,{m:90});J.step(f,1/60,still);a.equal(f.hearts,3,'the filefish guards itself once');f.inv=0;put(f,{m:90});J.step(f,1/60,still);a.equal(f.hearts,2);
 a.ok(J.STAGES.some(s=>J.SPECIES[s.who].net&&s.net),'there is a net to pass');const n=quiet(14);n.whirls=[];n.sweep={x:n.me.x-60,dir:1,y:n.me.y-300,hole:150,half:430};for(let i=0;i<90;i++)J.step(n,1/60,{a:Math.PI,power:.35});a.equal(n.hearts,3,'the net does not stop the striped beakfish');
});
test('every gift has a sea to use it in, and the wind never pins a resting fish to the wall',()=>{
 const b=quiet(14);b.whirls=[];b.me.m=40;b.bad[0]={k:'net',x:b.me.x,y:b.me.y,a:0,ph:0};J.step(b,1/60,still);a.equal(b.me.m,40,'litter nets do not hold it either');a.ok(!J.STAGES[17].dash,'no yellowtail rush against a yellowtail');
 for(let i=0;i<12;i++){const g=quiet(10,i+1);g.inv=1e9;g.me.x=60;g.me.a=Math.PI+(i-6)*.1;let stuck=0;for(let k=0;k<480;k++){g.wind={a:Math.PI,t:9,v:78};J.step(g,1/60,{a:null});stuck=g.me.x<20?stuck+1:0;a.ok(stuck<90,'run '+i);}}
});
test('jellyfish sting, whirlpools spin it out, and the wind pushes: none of them costs a heart',()=>{
 const j=quiet(5);j.jelly=[{x:j.me.x,y:j.me.y,ph:0,a:0}];j.me.m=40;J.step(j,1/60,still);a.ok(j.events.some(e=>e.t==='zap'));a.ok(j.me.m<40);a.equal(j.hearts,4);J.step(j,1/60,still);a.ok(!j.events.some(e=>e.t==='zap'),'not twice at once');
 const w=quiet(7);w.whirls=[{x:w.me.x+10,y:w.me.y,r:235}];J.step(w,1/60,still);a.ok(w.events.some(e=>e.t==='spin'));a.ok(Math.hypot(w.me.x-w.whirls[0].x,w.me.y-w.whirls[0].y)>200);a.equal(w.hearts,3);
 const s=quiet(10);s.wind={a:Math.PI/2,t:9,v:78};const y=s.me.y;s.jelly=[];for(let i=0;i<60;i++)J.step(s,1/60,still);a.ok(s.me.y-y>50);
});
test('the boss comes, always wins against a normal body, and always loses to a doubled one',()=>{
 for(const st of[15,19,23]){const g=quiet(st);g.boss=0;J.step(g,1/60,still);const b=g.fish.find(f=>f.boss);a.ok(b&&g.events.some(e=>e.t==='bossin'));a.ok(J.labelOf(g,b).startsWith('대장'));g.me.m=99;a.equal(J.beats(g.me,b),false);a.equal(J.beats(b,g.me),true);g.me.m=10;g.me.giant=J.GIANT;a.equal(J.beats(g.me,b),true);a.equal(J.beats(b,g.me),false);b.x=g.me.x;b.y=g.me.y;g.fx.giant=5;const m=g.me.m;J.step(g,1/60,still);a.ok(g.events.some(e=>e.t==='boss'));a.ok(g.me.m>=m+15);}
});
test('a whale breathes: the air runs down, a shaft of light fills it, and running out never costs a heart',()=>{
 for(let st=0;st<24;st++)a.equal(!!J.STAGES[st].air,st>=20);
 const g=quiet(20);a.equal(g.vents.length,9);a.ok(g.vents.every(v=>v.x>100&&v.y>100&&v.x<3700&&v.y<3700));const keep=g.vents;g.vents=[];g.me.m=50;let low=0;g.inv=0;let out=0;for(let i=0;i<60*30;i++){g.fish.forEach(f=>{f.x=f.y=f.tx=f.ty=20;f.think=1e9;});g.bad.forEach(b=>{b.x=b.y=3780;});g.items=[];g.food=[];J.step(g,1/60,still);out+=g.events.filter(e=>e.t==='airout').length;low+=g.events.filter(e=>e.t==='airlow').length;}a.equal(low,1);a.equal(g.air,0);a.ok(g.me.m<50&&g.me.m>=7);a.equal(g.hearts,4);a.equal(g.inv,0,'nothing was guarding it');a.ok(out>=1,'it is told why it shrinks');
 const z=quiet(20);z.vents=[];z.air=0;z.me.m=60;J.take(z,'star');for(let i=0;i<120;i++)J.step(z,1/60,still);a.ok(z.me.m>=60,'the star guards the breath too');
 g.vents=keep;g.me.x=keep[0].x;g.me.y=keep[0].y;let puff=0;for(let i=0;i<110;i++){g.me.x=keep[0].x;g.me.y=keep[0].y;J.step(g,1/60,still);puff+=g.events.filter(e=>e.t==='puff').length;}a.ok(g.air>95);a.equal(puff,1);
 a.ok(!J.STAGES.some(s=>s.small.concat(s.large).some(k=>J.KINDS[k].whale)),'other whales are friends, never rivals');
 const f=quiet(20),n=quiet(19);for(const q of[f,n]){q.food[0].x=q.me.x+120;q.food[0].y=q.me.y;for(let i=0;i<30;i++)J.step(q,1/60,{a:Math.PI,power:.35});}a.ok(f.me.m>J.START&&n.me.m===J.START,'a whale draws food in from farther away');
 a.deepEqual(J.lenOf(0,1.5),['1.5','cm']);a.deepEqual(J.lenOf(19,300),['300','cm']);a.deepEqual(J.lenOf(23,2300),['23.0','m']);a.equal(J.goalOf(20),'4.5m');
});
test('the first five seas, as a damselfish: each wider, each with other fish and its own rule',()=>{
 for(let i=1;i<5;i++){const p=J.STAGES[i-1],s=J.STAGES[i];a.ok(s.size>p.size);a.equal(s.cm[0],p.cm[1],'the length goes on without a jump');a.ok(s.pace>p.pace&&s.big>=p.big&&s.bad>p.bad&&s.see>p.see,'each sea is rougher');a.notDeepEqual(s.large,p.large);a.ok(s.tip&&s.sea!==p.sea);}
 a.deepEqual(J.STAGES[0].cm,[.5,1.5]);a.equal(J.STAGES[4].cm[1],17);a.ok(J.STAGES[1].kelp&&J.STAGES[2].flow&&J.STAGES[3].dash&&J.STAGES[4].pals&&J.STAGES[4].net);
});
test('full-grown in one sea, it enters the next as a small fish again, longer than before and with one heart back',()=>{
 const g=quiet(0);g.hearts=1;g.me.m=99.9;const r=J.radius(g.me.m);g.food[0].x=g.me.x;g.food[0].y=g.me.y;J.step(g,1/60,still);
 a.equal(g.stage,0,'eating alone never jumps to the next sea');a.ok(g.gate&&g.events.some(e=>e.t==='full'),'the way opens instead');a.ok(Math.hypot(g.gate.x-g.me.x,g.gate.y-g.me.y)>200);for(let i=0;i<60;i++)J.step(g,1/60,still);a.equal(g.stage,0);a.ok(g.me.m<=100);g.me.x=g.gate.x;g.me.y=g.gate.y;J.step(g,1/60,still);
 a.equal(g.stage,1);a.equal(g.gate,null);a.equal(g.me.m,J.START);a.ok(J.radius(g.me.m)<r/2,'small on the screen');a.ok(J.cmOf(1,g.me.m)>=1.5);a.equal(g.hearts,2);a.ok(g.events.some(e=>e.t==='stage'&&e.zoom>2));a.ok(g.inv>2);a.equal(g.state,'play');
 const last=quiet(23);last.me.m=99.99;last.food[0].k='shrimp';last.food[0].x=last.me.x;last.food[0].y=last.me.y;J.step(last,1/60,still);a.equal(last.won,true);a.equal(last.state,'over');a.ok(Math.abs(last.best-2300)<1e-9);
});
test('a swim starts safely in every sea, with plenty to eat close by',()=>{for(let st=0;st<24;st++)for(let s=1;s<6;s++){const g=J.create(s,st),me=g.me;a.ok(g.food.filter(f=>Math.hypot(f.x-me.x,f.y-me.y)<400).length>=25);for(const f of g.fish)a.ok(Math.hypot(f.x-me.x,f.y-me.y)>280);for(const b of g.bad)a.ok(Math.hypot(b.x-me.x,b.y-me.y)>280);a.ok(g.inv>2);}});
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
test('the sea stays stocked and everyone stays inside it, in every sea',()=>{for(let st=0;st<24;st++){const g=J.create(21+st,st);for(let i=0;i<1500&&g.stage===st;i++){g.inv=1;J.step(g,1/30,{a:i/40});g.me.m=Math.min(g.me.m,80);}const W=J.STAGES[g.stage].size;a.ok(g.food.length>=J.PLANKTON*.9&&g.food.length<J.PLANKTON*3);a.ok(g.fish.length>=J.RIVALS-3);for(const f of[g.me,...g.fish]){a.ok(f.x>=0&&f.x<=W&&f.y>=0&&f.y<=W);a.ok(Number.isFinite(f.m)&&f.m>0);}}});
test('the same seed plays the same game',()=>{const run=s=>{const g=J.create(s,2);for(let i=0;i<500;i++)J.step(g,1/30,{a:i/25});return[g.me.x,g.me.y,g.me.m,g.hearts,g.fish.map(f=>f.m).join()].join('|');};a.equal(run(77),run(77));a.notEqual(run(77),run(78));});
test('careful play goes all the way from the first sea to the last in one swim',()=>{const r=bot.play('careful',3,0,2400);a.equal(r.won,true);a.ok(r.t>700&&r.t<2390,r.t);});
test('every sea can be passed by careful play; chasing food alone often stops in the later ones; standing still never passes',()=>{
 const one=(who,st,i)=>bot.play(who,i*7919+3+st,st,240,true);let slow=0,greedy=0;for(let st=0;st<24;st++){const c=[0,1].map(i=>one('careful',st,i));a.ok(c.some(r=>r.won),'sea '+(st+1));for(const r of c)if(r.won&&r.t>150)slow++;if(st>=14)for(const i of[0,1])greedy+=one('greedy',st,i).won?1:0;}
 a.ok(slow<=3,'slow '+slow);a.ok(greedy<=6,'greedy '+greedy+' of 20');a.ok(!one('still',0,0).won&&!one('still',5,0).won);
});
test('questions come from the course, sea ones first, never one that needs a picture, and not twice in a row',()=>{
 const R=J.rng(5),seen=[];for(let i=0;i<30;i++){const q=J.pickQuestion(D,seen,R);a.ok(q);a.ok(!seen.includes(q.id));seen.push(q.id);
  const src=D.questions.find(x=>x.id===q.id);a.ok(!src.requiresMaterial);a.equal(q.choices.filter(c=>c.right).length,1);a.equal(q.choices.find(c=>c.right).text,src.ko.choices[src.answer]);a.ok(q.src.length>=1);}
 a.equal(J.pickQuestion(null,[],R),null);a.equal(J.pickQuestion({questions:[]},[],R),null);
});
test('a damaged or older save is read safely, and a swim is recorded',()=>{
 for(const bad of[null,7,'x',[],{best:'9',plays:-3,wins:1e99,used:'no',mm:'a',sea:99,mode:'<b>'},{best:{},used:[1,'2',3.5,4]}]){const s=J.cleanSave(bad);for(const k of['best','mm','sea','plays','wins','ate'])a.ok(Number.isInteger(s[k])&&s[k]>=0);a.ok(s.sea<=23&&s.mm<=170&&s.far<=2400&&Number.isInteger(s.far));a.ok(J.MODES.includes(s.mode));a.ok(s.used.every(Number.isInteger));}
 a.equal(J.cleanSave({best:213,plays:4}).best,213,'the first version record is kept');
 a.equal(J.cleanSave({sea:4,wins:2,mm:170}).sea,5,'grown up in the five-sea version: the sixth sea is open');a.equal(J.cleanSave({sea:4,mm:150}).sea,4);for(const[o,f]of[[{sea:4,mm:150},460],[{sea:2,mm:79},297],[{sea:0,mm:14,plays:1},90],[{sea:4,mm:170,wins:1},499],[{best:200,plays:3},0]])a.equal(J.cleanSave(o).far,f);a.equal(J.cleanSave(J.cleanSave({sea:4,mm:170,wins:1})).sea,5);a.equal(J.cleanSave({sea:4,wins:2,far:450}).sea,4);
 const g=J.create(1,2);g.peak=55;g.ate=4;const r=J.record({best:213,plays:2,mm:30},g);a.equal(r.newBest,true);a.deepEqual([r.save.best,r.save.mm,r.save.sea,r.save.plays,r.save.ate],[213,30,2,3,4]);a.equal(r.save.far,250);a.match(J.farText(0),/^첫 번째/);a.match(J.farText(250),/^3번째 바다 · 자리돔 6\.0cm$/);a.match(J.farText(2000),/^20번째 바다 · 청상아리 300cm$/);a.match(J.farText(2400),/참고래/);a.equal(J.cleanSave({far:999999}).far,0);a.equal(J.cleanSave({sea:19,far:2000}).sea,20,'the whales open for one who finished the twenty seas');a.equal(J.record(r.save,J.create(2)).newBest,false);
});
test('the page loads nothing from outside, says what is fact and what is imagined, and is on the games page',()=>{
 const h=read('jaridom2.html'),js=read('assets/jaridom2.js');
 a.match(h,/script-src 'self'/);a.doesNotMatch(h,/<script[^>]+src="https?:/);a.doesNotMatch(js,/fetch\(|XMLHttpRequest|sendBeacon|WebSocket/);a.match(h,/<b>사실<\/b>/);a.match(h,/<b>상상<\/b>/);a.match(h,/놀이를 위해 지어낸 것/);a.match(h,/<title>고래의 꿈 /);a.match(h,/<h1[^>]*>고래의 꿈</);a.doesNotMatch(h,/자리돔 2/);a.match(h,/청새치가 독도 바다에 산다는 기록과 고래를 독도 바로 곁에서 보았다는 기록은 찾지 못했/);a.match(h,/숨 오래 참기 놀이는 하지 않고/);a.match(h,/새끼 고래가 잠이 들었어요/);a.match(h,/새끼 고래가 꾸는 꿈/);a.match(J.SPECIES[12].wake,/잠에서 깼어요/);a.equal(J.SPECIES.filter(s=>s.wake).length,1);a.equal(J.cleanSave({dream:'x'}).dream,false);a.equal(J.cleanSave({dream:true}).dream,true);for(const u of['twig24.com/news/local_gs/kynam_gs/2022/11/18/20221118500193','segye.com/newsView/20250507502941'])a.ok(h.includes(u),u);
 for(const u of['korea.kr/briefing/policyBriefingView.do?newsId=148782503','dokdo.re.kr/home/cms/cmsCont.do?cntnts_sn=134','dokdo.re.kr/home/cms/cmsCont.do?cntnts_sn=82','kbmaeil.com/article/201805040221061','koreascience.kr/article/JAKO202217157870614.pdf','fishbase.se/summary/Chromis-notata.html'])a.ok(h.includes(u),u);
 for(const k of J.KINDS)a.ok(['청새치','청상아리','밍크고래','참고래','대왕오징어'].includes(k.name)||read('assets/fishing.js').includes(k.name)||read('jaridom.html').includes(k.name),k.name+' is a fish the site already sources');
 a.doesNotMatch(h+js,/죽|시체|잡아먹/,'kind words for children');a.match(read('assets/games.js'),/href="\.\/jaridom2\.html" id="jari2-card-link"/);a.match(read('tools/check_site.py'),/'jaridom2\.html'/);
});
