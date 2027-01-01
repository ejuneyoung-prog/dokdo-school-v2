'use strict';
const {test}=require('node:test'),a=require('node:assert/strict');
const H=require('./gangchi-headless.cjs');
const WALL=[4,5,7,20,21];
const avg=x=>x.reduce((p,q)=>p+q,0)/x.length;

test('첫 바퀴 여덟 스테이지는 규칙이 저마다 다르고, 둘째 바퀴부터는 둘씩 섞는다',()=>{
 const {g}=H.load(),one=[0,1,2,3,4,5,6,7].map(k=>g.rules(k).join());
 a.deepEqual(one,['','gate','fork','dark','cur','trail','pal','boats']);
 for(let k=8;k<32;k++)a.equal(new Set(g.rules(k)).size,2,'스테이지 '+(k+1));
 for(let k=0;k<32;k++)if(g.rules(k).includes('dark'))a.equal(k%4,3,'어둠은 밤에만');
});
test('바퀴가 바뀌어도 속도가 앞 스테이지의 90% 아래로 떨어지지 않고 기운 닳기는 줄지 않는다',()=>{
 const {g}=H.load();
 for(let k=1;k<40;k++){a.ok(g.speedOf(k)>=g.speedOf(k-1)*0.9,'속도 '+(k+1));a.ok(g.drainOf(k)>=g.drainOf(k-1),'기운 '+(k+1))}
 for(let i=0;i<8;i++)for(const l of [1,2])a.ok(g.speedOf(l*8+i)>g.speedOf(l*8-8+i));
});
test('9·17스테이지에도 장애물이 나오고, 어느 스테이지든 지나갈 틈이 있다',()=>{
 for(const st of [2,3,4,5,6,7,8,9,10,12,17,18,20,25])for(let s=1;s<=3;s++){
  const {g}=H.load();g.setSeed(s*13);g.startAt(st);g.setInvincible(true);const t0=g.time,x=new Set();
  while(g.time<t0+23.9){g.simulate(0.1);for(const e of g.ents)if(WALL.includes(e.t)&&Math.abs(e.dx)<30)x.add(Math.round((g.distance+e.dx)/60))}
  a.ok(x.size>=2,'스테이지 '+st+' 씨앗 '+s+': '+x.size);a.equal(g.fair.violations,0,g.fair.log.join());a.equal(g.errors,0);
 }
});
test('밤바다의 그물과 바위는 닿기 전에 반드시 한 번 등대 불빛을 받는다',()=>{
 let n=0;
 for(const st of [4,12,16,20,24])for(let s=1;s<=4;s++){
  const {g}=H.load();g.setSeed(s*29);g.startAt(st);g.setInvincible(true);const t0=g.time,seen=new Set(),came=new Set();
  while(g.time<t0+23){g.simulate(1/60);for(const e of g.ents)if([4,5,7,20].includes(e.t)){const id=Math.round((g.distance+e.dx)/4)+':'+e.y;if(e.dx>95&&e.dx<262&&e.v)seen.add(id);if(e.dx<60&&e.dx>0&&g.time>t0+2)came.add(id)}}
  const near=id=>{const [x,y]=id.split(':').map(Number);return [-1,0,1].some(i=>seen.has((x+i)+':'+y))};
  for(const id of came){n++;a.ok(near(id),'스테이지 '+st+' 씨앗 '+s+' '+id)}
 }
 a.ok(n>20,String(n));
});
test('배 세 척은 8스테이지에 차례로 오고 그물이 빈 곳이 서로 다르다',()=>{
 const {g}=H.load();g.setSeed(3);g.startAt(8);const b=g.plan(7).filter(p=>p.type==='그물');
 a.equal(b.length,3);a.equal(new Set(b.map(p=>p.hole.join())).size,3);for(let i=1;i<3;i++)a.ok(b[i].t-b[i-1].t>=2.6);
 a.ok(b.every(p=>Math.min(p.hole[1],350)-p.hole[0]>=110));
});
test('스테이지를 넘기면 힘 셋 가운데 하나를 고르고, 고른 힘이 실제로 듣는다',()=>{
 const one=id=>{const {g}=H.load();g.setSeed(5);g.setPick(id);g.startAt(4);return g};
 const o=H.load().g;o.setSeed(5);o.startAt(1);o.setInvincible(true);o.setPick('breath');o.simulate(24.5);
 a.equal(o.stats.picks.length,1);a.equal(Object.values(o.powers).reduce((p,q)=>p+q,0),1);
 const s=one('shield');a.ok(s.powers.shield>=1);a.equal(s.shield,s.powers.shield);
 s.release();while(s.state==='play'&&!s.stats.block&&s.time<96)s.simulate(0.05);a.equal(s.stats.block,1);a.equal(s.shield,s.powers.shield-1);
 /* 1스테이지에서 힘을 고르지 않으면 그대로 */
 const n=H.load().g;n.setPick('none');n.setSeed(5);n.startAt(1);n.setInvincible(true);n.simulate(25);a.equal(Object.values(n.powers).reduce((p,q)=>p+q,0),0);
});
test('예전 저장은 그대로 읽고, 질주 기록은 새 칸에만 적는다',()=>{
 const old={best:123456,cards:['life_seal','place_1'],counts:{fish:900,laps:3,bestLaps:3,bestStage:11,dist:5000},sound:false,played:40},store={'dokdo106.v1':JSON.stringify(old)};
 const {g}=H.load(store);a.equal(g.save.best,123456);a.equal(g.save.counts.bestStage,11);a.deepEqual([...g.save.cards],old.cards);
 const before=JSON.stringify(g.save);g.startDash();g.autoplay(true);while(g.state==='play')g.simulate(1);
 a.equal(g.state,'result');a.equal(JSON.stringify(g.save),before);a.equal(store['dokdo106.v1'],JSON.stringify(old));
 const d=JSON.parse(store['dokdo106.dash.v1']);a.ok(d.best>800);a.equal(d.runs,1);a.ok(d.ghost.length>=890);
 /* 덜 간 판은 최고 기록과 그때의 길을 바꾸지 않는다 */
 const r=H.dash('idle',1,store);a.equal(r.m,d.best);a.equal(r.g.dashSave.runs,2);a.deepEqual(JSON.parse(store['dokdo106.dash.v1']).ghost,d.ghost);
 for(const bad of ['{','null','{"best":-4,"ghost":"x"}','{"best":"9","ghost":[1,2]}']){const q=H.load({'dokdo106.dash.v1':bad}).g;a.equal(q.dashSave.best,0);q.startDash();q.simulate(1);a.equal(q.errors,0)}
});
test('질주의 길은 빠르게 가든 느리게 가든 같다',()=>{
 const road=(kind,seed)=>{const {g}=H.load();g.startDash();const h=H.hand(kind,H.rng(seed)),m=new Map();while(g.state==='play'){h(g);g.simulate(1/30);for(const e of g.ents)if(WALL.includes(e.t))m.set(Math.round(g.distance+e.dx),e.t+':'+Math.round(e.y))}return m};
 const p=road('weak',1),q=road('idle',2);let n=0;for(const [x,v] of q){const w=p.get(x)||p.get(x-1)||p.get(x+1);if(w){n++}else if(x<9000)a.fail('없는 장애물 '+x+' '+v)}a.ok(n>10);
});
test('난이도: 첫 스테이지는 누구나, 뒤로 갈수록 서툰 손이 더 자주 지고, 한 가지만 되풀이하면 더 일찍 끝난다',()=>{
 const fail=(k,st,n)=>{let f=0;for(let s=1;s<=n;s++)f+=H.oneStage(k,st,s*97).ok?0:1;return f/n};
 for(const k of ['weak','mash','hold','idle'])a.equal(fail(k,1,5),0,k);
 const early=avg([2,3,4].map(s=>fail('weak',s,10))),late=avg([7,8,9].map(s=>fail('weak',s,10))),far=avg([24,31].map(s=>fail('weak',s,8)));
 a.ok(early<late&&late<far,[early,late,far].join(' < '));
 const time=k=>avg([1,2,3,4,5,6].map(s=>H.run(k,s*31,400).t)),w=time('weak');for(const k of ['mash','hold','idle'])a.ok(time(k)<w*0.75,k);
 const m=k=>avg([1,2,3,4].map(s=>H.dash(k,s).m)),wd=m('weak');for(const k of ['mash','hold','idle'])a.ok(m(k)<wd,k+' '+m(k)+' '+wd);
});
