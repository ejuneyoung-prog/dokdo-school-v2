#!/usr/bin/env node
/* 독도에서 살아남기 모의 실행. node tools/survival_sim.cjs [횟수]
   random: 보이는 단추를 아무렇게나 · steady: 모자란 것만 채우고 예보는 보지 않음 · plan: 예보를 보고 대비함 */
'use strict';
const E=require('../assets/survival.js');
function rng(seed){let a=seed|0;return()=>{a=(a+0x6D2B79F5)|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
function play(who,seed,perk='none',quiz=.6){
 const R=rng(seed*7919+3),s=E.fresh();s.nights=999;E.start(s,perk,seed*104729+11);const g=s.run,b=g.bag,pick=a=>a[Math.floor(R()*a.length)];
 for(let i=0;i<2000&&g.phase!=='end'&&g.day<=14;i++){
  if(g.phase==='day'){
   if(g.quiz&&(who!=='random'||R()<.5))E.radioCall(s,R()<(who==='random'?.35:quiz));
   const crafts=Object.keys(E.CRAFT).filter(k=>E.canMake(g,k)),ev=['a','b'].filter(c=>E.canEvent(g,c));
   if(who==='random'){const o=(ev.length?ev.map(c=>()=>E.choose(s,c)):g.drift.map((_,j)=>()=>E.grab(s,j))).concat(R()<.3?crafts.map(k=>()=>E.make(s,k)):[]);if(crafts.includes('radio')&&R()<.5){E.make(s,'radio');continue;}/* 신호기 단추는 크게 따로 보인다 */pick(o)();continue;}
   const worth=(x,p)=>{let v=0;const val=k=>k==='food'||k==='water'?(b[k]<1?3:b[k]<3?1.6:.5):k==='part'?(g.made.radio||b.part>=E.PARTS?0:3.2):k==='hp'?(g.hp<5?1.6:.5):k==='raft'?(g.raft<3?3:1.5):k==='next'?(typeof x[k]==='string'?1.5:0):k==='bird'||k==='tip'?(who==='plan'?1:.2):want[k]?2.2:.6;for(const k in x)v+=val(k)*(typeof x[k]==='number'?x[k]:1);return v*p;};
   const want={};
   if(crafts.includes('radio')){E.make(s,'radio');continue;}
   if(crafts.includes('raft')&&g.raft<=(who==='plan'?3:1)){E.make(s,'raft');continue;}
   if(who==='plan'){const sure=g.tip?g.threat:g.sky[0][0],by=E.THREATS[sure].by;if(by&&!g.made[by]){if(crafts.includes(by)){E.make(s,by);continue;}for(const k in E.CRAFT[by].cost)want[k]=1;}}
   if(g.hp<=(who==='plan'?4:3)&&!ev.length){E.rest(s);continue;}
   if(ev.length){const sc=c=>{const o=E.EVENTS[g.ev][c],p=E.eventOdds(g,c)/100;return worth(o.win,p)+worth(o.lose||{},1-p)-worth(o.need||{},1);};E.choose(s,ev.sort((x,y)=>sc(y)-sc(x))[0]);continue;}
   const sc=id=>{const d=E.DRIFT[id],p=E.driftOdds(g,id)/100;return worth(d.gain,p)+(d.far?worth({hp:g.day>=4?-2:-1},1-p):0);};
   E.grab(s,g.drift.map((_,j)=>j).sort((x,y)=>sc(g.drift[y])-sc(g.drift[x]))[0]);continue;}
  if(g.phase==='dusk'){E.sleep(s);continue;}
  if(g.step==='dawn'){E.dawn(s);continue;}
  const o=['a','b'].filter(c=>E.canNight(g,c));
  if(who==='random')E.night(s,pick(o));
  else if(g.step==='threat')E.night(s,o.includes('b')?'b':'a');
  else E.night(s,g.scene==='light'?'b':o.includes('a')?'a':'b');
 }
 return{won:g.end==='saved',day:g.day,stars:E.starsOf(g)};
}
function table(n,perk){return['random','steady','plan'].map(who=>{const a=Array.from({length:n},(_,i)=>play(who,i+1,perk)),avg=f=>a.reduce((t,x)=>t+f(x),0)/n;return{who,win:avg(x=>+x.won),day:avg(x=>x.day),stars3:avg(x=>+(x.stars===3))};});}
module.exports={play,table};
if(require.main===module){const n=+process.argv[2]||2000;for(const p in E.PERKS)console.log(E.PERKS[p].name.padEnd(10),table(n,p).map(r=>r.who+' 성공 '+(100*r.win).toFixed(1)+'% · 도달 '+r.day.toFixed(1)+'일 · 별 셋 '+(100*r.stars3).toFixed(1)+'%').join('   |   '));}
