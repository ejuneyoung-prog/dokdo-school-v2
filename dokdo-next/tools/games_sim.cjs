// 바다 청소와 삽살개 달리기의 난이도를 봇으로 잽니다. 실제 아이의 성공률은 아닙니다.
// node tools/games_sim.cjs runner [판 수] [라운드,…]   node tools/games_sim.cjs blocks [판 수] [단계,…]
'use strict';
const G=require('../assets/games-core.js');
const what=process.argv[2];process.argv.splice(2,1);
if(what==='blocks')blocks();else runner();
function runner(){
const DT=1/40;let seed=5;const rnd=()=>((seed=(seed*1664525+1013904223)>>>0)/4294967296);const gauss=()=>Math.sqrt(-2*Math.log(rnd()+1e-9))*Math.cos(6.283*rnd());
const copy=g=>({...g,objects:g.objects.map(o=>({...o})),stars:[],transition:null,spawn:99,easy:0,bag:[]});
// 지금 상태에서 delay 뒤에 hold초 누르면 얼마나 오래 사나
function sim(g,delay,hold,T){const c=copy(g);let t=0,j=false,r=false,d=0;while(t<T){if(!j&&t>=delay){if(!G.jump(c))return -1;j=true;}if(j&&!r&&t>=delay+hold){G.releaseJump(c);r=true;}G.runnerStep(c,DT,()=>.5);t+=DT;if(c.over)return t;if(c.phase!=='running')return T;
  if(j&&r&&t>delay+hold+.1&&G.footing(c)!==null&&c.vy<=0&&Math.abs(c.y-G.footing(c))<=6&&!d)d=t;}
 return T+(d?0:0);}
function plan(g){const look=(c=>{let m=9;for(const o of g.objects){if(o.passed||o.id==='ledge'||G.friend(o)||o.x+o.w<100)continue;if(o.id==='branch')continue;m=Math.min(m,(o.x-126)/g.speed);}return m;})();
 if(look>.55)return null; // 아직 멀다
 const T=.95;if(sim(g,9,0,1.05)>=1.05)return null;
 let best=null;for(const h of[.08,.42]){let run=[],wins=[];for(let d=0;d<=.5;d+=.025){if(sim(g,d,h,d+T)>=d+T)run.push(d);else if(run.length){wins.push(run);run=[];}}if(run.length)wins.push(run);for(const w of wins)if(!best||w.length>best.n+ (0))best={n:w.length,d:w[w.length>>1],h};}
 return best;}
function round(g0,kind,skill){const g=g0;let press=null,rel=null,t=0,idle=0;while(!g.over&&g.phase==='running'&&t<60){
  if(kind==='plan'&&press===null&&rel===null&&G.footing(g)!==null&&Math.abs(g.y-G.footing(g))<6&&g.vy<=0){if(idle<=0){const p=plan(g);if(p){press=t+Math.max(0,p.d+gauss()*skill.j);round.h=Math.max(.03,p.h+gauss()*skill.h);}else idle=.05;}}
  if(kind==='hold'||kind==='tap'||kind==='mash'){ // 꼼수: 가까워지면 늘 같은 누르기
   if(press===null&&rel===null&&G.footing(g)!==null&&g.vy<=0){const near=kind==='mash'||g.objects.some(o=>!o.passed&&!G.friend(o)&&!['raft','ledge'].includes(o.id)&&(o.x-126)/g.speed<.16+skill.j*0&&o.x+o.w>126);if(near){press=t+Math.max(0,gauss()*skill.j);round.h=kind==='tap'?.08:.42;}}}
  if(press!==null&&t>=press){if(G.jump(g))rel=t+round.h;press=null;}
  if(rel!==null&&t>=rel){G.releaseJump(g);rel=null;}
  G.runnerStep(g,DT,rnd);t+=DT;idle-=DT;}
 return g;}
function at(n){const g=G.newRunner();g.round=n;g.speed=G.roundPlan(n).speed;g.easy=n===1?2:0;g.nextKind=Math.floor(rnd()*10);g.score=0;return g;}
const N=+process.argv[2]||60,rounds=(process.argv[3]||'1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,18,20').split(',').map(Number);
const bots={good:['plan',{j:.025,h:.02}],clumsy:['plan',{j:.075,h:.05}],hold:['hold',{j:.075}],tap:['tap',{j:.075}],mash:['mash',{j:0}],idle:['none',{}]};
console.log('round '+Object.keys(bots).join(' '));
const why={};
for(const n of rounds){const line=[n];for(const[k,[kind,sk]]of Object.entries(bots)){let win=0,st=0;for(let i=0;i<N;i++){const g=round(at(n),kind,sk);if(g.phase==='round-clear')win++;else if(k==='good')(why[n]??={})[g.hitKind]=(why[n][g.hitKind]||0)+1;st+=g.collected;}line.push(k+':'+Math.round(win/N*100)+'%'+(k==='good'?'('+(st/N).toFixed(1)+')':''));}console.log(line.join('  '));}
console.log(JSON.stringify(why));
}
function blocks(){
let seed=9;const rnd=()=>((seed=(seed*1664525+1013904223)>>>0)/4294967296);
function moves(g,only){const m=[];for(let i=0;i<3;i++)if(only===undefined||i===only)for(let y=0;y<8;y++)for(let x=0;x<8;x++)if(G.fits(g,i,x,y))m.push([i,x,y]);return m;}
const room=g=>{let n=0;for(const id of[3,4,5,8,9]){const t={...g,pieces:[id]};let k=0;for(let y=0;y<8;y++)for(let x=0;x<8;x++)if(G.fits(t,0,x,y))k++;n+=Math.min(k,8);}return n;};
function good(g){let best=null,bv=-1e9;for(const m of moves(g)){const c=G.clone(g);const r=G.place(c,...m,()=>.5);if(r.completed)return m;let v=(c.over?-1e5:0)+r.lines*30+(r.rescued?60:0)+(r.loosened||0)*8+room(c)*2;const full=c.board.flat().filter(Boolean).length;v-=full*1.2;
  if(c.spawn)v-=c.board[0].filter(Boolean).length*25+c.board[1].filter(Boolean).length*8;
  for(let k=0;k<8;k++){const a=c.board[k].filter(Boolean).length,b=c.board.filter(r=>r[k]).length;v+=(a*a+b*b)*.25;}
  // 이웃이 막힌 외딴 빈칸
  for(let y=0;y<8;y++)for(let x=0;x<8;x++)if(!c.board[y][x]&&[[1,0],[-1,0],[0,1],[0,-1]].every(([p,q])=>c.board[y+q]?.[x+p]!==0))v-=6;
  if(v>bv){bv=v;best=m;}}return best;}
const half=g=>rnd()<.5?bots.hint(g):bots.random(g);
const bots={good,half,hint:g=>{const h=G.hint(g);return h&&[h.i,h.x,h.y];},random:g=>{const m=moves(g);return m[Math.floor(rnd()*m.length)];},first:g=>moves(g)[0]};
const N=+process.argv[2]||40,ms=3000;
const head=['stage'];console.log('stage '+Object.keys(bots).map(k=>k+' win%/mv').join('  '));
for(const n of (process.argv[3]||'1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20').split(',').map(Number)){const line=[n];for(const[k,f]of Object.entries(bots)){let w=0,mv=0,time=0;const runs=k==='good'?Math.min(N,30):N;for(let r=0;r<runs;r++){const g=G.newBlocks(rnd,n);while(!g.over&&g.phase==='playing'){G.blockTick(g,ms);if(g.over)break;let m=f(g);if(!m){let hit=null;for(let y=0;y<8&&!hit;y++)for(let x=0;x<8;x++)if(g.board[y][x]){hit=[x,y];break;}if(!hit||!G.hammer(g,...hit))break;continue;}if(g.hammers&&(k==='good')&&moves(g).length<6){/* keep */}G.place(g,...m,rnd);}
  if(g.phase==='mission-clear'){w++;mv+=g.moves;}else if(g.endReason==='time')time++;}line.push(k+' '+Math.round(w/runs*100)+'%/'+(w?Math.round(mv/w):'-')+(time?' t'+time:''));}console.log(line.join('  '));}
}
