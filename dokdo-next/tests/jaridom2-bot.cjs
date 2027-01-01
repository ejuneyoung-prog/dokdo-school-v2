/* 자리돔 2를 사람 대신 해 보는 로봇. 얼마나 오래 걸리고 얼마나 자주 으뜸이 되는지 잰다: node tests/jaridom2-bot.cjs 40
   careful: 큰 물고기와 쓰레기를 피하고 먹이와 작은 물고기를 쫓는다. greedy: 가까운 먹이만 본다. still: 가만히 있는다. */
const E=require('../assets/jaridom2.js');
function aim(g,who){
 const me=g.me,r=E.radius(me.m);if(who==='still')return{a:null};
 let fx=0,fy=0;
 if(who==='careful'){
  for(const f of g.fish)if(E.beats(f,me)){const d=Math.hypot(f.x-me.x,f.y-me.y),reach=190+E.radius(f.m);if(d<reach){const k=(reach-d)/reach*6;fx+=(me.x-f.x)/d*k;fy+=(me.y-f.y)/d*k;}}
  for(const b of g.bad){const d=Math.hypot(b.x-me.x,b.y-me.y);if(d<r+60){const k=(r+60-d)/(r+60)*3;fx+=(me.x-b.x)/d*k;fy+=(me.y-b.y)/d*k;}}
  for(const[x,y]of[[me.x,0],[me.x,E.H],[0,me.y],[E.W,me.y]]){const d=Math.hypot(x-me.x,y-me.y);if(d<90){fx+=(me.x-x)/90;fy+=(me.y-y)/90;}}
 }
 let best=null,bd=1e9;
 for(const o of g.food){const d=Math.hypot(o.x-me.x,o.y-me.y)/(o.k==='shrimp'?3:o.k==='bit'?1.8:1);if(d<bd){bd=d;best=o;}}
 if(who==='careful')for(const f of g.fish)if(E.beats(me,f)){const d=Math.hypot(f.x-me.x,f.y-me.y)/Math.max(1.2,f.m/6);if(d<bd&&d<260){bd=d;best=f;}}
 if(best){const d=Math.hypot(best.x-me.x,best.y-me.y)||1;fx+=(best.x-me.x)/d;fy+=(best.y-me.y)/d;}
 return{a:Math.atan2(fy,fx),boost:false};
}
function play(who,seed,maxSec=600){
 const g=E.create(seed);let asked=0;
 while(g.t<maxSec&&g.state!=='over'){E.step(g,1/30,aim(g,who));if(g.state==='ask'){asked++;E.rescue(g,(seed+asked)%5<3);}}
 return{won:g.won,t:g.t,peak:g.peak,ate:g.ate,hurt:g.hurt,by:g.by,asked};
}
module.exports={play,aim};
if(require.main===module){const n=+process.argv[2]||30;for(const who of['careful','greedy','still']){const a=Array.from({length:n},(_,i)=>play(who,i*7919+3)),avg=f=>a.reduce((t,x)=>t+f(x),0)/n;
 console.log(who.padEnd(8),'으뜸 '+(100*avg(x=>+x.won)).toFixed(0)+'% · 평균 '+avg(x=>x.t).toFixed(0)+'초 · 이긴 판 평균 '+(a.filter(x=>x.won).reduce((t,x)=>t+x.t,0)/Math.max(1,a.filter(x=>x.won).length)).toFixed(0)+'초 · 가장 컸을 때 '+avg(x=>x.peak).toFixed(0)+' · 이긴 물고기 '+avg(x=>x.ate).toFixed(1)+' · 쓰레기 '+avg(x=>x.hurt).toFixed(1)+' · 문제 '+avg(x=>x.asked).toFixed(1));}}
