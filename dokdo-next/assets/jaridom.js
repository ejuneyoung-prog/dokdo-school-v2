/* 자리돔 대행진: 플랑크톤과 독도새우를 먹을수록 떼가 길어지는 놀이. 기록은 이 기기에만 저장한다.
   위쪽 절반은 화면 없이도 도는 규칙(검사에서 그대로 쓴다), 아래쪽 boot는 그림·조작·소리다. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else{root.DokdoJari=api;api.boot();}})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
const KEY='dk-jaridom-v1',W=2400,H=2400,STEP=4,GAP=17,TAU=Math.PI*2;
// 바다 다섯 곳. goal 마리가 되면 다음 바다로 내려간다. 앞의 세 곳은 독도 바다 낚시(assets/fishing.js)의 수심대와 같고, 나머지 둘은 놀이를 위해 나눈 것이다.
const SEAS=[
 {name:'얕은 바다',depth:'0~10m',goal:30,junk:8,rivals:3,shrimp:1,top:'#3f9fb5',bot:'#1d6c86'},
 {name:'대황·감태 숲',depth:'10~20m',goal:75,junk:13,rivals:4,shrimp:1,top:'#2b8a86',bot:'#12504f'},
 {name:'암반과 가지초',depth:'20~40m',goal:130,junk:18,rivals:5,shrimp:1,top:'#24688c',bot:'#0f3a57'},
 {name:'어두워지는 비탈',depth:'40~150m',goal:200,junk:23,rivals:6,shrimp:2,top:'#1a4a70',bot:'#0a2540'},
 {name:'독도새우 바다',depth:'150~300m',goal:300,junk:28,rivals:7,shrimp:5,top:'#142f52',bot:'#060f22'}
];
const RANKS=[[1,'첫 물살'],[30,'작은 떼'],[75,'바다숲 떼'],[130,'은빛 떼'],[200,'큰 물결 떼'],[300,'독도 바다 대행진']];
const rankOf=n=>{let r=RANKS[0][1];for(const[k,v]of RANKS)if(n>=k)r=v;return r;};
const SHRIMP_FISH=5,FOOD=170,BOOST_MIN=5;
const JUNK={net:30,bag:17,bottle:13};
const clamp=(v,a,b)=>v<a?a:v>b?b:v,wrap=a=>{while(a>Math.PI)a-=TAU;while(a<-Math.PI)a+=TAU;return a;};
function rng(seed){let s=seed>>>0||1;return()=>{s=(s+0x6D2B79F5)>>>0;let t=s;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296;};}
// 떼가 커지면 한 줄에서 네 줄까지 넓어진다.
const lanes=n=>n<24?1:n<70?2:n<140?3:n<230?4:5;
const rows=n=>Math.ceil(Math.max(0,n-1)/lanes(n));
const bodyR=n=>7+(lanes(n)-1)*5;

// 처음부터 뒤로 곧게 헤엄쳐 온 것처럼 길을 깔아 둔다. 그래야 떼가 한 점에 겹쳐 나타나지 않는다.
function shoal(x,y,a,n,kind){const trail=[];for(let i=Math.ceil((rows(n)+14)*GAP/STEP);i>=0;i--)trail.push({x:x-Math.cos(a)*i*STEP,y:y-Math.sin(a)*i*STEP});return{x,y,a,n,kind,trail,rem:0,inv:0,think:0,want:a,wait:0,fat:bodyR(n)};}
// 머리가 지나온 길에서 d만큼 뒤의 자리
function at(s,d){
 const t=s.trail,last=t.length-1;
 if(d<=s.rem){const p=t[last],k=s.rem?d/s.rem:0;return{x:s.x+(p.x-s.x)*k,y:s.y+(p.y-s.y)*k};}
 const f=(d-s.rem)/STEP,i=Math.floor(f),k=f-i,p=t[Math.max(0,last-i)],q=t[Math.max(0,last-i-1)];
 return{x:p.x+(q.x-p.x)*k,y:p.y+(q.y-p.y)*k};
}
// 돌 방향. 바다 끝 가까이에서 크게 돌 때는 늘 안쪽으로 돈다. 바깥쪽으로 돌면 끝에 막혀 제 꼬리 위로 미끄러진다.
function bend(s){
 const d=wrap(s.want-s.a);if(Math.abs(d)<1.2)return d;
 const ix=s.x<100?1:s.x>W-100?-1:0,iy=s.y<100?1:s.y>H-100?-1:0,mid=s.a+Math.sign(d)*1.2;
 return (ix||iy)&&Math.cos(mid)*ix+Math.sin(mid)*iy<0?-Math.sign(d)*TAU:d;
}
function swim(s,dt,speed,turn){
 s.a=wrap(s.a+clamp(bend(s),-turn*dt,turn*dt));
 let left=speed*dt;
 while(left>1e-6){
  const m=Math.min(left,STEP-s.rem),nx=clamp(s.x+Math.cos(s.a)*m,20,W-20),ny=clamp(s.y+Math.sin(s.a)*m,20,H-20),d=Math.hypot(nx-s.x,ny-s.y);
  s.x=nx;s.y=ny;s.rem+=d;left-=m;
  if(s.rem>=STEP-1e-6){s.trail.push({x:nx,y:ny});s.rem=0;}
  if(d<1e-6)break;
 }
 const keep=Math.ceil((rows(s.n)+14)*GAP/STEP)+4;if(s.trail.length>keep*2)s.trail.splice(0,s.trail.length-keep);
}
// (x,y)가 떼의 몸에 닿았나. from은 머리에서 이만큼은 건너뛴다(자기 떼 검사용).
function touches(s,x,y,r,from){
 const R=rows(s.n),rr=r+bodyR(s.n),far=s.rem+(s.trail.length-1)*STEP;
 for(let k=0;k<R;k++){const d=GAP*(k+1);if(d<from)continue;if(d>far)break;const p=at(s,d);if((p.x-x)*(p.x-x)+(p.y-y)*(p.y-y)<rr*rr)return true;}
 return false;
}

function create(seed){
 const R=rng(seed||1),g={t:0,sea:0,peak:1,state:'play',me:shoal(W/2,H/2,-Math.PI/2,1,'jari'),rivals:[],food:[],shrimp:[],junk:[],events:[],boosting:0,shed:0,rescues:0,won:false,R};
 const spot=far=>{for(let i=0;i<40;i++){const x=40+R()*(W-80),y=40+R()*(H-80);if(Math.hypot(x-g.me.x,y-g.me.y)>far)return{x,y};}return{x:40,y:40};};
 g.spot=spot;
 const feed=(p,big)=>{g.food.push({x:p.x,y:p.y,ph:R()*TAU,kind:R()<.5?0:1,big:!!big});};
 g.feed=feed;
 for(let i=0;i<FOOD;i++)feed(spot(i<12?30:90));
 for(let i=0;i<8;i++){const a=i/8*TAU;feed({x:g.me.x+Math.cos(a)*90,y:g.me.y+Math.sin(a)*90});}
 stock(g);return g;
}
// 지금 바다에 맞게 쓰레기·다른 떼·독도새우 수를 채운다.
function stock(g){
 const c=SEAS[g.sea],R=g.R;
 while(g.junk.length<c.junk){const p=g.spot(480),r=R(),k=r<.4?'net':r<.75?'bag':'bottle',a=R()*TAU,v=8+R()*14;g.junk.push({x:p.x,y:p.y,k,r:JUNK[k],vx:Math.cos(a)*v,vy:Math.sin(a)*v,ph:R()*TAU});}
 while(g.rivals.length<c.rivals){const p=g.spot(620);g.rivals.push(shoal(p.x,p.y,R()*TAU,8+Math.floor(R()*(8+g.sea*11)),R()<.5?'yongchi':'jwichi'));}
 while(g.shrimp.length<c.shrimp){const p=g.spot(260);g.shrimp.push({x:p.x,y:p.y,a:R()*TAU,ph:R()*TAU});}
}
function scatter(g,s){
 const n=Math.min(40,Math.ceil(s.n*.8));for(let i=0;i<n;i++){const p=at(s,i/n*rows(s.n)*GAP);g.feed({x:clamp(p.x+(g.R()-.5)*26,20,W-20),y:clamp(p.y+(g.R()-.5)*26,20,H-20)},true);}
 g.events.push({k:'scatter',x:s.x,y:s.y});const p=g.spot(700);Object.assign(s,shoal(p.x,p.y,g.R()*TAU,8+Math.floor(g.R()*(8+g.sea*11)),s.kind));s.wait=3;
}
function grow(g,n){
 g.me.n=Math.min(SEAS[SEAS.length-1].goal,g.me.n+n);g.peak=Math.max(g.peak,g.me.n);
 while(g.state==='play'&&g.me.n>=SEAS[g.sea].goal){
  if(g.sea===SEAS.length-1){g.state='over';g.won=true;g.events.push({k:'win'});return;}
  g.sea++;stock(g);g.events.push({k:'sea',sea:g.sea});
 }
}
function rivalThink(g,s){
 const R=g.R;let best=null,bd=1e9;
 for(const f of g.food){const d=(f.x-s.x)**2+(f.y-s.y)**2-(f.big?20000:0);if(d<bd){bd=d;best=f;}}
 if(best)s.want=Math.atan2(best.y-s.y,best.x-s.x);
 // 앞이 막혔으면 돌아간다. 앞쪽 바다의 떼일수록 늦게 알아챈다.
 const look=44+g.sea*12,seen=(a,d)=>{const x=s.x+Math.cos(a)*d,y=s.y+Math.sin(a)*d;if(x<30||y<30||x>W-30||y>H-30)return true;for(const j of g.junk)if(Math.hypot(j.x-x,j.y-y)<j.r+16)return true;if(touches(g.me,x,y,12,0))return true;for(const o of g.rivals)if(o!==s&&!o.wait&&touches(o,x,y,10,0))return true;return false;};
 if(seen(s.a,look)||seen(s.a,look*.5)){const side=R()<.5?1:-1;for(const k of [.9,1.6,2.4])for(const d of [side,-side])if(!seen(s.a+d*k,look)){s.want=s.a+d*k;return;}}
}
/* 한 걸음. input: {want:각도|null, boost:bool} */
function step(g,dt,input){
 if(g.state!=='play')return g;
 dt=Math.min(dt,.05);g.t+=dt;const me=g.me,R=g.R;
 if(input&&input.want!=null)me.want=input.want;
 me.inv=Math.max(0,me.inv-dt);me.fat=Math.min(bodyR(me.n),me.fat+6*dt); // 줄이 늘 때 몸이 갑자기 굵어져 부딪히지 않게 천천히 굵어진다
 const fast=!!(input&&input.boost)&&me.n>BOOST_MIN;g.boosting=fast?1:0;
 if(fast){g.shed+=dt;if(g.shed>=.5){g.shed-=.5;const p=at(me,(rows(me.n)+1)*GAP);me.n--;g.feed(p,true);}}
 swim(me,dt,(138+g.sea*8)*(fast?1.65:1),4.4);
 for(const s of g.rivals){if(s.wait){s.wait=Math.max(0,s.wait-dt);if(!s.wait){const p=g.spot(620);Object.assign(s,shoal(p.x,p.y,R()*TAU,s.n,s.kind));}continue;}s.think-=dt;if(s.think<=0){s.think=.12+R()*.1;rivalThink(g,s);}swim(s,dt,112+g.sea*7,3.4);}
 // 먹이
 for(let i=g.food.length-1;i>=0;i--){const f=g.food[i];let dx=me.x-f.x,dy=me.y-f.y,d=Math.hypot(dx,dy);
  if(d<52){const v=Math.min(d,240*dt);f.x+=dx/(d||1)*v;f.y+=dy/(d||1)*v;d-=v;}
  if(d<15){g.food.splice(i,1);g.events.push({k:'eat',x:f.x,y:f.y});grow(g,1);if(g.state!=='play')return g;continue;}
  for(const s of g.rivals)if(!s.wait&&Math.abs(s.x-f.x)<15&&Math.abs(s.y-f.y)<15){g.food.splice(i,1);if(s.n<20+g.sea*14)s.n++;break;}
 }
 while(g.food.length<FOOD)g.feed(g.spot(160));
 // 독도새우: 다가가면 뒤로 튕겨 달아난다
 for(let i=g.shrimp.length-1;i>=0;i--){const s=g.shrimp[i],dx=s.x-me.x,dy=s.y-me.y,d=Math.hypot(dx,dy);
  if(d<130)s.a=wrap(s.a+clamp(wrap(Math.atan2(dy,dx)-s.a),-3*dt,3*dt));else if(R()<dt*.5)s.a=wrap(s.a+(R()-.5)*2);
  const v=d<130?84:22;s.x+=Math.cos(s.a)*v*dt;s.y+=Math.sin(s.a)*v*dt;if(s.x<40||s.x>W-40||s.y<40||s.y>H-40){s.a=Math.atan2(H/2-s.y,W/2-s.x);s.x=clamp(s.x,40,W-40);s.y=clamp(s.y,40,H-40);}
  if(d<24){g.shrimp.splice(i,1);g.events.push({k:'shrimp',x:s.x,y:s.y});grow(g,SHRIMP_FISH);if(g.state!=='play')return g;}
 }
 if(g.shrimp.length<SEAS[g.sea].shrimp&&R()<dt*.25)stock(g);
 for(const j of g.junk){j.x+=j.vx*dt;j.y+=j.vy*dt;if(j.x<j.r||j.x>W-j.r)j.vx*=-1;if(j.y<j.r||j.y>H-j.r)j.vy*=-1;j.x=clamp(j.x,j.r,W-j.r);j.y=clamp(j.y,j.r,H-j.r);}
 // 다른 떼가 내 떼에 부딪히면 흩어진다
 for(const s of g.rivals)if(!s.wait&&(touches(me,s.x,s.y,5,0)))scatter(g,s);
 if(!me.inv){let hit=null;
  for(const j of g.junk)if(Math.hypot(j.x-me.x,j.y-me.y)<j.r+6){hit=j.k;break;}
  if(!hit)for(const s of g.rivals){if(s.wait)continue;if(Math.hypot(s.x-me.x,s.y-me.y)<15){if(me.n>s.n){scatter(g,s);continue;}hit='rival';break;}if(touches(s,me.x,me.y,3,0)){hit='rival';break;}}
  if(!hit&&touches(me,me.x,me.y,me.fat-bodyR(me.n)-3,170))hit='self';
  if(hit){g.state='crash';g.hit=hit;g.events.push({k:'crash',hit,x:me.x,y:me.y});}
 }
 return g;
}
// 문제를 맞혔을 때 지키는 마릿수: 절반. 다만 지금 바다에 들어올 때의 마릿수 아래로는 줄지 않는다.
const kept=g=>Math.min(g.me.n,Math.max(Math.ceil(g.me.n/2),g.sea?SEAS[g.sea-1].goal:1));
// 부딪힌 뒤: 맞히면 이어 간다. 틀리거나 그만두면 끝.
function rescue(g,ok){
 if(g.state!=='crash')return g;
 if(!ok){g.state='over';return g;}
 g.me.n=kept(g);g.me.inv=3;g.rescues++;g.state='play';
 for(const j of g.junk)if(Math.hypot(j.x-g.me.x,j.y-g.me.y)<160)Object.assign(j,g.spot(480));
 return g;
}
// 문제 고르기: 그림 자료 없이 답할 수 있는 문항 가운데 바다 문항을 먼저, 한 판에 같은 문항은 한 번만.
const SEA_SRC=['forest','effect','nature'];
function pickQuestion(data,used,R){
 const ok=data&&Array.isArray(data.questions)?data.questions.filter(q=>!q.requiresMaterial&&!used.includes(q.id)&&q.ko&&!q.ko.material&&!q.ko.context):[];if(!ok.length)return null;
 const sea=ok.filter(q=>q.sourceIds.some(s=>SEA_SRC.includes(s))),pool=sea.length?sea:ok,q=pool[Math.floor(R()*pool.length)];
 const order=q.ko.choices.map((_,i)=>i);for(let i=order.length-1;i>0;i--){const j=Math.floor(R()*(i+1));[order[i],order[j]]=[order[j],order[i]];}
 const src=q.sourceIds.map(id=>data.sources[id]).filter(Boolean);
 return{id:q.id,q:q.ko.q,explain:q.ko.explain,choices:order.map(i=>({text:q.ko.choices[i],right:i===q.answer})),src};
}
function cleanSave(o){const n=(v,m)=>typeof v==='number'&&isFinite(v)&&v>=1?Math.min(Math.floor(v),m):0;o=o&&typeof o==='object'?o:{};return{best:n(o.best,300),sea:n(o.sea,5),wins:n(o.wins,9999),time:n(o.time,1e6),sound:o.sound!==false};}
function record(save,g){const s=cleanSave(save),out={newBest:g.peak>s.best};s.best=Math.max(s.best,g.peak);s.sea=Math.max(s.sea,g.sea+1);if(g.won){s.wins++;const t=Math.max(1,Math.round(g.t));if(!s.time||t<s.time)s.time=t;}out.save=s;return out;}

/* ───────── 화면 ───────── */
function boot(){
 const $=id=>document.getElementById(id),cv=$('sea');if(!cv)return;const c=cv.getContext('2d');
 const calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
 let save;try{save=cleanSave(JSON.parse(localStorage.getItem(KEY)||'{}'));}catch(e){save=cleanSave({});}
 const keep=()=>{try{localStorage.setItem(KEY,JSON.stringify(save));}catch(e){}};
 let g=null,vw=0,vh=0,dpr=1,last=0,raf=0,paused=false,point=null,keys={},boost=false,fx=[],zoom=1,fish=[],used=[],base=0,finger=null,flash=0,shake=0,combo=0,comboT=0,data=null,lastSea=-1;
 const mark=ms=>window.DokdoTapGuard&&window.DokdoTapGuard.mark(ms);
 const cam={x:W/2,y:H/2};
 // 소리(합성음)
 let ac=null;const tone=(f,d,type,v,to)=>{if(!save.sound||!ac)return;const o=ac.createOscillator(),a=ac.createGain(),t=ac.currentTime;o.type=type||'sine';o.frequency.setValueAtTime(f,t);if(to)o.frequency.exponentialRampToValueAtTime(to,t+d);a.gain.setValueAtTime(v||.08,t);a.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(a).connect(ac.destination);o.start(t);o.stop(t+d);};
 const wake=()=>{if(!ac){const A=window.AudioContext||window.webkitAudioContext;if(A)try{ac=new A();}catch(e){}}if(ac&&ac.state==='suspended')ac.resume().catch(()=>{});};
 const SCALE=[392,440,523,587,659,784,880,1047];
 // 문제 은행은 놀이를 시작한 뒤에 받는다(첫 화면을 가볍게).
 function bank(){if(data||bank.on)return;bank.on=true;const s=document.createElement('script');s.src='./assets/course-data.js';s.onload=()=>{data=window.DokdoCourseData||null;};s.onerror=()=>{bank.on=false;};document.head.append(s);}
 function size(){const r=cv.getBoundingClientRect();dpr=Math.min(2,window.devicePixelRatio||1);vw=r.width;vh=r.height;cv.width=Math.round(vw*dpr);cv.height=Math.round(vh*dpr);if(!g||g.state!=='play'||paused)draw(0);}
 const scale=()=>clamp(Math.min(vw,vh)/350,.95,2)*zoom;

 // 그림 도장: 물고기는 한 번만 그려 두고 돌려 쓴다
 function stamp(w,h,f){const k=3,o=document.createElement('canvas');o.width=w*k;o.height=h*k;const x=o.getContext('2d');x.scale(k,k);x.translate(w/2,h/2);f(x);return{o,w,h};}
 const fishStamp=(body,belly,line,stripe)=>stamp(26,18,x=>{x.fillStyle=body;x.beginPath();x.moveTo(-6,0);x.lineTo(-12,-6);x.lineTo(-10,0);x.lineTo(-12,6);x.closePath();x.fill();x.beginPath();x.moveTo(-4,-4);x.quadraticCurveTo(0,-9,5,-5);x.lineTo(-4,-3);x.fill();x.beginPath();x.moveTo(-3,4);x.quadraticCurveTo(0,8,3,5);x.fill();x.beginPath();x.ellipse(1,0,9,5.6,0,0,TAU);x.fill();x.fillStyle=belly;x.beginPath();x.ellipse(2,1.8,7,3.2,0,0,TAU);x.fill();if(stripe){x.strokeStyle=stripe;x.lineWidth=1.6;x.beginPath();x.moveTo(-7,-.6);x.lineTo(8,-.6);x.stroke();}x.strokeStyle=line;x.lineWidth=.9;x.beginPath();x.ellipse(1,0,9,5.6,0,0,TAU);x.stroke();x.fillStyle='#fff';x.beginPath();x.arc(6,-1.4,1.9,0,TAU);x.fill();x.fillStyle='#0b1c26';x.beginPath();x.arc(6.5,-1.4,1.05,0,TAU);x.fill();});
 const ART={jari:fishStamp('#7f9a95','#e4efe6','#f2ffe9aa'),lead:fishStamp('#c79a2e','#fff0b8','#fff9d8'),yongchi:fishStamp('#c9794a','#f0cfa3','#ffd9b066','#7b3c22'),jwichi:fishStamp('#8a7fae','#d9d2ec','#d9d2ec66')};
 const shrimpArt=stamp(40,26,x=>{x.strokeStyle='#ffd9c9';x.lineWidth=.8;for(const s of[-1,1]){x.beginPath();x.moveTo(12,-2);x.quadraticCurveTo(20,-8*s-4,18,-12);x.stroke();}x.fillStyle='#e8705c';x.beginPath();x.moveTo(14,-3);x.quadraticCurveTo(4,-11,-7,-5);x.quadraticCurveTo(-14,0,-13,8);x.lineTo(-17,11);x.lineTo(-9,11);x.quadraticCurveTo(-8,3,0,2);x.quadraticCurveTo(9,3,14,-3);x.fill();x.strokeStyle='#ffc3b0';x.lineWidth=1.3;for(const k of[-9,-4,1,6]){x.beginPath();x.moveTo(k,-6+(k<-6?3:0));x.lineTo(k-1,2);x.stroke();}x.strokeStyle='#e8705c';x.lineWidth=1.1;for(const k of[-4,0,4,8]){x.beginPath();x.moveTo(k,2);x.lineTo(k-2,7);x.stroke();}x.fillStyle='#1a0d10';x.beginPath();x.arc(10,-4,1.4,0,TAU);x.fill();});
 const junkArt={
  net:stamp(84,84,x=>{x.strokeStyle='#d8c08a';x.lineWidth=1.6;x.beginPath();x.arc(0,0,30,0,TAU);x.clip();for(let i=-60;i<=60;i+=9){x.beginPath();x.moveTo(i-30,-32);x.quadraticCurveTo(i+5,0,i+30,32);x.stroke();x.beginPath();x.moveTo(i+30,-32);x.quadraticCurveTo(i-5,0,i-30,32);x.stroke();}x.lineWidth=5;x.strokeStyle='#8a6a34';x.beginPath();x.arc(0,0,30,0,TAU);x.stroke();for(let i=0;i<7;i++){x.fillStyle='#ef7d42';x.beginPath();x.arc(Math.cos(i/7*TAU)*27,Math.sin(i/7*TAU)*27,3.6,0,TAU);x.fill();}}),
  bag:stamp(48,52,x=>{x.fillStyle='#ffffffb0';x.strokeStyle='#ffffff';x.lineWidth=1.4;x.beginPath();x.moveTo(-12,-8);x.quadraticCurveTo(-18,8,-11,17);x.quadraticCurveTo(0,21,11,17);x.quadraticCurveTo(18,8,12,-8);x.closePath();x.fill();x.stroke();x.lineWidth=3;x.beginPath();x.arc(-7,-10,5,Math.PI,0);x.stroke();x.beginPath();x.arc(7,-10,5,Math.PI,0);x.stroke();x.strokeStyle='#e8593a';x.lineWidth=2;x.beginPath();x.moveTo(-5,3);x.lineTo(5,3);x.moveTo(-5,8);x.lineTo(5,8);x.stroke();}),
  bottle:stamp(40,40,x=>{x.rotate(.6);x.fillStyle='#bfe9ffc0';x.strokeStyle='#eefaff';x.lineWidth=1.4;x.beginPath();x.roundRect?x.roundRect(-6,-9,12,23,4):x.rect(-6,-9,12,23);x.fill();x.stroke();x.fillRect(-3,-14,6,6);x.fillStyle='#e8593a';x.fillRect(-4,-17,8,4);x.fillStyle='#ffffffcc';x.fillRect(-6,0,12,6);})
 };
 function put(s,x,y,a,k){c.save();c.translate(x,y);c.rotate(a);if(Math.cos(a)<0)c.scale(1,-1);if(k)c.scale(k,k);c.drawImage(s.o,-s.w/2,-s.h/2,s.w,s.h);c.restore();}
 const seen=(x,y,m)=>{const s=scale();return Math.abs(x-cam.x)<vw/2/s+m&&Math.abs(y-cam.y)<vh/2/s+m;};
 function drawShoal(s,mine,t){
  if(s.wait)return;const w=lanes(s.n),R=rows(s.n),art=ART[s.kind];
  if(mine&&s.inv&&Math.floor(t*8)%2)c.globalAlpha=.45;
  for(let k=R-1;k>=0;k--){const d=GAP*(k+1),p=at(s,d);if(!seen(p.x,p.y,40))continue;const q=at(s,Math.max(0,d-8)),a=Math.atan2(q.y-p.y,q.x-p.x)||s.a;
   const cnt=k===R-1?((s.n-1)-1)%w+1:w;
   for(let i=0;i<cnt;i++){const off=(i-(cnt-1)/2)*12.5+(calm?0:Math.sin(t*5+k*.7+i*2)*2.4),fwd=(i%2?-7:0)+((k*31+i*17)%5-2)*1.2;put(art,p.x-Math.sin(a)*off+Math.cos(a)*fwd,p.y+Math.cos(a)*off+Math.sin(a)*fwd,a,1);}}
  put(mine?ART.lead:art,s.x,s.y,s.a,mine?1.25:1.1);c.globalAlpha=1;
 }
 function sea(t){
  const n=SEAS[g?g.sea:0],gr=c.createLinearGradient(0,0,0,vh);gr.addColorStop(0,n.top);gr.addColorStop(1,n.bot);c.fillStyle=gr;c.fillRect(0,0,vw,vh);
  // 햇살
  if((g?g.sea:0)<3){c.save();c.globalAlpha=.09-.02*(g?g.sea:0);c.fillStyle='#fff';for(let i=0;i<5;i++){const x=((i*173-cam.x*.12)%(vw+260)+vw+260)%(vw+260)-130+(calm?0:Math.sin(t*.4+i)*14);c.beginPath();c.moveTo(x,0);c.lineTo(x+46,0);c.lineTo(x-60,vh);c.lineTo(x-150,vh);c.fill();}c.restore();}
 }
 // 바닥 무늬: 바다마다 다른 배경(바다숲·바위)
 function floor(t){
  const s=g?g.sea:0,v=scale(),x0=Math.floor((cam.x-vw/2/v)/150)-1,x1=Math.ceil((cam.x+vw/2/v)/150)+1,y0=Math.floor((cam.y-vh/2/v)/150)-1,y1=Math.ceil((cam.y+vh/2/v)/150)+1;
  for(let i=x0;i<=x1;i++)for(let j=y0;j<=y1;j++){const h=(Math.imul(i*73856093^j*19349663,2654435761)>>>0)/4294967296,x=i*150+h*110,y=j*150+(h*977%1)*110;
   if(x<0||y<0||x>W||y>H)continue;
   if(s===1&&h<.62){c.strokeStyle=h<.3?'#5f7f3a66':'#7a6a2c66';c.lineWidth=7;c.lineCap='round';for(let b=0;b<4;b++){const sw=calm?0:Math.sin(t*1.1+i+b)*7;c.beginPath();c.moveTo(x+b*9,y+44);c.quadraticCurveTo(x+b*13-12+sw,y+8,x+b*17-20+sw*1.6,y-30-b*4);c.stroke();}}
   else if(h<.5){c.fillStyle=['#ffffff12','#0','#0b2a3f55','#06182c66','#02081455'][s]==='#0'?'#0a3c3b44':['#ffffff12','','#0b2a3f66','#06182c77','#02081466'][s];c.beginPath();c.ellipse(x,y,34+h*50,20+h*30,h*3,0,TAU);c.fill();}
   else if(h>.9){c.fillStyle='#ffffff22';c.beginPath();c.arc(x,y-(calm?0:(t*14+h*300)%60),3+h*2,0,TAU);c.fill();}}
  c.strokeStyle='#ffffff55';c.lineWidth=6;c.setLineDash([18,16]);c.strokeRect(4,4,W-8,H-8);c.setLineDash([]);
 }
 function draw(t){
  c.setTransform(dpr,0,0,dpr,0,0);sea(t);if(!g)return;
  const s=scale();c.save();c.translate(vw/2,vh/2);if(shake&&!calm)c.translate((Math.random()-.5)*shake,(Math.random()-.5)*shake);c.scale(s,s);c.translate(-cam.x,-cam.y);
  floor(t);
  for(const f of g.food){if(!seen(f.x,f.y,20))continue;const r=(f.big?5:3.6)+(calm?0:Math.sin(t*3+f.ph)*.6);c.fillStyle=f.kind?'#d7ff8a':'#8dffd9';c.globalAlpha=.25;c.beginPath();c.arc(f.x,f.y,r*2.3,0,TAU);c.fill();c.globalAlpha=1;c.beginPath();if(f.kind)c.arc(f.x,f.y,r,0,TAU);else for(let i=0;i<8;i++){const a=i/8*TAU+f.ph,q=i%2?r*.55:r*1.25;c.lineTo(f.x+Math.cos(a)*q,f.y+Math.sin(a)*q);}c.fill();}
  for(const q of g.shrimp)if(seen(q.x,q.y,40)){c.globalAlpha=.2;c.fillStyle='#ffd1a8';c.beginPath();c.arc(q.x,q.y,24+(calm?0:Math.sin(t*4+q.ph)*3),0,TAU);c.fill();c.globalAlpha=1;put(shrimpArt,q.x,q.y,q.a,1.1);}
  for(const j of g.junk)if(seen(j.x,j.y,50)){c.save();c.translate(j.x,j.y);c.rotate(calm?0:Math.sin(t*.7+j.ph)*.25);const a=junkArt[j.k];c.drawImage(a.o,-a.w/2,-a.h/2,a.w,a.h);c.restore();}
  for(const r of g.rivals)drawShoal(r,false,t);drawShoal(g.me,true,t);
  for(const f of fx){c.globalAlpha=clamp(f.l/f.m,0,1);if(f.txt){c.font='700 16px Gmarket,GmarketSans,"Apple SD Gothic Neo","Malgun Gothic",sans-serif';c.textAlign='center';c.lineWidth=4;c.strokeStyle='#06223499';c.strokeText(f.txt,f.x,f.y);c.fillStyle=f.c;c.fillText(f.txt,f.x,f.y);}else{c.fillStyle=f.c;c.beginPath();c.arc(f.x,f.y,f.r,0,TAU);c.fill();}}c.globalAlpha=1;
  c.restore();
  // 가까운 독도새우가 화면 밖이면 가장자리에 방향을 알려 준다
  let near=null,nd=1e9;for(const q of g.shrimp){const d=Math.hypot(q.x-g.me.x,q.y-g.me.y);if(d<nd){nd=d;near=q;}}
  if(near&&!seen(near.x,near.y,-10)){const a=Math.atan2(near.y-g.me.y,near.x-g.me.x),rx=vw/2-34,ry=vh/2-92,k=Math.min(rx/Math.abs(Math.cos(a)||1e-6),ry/Math.abs(Math.sin(a)||1e-6)),x=vw/2+Math.cos(a)*k,y=vh/2+Math.sin(a)*k;c.globalAlpha=.85;c.fillStyle='#fff3e8';c.beginPath();c.arc(x,y,19,0,TAU);c.fill();c.fillStyle='#e8705c';c.beginPath();c.moveTo(x+Math.cos(a)*29,y+Math.sin(a)*29);c.lineTo(x+Math.cos(a+.5)*19,y+Math.sin(a+.5)*19);c.lineTo(x+Math.cos(a-.5)*19,y+Math.sin(a-.5)*19);c.fill();c.globalAlpha=1;put(shrimpArt,x,y,0,.72);}
  if(flash>0){c.fillStyle='rgba(232,89,58,'+flash*.4+')';c.fillRect(0,0,vw,vh);}
 }
 const burst=(x,y,col,n)=>{if(calm)return;for(let i=0;i<n&&fx.length<120;i++){const a=Math.random()*TAU,v=20+Math.random()*70;fx.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,r:1.5+Math.random()*2.5,c:col,l:.5,m:.5});}};
 const say=(x,y,txt,col)=>fx.push({x,y:y-20,vx:0,vy:-34,txt,c:col||'#fff',l:1.1,m:1.1});
 function banner(big,small){$('banner-big').textContent=big;$('banner-small').textContent=small;const b=$('banner');b.hidden=false;clearTimeout(banner.t);banner.t=setTimeout(()=>b.hidden=true,2600);$('live').textContent=big+'. '+small;}
 function hud(){
  const n=SEAS[g.sea],from=g.sea?SEAS[g.sea-1].goal:0;
  $('h-count').textContent=g.me.n;$('h-sea').textContent=(g.sea+1)+' · '+n.name;$('h-goal').textContent=(g.sea===SEAS.length-1?'완주까지 ':'다음 바다까지 ')+Math.max(0,n.goal-g.me.n)+'마리';
  const b=$('h-bar');b.max=n.goal-from;b.value=clamp(g.me.n-from,0,n.goal-from);$('boost').disabled=g.me.n<=BOOST_MIN;
 }
 function events(){
  for(const e of g.events){
   if(e.k==='eat'){combo=comboT>0?combo+1:0;comboT=.7;tone(SCALE[combo%SCALE.length]*(combo>=8?1.5:1),.09,'triangle',.05);burst(e.x,e.y,'#d7ff8a',3);}
   else if(e.k==='shrimp'){tone(660,.12,'square',.04);setTimeout(()=>tone(990,.2,'square',.04),90);burst(e.x,e.y,'#ffb49e',14);say(e.x,e.y,'독도새우! +'+SHRIMP_FISH+'마리','#ffe1d3');}
   else if(e.k==='scatter'){if(seen(e.x,e.y,60)){tone(300,.25,'sawtooth',.03,120);say(e.x,e.y,'떼가 흩어졌어요! 먹이가 가득','#fff3b0');}}
   else if(e.k==='sea'){const n=SEAS[e.sea];tone(523,.15,'triangle',.07);setTimeout(()=>tone(784,.3,'triangle',.07),130);banner('바다 '+(e.sea+1)+' · '+n.name,'수심 '+n.depth+' · '+n.goal+'마리를 모아요');}
   else if(e.k==='crash'){tone(160,.4,'sawtooth',.08,50);flash=calm?0:1;shake=12;ask();}
   else if(e.k==='win'){[523,659,784,1047].forEach((f,i)=>setTimeout(()=>tone(f,.3,'triangle',.08),i*130));finish();}
  }
  g.events.length=0;
 }
 function steer(){
  let kx=(keys.ArrowRight||keys.KeyD?1:0)-(keys.ArrowLeft||keys.KeyA?1:0),ky=(keys.ArrowDown||keys.KeyS?1:0)-(keys.ArrowUp||keys.KeyW?1:0);
  if(kx||ky)return Math.atan2(ky,kx);
  if(joy&&joy.on)return Math.atan2(joy.y,joy.x);
  // 화면 한가운데(물고기 자리)에서 잰다. 물고기 위에 손가락을 얹으면 가던 쪽으로 곧게 간다.
  if(point){const dx=point.x-vw/2,dy=point.y-vh/2;if(Math.hypot(dx,dy)>30)return Math.atan2(dy,dx);}
  return null;
 }
 function loop(now){
  raf=0;if(!g||paused)return;const dt=Math.min(.05,(now-last)/1000||0);last=now;
  if(g.state==='play'){let left=dt;while(left>0&&g.state==='play'){const d=Math.min(left,1/60);step(g,d,{want:steer(),boost});left-=d;}events();if(g.state==='play')hud();}
  comboT-=dt;flash=Math.max(0,flash-dt*2);shake=Math.max(0,shake-dt*30);
  for(let i=fx.length-1;i>=0;i--){const f=fx[i];f.l-=dt;f.x+=f.vx*dt;f.y+=f.vy*dt;if(f.l<=0)fx.splice(i,1);}
  zoom+=((1-.26*Math.min(1,g.me.n/240))-zoom)*Math.min(1,dt*1.5);const k=Math.min(1,dt*7);cam.x+=(g.me.x-cam.x)*k;cam.y+=(g.me.y-cam.y)*k;
  draw(now/1000);if(g.state==='play'||flash>0||fx.length)go();
 }
 const go=()=>{if(!raf)raf=requestAnimationFrame(loop);};
 const only=id=>{mark(id==='ask'?700:350);for(const p of['title','pause-panel','ask','result'])$(p).hidden=p!==id;document.body.classList.toggle('playing',id===null);};
 function start(seed){
  wake();bank();g=create(seed||(Math.random()*2**31)|0);cam.x=g.me.x;cam.y=g.me.y;zoom=1;fx=[];used=[];combo=0;flash=shake=0;base=save.best;point=finger=null;boost=false;paused=false;only(null);size();hud();
  banner('바다 1 · '+SEAS[0].name,'플랑크톤을 먹고 떼를 키워요');cv.focus({preventScroll:true});last=performance.now();go();
 }
 const WHY={net:'버려진 그물에 걸렸어요.',bag:'비닐봉지에 부딪혔어요.',bottle:'페트병에 부딪혔어요.',rival:'다른 떼에 부딪혔어요.',self:'우리 떼의 꼬리에 부딪혔어요.'};
 function ask(){
  boost=false;keys={};point=finger=null;const q=pickQuestion(data,used,Math.random),n=$('ask-next'),on=()=>{rescue(g,true);only(null);flash=shake=0;hud();cv.focus({preventScroll:true});last=performance.now();go();};
  only('ask');$('ask-why').textContent=WHY[g.hit]||'';
  if(!q){ // 문제 은행이 아직 안 왔다: 아이 탓이 아니므로 그냥 이어 간다
   bank();$('ask-lead').textContent='';$('ask-q').textContent='문제를 아직 불러오지 못했어요';$('ask-choices').replaceChildren();$('ask-mark').textContent='';$('ask-explain').textContent='이번에는 문제 없이 '+kept(g)+'마리를 지키고 이어 가요.';$('ask-src').replaceChildren();$('ask-after').hidden=false;n.textContent='이어서 헤엄치기';n.onclick=on;$('ask-q').focus({preventScroll:true});return;
  }
  used.push(q.id);$('ask-lead').textContent='문제를 맞히면 '+kept(g)+'마리를 지키고 이어 가요.';$('ask-q').textContent=q.q;
  const box=$('ask-choices');box.replaceChildren();$('ask-after').hidden=true;
  q.choices.forEach((ch,i)=>{const b=document.createElement('button');b.type='button';b.className='j-choice';b.textContent=ch.text;b.onclick=()=>{
   for(const o of box.children){o.disabled=true;}[...box.children].forEach((o,k)=>{if(q.choices[k].right)o.classList.add('right');});if(!ch.right)b.classList.add('wrong');
   $('ask-mark').textContent=ch.right?'정답이에요!':'아쉬워요. 다음에는 맞힐 수 있어요.';$('ask-explain').textContent=q.explain;
   const s=$('ask-src');s.replaceChildren();if(q.src[0]){s.append('출처 · ');const a=document.createElement('a');a.href=q.src[0].url;a.target='_blank';a.rel='noopener noreferrer';a.textContent=q.src[0].title;s.append(a);}
   $('ask-after').hidden=false;mark(500);n.textContent=ch.right?'이어서 헤엄치기':'결과 보기';tone(ch.right?784:220,.25,'triangle',.07);
   n.onclick=ch.right?on:()=>{rescue(g,false);finish();};n.focus();
  };box.append(b);});$('ask').scrollTop=0;$('ask-q').focus({preventScroll:true});
 }
 // 운동장으로 나가거나 창을 닫아도 여기까지의 기록이 남게 한다
 function stash(){if(g&&!g.won){save=record(save,g).save;keep();}}
 function finish(){
  const r=record(save,g);save=r.save;keep();only('result');
  $('r-title').textContent=g.won?'독도 바다 대행진 완성!':'오늘의 떼';$('r-count').textContent=g.peak+'마리';$('r-rank').textContent=rankOf(g.peak);
  $('r-detail').textContent='바다 '+(g.sea+1)+'('+SEAS[g.sea].name+')까지 · '+Math.floor(g.t/60)+'분 '+Math.floor(g.t%60)+'초';
  $('r-best').textContent=g.peak>base?'새 기록이에요!':'나의 최고 '+save.best+'마리';$('again').focus({preventScroll:true});title();
 }
 function title(){
  $('t-best').textContent=save.best?'나의 최고 '+save.best+'마리 · '+rankOf(save.best)+(save.wins?' · 완주 '+save.wins+'번':''):'아직 기록이 없어요. 한 마리로 시작해요.';
  const ol=$('t-seas');ol.replaceChildren();SEAS.forEach((n,i)=>{const li=document.createElement('li');li.className=save.best>=n.goal?'done':'';const b=document.createElement('b');b.textContent=n.name;li.append(b,' '+n.goal+'마리');ol.append(li);});
  for(const id of['sound','sound2']){$(id).setAttribute('aria-pressed',String(save.sound));$(id).textContent=save.sound?'소리 · 켜짐':'소리 · 꺼짐';}
 }
 function pause(on){if(!g||g.state!=='play')return;paused=on;if(on){boost=false;point=finger=null;stash();only('pause-panel');$('resume').focus({preventScroll:true});}else{wake();only(null);last=performance.now();cv.focus({preventScroll:true});go();}}
 // 오른쪽 아래 방향 조이스틱. 화면을 눌러 헤엄치는 것도 그대로 된다.
 const joy=window.DokdoJoystick&&DokdoJoystick.touchy()?DokdoJoystick.create(cv.parentNode):null;
 const pos=e=>{const r=cv.getBoundingClientRect();point={x:e.clientX-r.left,y:e.clientY-r.top};};
 // 먼저 댄 손가락만 방향을 잡는다
 cv.addEventListener('pointerdown',e=>{e.preventDefault();if(finger!=null&&e.pointerType!=='mouse')return;finger=e.pointerId;pos(e);try{cv.setPointerCapture(e.pointerId);}catch(x){}});
 cv.addEventListener('pointermove',e=>{if(e.pointerType==='mouse'||e.pointerId===finger)pos(e);});
 for(const k of['pointerup','pointercancel'])cv.addEventListener(k,e=>{if(e.pointerId!==finger)return;finger=null;if(e.pointerType!=='mouse')point=null;});
 const bb=$('boost');bb.addEventListener('pointerdown',e=>{boost=true;try{bb.setPointerCapture(e.pointerId);}catch(x){}e.preventDefault();});for(const k of['pointerup','pointercancel','lostpointercapture'])bb.addEventListener(k,()=>{boost=false;});bb.addEventListener('contextmenu',e=>e.preventDefault());
 document.addEventListener('keydown',e=>{const live=g&&g.state==='play'&&!paused;if(e.code==='Escape'||e.code==='KeyP'){if(g&&g.state==='play'){pause(!paused);e.preventDefault();}return;}if(!live)return;if(/^(Arrow|Key[WASD]$)/.test(e.code)){keys[e.code]=true;point=null;e.preventDefault();}else if(e.code==='Space'&&!(e.target instanceof Element&&e.target.closest('button:not(#boost),a'))){boost=true;e.preventDefault();}});
 document.addEventListener('keyup',e=>{delete keys[e.code];if(e.code==='Space')boost=false;});
 document.addEventListener('visibilitychange',()=>{if(document.hidden){keys={};pause(true);}});window.addEventListener('pagehide',stash);window.addEventListener('blur',()=>{keys={};boost=false;});
 $('start').onclick=()=>start();$('again').onclick=()=>start();$('restart').onclick=()=>{stash();start();};$('resume').onclick=()=>pause(false);$('pause').onclick=()=>pause(true);
 $('quit').onclick=()=>{rescue(Object.assign(g,{state:'crash'}),false);paused=false;finish();};$('home').onclick=()=>{g=null;only('title');title();draw(0);$('start').focus({preventScroll:true});};
 $('sound').onclick=$('sound2').onclick=()=>{save.sound=!save.sound;keep();title();if(save.sound){wake();tone(660,.12,'triangle',.06);}};
 window.addEventListener('resize',size);if(window.ResizeObserver)new ResizeObserver(size).observe(cv);
 title();size();
 api.test={start,get game(){return g;},get data(){return data;},pause,ask:()=>{g.state='crash';g.hit='net';ask();},hud,events};
}
const api={KEY,W,H,SEAS,RANKS,SHRIMP_FISH,BOOST_MIN,rankOf,lanes,rows,create,step,kept,rescue,grow,at,touches,pickQuestion,cleanSave,record,boot};
return api;
});
