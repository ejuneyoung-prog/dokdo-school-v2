/* 돌아온 강치 — 독도 한 바퀴. 게임 화면은 gangchi.html, 도감 사실과 출처는 그 안의
   facts JSON에 있습니다. 외부 라이브러리 없이 Canvas 2D로만 그립니다. */
{
'use strict';
/* ===== 기본 상수·도구 ===== */
const $=s=>document.querySelector(s);
const clamp=(v,a,b)=>v<a?a:(v>b?b:v);
const SURF=240,FLOOR=590,SEAB=600,LHT=640,DT=1/120,SECT=24,LAPT=192;
const BUOY=500,KICK=510,SINK=900,WDRAG=0.8,G_AIR=1100,G_PRESS=600,VUP=760,VDN=520;
const FISH=0,SQD=1,SHR=2,BIG=3,NETT=4,NETB=5,TRASH=6,REEF=7,GULL=8,BAG=9,ORCA=10,SHARK=11,BOAT=12;
const SPD=[170,190,205,220,235,250,265,280],DRN=[1.6,1.8,2.0,2.2,2.4,2.6,2.8,3.0],GAP=[3.0,2.6,2.3,2.0,1.8,1.6,1.5,1.4];
const SEAST=['c','c','c','s','c','f','s','c'];
const NEWK=[['P1','P2','P10'],['P3','P4'],['P5','P6a'],['P8'],['P6b','P7'],[],['P9'],[]];
const AVAIL=[];NEWK.reduce((a,n,i)=>{a=a.concat(n);AVAIL[i]=a;return a},[]);
const SAFE=['P1','P10'];
const HAZK={P3:1,P4:1,P5:1,P6a:1,P6b:1,P7:1,P8:1};
const FR=[9,10,9,14],FVAL=[12,36,60,110],HDMG=[0,0,0,0,22,22,15,25,0,0,45,35,30],PTS=[10,30,50,80],EGN=[4,8,6,15];
/* 스테이지: 24초마다 하나씩 오르고, 아침→낮→저녁→밤이 돕니다. 여덟 스테이지가 독도 한 바퀴입니다. */
const MODES=['dawn','day','dusk','night'],MODEN={dawn:'아침',day:'낮',dusk:'저녁',night:'밤'};
/* 위협 셋. 범고래는 강치 깊이를 따라오다 돌진하고(깊이를 바꿔 피함), 상어는 깊은 곳을 훑고(위로 피함),
   강치잡이 배는 위에서 그물을 내립니다(잠수해 피함). 셋 다 느낌표로 먼저 알리고, 알린 뒤 닿는 시각은
   화면 너비와 상관없이 같습니다. TC는 돌진을 시작해 강치에 닿기까지, BOATT는 배가 알린 뒤 닿기까지입니다.
   범고래·상어는 놀이를 위한 상상이고, 도감에 사실로 적지 않습니다. */
const TC=0.9,BOATT=2.6,NETD=135,SHRX=25,BAGD=12;
const TNAME=['범고래','상어','그물'],THINT=['범고래다! 깊이를 바꿔 피해요','상어다! 위쪽으로 피해요','강치잡이 배다! 그물 아래로 잠수해요'],TWARN=['범고래!','상어! 위로','그물! 잠수'];
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
function hx(h){return [parseInt(h.slice(1,3),16),parseInt(h.slice(3,5),16),parseInt(h.slice(5,7),16)]}
function mix(a,b,t){const A=hx(a),B=hx(b);return '#'+A.map((v,i)=>Math.round(v+(B[i]-v)*t).toString(16).padStart(2,'0')).join('')}
const WARM='#e9a46a',COOL='#9db9cf';
const PALS={
 dawn:{skyA:'#9fc0dc',skyB:'#fde3c4',seaA:'#2a7f98',seaB:'#10405a',rd:mix('#3f4947',COOL,.12),rl:mix('#6f7770',COOL,.12),isle:mix('#55605c',COOL,.14),grass:mix('#6f8f5a',COOL,.1)},
 day:{skyA:'#cfe3ea',skyB:'#eaf2f1',seaA:'#1f6f8b',seaB:'#0e3a4f',rd:'#3f4947',rl:'#6f7770',isle:'#55605c',grass:'#6f8f5a'},
 dusk:{skyA:'#d99a7c',skyB:'#f7dcb9',seaA:'#2a6479',seaB:'#0f3445',rd:mix('#3f4947',WARM,.18),rl:mix('#6f7770',WARM,.18),isle:mix('#55605c',WARM,.18),grass:mix('#6f8f5a',WARM,.16)},
 night:{skyA:'#0f222b',skyB:'#18343f',seaA:'#0f3a4a',seaB:'#08202b',rd:'#222b2b',rl:'#3a4444',isle:'#1d2625',grass:'#2a3a2d'}
};
const LOCKP={d:'#b9c8ca',l:'#cfdadb',w:'#e2eaea',a:'#c4d1d3',g:'#c8d4d5',h:'#a9babc',s:'#dbe4e4',f:'#e8eeee'};
let LK=false;const C=c=>LK?'#c3d0d2':c;
function mulberry32(a){return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}

/* ===== 사실표(카드) ===== */
const FACTS=JSON.parse($('#facts').textContent);
const GORD={place:0,life:1,history:2};
const CARDS=FACTS.cards.slice().sort((a,b)=>GORD[a.group]-GORD[b.group]||a.order-b.order);
const CBY={};CARDS.forEach(c=>{CBY[c.id]=c});
const TABS=[['place','명소'],['life','생물'],['history','역사와 지킴']];

/* ===== 저장 ===== */
const KEY='dokdo106.v1';
const CK=['fish','squid','shrimp','bigfish','gull','seaweed','jump','dist','secs','laps','bestLaps','bestStage'];
function freshSave(){const c={};CK.forEach(k=>{c[k]=0});return {best:0,cards:[],counts:c,sound:true,played:0}}
let save=freshSave();
function mergeSave(o){
 if(!o||typeof o!=='object')return;
 const num=v=>(typeof v==='number'&&isFinite(v)&&v>=0)?v:0;
 save.best=Math.max(save.best,num(o.best));
 if(Array.isArray(o.cards))o.cards.forEach(id=>{if(CBY[id]&&save.cards.indexOf(id)<0)save.cards.push(id)});
 if(o.counts&&typeof o.counts==='object')CK.forEach(k=>{save.counts[k]=Math.max(save.counts[k],num(o.counts[k]))});
 if(typeof o.sound==='boolean')save.sound=o.sound;
 save.played=Math.max(save.played,Math.floor(num(o.played)));
}
function loadLocal(){try{const r=localStorage.getItem(KEY);if(r)mergeSave(JSON.parse(r))}catch(e){}}
function persist(){try{localStorage.setItem(KEY,JSON.stringify(save))}catch(e){}}
function snap(){return {best:save.best,cards:save.cards.slice(),counts:Object.assign({},save.counts),sound:save.sound,played:save.played}}

/* ===== 상태 ===== */
const E=[];for(let i=0;i<150;i++)E.push({on:false,t:0,x:0,x0:0,y:0,w:0,h:0,s:0,a:0,b:0,ph:0});
const PN=80,PT=[];for(let i=0;i<PN;i++)PT.push({on:false,x:0,y:0,vx:0,vy:0,l:0,r:2});let pti=0;
const SB=[];for(let i=0;i<70;i++)SB.push({t:0,x:0,y:0,w:0,h:0,s:0});let sbN=0;
const FT=[];for(let i=0;i<6;i++)FT.push({l:0,x:0,y:0,s:'',bad:0});let fti=0;
function floatT(s,x,y,bad){const f=FT[fti=(fti+1)%FT.length];f.l=1.3;f.x=x;f.y=y;f.s=s;f.bad=bad}
const freshStat=()=>({spawn:[0,0,0],hit:[0,0,0,0],skip:0,bag:0,bagSeen:0,shrimp:0,shrimpSeen:0});
const G={
 state:'title',bookFrom:'title',bookTab:'place',detail:null,
 time:0,distance:0,speed:170,y:300,vy:0,pp:false,energy:70,score:0,combo:0,comboT:0,inv:0,
 section:1,lap:1,laps:0,mode:'day',amp:3,d10:0,
 rng:null,seed:null,nextX:0,lastHazX:-1e9,hazRun:0,lastKind:'',
 dying:-1,apOn:false,apPress:false,apStep:0,hook:false,kbd:false,ptr:0,invc:false,
 timeScale:1,acc:0,cd:0,errors:0,fps:0,
 runCards:[],lm:{on:false,idx:0,d0:0,t0:0},lmSec:-1,
 wasWater:true,apex:SURF,minY:999,
 dT:0,dD:0,needFull:true,firstRun:false,res:null,
 fair:{chunks:0,viol:0,log:[],byKind:{}},hintOn:false,
 thrC:{},thrK:-1,thrN:0,seen:[0,0,0],stat:freshStat(),flash:0,bnT:0,seedCur:0
};
G.lw=360;G.lx=100;
const MULT=c=>c<5?1:c<10?2:c<20?3:c<35?4:5;
const RMQ=window.matchMedia?window.matchMedia('(prefers-reduced-motion: reduce)'):{matches:false};

/* ===== 소리 ===== */
let AC=null,master=null,noiseBuf=null,lastSnd={};
function initAudio(){
 try{
  if(AC){if(AC.state==='suspended')AC.resume().catch(()=>{});return}
  const A=window.AudioContext||window.webkitAudioContext;if(!A)return;
  AC=new A();master=AC.createGain();master.gain.value=0.25;master.connect(AC.destination);
  const n=AC.sampleRate*0.4|0;noiseBuf=AC.createBuffer(1,n,AC.sampleRate);const d=noiseBuf.getChannelData(0);for(let i=0;i<n;i++)d[i]=Math.random()*2-1;
 }catch(e){AC=null}
}
function tone(f0,f1,dur,delay,type,vol){
 if(!AC||!save.sound)return;
 try{const t=AC.currentTime+(delay||0),o=AC.createOscillator(),g=AC.createGain();o.type=type||'sine';o.frequency.setValueAtTime(f0,t);if(f1!==f0)o.frequency.linearRampToValueAtTime(f1,t+dur);
  g.gain.setValueAtTime(0.0001,t);g.gain.linearRampToValueAtTime(vol||1,t+0.008);g.gain.exponentialRampToValueAtTime(0.0001,t+dur);o.connect(g);g.connect(master);o.start(t);o.stop(t+dur+0.03)}catch(e){}
}
function noise(dur,ftype,f0,f1,vol){
 if(!AC||!save.sound||!noiseBuf)return;
 try{const t=AC.currentTime,s=AC.createBufferSource(),f=AC.createBiquadFilter(),g=AC.createGain();s.buffer=noiseBuf;f.type=ftype;f.frequency.setValueAtTime(f0,t);if(f1!==f0)f.frequency.linearRampToValueAtTime(f1,t+dur);
  g.gain.setValueAtTime(vol||0.9,t);g.gain.exponentialRampToValueAtTime(0.0001,t+dur);s.connect(f);f.connect(g);g.connect(master);s.start(t);s.stop(t+dur+0.02)}catch(e){}
}
function snd(name,k){
 const now=G.time+(G.state==='play'?0:Math.random());
 if(name==='splash'||name==='jump'){if(lastSnd[name]!==undefined&&G.time-lastSnd[name]<0.15&&G.state==='play')return;lastSnd[name]=G.time}
 switch(name){
  case 'eat':{const s=Math.pow(2,(k||0)/12);tone(660*s,880*s,0.06,0,'sine',0.9);break}
  case 'splash':noise(0.2,'lowpass',800,800,0.9);break;
  case 'jump':noise(0.15,'bandpass',1200,2400,0.8);break;
  case 'hit':tone(140,80,0.18,0,'sine',1);break;
  case 'chime':tone(523,523,0.09,0,'sine',0.9);tone(784,784,0.09,0.09,'sine',0.9);break;
  case 'warn':tone(880,880,0.07,0,'square',0.45);tone(880,880,0.07,0.12,'square',0.45);break;
  case 'lock':tone(1175,1175,0.09,0,'square',0.45);break;
  case 'bite':tone(180,60,0.3,0,'sawtooth',0.9);noise(0.25,'lowpass',500,200,0.9);break;
  case 'bag':tone(220,150,0.16,0,'triangle',0.9);break;
  case 'power':tone(523,523,0.07,0,'sine',0.9);tone(659,659,0.07,0.07,'sine',0.9);tone(784,784,0.07,0.14,'sine',0.9);tone(1047,1047,0.12,0.21,'sine',0.9);break;
  case 'over':tone(392,392,0.18,0,'sine',0.9);tone(330,330,0.18,0.18,'sine',0.9);tone(262,262,0.28,0.36,'sine',0.9);break;
 }
}

/* ===== 카드 조건 ===== */
const CNT=()=>save.counts;
const COND={
 life_seal:{t:'한 판을 끝까지 해요',p:()=>[save.played>0?1:0,1]},
 life_gull:{t:'갈매기 떼와 나란히 날기 5번',p:()=>[CNT().gull,5]},
 life_fish:{t:'작은 물고기 50마리 먹기',p:()=>[CNT().fish,50]},
 life_squid:{t:'오징어 10마리 먹기',p:()=>[CNT().squid,10]},
 life_shrimp:{t:'새우 10마리 먹기',p:()=>[CNT().shrimp,10]},
 life_bigfish:{t:'큰 물고기 3마리 먹기',p:()=>[CNT().bigfish,3]},
 life_seaweed:{t:'해저에 닿은 채 20초 머물기',p:()=>[Math.floor(CNT().seaweed),20]},
 life_plant:{t:'높이 120 이상 도약 10번',p:()=>[CNT().jump,10]},
 history_1:{t:'스테이지 1을 끝까지 지나요',p:()=>[Math.min(1,CNT().secs),1]},
 history_2:{t:'한 바퀴를 완주해요',p:()=>[Math.min(1,CNT().laps),1]},
 history_3:{t:'두 바퀴를 한 판에 완주해요',p:()=>[Math.min(2,CNT().bestLaps),2]},
 history_4:{t:'누적 거리 100,000 달리기',p:()=>[Math.floor(CNT().dist),100000]}
};
function condText(id){
 const m=/^place_(\d)$/.exec(id);if(m)return '스테이지 '+m[1]+'을 끝까지 지나요';
 const c=COND[id];if(!c)return '';const p=c.p();
 return c.t+((p[1]>1)?' ('+p[0].toLocaleString('ko-KR')+'/'+p[1].toLocaleString('ko-KR')+')':'');
}
const has=id=>save.cards.indexOf(id)>=0;
let toastQ=[],toastT=0;
function notify(text){toastQ.push(text);if(toastT<=0)nextToast()}
function nextToast(){const el=$('#toast');if(!toastQ.length){el.hidden=true;toastT=0;return}el.textContent=toastQ.shift();el.hidden=false;toastT=2}
function unlock(id){
 if(!CBY[id]||has(id))return;
 save.cards.push(id);G.runCards.push(id);persist();
 notify('새 카드: '+CBY[id].title);snd('chime');
}
function checkCards(){
 for(const id in COND){if(!CBY[id]||has(id))continue;const p=COND[id].p();if(p[0]>=p[1])unlock(id)}
}

/* ===== 파도·물리 ===== */
const waveY=(x,t,amp)=>SURF+amp*Math.sin(t*2.618-x*0.016);
function physStep(o,press,dt,surf){
 if(o.pp&&!press&&o.y>=FLOOR-0.5&&o.y>surf)o.vy=-KICK;
 o.pp=press;
 if(o.y>surf){o.vy+=(press?SINK:-BUOY)*dt;o.vy-=o.vy*WDRAG*dt;
  /* 수면 근처에서 느리게 오르내릴 때만 감쇠: 손 뗀 뒤 수면에서 계속 튀지 않게(도약 속도 230 이상은 그대로) */
  if(!press&&o.y<surf+40&&Math.abs(o.vy)<230)o.vy-=o.vy*6*dt}
 else o.vy+=(G_AIR+(press?G_PRESS:0))*dt;
 if(o.vy<-VUP)o.vy=-VUP;else if(o.vy>VDN)o.vy=VDN;
 o.y+=o.vy*dt;
 if(o.y>=FLOOR){o.y=FLOOR;if(o.vy>0)o.vy=0}
}
const cr=(px,py,r,cx,cy,hw,hh)=>{const dx=Math.max(Math.abs(px-cx)-hw,0),dy=Math.max(Math.abs(py-cy)-hh,0);return dx*dx+dy*dy<r*r};
function hazHit(e,dx,ly,sv){
 switch(e.t){
  case NETT:case NETB:return cr(0,ly,13,dx,e.y+e.h/2,10,e.h/2);
  case TRASH:return cr(0,ly,13,dx,sv,13,8);
  case REEF:{const d=ly-e.y;if(d<-13)return false;const hw=e.w*0.5*Math.min(1,0.12+Math.max(0,d)/(e.h*0.55));return Math.abs(dx)<hw+9}
 }
 return false;
}
function thrHit(e,dx,ly){
 if(e.t===BOAT)return cr(0,ly,13,dx,SURF+NETD/2-3,48,NETD/2+3)||cr(0,ly,13,dx,SURF-17,56,13);
 if(e.s<2)return false;
 return e.t===ORCA?cr(0,ly,13,dx,e.y,44,14):cr(0,ly,13,dx,e.y,38,12);
}
function emit(x,y,n,sp,up){for(let k=0;k<n;k++){const p=PT[pti=(pti+1)%PN];p.on=true;p.x=x;p.y=y;p.vx=(Math.random()-.5)*sp;p.vy=-Math.random()*up;p.l=0.4;p.r=2+Math.random()*2}}

/* ===== 덩어리 생성 ===== */
function put(t,x,y,w,h,s){if(sbN>=SB.length)return;const o=SB[sbN++];o.t=t;o.x=x;o.y=y;o.w=w||0;o.h=h||0;o.s=s||0}
function fishArc(x0,n,sp,dBase,dAmp){for(let i=0;i<n;i++)put(FISH,x0+i*sp,SURF+dBase+dAmp*Math.sin(Math.PI*i/(n-1)),0,0,0)}
function fishV(x0,n,sp,dTop,dBot){for(let i=0;i<n;i++){const u=1-Math.abs(i-(n-1)/2)/((n-1)/2);put(FISH,x0+i*sp,SURF+dTop+(dBot-dTop)*u,0,0,0)}}
const GEN={
 P1(rr){const x0=rr(60,120);fishArc(x0,6,58,rr(42,64),24);return x0+5*58+60},
 P10(rr){const x0=rr(40,90);for(let i=0;i<10;i++)put(FISH,x0+i*52,SURF+88+30*Math.sin(i*0.9),0,0,0);return x0+9*52+50},
 P2(rr){const x0=rr(40,90);fishV(x0,8,50,55,rr(250,300));const gx=x0+7*50+rr(100,130);put(GULL,gx,SURF-rr(78,102),74,46,3+Math.floor(rr(0,3)));return gx+70},
 P3(rr){const x0=rr(60,100);for(let i=0;i<3;i++)put(TRASH,x0+i*120,0,26,16,i);for(let i=0;i<6;i++)put(FISH,x0-50+i*60,SURF+120,0,0,0);return x0+360},
 P4(rr){const X=rr(250,300);for(let i=0;i<5;i++)put(FISH,X-250+i*55,SURF+70+i*42,0,0,0);put(NETT,X,SURF-8,20,188,0);for(let i=0;i<3;i++)put(FISH,X-30+i*55,SURF+240,0,0,0);for(let i=0;i<3;i++)put(FISH,X+150+i*50,SURF+200-i*45,0,0,0);return X+310},
 P5(rr){const X=rr(230,270);fishArc(X-170,6,68,rr(60,80),30);put(NETB,X,SURF+160,20,SEAB-SURF-160,0);return X+250},
 P6a(rr){const X=rr(230,270);fishArc(X-160,6,64,42,6);put(REEF,X,SURF+70,92,SEAB-SURF-70,Math.floor(rr(0,4)));return X+230},
 P6b(rr,v){const x0=rr(40,80);fishV(x0,8,50,55,rr(260,305));const X=x0+7*50+1.6*v+rr(50,90);put(REEF,X,SURF-30,96,SEAB-SURF+30,Math.floor(rr(0,4)));fishArc(X+90,4,50,60,10);return X+300},
 P7(rr,v,si,gapPx){const X1=rr(250,290);for(let i=0;i<4;i++)put(FISH,X1-230+i*60,SURF+90+i*45,0,0,0);put(NETT,X1,SURF-8,20,188,0);
  const g=Math.max(gapPx+20,300),X2=X1+g;for(let i=0;i<4;i++)put(FISH,X1+g*0.2+i*g*0.17,SURF+235-i*38,0,0,0);put(NETB,X2,SURF+160,20,SEAB-SURF-160,0);return X2+140},
 P8(rr){const x0=rr(80,120);for(let i=0;i<5;i++)put(TRASH,x0+i*80,0,26,16,i);for(let i=0;i<6;i++)put(FISH,x0-40+i*62,SURF+112+8*Math.sin(i),0,0,0);const gx=x0+4*80+rr(130,160);put(GULL,gx,SURF-rr(80,104),74,46,4);return gx+70},
 P9(rr){const x0=rr(40,80);fishArc(x0,5,56,70,10);put(BIG,x0+rr(360,440),SURF+rr(150,250),46,18,0);for(let i=0;i<5;i++)put(SHR,x0+90+i*46,FLOOR-rr(12,28),0,0,0);return x0+560}
};
/* 스테이지 k의 위협 시간표. 씨앗과 k만으로 정해지므로, 덩어리를 미리 놓을 때도 같은 표를 봅니다.
   1스테이지에는 없고, 2·3·4스테이지에서 상어·배·범고래를 하나씩 처음 만난 뒤 점점 늘어납니다. */
function thrPlan(k){
 const c=G.thrC;if(c[k])return c[k];
 const n=k<1?0:k<3?1:k<7?2:k<14?3:4,out=[];
 if(n){
  const r=mulberry32((G.seedCur^Math.imul(k+1,0x9E3779B1))>>>0),W=Math.max(0.9,1.6-0.04*k),slot=15.5/n;let last=-1;
  for(let i=0;i<n;i++){
   const u=r();let ty=k===1?SHARK:k===2?BOAT:(k===3&&i===0)?ORCA:(u<0.4?ORCA:u<0.75?SHARK:BOAT);
   if(k>3&&ty===last)ty=ty===ORCA?SHARK:ty===SHARK?BOAT:ORCA;
   last=ty;const dur=ty===BOAT?BOATT:W+TC,t0=k*SECT+2.5+slot*i+r()*Math.max(0,slot-dur-1.2);
   out.push({t:t0,ty,w:W,end:t0+dur,c0:t0+dur-1.5,c1:t0+dur+(ty===BOAT?0.9:0.7),u:r()});
  }
 }
 return c[k]=out;
}
/* 위협이 강치에 닿는 앞 1.5초와 뒤 0.7초(배는 0.9초)에는 그물·암초를 놓지 않습니다.
   피할 길이 하나뿐인 장애물과 겹치면 못 피하니까요. 알림만 떠 있는 동안은 장애물이 있어도 됩니다. */
function thrBusy(tA,tB){
 for(let k=Math.max(0,Math.floor(tA/SECT)),k1=Math.floor(tB/SECT);k<=k1;k++){const p=thrPlan(k);for(let i=0;i<p.length;i++)if(tA<p[i].c1&&tB>p[i].c0)return true}
 return false;
}
/* 바다 위 x 지점에 강치가 닿는 시각. 스테이지가 바뀌면 속도도 바뀌므로(한 바퀴를 돌면 크게 느려짐)
   지금 속도로 나누지 않고 스테이지별 목표 속도를 따라가며 셉니다. */
function eta(x){
 let t=G.time,d=x-G.distance,v=Math.max(G.speed,120);
 for(let n=0;n<80&&d>0;n++){const k=Math.floor(t/SECT),tv=Math.min(380,SPD[k%8]*(1+0.12*Math.floor(k/8)));
  v+=(tv-v)*0.3127;if(v*0.25>=d)return t+d/v;d-=v*0.25;t+=0.25}
 return t;
}
function spawnThreat(p,k){
 const g=G,v=Math.max(g.speed,120);
 /* 시간 어림이 빗나가 이미 놓인 장애물과 겹치면 이번 위협은 내보내지 않습니다 */
 for(let i=0;i<E.length;i++){const o=E[i];if(!o.on||!hazExtent(o))continue;const ta=eta(o.x);if(ta>p.c0&&ta<p.c1){g.stat.skip++;return}}
 let e=null;for(let i=0;i<E.length;i++)if(!E[i].on){e=E[i];break}if(!e)return;
 e.on=true;e.t=p.ty;e.a=g.time;e.s=0;e.b=p.w;e.w=0;e.h=0;e.x0=0;
 if(p.ty===BOAT){e.ph=40;e.b=0;e.s=2;e.y=SURF;e.x=g.distance+(v+40)*BOATT}
 else if(p.ty===ORCA){e.ph=Math.min(330,230+6*k);e.y=clamp(g.y,SURF+16,FLOOR-24);e.x=g.distance+(v+e.ph)*TC}
 else{e.ph=Math.min(280,180+5*k);e.w=SURF+215+p.u*105;e.y=e.w;e.x=g.distance+(v+e.ph)*TC}
 const j=p.ty-ORCA;g.stat.spawn[j]++;snd('warn');
 if(!g.seen[j]){g.seen[j]=1;notify(THINT[j])}
}
function hazExtent(o){switch(o.t){case NETT:case NETB:return [o.x-10,o.x+10];case TRASH:return [o.x-13,o.x+13];case REEF:return [o.x-o.w/2,o.x+o.w/2]}return null}
function hitsWin(tS,tE){const k0=Math.max(1,Math.floor((tS-1)/SECT)),k1=Math.floor((tE+1)/SECT)+1;for(let k=k0;k<=k1;k++){const end=k*SECT;if(tS-0.8<end&&tE+0.3>end-5)return true}return false}
function genChunk(){
 const g=G,rng=g.rng,rr=(a,b)=>a+rng()*(b-a),spd=Math.max(g.speed,120);
 let forceSafe=false;
 for(;;){
  const ta=g.time+Math.max(0,g.nextX-g.distance)/spd;
  const sa=Math.floor(ta/SECT),si=sa%8,lap=Math.floor(sa/8)+1;
  const v=Math.min(380,SPD[si]*(1+0.12*(lap-1))),gapPx=GAP[si]*v;
  let pool=AVAIL[si];if(forceSafe||g.hazRun>=3)pool=SAFE;
  let kind,tries=0;do{kind=pool[Math.floor(rng()*pool.length)];tries++}while(kind===g.lastKind&&pool.length>1&&tries<6);
  sbN=0;const end=GEN[kind](rr,v,si,gapPx);
  if(sa>=1&&(kind==='P2'||kind==='P10'||kind==='P4')&&rng()<(lap>=3?Math.min(1,0.35*3):0.35)){const n=1+(rng()<0.5?1:0);for(let i=0;i<n;i++)put(SQD,rr(60,Math.max(120,end-40)),SURF+rr(205,330),0,0,0)}
  if(sa>=2&&(kind==='P10'||kind==='P2')){const x=rr(60,Math.max(120,end-160));for(let i=0;i<3;i++)put(SHR,x+i*40,FLOOR-rr(12,28),0,0,0)}
  let firstH=1e9,lastH=-1e9,haz=false;
  for(let i=0;i<sbN;i++){const ex=hazExtent(SB[i]);if(ex){haz=true;if(ex[0]<firstH)firstH=ex[0];if(ex[1]>lastH)lastH=ex[1]}}
  let origin=g.nextX;if(haz)origin=Math.max(origin,g.lastHazX+gapPx-firstH);
  const L=Math.max(end+40,rr(600,900));
  const tS=g.time+(origin-g.distance)/spd,tE=tS+L/spd;
  if(haz&&!forceSafe&&(tS<8||hitsWin(tS,tE))){forceSafe=true;continue}
  if(haz&&!forceSafe){let clash=false;
   for(let i=0;i<sbN&&!clash;i++){const ex=hazExtent(SB[i]);if(ex)clash=thrBusy(eta(origin+ex[0])-0.15,eta(origin+ex[1])+0.15)}
   if(clash){forceSafe=true;continue}}
  /* 물고기 떼 사이에 큰 독도새우(기운을 크게 채움)와 비닐봉지(먹으면 기운이 깎임)를 한 마리 자리에 섞습니다.
     장애물이 없는 떼에만, 줄의 양 끝은 빼고, 둘이 붙지 않게 놓습니다. */
  if(!haz&&tS>6){const fi=[];for(let i=0;i<sbN;i++)if(SB[i].t===FISH)fi.push(i);
   if(fi.length>=5){let js=-9;
    if(rng()<0.22){js=1+Math.floor(rng()*(fi.length-2));const o=SB[fi[js]];o.t=SHR;o.s=1;g.stat.shrimpSeen++}
    if(sa>=1&&rng()<Math.min(0.42,0.14+0.03*sa)){const cand=[];for(let j=1;j<fi.length-1;j++)if(Math.abs(j-js)>=2)cand.push(j);
     if(cand.length){SB[fi[cand[Math.floor(rng()*cand.length)]]].t=BAG;g.stat.bagSeen++}}
   }}
  fairCheck(kind,origin,v,haz);
  for(let i=0;i<sbN;i++){const o=SB[i];let e=null;for(let k=0;k<E.length;k++)if(!E[k].on){e=E[k];break}if(!e)continue;
   e.on=true;e.t=o.t;e.x=e.x0=origin+o.x;e.y=o.y;e.w=o.w;e.h=o.h;e.s=o.s;e.a=g.time;e.b=0;e.ph=rng()*0.8;
   if(o.t===GULL){e.s=0;e.h=46;e.b=0;e.ph=o.s}}
  g.nextX=origin+L;if(haz){g.lastHazX=origin+lastH;g.hazRun++}else g.hazRun=0;
  g.lastKind=kind;return;
 }
}
function fairCheck(kind,origin,v,haz){
 const F=G.fair;F.chunks++;F.byKind[kind]=(F.byKind[kind]||0)+1;
 const bad=m=>{F.viol++;if(F.log.length<30)F.log.push(kind+': '+m)};
 if(haz&&G.hazRun>=3)bad('장애물 덩어리 4연속');
 let prevR=G.lastHazX;
 for(let i=0;i<sbN;i++){const o=SB[i],ex=hazExtent(o);if(!ex)continue;
  let gap=1e9;
  if(o.t===NETT)gap=FLOOR-(o.y+o.h);else if(o.t===NETB)gap=o.y-SURF;else if(o.t===REEF)gap=o.y-(SURF-140);
  if(gap<110)bad('틈 '+Math.round(gap));
  if(o.t===REEF&&o.y<SURF){const need=1.6*v;if(origin+ex[0]-prevR<need-1e-6)bad('솟은 암초 앞 빈 구간 '+Math.round(origin+ex[0]-prevR))}
  if(origin+ex[1]>prevR)prevR=origin+ex[1];
 }
}

/* ===== 시작·끝 ===== */
function resetWorld(){for(const e of E)e.on=false;for(const p of PT)p.on=false;for(const f of FT)f.l=0;sbN=0;G.flash=0}
function startGame(){
 const g=G;resetWorld();
 g.time=0;g.distance=0;g.speed=0;g.y=300;g.vy=0;g.pp=false;g.energy=70;g.score=0;g.combo=0;g.comboT=0;g.inv=0;
 g.section=1;g.lap=1;g.laps=0;g.mode=MODES[0];g.amp=3;g.d10=0;g.dying=-1;g.apStep=0;g.apPress=false;g.acc=0;g.cd=0;
 g.thrC={};g.thrK=-1;g.thrN=0;g.seen=[0,0,0];g.stat=freshStat();
 g.seedCur=g.seed!==null?g.seed:((Date.now()^(Math.random()*1e9))>>>0);g.rng=mulberry32(g.seedCur);
 g.nextX=260;g.lastHazX=-1e9;g.hazRun=0;g.lastKind='';g.runCards=[];g.lm.on=false;g.lmSec=-1;g.wasWater=true;g.apex=SURF;g.minY=999;
 g.fair={chunks:0,viol:0,log:[],byKind:{}};g.firstRun=save.played===0;g.res=null;
 g.state='play';toastQ=[];toastT=0;$('#toast').hidden=true;$('#lmname').hidden=true;
 showScreen('','');buildGrad(g.mode);hudInit();showStage(0,false);
 if(document.activeElement&&document.activeElement.blur)document.activeElement.blur();
}
function finishRun(){
 const g=G,sc=Math.floor(g.score);let rec=false;
 if(sc>save.best){save.best=sc;rec=true}
 save.counts.dist+=g.distance-(g.distSaved||0);g.distSaved=0;
 const st=Math.floor(g.time/SECT)+1;g.recS=st>save.counts.bestStage;if(g.recS)save.counts.bestStage=st;
 return rec;
}
function endGame(){
 const g=G;if(g.state!=='play')return;
 g.energy=0;const rec=finishRun();
 save.played++;unlock('life_seal');checkCards();persist();
 g.res={score:Math.floor(g.score),best:save.best,rec,section:g.section,lap:g.lap,stage:Math.floor(g.time/SECT)+1,laps:g.laps,bestStage:save.counts.bestStage,recS:g.recS,cards:g.runCards.slice()};
 g.state='result';snd('over');showResult();
}
function addScore(b){G.score+=b}
function eat(e){
 const g=G,T=e.t;g.combo++;g.comboT=2.5;const m=MULT(g.combo);
 const big=T===SHR&&e.s===1,sx=g.lx+(e.x-g.distance);
 g.score+=PTS[T]*m;g.energy=Math.min(100,g.energy+(big?SHRX:EGN[T]));
 const c=save.counts;if(T===FISH)c.fish++;else if(T===SQD)c.squid++;else if(T===SHR)c.shrimp++;else c.bigfish++;
 if(big){g.stat.shrimp++;snd('power');emit(sx,e.y,10,220,160);floatT('독도새우! 기운 +'+SHRX,sx,e.y-26,0)}
 else{snd('eat',m-1);emit(sx,e.y,4,160,120)}
 e.on=false;
}
function hurt(dmg,hx,hy,t){
 const g=G;if(g.inv>0)return;
 g.inv=1.2;g.stat.hit[t>=ORCA?t-ORCA:3]++;
 if(g.invc)return;   /* 시험용 무적: 맞은 횟수만 세고 기운은 그대로 둡니다 */
 g.energy-=dmg;g.combo=0;g.comboT=0;
 if(t>=ORCA){snd('bite');emit(hx,hy,12,260,160);g.flash=0.3;floatT(TNAME[t-ORCA]+'! 기운 −'+dmg,hx,hy-30,1)}
 else{snd('hit');emit(hx,hy,5,200,100)}
}
/* 비닐봉지는 다친 것으로 치지 않습니다(깜빡이는 무적 시간 없음). 기운이 조금 깎이고 연속 기록이 끊깁니다. */
function bagHit(e){
 const g=G;e.on=false;if(g.inv>0)return;
 g.stat.bag++;if(g.invc)return;
 g.energy-=BAGD;g.combo=0;g.comboT=0;snd('bag');floatT('비닐봉지! 기운 −'+BAGD,g.lx+(e.x-g.distance),e.y-26,1);
}

/* ===== 한 걸음 계산 ===== */
function step(dt){
 const g=G;g.time+=dt;g.apStep++;
 const tp=g.time-dt,k1=Math.floor(g.time/SECT),k0=Math.floor(tp/SECT);
 if(g.dying<0){
  if(k1>k0&&k1>=1){
   const idx=(k1-1)%8;g.score+=100;save.counts.secs++;unlock('place_'+(idx+1));snd('chime');
   if(k1%8===0){const ln=k1/8;g.laps=ln;g.score+=500*ln;g.energy=Math.min(100,g.energy+30);save.counts.laps++;if(ln>save.counts.bestLaps)save.counts.bestLaps=ln;notify('한 바퀴 완주 '+ln+'번째');}
   checkCards();showStage(k1,k1%8===0);
  }
  g.section=k1%8+1;const lp=Math.floor(g.time/LAPT)+1;
  g.lap=lp;const m=MODES[k1%4];if(m!==g.mode){g.mode=m;buildGrad(m)}
  if(g.thrK!==k1){g.thrK=k1;g.thrN=0}
  {const pl=thrPlan(k1);if(g.thrN<pl.length&&g.time>=pl[g.thrN].t)spawnThreat(pl[g.thrN++],k1)}
  if(g.time-k1*SECT>=19&&g.lmSec!==k1){g.lmSec=k1;g.lm.on=true;g.lm.idx=k1%8;g.lm.d0=g.distance;g.lm.t0=g.time;showLmName(k1%8)}
 }
 const si=g.section-1;
 const tgtSpd=Math.min(380,SPD[si]*(1+0.12*(g.lap-1)));
 if(g.dying<0)g.speed+=(tgtSpd-g.speed)*Math.min(1,dt*1.5);else g.speed*=Math.exp(-6*dt);
 g.distance+=g.speed*dt;
 const tAmp=SEAST[si]==='s'?14:3;g.amp+=(tAmp-g.amp)*Math.min(1,dt*1.2);
 const nd=Math.floor(g.distance/10);if(g.dying<0){g.score+=nd-g.d10}g.d10=nd;
 /* 입력 */
 if(g.apOn){if(g.apStep%12===1)apDecide()}
 const press=g.dying>=0?false:(g.apOn?g.apPress:(g.ptr>0||g.kbd||g.hook));
 /* 강치 */
 const surf=SURF+Math.max(0,g.amp-3)*Math.sin(g.time*2.618-g.lx*0.016);
 physStep(g,press,dt,surf);
 const water=g.y>surf;
 if(water!==g.wasWater){
  const sp=Math.abs(g.vy);
  if(!water){if(sp>120){emit(g.lx,surf,10,260,200);snd('jump')}g.apex=g.y}
  else{if(sp>120){emit(g.lx,surf,10,260,200);snd('splash')}if(SURF-g.apex>=120){g.score+=20;save.counts.jump++}g.apex=SURF}
  g.wasWater=water;
 }
 if(!water&&g.y<g.apex)g.apex=g.y;
 if(g.y<g.minY)g.minY=g.y;
 if(g.y>=FLOOR-0.5)save.counts.seaweed+=dt;
 /* 장애물 만들기 */
 while(g.nextX<g.distance+600)genChunk();
 /* 개체 */
 const xw=g.distance,ly=g.y;
 for(let i=0;i<E.length;i++){
  const e=E[i];if(!e.on)continue;
  if(e.t===BIG)e.x-=120*dt;
  else if(e.t===SQD){const tt=g.time-e.a+e.ph;const n=Math.floor(tt/0.8),f=(tt%0.8)/0.8;e.x=e.x0-(n+Math.min(1,f/0.3))*15}
  else if(e.t===GULL&&e.s===1&&e.b>-20)e.b=Math.max(-20,e.b-80*dt);
  else if(e.t===BOAT)e.x-=e.ph*dt;
  else if(e.t>=ORCA){
   if(e.s<2){
    /* 알리는 동안은 오른쪽 밖에 머뭅니다. 범고래는 강치 깊이를 따라오다 0.4초 전에 길을 굳힙니다. */
    e.b-=dt;e.x=xw+(Math.max(g.speed,120)+e.ph)*TC;
    if(e.t===ORCA&&e.s===0){const d=clamp(g.y,SURF+16,FLOOR-24)-e.y,mv=260*dt;e.y+=clamp(d,-mv,mv);if(e.b<=0.4){e.s=1;snd('lock')}}
    if(e.b<=0)e.s=2;
   }else{e.x-=e.ph*dt;if(e.t===SHARK)e.y=e.w+30*Math.sin((g.time-e.a)*3.2)}
  }
  const dx=e.x-xw;
  if(dx<-230){e.on=false;continue}
  if(dx>95||g.dying>=0)continue;
  const t=e.t;
  if(t<=BIG){const rr=FR[t]+13,ddy=e.y-ly;if(dx*dx+ddy*ddy<rr*rr)eat(e)}
  else if(t===GULL){if(e.s===0&&Math.abs(dx)<e.w/2+13&&Math.abs(ly-(e.y+e.b))<e.h/2+13){e.s=1;g.score+=40;g.energy=Math.min(100,g.energy+3);save.counts.gull++;snd('eat',3)}}
  else if(t===BAG){const ddy=e.y-ly;if(dx*dx+ddy*ddy<23*23)bagHit(e)}
  else if(t>=ORCA){if(thrHit(e,dx,ly))hurt(HDMG[t],g.lx,ly,t)}
  else{const sv=waveY(g.lx+dx,g.time,g.amp);if(hazHit(e,dx,ly,sv))hurt(HDMG[t],g.lx,ly,t)}
 }
 /* 시간 요소 */
 if(g.comboT>0){g.comboT-=dt;if(g.comboT<=0)g.combo=0}
 if(g.inv>0)g.inv-=dt;
 for(let i=0;i<PN;i++){const p=PT[i];if(!p.on)continue;p.l-=dt;p.vy+=900*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;if(p.l<=0)p.on=false}
 for(let i=0;i<FT.length;i++){const f=FT[i];if(f.l>0){f.l-=dt;f.y-=26*dt}}
 if(g.flash>0)g.flash-=dt;
 if(g.lm.on&&g.lm.d0>=0){const sx=g.lw+150-(g.distance-g.lm.d0)*0.6;if(sx<-170)g.lm.on=false}
 if(g.apStep%30===0)checkCards();
 /* 기운 */
 if(g.dying<0){
  if(!g.invc)g.energy-=(DRN[si]+0.6*(g.lap-1))*dt;
  if(g.energy<=0){g.energy=0;g.dying=0}
 }else{g.dying+=dt;if(g.dying>=0.8)endGame()}
}

/* ===== 자동 조종(시험용) ===== */
const APO={y:0,vy:0,pp:false},APT=new Uint8Array(64),APL=[],APV=new Float64Array(32),APP=[];
function apDecide(){
 const g=G,v=g.speed,look=(v+125)*1.5+90;let n=0;APL.length=0;
 /* 한 번에 60개까지만 살핍니다. 물고기가 많을 때 장애물과 위협이 잘려 나가지 않게 그것부터 담습니다. */
 for(let pass=0;pass<2&&n<60;pass++)for(let i=0;i<E.length;i++){const e=E[i];if(!e.on)continue;const hz=(e.t>=NETT&&e.t<=REEF)||e.t>=ORCA;if(hz!==(pass===0))continue;
  const dx=e.x-g.distance;if(dx<-80||dx>look)continue;APL[n++]=e;if(n>=60)break}
 const pa=Math.max(0,g.amp-3);let nc=0,danger=false;
 for(let init=0;init<2;init++)for(let hi=0;hi<=14;hi++){
  const h=hi*0.1;APO.y=g.y;APO.vy=g.vy;APO.pp=g.pp;APT.fill(0);let val=0,dead=false;
  for(let i=0;i<84;i++){
   const tau=i/60,press=init?tau<h:tau>=h;
   physStep(APO,press,1/60,SURF+pa*Math.sin((g.time+tau)*2.618-g.lx*0.016));
   const xw=g.distance+v*tau;let hit=false;
   for(let k=0;k<n;k++){
    const e=APL[k],t=e.t;let dx=e.x-xw;
    if(t===BIG)dx-=120*tau;
    else if(t===BOAT)dx-=e.ph*tau;
    else if(t>=ORCA){if(e.s<2){if(tau<e.b)continue;dx=(v+e.ph)*(TC-(tau-e.b))}else dx-=e.ph*tau}
    if(dx>80||dx<-80)continue;
    if(t<=BIG){if(APT[k])continue;const rr=FR[t]+13,dy=e.y-APO.y;if(dx*dx+dy*dy<rr*rr){APT[k]=1;val+=(t===SHR&&e.s===1)?260:FVAL[t]}}
    else if(t===BAG){if(!APT[k]){const dy=e.y-APO.y;if(dx*dx+dy*dy<26*26){APT[k]=1;val-=600}}}
    else if(t>=ORCA){if(t===BOAT?(cr(0,APO.y,13,dx,SURF+NETD/2,58,NETD/2+20)||cr(0,APO.y,13,dx,SURF-17,64,20)):cr(0,APO.y,13,dx,t===SHARK?e.w:e.y,48,t===ORCA?20:46)){val-=HDMG[t]*100;hit=true;break}}
    else if(t===GULL){if(!APT[k]&&e.s===0&&Math.abs(dx)<e.w/2+13&&Math.abs(APO.y-(e.y+e.b))<e.h/2+13){APT[k]=1;val+=70}}
    else if(hazHit(e,dx,APO.y,waveY(g.lx+dx,g.time+tau,g.amp))){val-=HDMG[t]*100;hit=true;break}
   }
   if(hit){dead=true;break}
  }
  /* 상어 알림이 떠 있으면(닿기까지 1.4초보다 더 남았어도) 그 깊이 쪽으로 내려가는 길은 꺼립니다 */
  if(!dead)for(let k=0;k<n;k++){const e=APL[k];if(e.t===SHARK&&e.s<2&&e.b+TC>1.4&&Math.abs(APO.y-e.w)<100)val-=300}
  APV[nc]=val;APP[nc++]=init?h>0:h<=0;if(val<=-1000)danger=true;
 }
 /* 평소에는 지금 하던 대로 두는 쪽을 조금 더 쳐줍니다(떨림 방지). 다만 어느 길에서든 부딪힘이 보이면
    미루지 않고 바로 움직이는 쪽을 고릅니다. 미루다가 마지막 순간에 못 피하던 것을 막습니다. */
 let best=-1e18,bp=g.apPress;
 for(let c=0;c<nc;c++){const sc=APV[c]+(APP[c]===g.apPress?(danger?0:0.5):(danger?0.25:0));if(sc>best){best=sc;bp=APP[c]}}
 g.apPress=bp;
}

/* ===== 그림: 공통 ===== */
const cv=$('#cv'),ctx=cv.getContext('2d');
const dprU=Math.min(window.devicePixelRatio||1,2);
const S=Math.min(2048,Math.ceil(Math.max(screen.width||0,screen.height||0,1280)*dprU));
cv.width=S;cv.height=S;const CSSZ=S/dprU;cv.style.width=CSSZ+'px';cv.style.height=CSSZ+'px';
const M={vw:360,vh:640,lw:360,scale:1,offX:0,offY:0};
let gSky=null,gSea=null,gFog=null,gMode='';
function buildGrad(m){
 const p=PALS[m];gMode=m;
 gSky=ctx.createLinearGradient(0,0,0,SURF);gSky.addColorStop(0,p.skyA);gSky.addColorStop(1,p.skyB);
 gSea=ctx.createLinearGradient(0,SURF,0,LHT);gSea.addColorStop(0,p.seaA);gSea.addColorStop(1,p.seaB);
 const f=hx(p.skyB);gFog=ctx.createLinearGradient(M.lw*0.65,0,M.lw,0);gFog.addColorStop(0,'rgba('+f.join(',')+',0)');gFog.addColorStop(1,'rgba('+f.join(',')+',1)');
 G.needFull=true;
}
function layout(){
 const st=$('#stage');M.vw=st.clientWidth||360;M.vh=st.clientHeight||640;
 M.lw=clamp(640*M.vw/M.vh,360,640);M.scale=Math.min(M.vw/M.lw,M.vh/LHT);
 M.offX=(M.vw-M.lw*M.scale)/2;M.offY=M.vh-LHT*M.scale;
 const fr=$('#frame');fr.style.left=M.offX+'px';fr.style.width=(M.lw*M.scale)+'px';
 G.lw=M.lw;G.lx=M.lw*0.28;G.needFull=true;
 if(gMode)buildGrad(gMode);
}
/* 명소 그림(보조 캔버스에 한 번 그려 복사) */
const LMD=[
 [['d','M10 200 L30 150 Q60 118 100 112 Q150 104 200 128 Q240 148 252 200Z'],['l','M120 112 Q170 106 205 128 Q235 146 248 200 L150 200 Q165 150 120 112Z'],['g','M66 116 Q108 100 154 108 Q120 120 66 116Z'],['w','M116 112 L121 58 L133 58 L138 112Z'],['s','M118.6 86 L135.4 86 L135.8 92 L118 92Z'],['h','M120 46 L134 46 L133 58 L121 58Z'],['a','M116 46 L127 28 L138 46Z'],['w','M150 98 L186 98 L186 114 L150 114Z'],['d','M146 93 L190 93 L187 99 L149 99Z'],['h','M160 103 L167 103 L167 110 L160 110Z'],['f','M16 192 Q130 180 244 192 Q130 202 16 192Z']],
 [['d','M30 200 L34 124 Q46 72 104 66 Q176 60 212 100 Q238 130 232 200Z'],['l','M150 64 Q196 70 214 102 Q238 130 232 200 L176 200 Q196 130 150 64Z'],['g','M70 74 Q104 60 140 64 Q108 76 70 74Z'],['x','M98 200 L98 152 Q98 112 130 112 Q162 112 162 152 L162 200Z'],['f','M20 192 Q130 182 240 192 Q130 202 20 192Z']],
 [['d','M16 200 L24 122 Q38 72 86 66 Q108 64 114 84 L146 84 Q152 64 176 66 Q226 72 240 124 L248 200Z'],['l','M176 66 Q226 72 240 124 L248 200 L196 200 Q214 130 176 66Z'],['h','M112 84 L148 84 L150 132 Q130 158 110 132Z'],['g','M50 76 Q80 62 104 72 Q76 82 50 76Z'],['f','M12 192 Q130 182 248 192 Q130 202 12 192Z']],
 [['d','M22 200 L24 88 Q28 58 62 56 L122 60 Q162 70 190 110 L236 178 L246 200Z'],['l','M122 60 Q162 70 190 110 L236 178 L246 200 L168 200 Q176 120 122 60Z'],['g','M32 62 Q64 50 112 58 Q70 70 32 62Z'],['f','M16 192 Q130 182 244 192 Q130 202 16 192Z']],
 [['d','M100 200 L108 66 Q111 30 126 26 Q141 30 144 66 L154 200Z'],['l','M126 26 Q141 30 144 66 L154 200 L130 200 Q134 100 126 26Z'],['d','M60 200 Q70 176 100 182 L100 200Z'],['d','M154 200 Q160 178 192 184 Q204 192 206 200Z'],['f','M40 192 Q130 182 220 192 Q130 202 40 192Z']],
 [['d','M16 200 L22 124 Q38 68 100 58 Q170 50 214 92 Q246 126 244 200Z'],['l','M150 54 Q196 64 218 96 Q246 126 244 200 L190 200 Q206 120 150 54Z'],['h','M58 200 L58 176 Q72 150 86 176 L86 200Z'],['h','M112 200 L112 176 Q126 150 140 176 L140 200Z'],['h','M166 200 L166 176 Q180 150 194 176 L194 200Z'],['g','M44 78 Q80 58 122 58 Q80 74 44 78Z'],['f','M12 192 Q130 182 248 192 Q130 202 12 192Z']],
 [['d','M24 200 L28 116 Q44 52 108 46 Q172 44 198 86 Q214 112 208 150 L214 200 L186 200 L180 158 Q178 138 160 130 L130 130 Q110 132 100 150 L100 200Z'],['l','M108 46 Q172 44 198 86 Q214 112 208 150 L214 200 L186 200 L180 158 Q178 138 160 130 Q150 100 108 46Z'],['g','M50 72 Q84 48 120 48 Q86 66 50 72Z'],['f','M12 192 Q130 182 248 192 Q130 202 12 192Z']],
 [['d','M22 200 L30 152 L58 148 L66 110 L90 106 L98 68 L180 62 L188 106 L208 110 L216 150 L242 154 L248 200Z'],['l','M138 64 L180 62 L188 106 L208 110 L216 150 L242 154 L248 200 L190 200 L184 150 L160 110Z'],['k','M108 68 L108 104 M120 67 L120 105 M132 66 L132 106 M144 65 L144 106 M156 64 L156 106 M168 63 L168 106'],['f','M12 192 Q130 182 248 192 Q130 202 12 192Z']]
];
const LMP=LMD.map(a=>a.map(q=>[q[0],new Path2D(q[1])]));
const SPR={};
function lmPal(key){if(key==='lock')return LOCKP;const p=PALS[key];return {d:p.rd,l:p.rl,w:'#f6f4ee',a:'#e8593a',g:p.grass,h:mix(p.rd,'#000000',.55),s:'#cfd6d3',f:key==='night'?'rgba(246,244,238,.55)':'rgba(246,244,238,.85)'}}
function sprite(i,key){
 const id=key+i;if(SPR[id])return SPR[id];
 const c0=document.createElement('canvas');c0.width=390;c0.height=300;const c=c0.getContext('2d');c.scale(1.5,1.5);const p=lmPal(key);
 for(const q of LMP[i]){const k=q[0];
  if(k==='x'){c.globalCompositeOperation='destination-out';c.fill(q[1]);c.globalCompositeOperation='source-over';continue}
  if(k==='k'){c.strokeStyle=p.l;c.lineWidth=3;c.lineCap='round';c.stroke(q[1]);continue}
  c.fillStyle=p[k];c.fill(q[1]);
 }
 return SPR[id]=c0;
}
const ISL=new Path2D('M0 4 L18 -26 L46 -48 L78 -58 L108 -40 L128 -28 L160 -70 L196 -96 L228 -70 L262 -34 L300 4Z');
const CAPS=new Path2D('M18 -26 L46 -48 L78 -58 L108 -40 L100 -38 L78 -50 L48 -40 L24 -22Z M160 -70 L196 -96 L228 -70 L218 -68 L196 -86 L168 -64Z');
function drawIsland(c,x,y,pal,s){
 c.save();c.translate(x,y);c.scale(s,s);c.fillStyle=C(pal.isle);c.fill(ISL);c.fillStyle=C(pal.grass);c.fill(CAPS);
 c.fillStyle=C('#f6f4ee');c.fillRect(191,-128,9,32);c.fillStyle=C('#e8593a');c.beginPath();c.moveTo(188,-128);c.lineTo(195.5,-140);c.lineTo(203,-128);c.closePath();c.fill();c.restore();
}
/* 생물 그림 */
function drawFish(c,x,y,s,fl){
 c.save();c.translate(x,y);c.scale(s*fl,s);c.fillStyle=C('#d8e6e6');c.beginPath();c.ellipse(0,0,7,3.6,0,0,6.2832);c.fill();
 c.beginPath();c.moveTo(-5,0);c.lineTo(-11,-4.2);c.lineTo(-11,4.2);c.closePath();c.fill();
 c.strokeStyle=C('#9fb8bd');c.lineWidth=1.5;c.beginPath();c.moveTo(-3,-2);c.lineTo(4,-2.2);c.stroke();
 c.fillStyle=C('#14262e');c.fillRect(3.6,-.7,1.3,1.3);c.restore();
}
function drawSquid(c,x,y,s,t){
 c.save();c.translate(x,y);c.scale(s,s);c.fillStyle=C('#e7c9c0');c.strokeStyle=C('#e7c9c0');c.lineWidth=2;c.lineCap='round';
 c.beginPath();c.moveTo(-1,-5.5);c.lineTo(19,0);c.lineTo(-1,5.5);c.closePath();c.fill();
 c.beginPath();c.arc(-3,0,5.4,0,6.2832);c.fill();
 for(let i=0;i<5;i++){const y0=-4+i*2;c.beginPath();c.moveTo(-6,y0);c.lineTo(-13-(i%2)*2,y0*1.7+Math.sin(t*8+i)*1.3);c.stroke()}
 c.fillStyle=C('#14262e');c.beginPath();c.arc(-2,-2,1.1,0,6.2832);c.fill();c.restore();
}
function drawShrimp(c,x,y,s){
 c.save();c.translate(x,y);c.scale(s,s);c.strokeStyle=C('#e8593a');c.lineWidth=4.6;c.lineCap='round';c.beginPath();c.arc(0,2,6,Math.PI*0.85,Math.PI*2.1);c.stroke();
 c.lineWidth=1.2;c.beginPath();c.moveTo(-5,-1);c.lineTo(-12,-5);c.moveTo(-5,-1);c.lineTo(-12,0);c.stroke();
 c.fillStyle=C('#e8593a');c.beginPath();c.moveTo(6,0);c.lineTo(11,-3);c.lineTo(11,3);c.closePath();c.fill();
 c.fillStyle=C('#14262e');c.fillRect(-4.5,-3.8,1.2,1.2);c.restore();
}
function drawBag(c,x,y,t){
 const s=Math.sin(t*2.4+x*0.03);c.save();c.translate(x,y+s*2.5);c.rotate(s*0.12);
 c.fillStyle='rgba(240,244,244,.84)';c.strokeStyle='rgba(255,255,255,.95)';c.lineWidth=1.4;
 c.beginPath();c.moveTo(-9,-6);c.quadraticCurveTo(-12,4,-8,11);c.quadraticCurveTo(-3,8,0,12);c.quadraticCurveTo(4,8,9,11);c.quadraticCurveTo(12,3,9,-6);c.closePath();c.fill();c.stroke();
 c.lineWidth=2;c.beginPath();c.moveTo(-8,-6);c.quadraticCurveTo(-7,-15,-2,-7);c.moveTo(2,-7);c.quadraticCurveTo(7,-15,8,-6);c.stroke();
 c.strokeStyle='#e8593a';c.lineWidth=2.2;c.lineCap='round';c.beginPath();c.moveTo(-4,-1);c.lineTo(4,7);c.moveTo(4,-1);c.lineTo(-4,7);c.stroke();
 c.restore();
}
function drawOrca(c,x,y,t){
 const w=Math.sin(t*10)*4;c.save();c.translate(x,y);
 c.fillStyle='#1b2730';c.strokeStyle='rgba(246,244,238,.6)';c.lineWidth=1.4;
 c.beginPath();c.moveTo(40,0);c.quadraticCurveTo(52,-4+w*.5,62,-13+w);c.quadraticCurveTo(57,w*.6,62,13+w);c.quadraticCurveTo(52,4+w*.5,40,0);c.fill();c.stroke();
 c.beginPath();c.moveTo(-8,-15);c.quadraticCurveTo(-2,-34,6,-38);c.quadraticCurveTo(8,-24,14,-14);c.closePath();c.fill();c.stroke();
 c.beginPath();c.moveTo(-50,2);c.quadraticCurveTo(-44,-13,-20,-16);c.quadraticCurveTo(14,-18,42,-3);c.quadraticCurveTo(44,0,42,3);c.quadraticCurveTo(10,17,-24,15);c.quadraticCurveTo(-44,13,-50,2);c.fill();c.stroke();
 c.beginPath();c.moveTo(-20,10);c.quadraticCurveTo(-14,22,-4,26);c.quadraticCurveTo(-6,16,-8,10);c.closePath();c.fill();c.stroke();
 c.fillStyle='#f6f4ee';c.beginPath();c.moveTo(-48,4);c.quadraticCurveTo(-30,8,-6,8);c.quadraticCurveTo(14,8,30,3);c.quadraticCurveTo(10,15,-24,14);c.quadraticCurveTo(-42,12,-48,4);c.fill();
 c.beginPath();c.ellipse(-30,-5,7,3.2,-0.25,0,6.2832);c.fill();
 c.fillStyle='rgba(246,244,238,.55)';c.beginPath();c.ellipse(16,-9,7,2.6,0.2,0,6.2832);c.fill();
 c.restore();
}
function drawShark(c,x,y,t){
 const w=Math.sin(t*12)*5;c.save();c.translate(x,y);
 c.fillStyle='#6f828c';
 c.beginPath();c.moveTo(34,0);c.quadraticCurveTo(44,-6+w*.4,50,-18+w);c.quadraticCurveTo(45,-2+w*.5,49,12+w);c.quadraticCurveTo(42,5,34,0);c.fill();
 c.beginPath();c.moveTo(-10,-11);c.lineTo(2,-27);c.quadraticCurveTo(4,-17,10,-10);c.closePath();c.fill();
 c.beginPath();c.moveTo(-46,1);c.quadraticCurveTo(-30,-11,-6,-12);c.quadraticCurveTo(18,-11,36,-2);c.lineTo(36,2);c.quadraticCurveTo(14,11,-12,10);c.quadraticCurveTo(-34,9,-46,1);c.fill();
 c.beginPath();c.moveTo(-16,7);c.lineTo(-6,20);c.quadraticCurveTo(-5,12,-2,8);c.closePath();c.fill();
 c.fillStyle='#e6eded';c.beginPath();c.moveTo(-44,2);c.quadraticCurveTo(-24,6,-4,6);c.quadraticCurveTo(16,6,32,2);c.quadraticCurveTo(12,10,-12,9.5);c.quadraticCurveTo(-32,8.5,-44,2);c.fill();
 c.strokeStyle='#4f616b';c.lineWidth=1.2;c.beginPath();for(let i=0;i<3;i++){c.moveTo(-20+i*4,-5);c.lineTo(-21+i*4,3)}c.stroke();
 c.strokeStyle='#14262e';c.lineWidth=1.3;c.beginPath();c.moveTo(-42,4);c.quadraticCurveTo(-36,7,-29,5);c.stroke();
 c.fillStyle='#14262e';c.beginPath();c.arc(-34,-3,1.6,0,6.2832);c.fill();
 c.restore();
}
/* 강치잡이 배. 깃발도 사람도 그리지 않습니다. 강치가 사라진 까닭(지나친 사냥)은 도감 '강치' 카드에 출처와 함께 있습니다. */
function drawBoat(c,x,sv,t,len){
 const hw=46;c.save();c.translate(x,SURF);
 c.strokeStyle='rgba(222,230,226,.85)';c.lineWidth=1.4;c.beginPath();
 for(let yy=0;yy<len;yy+=13){const y2=Math.min(len,yy+13);for(let xx=-hw;xx<hw;xx+=23){c.moveTo(xx,yy);c.lineTo(xx+23,y2);c.moveTo(xx+23,yy);c.lineTo(xx,y2)}}
 c.moveTo(-hw,0);c.lineTo(-hw,len);c.moveTo(hw,0);c.lineTo(hw,len);c.moveTo(-hw,len);c.lineTo(hw,len);c.stroke();
 c.fillStyle='#4c5f66';for(let xx=-hw;xx<=hw;xx+=23){c.beginPath();c.arc(xx,len,3,0,6.2832);c.fill()}
 c.translate(0,sv-SURF+Math.sin(t*2.2)*1.5);
 c.fillStyle='#5b4334';c.beginPath();c.moveTo(-58,-16);c.lineTo(60,-16);c.lineTo(48,5);c.lineTo(-46,5);c.closePath();c.fill();
 c.fillStyle='#7a5a44';c.fillRect(-59,-20,120,5);
 c.fillStyle='#d9d2c1';c.fillRect(-4,-35,30,16);c.fillStyle='#14262e';c.fillRect(2,-31,7,6);c.fillRect(13,-31,7,6);
 c.strokeStyle='#3a2c22';c.lineWidth=2.4;c.beginPath();c.moveTo(-28,-18);c.lineTo(-28,-52);c.stroke();
 c.lineWidth=1.2;c.beginPath();c.moveTo(-28,-50);c.lineTo(-56,-19);c.stroke();
 c.restore();
}
const FONTK='-apple-system,"Apple SD Gothic Neo","Noto Sans KR","Malgun Gothic",sans-serif';
function rrect(c,x,y,w,h,r){c.beginPath();c.moveTo(x+r,y);c.arcTo(x+w,y,x+w,y+h,r);c.arcTo(x+w,y+h,x,y+h,r);c.arcTo(x,y+h,x,y,r);c.arcTo(x,y,x+w,y,r);c.closePath()}
/* 위협이 화면 밖에 있을 때 오른쪽 끝에 띄우는 알림. 어느 깊이로 오는지와 어떻게 피하는지를 함께 적습니다. */
function drawWarn(c,lw,y,label,fast,t){
 const dim=fast&&!RMQ.matches&&Math.floor(t*10)%2===1,x=lw-24;
 c.save();c.globalAlpha=dim?0.55:1;c.font='800 15px '+FONTK;c.textBaseline='middle';
 const tw=c.measureText(label).width;
 c.fillStyle='rgba(20,38,46,.9)';rrect(c,x-tw-36,y-14,tw+30,28,14);c.fill();
 c.fillStyle='#f6f4ee';c.textAlign='left';c.fillText(label,x-tw-24,y+1);
 c.fillStyle='#e8593a';c.beginPath();c.arc(x,y,15,0,6.2832);c.fill();c.strokeStyle='#f6f4ee';c.lineWidth=2;c.stroke();
 c.fillStyle='#f6f4ee';c.textAlign='center';c.font='900 20px '+FONTK;c.fillText('!',x,y+1);
 c.restore();
}
/* 스테이지마다 바뀌는 해와 달 */
function drawOrb(c,m,lw){
 if(m==='night'){c.fillStyle='rgba(246,244,238,.92)';c.beginPath();c.arc(lw*0.8,150,15,0,6.2832);c.fill();c.fillStyle='#152d37';c.beginPath();c.arc(lw*0.8+7,146,13,0,6.2832);c.fill();return}
 const o=m==='dawn'?[lw*0.2,SURF-30,17,'#ffe2a0']:m==='dusk'?[lw*0.82,SURF-26,19,'#f59a5b']:[lw*0.8,150,15,'#fff3c4'];
 c.globalAlpha=0.28;c.fillStyle=o[3];c.beginPath();c.arc(o[0],o[1],o[2]*1.9,0,6.2832);c.fill();
 c.globalAlpha=1;c.beginPath();c.arc(o[0],o[1],o[2],0,6.2832);c.fill();
}
function drawBig(c,x,y,s,fl){
 c.save();c.translate(x,y);c.scale(s*fl,s);c.fillStyle=C('#3f6f7f');c.beginPath();c.ellipse(0,0,23,9,0,0,6.2832);c.fill();
 c.beginPath();c.moveTo(-19,0);c.lineTo(-31,-9);c.lineTo(-31,9);c.closePath();c.fill();
 c.fillStyle=C('#dfe9e6');c.beginPath();c.ellipse(1,3.6,20,5,0,0,6.2832);c.fill();
 c.strokeStyle=C('#c9b45a');c.lineWidth=1.6;c.beginPath();c.moveTo(-12,.4);c.lineTo(15,.4);c.stroke();
 c.fillStyle=C('#14262e');c.beginPath();c.arc(16,-2.4,1.5,0,6.2832);c.fill();c.restore();
}
function drawGull(c,x,y,s,t){
 const f=Math.sin(t*12.566);c.save();c.translate(x,y);c.scale(s,s);
 c.fillStyle=C('#8e9aa0');c.beginPath();c.moveTo(-2,-1);c.lineTo(-10,-3-8*f);c.lineTo(3,-2);c.closePath();c.fill();
 c.fillStyle=C('#14262e');c.beginPath();c.arc(-10,-3-8*f,1.6,0,6.2832);c.fill();
 c.fillStyle=C('#f6f4ee');c.beginPath();c.ellipse(0,0,8,4,0,0,6.2832);c.fill();c.beginPath();c.arc(8,-1.5,3,0,6.2832);c.fill();
 c.fillStyle=C('#e4c74e');c.beginPath();c.moveTo(10.5,-2.4);c.lineTo(15,-1);c.lineTo(10.5,0);c.closePath();c.fill();
 c.fillStyle=C('#e8593a');c.fillRect(13.6,-1.4,1.4,1.2);
 c.fillStyle=C('#14262e');c.fillRect(8.4,-2.6,1,1);
 c.fillStyle=C('#8e9aa0');c.beginPath();c.moveTo(-1,-.5);c.lineTo(-8,2+6*f);c.lineTo(2,.5);c.closePath();c.fill();
 c.restore();
}
const FLK=[[0,0],[-22,-11],[-22,11],[-44,-22],[-44,22]];
function drawFlock(c,x,y,n,t){for(let i=0;i<n;i++)drawGull(c,x+FLK[i][0]*0.8+14,y+FLK[i][1]*0.75,1.15,t+i*0.13)}
function drawLion(c,x,y,ang,inAir,t,alpha,sc){
 // 강치는 바다사자입니다. 예전 그림은 세로로 갈라진 꼬리와 등지느러미, 목 없는
 // 방추형 몸이라 참치로 보였습니다. 바다사자를 바다사자로 보이게 하는 것만
 // 남겼습니다: 솟은 목과 따로 보이는 머리, 튀어나온 주둥이, 작은 귓바퀴,
 // 날개 같은 긴 앞지느러미 한 장, 뒤로 나란히 뻗은 뒷지느러미 두 장.
 // 등지느러미는 없습니다.
 c.save();if(alpha<1)c.globalAlpha=alpha;c.translate(x,y);c.rotate(ang);if(sc!==1)c.scale(sc,sc);
 const wag=Math.sin(t*(inAir?3:9))*(inAir?1:4);
 c.fillStyle=C('#4b423b');
 c.beginPath();c.moveTo(-23,-1);c.quadraticCurveTo(-31,-6+wag*.5,-39,-4+wag);c.quadraticCurveTo(-33,1+wag*.4,-24,2);c.closePath();c.fill();
 c.beginPath();c.moveTo(-23,1);c.quadraticCurveTo(-30,4+wag*.5,-38,7+wag);c.quadraticCurveTo(-31,8+wag*.4,-23,4);c.closePath();c.fill();
 c.fillStyle=C('#5a5048');
 c.beginPath();c.moveTo(-26,1);c.quadraticCurveTo(-14,-7,0,-10);c.quadraticCurveTo(9,-12,15,-14);c.quadraticCurveTo(22,-16,27,-11);c.quadraticCurveTo(31,-9,33,-6);c.quadraticCurveTo(33,-3,28,-2);c.quadraticCurveTo(22,0,17,4);c.quadraticCurveTo(8,11,-6,9);c.quadraticCurveTo(-18,6,-26,1);c.fill();
 c.fillStyle=C('#8b7d6c');
 c.beginPath();c.moveTo(28,-2);c.quadraticCurveTo(22,0,17,4);c.quadraticCurveTo(8,11,-6,9);c.quadraticCurveTo(-14,7.5,-19,5);c.quadraticCurveTo(-4,6,8,2.5);c.quadraticCurveTo(18,-.5,28,-2);c.fill();
 c.fillStyle=C('#4b423b');
 if(inAir){c.beginPath();c.moveTo(8,5);c.quadraticCurveTo(-2,9,-14,12);c.quadraticCurveTo(-4,12.5,6,9);c.closePath();c.fill()}
 else{const w=Math.sin(t*9)*4;c.beginPath();c.moveTo(9,5);c.quadraticCurveTo(6,14,-5+w,21);c.quadraticCurveTo(2+w*.5,15,13,8);c.closePath();c.fill()}
 c.fillStyle=C('#3d352f');c.beginPath();c.ellipse(18,-10.5,1.8,1,-.6,0,6.2832);c.fill();
 c.fillStyle=C('#14262e');c.beginPath();c.arc(24,-9,2.1,0,6.2832);c.fill();c.fillStyle=C('#f6f4ee');c.beginPath();c.arc(24.7,-9.7,.8,0,6.2832);c.fill();
 c.fillStyle=C('#14262e');c.beginPath();c.arc(32.4,-5.6,1.2,0,6.2832);c.fill();
 c.strokeStyle=C('#f6f4ee');c.lineWidth=1;c.beginPath();c.moveTo(30,-3.5);c.lineTo(37,-2);c.moveTo(29.5,-2.6);c.lineTo(36,1.5);c.moveTo(29,-2);c.lineTo(33.5,4);c.stroke();
 c.restore();
}
function drawSeaweed(c,x,y,h,t,i){
 c.strokeStyle=C('#2f6b5e');c.lineWidth=4;c.lineCap='round';c.beginPath();
 for(let k=0;k<3;k++){const bx=x+(k-1)*7,hh=h*(0.7+0.15*k+0.1*Math.sin(i+k)),sw=Math.sin(t*1.5+i+k)*7;c.moveTo(bx,y);c.quadraticCurveTo(bx+sw,y-hh*0.5,bx+sw*1.6*0.7,y-hh)}
 c.stroke();
}
function drawNet(c,x,y0,y1,t,top){
 const hgt=y1-y0;c.strokeStyle='rgba(199,211,207,.8)';c.lineWidth=1.5;c.lineCap='butt';c.beginPath();
 const sw=yy=>Math.sin(t*1.2+yy*0.02)*4*(top?(yy-y0)/hgt:1-(yy-y0)/hgt);
 for(let yy=y0;yy<y1-1;yy+=12){const a=sw(yy),b=sw(yy+12);c.moveTo(x-13+a,yy);c.lineTo(x+13+b,yy+12);c.moveTo(x+13+a,yy);c.lineTo(x-13+b,yy+12)}
 c.moveTo(x-13+sw(y0),y0);c.lineTo(x-13+sw(y1),y1);c.moveTo(x+13+sw(y0),y0);c.lineTo(x+13+sw(y1),y1);c.stroke();
}
function drawReef(c,e,sx,pal,sv){
 const h=e.h,w=e.w,L=[],R=[],jit=e.s;
 for(let k=0;k<=5;k++){const d=h*[0,0.1,0.28,0.5,0.75,1][k];const hw=w*0.5*Math.min(1,0.12+d/(h*0.55))*(1+0.06*Math.sin(jit+k*2));L.push([sx-hw,e.y+d]);R.push([sx+hw*(1+0.05*Math.cos(jit+k)),e.y+d])}
 c.fillStyle=pal.rd;c.beginPath();c.moveTo(L[0][0],L[0][1]);for(let k=1;k<=5;k++)c.lineTo(L[k][0],L[k][1]);for(let k=5;k>=0;k--)c.lineTo(R[k][0],R[k][1]);c.closePath();c.fill();
 c.fillStyle=pal.rl;c.beginPath();c.moveTo(sx+w*0.02,e.y);for(let k=1;k<=5;k++)c.lineTo(R[k][0],R[k][1]);c.lineTo(sx+w*0.1,R[5][1]);for(let k=4;k>=1;k--)c.lineTo(sx+w*0.1*(k/5)+w*0.03,R[k][1]);c.closePath();c.fill();
 if(e.y<SURF+4){c.strokeStyle='rgba(246,244,238,.85)';c.lineWidth=3;c.lineCap='round';c.beginPath();const hw=w*0.5*Math.min(1,0.12+(sv-e.y)/(h*0.55));c.moveTo(sx-hw-6,sv+1);c.quadraticCurveTo(sx-hw*0.4,sv-4,sx,sv+1);c.quadraticCurveTo(sx+hw*0.4,sv+5,sx+hw+6,sv+1);c.stroke()}
}
function drawTrash(c,x,y,v,t){
 c.save();c.translate(x,y+Math.sin(t*2+x*0.05)*1.2);
 if(v%3===0){c.fillStyle='rgba(188,217,222,.78)';c.beginPath();c.ellipse(0,0,12,5.2,0,0,6.2832);c.fill();c.fillStyle='#e8593a';c.fillRect(8,-3,4,6)}
 else if(v%3===1){c.fillStyle='#f0ede4';c.beginPath();c.moveTo(-12,2);c.lineTo(-7,-6);c.lineTo(-1,-2);c.lineTo(5,-7);c.lineTo(12,1);c.lineTo(4,6);c.lineTo(-6,5);c.closePath();c.fill()}
 else{c.fillStyle='#f6f4ee';c.beginPath();c.arc(0,-1,8,0,6.2832);c.fill();c.fillStyle='#bcd9de';c.fillRect(-3,-4,6,3)}
 c.restore();
}
/* 카드 그림 */
function drawArt(cvs,id,locked){
 const c=cvs.getContext('2d'),w=cvs.width,h=cvs.height,s=h/200;LK=locked;const hz=Math.round(h*0.64),pal=PALS.day;
 const under=/^life_(seal|fish|squid|shrimp|bigfish|seaweed)$/.test(id);
 if(locked){c.fillStyle='#e9efef';c.fillRect(0,0,w,h);c.fillStyle='#dbe4e4';c.fillRect(0,under?0:hz,w,h)}
 else if(under){const g=c.createLinearGradient(0,0,0,h);g.addColorStop(0,'#2a86a4');g.addColorStop(1,'#0e3a4f');c.fillStyle=g;c.fillRect(0,0,w,h)}
 else{const g=c.createLinearGradient(0,0,0,hz);g.addColorStop(0,pal.skyA);g.addColorStop(1,pal.skyB);c.fillStyle=g;c.fillRect(0,0,w,hz);c.fillStyle='#1f6f8b';c.fillRect(0,hz,w,h-hz)}
 const m=/^place_(\d)$/.exec(id);
 if(m){const i=+m[1]-1;c.drawImage(sprite(i,locked?'lock':'day'),w/2-130*s,hz-180*s,260*s,200*s);c.fillStyle=locked?'#dbe4e4':'#1f6f8b';c.fillRect(0,hz,w,h-hz);
  c.fillStyle=locked?'#e9efef':'rgba(246,244,238,.5)';c.fillRect(0,hz,w,2*s)}
 else switch(id){
  case 'life_seal':drawLion(c,w/2,h*0.5,-0.12,false,0.5,1,2.3*s);break;
  case 'life_gull':drawFlock(c,w/2+20*s,h*0.4,3,0.2);break;
  case 'life_fish':drawFish(c,w*0.3,h*0.55,3.4*s,1);drawFish(c,w*0.55,h*0.4,3.4*s,1);drawFish(c,w*0.72,h*0.62,3.4*s,1);break;
  case 'life_squid':drawSquid(c,w*0.45,h*0.5,3.6*s,0.3);break;
  case 'life_shrimp':drawShrimp(c,w*0.5,h*0.55,5*s);break;
  case 'life_bigfish':drawBig(c,w*0.5,h*0.5,2.6*s,-1);break;
  case 'life_seaweed':for(let i=0;i<6;i++)drawSeaweed(c,w*(0.14+i*0.14),h*0.95,h*(0.5+0.08*(i%3)),0.4,i);break;
  case 'life_plant':{c.fillStyle=C(pal.rd);c.beginPath();c.moveTo(w*0.1,hz+4);c.lineTo(w*0.2,hz-50*s);c.quadraticCurveTo(w*0.5,hz-80*s,w*0.8,hz-48*s);c.lineTo(w*0.92,hz+4);c.closePath();c.fill();
   c.fillStyle=C('#6f8f5a');c.fillRect(w*0.3,hz-62*s,w*0.4,7*s);
   for(let i=0;i<7;i++){c.fillStyle=C('#e3c64a');c.beginPath();c.arc(w*(0.32+i*0.05),hz-66*s-(i%3)*5*s,5*s,0,6.2832);c.fill()}
   for(let i=0;i<4;i++){c.fillStyle=C('#cbbfe3');c.beginPath();c.arc(w*(0.62+i*0.045),hz-60*s-(i%2)*6*s,4.4*s,0,6.2832);c.fill()}break}
  case 'history_1':drawIsland(c,w*0.18,hz+2*s,pal,1.3*s*(w/(2*h)>1?1:1)*0.9);break;
  case 'history_2':drawIsland(c,w*0.55,hz,{isle:'#8fa3a5',grass:'#9fb3a3'},0.42*s);c.fillStyle=locked?'#dbe4e4':'rgba(246,244,238,.4)';c.fillRect(0,hz-4*s,w,5*s);break;
  case 'history_3':drawIsland(c,w*0.18,hz+2*s,pal,1.3*s*0.9);drawGull(c,w*0.35,h*0.22,1.7*s,0.1);drawGull(c,w*0.55,h*0.3,1.4*s,0.25);drawGull(c,w*0.7,h*0.2,1.5*s,0.4);break;
  case 'history_4':{c.fillStyle=C('#f6f4ee');c.fillRect(w*0.25,h*0.22,w*0.5,h*0.56);c.fillStyle=C('#c9b45a');c.fillRect(w*0.22,h*0.18,w*0.56,h*0.07);c.fillRect(w*0.22,h*0.75,w*0.56,h*0.07);
   c.strokeStyle=C('#4c5f66');c.lineWidth=2*s;c.beginPath();for(let i=0;i<5;i++){c.moveTo(w*0.32,h*(0.34+i*0.09));c.lineTo(w*0.68,h*(0.34+i*0.09))}c.stroke();break}
 }
 LK=false;
}

/* ===== 장면 그리기 ===== */
function lerpMode(){return PALS[G.mode]}
function render(){
 const g=G;if(!gSky)buildGrad(g.mode);
 const decor=(g.state==='title'||(g.state==='book'&&g.bookFrom==='title'));
 const pal=decor?PALS.day:PALS[g.mode];
 if(decor&&gMode!=='day')buildGrad('day');else if(!decor&&gMode!==g.mode)buildGrad(g.mode);
 const t=decor?g.dT:g.time,dist=decor?g.dD:g.distance,lw=M.lw,lx=g.lx,k=dprU*M.scale;
 ctx.setTransform(k,0,0,k,dprU*M.offX,dprU*M.offY);
 const x0=-M.offX/M.scale,y0=-M.offY/M.scale;
 const x1=(G.needFull?CSSZ:M.vw)-M.offX;const X1=x1/M.scale+(G.needFull?0:0);
 const Y1=((G.needFull?CSSZ:M.vh)-M.offY)/M.scale;
 const amp=decor?3:g.amp;
 /* 하늘 */
 ctx.fillStyle=gSky;ctx.fillRect(x0,y0,X1-x0,SURF+22-y0);
 ctx.save();ctx.beginPath();ctx.rect(0,y0,lw,Y1-y0);ctx.clip();
 if(g.mode==='night'&&!decor){ctx.fillStyle='rgba(246,244,238,.7)';for(let i=0;i<36;i++){ctx.fillRect((i*97.3)%lw,(i*53.7)%170+4,1.6,1.6)}}
 if(!decor)drawOrb(ctx,g.mode,lw);
 const par=dist*0.15,per=820;
 for(let i=-1;i<3;i++){const ox=((-par%per)+per)%per+i*per-120;if(ox>lw+20||ox<-320)continue;drawIsland(ctx,ox,SURF+6,pal,1)}
 if(!decor&&g.lm.on){const p2=lmPal(g.mode),sx=lw+150-(dist-g.lm.d0)*0.6;if(sx>-170&&sx<lw+170){ctx.drawImage(sprite(g.lm.idx,g.mode),sx-117,SURF+14-180*0.9,234,180)}}
 ctx.restore();
 /* 바다 */
 ctx.fillStyle=gSea;ctx.beginPath();ctx.moveTo(x0,Y1);
 for(let x=x0;x<=X1+14;x+=14)ctx.lineTo(x,waveY(x,t,amp));
 ctx.lineTo(X1,Y1);ctx.closePath();ctx.fill();
 ctx.save();ctx.beginPath();ctx.rect(0,y0,lw,Y1-y0);ctx.clip();
 /* 빛줄기 */
 ctx.fillStyle='rgba(246,244,238,'+(g.mode==='night'?0.04:0.07)+')';
 for(let i=0;i<5;i++){const bx=((i*150+t*9)%(lw+200))-100;ctx.beginPath();ctx.moveTo(bx,SURF+4);ctx.lineTo(bx+34,SURF+4);ctx.lineTo(bx+34+90,SURF+300);ctx.lineTo(bx+90,SURF+300);ctx.closePath();ctx.fill()}
 /* 먼 바위 층 */
 const f1=mix(pal.seaB,pal.rd,.28),f2=mix(pal.seaB,pal.rd,.5);
 for(let L=0;L<2;L++){const pf=L?0.4:0.22;ctx.fillStyle=L?f2:f1;ctx.beginPath();ctx.moveTo(-10,LHT+40);
  for(let x=-10;x<=lw+30;x+=24){const wx=x+dist*pf;ctx.lineTo(x,SEAB-(L?34:62)-(L?24:44)*Math.abs(Math.sin(wx*0.011+L*2))-(L?10:18)*Math.sin(wx*0.031))}
  ctx.lineTo(lw+30,LHT+40);ctx.closePath();ctx.fill()}
 /* 모래 */
 ctx.fillStyle='#27505c';if(g.mode==='night')ctx.fillStyle='#173540';
 ctx.fillRect(x0,SEAB-3,X1-x0,Y1-SEAB+3);
 ctx.fillStyle=mix('#27505c','#0e3a4f',.4);if(g.mode==='night')ctx.fillStyle='#10262f';
 for(let i=0;i<9;i++){const px=(((i*83)-dist)%(lw+120)+lw+120)%(lw+120)-40;ctx.beginPath();ctx.ellipse(px,SEAB+10+(i%3)*8,7+(i%4)*2,3.5,0,0,6.2832);ctx.fill()}
 for(let i=0;i<8;i++){const px=(((i*77+30)-dist)%(lw+160)+lw+160)%(lw+160)-50;drawSeaweed(ctx,px,SEAB,36+(i%3)*10,t,i)}
 /* 개체 */
 let ly=g.y,ang=0,air=false;
 if(decor){ly=SURF+10+Math.sin(g.dT*2)*5;ang=-0.06+Math.sin(g.dT*2)*0.08}
 else{ang=clamp(Math.atan2(g.vy,Math.max(60,g.speed)),-0.8,0.8);air=g.y<waveY(lx,t,amp)-2}
 if(!decor){
  for(let i=0;i<E.length;i++){const e=E[i];if(!e.on)continue;const sx=lx+e.x-dist;if(sx<-100||sx>lw+100)continue;
   switch(e.t){
    case FISH:drawFish(ctx,sx,e.y+Math.sin(t*3+e.x*0.07)*3,1.4,1);break;
    case SQD:drawSquid(ctx,sx,e.y,1.15,t);break;
    case SHR:if(e.s===1){ctx.fillStyle='rgba(255,221,128,.32)';ctx.beginPath();ctx.arc(sx,e.y,19+2*Math.sin(t*6),0,6.2832);ctx.fill();drawShrimp(ctx,sx,e.y,2.1)}else drawShrimp(ctx,sx,e.y,1.3);break;
    case BAG:drawBag(ctx,sx,e.y,t);break;
    case ORCA:drawOrca(ctx,sx,e.y,t);break;
    case SHARK:drawShark(ctx,sx,e.y,t);break;
    case BOAT:drawBoat(ctx,sx,waveY(sx,t,amp),t,NETD*clamp((t-e.a)/1.6,0.2,1));break;
    case BIG:drawBig(ctx,sx,e.y,1.1,-1);break;
    case NETT:drawNet(ctx,sx,e.y,e.y+e.h,t,true);ctx.fillStyle='#e8593a';ctx.beginPath();ctx.arc(sx-10,e.y+1,4.5,0,6.2832);ctx.arc(sx+10,e.y+1,4.5,0,6.2832);ctx.fill();break;
    case NETB:drawNet(ctx,sx,e.y,e.y+e.h,t,false);ctx.fillStyle=pal.rd;ctx.beginPath();ctx.ellipse(sx,SEAB-2,22,10,0,0,6.2832);ctx.fill();break;
    case TRASH:drawTrash(ctx,sx,waveY(sx,t,amp),e.s,t);break;
    case REEF:drawReef(ctx,e,sx,pal,waveY(sx,t,amp));break;
    case GULL:drawFlock(ctx,sx,e.y+e.b,e.ph,t);break;
   }}
 }
 let alpha=1;if(!decor&&g.inv>0)alpha=(Math.floor(g.inv*10)%2)?0.4:1;
 drawLion(ctx,lx,ly,ang,air,t,alpha,1);
 ctx.fillStyle='#f6f4ee';
 for(let i=0;i<PN;i++){const p=PT[i];if(!p.on)continue;ctx.globalAlpha=clamp(p.l/0.4,0,1);ctx.beginPath();ctx.arc(p.x,p.y,p.r,0,6.2832);ctx.fill()}
 ctx.globalAlpha=1;
 /* 해무 */
 if(!decor&&SEAST[g.section-1]==='f'){const lt=g.time%SECT,fa=clamp(Math.min(lt/4,(SECT-lt)/4),0,1)*0.75;ctx.globalAlpha=fa;ctx.fillStyle=gFog;ctx.fillRect(lw*0.65,y0,lw*0.35+1,Y1-y0);ctx.globalAlpha=1}
 /* 밤 등대 불빛 */
 if(g.mode==='night'&&!decor){const ph=(g.time%6)/6,bx=-120+ph*(lw+300);ctx.fillStyle='rgba(246,244,238,.09)';ctx.beginPath();ctx.moveTo(bx,y0);ctx.lineTo(bx+70,y0);ctx.lineTo(bx+170,SEAB);ctx.lineTo(bx+60,SEAB);ctx.closePath();ctx.fill()}
 /* 위협 알림과 떠오르는 글은 해무에 가리지 않게 맨 위에 그립니다 */
 if(!decor){
  for(let i=0;i<E.length;i++){const e=E[i];if(!e.on||e.t<ORCA)continue;const sx=lx+e.x-dist,j=e.t-ORCA;
   if(e.t===BOAT){if(sx>lw-20)drawWarn(ctx,lw,SURF+34,TWARN[j],sx<lw+150,t)}
   else if(e.s<2||sx>lw+34){if(e.t===ORCA&&e.s>=1){ctx.fillStyle='rgba(232,89,58,.22)';ctx.fillRect(lx-24,e.y-15,lw-lx+24,30)}drawWarn(ctx,lw,e.t===SHARK?e.w:e.y,TWARN[j],e.s>=1,t)}}
  ctx.font='800 16px '+FONTK;ctx.textAlign='center';ctx.textBaseline='middle';ctx.lineJoin='round';
  for(let i=0;i<FT.length;i++){const f=FT[i];if(f.l<=0)continue;const tw=ctx.measureText(f.s).width,fx=clamp(f.x,tw/2+8,lw-tw/2-8);
   ctx.globalAlpha=clamp(f.l/0.4,0,1);ctx.lineWidth=4;ctx.strokeStyle='rgba(20,38,46,.92)';ctx.strokeText(f.s,fx,f.y);ctx.fillStyle=f.bad?'#ffc9bb':'#ffe7a3';ctx.fillText(f.s,fx,f.y)}
  ctx.globalAlpha=1;
  if(g.flash>0&&!RMQ.matches){ctx.fillStyle='rgba(232,89,58,'+(0.28*clamp(g.flash/0.3,0,1)).toFixed(3)+')';ctx.fillRect(0,y0,lw,Y1-y0)}
 }
 ctx.restore();
 if(G.needFull)G.needFull=false;
}

/* ===== HTML 화면 ===== */
const scr=$('#screen');
function showScreen(html,cls){scr.innerHTML=html;scr.className=cls||'';scr.scrollTop=0;
 const f=scr.querySelector('[data-focus]');if(f&&f.focus)try{f.focus({preventScroll:true})}catch(e){}}
const SPK_ON='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9z" fill="currentColor"/><path d="M16 9c1.6 1.6 1.6 4.4 0 6M18.6 6.4c3 3 3 8.2 0 11.2" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
const SPK_OFF='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9z" fill="currentColor"/><path d="M16 9l5 6M21 9l-5 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
function soundBtn(){return '<button class="btn" type="button" data-act="sound" data-testid="sound" aria-pressed="'+(save.sound?'true':'false')+'" aria-label="소리 '+(save.sound?'켜짐':'꺼짐')+', 누르면 바꿔요">'+(save.sound?SPK_ON:SPK_OFF)+'<span>소리 '+(save.sound?'켜짐':'꺼짐')+'</span></button>'}
const fmt=n=>Math.floor(n).toLocaleString('ko-KR');
function showTitle(){
 G.state='title';
 showScreen('<div class="panel" role="dialog" aria-label="시작 화면"><h1>돌아온 강치</h1><p class="sub">독도 한 바퀴</p>'+
  '<button class="btn pri big" type="button" data-act="start" data-testid="start" data-focus>시작</button>'+
  '<div class="row2"><button class="btn" type="button" data-act="book" data-testid="open-book">도감 <span class="cnt">'+save.cards.length+'/'+CARDS.length+'</span></button>'+soundBtn()+'</div>'+
  '<p class="best">최고 점수 <b>'+fmt(save.best)+'</b>'+(save.counts.bestStage?' · 최고 스테이지 <b>'+save.counts.bestStage+'</b>':'')+'</p><p class="hintline">누르면 잠수, 떼면 솟구쳐요<br>독도새우는 먹고, 비닐봉지는 피해요</p></div>','');
 setHud(false);
}
function showPause(){
 showScreen('<div class="panel" role="dialog" aria-label="일시정지"><h2>잠깐 쉬어요</h2>'+
  '<button class="btn pri big" type="button" data-act="resume" data-testid="resume" data-focus>계속</button>'+
  '<div class="row2"><button class="btn" type="button" data-act="home" data-testid="home">처음으로</button>'+soundBtn()+'</div></div>','scrim');
}
function showCount(n){showScreen('<div class="count" role="status" aria-live="assertive">'+n+'</div>','scrim')}
function showResult(){
 const r=G.res;setHud(false);
 let mid='';
 if(r.cards.length){mid='<h3>이번 판에 열린 카드</h3><ul class="chips">'+r.cards.map(id=>'<li><button class="btn" type="button" data-act="card" data-id="'+id+'" data-testid="card-'+id+'">'+esc(CBY[id].title)+'</button></li>').join('')+'</ul>'}
 else{let best=null,br=-1;for(const id of CARDS.map(c=>c.id)){if(has(id))continue;const m=/^place_/.test(id);let ratio=m?0:0;if(COND[id]){const p=COND[id].p();ratio=p[0]/p[1]}if(ratio>br){br=ratio;best=id}}
  mid='<h3>이번 판에 새로 열린 카드는 없어요</h3>'+(best?'<p>다음 목표: '+esc(condText(best))+'</p>':'')}
 showScreen('<div class="panel res" role="dialog" aria-label="결과"><h2>여기까지예요</h2><div class="mid"><div><span class="best">점수</span><div class="bigscore" data-testid="result-score">'+fmt(r.score)+'</div></div>'+
  '<p>최고 점수 <b class="num">'+fmt(r.best)+'</b>'+(r.rec?' · 새 기록이에요':'')+'</p><p data-testid="result-stage">지나온 길: 스테이지 <b class="num">'+r.stage+'</b>까지'+(r.laps?' · 독도 '+r.laps+'바퀴 완주':'')+'</p><p>최고 스테이지 <b class="num">'+r.bestStage+'</b>'+(r.recS?' · 새 기록이에요':'')+'</p>'+mid+'</div>'+
  '<div class="acts"><button class="btn pri big" type="button" data-act="retry" data-testid="retry" data-focus>다시 하기</button>'+
  '<div class="row2"><button class="btn" type="button" data-act="book" data-testid="open-book">도감 <span class="cnt">'+save.cards.length+'/'+CARDS.length+'</span></button><button class="btn" type="button" data-act="home" data-testid="home">처음으로</button></div></div></div>','scrim');
}
function openBook(from,id){
 G.bookFrom=from;G.state='book';G.detail=id||null;if(id)G.bookTab=CBY[id].group;
 showBook();
}
function closeBook(){
 const f=G.bookFrom;G.detail=null;
 if(f==='result'){G.state='result';showResult()}else showTitle();
}
function showBook(){
 const tab=G.bookTab,tot=save.cards.length;
 let h='<div class="book" role="dialog" aria-label="독도 도감"><div class="bhead"><button class="btn" type="button" data-act="closebook" data-testid="close-book" data-focus>닫기</button><h2>독도 도감</h2><span class="cnt" data-testid="book-count">모은 카드 '+tot+'/'+CARDS.length+'</span></div>';
 if(G.detail&&CBY[G.detail]&&has(G.detail)){
  const c=CBY[G.detail];
  h+='<div class="detail"><canvas width="640" height="320" data-art="'+c.id+'" aria-hidden="true"></canvas><h3 data-testid="card-title">'+esc(c.title)+'</h3><p class="body" data-testid="card-detail">'+esc(c.body)+'</p>'+
   '<p class="src" data-testid="card-source">출처: '+esc(c.source_name)+'</p>'+(c.id==='life_seal'?'<p class="note2" data-testid="card-note">게임 속 이야기는 상상입니다</p>':'')+
   '<div><button class="btn" type="button" data-act="backlist" data-testid="back-list">목록으로</button></div></div>';
 }else{
  h+='<div class="tabs" role="tablist" aria-label="도감 묶음">'+TABS.map(t=>{const all=CARDS.filter(c=>c.group===t[0]),got=all.filter(c=>has(c.id)).length;return '<button class="tab" type="button" role="tab" aria-selected="'+(t[0]===tab)+'" data-act="tab" data-tab="'+t[0]+'" data-testid="tab-'+t[0]+'">'+t[1]+'<br><span class="cnt">'+got+'/'+all.length+'</span></button>'}).join('')+'</div>';
  h+='<div class="grid" role="tabpanel">'+CARDS.filter(c=>c.group===tab).map(c=>has(c.id)?
   '<button class="card" type="button" data-act="card" data-id="'+c.id+'" data-testid="card-'+c.id+'"><canvas width="360" height="240" data-art="'+c.id+'" aria-hidden="true"></canvas><span class="t">'+esc(c.title)+'</span></button>':
   '<div class="card locked" data-testid="card-'+c.id+'" aria-label="잠긴 카드"><canvas width="360" height="240" data-art="'+c.id+'" data-lock="1" aria-hidden="true"></canvas><span class="t">잠긴 카드</span><span class="cond">여는 조건: '+esc(condText(c.id))+'</span></div>').join('')+'</div>';
 }
 h+='</div>';
 showScreen(h,'book');
 scr.querySelectorAll('canvas[data-art]').forEach(cn=>drawArt(cn,cn.dataset.art,!!cn.dataset.lock));
}
/* HUD */
function hudInit(){
 const d=$('#dots');if(!d.firstChild){for(let i=0;i<8;i++){d.appendChild(document.createElement('b'))}}
 setHud(true);hudUpdate(true);
}
function setHud(on){$('#hud').hidden=!on;if(!on){$('#hint').hidden=true;$('#lmname').hidden=true;$('#stagebn').hidden=true;G.bnT=0}}
/* 스테이지가 바뀔 때 가운데에 잠깐 띄우는 알림 */
function showStage(k,lapDone){
 const m=MODEN[MODES[k%4]],el=$('#stagebn');
 $('#stn').textContent=lapDone?'독도 한 바퀴 완주!':'스테이지 '+(k+1);
 $('#sts').textContent=lapDone?'스테이지 '+(k+1)+' · '+m:(k?'스테이지 '+k+' 클리어 · '+m+'이 됐어요':m+' · 독도 한 바퀴를 돌아요');
 el.hidden=true;void el.offsetWidth;el.hidden=false;G.bnT=2.2;
}
let hudCache={};
function secLabel(){const g=G;return '스테이지 '+(Math.floor(g.time/SECT)+1)+' · '+MODEN[g.mode]}
function hudUpdate(force){
 const g=G,en=Math.max(0,Math.ceil(g.energy)),sc=Math.floor(g.score),cb=g.combo>=2?('연속 '+g.combo+(MULT(g.combo)>1?' ×'+MULT(g.combo):'')):'';
 const c=hudCache;
 if(force||c.en!==en){c.en=en;$('#en').textContent=en;$('#enf').style.width=clamp(g.energy,0,100)+'%';$('#bar').classList.toggle('low',g.energy<20)}
 if(force||c.sc!==sc){c.sc=sc;$('#sc').textContent=sc.toLocaleString('ko-KR')}
 if(force||c.cb!==cb){c.cb=cb;$('#cmb').textContent=cb}
 const sl=secLabel();if(force||c.sl!==sl){c.sl=sl;$('#secname').textContent=sl;const ds=$('#dots').children;for(let i=0;i<8;i++){ds[i].className=i+1<g.section?'on':(i+1===g.section?'cur':'')}}
 const hint=g.state==='play'&&g.firstRun&&g.time<8;if(force||c.hint!==hint){c.hint=hint;$('#hint').hidden=!hint}
}
function showLmName(i){const c=CBY['place_'+(i+1)];if(!c)return;const el=$('#lmname');el.textContent=c.title;el.hidden=false;G.lmT=2.5}
G.lmT=0;
/* 동작 */
function act(a,el){
 switch(a){
  case 'start':initAudio();startGame();break;
  case 'retry':initAudio();if(G.state==='result')startGame();break;
  case 'book':openBook(G.state==='result'?'result':'title');break;
  case 'closebook':closeBook();break;
  case 'tab':G.bookTab=el.dataset.tab;G.detail=null;showBook();{const t=scr.querySelector('.tab[aria-selected="true"]');if(t)t.focus({preventScroll:true})}break;
  case 'card':G.detail=el.dataset.id;if(G.state!=='book')openBook('result',el.dataset.id);else showBook();break;
  case 'backlist':G.detail=null;showBook();break;
  case 'sound':save.sound=!save.sound;persist();if(save.sound)initAudio();
   if(G.state==='pause')showPause();else showTitle();{const b=scr.querySelector('[data-act="sound"]');if(b)b.focus({preventScroll:true})}break;
  case 'pause':pauseGame();break;
  case 'resume':resumeGame();break;
  case 'home':goHome();break;
 }
}
function pauseGame(){if(G.state!=='play')return;G.state='pause';G.ptr=0;G.kbd=false;persist();showPause()}
function resumeGame(){if(G.state!=='pause'||G.cd>0)return;G.cd=3;showCount(3)}
function goHome(){
 if(G.state==='pause'){finishRun();persist()}
 resetWorld();G.cd=0;G.res=null;G.time=0;G.distance=0;G.dT=0;G.dD=0;showTitle();
}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-act]');if(b)act(b.dataset.act,b)});

/* ===== 입력 ===== */
const ptrs=new Set();
function ptrDown(e){
 if(G.state!=='play')return;if(e.pointerType==='mouse'&&e.button!==0)return;
 e.preventDefault();ptrs.add(e.pointerId);G.ptr=ptrs.size;try{cv.setPointerCapture(e.pointerId)}catch(x){}
}
function ptrUp(e){ptrs.delete(e.pointerId);G.ptr=ptrs.size}
cv.addEventListener('pointerdown',ptrDown);
['pointerup','pointercancel','lostpointercapture'].forEach(n=>cv.addEventListener(n,ptrUp));
cv.addEventListener('pointerleave',e=>{if(e.pointerType==='mouse'&&!cv.hasPointerCapture?.(e.pointerId))ptrUp(e)});
cv.addEventListener('contextmenu',e=>e.preventDefault());
document.addEventListener('selectstart',e=>{if(!e.target.closest||!e.target.closest('input'))e.preventDefault()});
document.addEventListener('dblclick',e=>e.preventDefault());
window.addEventListener('keydown',e=>{
 const k=e.key;
 if((k===' '||k==='Spacebar'||k==='ArrowDown')&&G.state==='play'){e.preventDefault();if(!e.repeat)G.kbd=true;return}
 if(e.repeat)return;
 if(k==='p'||k==='P'||k==='Escape'){
  if(G.state==='play'){e.preventDefault();pauseGame()}
  else if(G.state==='pause'){e.preventDefault();resumeGame()}
  else if(G.state==='book'&&k==='Escape'){e.preventDefault();if(G.detail){G.detail=null;showBook()}else closeBook()}
  return;
 }
 if(k==='Enter'){const ae=document.activeElement;if(ae&&ae!==document.body&&ae.tagName==='BUTTON')return;
  if(G.state==='title'){e.preventDefault();act('start')}else if(G.state==='result'){e.preventDefault();act('retry')}}
});
window.addEventListener('keyup',e=>{if(e.key===' '||e.key==='Spacebar'||e.key==='ArrowDown'){if(G.state==='play')e.preventDefault();G.kbd=false}});
document.addEventListener('visibilitychange',()=>{if(document.hidden){pauseGame();persist()}});
window.addEventListener('blur',()=>{G.ptr=0;ptrs.clear();G.kbd=false;pauseGame()});
window.addEventListener('resize',layout);
if(window.visualViewport)window.visualViewport.addEventListener('resize',layout);
window.addEventListener('error',()=>{G.errors++});
window.addEventListener('unhandledrejection',()=>{G.errors++});

/* ===== 메인 루프 ===== */
let lastTs=0;const fpsT=[];
function frame(ts){
 requestAnimationFrame(frame);
 const real=lastTs?Math.min(0.1,(ts-lastTs)/1000):0.016;lastTs=ts;
 fpsT.push(ts);while(fpsT.length>1&&ts-fpsT[0]>2000)fpsT.shift();
 if(fpsT.length>2)G.fps=(fpsT.length-1)/((ts-fpsT[0])/1000);
 const g=G;
 if(g.state==='play'){
  g.acc+=real*g.timeScale;let n=0;
  while(g.acc>=DT&&n<480){step(DT);g.acc-=DT;n++;if(g.state!=='play')break}
  if(g.acc>DT*480)g.acc=0;
  if(g.state==='play')hudUpdate(false);
 }else if(g.state==='pause'&&g.cd>0){
  const before=Math.ceil(g.cd);g.cd-=real;
  if(g.cd<=0){g.cd=0;g.state='play';g.acc=0;showScreen('','');hudUpdate(true);if(document.activeElement&&document.activeElement.blur)document.activeElement.blur()}
  else if(Math.ceil(g.cd)!==before)showCount(Math.ceil(g.cd));
 }else if(g.state==='title'||(g.state==='book'&&g.bookFrom==='title')){
  if(!RMQ.matches){g.dT+=real;g.dD+=real*40}
 }
 if(toastT>0){toastT-=real;if(toastT<=0)nextToast()}
 if(g.lmT>0){g.lmT-=real;if(g.lmT<=0)$('#lmname').hidden=true}
 if(g.bnT>0&&g.state==='play'){g.bnT-=real;if(g.bnT<=0)$('#stagebn').hidden=true}
 render();
}

/* ===== 시험 훅 ===== */
const api={};
Object.defineProperties(api,{
 state:{get:()=>G.state},score:{get:()=>Math.floor(G.score)},energy:{get:()=>Math.max(0,Math.ceil(G.energy))},
 distance:{get:()=>G.distance},section:{get:()=>G.section},lap:{get:()=>G.lap},laps:{get:()=>G.laps},combo:{get:()=>G.combo},
 cards:{get:()=>save.cards.slice()},fps:{get:()=>G.fps},errors:{get:()=>G.errors},mode:{get:()=>G.mode},
 y:{get:()=>G.y},vy:{get:()=>G.vy},minY:{get:()=>G.minY},time:{get:()=>G.time},seed:{get:()=>G.seedCur},
 stage:{get:()=>Math.floor(G.time/SECT)+1},stats:{get:()=>JSON.parse(JSON.stringify(G.stat))},
 threats:{get:()=>E.filter(e=>e.on&&e.t>=ORCA).map(e=>({type:TNAME[e.t-ORCA],phase:e.s,dx:e.x-G.distance,y:e.y}))},
 ents:{get:()=>E.filter(e=>e.on).map(e=>({t:e.t,dx:Math.round(e.x-G.distance),y:Math.round(e.y),w:e.w,h:e.h,s:e.s}))},speed:{get:()=>G.speed},
 fair:{get:()=>({chunks:G.fair.chunks,violations:G.fair.viol,log:G.fair.log.slice(),byKind:Object.assign({},G.fair.byKind)})},
 save:{get:()=>snap()}
});
api.plan=k=>thrPlan(k).map(p=>({t:p.t,type:TNAME[p.ty-ORCA],warn:p.w,end:p.end}));
api.setSeed=n=>{G.seed=(n===null||n===undefined)?null:(n>>>0)};
api.setTimeScale=k=>{G.timeScale=clamp(+k||1,1,20)};
api.autoplay=on=>{G.apOn=!!on;G.apStep=0};
api.setInvincible=on=>{G.invc=!!on};
api.setEnergy=n=>{G.energy=clamp(+n||0,1,100)};
api.press=()=>{G.hook=true};api.release=()=>{G.hook=false};
api.simulate=sec=>{if(G.state!=='play')return;const n=Math.round(sec/DT);for(let i=0;i<n&&G.state==='play';i++)step(DT);hudUpdate(true)};
api.end=()=>{if(G.state==='play'){G.energy=0;endGame()}};
api.unlockAll=()=>{CARDS.forEach(c=>{if(!has(c.id))save.cards.push(c.id)});persist();if(G.state==='book')showBook();else if(G.state==='title')showTitle()};
api.resetSave=()=>{save=freshSave();persist();if(G.state==='title')showTitle();else if(G.state==='book')showBook()};
window.__game=api;

/* ===== 부팅 ===== */
function boot(data){
 loadLocal();mergeSave(data);
 try{window.claude&&window.claude.hot&&window.claude.hot.snapshot&&window.claude.hot.snapshot(()=>snap())}catch(e){}
 layout();buildGrad('day');hudInit();setHud(false);
 if(location.hash==='#book'){G.bookFrom='title';G.state='book';showBook()}else showTitle();
 requestAnimationFrame(frame);
}
try{
 const hot=window.claude&&window.claude.hot;
 if(hot&&hot.ready)hot.ready(boot);else boot(hot&&hot.data?hot.data:{});
}catch(e){G.errors++;boot({})}
}
