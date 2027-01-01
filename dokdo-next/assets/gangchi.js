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
/* 규칙에 쓰는 것: 그물 가운데 토막, 가운데 바위(x는 왼쪽 끝), 물살(x는 왼쪽 끝), 물방울 자국, 숨은 친구, 빠른 물살 고리 */
const NETM=20,SHELF=21,CUR=22,BUB=23,PALF=24,RING=25;
const isT=t=>t>=ORCA&&t<=BOAT,isHaz=t=>(t>=NETT&&t<=NETB)||t===TRASH||t===REEF||t===NETM||t===SHELF;
const SPD=[170,190,205,215,235,250,265,280],DRN=[1.6,1.8,2.0,2.2,2.4,2.6,2.8,3.0],GAP=[3.0,2.6,2.3,2.0,1.8,1.6,1.5,1.4];
const SEAST=['c','c','c','c','c','c','s','s'];
/* 스테이지마다 다른 규칙. 첫 바퀴는 하나씩, 둘째 바퀴부터는 둘씩 섞습니다. 어둠은 밤(4·8·12·16…)에만 씁니다. */
const RULE1=[[],['gate'],['fork'],['dark'],['cur'],['trail'],['pal'],['boats']];
const RULE2=[['gate','pal'],['cur','gate'],['fork','pal'],['dark','cur'],['trail','cur'],['trail','pal'],['fork','cur'],['dark','boats']];
const RULE3=[['cur','pal'],['fork','gate'],['trail','gate'],['dark','pal'],['gate','cur'],['fork','trail'],['trail','pal'],['dark','boats']];
const rulesOf=k=>{const l=Math.floor(k/8);return (l<1?RULE1:l%2?RULE2:RULE3)[k%8]};
const hasRule=(k,r)=>rulesOf(k).indexOf(r)>=0;
const RNAME={gate:'그물 구멍 둘',fork:'두 갈래 길',dark:'밤바다',cur:'물살',trail:'물방울 자국',pal:'친구와 함께',boats:'배 세 척'};
const RTELL={gate:'그물에 구멍이 두 개 있어요. 좁은 구멍에는 독도새우가 있어요.',fork:'물 위 길과 깊은 길 중 하나를 골라요. 깊은 길은 먹이가 많지만 상어가 와요.',
 dark:'바다가 깜깜해요. 등대 불빛이 지나갈 때 앞을 봐 두세요.',cur:'물살이 위나 아래로 밀어요. 미리 움직여요.',trail:'물방울이 점점 커지는 쪽에 친구가 있어요.',
 pal:'친구가 조금 늦게 따라와요. 그물 앞에서는 미리 움직여 기다려 줘요.',boats:'배 세 척이 차례로 와요. 그물이 비어 있는 곳으로 지나가요.'};
const RPOOL={gate:['GATE'],fork:['FORK'],dark:['P4','P5','P6a'],cur:['CURA','CURB','CUR0'],trail:['TRAIL'],pal:['P4','P5','P7'],boats:['P4','P5','P6b']};
const REST1=[['P1','P2','P10'],['P1','P2'],['P2','P3'],['P10','P1'],['P1','P8'],['P6a','P6b','P7'],['P2','P9'],['P3','P2']],REST2=['P2','P6a','P6b','P7','P8','P9'];
const lapOf=k=>Math.floor(k/8);
/* 바퀴가 바뀌어도 바로 앞 스테이지 속도의 90% 아래로 떨어지지 않고, 기운이 닳는 빠르기는 줄지 않습니다. */
const spdOf=k=>k<8?SPD[k]:Math.min(380,262+7*(k%8)+32*(lapOf(k)-1));
/* 뒤로 갈수록 작은 먹이로 차는 기운이 줄어, 독도새우와 친구가 더 중요해집니다 */
const foodOf=k=>Math.max(0.3,1-0.05*k);
const drnOf=k=>k<8?DRN[k]:Math.min(14,4+0.42*(k-8)+1.3*(lapOf(k)-1));
/* 둘째 바퀴부터는 부딪힐 때 더 아픕니다. 강치가 강해지는 만큼 바다도 세집니다. */
const dmgOf=k=>Math.min(2.6,1+0.12*Math.max(0,k-7));
const gapOf=k=>k<8?GAP[k]:Math.max(1.05,1.4-0.06*lapOf(k));
const beamT=k=>k<8?1.9:2.2,BEAMU=310;
const beamX=(t,k)=>(t%beamT(k))*BEAMU-40;
const CURF=390;
/* 스테이지를 넘길 때마다 셋 가운데 하나를 고르는 힘. 판이 끝나면 처음으로 돌아갑니다. */
const POWMAX=3,POW={breath:['긴 숨','기운이 더 천천히 줄어요'],tail:['힘찬 꼬리','더 날쌔게 오르내려요'],shield:['물방울 방패','스테이지마다 부딪힘을 막아 줘요'],
 magnet:['먹이 당기기','가까운 먹이가 강치에게 와요'],tough:['튼튼한 몸','부딪혀도 기운이 덜 깎여요'],rest:['푹 쉬기','기운을 바로 40 채워요']};
const POWK=['breath','tail','shield','magnet','tough'];
const freshPow=()=>({breath:0,tail:0,shield:0,magnet:0,tough:0});
/* 강치 질주: 90초 동안 얼마나 멀리 가는지 겨룹니다. 길은 늘 같습니다. */
const DASHT=90,DSEED=106,DBASE=150,DMAX=430,PALX=-64;
const SAFE=['P1','P10'];
const FR=[9,10,9,14],FVAL=[12,36,60,110],HDMG=[0,0,0,0,22,22,15,25,0,0,45,35,30,0,0,0,0,0,0,0,22,20],PTS=[10,30,50,80],EGN=[4,8,6,15];
/* 스테이지: 24초마다 하나씩 오르고, 아침→낮→저녁→밤이 돕니다. 여덟 스테이지가 독도 한 바퀴입니다. */
const MODES=['dawn','day','dusk','night'],MODEN={dawn:'아침',day:'낮',dusk:'저녁',night:'밤'};
/* 위협 셋. 범고래는 강치 깊이를 따라오다 돌진하고(깊이를 바꿔 피함), 상어는 깊은 곳을 훑고(위로 피함),
   강치잡이 배는 위에서 그물을 내립니다(잠수해 피함). 셋 다 느낌표로 먼저 알리고, 알린 뒤 닿는 시각은
   화면 너비와 상관없이 같습니다. TC는 돌진을 시작해 강치에 닿기까지, BOATT는 배가 알린 뒤 닿기까지입니다.
   범고래·상어는 놀이를 위한 상상이고, 도감에 사실로 적지 않습니다. */
const TC=0.9,BOATT=2.6,NETD=135,SHRX=25,BAGD=12;
const TNAME=['범고래','상어','그물'],THINT=['범고래다! 깊이를 바꿔 피해요','상어다! 위쪽으로 피해요','강치잡이 배다! 그물이 빈 곳으로 지나가요'],TWARN=['범고래!','상어! 위로','그물! 잠수'];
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
/* 강치 질주 기록은 새 칸에 따로 적습니다. 위의 기록(최고 점수·도감·최고 스테이지)은 건드리지 않습니다.
   ghost는 가장 멀리 간 판의 0.1초마다의 [거리, 깊이]입니다. */
const DKEY='dokdo106.dash.v1';
let dsave={best:0,runs:0,ghost:[]};
function loadDash(){
 try{const o=JSON.parse(localStorage.getItem(DKEY)||'null');if(!o||typeof o!=='object')return;
  const num=v=>(typeof v==='number'&&isFinite(v)&&v>=0)?v:0;
  dsave.best=Math.floor(num(o.best));dsave.runs=Math.floor(num(o.runs));
  if(Array.isArray(o.ghost)&&o.ghost.length<=DASHT*10+10&&o.ghost.every(q=>Array.isArray(q)&&isFinite(q[0])&&isFinite(q[1])))dsave.ghost=o.ghost;
 }catch(e){}
}
function persistDash(){try{localStorage.setItem(DKEY,JSON.stringify(dsave))}catch(e){}}
function snap(){return {best:save.best,cards:save.cards.slice(),counts:Object.assign({},save.counts),sound:save.sound,played:save.played}}

/* ===== 상태 ===== */
const E=[];for(let i=0;i<150;i++)E.push({on:false,t:0,x:0,x0:0,y:0,w:0,h:0,s:0,a:0,b:0,ph:0,p:0,lt:-9});
const PN=80,PT=[];for(let i=0;i<PN;i++)PT.push({on:false,x:0,y:0,vx:0,vy:0,l:0,r:2});let pti=0;
const SB=[];for(let i=0;i<70;i++)SB.push({t:0,x:0,y:0,w:0,h:0,s:0});let sbN=0;
const FT=[];for(let i=0;i<6;i++)FT.push({l:0,x:0,y:0,s:'',bad:0});let fti=0;
function floatT(s,x,y,bad){const f=FT[fti=(fti+1)%FT.length];f.l=1.3;f.x=x;f.y=y;f.s=s;f.bad=bad}
const freshStat=()=>({spawn:[0,0,0],hit:[0,0,0,0],skip:0,bag:0,bagSeen:0,shrimp:0,shrimpSeen:0,found:0,palHit:0,palPass:0,block:0,picks:[],rings:0});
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
 thrC:{},thrK:-1,thrN:0,seen:[0,0,0],stat:freshStat(),flash:0,bnT:0,seedCur:0,
 pow:freshPow(),shd:0,pick:null,pickF:null,sim:false,dash:null,pal:{on:false,y:300,vy:0,away:0,found:false},boss:{n:0,hit:0}
};
G.lw=360;G.lx=100;
const MULT=c=>c<5?1:c<10?2:c<20?3:c<35?4:5;
const RMQ=window.matchMedia?window.matchMedia('(prefers-reduced-motion: reduce)'):{matches:false};

/* ===== 소리 ===== */
let AC=null,master=null,noiseBuf=null,lastSnd={};
function initAudio(){
 try{
  if(save.sound&&window.DokdoLoud)window.DokdoLoud();
  if(AC){if(AC.state!=='running')AC.resume().catch(()=>{});return}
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
  case 'ring':tone(440,990,0.16,0,'sine',0.9);break;
  case 'pop':tone(700+(k||0)*60,900+(k||0)*60,0.05,0,'sine',0.5);break;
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
/* f는 물살이 미는 힘, m은 힘찬 꼬리로 커지는 힘입니다(더 세게 밀고 더 빨리 멈춤). */
function physStep(o,press,dt,surf,f,m){
 if(o.pp&&!press&&o.y>=FLOOR-0.5&&o.y>surf)o.vy=-KICK;
 o.pp=press;
 if(o.y>surf){o.vy+=((press?SINK:-BUOY)*m+f)*dt;o.vy-=o.vy*WDRAG*(8*m-7)*dt;
  /* 수면 근처에서 느리게 오르내릴 때만 감쇠: 손 뗀 뒤 수면에서 계속 튀지 않게(도약 속도 230 이상은 그대로) */
  if(!press&&o.y<surf+40&&Math.abs(o.vy)<230)o.vy-=o.vy*6*dt}
 else o.vy+=(G_AIR+(press?G_PRESS:0))*dt;
 if(o.vy<-VUP)o.vy=-VUP;else if(o.vy>VDN)o.vy=VDN;
 o.y+=o.vy*dt;
 if(o.y>=FLOOR){o.y=FLOOR;if(o.vy>0)o.vy=0}
}
const tailM=()=>1+0.07*G.pow.tail;
function curAt(x){for(let i=0;i<E.length;i++){const e=E[i];if(e.on&&e.t===CUR&&x>=e.x&&x<=e.x+e.w)return e.s*CURF}return 0}
/* 가운데 바위: 위나 아래로 미끄러지고, 앞면에 그대로 부딪히면 true. o는 강치·친구·시험용 몸 어느 것이든 됩니다. */
function shelfHit(o,e,dx){
 if(dx>13||dx+e.w<-13)return false;
 const a=o.y-(e.y-11),b=e.y+e.h+11-o.y;if(a<=0||b<=0)return false;
 if(a<b){o.y-=a;if(o.vy>0)o.vy=0}else{o.y+=b;if(o.vy<0)o.vy=0}
 return Math.min(a,b)>17;
}
const cr=(px,py,r,cx,cy,hw,hh)=>{const dx=Math.max(Math.abs(px-cx)-hw,0),dy=Math.max(Math.abs(py-cy)-hh,0);return dx*dx+dy*dy<r*r};
function hazHit(e,dx,ly,sv){
 switch(e.t){
  case NETT:case NETB:case NETM:return cr(0,ly,13,dx,e.y+e.h/2,10,e.h/2);
  case TRASH:return cr(0,ly,13,dx,sv,13,8);
  case REEF:{const d=ly-e.y;if(d<-13||d>e.h+13)return false;const hw=e.w*0.5*Math.min(1,0.12+Math.max(0,d)/(e.h*0.55));return Math.abs(dx)<hw+9}
 }
 return false;
}
function thrHit(e,dx,ly){
 /* 배의 그물은 w부터 h까지가 비어 있습니다 */
 if(e.t===BOAT)return cr(0,ly,13,dx,SURF+e.w/2-3,48,e.w/2+3)||cr(0,ly,13,dx,SURF-17,56,13)||(e.h<340&&cr(0,ly,13,dx,(SURF+e.h+SEAB)/2,48,(SEAB-SURF-e.h)/2));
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
 P9(rr){const x0=rr(40,80);fishArc(x0,5,56,70,10);put(BIG,x0+rr(360,440),SURF+rr(150,250),46,18,0);for(let i=0;i<5;i++)put(SHR,x0+90+i*46,FLOOR-rr(12,28),0,0,0);return x0+560},
 /* 그물 구멍 둘: 넓은 쪽은 물고기, 좁은 쪽은 큰 독도새우 */
 GATE(rr,v,si,gapPx,k){const X=rr(250,285),gw=Math.max(118,134-2*k),gn=Math.max(86,98-2*k),up=rr(0,1)<0.5,g1=up?gn:gw,g2=up?gw:gn,mid=rr(38,46),free=SEAB-10-SURF-gw-gn-mid,a=SURF+(rr(0,1)<0.5?rr(26,40):rr(free-24,free-4)),c=a+g1+mid,d=c+g2;
  const wy=up?c+g2/2:a+g1/2,ny=up?a+g1/2:c+g2/2;
  put(NETT,X,SURF-8,20,a-SURF+8,0);put(NETM,X,a+g1,20,mid,0);if(d<SEAB-6)put(NETB,X,d,20,SEAB-d,0);
  for(let i=0;i<4;i++)put(FISH,X-220+i*55,(a+c)/2+(wy-(a+c)/2)*i/3,0,0,0);
  put(SHR,X+6,ny,0,0,1);for(let i=0;i<4;i++)put(FISH,X+40+i*50,wy,0,0,0);return X+230},
 /* 두 갈래 길: 위에는 갈매기와 떠다니는 쓰레기, 아래에는 새우와 상어(s=1이면 아직 안 온 상어) */
 FORK(rr,v,si,gapPx,k){const X=rr(210,240),w=v*2.35;put(SHELF,X,SURF+112,w,56,1);
  for(let i=0;i<3;i++)put(FISH,X-170+i*50,SURF+140,0,0,0);
  for(let i=0;i<5;i++)put(FISH,X+50+i*w*0.19,SURF+72,0,0,0);
  /* 물 위 길은 낮은 쓰레기와 솟은 돌을 번갈아 넘습니다 */
  for(let i=0;i<4;i++)if(i%2)put(REEF,X+w*(0.2+0.22*i),SURF+66,54,48,i);else put(TRASH,X+w*(0.2+0.22*i),0,26,16,i);put(GULL,X+w*0.16,SURF-rr(70,86),74,46,3);
  put(SHR,X+w*0.24,SURF+rr(240,300),0,0,1);for(let i=0;i<5;i++)put(SHR,X+w*0.36+i*w*0.13,i%2?SURF+215:FLOOR-16,0,0,0);return X+w+60},
 /* 물살: 미는 쪽 반대로 미리 움직여야 지나갑니다. CUR0은 그물 없이 물살만 있습니다 */
 CURA(rr,v){return GEN.CURR(rr,v,1)},CURB(rr,v){return GEN.CURR(rr,v,0)},
 CURR(rr,v,dn){const w=v*2.3,x0=rr(30,70),X=x0+w*rr(0.58,0.7),y=dn?SURF+80:SURF+272;
  put(CUR,x0,0,w,0,dn?1:-1);for(let i=0;i<7;i++)put(FISH,x0+w*(0.1+0.13*i),SURF+180+(y-SURF-180)*Math.min(1,i/3),0,0,0);
  if(dn)put(NETB,X,SURF+165,20,SEAB-SURF-165,0);else put(NETT,X,SURF-8,20,200,0);return x0+w+40},
 CUR0(rr,v){const dn=rr(0,1)<0.5,w=v*2,x0=rr(30,70);put(CUR,x0,0,w,0,dn?1:-1);for(let i=0;i<7;i++)put(FISH,x0+20+i*w*0.15,SURF+(dn?100:255)+30*Math.sin(i*0.9),0,0,0);return x0+w+30},
 /* 물방울 자국: 커지는 쪽 끝에 친구가, 작아지는 쪽 끝에 비닐봉지와 그물이 있습니다 */
 TRAIL(rr){const up=rr(0,1)<0.5,x0=rr(20,50),q=46,m=SURF+175,yu=SURF+58,yd=SURF+300;
  for(let i=0;i<4;i++)put(BUB,x0+i*q,m,0,0,6);
  for(let j=1;j<=8;j++){const u=j/8,e=Math.min(1,u*1.3);put(BUB,x0+(3+j)*q,m+(yu-m)*e,0,0,up?6+8*u:6-4*u);put(BUB,x0+(3+j)*q,m+(yd-m)*e,0,0,up?6-4*u:6+8*u)}
  const X=x0+12*q;put(PALF,X+30,up?yu:yd,0,0,0);for(let i=0;i<3;i++)put(BAG,X-20+i*34,(up?yd:yu)+(i%2?16:-16),0,0,0);
  if(up)put(NETB,X+96,SURF+170,20,SEAB-SURF-170,0);else put(NETT,X+96,SURF-8,20,188,0);return X+190},
 /* 강치 질주의 지름길 셋. 고리를 지나면 빨라지지만 길이 좁습니다 */
 CAVE(rr){const X=rr(220,250),w=330;put(SHELF,X,SURF+136,w,48,0);put(SHELF,X,SURF+272,w,78,0);
  for(let i=0;i<3;i++)put(FISH,X-170+i*52,SURF+170,0,0,0);for(let i=0;i<3;i++)put(RING,X+50+i*115,SURF+228,0,0,0);for(let i=0;i<4;i++)put(FISH,X+20+i*80,SURF+70,0,0,0);return X+w+40},
 LEAP(rr,v){const r=GEN.P6b(rr,v);let X=0;for(let i=0;i<sbN;i++)if(SB[i].t===REEF)X=SB[i].x;put(RING,X-20,SURF-92,0,0,0);return r},
 LOW(rr){const X=rr(250,280);for(let i=0;i<4;i++)put(FISH,X-200+i*58,SURF+150,0,0,0);put(NETM,X,SURF+112,20,148,0);put(RING,X-34,FLOOR-36,0,0,0);put(RING,X+40,FLOOR-36,0,0,0);for(let i=0;i<4;i++)put(FISH,X-20+i*52,SURF+54,0,0,0);return X+200}
};
/* 스테이지 k의 위협 시간표. 씨앗과 k만으로 정해지므로, 덩어리를 미리 놓을 때도 같은 표를 봅니다.
   상어는 3스테이지의 깊은 길(FORK)에서, 범고래는 4스테이지, 배는 5스테이지에서 처음 만납니다.
   배 세 척(boats)은 그물이 비어 있는 곳 h0~h1이 배마다 다릅니다. */
const THR1=[[],[],[],[ORCA],[BOAT,SHARK],[ORCA,SHARK],[BOAT,ORCA],[ORCA]];
function thrPlan(k){
 const c=G.thrC;if(c[k])return c[k];
 const out=[];
 if(k>=0){
  const lap=lapOf(k),boss=hasRule(k,'boats'),fix=lap<1?THR1[k]:null,n=fix?fix.length:boss?1:(lap<2?3:4)-(hasRule(k,'fork')?1:0);
  const r=mulberry32((G.seedCur^Math.imul(k+1,0x9E3779B1))>>>0),W=Math.max(0.9,1.6-0.04*k),slot=boss?4:15.5/Math.max(1,n);let last=-1;
  const add=(t0,ty,hole,bs)=>{const dur=ty===BOAT?BOATT:W+TC;out.push({t:t0,ty,w:W,end:t0+dur,c0:t0+dur-(bs?1:1.5),c1:t0+dur+(ty===BOAT?0.9:0.7),u:r(),hole:hole||[NETD,999],boss:bs?1:0})};
  for(let i=0;i<n;i++){
   const u=r();let ty=fix?fix[i]:(u<0.4?ORCA:u<0.75?SHARK:BOAT);
   if(!fix&&ty===last)ty=ty===ORCA?SHARK:ty===SHARK?BOAT:ORCA;
   last=ty;const dur=ty===BOAT?BOATT:W+TC;
   add(k*SECT+(boss?1.5:2.5)+slot*i+r()*Math.max(0,slot-dur-1.2),ty);
  }
  if(boss){const gp=Math.max(2.7,3.3-0.2*lap),mid=Math.max(122,150-6*lap),H=[[NETD,999],[100,100+mid],[218,999]];
   if(lap>0)for(let i=2;i>0;i--){const j=Math.floor(r()*(i+1)),q=H[i];H[i]=H[j];H[j]=q}
   for(let i=0;i<3;i++)add(k*SECT+7.6+gp*i,BOAT,H[i],1)}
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
 for(let n=0;n<80&&d>0;n++){const k=Math.floor(t/SECT),tv=spdOf(k);
  v+=(tv-v)*0.3127;if(v*0.25>=d)return t+d/v;d-=v*0.25;t+=0.25}
 return t;
}
function spawnThreat(p,k){
 const g=G,v=Math.max(g.speed,120);
 /* 시간 어림이 빗나가 이미 놓인 장애물과 겹치면 이번 위협은 내보내지 않습니다 */
 if(!p.fork)for(let i=0;i<E.length;i++){const o=E[i],ex=o.on?hazExtent(o):null;if(!ex||ex[1]<g.distance)continue;if(eta(ex[1])>p.c0&&eta(ex[0])<p.c1){g.stat.skip++;return}}
 let e=null;for(let i=0;i<E.length;i++)if(!E[i].on){e=E[i];break}if(!e)return;
 e.on=true;e.t=p.ty;e.a=g.time;e.s=0;e.b=p.w;e.w=0;e.h=0;e.x0=0;e.p=0;e.lt=-9;
 if(p.ty===BOAT){e.ph=40;e.b=0;e.s=2;e.y=SURF;e.w=p.hole[0];e.h=p.hole[1];e.x0=p.boss;e.x=g.distance+(v+40)*BOATT}
 else if(p.ty===ORCA){e.ph=Math.min(330,230+6*k);e.y=clamp(g.y,SURF+16,FLOOR-24);e.x=g.distance+(v+e.ph)*TC}
 else{e.ph=Math.min(280,180+5*k);e.x0=p.fork?1:0;e.w=SURF+(p.fork?222+Math.round(p.u)*76:215+p.u*105);e.y=e.w;e.x=g.distance+(v+e.ph)*TC}
 const j=p.ty-ORCA;g.stat.spawn[j]++;snd('warn');
 if(!g.seen[j]){g.seen[j]=1;notify(p.fork?'깊은 길에 상어가 와요':THINT[j])}
}
function hazExtent(o){switch(o.t){case NETT:case NETB:case NETM:return [o.x-10,o.x+10];case SHELF:return [o.x,o.x+o.w];case TRASH:return [o.x-13,o.x+13];case REEF:return [o.x-o.w/2,o.x+o.w/2]}return null}
function hitsWin(tS,tE){const k0=Math.max(1,Math.floor((tS-1)/SECT)),k1=Math.floor((tE+1)/SECT)+1;for(let k=k0;k<=k1;k++){const end=k*SECT;if(tS-0.8<end&&tE+0.3>end-3)return true}return false}
function spawnSB(origin){
 const g=G;
 for(let i=0;i<sbN;i++){const o=SB[i];let e=null;for(let k=0;k<E.length;k++)if(!E[k].on){e=E[k];break}if(!e)continue;
  e.on=true;e.t=o.t;e.x=e.x0=origin+o.x;e.y=o.y;e.w=o.w;e.h=o.h;e.s=o.s;e.a=g.time;e.b=0;e.p=0;e.lt=-9;e.ph=g.rng()*0.8;
  if(o.t===SHR&&o.s===1)g.stat.shrimpSeen++;
  if(o.t===GULL){e.s=0;e.h=46;e.b=0;e.ph=o.s}}
}
function genChunk(){
 const g=G,rng=g.rng,rr=(a,b)=>a+rng()*(b-a);
 const sa=Math.floor(eta(g.nextX)/SECT),si=sa%8,R=rulesOf(sa),v=spdOf(sa),gapPx=gapOf(sa)*v;
 /* 밤바다에는 한 번의 불빛으로 다 볼 수 있는, 장애물이 한 줄뿐인 덩어리만 씁니다 */
 const dk=R.indexOf('dark')>=0,ok=q=>!dk||(q!=='P7'&&q!=='P8'&&q!=='P3');
 const theme=[].concat(...R.map(r=>RPOOL[r]),sa>7&&dk?['GATE']:[]).filter(ok),rest=(sa<8?REST1[si]:REST2).filter(ok);
 let forceSafe=false;
 for(;;){
  let pool=theme.length&&(!g.lastTheme||rng()<0.7)?theme:rest;
  const th=pool===theme;
  if(forceSafe||g.hazRun>=3)pool=R.indexOf('cur')>=0?['P1','P10','CUR0']:SAFE;
  let kind,tries=0;do{kind=pool[Math.floor(rng()*pool.length)];tries++}while(kind===g.lastKind&&pool.length>1&&tries<6);
  sbN=0;const end=GEN[kind](rr,v,si,gapPx,sa);
  if(sa>=1&&(kind==='P2'||kind==='P10'||kind==='P4')&&rng()<(sa>15?1:0.35)){const n=1+(rng()<0.5?1:0);for(let i=0;i<n;i++)put(SQD,rr(60,Math.max(120,end-40)),SURF+rr(205,330),0,0,0)}
  if(sa>=2&&(kind==='P10'||kind==='P2')){const x=rr(60,Math.max(120,end-160));for(let i=0;i<3;i++)put(SHR,x+i*40,FLOOR-rr(12,28),0,0,0)}
  let firstH=1e9,lastH=-1e9,haz=false;
  for(let i=0;i<sbN;i++){const ex=hazExtent(SB[i]);if(ex){haz=true;if(ex[0]<firstH)firstH=ex[0];if(ex[1]>lastH)lastH=ex[1]}}
  let origin=g.nextX;if(haz)origin=Math.max(origin,g.lastHazX+gapPx-firstH);
  /* 위협이나 스테이지 경계와 겹치면 먼저 뒤로 밀어 보고, 그래도 안 되면 장애물 없는 덩어리로 바꿉니다.
     밤바다에서는 등대 불빛이 장애물을 강치 앞 175쯤에서 비추도록 자리를 맞춥니다. */
  if(haz&&!forceSafe){let ok=false;const o0=origin;
   for(let n=0;n<8&&!ok;n++){origin=o0+n*0.35*v;
    if(dk){const T=beamT(sa),want=215/BEAMU+175/v,tc=eta(origin+firstH)%T;origin+=(((want-tc)%T+T)%T)*v}
    const tS=eta(origin+firstH),tE=eta(origin+lastH);
    ok=tS>=8&&!hitsWin(tS,tE);
    for(let i=0;i<sbN&&ok;i++){const ex=hazExtent(SB[i]);if(ex&&thrBusy(eta(origin+ex[0])-0.15,eta(origin+ex[1])+0.15))ok=false}}
   if(!ok){forceSafe=true;continue}
   if(origin-g.nextX>240){const y=SURF+rr(70,240),n=Math.min(5,Math.floor((origin-g.nextX-60)/56));for(let i=0;i<n;i++)put(FISH,-60-i*56,y+14*Math.sin(i),0,0,0)}
  }
  const L=Math.max(end+40,rr(540,760));
  /* 물고기 떼 사이에 큰 독도새우(기운을 크게 채움)와 비닐봉지(먹으면 기운이 깎임)를 한 마리 자리에 섞습니다.
     장애물이 없는 떼에만, 줄의 양 끝은 빼고, 둘이 붙지 않게 놓습니다. */
  if(!haz&&g.nextX-g.distance+g.time*150>900){const fi=[];for(let i=0;i<sbN;i++)if(SB[i].t===FISH)fi.push(i);
   if(fi.length>=5){let js=-9;
    if(rng()<0.22){js=1+Math.floor(rng()*(fi.length-2));const o=SB[fi[js]];o.t=SHR;o.s=1}
    if(sa>=1&&rng()<Math.min(0.42,0.14+0.03*sa)){const cand=[];for(let j=1;j<fi.length-1;j++)if(Math.abs(j-js)>=2)cand.push(j);
     if(cand.length){SB[fi[cand[Math.floor(rng()*cand.length)]]].t=BAG;g.stat.bagSeen++}}
   }}
  fairCheck(kind,origin,v,haz);spawnSB(origin);
  g.nextX=origin+L;if(haz){g.lastHazX=origin+lastH;g.hazRun++}else g.hazRun=0;
  g.lastKind=kind;g.lastTheme=th&&!forceSafe;return;
 }
}
/* 강치 질주의 길. 강치가 얼마나 빨리 오든 같은 길이 나오도록 시각과 속도를 보지 않습니다. */
const DPOOL=[['P1','P2','P10','P3','LOW'],['P2','P4','P5','CAVE','LOW','P8'],['P4','P6a','LEAP','CAVE','GATE','LOW','P8'],['P7','LEAP','CAVE','GATE','LOW','P6a']];
function genDash(){
 const g=G,rng=g.rng,rr=(a,b)=>a+rng()*(b-a),lv=Math.min(3,Math.floor(g.nextX/5500)),gapPx=[520,470,430,390][lv];
 let pool=DPOOL[lv];if(g.nextX<700||g.hazRun>=4)pool=SAFE;
 let kind,tries=0;do{kind=pool[Math.floor(rng()*pool.length)];tries++}while(kind===g.lastKind&&pool.length>1&&tries<6);
 sbN=0;const end=GEN[kind](rr,270,0,gapPx,lv*4);
 let firstH=1e9,lastH=-1e9,haz=false;
 for(let i=0;i<sbN;i++){const ex=hazExtent(SB[i]);if(ex){haz=true;firstH=Math.min(firstH,ex[0]);lastH=Math.max(lastH,ex[1])}}
 let origin=g.nextX;if(haz)origin=Math.max(origin,g.lastHazX+gapPx-firstH);
 fairCheck(kind,origin,270,haz);spawnSB(origin);
 g.nextX=origin+Math.max(end+20,420);if(haz){g.lastHazX=origin+lastH;g.hazRun++}else g.hazRun=0;g.lastKind=kind;
}
/* 놓은 자리가 지나갈 수 있는지 셉니다. 같은 x에 걸린 그물·바위를 모아 가장 넓은 틈을 봅니다. */
function fairCheck(kind,origin,v,haz){
 const F=G.fair;F.chunks++;F.byKind[kind]=(F.byKind[kind]||0)+1;
 const bad=m=>{F.viol++;if(F.log.length<30)F.log.push(kind+': '+m)};
 if(haz&&G.hazRun>=4)bad('장애물 덩어리 5연속');
 let prevR=G.lastHazX;
 for(let i=0;i<sbN;i++){const o=SB[i],ex=hazExtent(o);if(!ex)continue;
  if(o.t!==TRASH){const seg=[];
   for(let j=0;j<sbN;j++){const q=SB[j],qx=hazExtent(q);if(!qx||q.t===TRASH||qx[1]<ex[0]||qx[0]>ex[1])continue;seg.push([q.y,q.y+q.h])}
   seg.sort((a,b)=>a[0]-b[0]);let top=seg.some(q=>q[0]<SURF)&&o.t!==REEF?SURF:SURF-140,gap=0;
   for(const q of seg){gap=Math.max(gap,q[0]-top);top=Math.max(top,q[1])}gap=Math.max(gap,FLOOR-top);
   if(gap<110)bad('틈 '+Math.round(gap))}
  if(o.t===REEF&&o.y<SURF){const need=1.6*v;if(origin+ex[0]-prevR<Math.min(need,390)-1e-6)bad('솟은 암초 앞 빈 구간 '+Math.round(origin+ex[0]-prevR))}
  if(origin+ex[1]>prevR)prevR=origin+ex[1];
 }
}

/* ===== 시작·끝 ===== */
function resetWorld(){for(const e of E)e.on=false;for(const p of PT)p.on=false;for(const f of FT)f.l=0;sbN=0;G.flash=0}
function startGame(dash){
 const g=G;resetWorld();
 g.pow=freshPow();g.shd=0;g.pick=null;g.lastTheme=false;g.pal.on=false;g.pal.away=0;g.pal.found=false;g.boss={n:0,hit:0};
 g.dash=dash?{v:DBASE,rec:[],ghost:dsave.ghost,best:dsave.best,diff:0}:null;
 g.time=0;g.distance=0;g.speed=0;g.y=300;g.vy=0;g.pp=false;g.energy=70;g.score=0;g.combo=0;g.comboT=0;g.inv=0;
 g.section=1;g.lap=1;g.laps=0;g.mode=MODES[0];g.amp=3;g.d10=0;g.dying=-1;g.apStep=0;g.apPress=false;g.acc=0;g.cd=0;
 g.thrC={};g.thrK=-1;g.thrN=0;g.seen=[0,0,0];g.stat=freshStat();
 g.seedCur=dash?DSEED:g.seed!==null?g.seed:((Date.now()^(Math.random()*1e9))>>>0);g.rng=mulberry32(g.seedCur);
 g.nextX=260;g.lastHazX=-1e9;g.hazRun=0;g.lastKind='';g.runCards=[];g.lm.on=false;g.lmSec=-1;g.wasWater=true;g.apex=SURF;g.minY=999;
 g.fair={chunks:0,viol:0,log:[],byKind:{}};g.firstRun=save.played===0;g.res=null;
 g.state='play';toastQ=[];toastT=0;$('#toast').hidden=true;$('#lmname').hidden=true;
 if(dash){g.mode='day';g.firstRun=false}
 showScreen('','');buildGrad(g.mode);hudInit();
 if(dash){bannerText('강치 질주','90초 동안 멀리 가요');if(!dsave.runs)notify('고리를 지나면 빨라져요')}else showStage(0,false);
 if(document.activeElement&&document.activeElement.blur)document.activeElement.blur();
}
function finishRun(){
 const g=G,sc=Math.floor(g.score);let rec=false;
 if(sc>save.best){save.best=sc;rec=true}
 save.counts.dist+=g.distance-(g.distSaved||0);g.distSaved=0;
 const st=Math.floor(g.time/SECT)+1;g.recS=st>save.counts.bestStage;if(g.recS)save.counts.bestStage=st;
 return rec;
}
/* 강치 질주를 마침. 점수·도감·스테이지 기록은 쓰지 않고 질주 칸에만 적습니다. */
function endDash(){
 const g=G,d=g.dash,m=Math.floor(g.distance/10),old=dsave.best,rec=m>old;
 dsave.runs++;if(rec){dsave.best=m;dsave.ghost=d.rec.slice()}persistDash();
 g.res={dash:true,m,old,best:dsave.best,rec,rings:g.stat.rings};
 g.state='result';snd('chime');showDashResult();
}
function endGame(){
 const g=G;if(g.state!=='play')return;if(g.dash){endDash();return}
 g.energy=0;const rec=finishRun();
 save.played++;unlock('life_seal');checkCards();persist();
 g.res={score:Math.floor(g.score),best:save.best,rec,section:g.section,lap:g.lap,stage:Math.floor(g.time/SECT)+1,laps:g.laps,bestStage:save.counts.bestStage,recS:g.recS,cards:g.runCards.slice()};
 g.state='result';snd('over');showResult();
}
function eat(e){
 const g=G,T=e.t;if(g.dash){dashEat(e);return}g.combo++;g.comboT=2.5;const m=MULT(g.combo);
 const big=T===SHR&&e.s===1,sx=g.lx+(e.x-g.distance);
 g.score+=PTS[T]*m;g.energy=Math.min(100,g.energy+(big?SHRX:EGN[T]*foodOf(Math.floor(g.time/SECT))));
 const c=save.counts;if(T===FISH)c.fish++;else if(T===SQD)c.squid++;else if(T===SHR)c.shrimp++;else c.bigfish++;
 if(big){g.stat.shrimp++;snd('power');emit(sx,e.y,10,220,160);floatT('독도새우! 기운 +'+SHRX,sx,e.y-26,0)}
 else{snd('eat',m-1);emit(sx,e.y,4,160,120)}
 e.on=false;
}
function dashEat(e){
 const g=G,d=g.dash;g.combo++;g.comboT=2.5;
 d.v=Math.min(DMAX,d.v+(e.t===FISH?5:9)+Math.min(g.combo,10)*0.3);
 snd('eat',Math.min(4,Math.floor(g.combo/5)));emit(g.lx+(e.x-g.distance),e.y,4,160,120);e.on=false;
}
function hurt(dmg,hx,hy,t){
 const g=G;if(g.inv>0)return;
 if(g.dash){g.inv=1.2;g.stat.hit[3]++;g.combo=0;g.comboT=0;g.dash.v=Math.max(120,g.dash.v*0.5);g.speed=Math.min(g.speed,150);snd('hit');emit(hx,hy,8,220,120);floatT('느려졌어요',hx+30,hy-30,1);return}
 if(t===BOAT)g.boss.hit++;
 if(g.shd>0&&!g.invc){g.shd--;g.inv=1.2;g.stat.block++;snd('pop',4);emit(hx,hy,12,240,160);floatT('방패가 막았어요!',hx+30,hy-30,0);return}
 dmg=Math.round(dmg*(1-0.17*g.pow.tough)*dmgOf(Math.floor(g.time/SECT)));
 g.inv=1.2;g.stat.hit[t>=ORCA?t-ORCA:3]++;
 if(g.invc)return;   /* 시험용 무적: 맞은 횟수만 세고 기운은 그대로 둡니다 */
 g.energy-=dmg;g.combo=0;g.comboT=0;
 if(t>=ORCA){snd('bite');emit(hx,hy,12,260,160);g.flash=0.3;floatT(TNAME[t-ORCA]+'! 기운 −'+dmg,hx,hy-30,1)}
 else{snd('hit');emit(hx,hy,5,200,100)}
}
/* 친구 강치가 걸리면 잠깐 뒤처졌다가 돌아옵니다. 친구는 다치지 않고, 돕느라 내 기운이 깎입니다. */
function palHit(){
 const g=G,p=g.pal;p.on=false;p.away=4.5;g.stat.palHit++;g.combo=0;
 if(!g.invc)g.energy-=14;snd('bag');floatT('친구가 놀라 뒤처졌어요! 기운 −14',g.lx,p.y-24,1);
}
function palStep(dt){
 const g=G,p=g.pal,k=Math.floor(g.time/SECT),rule=hasRule(k,'pal');
 if(!p.on){if(!rule)return;if(p.away>0){p.away-=dt;return}p.on=true;p.y=Math.max(SURF+14,g.y);floatT('친구가 왔어요!',g.lx,p.y-26,0)}
 const ty=Math.max(SURF+12,g.y),mv=(lapOf(k)>0?190:210)*dt;p.y+=clamp(ty-p.y,-mv,mv);p.vy=0;
 for(let i=0;i<E.length&&p.on;i++){const e=E[i];if(!e.on)continue;const dx=e.x-g.distance-PALX;
  if(e.t===SHELF){if(shelfHit(p,e,dx)&&rule&&!e.p){e.p=1;palHit()}continue}
  if(!rule||dx>95)continue;
  if(isHaz(e.t)&&e.t!==TRASH){if(hazHit(e,dx,p.y,SURF)){palHit();return}
   if(dx<-40&&!e.p){e.p=1;g.stat.palPass++;g.score+=30}}
 }
}
/* 스테이지를 넘길 때 힘 셋 중 하나 고르기 */
function pickOpts(k){
 const g=G,r=mulberry32((g.seedCur^Math.imul(k+7,0x85EBCA6B))>>>0),a=POWK.filter(p=>g.pow[p]<POWMAX),out=[];
 while(out.length<3&&a.length)out.push(a.splice(Math.floor(r()*a.length),1)[0]);
 if(out.length<3)out.push('rest');return out;
}
function takePick(id){
 const g=G,pk=g.pick;if(!pk||pk.opts.indexOf(id)<0)return;
 g.stat.picks.push(id);g.pick=null;
 if(id==='rest')g.energy=Math.min(100,g.energy+40);else g.pow[id]++;
 if(id==='shield')g.shd=g.pow.shield;
 g.inv=Math.max(g.inv,1);snd('power');
 if(g.state==='pick'){g.state='play';g.acc=0;showScreen('','');setHud(true);hudUpdate(true);if(document.activeElement&&document.activeElement.blur)document.activeElement.blur()}
 showStage(pk.k,pk.lap);
}
function openPick(k,lap){
 const g=G;g.pick={k,lap,opts:pickOpts(k)};
 if(g.apOn||g.sim){const o=g.pick.opts;if(g.pickF==='none'){g.pick=null;showStage(k,lap);return}
  takePick(g.pickF&&o.indexOf(g.pickF)>=0?g.pickF:o[k%o.length]);return}
 g.state='pick';g.ptr=0;ptrs.clear();g.kbd=false;showPick();
}
/* 비닐봉지는 다친 것으로 치지 않습니다(깜빡이는 무적 시간 없음). 기운이 조금 깎이고 연속 기록이 끊깁니다. */
function bagHit(e){
 const g=G;e.on=false;if(g.inv>0)return;
 g.stat.bag++;if(g.invc)return;
 const bd=Math.round(BAGD*(1-0.17*g.pow.tough)*dmgOf(Math.floor(g.time/SECT)));
 g.energy-=bd;g.combo=0;g.comboT=0;snd('bag');floatT('비닐봉지! 기운 −'+bd,g.lx+(e.x-g.distance),e.y-26,1);
}

/* ===== 한 걸음 계산 ===== */
function step(dt){
 const g=G;g.time+=dt;g.apStep++;
 const tp=g.time-dt,k1=Math.floor(g.time/SECT),k0=Math.floor(tp/SECT);
 if(g.dying<0&&!g.dash){
  if(k1>k0&&k1>=1){
   if(g.pal.on&&hasRule(k0,'pal')){g.score+=200;g.energy=Math.min(100,g.energy+15);floatT('친구와 함께 왔어요! 기운 +15',g.lx+60,g.y-40,0)}
   if(!hasRule(k1,'pal')&&!hasRule(k1,'trail')){g.pal.on=false}g.pal.away=0;g.boss={n:0,hit:0};
   const idx=(k1-1)%8;g.score+=100;save.counts.secs++;unlock('place_'+(idx+1));snd('chime');
   if(k1%8===0){const ln=k1/8;g.laps=ln;g.score+=500*ln;g.energy=Math.min(100,g.energy+30);save.counts.laps++;if(ln>save.counts.bestLaps)save.counts.bestLaps=ln;notify('한 바퀴 완주 '+ln+'번째');}
   checkCards();g.shd=g.pow.shield;openPick(k1,k1%8===0);
  }
  g.section=k1%8+1;const lp=Math.floor(g.time/LAPT)+1;
  g.lap=lp;const m=MODES[k1%4];if(m!==g.mode){g.mode=m;buildGrad(m)}
  if(g.thrK!==k1){g.thrK=k1;g.thrN=0}
  {const pl=thrPlan(k1);if(g.thrN<pl.length&&g.time>=pl[g.thrN].t)spawnThreat(pl[g.thrN++],k1)}
  if(g.time-k1*SECT>=19&&g.lmSec!==k1){g.lmSec=k1;g.lm.on=true;g.lm.idx=k1%8;g.lm.d0=g.distance;g.lm.t0=g.time;showLmName(k1%8)}
  palStep(dt);
 }
 const si=g.section-1,d=g.dash;
 if(d){d.v+=(DBASE-d.v)*0.045*dt;g.speed+=(d.v-g.speed)*Math.min(1,dt*2.5);
  if(d.rec.length<=g.time*10)d.rec.push([Math.round(g.distance),Math.round(g.y)]);
  const q=ghostAt(g.time);d.diff=q?Math.round((g.distance-q[0])/10):0;
  if(g.time>=DASHT){endDash();return}}
 const tgtSpd=spdOf(k1);
 if(d){}else if(g.dying<0)g.speed+=(tgtSpd-g.speed)*Math.min(1,dt*1.5);else g.speed*=Math.exp(-6*dt);
 g.distance+=g.speed*dt;
 const tAmp=SEAST[si]==='s'?14:3;g.amp+=(tAmp-g.amp)*Math.min(1,dt*1.2);
 const nd=Math.floor(g.distance/10);if(g.dying<0&&!d){g.score+=nd-g.d10}g.d10=nd;
 /* 입력 */
 if(g.apOn){if(g.apStep%12===1)apDecide()}
 const press=g.dying>=0?false:(g.apOn?g.apPress:(g.ptr>0||g.kbd||g.hook));
 /* 강치 */
 const surf=SURF+Math.max(0,g.amp-3)*Math.sin(g.time*2.618-g.lx*0.016);
 physStep(g,press,dt,surf,curAt(g.distance),tailM());
 const water=g.y>surf;
 if(water!==g.wasWater){
  const sp=Math.abs(g.vy);
  if(!water){if(sp>120){emit(g.lx,surf,10,260,200);snd('jump')}g.apex=g.y}
  else{if(sp>120){emit(g.lx,surf,10,260,200);snd('splash')}if(d){if(SURF-g.apex>=90)d.v=Math.min(DMAX,d.v+8)}else if(SURF-g.apex>=120){g.score+=20;save.counts.jump++}g.apex=SURF}
  g.wasWater=water;
 }
 if(!water&&g.y<g.apex)g.apex=g.y;
 if(g.y<g.minY)g.minY=g.y;
 if(!d&&g.y>=FLOOR-0.5)save.counts.seaweed+=dt;
 /* 장애물 만들기 */
 while(g.nextX<g.distance+900)d?genDash():genChunk();
 const dk=!d&&hasRule(k1,'dark'),bx=dk?beamX(g.time,k1):0,mg=g.pow.magnet?42+20*g.pow.magnet:0;
 /* 개체 */
 const xw=g.distance,ly=g.y;
 for(let i=0;i<E.length;i++){
  const e=E[i];if(!e.on)continue;
  if(e.t===BIG)e.x-=120*dt;
  else if(e.t===SQD){const tt=g.time-e.a+e.ph;const n=Math.floor(tt/0.8),f=(tt%0.8)/0.8;e.x=e.x0-(n+Math.min(1,f/0.3))*15}
  else if(e.t===GULL&&e.s===1&&e.b>-20)e.b=Math.max(-20,e.b-80*dt);
  else if(e.t===BOAT)e.x-=e.ph*dt;
  else if(isT(e.t)){
   if(e.s<2){
    /* 알리는 동안은 오른쪽 밖에 머뭅니다. 범고래는 강치 깊이를 따라오다 0.4초 전에 길을 굳힙니다. */
    e.b-=dt;e.x=xw+(Math.max(g.speed,120)+e.ph)*TC;
    if(e.t===ORCA&&e.s===0){const d=clamp(g.y,SURF+16,FLOOR-24)-e.y,mv=260*dt;e.y+=clamp(d,-mv,mv);if(e.b<=0.4){e.s=1;snd('lock')}}
    if(e.b<=0)e.s=2;
   }else{e.x-=e.ph*dt;if(e.t===SHARK)e.y=e.w+30*Math.sin((g.time-e.a)*3.2)}
  }
  const dx=e.x-xw;
  if(dx+(e.t===SHELF||e.t===CUR?e.w:0)<-230){e.on=false;continue}
  if(dk&&Math.abs(dx-bx)<80)e.lt=g.time;
  /* 깊은 길의 상어: 바위가 다가올 때 미리 알려서, 어느 길로 갈지 보고 고르게 합니다 */
  if(e.t===SHELF&&e.s===1&&dx<g.speed*1.5){e.s=0;if(g.dying<0)spawnThreat({ty:SHARK,w:1.4,u:g.rng(),fork:1},k1)}
  if(e.t===BOAT&&e.x0===1&&dx<-62&&!e.p){e.p=1;if(++g.boss.n===3&&!g.boss.hit){g.score+=300;g.energy=Math.min(100,g.energy+20);snd('power');floatT('배 세 척을 모두 지나왔어요!',g.lx+60,ly-36,0)}}
  if(dx>95||g.dying>=0)continue;
  if(mg&&!d&&e.t<BIG&&dx>-30){const ddy=ly-e.y,q=Math.hypot(dx,ddy);if(q<mg&&q>1){e.x-=dx/q*240*dt;e.x0-=dx/q*240*dt;e.y+=ddy/q*240*dt}}
  const t=e.t;
  if(t<=BIG){const rr=FR[t]+13,ddy=e.y-ly;if(dx*dx+ddy*ddy<rr*rr)eat(e)}
  else if(t===GULL){if(e.s===0&&Math.abs(dx)<e.w/2+13&&Math.abs(ly-(e.y+e.b))<e.h/2+13){e.s=1;if(d)d.v=Math.min(DMAX,d.v+8);else{g.score+=40;g.energy=Math.min(100,g.energy+3);save.counts.gull++}snd('eat',3)}}
  else if(t===BAG){const ddy=e.y-ly;if(dx*dx+ddy*ddy<23*23)bagHit(e)}
  else if(t===CUR){}
  else if(t===BUB){const ddy=e.y-ly;if(dx*dx+ddy*ddy<(e.s+15)*(e.s+15)){e.on=false;g.score+=5;g.energy=Math.min(100,g.energy+1);snd('pop',e.s/3)}}
  else if(t===RING){const ddy=e.y-ly;if(dx*dx+ddy*ddy<34*34){e.on=false;g.stat.rings++;if(d)d.v=Math.min(DMAX,d.v+34);snd('ring');emit(g.lx,ly,8,200,120);floatT('빨라졌어요!',g.lx+50,ly-30,0)}}
  else if(t===PALF){const ddy=e.y-ly;if(Math.abs(dx)<34&&Math.abs(ddy)<46){e.on=false;g.stat.found++;g.score+=150;g.energy=Math.min(100,g.energy+18);g.pal.on=true;g.pal.away=0;g.pal.y=e.y;snd('power');floatT('친구를 찾았어요! 기운 +18',g.lx+60,ly-34,0)}}
  else if(t===SHELF){if(shelfHit(g,e,dx))hurt(HDMG[t],g.lx,g.y,t)}
  else if(isT(t)){if(thrHit(e,dx,ly))hurt(HDMG[t],g.lx,ly,t)}
  else{const sv=waveY(g.lx+dx,g.time,g.amp);if(hazHit(e,dx,ly,sv))hurt(HDMG[t],g.lx,ly,t)}
 }
 /* 시간 요소 */
 if(g.comboT>0){g.comboT-=dt;if(g.comboT<=0)g.combo=0}
 if(g.inv>0)g.inv-=dt;
 for(let i=0;i<PN;i++){const p=PT[i];if(!p.on)continue;p.l-=dt;p.vy+=900*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;if(p.l<=0)p.on=false}
 for(let i=0;i<FT.length;i++){const f=FT[i];if(f.l>0){f.l-=dt;f.y-=26*dt}}
 if(g.flash>0)g.flash-=dt;
 if(g.lm.on&&g.lm.d0>=0){const sx=g.lw+150-(g.distance-g.lm.d0)*0.6;if(sx<-170)g.lm.on=false}
 if(!d&&g.apStep%30===0)checkCards();
 /* 기운 */
 if(d)return;
 if(g.dying<0){
  if(!g.invc)g.energy-=drnOf(k1)*(1-0.19*g.pow.breath)*dt;
  if(g.energy<=0){g.energy=0;g.dying=0}
 }else{g.dying+=dt;if(g.dying>=0.8)endGame()}
}

/* 지난 최고 기록 강치가 t초에 있던 자리 */
function ghostAt(t){const a=G.dash&&G.dash.ghost;if(!a||a.length<2)return null;const i=Math.min(a.length-2,Math.floor(t*10)),u=clamp(t*10-i,0,1);return [a[i][0]+(a[i+1][0]-a[i][0])*u,a[i][1]+(a[i+1][1]-a[i][1])*u]}

/* ===== 자동 조종(시험용) ===== */
const APO={y:0,vy:0,pp:false},APT=new Uint8Array(64),APL=[],APV=new Float64Array(32),APP=[],APF={y:0,vy:0},APC=[];
function apDecide(){
 const g=G,v=g.speed,look=(v+125)*1.5+90,tm=tailM(),pal=!g.dash&&g.pal.on&&hasRule(Math.floor(g.time/SECT),'pal');let n=0;APL.length=0;APC.length=0;
 for(let i=0;i<E.length;i++)if(E[i].on&&E[i].t===CUR)APC.push(E[i]);
 const cf=x=>{for(let i=0;i<APC.length;i++)if(x>=APC[i].x&&x<=APC[i].x+APC[i].w)return APC[i].s*CURF;return 0};
 /* 한 번에 60개까지만 살핍니다. 물고기가 많을 때 장애물과 위협이 잘려 나가지 않게 그것부터 담습니다. */
 for(let pass=0;pass<2&&n<60;pass++)for(let i=0;i<E.length;i++){const e=E[i];if(!e.on||e.t===CUR)continue;const hz=isHaz(e.t)||isT(e.t);if(hz!==(pass===0))continue;
  const dx=e.x-g.distance;if(dx+(e.t===SHELF?e.w:0)<-110||dx>look)continue;APL[n++]=e;if(n>=60)break}
 const pa=Math.max(0,g.amp-3);let nc=0,danger=false;
 for(let init=0;init<2;init++)for(let hi=0;hi<=14;hi++){
  const h=hi*0.1;APO.y=g.y;APO.vy=g.vy;APO.pp=g.pp;APF.y=g.pal.y;APT.fill(0);let val=0,dead=false;
  for(let i=0;i<84;i++){
   const tau=i/60,press=init?tau<h:tau>=h;
   const xw=g.distance+v*tau;physStep(APO,press,1/60,SURF+pa*Math.sin((g.time+tau)*2.618-g.lx*0.016),cf(xw),tm);
   if(pal)APF.y+=clamp(Math.max(SURF+12,APO.y)-APF.y,-3.1,3.1);
   let hit=false;
   for(let k=0;k<n;k++){
    const e=APL[k],t=e.t;let dx=e.x-xw;
    if(t===BIG)dx-=120*tau;
    else if(t===BOAT)dx-=e.ph*tau;
    else if(isT(t)){if(e.s<2){if(tau<e.b)continue;dx=(v+e.ph)*(TC-(tau-e.b))}else dx-=e.ph*tau}
    if(t===SHELF){if(shelfHit(APO,e,dx)){val-=2000;hit=true;break}continue}
    if(pal&&isHaz(t)&&t!==TRASH&&!APT[k]&&Math.abs(dx-PALX)<80&&hazHit(e,dx-PALX,APF.y,SURF)){APT[k]=1;val-=1200}
    if(dx>80||dx<-80)continue;
    if(t>=BUB){if(!APT[k]&&Math.abs(APO.y-e.y)<(t===BUB?13:28)&&Math.abs(dx)<(t===BUB?16:24)){APT[k]=1;val+=t===BUB?(e.s>6?18:4):t===PALF?400:220}continue}
    if(t<=BIG){if(APT[k])continue;const rr=FR[t]+13,dy=e.y-APO.y;if(dx*dx+dy*dy<rr*rr){APT[k]=1;val+=(t===SHR&&e.s===1)?260:FVAL[t]}}
    else if(t===BAG){if(!APT[k]){const dy=e.y-APO.y;if(dx*dx+dy*dy<26*26){APT[k]=1;val-=600}}}
    else if(isT(t)){if(t===BOAT?(cr(0,APO.y,13,dx,SURF+e.w/2,58,e.w/2+12)||cr(0,APO.y,13,dx,SURF-17,64,20)||(e.h<340&&cr(0,APO.y,13,dx,(SURF+e.h+SEAB)/2,58,(SEAB-SURF-e.h)/2+12))):cr(0,APO.y,13,dx,t===SHARK?e.w:e.y,48,t===ORCA?20:46)){val-=HDMG[t]*100;hit=true;break}}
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
let gSky=null,gSea=null,gMode='';
function buildGrad(m){
 const p=PALS[m];gMode=m;
 gSky=ctx.createLinearGradient(0,0,0,SURF);gSky.addColorStop(0,p.skyA);gSky.addColorStop(1,p.skyB);
 gSea=ctx.createLinearGradient(0,SURF,0,LHT);gSea.addColorStop(0,p.seaA);gSea.addColorStop(1,p.seaB);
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
function drawBoat(c,x,sv,t,len,low){
 const hw=46;c.save();c.translate(x,SURF);
 c.strokeStyle='rgba(222,230,226,.85)';c.lineWidth=1.4;c.beginPath();
 for(let yy=0;yy<len;yy+=13){const y2=Math.min(len,yy+13);for(let xx=-hw;xx<hw;xx+=23){c.moveTo(xx,yy);c.lineTo(xx+23,y2);c.moveTo(xx+23,yy);c.lineTo(xx,y2)}}
 c.moveTo(-hw,0);c.lineTo(-hw,len);c.moveTo(hw,0);c.lineTo(hw,len);c.moveTo(-hw,len);c.lineTo(hw,len);c.stroke();
 if(low<340){const b=SEAB-SURF;c.beginPath();for(let yy=low;yy<b;yy+=13){const y2=Math.min(b,yy+13);for(let xx=-hw;xx<hw;xx+=23){c.moveTo(xx,yy);c.lineTo(xx+23,y2);c.moveTo(xx+23,yy);c.lineTo(xx,y2)}}
  c.moveTo(-hw,low);c.lineTo(-hw,b);c.moveTo(hw,low);c.lineTo(hw,b);c.moveTo(-hw,low);c.lineTo(hw,low);c.stroke()}
 c.fillStyle=low<340?'#e8593a':'#4c5f66';for(let xx=-hw;xx<=hw;xx+=23){c.beginPath();c.arc(xx,len,3,0,6.2832);if(low<340)c.arc(xx,low,3,0,6.2832);c.fill()}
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
/* 고른 힘이 강치 몸에 보입니다: 목도리(긴 숨), 커진 꼬리(힘찬 꼬리), 물방울(방패), 금빛 수염(먹이 당기기), 큰 몸집과 배 무늬(튼튼한 몸) */
function lionScale(p){return 1+0.07*p.tough+0.02*(p.breath+p.tail+p.shield+p.magnet)}
function drawLionPow(c,x,y,ang,inAir,t,alpha,p,shd){
 const sc=lionScale(p);
 if(p.magnet&&alpha===1){c.save();c.strokeStyle='rgba(255,221,128,.5)';c.lineWidth=2;for(let i=0;i<p.magnet;i++){c.globalAlpha=0.5*(1-((t*0.8+i/p.magnet)%1));c.beginPath();c.arc(x+10,y,62-34*((t*0.8+i/p.magnet)%1),0,6.2832);c.stroke()}c.restore()}
 c.save();c.globalAlpha=alpha;c.translate(x,y);c.rotate(ang);c.scale(sc,sc);
 if(p.tail){const k=1+0.3*p.tail,w=Math.sin(t*9)*5;c.fillStyle='#2f9fb0';
  c.beginPath();c.moveTo(-22,-1);c.quadraticCurveTo(-30*k,-10+w,-38*k,-9*k+w);c.quadraticCurveTo(-32*k,2+w*.4,-23,2);c.closePath();c.fill();
  c.beginPath();c.moveTo(-22,1);c.quadraticCurveTo(-30*k,8+w,-37*k,11*k+w);c.quadraticCurveTo(-30*k,8+w*.4,-22,5);c.closePath();c.fill();
  c.strokeStyle='rgba(230,246,248,.75)';c.lineWidth=2;c.lineCap='round';c.beginPath();for(let i=0;i<p.tail;i++){const yy=(i-(p.tail-1)/2)*9;c.moveTo(-48*k,yy+w);c.lineTo(-62*k-6*Math.sin(t*14+i),yy+w)}c.stroke()}
 c.restore();
 drawLion(c,x,y,ang,inAir,t,alpha,sc);
 c.save();c.globalAlpha=alpha;c.translate(x,y);c.rotate(ang);c.scale(sc,sc);c.lineCap='round';
 if(p.tough){c.fillStyle='#e4c74e';for(let i=0;i<p.tough;i++){const q=-8+i*9;c.beginPath();c.moveTo(q,-4);c.lineTo(q+3.4,1);c.lineTo(q,6);c.lineTo(q-3.4,1);c.closePath();c.fill()}}
 if(p.breath){c.strokeStyle='#8fd6ff';c.lineWidth=4;c.beginPath();c.moveTo(14,-14);c.quadraticCurveTo(19,-5,17,4);c.stroke();
  c.lineWidth=3.4;c.beginPath();for(let i=0;i<p.breath;i++){const w=Math.sin(t*7+i)*3;c.moveTo(14,-12+i*3);c.quadraticCurveTo(4,-17+i*4+w,-6-i*5,-15+i*5+w)}c.stroke()}
 if(p.magnet){c.strokeStyle='#ffd766';c.lineWidth=1.2+0.5*p.magnet;c.beginPath();c.moveTo(30,-3.5);c.lineTo(40,-3);c.moveTo(29.5,-2.6);c.lineTo(39,2);c.moveTo(29,-2);c.lineTo(35.5,6);c.stroke()}
 c.restore();
 if(shd){c.save();c.globalAlpha=alpha*0.9;c.strokeStyle='rgba(205,240,255,.95)';c.fillStyle='rgba(190,235,255,.13)';c.lineWidth=2.4;c.beginPath();c.ellipse(x,y,46*sc,29*sc,ang,0,6.2832);c.fill();c.stroke();
  /* 더 막을 수 있는 만큼 작은 물방울이 둘레에 붙습니다 */
  for(let i=1;i<shd;i++){const q=t*0.9+i*3.1416,u=Math.cos(q)*46*sc,w=Math.sin(q)*29*sc;drawBub(c,x+u*Math.cos(ang)-w*Math.sin(ang),y+u*Math.sin(ang)+w*Math.cos(ang),8)}c.restore()}
}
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

/* 어둠: 강치 둘레와 등대 불빛이 지나가는 곳만 보입니다. 반 크기 캔버스에 그려 얹습니다. */
const dk=document.createElement('canvas'),dc=dk.getContext('2d');dk.width=340;dk.height=560;
function beamPath(c,bx,y0){c.beginPath();c.moveTo(bx-46,y0);c.lineTo(bx+46,y0);c.lineTo(bx+84,LHT+20);c.lineTo(bx-84,LHT+20);c.closePath()}
function drawDark(lw,lx,ly,y0,Y1,bx,a,pal){
 const k=0.5,H=Y1-y0;dc.setTransform(1,0,0,1,0,0);dc.globalCompositeOperation='source-over';dc.clearRect(0,0,dk.width,dk.height);
 if(dk.width<lw*k+2)dk.width=Math.ceil(lw*k+2);if(dk.height<H*k+2)dk.height=Math.ceil(H*k+2);
 dc.setTransform(k,0,0,k,0,-y0*k);dc.fillStyle='rgba(2,9,15,.965)';dc.fillRect(-4,y0-4,lw+8,H+8);
 dc.globalCompositeOperation='destination-out';
 const hole=(x,y,r)=>{const q=dc.createRadialGradient(x,y,r*0.35,x,y,r);q.addColorStop(0,'rgba(0,0,0,1)');q.addColorStop(1,'rgba(0,0,0,0)');dc.fillStyle=q;dc.fillRect(x-r,y-r,r*2,r*2)};
 hole(lx+10,ly,92);if(pal)hole(lx+PALX,pal.y,50);
 const q=dc.createLinearGradient(bx-90,0,bx+90,0);q.addColorStop(0,'rgba(0,0,0,0)');q.addColorStop(.28,'rgba(0,0,0,.97)');q.addColorStop(.72,'rgba(0,0,0,.97)');q.addColorStop(1,'rgba(0,0,0,0)');
 dc.fillStyle=q;beamPath(dc,bx,y0);dc.fill();
 ctx.globalAlpha=a;ctx.drawImage(dk,0,0,lw*k,H*k,0,y0,lw,H);
 ctx.fillStyle='rgba(255,236,170,.13)';beamPath(ctx,bx,y0);ctx.fill();ctx.globalAlpha=1;
}
function drawShelf(c,e,sx,pal){
 const a=e.y,b=e.y+e.h,w=e.w;c.fillStyle=pal.rd;c.beginPath();c.moveTo(sx-6,(a+b)/2);c.quadraticCurveTo(sx,a+2,sx+22,a);
 for(let x=40;x<w-20;x+=38)c.lineTo(sx+x,a+3*Math.sin(x*1.7));c.quadraticCurveTo(sx+w,a+2,sx+w+6,(a+b)/2);
 if(b>=SEAB-4){c.lineTo(sx+w+6,b);c.lineTo(sx-6,b)}else{c.quadraticCurveTo(sx+w,b-2,sx+w-22,b);for(let x=w-40;x>20;x-=38)c.lineTo(sx+x,b-3*Math.sin(x*1.3));c.quadraticCurveTo(sx,b-2,sx-6,(a+b)/2)}c.closePath();c.fill();
 c.strokeStyle=pal.rl;c.lineWidth=5;c.lineCap='round';c.beginPath();c.moveTo(sx+18,a+4);for(let x=40;x<w-20;x+=38)c.lineTo(sx+x,a+4+3*Math.sin(x*1.7));c.stroke();
 c.strokeStyle='#5f8a78';c.lineWidth=3;c.beginPath();for(let x=30;x<w-16;x+=46){c.moveTo(sx+x,a+2);c.lineTo(sx+x+4,a-7)}c.stroke();
}
/* 물살: 미는 쪽으로 흐르는 줄과 화살표 */
function drawCur(c,e,sx,t,lw){
 const x0=Math.max(-4,sx),x1=Math.min(lw+4,sx+e.w);if(x1<=x0)return;const y0=SURF+16,H=FLOOR-y0;
 c.fillStyle=e.s>0?'rgba(70,40,140,.20)':'rgba(160,240,220,.17)';c.fillRect(x0,SURF+5,x1-x0,SEAB-SURF-8);
 c.strokeStyle=e.s>0?'rgba(214,204,255,.75)':'rgba(214,255,240,.8)';c.lineWidth=3;c.lineCap='round';c.lineJoin='round';c.beginPath();
 for(let i=0,n=Math.floor(e.w/46);i<n;i++){const x=sx+24+i*46;if(x<-8||x>lw+8)continue;
  for(let j=0;j<2;j++){const q=((t*130+i*97+j*H/2)%H),y=e.s>0?y0+q:y0+H-q,d=e.s;c.moveTo(x,y-15*d);c.lineTo(x,y+9*d);c.moveTo(x-7,y+2*d);c.lineTo(x,y+9*d);c.lineTo(x+7,y+2*d)}}
 c.stroke();
}
function drawBub(c,x,y,r){c.fillStyle='rgba(200,238,255,.28)';c.strokeStyle='rgba(226,247,255,.95)';c.lineWidth=1.8;c.beginPath();c.arc(x,y,r,0,6.2832);c.fill();c.stroke();c.fillStyle='rgba(255,255,255,.9)';c.beginPath();c.arc(x-r*.35,y-r*.35,Math.max(1,r*.2),0,6.2832);c.fill()}
function drawPal(c,x,y,ang,t){c.save();c.globalAlpha=1;drawLion(c,x,y,ang,false,t+0.4,1,0.78);c.fillStyle='#f4a6b8';c.translate(x,y);c.rotate(ang);c.beginPath();c.arc(12,-13,3.2,0,6.2832);c.arc(18,-14,3.2,0,6.2832);c.fill();c.fillStyle='#fff';c.beginPath();c.arc(15,-13.4,1.8,0,6.2832);c.fill();c.restore()}
function drawEnt(e,sx,t,amp,pal){
 switch(e.t){
  case FISH:drawFish(ctx,sx,e.y+Math.sin(t*3+e.x*0.07)*3,1.4,1);break;
  case SQD:drawSquid(ctx,sx,e.y,1.15,t);break;
  case SHR:if(e.s===1){ctx.fillStyle='rgba(255,221,128,.32)';ctx.beginPath();ctx.arc(sx,e.y,19+2*Math.sin(t*6),0,6.2832);ctx.fill();drawShrimp(ctx,sx,e.y,2.1)}else drawShrimp(ctx,sx,e.y,1.3);break;
  case BAG:drawBag(ctx,sx,e.y,t);break;
  case ORCA:drawOrca(ctx,sx,e.y,t);break;
  case SHARK:drawShark(ctx,sx,e.y,t);break;
  case BOAT:drawBoat(ctx,sx,waveY(sx,t,amp),t,e.w*clamp((t-e.a)/1.6,0.2,1),e.h);break;
  case BIG:drawBig(ctx,sx,e.y,1.1,-1);break;
  case NETT:drawNet(ctx,sx,e.y,e.y+e.h,t,true);ctx.fillStyle='#e8593a';ctx.beginPath();ctx.arc(sx-10,e.y+1,4.5,0,6.2832);ctx.arc(sx+10,e.y+1,4.5,0,6.2832);ctx.fill();break;
  case NETB:drawNet(ctx,sx,e.y,e.y+e.h,t,false);ctx.fillStyle=pal.rd;ctx.beginPath();ctx.ellipse(sx,SEAB-2,22,10,0,0,6.2832);ctx.fill();break;
  case TRASH:drawTrash(ctx,sx,waveY(sx,t,amp),e.s,t);break;
  case REEF:drawReef(ctx,e,sx,pal,waveY(sx,t,amp));break;
  case GULL:drawFlock(ctx,sx,e.y+e.b,e.ph,t);break;
  case NETM:drawNet(ctx,sx,e.y,e.y+e.h,t,true);ctx.fillStyle='#e8593a';ctx.beginPath();ctx.arc(sx,e.y+1,4.5,0,6.2832);ctx.arc(sx,e.y+e.h-1,4.5,0,6.2832);ctx.fill();break;
  case SHELF:drawShelf(ctx,e,sx,pal);break;
  case CUR:drawCur(ctx,e,sx,t,M.lw);break;
  case BUB:drawBub(ctx,sx,e.y+Math.sin(t*3+e.x*0.05)*2,e.s);break;
  case PALF:drawPal(ctx,sx,e.y+Math.sin(t*2)*4,-0.1,t);break;
  case RING:{const w=1+0.06*Math.sin(t*8);ctx.strokeStyle='#ffe07a';ctx.lineWidth=5;ctx.beginPath();ctx.ellipse(sx,e.y,13*w,31*w,0,0,6.2832);ctx.stroke();ctx.strokeStyle='rgba(255,255,255,.85)';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(sx-10,e.y-7);ctx.lineTo(sx-2,e.y);ctx.lineTo(sx-10,e.y+7);ctx.moveTo(sx,e.y-7);ctx.lineTo(sx+8,e.y);ctx.lineTo(sx,e.y+7);ctx.stroke();break}
 }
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
 const kk=Math.floor(g.time/SECT),lt0=g.time%SECT,dark=!decor&&!g.dash&&hasRule(kk,'dark')?clamp(Math.min((lt0+0.2)/1.2,(SECT-lt0)/0.8),0,1):0,bx=dark>0?lx+beamX(g.time,kk):0;
 let ly=g.y,ang=0,air=false;
 if(decor){ly=SURF+10+Math.sin(g.dT*2)*5;ang=-0.06+Math.sin(g.dT*2)*0.08}
 else{ang=clamp(Math.atan2(g.vy,Math.max(60,g.speed)),-0.8,0.8);air=g.y<waveY(lx,t,amp)-2}
 if(!decor){
  for(let i=0;i<E.length;i++){const e=E[i];if(!e.on)continue;const sx=lx+e.x-dist;if(sx+(e.t===SHELF||e.t===CUR?e.w:0)<-100||sx>lw+100)continue;if(dark>0&&isT(e.t))continue;
   drawEnt(e,sx,t,amp,pal);
  }
 }
 let alpha=1;if(!decor&&g.inv>0)alpha=(Math.floor(g.inv*10)%2)?0.4:1;
 if(!decor&&g.pal.on)drawPal(ctx,lx+PALX,g.pal.y,ang*0.5,t);
 if(!decor&&g.dash){const q=ghostAt(g.time);if(q){const gx=lx+q[0]-dist;if(gx>-50&&gx<lw+50)drawLion(ctx,gx,q[1],0,q[1]<SURF,t,0.38,1)}}
 if(decor)drawLion(ctx,lx,ly,ang,air,t,alpha,1);else drawLionPow(ctx,lx,ly,ang,air,t,alpha,g.pow,g.shd);
 ctx.fillStyle='#f6f4ee';
 for(let i=0;i<PN;i++){const p=PT[i];if(!p.on)continue;ctx.globalAlpha=clamp(p.l/0.4,0,1);ctx.beginPath();ctx.arc(p.x,p.y,p.r,0,6.2832);ctx.fill()}
 ctx.globalAlpha=1;
 /* 밤바다의 어둠. 위협과 방금 불빛이 지나간 것은 어둠 위에 다시 그립니다 */
 if(dark>0){drawDark(lw,lx,ly,y0,Y1,bx,dark,g.pal.on?g.pal:null);
  for(let i=0;i<E.length;i++){const e=E[i];if(!e.on)continue;const th=isT(e.t),q=th?1:isHaz(e.t)||e.t===PALF||e.t===BUB?clamp(1-(t-e.lt-0.1)/0.7,0,1):0,sx=lx+e.x-dist;if(q<=0||sx<-100||sx>lw+100)continue;
   ctx.globalAlpha=th?1:q*dark*0.85;drawEnt(e,sx,t,amp,pal);ctx.globalAlpha=1}}
 /* 밤 등대 불빛 */
 if(g.mode==='night'&&!decor&&!dark){const ph=(g.time%6)/6,bx=-120+ph*(lw+300);ctx.fillStyle='rgba(246,244,238,.09)';ctx.beginPath();ctx.moveTo(bx,y0);ctx.lineTo(bx+70,y0);ctx.lineTo(bx+170,SEAB);ctx.lineTo(bx+60,SEAB);ctx.closePath();ctx.fill()}
 /* 위협 알림과 떠오르는 글은 어둠에 가리지 않게 맨 위에 그립니다 */
 if(!decor){
  for(let i=0;i<E.length;i++){const e=E[i];if(!e.on||!isT(e.t))continue;const sx=lx+e.x-dist,j=e.t-ORCA;
   if(e.t===BOAT){if(sx>lw-20){const m=e.h<340;drawWarn(ctx,lw,m?SURF+(e.w+e.h)/2:e.w>180?SURF+e.w+50:SURF+34,m?'그물! 가운데로':e.w>180?'그물! 바닥으로':TWARN[j],sx<lw+150,t)}}
   else if(e.s<2||sx>lw+34){if(e.t===ORCA&&e.s>=1){ctx.fillStyle='rgba(232,89,58,.22)';ctx.fillRect(lx-24,e.y-15,lw-lx+24,30)}drawWarn(ctx,lw,e.t===SHARK?e.w:e.y,e.t===SHARK&&e.x0===1&&e.w<SURF+260?'상어! 아래로':TWARN[j],e.s>=1,t)}}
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
const ADV='<a class="btn" href="./games.html" data-testid="adventure">어드벤처로 가기</a>';
const mark=()=>{if(window.DokdoTapGuard)window.DokdoTapGuard.mark(450)};
function showTitle(){
 G.state='title';
 showScreen('<div class="panel" role="dialog" aria-label="시작 화면"><h1>돌아온 강치</h1><p class="sub">독도 한 바퀴</p>'+
  '<button class="btn pri big" type="button" data-act="start" data-testid="start" data-focus>시작</button>'+
  '<button class="btn dash" type="button" data-act="dash" data-testid="dash">강치 질주 <span class="cnt">90초'+(dsave.best?' · 최고 '+fmt(dsave.best)+'m':'')+'</span></button>'+
  '<div class="row2"><button class="btn" type="button" data-act="book" data-testid="open-book">도감 <span class="cnt">'+save.cards.length+'/'+CARDS.length+'</span></button>'+soundBtn()+'</div>'+ADV+
  '<p class="best">최고 점수 <b>'+fmt(save.best)+'</b>'+(save.counts.bestStage?' · 최고 스테이지 <b>'+save.counts.bestStage+'</b>':'')+'</p><p class="hintline">누르면 잠수, 떼면 솟구쳐요</p></div>','');
 setHud(false);
}
function showPause(){
 const pw=POWK.filter(p=>G.pow[p]).map(p=>POW[p][0]+' '+G.pow[p]).join(' · '),R=G.dash?[]:rulesOf(Math.floor(G.time/SECT));
 showScreen('<div class="panel" role="dialog" aria-label="일시정지"><h2>잠깐 쉬어요</h2>'+(R.length?'<p>'+R.map(r=>RTELL[r]).join('<br>')+'</p>':'')+(pw?'<p>지금 힘: <b>'+pw+'</b></p>':'')+
  '<button class="btn pri big" type="button" data-act="resume" data-testid="resume" data-focus>계속</button>'+
  '<div class="row2"><button class="btn" type="button" data-act="home" data-testid="home">처음으로</button>'+soundBtn()+'</div>'+ADV+'</div>','scrim');
}
/* 힘 고르기. 아이콘은 그 힘을 얻은 강치 모습 그대로입니다 */
function showPick(){
 const pk=G.pick,R=rulesOf(pk.k);setHud(false);mark();
 showScreen('<div class="panel pick" role="dialog" aria-label="힘 고르기"><h2>힘을 하나 골라요</h2>'+
  pk.opts.map((id,i)=>'<button class="pow" type="button" data-act="pick" data-id="'+id+'" data-testid="pick-'+i+'"><canvas width="200" height="136" data-pow="'+id+'" aria-hidden="true"></canvas><span><b>'+POW[id][0]+(G.pow[id]?' '+(G.pow[id]+1)+'단계':'')+'</b><br>'+POW[id][1]+'</span></button>').join('')+
  '<div class="next" data-testid="next-rule"><b>스테이지 '+(pk.k+1)+' · '+R.map(r=>RNAME[r]).join(', ')+'</b><br>'+(pk.k<8?RTELL[R[0]]+(pk.k===2?' 상어와 범고래는 놀이를 위한 상상이에요.':''):'두 가지가 함께 나와요.')+'</div></div>','scrim');
 scr.querySelectorAll('canvas[data-pow]').forEach(cn=>{const c=cn.getContext('2d'),id=cn.dataset.pow,p=freshPow();if(id!=='rest')p[id]=G.pow[id]+1;
  c.fillStyle='#1f6f8b';c.fillRect(0,0,200,136);c.scale(1.7,1.7);if(id==='rest'){drawShrimp(c,92,24,1.6);drawFish(c,26,62,1.4,1)}drawLionPow(c,62,41,0,false,0.5,1,p,p.shield)});
}
function showCount(n){showScreen('<div class="count" role="status" aria-live="assertive">'+n+'</div>','scrim')}
function showDashResult(){
 const r=G.res;setHud(false);mark();
 showScreen('<div class="panel res" role="dialog" aria-label="강치 질주 결과"><h2>90초 질주 끝!</h2><div class="mid"><div><span class="best">달린 거리</span><div class="bigscore" data-testid="dash-score">'+fmt(r.m)+'m</div></div>'+
  '<p data-testid="dash-best">'+(r.rec?(r.old?'지난 기록보다 '+fmt(r.m-r.old)+'m 더 갔어요!':'첫 기록이에요! 다음 판에는 이번 기록의 강치가 옆에서 같이 달려요.'):'최고 기록 '+fmt(r.best)+'m까지 '+fmt(r.best-r.m)+'m 남았어요')+'</p><p>빠른 고리 <b class="num">'+r.rings+'</b>개를 지났어요. 물고기를 이어서 먹어도 빨라져요.</p></div>'+
  '<div class="acts"><button class="btn pri big" type="button" data-act="dash" data-testid="retry" data-focus>한 번 더</button><button class="btn" type="button" data-act="home" data-testid="home">처음으로</button>'+ADV+'</div></div>','scrim');
}
function showResult(){
 const r=G.res;setHud(false);mark();
 let mid='';
 if(r.cards.length){mid='<h3>이번 판에 열린 카드</h3><ul class="chips">'+r.cards.map(id=>'<li><button class="btn" type="button" data-act="card" data-id="'+id+'" data-testid="card-'+id+'">'+esc(CBY[id].title)+'</button></li>').join('')+'</ul>'}
 else{let best=null,br=-1;for(const id of CARDS.map(c=>c.id)){if(has(id))continue;const m=/^place_/.test(id);let ratio=m?0:0;if(COND[id]){const p=COND[id].p();ratio=p[0]/p[1]}if(ratio>br){br=ratio;best=id}}
  mid='<h3>이번 판에 새로 열린 카드는 없어요</h3>'+(best?'<p>다음 목표: '+esc(condText(best))+'</p>':'')}
 showScreen('<div class="panel res" role="dialog" aria-label="결과"><h2>여기까지예요</h2><div class="mid"><div><span class="best">점수</span><div class="bigscore" data-testid="result-score">'+fmt(r.score)+'</div></div>'+
  '<p>최고 점수 <b class="num">'+fmt(r.best)+'</b>'+(r.rec?' · 새 기록이에요':r.best>r.score?' · '+fmt(r.best-r.score)+'점 남았어요':'')+'</p><p data-testid="result-stage">지나온 길: 스테이지 <b class="num">'+r.stage+'</b>까지'+(r.laps?' · 독도 '+r.laps+'바퀴 완주':'')+'</p><p>최고 스테이지 <b class="num">'+r.bestStage+'</b>'+(r.recS?' · 새 기록이에요':'')+'</p>'+mid+'</div>'+
  '<div class="acts"><button class="btn pri big" type="button" data-act="retry" data-testid="retry" data-focus>다시 하기</button>'+
  '<div class="row2"><button class="btn" type="button" data-act="book" data-testid="open-book">도감 <span class="cnt">'+save.cards.length+'/'+CARDS.length+'</span></button><button class="btn" type="button" data-act="home" data-testid="home">처음으로</button></div>'+ADV+'</div></div>','scrim');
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
 const ds=!!G.dash;$('#enl').textContent=ds?'남은 시간':'기운';$('#scl').textContent=ds?'거리(m)':'점수';$('#dots').hidden=ds;
 const d=$('#dots');if(!d.firstChild){for(let i=0;i<8;i++){d.appendChild(document.createElement('b'))}}
 setHud(true);hudUpdate(true);
}
function setHud(on){$('#hud').hidden=!on;if(!on){$('#hint').hidden=true;$('#lmname').hidden=true;$('#stagebn').hidden=true;G.bnT=0}}
/* 스테이지가 바뀔 때 가운데에 잠깐 띄우는 알림 */
function showStage(k,lapDone){
 const m=MODEN[MODES[k%4]],ru=rulesOf(k).map(r=>RNAME[r]).join(', ');
 bannerText(lapDone?'독도 한 바퀴 완주!':'스테이지 '+(k+1),lapDone?'스테이지 '+(k+1)+' · '+ru:(k?m+' · '+ru:m+' · 물고기를 따라가요'));
}
function bannerText(a,b){
 const el=$('#stagebn');$('#stn').textContent=a;$('#sts').textContent=b;
 el.hidden=true;void el.offsetWidth;el.hidden=false;G.bnT=2.2;
}
let hudCache={};
function secLabel(){const g=G;if(g.dash)return '강치 질주';return '스테이지 '+(Math.floor(g.time/SECT)+1)+' · '+MODEN[g.mode]}
function hudUpdate(force){
 const g=G,d=g.dash,en=d?Math.max(0,Math.ceil(DASHT-g.time)):Math.max(0,Math.ceil(g.energy)),sc=d?Math.floor(g.distance/10):Math.floor(g.score),cb=d&&d.ghost.length>1?(d.diff>=0?'지난 기록 +':'지난 기록 −')+Math.abs(d.diff):g.combo>=2?('연속 '+g.combo+(MULT(g.combo)>1?' ×'+MULT(g.combo):'')):'';
 const c=hudCache;
 if(force||c.en!==en){c.en=en;$('#en').textContent=en;$('#enf').style.width=(d?en/DASHT*100:clamp(g.energy,0,100))+'%';$('#bar').classList.toggle('low',d?en<=10:g.energy<20)}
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
  case 'dash':initAudio();if(G.state==='title'||G.state==='result')startGame(true);break;
  case 'pick':if(G.state==='pick')takePick(el.dataset.id);break;
  case 'retry':initAudio();if(G.state==='result')startGame();break;
  case 'book':openBook(G.state==='result'?'result':'title');break;
  case 'closebook':closeBook();break;
  case 'tab':G.bookTab=el.dataset.tab;G.detail=null;showBook();{const t=scr.querySelector('.tab[aria-selected="true"]');if(t)t.focus({preventScroll:true})}break;
  case 'card':G.detail=el.dataset.id;if(G.state!=='book')openBook('result',el.dataset.id);else showBook();break;
  case 'backlist':G.detail=null;showBook();break;
  case 'sound':save.sound=!save.sound;persist();if(save.sound)initAudio();else if(window.DokdoLoud)window.DokdoLoud.stop();
   if(G.state==='pause')showPause();else showTitle();{const b=scr.querySelector('[data-act="sound"]');if(b)b.focus({preventScroll:true})}break;
  case 'pause':pauseGame();break;
  case 'resume':resumeGame();break;
  case 'home':goHome();break;
 }
}
function pauseGame(){if(G.state!=='play')return;G.state='pause';G.ptr=0;G.kbd=false;persist();showPause()}
function resumeGame(){if(G.state!=='pause'||G.cd>0)return;G.cd=3;showCount(3)}
function goHome(){
 if(G.state==='pause'&&!G.dash){finishRun();persist()}
 G.dash=null;G.pow=freshPow();G.shd=0;G.pal.on=false;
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
  if(G.state==='title'){e.preventDefault();act('start')}else if(G.state==='result'){e.preventDefault();act(G.res&&G.res.dash?'dash':'retry')}}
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
 ents:{get:()=>E.filter(e=>e.on).map(e=>({t:e.t,dx:Math.round(e.x-G.distance),y:Math.round(e.y),w:e.w,h:e.h,s:e.s,v:e.x-G.distance<75||G.time-e.lt<0.6||isT(e.t)||!!G.dash||!hasRule(Math.floor(G.time/SECT),'dark')}))},speed:{get:()=>G.speed},
 fair:{get:()=>({chunks:G.fair.chunks,violations:G.fair.viol,log:G.fair.log.slice(),byKind:Object.assign({},G.fair.byKind)})},
 save:{get:()=>snap()},
 powers:{get:()=>Object.assign({},G.pow)},shield:{get:()=>G.shd},options:{get:()=>G.pick?G.pick.opts.slice():null},pal:{get:()=>({on:G.pal.on,y:G.pal.y})},boss:{get:()=>Object.assign({},G.boss)},
 dash:{get:()=>G.dash?{v:G.dash.v,diff:G.dash.diff,ghost:G.dash.ghost.length}:null},dashSave:{get:()=>JSON.parse(JSON.stringify(dsave))}
});
api.plan=k=>thrPlan(k).map(p=>({t:p.t,type:TNAME[p.ty-ORCA],warn:p.w,end:p.end,hole:p.ty===BOAT?p.hole:null}));
api.rules=k=>rulesOf(k).slice();api.speedOf=spdOf;api.drainOf=drnOf;
/* 시험용: 고를 힘을 정해 두기('none'이면 고르지 않음), 질주 시작, n스테이지부터 시작(지나온 스테이지만큼 힘을 가짐) */
api.setPick=id=>{G.pickF=id||null};api.startDash=()=>startGame(true);
api.startAt=n=>{startGame();const k=Math.max(0,n-1);G.time=k*SECT;G.section=k%8+1;G.lap=lapOf(k)+1;G.speed=k?spdOf(k-1):0;G.thrK=-1;G.mode=MODES[k%4];buildGrad(G.mode);
 if(G.pickF!=='none')for(let i=1;i<=k;i++){const o=pickOpts(i),id=G.pickF&&o.indexOf(G.pickF)>=0?G.pickF:o[i%o.length];if(id!=='rest')G.pow[id]++}
 G.shd=G.pow.shield;showStage(k,false)};
api.setSeed=n=>{G.seed=(n===null||n===undefined)?null:(n>>>0)};
api.setTimeScale=k=>{G.timeScale=clamp(+k||1,1,20)};
api.autoplay=on=>{G.apOn=!!on;G.apStep=0};
api.setInvincible=on=>{G.invc=!!on};
api.setEnergy=n=>{G.energy=clamp(+n||0,1,100)};
api.press=()=>{G.hook=true};api.release=()=>{G.hook=false};
/* 시험으로 시간을 돌릴 때는 힘 고르기 화면에서 멈추지 않고 저절로 고릅니다 */
api.simulate=sec=>{if(G.state!=='play')return;const n=Math.round(sec/DT);G.sim=true;for(let i=0;i<n&&G.state==='play';i++)step(DT);G.sim=false;hudUpdate(true)};
api.end=()=>{if(G.state==='play'){G.energy=0;endGame()}};
api.unlockAll=()=>{CARDS.forEach(c=>{if(!has(c.id))save.cards.push(c.id)});persist();if(G.state==='book')showBook();else if(G.state==='title')showTitle()};
api.resetSave=()=>{save=freshSave();persist();if(G.state==='title')showTitle();else if(G.state==='book')showBook()};
window.__game=api;

/* ===== 부팅 ===== */
function boot(data){
 loadLocal();loadDash();mergeSave(data);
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
