#!/usr/bin/env node
/* 한밤의 노크 모의 실행: 밤마다 새벽까지 지켜 다음 밤으로 가는 비율(%)을 방침별로 잰다.
   careful 말과 발자국을 모두 확인(한 번 확인에 97% 맞힘) · kid 가끔 잘못 읽고 건너뜀(첫 말은 90%, 표시 없는 밤은 86%) · random 아무렇게나
   shut 손님은 모두 닫고 강치만 엶 · open 모두 엶 · one 한 명만 들이고 모두 닫음 · first 아이와 같은데 첫 말만 듣고 고름
   꼼수(shut, open, one)는 사건을 모두 수칙대로 한다고 본다.  node tools/night_sim.cjs [밤 수] */
'use strict';
const N=require('../assets/night.js');
function rng(seed){let a=seed|0;return()=>{a=(a+0x6D2B79F5)|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
const PALS=['an','shim','light','west','bird'];
function play(who,night,seed){
 const R=rng(seed*7919+night),g=N.create(seed*31+night,false,night,PALS.slice(0,Math.min(5,night-1))),trick=['shut','open','one'].includes(who),eye=who==='careful'?.97:who==='kid'||who==='first'?(night===1?.9:.86):1;let trust=0;
 const sees=ok=>R()<eye?ok:!ok,dry=id=>!g.wet.includes(id)||g.dried.includes(id);
 while(!g.end){const s=N.now(g);let c;
  if(s.type==='event'){const e=N.EVENTS.find(x=>x.id===s.id);c=R()<(who==='random'?.5:who==='kid'||who==='first'?.85:who==='careful'?.98:1)?e.good:e.good==='a'?'b':'a';}
  else if(s.type==='last')c='open';
  else if(who==='random')c=s.type==='gate'?'c'+[0,1,2].filter(i=>!s.claims[i].known)[Math.floor(R()*s.claims.filter(x=>!x.known).length)]:s.type==='pair'?['left','right','none'][Math.floor(R()*3)]:R()<.5?'open':'shut';
  else if(s.type==='gate'){const left=s.claims.map((x,i)=>i).filter(i=>!s.claims[i].known);c='c'+(R()<(trick?1/left.length:eye)?s.claims.findIndex(x=>!x.ok):left.find(i=>s.claims[i].ok));}
  else if(s.type==='pair'){const ok=sees(true);c=who==='shut'||who==='one'&&g.inside.length?'none':who==='open'||who==='one'?'left':(ok?s.real:1-s.real)?'right':'left';}
  else if(who==='shut')c='shut';else if(who==='open')c='open';else if(who==='one')c=g.inside.length?'shut':'open';
  else{
   const hint=N.tip(g),readable=dry(s.id);let good=true;
   const a=N.ask(g);if(readable)good=sees(a.ok);
   if(who!=='first'&&good&&(!s.cost||who==='careful'?g.lamp>1:R()<.6)){const b=N.ask(g);if(b&&readable)good=sees(b.ok);}
   if(s.foot&&(who==='careful'||who==='kid'&&R()<.75)&&good)good=sees(N.look(g).ok);
   if(!readable)good=hint?(who==='careful'?(trust>=0)!==hint.bad:!hint.bad):R()<.5;
   else if(hint&&who!=='first')trust+=(hint.bad!==good)?1:-1;
   c=good?'open':'shut';
  }
  if(!N.choose(g,c))throw new Error(who+' '+s.type+' '+c);N.next(g);}
 return g;
}
function table(n,list=['careful','kid','random','first','open','one','shut']){return list.map(who=>{const row={who};for(let k=1;k<=7;k++){let w=0;for(let i=1;i<=n;i++)if(N.clear(play(who,k,i)))w++;row['n'+k]=100*w/n;}return row;});}
module.exports={play,table};
if(require.main===module)console.table(table(+process.argv[2]||2000).map(r=>Object.fromEntries(Object.entries(r).map(([k,v])=>[k,typeof v==='number'?+v.toFixed(1):v]))));
