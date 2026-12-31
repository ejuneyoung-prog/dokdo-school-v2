#!/usr/bin/env node
/* 독도 탐험 모의 실행: 아무렇게나 고르는 사람과 수첩을 보고 고르는 사람이 몇 번 만에 단계를 깨는지 잰다.
   node tools/expedition_sim.cjs [사람 수] */
'use strict';
const E=require('../assets/expedition.js');
function rng(seed){let a=seed|0;return()=>{a=(a+0x6D2B79F5)|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
/* 수첩에 적힌 것만으로 매긴 점수. 숨은 확률은 보지 않는다. 처음 보는 낌새는 중간쯤으로 본다. */
function score(s,sign){const m=(s.notes[s.run.stage]||{})[sign]||{},v={find:2,big:4,rest:1.6,quiet:-.5,nest:-1.5,hit:-3};let n=0,t=0;for(const k of E.KINDS){n+=m[k]||0;t+=(m[k]||0)*v[k];}return(t+.6)/(n+1.5);}
/* smart: 'random' 아무렇게나 고르고 힘도 보지 않음 · 'careful' 길은 아무렇게나, 힘은 보고 돌아감 · 'notes' 수첩도 봄 */
function play(smart,seed,opt={}){
 const R=rng(seed*7919+13),s=E.fresh(seed*104729+7),out={},quizP=opt.quiz==null?.5:opt.quiz;let mark=0,markF=0;
 for(let trip=0;trip<400&&s.stage<=3;trip++){
  const c=E.pending(s);if(c){const f=opt[c.key]||(R()<.5?c.a[0]:c.b[0]);E.decide(s,f);}
  if(smart!=='random'){for(const id of['flag','staff','line']){const cost=E.TOOLS[id].cost,after=k=>s.bag[k]-(cost[k]||0);if(E.canMake(s,id)&&(s.trips<6||Object.keys(cost).every(k=>after(k)>=(E.needs(s)[k]||0))))E.make(s,id);}}
  else for(const id in E.TOOLS)if(R()<.3)E.make(s,id);
  if(E.build(s)){out[s.stage-1]=[s.trips-mark,s.falls-markF];mark=s.trips;markF=s.falls;continue;}
  E.depart(s,Math.floor(R()*2**31));
  while(s.run){const r=s.run,p=r.phase;
   if(p==='quiz'){E.rescue(s,R()<quizP);continue;}
   if(p==='event'){E.meet(s,R()<.5||(smart!=='random'&&r.hp>4)?'a':'b');continue;}
   if(p==='rock'){const t=E.target(s).id;E.spot(s,R()<(smart==='random'?1/3:.85)?t:r.rocks[Math.floor(R()*3)]);continue;}
   if(p==='edge'||p==='fallen'){E.home(s);break;}
   if(smart==='random'){if(r.step&&R()<.12){E.home(s);break;}if(R()<.3)E.eat(s);E.go(s,Math.floor(R()*r.opts.length));continue;}
   if(r.food&&r.hp<=E.maxHp(s)-3)E.eat(s);
   const danger=r.step>=6?4:r.step>=3?3:2,best=smart==='notes'?r.opts.reduce((b,x,i)=>score(s,x)>score(s,r.opts[b])?i:b,0):Math.floor(R()*r.opts.length);
   const edge=smart==='notes'?(score(s,r.opts[best])>.9?-1:score(s,r.opts[best])<-.5?1:0):0;
   if(r.step&&r.hp<=danger+edge-(opt.bold||0)){E.home(s);break;}
   E.go(s,best);
  }
  if(s.stage===4&&!out[3])out[3]=[s.trips-mark,s.falls-markF];
 }
 return{out,trips:s.trips,falls:s.falls,done:s.stage>3};
}
function table(n,opt){const rows=[];for(const smart of['random','careful','notes']){const all=[];for(let i=1;i<=n;i++)all.push(play(smart,i,opt));const avg=f=>all.reduce((a,x)=>a+f(x),0)/n,row={who:smart,done:avg(x=>x.done?1:0),trips:avg(x=>x.trips),falls:avg(x=>x.falls)};for(const k of[1,2,3])row['s'+k]=avg(x=>x.out[k]?x.out[k][0]:0),row['f'+k]=avg(x=>x.out[k]?x.out[k][1]:0);rows.push(row);}return rows;}
module.exports={play,table};
if(require.main===module){const n=+process.argv[2]||2000,show=(t,o)=>{console.log(t);console.table(table(n,o).map(r=>Object.fromEntries(Object.entries(r).map(([k,v])=>[k,typeof v==='number'?+v.toFixed(2):v]))));};
 show('모두 섞어서');show('수첩을 보되 더 욕심내면(힘을 1칸 덜 남김)',{bold:1});show('2칸 덜 남김',{bold:2});for(const first of['water','food'])for(const style of['load','light'])show(first+' · '+style,{first,style});}
