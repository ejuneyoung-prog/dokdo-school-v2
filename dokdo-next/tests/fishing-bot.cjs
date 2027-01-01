// 낚시 난이도 재기: node tests/fishing-bot.cjs. 사람 대신 누르는 봇으로 바다마다 성공률과 한 판(3분) 점수를 적는다.
// 잘하는 쪽·서툰 쪽은 반응 시간과 손 오차가 다르고, 꼼수 쪽은 한 가지만 되풀이한다.
const F=require('../assets/fishing.js');
function rng(s){s|=0;return()=>{s=(s+0x6D2B79F5)|0;let x=Math.imul(s^(s>>>15),1|s);x=(x+Math.imul(x^(x>>>7),61|x))^x;return((x^(x>>>14))>>>0)/4294967296;};}
const DT=1/60,sp=id=>F.SP.find(s=>s.id===id),of=z=>F.SP.filter(s=>s.zone===z);
const KIND={good:{late:.2,sig:.05,aim:.02},poor:{late:.42,sig:.11,aim:.06}};
const gauss=R=>{let u=0;for(let i=0;i<6;i++)u+=R();return u-3;};
// 얕은 바다: 공 맞추기
function ball(s,kind,R,tool){const f=F.startFight(s,F.isPhoto(s)?0:200);f.lives=F.LIVES+(tool==='line'?1:0);if(tool==='reel')f.speed*=.85;let y=f.startY,plan=null,t=0;
 for(;t<40;t+=DT){let tap=false;if(kind==='mash')tap=Math.floor(t*6)>Math.floor((t-DT)*6);else{if(plan===null){const v=f.speed*(1+.12*f.got),d=f.dir>0?(f.zone>=f.pos?f.zone-f.pos:2-f.pos-f.zone):(f.zone<=f.pos?f.pos-f.zone:f.pos+f.zone);plan=Math.max(0,d/v+gauss(R)*KIND[kind].sig*1.3);}plan-=DT;tap=plan<=0;if(tap)plan=null;}
  const r=F.fightStep(f,s,y,tap,DT,R);y=r.hookY;if(r.outcome)return{ok:r.outcome==='landed',perfect:f.clean,t};}return{ok:false,t};}
// 대황 숲: 좌우로 비켜 내리기
function forest(kind,R,tool,dive=0){const f=F.startForest(tool,dive,R),seen=[];let t=0,dir=0,think=0;
 for(;t<60;t+=DT){think-=DT;if(think<=0){if(kind==='still')dir=0;else if(kind==='mash')dir=R()<.5?-1:1;else{const K=KIND[kind];const k=Math.max(0,Math.ceil(f.d-.02)-1),item=f.items.find(q=>!q.got&&!q.gone&&q.d>f.d-.15&&q.d<k+1.9);let to=k<f.rows.length?f.rows[k]:.5;if(item&&item.d<k+1)to=item.x;to+=gauss(R)*K.aim;dir=Math.abs(to-f.x)<(kind==='good'?.02:.05)?0:Math.sign(to-f.x);}think=kind==='good'?.05:kind==='poor'?.2:.3;}
  const r=F.forestStep(f,dir,DT);if(r.outcome)return{ok:r.outcome==='done'&&f.photos.length>0,photos:f.photos,snag:f.snag,perfect:!f.snag,t};}return{ok:false,photos:[],t};}
// 가지초: 힘 겨루기
function tug(s,kind,R,tool){const f=F.startTug(s,tool,R);const slow=()=>KIND[kind]?KIND[kind].late+Math.max(0,gauss(R))*KIND[kind].sig*3.2:0;let t=0,see=false,at=0,lag=slow(); // 서툰 쪽은 가끔 아주 늦게 알아챈다

 for(;t<60;t+=DT){let hold;if(kind==='hold')hold=true;else if(kind==='none')hold=false;else if(kind==='mash')hold=Math.floor(t*6)%2===0;else{const K=KIND[kind],now=f.run||(kind==='good'&&f.t<f.warn*.4);if(now!==see){at+=DT;if(at>lag){see=now;at=0;lag=slow();}}else at=0;hold=!see&&(f.ten<.8||kind==='poor'&&f.run);}
  const r=F.tugStep(f,hold,DT,R);if(r.outcome)return{ok:r.outcome==='landed',perfect:f.clean,t};}return{ok:false,t};}
// 독도새우 바다: 불빛으로 찾아 통발 놓기
function dark(kind,R,tool,high=1.14){const f=F.startDark(tool,high,R);let t=0,wait=1,memo=null;
 for(;t<40;t+=DT){F.darkStep(f,DT,R);wait-=DT;if(wait>0)continue; // 거품을 보고 겨누는 데 걸리는 시간
  const drop=()=>{const r=F.darkTrap(f);memo=null;wait=1.4;return r.outcome?{ok:r.outcome==='landed',s:r.got,perfect:f.usedT===1&&f.usedL<=2,t}:null;};
  if(kind==='random'){if(!f.usedL){F.darkLight(f);wait=.5;continue;}f.x=.1+R()*.8;f.y=.1+R()*(high-.2);const r=drop();if(r)return r;continue;}
  const K=KIND[kind];if(memo){const e=K.aim*.9;f.x=memo.x+memo.vx*(kind==='good'?memo.age:0)+gauss(R)*e;f.y=memo.y+memo.vy*(kind==='good'?memo.age:0)+gauss(R)*e;const r=drop();if(r)return r;continue;}
  const b=f.puffs[f.puffs.length-1];if(b&&!f.aimed){f.aimed=true;wait=kind==='good'?.7:1.1;f.x=b.x;f.y=b.y;continue;}f.aimed=false;if(b){f.x=b.x;f.y=b.y;}else if(t<6&&f.lights){wait=.1;continue;}else{f.x=.2+R()*.6;f.y=.2+R()*(high-.4);}
  if(!F.darkLight(f)){const r=drop();if(r)return r;continue;}
  const hit=f.shrimp.filter(q=>Math.hypot(q.x-f.x,q.y-f.y)<f.r*.95).sort((a,c)=>F.starsOf(c.s)-F.starsOf(a.s));if(hit.length){const age=K.late+.5+(kind==='poor'?1:0);memo={x:hit[0].x,y:hit[0].y,vx:hit[0].vx,vy:hit[0].vy,age};wait=age;}else wait=1.6;}
 return{ok:false,t};}
const rate=(fn,N)=>{let ok=0,t=0;for(let i=0;i<N;i++){const r=fn(rng(i*7919+13));ok+=r.ok;t+=r.t;}return{ok:ok/N,t:t/N};};
// 한 판: 기다리는 시간(내리기·입질·카드)을 더해 3분 동안 한 바다에서만 논다.
function round(z,kind,R,tool){let t=0,score=0,combo=0,dive=0,n=0;const add=(s,perfect)=>{combo++;n++;score+=F.scoreCatch({pts:s.pts,size:F.isPhoto(s)?{key:'normal',mult:1}:F.sizeFor(R()),first:false,perfect,combo,gold:R()<1/9,deep:F.DEEP[z]}).total;};
 while(true){let r;if(z==='A'||z==='C'){const l=of(z),s=l[Math.floor(R()*l.length)];t+=(z==='A'?4.5:5.5)+R()*3;r=z==='A'?ball(s,kind,R,tool):tug(s,kind,R,tool);t+=r.t;if(t>180)break;if(r.ok)add(s,r.perfect);else combo=0;}
  else if(z==='B'){t+=1.2;r=forest(kind,R,tool,dive++);t+=r.t;if(t>180)break;if(r.snag)combo=0;for(const s of r.photos)add(s,r.perfect);}
  else{t+=4;r=dark(kind,R,tool);t+=r.t;if(t>180)break;if(r.ok)add(r.s,r.perfect);else combo=0;}t+=1.5;}
 return{score,n};}
const avg=(z,kind,N,tool)=>{let s=0,n=0;for(let i=0;i<N;i++){const r=round(z,kind,rng(i*31+5),tool);s+=r.score;n+=r.n;}return{score:Math.round(s/N),n:+(n/N).toFixed(1)};};
module.exports={ball,forest,tug,dark,rate,round,avg,sp,rng};
if(require.main===module){const p=x=>Math.round(x.ok*100)+'%('+x.t.toFixed(1)+'초)',N=400;
 for(const tool of [null,'line','reel','lamp'])for(const k of ['good','poor'])console.log(tool||'도구 없음',k,'★1',p(rate(R=>ball(sp('damchi'),k,R,tool),N)),'★2',p(rate(R=>ball(sp('jari'),k,R,tool),N)),'★3',p(rate(R=>ball(sp('bengae'),k,R,tool),N)),'숲',p(rate(R=>forest(k,R,tool),N)),'숲6번째',p(rate(R=>forest(k,R,tool,5),N)),'★4',p(rate(R=>tug(sp('bangeo'),k,R,tool),N)),'★5',p(rate(R=>tug(sp('hokdom'),k,R,tool),N)),'새우',p(rate(R=>dark(k,R,tool),N)));
 console.log('꼼수','마구 누르기★2',p(rate(R=>ball(sp('jari'),'mash',R),N)),'숲 가만히',p(rate(R=>forest('still',R),N)),'숲 아무 쪽',p(rate(R=>forest('mash',R),N)),'계속 당기기★4',p(rate(R=>tug(sp('bangeo'),'hold',R),N)),'줄 도구로',p(rate(R=>tug(sp('bangeo'),'hold',R,'line'),N)),'연타',p(rate(R=>tug(sp('bangeo'),'mash',R),N)),p(rate(R=>tug(sp('hokdom'),'mash',R),N)),'안 당기기',p(rate(R=>tug(sp('bangeo'),'none',R),N)),'새우 아무 데나',p(rate(R=>dark('random',R),N)),'줄 도구로',p(rate(R=>dark('random',R,'line'),N)));
 for(const k of ['good','poor'])console.log('한 판 점수',k,['A','B','C','D'].map(z=>z+' '+JSON.stringify(avg(z,k,60,'line'))).join(' '));
}
