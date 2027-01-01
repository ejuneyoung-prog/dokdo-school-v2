#!/usr/bin/env node
/* 독도에서 살아남기 모의 실행. node tools/survival_sim.cjs [횟수]
   random 아무렇게나 · safe 늘 안전하게 · bold 늘 크게 걸고 뗏목으로 · plan 따져 보고 뗏목으로 · lamp 등대를 켜 SOS로 */
'use strict';
const men0=(g,can)=>can.filter(k=>k!=='dog').sort((a,b)=>g.hp[b]-g.hp[a])[0];
const E=require('../assets/survival.js');
function rng(a){return()=>{a=(a+0x6D2B79F5)|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
/* pair: 0 늘 혼자, 1 형편이 될 때 함께(기본), 2 갈 수 있으면 늘 함께 */
function play(who,seed,s=E.fresh(),pair=1){
 const R=rng(seed*7919+3),any=who==='random',pk=a=>a[Math.floor(R()*a.length)];E.start(s,seed*104729+11);const g=s.run;
 for(let i=0;i<300&&g.phase!=='end';i++){
  if(g.phase==='day'){
   const quiz=()=>{if(g.quiz&&R()<(any?.5:1))E.radioCall(s,R()<(any?.35:.6));};if(E.canGo(g))quiz();
   if(E.canSOS(g)){E.rescue(s);continue;}
   if(E.canGo(g)){const p=E.goOdds(g),left=E.LAST-g.day,min=any?0:who==='bold'?50:left<1?0:left<2?50:g.meal<2?60:80;if(p>=min&&(!any||R()<.4)){E.launch(s);continue;}}
   const ill=E.sickOnes(g);if(ill.length&&!g.care&&(!any||R()<.5)){const k=any?pk(ill):ill.slice().sort((a,b)=>g.hp[a]-g.hp[b])[0];if(any)E.care(s,k,pk(['med','nurse']));else if(!E.care(s,k,'med')&&g.meal>2)E.care(s,k,'nurse');}
   const h=E.homes(g).sort((a,b)=>g.hp[a]-g.hp[b]),give=any?h.filter(()=>R()<.5):h.filter(k=>g.hp[k]<=(g.meal>=6?3:2)).slice(0,g.meal),can=E.IDS.filter(k=>E.canSend(g,k)&&(any||g.hp[k]>=(who==='lamp'?2:3)));let to=null,pl;
   if(can.length&&(!any||R()<.5)&&!(!any&&who!=='lamp'&&g.day>=E.LAST-2&&E.count(g)>=3)){const men=can.filter(k=>E.canLamp(g,k));
    if(any){to=pk(can);pl=pk(['shore','far',...(E.canLamp(g,to)?['light']:[]),...(E.canSpring(g,to)?['spring']:[])]);}
    else if(who==='lamp'&&men.length&&g.meal>=3){to=men.sort((a,b)=>g.hp[b]-g.hp[a])[0];pl='light';}
    else{to=can.includes('dog')?'dog':can.sort((a,b)=>g.hp[b]-g.hp[a])[0];pl=g.meal<4||who==='lamp'?'shore':'far';if(pl==='shore'&&g.lamp){to=men0(g,can)||to;if(E.canSpring(g,to))pl='spring';}}}
   if(to&&!E.canPlace(g,pl)){pl=['shore','spring'].find(x=>E.canPlace(g,x)&&(x!=='spring'||E.canSpring(g,to)))||null;if(!pl)to=null;}
   if(to&&pl==='light')quiz();
   let mate='';if(to&&pair){const wing=l=>l.filter(m=>E.canJoin(g,to,m,pl));if(any){if(R()<.4)mate=pk([...wing(E.IDS),''])||'';}
    else{let lead=to;if(to==='dog'){const a=['dad','mom'].filter(k=>E.canSend(g,k)&&E.canJoin(g,k,'dog',pl)).sort((a,b)=>g.hp[b]-g.hp[a])[0];if(a&&(pair===2||g.meal>=6)){lead=a;mate='dog';}}
     else if(pair===2||g.meal>=6){const o=wing(E.IDS).filter(k=>g.hp[k]>=2).sort((a,b)=>(a==='me')-(b==='me')||g.hp[b]-g.hp[a]);mate=o.find(k=>k==='dog')||(pair===2||pl==='light'?o[0]:'')||'';}to=lead;}}
   if(!E.spend(s,give.filter(k=>k!==to&&k!==mate),to,pl,mate))E.spend(s,give,null,null);continue;}
  if(g.phase==='night'){if(g.quiz&&R()<(any?.5:1))E.radioCall(s,R()<(any?.35:.6));const c=['a','b'].filter(x=>E.canPick(g,x)),e=E.EVENTS[g.ev];let x=pk(c);if(who==='safe')x=c.includes('b')?'b':'a';if(who==='bold')x='a';
   if(who==='plan'||who==='lamp'){const val={meal:g.meal<3?1.3:.7,part:who==='lamp'?.3:E.count(g)<5?3.4:.8,one:g.hp[g.who]<=2?1.3:.5,dog:g.hp.dog<=2?1.3:.5,all:2.2,ready:E.count(g)>=3?.08:.01,home:1,map:1,next:0},v=o=>Object.keys(o).reduce((t,k)=>t+(k==='next'?2:o[k]*val[k]),0),sc=y=>{const p=E.odds(g,y)/100;return p*v(e[y].win)+(1-p)*v(E.loseOf(g,y))-(e[y].need?e[y].need.meal*(g.meal<4?1.2:.7):0);};x=c.sort((a,b)=>sc(b)-sc(a))[0];}
   E.choose(s,x);continue;}
  E.dawn(s);
 }
 return{end:g.end,how:g.how,day:g.day,stars:E.starsOf(g),found:g.found.length,map:s.map.length};
}
function table(n,pair){return['random','safe','bold','plan','lamp'].map(who=>{const a=Array.from({length:n},(_,i)=>play(who,i+1,undefined,pair)),avg=f=>a.reduce((t,x)=>t+f(x),0)/n;return{who,win:avg(x=>+(x.end==='saved')),storm:avg(x=>+(x.end==='storm')),day:avg(x=>x.day),stars3:avg(x=>+(x.stars===3)),found:avg(x=>x.found)};});}
/** 지도 여섯 조각을 다 모으는 데 몇 판이 드나 */
function runsToMap(n,who='plan'){let t=0;for(let i=0;i<n;i++){const s=E.fresh();let k=0;while(s.map.length<6&&k<40){play(who,i*97+k+1,s);E.close(s);k++;}t+=k;}return t/n;}
module.exports={play,table,runsToMap};
if(require.main===module){const n=+process.argv[2]||2000,pr=process.argv[3]===undefined?1:+process.argv[3];for(const r of table(n,pr))console.log(r.who.padEnd(7),'탈출 '+(100*r.win).toFixed(0)+'% · 태풍 '+(100*r.storm).toFixed(0)+'% · 평균 '+r.day.toFixed(1)+'일 · 별 셋 '+(100*r.stars3).toFixed(0)+'% · 지도 '+r.found.toFixed(2)+'장');console.log('지도 완성까지 평균',runsToMap(300).toFixed(1)+'판');}
