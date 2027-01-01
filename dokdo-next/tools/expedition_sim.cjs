#!/usr/bin/env node
/* 독도 탐험 모의 실행: 방침마다 단계별 탐험 횟수와 실패율(쓰러져 돌아온 비율)을 잰다.
   notes 수첩과 새 규칙을 모두 봄 · kid 가끔 아무렇게나 고르고 욕심내고 새 규칙을 덜 봄 · careful 길은 아무렇게나, 힘은 보고 돌아감
   random 아무렇게나 · onestep 한 걸음만 가고 돌아오기만 함 · never 지칠 때까지 돌아가지 않음
   돌아서는 눈치는 모든 단계에서 같게 둔다. 그래야 단계의 어려움만 잰다.
   node tools/expedition_sim.cjs [사람 수] */
'use strict';
const E=require('../assets/expedition.js');
const STAGES=[1,2,3,4],WHO=['random','careful','notes'];
function rng(seed){let a=seed|0;return()=>{a=(a+0x6D2B79F5)|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
/* 수첩에 적힌 것만으로 매긴 점수. 숨은 확률은 보지 않는다. 처음 보는 낌새는 중간쯤으로 본다. */
function score(s,i,blind){const sign=s.run.opts[i],m=(s.notes[s.run.stage]||{})[blind?sign:E.meaning(s,sign)]||{},v={find:2,big:4,rest:1.6,quiet:-.5,nest:-1.5,hit:-3};let n=0,t=0;for(const k of E.KINDS){n+=m[k]||0;t+=(m[k]||0)*v[k];}return(t+.6)/(n+1.5)+(blind?0:E.sail(s.run,i)*.5);}
function play(who,seed,opt={}){
 const R=rng(seed*7919+13),s=E.fresh(seed*104729+7),out={},wild=who==='random',trick=who==='onestep'||who==='never',quizP=opt.quiz==null?.5:opt.quiz,limit=opt.limit||400;let mark=0,markF=0;
 for(let trip=0;trip<limit&&s.stage<=E.LAST_STAGE;trip++){
  const c=E.pending(s);if(c){const f=opt[c.key]||(R()<.5?c.a[0]:c.b[0]);E.decide(s,f);}
  if(!wild&&!trick){for(const id of['flag','staff','line']){const cost=E.TOOLS[id].cost,after=k=>s.bag[k]+s.store[k]-(cost[k]||0);if(E.canMake(s,id)&&Object.keys(cost).every(k=>after(k)>=(E.needs(s)[k]||0)))E.make(s,id);}}
  else if(wild)for(const id in E.TOOLS)if(R()<.3)E.make(s,id);
  const st=s.stage;if(E.build(s)){out[st]=[s.trips-mark,s.falls-markF];mark=s.trips;markF=s.falls;continue;}
  E.depart(s,Math.floor(R()*2**31));
  while(s.run){const r=s.run,p=r.phase;
   if(p==='quiz'){E.rescue(s,R()<quizP);continue;}
   if(p==='event'){E.meet(s,R()<.5||(!wild&&r.hp>4)?'a':'b');continue;}
   if(p==='rock'){const t=E.target(s).id;E.spot(s,R()<(wild||trick?1/3:who==='kid'?.7:.85)?t:r.rocks[Math.floor(R()*3)]);continue;}
   if(p==='edge'||p==='fallen'){E.home(s);continue;}
   const any=()=>Math.floor(R()*r.opts.length);
   if(who==='onestep'){if(r.step)E.home(s);else E.go(s,any());continue;}
   if(who==='never'){E.go(s,any());continue;}
   if(wild){if(r.step&&R()<.12){E.home(s);continue;}if(R()<.3)E.eat(s);E.go(s,any());continue;}
   if(r.food&&r.hp<=E.maxHp(s)-3)E.eat(s);
   const kid=who==='kid',best=who==='careful'||kid&&R()<.35?any():r.opts.reduce((b,x,i)=>score(s,i,kid)>score(s,b,kid)?i:b,0);
   const danger=r.step>=6?4:r.step>=3?3:2,edge=who==='notes'?(score(s,best)>.9?-1:score(s,best)<-.5?1:0):0;
   if(r.step&&r.hp-E.covered(r)*(kid?.7:1)<=danger+edge-(kid?1:0)-(opt.bold||0)){E.home(s);continue;}
   E.go(s,best);
  }
  if(st===3&&s.stage===4){out[3]=[s.trips-mark,s.falls-markF];mark=s.trips;markF=s.falls;}
 }
 return{out,trips:s.trips,falls:s.falls,done:s.stage>E.LAST_STAGE};
}
function table(n,opt={},list=WHO){const rows=[];for(const who of list){const all=[];for(let i=1;i<=n;i++)all.push(play(who,i,opt));const sum=f=>all.reduce((a,x)=>a+f(x),0),avg=f=>sum(f)/n,row={who,done:avg(x=>x.done?1:0),trips:avg(x=>x.trips),falls:avg(x=>x.falls)};
 for(const k of STAGES){const t=sum(x=>x.out[k]?x.out[k][0]:0),c=sum(x=>x.out[k]?1:0);row['s'+k]=c?t/c:0;row['f'+k]=t?100*sum(x=>x.out[k]?x.out[k][1]:0)/t:0;}rows.push(row);}return rows;}
module.exports={play,table};
if(require.main===module){const n=+process.argv[2]||1500,show=(t,o,l)=>{console.log(t+' (s 탐험 횟수, f 탐험 한 번의 실패율 %)');console.table(table(n,o,l).map(r=>Object.fromEntries(Object.entries(r).map(([k,v])=>[k,typeof v==='number'?+v.toFixed(1):v]))));};
 show('방침별',{},['notes','careful','kid','random']);show('꼼수, 탐험 60번까지',{limit:60},['onestep','never']);for(const first of['water','food'])for(const style of['load','light'])show(first+' · '+style,{first,style},['notes']);}
