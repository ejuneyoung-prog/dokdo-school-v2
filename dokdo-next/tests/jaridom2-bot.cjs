/* 자리돔 2를 사람 대신 해 보는 로봇: node tests/jaridom2-bot.cjs 40
   careful: 큰 물고기·쓰레기·방어 떼·그물을 피하고 먹이와 아이템을 쫓는다. child: 0.55초마다 보고 빗나가며 아주 가까운 위험만 피하고 쌩!은 가끔 쓴다. greedy: 가까운 먹이만 본다. still: 가만히 있는다. */
const E=require('../assets/jaridom2.js');
function aim(g,who){
 const me=g.me,r=E.radius(me.m),W=E.STAGES[g.stage].size;if(who==='still')return{a:null};
 if(who==='child'){if(g.botT>g.t&&g.botA)return g.botA;g.botT=g.t+.55;}
 const eye=who==='careful'?200:who==='child'?70:0;let fx=0,fy=0,danger=0;
 if(eye){
  for(const f of g.fish)if(E.beats(f,me)&&!(g.fx.star>0)&&!g.ally){const d=Math.hypot(f.x-me.x,f.y-me.y),reach=eye+E.radius(f.m);if(d<reach){const k=(reach-d)/reach*6;fx+=(me.x-f.x)/d*k;fy+=(me.y-f.y)/d*k;danger=Math.max(danger,k);}}
  for(const b of g.bad){const d=Math.hypot(b.x-me.x,b.y-me.y)||1,z=r+eye*.3;if(d<z){const k=(z-d)/z*3;fx+=(me.x-b.x)/d*k;fy+=(me.y-b.y)/d*k;}}
  if(g.rush&&Math.abs(me.y-g.rush.y)<130)fy+=(me.y>=g.rush.y?1:-1)*(me.y<160?-1:me.y>W-160?-1:1)*(who==='child'?3:7);
  if(g.sweep&&(g.sweep.x-me.x)*g.sweep.dir<60&&Math.abs(g.sweep.x-me.x)<420&&Math.abs(me.y-g.sweep.y)>g.sweep.hole-r-20)fy+=(g.sweep.y>me.y?1:-1)*5;
  for(const[x,y]of[[me.x,0],[me.x,W],[0,me.y],[W,me.y]]){const d=Math.hypot(x-me.x,y-me.y);if(d<90){fx+=(me.x-x)/60;fy+=(me.y-y)/60;}}
 }
 let best=null,bd=1e9;if(g.gate){best=g.gate;bd=0;}for(const o of g.food){const d=Math.hypot(o.x-me.x,o.y-me.y)/(o.k==='shrimp'?3:o.k==='bit'?1.8:1);if(d<bd){bd=d;best=o;}}
 if(eye){for(const o of g.items){const d=Math.hypot(o.x-me.x,o.y-me.y)/5;if(d<bd){bd=d;best=o;}}for(const p of g.pals)if(!p.on){const d=Math.hypot(p.x-me.x,p.y-me.y)/3;if(d<bd){bd=d;best=p;}}
  for(const f of g.fish)if(E.beats(me,f)){const d=Math.hypot(f.x-me.x,f.y-me.y)/2;if(d<bd&&d<130){bd=d;best=f;}}}
 if(best){const d=Math.hypot(best.x-me.x,best.y-me.y)||1;fx+=(best.x-me.x)/d;fy+=(best.y-me.y)/d;}
 const out={a:Math.atan2(fy,fx),boost:danger>2.2||!!(eye&&g.fx.boost>0)};if(who==='child'){out.a+=(g.R()-.5)*.9;out.boost=out.boost&&g.R()<.3;g.botA=out;}return out;
}
function play(who,seed,stage=0,maxSec=900){
 const g=E.create(seed,stage),at=[];let asked=0,was=g.stage,hp=[0,0,0,0,0];
 while(g.t<maxSec&&g.state!=='over'){E.step(g,1/30,aim(g,who));for(const e of g.events)if(e.t==='bump')hp[g.stage]++;if(g.stage!==was){at.push(g.t);was=g.stage;}if(g.state==='ask'){asked++;E.rescue(g,(seed+asked)%5<3);}}
 return{won:g.won,t:g.t,best:g.best,stage:g.stage,stolen:g.stolen||0,ate:g.ate,hurt:g.hurt,picked:g.picked,by:g.by,asked,at,hp};
}
module.exports={play,aim};
if(require.main===module){const n=+process.argv[2]||30;for(const who of['careful','child','greedy','still']){const a=Array.from({length:n},(_,i)=>play(who,i*7919+3)),avg=f=>a.reduce((t,x)=>t+f(x),0)/n,w=a.filter(x=>x.won),pct=x=>(100*x/n).toFixed(0)+'%';
 console.log(who.padEnd(8),'다 자람 '+pct(w.length),'· 그때 '+(w.reduce((t,x)=>t+x.t,0)/Math.max(1,w.length)).toFixed(0)+'초 · 닿은 바다',[1,2,3,4].map(k=>(k+1)+':'+pct(a.filter(x=>x.stage>=k).length)).join(' '),'· 부딪힘',[0,1,2,3,4].map(k=>avg(x=>x.hp[k]).toFixed(1)).join('/'),'· 아이템',avg(x=>x.picked).toFixed(1),'· 쓰레기',avg(x=>x.hurt).toFixed(1),'· 문제',avg(x=>x.asked).toFixed(1),'· 바다마다 걸린 초',[0,1,2,3].map(k=>{const v=a.filter(x=>x.at.length>k).map(x=>x.at[k]-(x.at[k-1]||0));return(v.reduce((t,x)=>t+x,0)/Math.max(1,v.length)).toFixed(0);}).join('/'));}}
