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
   if(g.quiz&&(who!=='random'||R()<.5)){const w=who==='random'?pick(['food','water','wood','rope']):b.water<=b.food?'water':'food';E.radioCall(s,R()<(who==='random'?.35:quiz),w);}
   const crafts=Object.keys(E.CRAFT).filter(k=>E.canMake(g,k));
   if(who==='random'){const o=[0,1,2].map(j=>()=>E.grab(s,j)).concat(crafts.map(k=>()=>E.make(s,k)),[()=>E.rest(s)]);pick(o)();continue;}
   const want={};
   if(crafts.includes('radio')){E.make(s,'radio');continue;}
   if(who==='plan'){const sure=g.tip?g.threat:g.sky[0][0],by=E.THREATS[sure].by;if(by&&!g.made[by]){if(crafts.includes(by)){E.make(s,by);continue;}for(const k in E.CRAFT[by].cost)want[k]=Math.max(0,E.CRAFT[by].cost[k]-b[k]);}if(crafts.includes('barrel')&&g.day<=5&&b.wood>=3){E.make(s,'barrel');continue;}}
   if(g.hp<=(who==='plan'?4:3)&&b.food>=2&&b.water>=2){E.rest(s);continue;}
   const val=id=>{const d=E.DRIFT[id],v=k=>k==='food'||k==='water'?(b[k]<2?3:b[k]<4?1.6:.5):k==='part'?(g.made.radio?0:3.2):want[k]?2.2:.6;let x=0;for(const k in d.gain)x+=v(k)*d.gain[k];if(d.bird)x+=who==='plan'&&!g.birds?3:1;if(d.blur)x+=1.5;return x-(d.risk||0)/100*(g.day>=5?2:1)*(g.hp<=3?4:1.2);};
   E.grab(s,[0,1,2].reduce((m,j)=>val(g.drift[j])>val(g.drift[m])?j:m,0));continue;}
  if(g.phase==='dusk'){E.sleep(s);continue;}
  if(g.step==='dawn'){E.dawn(s);continue;}
  const o=['a','b','c'].filter(c=>E.canNight(g,c));
  if(who==='random')E.night(s,pick(o));
  else if(g.step==='threat')E.night(s,E.guard(g)?'a':o.includes('b')&&(who==='steady'||g.hp<=8)?'b':g.hp<=4&&o.includes('c')?'c':'a');
  else E.night(s,g.scene==='light'?'b':o.includes('a')?'a':'b');
 }
 return{won:g.end==='saved',day:g.day,stars:E.starsOf(g)};
}
function table(n,perk){return['random','steady','plan'].map(who=>{const a=Array.from({length:n},(_,i)=>play(who,i+1,perk)),avg=f=>a.reduce((t,x)=>t+f(x),0)/n;return{who,win:avg(x=>+x.won),day:avg(x=>x.day),stars3:avg(x=>+(x.stars===3))};});}
module.exports={play,table};
if(require.main===module){const n=+process.argv[2]||2000;for(const p in E.PERKS)console.log(E.PERKS[p].name.padEnd(10),table(n,p).map(r=>r.who+' 성공 '+(100*r.win).toFixed(1)+'% · 도달 '+r.day.toFixed(1)+'일 · 별 셋 '+(100*r.stars3).toFixed(1)+'%').join('   |   '));}
