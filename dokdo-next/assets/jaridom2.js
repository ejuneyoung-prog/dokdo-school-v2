/* 자리돔 2 · 커지는 바다 (2027-01-01 교수님: "자리돔 게임 2를 하나 만들자. 먹으면 커지고, 어떤 걸 먹으면 작아지고, 상대가 쓰러지면 그걸 먹고 내가 커지고").
   한 마리의 몸집이 커지는 놀이다. 첫 편(assets/jaridom.js)은 떼가 길어지는 놀이이고 저장도 따로 한다. 기록은 이 기기에만 저장한다.
   위쪽 절반은 화면 없이도 도는 규칙(검사에서 그대로 쓴다), 아래쪽 boot는 그림·조작·소리다. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else{root.DokdoJari2=api;api.boot();}})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
const KEY='dk-jaridom2-v1',W=2200,H=2200,TAU=Math.PI*2,START=10,GOAL=300,EDGE=1.2,RIVALS=9;
// 다른 물고기의 이름은 독도 바다 낚시(assets/fishing.js)에 출처와 함께 실린 물고기에서 골랐다. 서로 들이받아 이기고 지는 것은 놀이를 위한 상상이다.
const KINDS=[{name:'용치놀래기',body:'#e0764a',belly:'#ffd9a8'},{name:'말쥐치',body:'#8d8f7a',belly:'#dcdab8'},{name:'벵에돔',body:'#3f5f6e',belly:'#9fc0c8'},{name:'돌돔',body:'#cfcfc4',belly:'#f3f3ea',stripe:'#2b2b2b'},{name:'방어',body:'#5b7fa8',belly:'#eef3c4'}];
const RANKS=[[10,'새끼 자리돔'],[30,'날쌘 자리돔'],[80,'듬직한 자리돔'],[150,'바다숲 대장'],[300,'독도 바다 으뜸']];
const rankOf=m=>{let r=RANKS[0][1];for(const[k,v]of RANKS)if(m>=k)r=v;return r;},nextRank=m=>RANKS.find(r=>r[0]>m)||null;
// 먹으면 커지는 것과 작아지는 것. bit은 쓰러진 물고기나 쌩! 하고 달릴 때 흘린 먹이.
const FOOD={plankton:1,shrimp:8,bit:2},BAD={bag:-4,bottle:-6,net:-12},BAD_NAME={bag:'비닐',bottle:'페트병',net:'버려진 그물'};
const PLANKTON=240,SHRIMP=7,BOOST_MIN=12,BOOST_COST=2,DRIFT=.2,REACH=18,CAP=GOAL*1.5;/* REACH: 내 입은 넉넉해서 스치기만 해도 먹는다 */
const clamp=(v,a,b)=>v<a?a:v>b?b:v,wrap=a=>{while(a>Math.PI)a-=TAU;while(a<-Math.PI)a+=TAU;return a;};
function rng(seed){let s=seed>>>0||1;return()=>{s=(s+0x6D2B79F5)>>>0;let t=s;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296;};}
/** 몸집 m인 물고기의 반지름과 빠르기. 클수록 느려서 작은 물고기가 달아날 수 있다. */
const radius=m=>5+2.6*Math.sqrt(Math.max(1,m)),speedOf=m=>Math.max(95,205-6.5*Math.sqrt(Math.max(1,m)));
/** a가 b를 이길 수 있나: 몸집이 1.2배는 되어야 한다. */
const beats=(a,b)=>a.m>=b.m*EDGE;
/** 바다가 얼마나 거친가(0~1). 가장 컸을 때의 몸집으로 정하므로, 작아져도 다시 쉬워지지는 않는다. 처음엔 느긋하고 클수록 어려워진다. */
const hard=g=>clamp((g.peak-START)/(GOAL*.8-START),0,1);
const litterWant=g=>5+Math.round(17*hard(g)),bigWant=g=>hard(g)<.12?1:hard(g)<.45?2:3,rivalPace=g=>.6+.42*hard(g);
const far=(g,min)=>{for(let i=0;i<40;i++){const x=80+g.R()*(W-160),y=80+g.R()*(H-160);if(Math.hypot(x-g.me.x,y-g.me.y)>min)return[x,y];}return[g.me.x<W/2?W-120:120,g.me.y<H/2?H-120:120];};
function create(seed){
 const g={seed:seed>>>0||1,R:rng(seed),t:0,state:'play',me:{id:0,x:W/2,y:H/2,a:0,m:START,mine:true},fish:[],food:[],bad:[],peak:START,ate:0,hurt:0,saved:false,inv:2.5,slow:0,boosting:false,drip:0,spawn:0,nid:1,won:false,by:'',events:[]};
 for(let i=0;i<RIVALS;i++)addRival(g,i);stock(g);g.food=g.food.filter(f=>Math.hypot(f.x-g.me.x,f.y-g.me.y)>70);/* 첫 한입은 스스로 찾아 먹는다 */return g;
}
/** 다른 물고기 하나를 들인다. 언제나 나보다 작은 것 셋은 있고, 큰 것은 처음엔 하나, 클수록 둘, 셋으로 는다. */
function addRival(g,i){
 const me=g.me.m,small=g.fish.filter(f=>me>=f.m*EDGE).length,big=g.fish.filter(f=>f.m>=me*EDGE).length,wantBig=bigWant(g);
 let m;if(small<3)m=Math.max(3,me*(.25+g.R()*.5));else if(big<wantBig)m=me*(1.35+g.R()*.9)+4;else m=Math.max(3,me*(.3+g.R()*.85));
 if(i!=null&&g.t===0)m=[4,5,5,6,7,7,8,9,20][i];/* 처음 바다: 작은 것 일곱, 비슷한 것 하나, 큰 것 하나 */
 const[x,y]=far(g,g.t===0?260:620),kind=m>=me*1.6&&g.R()<.6?4:Math.floor(g.R()*4);
 g.fish.push({id:g.nid++,x,y,a:g.R()*TAU,m,kind,think:g.R()*.4,tx:x,ty:y,care:g.R()<.75});
}
function stock(g){
 let p=0,s=0;for(const f of g.food){if(f.k==='plankton')p++;else if(f.k==='shrimp')s++;}
 /* 플랑크톤은 서너 알씩 무리 지어 떠 있다: 한 번 찾으면 여러 알을 먹는다. */
 while(p<PLANKTON){const cx=60+g.R()*(W-120),cy=60+g.R()*(H-120),n=Math.min(PLANKTON-p,2+Math.floor(g.R()*4));for(let i=0;i<n;i++,p++)g.food.push({k:'plankton',x:clamp(cx+(g.R()-.5)*110,30,W-30),y:clamp(cy+(g.R()-.5)*110,30,H-30),ph:g.R()*TAU});}
 for(;s<SHRIMP;s++)g.food.push({k:'shrimp',x:60+g.R()*(W-120),y:60+g.R()*(H-120),ph:g.R()*TAU});
 const want=litterWant(g);
 while(g.bad.length<want){const[x,y]=far(g,200),r=g.R();g.bad.push({k:r<.5?'bag':r<.82?'bottle':'net',x,y,a:g.R()*TAU,ph:g.R()*TAU});}
}
/** 몸집 v만큼의 먹이를 (x,y) 둘레에 흩는다. */
function spill(g,x,y,v,spread){const n=clamp(Math.round(v/3),1,14),each=v/n;for(let i=0;i<n;i++){const a=g.R()*TAU,d=g.R()*spread;g.food.push({k:'bit',v:each,x:clamp(x+Math.cos(a)*d,20,W-20),y:clamp(y+Math.sin(a)*d,20,H-20),ph:g.R()*TAU});}}
function move(f,dt,want,speed,turn=5){if(want!=null)f.a+=clamp(wrap(want-f.a),-turn*dt,turn*dt);f.x=clamp(f.x+Math.cos(f.a)*speed*dt,14,W-14);f.y=clamp(f.y+Math.sin(f.a)*speed*dt,14,H-14);}
function think(g,f){
 const all=[g.me,...g.fish],r=radius(f.m);let flee=null,fd=1e9,prey=null,pd=1e9;
 for(const o of all){if(o===f)continue;const d=Math.hypot(o.x-f.x,o.y-f.y);if(beats(o,f)&&d<230+radius(o.m)&&d<fd){fd=d;flee=o;}else if(beats(f,o)&&d<(o.mine?140+130*hard(g):300)&&d<pd&&!(o.mine&&g.inv>0)){pd=d;prey=o;}/* 나는 덜 멀리서 알아챈다. 바다가 거칠수록 더 멀리서 알아챈다 */}
 if(flee){f.tx=f.x+(f.x-flee.x)*3;f.ty=f.y+(f.y-flee.y)*3;f.mode='flee';return;}
 if(prey){f.tx=prey.x;f.ty=prey.y;f.mode='hunt';return;}
 let best=null,bd=520;for(const o of g.food){const d=Math.hypot(o.x-f.x,o.y-f.y)/(o.k==='shrimp'?2.5:o.k==='bit'?1.6:1);if(d<bd){bd=d;best=o;}}
 if(best){f.tx=best.x;f.ty=best.y;f.mode='eat';}else if(f.mode!=='roam'||Math.hypot(f.tx-f.x,f.ty-f.y)<60){f.tx=100+g.R()*(W-200);f.ty=100+g.R()*(H-200);f.mode='roam';}
 /* 조심성 있는 물고기는 쓰레기를 비켜 간다. 넷에 하나는 그냥 삼킨다. */
 if(f.care)for(const b of g.bad){const dx=b.x-f.x,dy=b.y-f.y,d=Math.hypot(dx,dy);if(d<r+70&&dx*(f.tx-f.x)+dy*(f.ty-f.y)>0){f.tx=f.x-dy*3+(f.tx-f.x)*.3;f.ty=f.y+dx*3+(f.ty-f.y)*.3;break;}}
}
/** 한 걸음. input: {a: 가고 싶은 쪽(라디안) 또는 null(손을 뗌: 가던 쪽으로 천천히 떠간다), power: 0~1 세기(없으면 1), boost: 쌩!} */
function step(g,dt,input){
 if(g.state!=='play')return g;dt=Math.min(.05,dt);g.t+=dt;g.events.length=0;g.inv=Math.max(0,g.inv-dt);g.slow=Math.max(0,g.slow-dt);
 const me=g.me,can=!!(input&&input.boost)&&me.m>BOOST_MIN;g.boosting=can;
 const idle=!input||input.a==null,pw=idle?(can?1:DRIFT):clamp(input.power==null?1:input.power,.3,1);
 move(me,dt,idle?null:input.a,speedOf(me.m)*(can?1.75:pw)*(g.slow>0?.45:1),9);
 if(can){const c=BOOST_COST*dt;me.m-=c;g.drip+=c;if(g.drip>=2){g.drip-=2;const r=radius(me.m)+REACH+14;/* 내 입이 닿지 않는 뒤쪽에 흘린다 */g.food.push({k:'bit',v:2,x:clamp(me.x-Math.cos(me.a)*r,20,W-20),y:clamp(me.y-Math.sin(me.a)*r,20,H-20),ph:0});}}
 const pace=rivalPace(g);
 for(const f of g.fish){f.think-=dt;if(f.think<=0){f.think=.3+g.R()*.25;think(g,f);}
  move(f,dt,Math.atan2(f.ty-f.y,f.tx-f.x),speedOf(f.m)*pace*(f.mode==='flee'?1.12:f.mode==='hunt'?1:f.mode==='roam'?.6:.9));}
 // 먹기: 먹이는 커지고 쓰레기는 작아진다.
 const all=[me,...g.fish];
 for(const f of all){const r=radius(f.m);
  for(let i=g.food.length-1;i>=0;i--){const o=g.food[i];if(Math.abs(o.x-f.x)<r+REACH&&Math.hypot(o.x-f.x,o.y-f.y)<r+(f.mine?REACH:6)){const v=o.k==='bit'?o.v:FOOD[o.k];f.m+=v;g.food.splice(i,1);if(f.mine)g.events.push({t:'eat',k:o.k,v});}}
  for(let i=g.bad.length-1;i>=0;i--){const o=g.bad[i];if(Math.hypot(o.x-f.x,o.y-f.y)<(f.mine?r*.75+4:r+7)){if(f.mine&&g.inv>0)continue;const was=f.m;f.m=Math.max(f.mine?5:3,f.m+BAD[o.k]);g.bad.splice(i,1);if(f.mine){g.hurt++;if(o.k==='net')g.slow=1.3;g.events.push({t:'bad',k:o.k,v:f.m-was});}}}}
 // 큰 물고기가 작은 물고기를 들이받으면 작은 쪽은 먹이를 남기고 사라진다.
 for(let i=0;i<all.length;i++)for(let j=i+1;j<all.length;j++){let a=all[i],b=all[j];if(a.gone||b.gone)continue;if(b.m>a.m)[a,b]=[b,a];if(!beats(a,b))continue;
  if(Math.hypot(a.x-b.x,a.y-b.y)>radius(a.m)-radius(b.m)*.25)continue;if(b.mine&&g.inv>0)continue;
  b.gone=true;a.m+=b.m*.3;spill(g,b.x,b.y,b.m*.5,radius(b.m)+26);
  if(a.mine){g.ate++;g.events.push({t:'win',name:KINDS[b.kind].name,v:b.m*.3});}
  if(b.mine){g.by=KINDS[a.kind].name;g.state=g.saved?'over':'ask';g.events.push({t:'lost',name:g.by});}}
 for(const f of g.fish)if(f.m>CAP)f.m=CAP;/* 다른 물고기는 끝없이 커지지 않는다 */
 if(g.fish.some(f=>f.gone)){g.fish=g.fish.filter(f=>!f.gone);}
 if(g.fish.length<RIVALS){g.spawn+=dt;if(g.spawn>2.2){g.spawn=0;addRival(g);}}
 if(me.m>=GOAL&&g.state==='play'){me.m=GOAL;}stock(g);g.peak=Math.max(g.peak,me.m);
 if(me.m>=GOAL&&g.state==='play'){g.won=true;g.state='over';g.events.push({t:'goal'});}
 return g;
}
/** 들이받혔을 때 문제를 맞히면 한 번, 몸집 절반으로 다시 헤엄친다. */
function rescue(g,ok){
 if(g.state!=='ask')return false;g.saved=true;if(!ok){g.state='over';return false;}
 const me=g.me;me.gone=false;me.m=Math.max(START,Math.floor(me.m/2));let best=null,bd=-1;
 for(let i=0;i<24;i++){const x=120+g.R()*(W-240),y=120+g.R()*(H-240),d=Math.min(...g.fish.filter(f=>beats(f,me)).map(f=>Math.hypot(f.x-x,f.y-y)),9999);if(d>bd){bd=d;best=[x,y];}}
 me.x=best[0];me.y=best[1];g.inv=3;g.state='play';return true;
}
/** 지금 바다의 차례: 몸집이 큰 순서. */
const board=g=>[g.me,...g.fish].slice().sort((a,b)=>b.m-a.m).map(f=>({me:!!f.mine,name:f.mine?'나':KINDS[f.kind].name,m:Math.floor(f.m)}));
const SEA_SRC=['forest','effect','nature'];
function pickQuestion(data,used,R){
 const ok=data&&Array.isArray(data.questions)?data.questions.filter(q=>!q.requiresMaterial&&!used.includes(q.id)&&q.ko&&!q.ko.material&&!q.ko.context):[];if(!ok.length)return null;
 const sea=ok.filter(q=>q.sourceIds.some(s=>SEA_SRC.includes(s))),pool=sea.length?sea:ok,q=pool[Math.floor(R()*pool.length)];
 const order=q.ko.choices.map((_,i)=>i);for(let i=order.length-1;i>0;i--){const j=Math.floor(R()*(i+1));[order[i],order[j]]=[order[j],order[i]];}
 const src=q.sourceIds.map(id=>data.sources[id]).filter(Boolean);
 return{id:q.id,q:q.ko.q,explain:q.ko.explain,choices:order.map(i=>({text:q.ko.choices[i],right:i===q.answer})),src};
}
function cleanSave(o){const n=(v,m)=>typeof v==='number'&&isFinite(v)&&v>=1?Math.min(Math.floor(v),m):0;o=o&&typeof o==='object'&&!Array.isArray(o)?o:{};return{best:n(o.best,9999),plays:n(o.plays,99999),wins:n(o.wins,99999),ate:n(o.ate,999999),sound:o.sound!==false,used:Array.isArray(o.used)?o.used.filter(Number.isInteger).slice(-60):[]};}
function record(save,g){const s=cleanSave(save),peak=Math.floor(g.peak),out={newBest:peak>s.best};s.best=Math.max(s.best,peak);s.plays++;s.ate+=g.ate;if(g.won)s.wins++;out.save=s;return out;}

/* ───────── 화면 ───────── */
function boot(){
 const $=id=>document.getElementById(id),cv=$('sea');if(!cv)return;const c=cv.getContext('2d'),calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
 const read=()=>{try{return cleanSave(JSON.parse(localStorage.getItem(KEY)||'null'));}catch(e){return cleanSave(null);}};
 let save=read(),g=null,vw=0,vh=0,dpr=1,raf=0,last=0,paused=false,keys={},point=null,boost=false,data=null,q=null,ac=null,shake=0,pops=[],cam={x:W/2,y:H/2,k:1},pressed=false,power=1;
 const keep=()=>{try{localStorage.setItem(KEY,JSON.stringify(save));}catch(e){}};
 const stick=window.DokdoJoystick?window.DokdoJoystick.create($('main')):null;
 const PANELS=['title','pause-panel','ask','result'];
 function only(id){for(const p of PANELS)$(p).hidden=p!==id;const play=!id;if(!play){$('banner').hidden=true;$('board').classList.remove('shy');}document.body.classList.toggle('playing',play);$('hud').hidden=$('boost').hidden=$('board').hidden=!play;if(stick)stick.el.hidden=!play||!window.DokdoJoystick.touchy();}
 function bank(){if(data||bank.on)return;bank.on=true;const s=document.createElement('script');s.src='./assets/course-data.js';s.onload=()=>{data=window.DokdoCourseData||null;};document.head.appendChild(s);}
 function size(){const r=cv.getBoundingClientRect();dpr=Math.min(2,window.devicePixelRatio||1);vw=r.width;vh=r.height;cv.width=Math.round(vw*dpr);cv.height=Math.round(vh*dpr);if(!raf&&g)draw(0);}
 /* 소리: 짧은 뽁 소리 몇 가지. 파일을 받지 않는다. */
 function wake(){if(!save.sound)return;if(!ac){const A=window.AudioContext||window.webkitAudioContext;if(A)try{ac=new A();}catch(e){}}if(window.DokdoLoud)window.DokdoLoud();if(ac&&ac.state!=='running')ac.resume().catch(()=>{});}
 function tone(f,d,type,v,to){if(!ac||!save.sound||ac.state!=='running')return;const o=ac.createOscillator(),n=ac.createGain(),t=ac.currentTime;o.type=type||'sine';o.frequency.setValueAtTime(f,t);if(to)o.frequency.exponentialRampToValueAtTime(to,t+d);n.gain.setValueAtTime(.0001,t);n.gain.linearRampToValueAtTime(v||.12,t+.012);n.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(n).connect(ac.destination);o.start(t);o.stop(t+d+.02);}
 const SFX={eat:()=>tone(660+Math.random()*120,.07,'sine',.07,900),shrimp:()=>{tone(700,.1,'triangle',.12,1100);setTimeout(()=>tone(990,.14,'triangle',.12,1400),70);},bad:()=>tone(220,.22,'sawtooth',.1,110),win:()=>{tone(392,.12,'triangle',.14);setTimeout(()=>tone(523,.12,'triangle',.14),90);setTimeout(()=>tone(784,.2,'triangle',.14),180);},lost:()=>tone(300,.5,'sawtooth',.12,70),rank:()=>{tone(523,.12,'sine',.14);setTimeout(()=>tone(659,.12,'sine',.14),110);setTimeout(()=>tone(880,.26,'sine',.14),220);}};
 /* 그림 */
 function fish(x,y,a,r,body,belly,stripe,ring){c.save();c.translate(x,y);c.rotate(a);if(Math.cos(a)<0)c.scale(1,-1);
  const L=r*1.3,T=r*.82,wag=calm?0:Math.sin(performance.now()/90+x*.01)*r*.16;
  if(ring){c.strokeStyle=ring;c.lineWidth=Math.max(2.5,r*.14);c.beginPath();c.ellipse(0,0,L+r*.34,T+r*.34,0,0,TAU);c.stroke();}
  c.fillStyle=body;c.beginPath();c.moveTo(-L*.8,0);c.lineTo(-L*1.55,-T*.75+wag);c.lineTo(-L*1.3,wag*.5);c.lineTo(-L*1.55,T*.75+wag);c.closePath();c.fill();
  c.beginPath();c.ellipse(0,0,L,T,0,0,TAU);c.fill();c.fillStyle=belly;c.beginPath();c.ellipse(L*.12,T*.32,L*.72,T*.46,0,0,TAU);c.fill();
  if(stripe){c.strokeStyle=stripe;c.lineWidth=Math.max(2,r*.16);for(const k of[-.45,-.1,.25]){c.beginPath();c.moveTo(L*k,-T*.82);c.lineTo(L*k,T*.82);c.stroke();}}
  c.fillStyle=body;c.beginPath();c.moveTo(-L*.2,-T*.9);c.lineTo(L*.25,-T*1.3);c.lineTo(L*.45,-T*.8);c.closePath();c.fill();
  c.fillStyle='#fff';c.beginPath();c.arc(L*.6,-T*.2,Math.max(2.2,r*.2),0,TAU);c.fill();c.fillStyle='#0b1c26';c.beginPath();c.arc(L*.65,-T*.2,Math.max(1.2,r*.1),0,TAU);c.fill();c.restore();}
 function draw(t){
  if(!vw||!g)return;const me=g.me,r=radius(me.m),small=Math.min(vw,vh)<520;cam.k+=((clamp(1.12-(r-13)/120,.55,1.12)*(small?.82:1))-cam.k)*.06;cam.x+=(me.x-cam.x)*.14;cam.y+=(me.y-cam.y)*.14;
  c.setTransform(dpr,0,0,dpr,0,0);const sky=c.createLinearGradient(0,0,0,vh);sky.addColorStop(0,'#3f9fb5');sky.addColorStop(1,'#0f3a57');c.fillStyle=sky;c.fillRect(0,0,vw,vh);
  const sx=shake>0&&!calm?(Math.random()-.5)*shake*10:0,sy=shake>0&&!calm?(Math.random()-.5)*shake*10:0;
  c.translate(vw/2+sx,vh/2+sy);c.scale(cam.k,cam.k);c.translate(-cam.x,-cam.y);
  const hw=vw/2/cam.k+80,hh=vh/2/cam.k+80,seen=(x,y)=>Math.abs(x-cam.x)<hw&&Math.abs(y-cam.y)<hh;
  // 바다 끝과 물결 무늬
  c.strokeStyle='rgba(255,255,255,.07)';c.lineWidth=2;for(let x=0;x<=W;x+=220){c.beginPath();c.moveTo(x,0);c.lineTo(x,H);c.stroke();}for(let y=0;y<=H;y+=220){c.beginPath();c.moveTo(0,y);c.lineTo(W,y);c.stroke();}
  c.strokeStyle='rgba(215,255,138,.55)';c.lineWidth=6;c.setLineDash([18,14]);c.strokeRect(0,0,W,H);c.setLineDash([]);
  for(const o of g.food){if(!seen(o.x,o.y))continue;const b=calm?0:Math.sin(t*2+o.ph)*2;
   if(o.k==='plankton'){c.fillStyle='rgba(215,255,138,.9)';c.beginPath();c.arc(o.x,o.y+b,4,0,TAU);c.fill();c.fillStyle='rgba(215,255,138,.25)';c.beginPath();c.arc(o.x,o.y+b,8,0,TAU);c.fill();}
   else if(o.k==='bit'){c.fillStyle='#ffe08a';c.beginPath();c.arc(o.x,o.y+b,3.5+Math.min(4,o.v),0,TAU);c.fill();}
   else{c.save();c.translate(o.x,o.y+b);c.strokeStyle='#ff9aa8';c.lineWidth=6;c.lineCap='round';c.beginPath();c.arc(0,0,9,.4,Math.PI*1.25);c.stroke();c.fillStyle='#ff6f86';c.beginPath();c.arc(7,4,4.5,0,TAU);c.fill();c.strokeStyle='#ffd0d8';c.lineWidth=1.6;c.beginPath();c.moveTo(9,2);c.lineTo(19,-5);c.moveTo(9,3);c.lineTo(20,1);c.stroke();c.restore();}}
  for(const o of g.bad){if(!seen(o.x,o.y))continue;c.save();c.translate(o.x,o.y);c.rotate(o.a+(calm?0:Math.sin(t+o.ph)*.25));
   if(o.k==='bag'){c.fillStyle='rgba(235,240,244,.82)';c.beginPath();c.moveTo(-11,-10);c.lineTo(11,-12);c.lineTo(14,10);c.lineTo(2,14);c.lineTo(-13,9);c.closePath();c.fill();c.strokeStyle='#8a97a0';c.lineWidth=2;c.stroke();c.beginPath();c.moveTo(-5,-11);c.lineTo(-7,-19);c.moveTo(5,-12);c.lineTo(7,-20);c.stroke();}
   else if(o.k==='bottle'){c.fillStyle='rgba(176,214,226,.9)';c.fillRect(-7,-12,14,24);c.fillStyle='#e8f3f7';c.fillRect(-7,-4,14,7);c.fillStyle='#3d7fb0';c.fillRect(-4,-18,8,6);c.strokeStyle='#5d7f8c';c.lineWidth=2;c.strokeRect(-7,-12,14,24);}
   else{c.strokeStyle='#d9c9a0';c.lineWidth=2.4;for(let i=-2;i<=2;i++){c.beginPath();c.moveTo(i*9,-20);c.lineTo(i*9+4,20);c.moveTo(-20,i*9);c.lineTo(20,i*9+4);c.stroke();}c.strokeStyle='#8a7a52';c.lineWidth=3;c.strokeRect(-20,-20,40,40);}
   c.restore();c.strokeStyle='rgba(255,90,78,.75)';c.lineWidth=2;c.setLineDash([5,5]);c.beginPath();c.arc(o.x,o.y,o.k==='net'?32:23,0,TAU);c.stroke();c.setLineDash([]);}
  const fs=Math.max(14,14/cam.k);c.textAlign='center';c.font='700 '+fs+'px Gmarket,sans-serif';
  for(const f of g.fish){if(!seen(f.x,f.y))continue;const K=KINDS[f.kind],rr=radius(f.m),danger=beats(f,me),prey=beats(me,f);fish(f.x,f.y,f.a,rr,K.body,K.belly,K.stripe,danger?'#ff5a4e':prey?'#d7ff8a':null);
   c.lineWidth=fs*.28;c.strokeStyle='rgba(10,28,38,.75)';const tx=K.name+' '+Math.floor(f.m);c.strokeText(tx,f.x,f.y-rr-fs*.6);c.fillStyle=danger?'#ffb8b0':prey?'#e6ffb0':'#fff';c.fillText(tx,f.x,f.y-rr-fs*.6);}
  if(g.state!=='over'||g.won){const blink=g.inv>0&&!calm&&Math.floor(t*10)%2;c.globalAlpha=blink?.45:1;fish(me.x,me.y,me.a,r,'#c79a2e','#fff0b8',null,'#fff');c.globalAlpha=1;}
  c.font='800 '+Math.max(18,18/cam.k)+'px Gmarket,sans-serif';for(const p of pops){c.globalAlpha=Math.min(1,p.t*2);c.lineWidth=fs*.3;c.strokeStyle='#0b1c26';c.strokeText(p.text,p.x,p.y-(1.1-p.t)*46);c.fillStyle=p.col;c.fillText(p.text,p.x,p.y-(1.1-p.t)*46);c.globalAlpha=1;}
  c.setTransform(dpr,0,0,dpr,0,0);if(g.slow>0){c.fillStyle='rgba(217,201,160,.18)';c.fillRect(0,0,vw,vh);}
 }
 let rankNow='';function hud(){
  const m=Math.floor(g.me.m),n=nextRank(g.me.m);$('h-count').textContent=m;$('h-sea').textContent=rankOf(g.me.m);const bar=$('h-bar'),from=RANKS.filter(r=>r[0]<=g.me.m).pop()[0];bar.max=n?n[0]-from:1;bar.value=n?Math.max(0,g.me.m-from):1;
  $('h-goal').textContent=n?'다음 · '+n[1]+' '+n[0]:'가장 커졌어요!';
  const b=board(g),at=b.findIndex(x=>x.me),show=b.slice(0,4);if(at>3)show[3]=b[at];$('board-list').replaceChildren(...show.map(x=>{const li=document.createElement('li');if(x.me)li.className='me';const i=b.indexOf(x)+1;li.innerHTML='<b></b><span></span><i></i>';li.children[0].textContent=i;li.children[1].textContent=x.name;li.children[2].textContent=x.m;return li;}));
  const can=g.me.m>BOOST_MIN;$('boost').classList.toggle('off',!can);$('boost-text').textContent=can?'쌩!':'작아서 못 해요';
  const rk=rankOf(g.me.m);if(rankNow&&rk!==rankNow&&RANKS.findIndex(r=>r[1]===rk)>RANKS.findIndex(r=>r[1]===rankNow)){banner(rk,'몸집 '+m+' 달성! 바다가 조금 더 거칠어져요');SFX.rank();}rankNow=rk;
 }
 let bannerT=0;function banner(big,small){$('banner-big').textContent=big;$('banner-small').textContent=small;const b=$('banner');b.hidden=false;$('board').classList.add('shy');clearTimeout(bannerT);bannerT=setTimeout(()=>{b.hidden=true;$('board').classList.remove('shy');},2200);$('live').textContent=big+'. '+small;}
 function pop(text,col){const up=pops.filter(p=>p.t>.75).length;pops.push({text,col,x:g.me.x,y:g.me.y-radius(g.me.m)-12-up*26/cam.k,t:1.1});if(pops.length>6)pops.shift();}
 function events(){for(const e of g.events){
  if(e.t==='eat'){if(e.k==='shrimp'){pop('독도새우 +'+e.v,'#ffb3c0');SFX.shrimp();}else{if(e.k==='bit')pop('+'+Math.round(e.v),'#ffe08a');SFX.eat();}}
  else if(e.t==='bad'){pop(BAD_NAME[e.k]+' '+Math.round(e.v),'#ff8f85');shake=.6;SFX.bad();if(e.k==='net')banner('그물에 걸렸어요!','잠깐 느려져요');}
  else if(e.t==='win'){pop(e.name+' 이겼다! +'+Math.round(e.v),'#d7ff8a');SFX.win();}
  else if(e.t==='lost'){shake=1;SFX.lost();}
  else if(e.t==='goal'){SFX.rank();}}}
 function steer(){
  if(stick&&stick.on){power=Math.hypot(stick.x,stick.y);return Math.atan2(stick.y,stick.x);}power=1;
  const kx=(keys.ArrowRight||keys.d?1:0)-(keys.ArrowLeft||keys.a?1:0),ky=(keys.ArrowDown||keys.s?1:0)-(keys.ArrowUp||keys.w?1:0);if(kx||ky)return Math.atan2(ky,kx);
  if(point){const r=cv.getBoundingClientRect(),dx=point.x-r.left-vw/2,dy=point.y-r.top-vh/2;const d=Math.hypot(dx,dy);if(d>14){power=clamp(d/110,.3,1);return Math.atan2(dy,dx);}}
  return null;/* 손을 떼면 가던 쪽으로 천천히 떠간다: 멈춰서 둘러볼 수 있다 */
 }
 function loop(now){raf=0;if(!g||paused||g.state!=='play')return;const dt=Math.min(.05,(now-last)/1000||0);last=now;
  {const a=steer();step(g,dt,{a,power,boost:boost||!!keys[' ']});}events();shake=Math.max(0,shake-dt*2.4);for(const p of pops)p.t-=dt;pops=pops.filter(p=>p.t>0);hud();draw(now/1000);
  if(g.state==='ask'){ask();return;}if(g.state==='over'){finish();return;}raf=requestAnimationFrame(loop);}
 const go=()=>{if(!raf&&g&&!paused&&g.state==='play'){last=performance.now();raf=requestAnimationFrame(loop);}};
 function start(seed){wake();g=create(seed==null?(Math.random()*2**32)>>>0:seed);rankNow=rankOf(g.me.m);pops=[];paused=false;boost=false;point=null;keys={};cam.x=g.me.x;cam.y=g.me.y;only(null);hud();banner('플랑크톤을 먹어요','빨간 테 물고기와 쓰레기는 피해요');bank();go();}
 function ask(){
  boost=false;point=null;keys={};q=data?pickQuestion(data,save.used,g.R):null;
  if(!q){rescue(g,false);finish();return;}
  save.used=save.used.concat(q.id).slice(-60);keep();only('ask');$('ask-why').textContent=g.by+josa(g.by)+' 들이받았어요!';$('ask-lead').textContent='문제를 맞히면 몸집 절반으로 한 번 더 헤엄쳐요.';$('ask-q').textContent=q.q;$('ask-after').hidden=true;
  const box=$('ask-choices');box.replaceChildren();q.choices.forEach(ch=>{const b=document.createElement('button');b.type='button';b.className='j-choice';b.textContent=ch.text;b.onclick=()=>answer(ch,b);box.append(b);});$('ask-q').focus();
 }
 const josa=w=>(w.charCodeAt(w.length-1)-44032)%28>0?'이':'가';
 function answer(ch,btn){if(!q||!$('ask-after').hidden)return;[...$('ask-choices').children].forEach((b,i)=>{b.disabled=true;if(q.choices[i].right)b.classList.add('right');});if(!ch.right)btn.classList.add('wrong');
  const ok=ch.right;$('ask-mark').textContent=ok?'정답! 다시 헤엄쳐요':'아쉬워요. 이번 헤엄은 여기까지예요';$('ask-explain').textContent=q.explain;const sb=$('ask-src');sb.replaceChildren();if(q.src.length){sb.append('출처 · ');q.src.forEach((x,i)=>{if(i)sb.append(' · ');if(/^https:\/\//.test(x.url||'')){const l=document.createElement('a');l.href=x.url;l.target='_blank';l.rel='noopener noreferrer';l.textContent=x.title;sb.append(l);}else sb.append(x.title);});}$('ask-next').textContent=ok?'이어서 헤엄치기':'결과 보기';$('ask-after').hidden=false;$('ask-next').onclick=()=>{rescue(g,ok);q=null;if(g.state==='play'){only(null);banner('다시 헤엄쳐요','잠깐은 아무도 나를 못 잡아요');go();}else finish();};$('ask-next').focus();(ok?SFX.win:SFX.lost)();}
 function finish(){
  cancelAnimationFrame(raf);raf=0;const r=record(save,g);save=r.save;keep();const m=Math.floor(g.peak);only('result');
  $('r-title').textContent=g.won?'독도 바다에서 가장 커졌어요!':g.by?g.by+'에게 들이받혔어요':'오늘 헤엄은 여기까지';$('r-count').textContent=m;$('r-rank').textContent=rankOf(g.peak);
  $('r-detail').textContent='이긴 물고기 '+g.ate+'마리 · 삼킨 쓰레기 '+g.hurt+'개'+(g.hurt?' (쓰레기는 먹이가 아니에요)':'');$('r-best').textContent=(r.newBest?'새 기록! ':'')+'가장 컸을 때 '+save.best+(save.wins?' · 으뜸 '+save.wins+'번':'');$('again').focus();
 }
 function title(){g=null;cancelAnimationFrame(raf);raf=0;only('title');$('t-best').textContent=save.best?'나의 기록 · 가장 컸을 때 '+save.best+' · '+rankOf(save.best)+(save.wins?' · 으뜸 '+save.wins+'번':''):'';sound();}
 function sound(){for(const id of['sound','sound2']){const b=$(id);b.setAttribute('aria-pressed',String(save.sound));b.textContent=save.sound?'소리 · 켜짐':'소리 · 꺼짐';}}
 function pause(on){if(!g||g.state!=='play')return;paused=on;if(on){boost=false;point=null;only('pause-panel');$('resume').focus();}else{only(null);go();}}
 for(const id of['sound','sound2'])$(id).onclick=()=>{save.sound=!save.sound;keep();sound();if(save.sound)wake();else if(window.DokdoLoud&&window.DokdoLoud.stop)window.DokdoLoud.stop();};
 $('start').onclick=()=>start();$('again').onclick=()=>start();$('home').onclick=title;$('pause').onclick=()=>pause(true);$('resume').onclick=()=>pause(false);$('restart').onclick=()=>start();$('quit').onclick=()=>{paused=false;g.state='over';finish();};
 const bb=$('boost');bb.addEventListener('pointerdown',e=>{e.preventDefault();boost=true;try{bb.setPointerCapture(e.pointerId);}catch(x){}});for(const k of['pointerup','pointercancel','lostpointercapture'])bb.addEventListener(k,()=>{boost=false;});bb.addEventListener('contextmenu',e=>e.preventDefault());
 cv.addEventListener('pointerdown',e=>{if(!g||g.state!=='play'||paused)return;pressed=true;point={x:e.clientX,y:e.clientY};try{cv.setPointerCapture(e.pointerId);}catch(x){}});
 cv.addEventListener('pointermove',e=>{if(point&&(e.buttons||e.pointerType==='touch'))point={x:e.clientX,y:e.clientY};else if(g&&e.pointerType==='mouse'&&!window.DokdoJoystick.touchy())point={x:e.clientX,y:e.clientY};});
 for(const k of['pointerup','pointercancel'])cv.addEventListener(k,e=>{pressed=false;if(e.pointerType!=='mouse'||window.DokdoJoystick.touchy())point=null;});
 addEventListener('keydown',e=>{if(!g||g.state!=='play')return;if(e.key==='Escape'||e.key==='p'){pause(!paused);return;}if(paused)return;if([' ','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.key))e.preventDefault();keys[e.key.length===1?e.key.toLowerCase():e.key]=true;});
 addEventListener('keyup',e=>{keys[e.key.length===1?e.key.toLowerCase():e.key]=false;});addEventListener('blur',()=>{keys={};boost=false;});
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&g&&g.state==='play'&&!paused)pause(true);});
 addEventListener('resize',size);if(window.ResizeObserver)new ResizeObserver(size).observe(cv);size();title();
 api.test={game:()=>g,start,get save(){return save;},step:(n,input)=>{for(let i=0;i<n;i++)step(g,1/60,input||{a:g.me.a});events();hud();draw(performance.now()/1000);if(g.state==='ask'){if($('ask').hidden)ask();}else if(g.state==='over'&&$('result').hidden)finish();},paused:()=>paused,ready:()=>!!data,cam:()=>cam};
}
const api={CAP,hard,litterWant,bigWant,rivalPace,DRIFT,REACH,KEY,W,H,START,GOAL,EDGE,RIVALS,KINDS,RANKS,FOOD,BAD,BAD_NAME,PLANKTON,SHRIMP,BOOST_MIN,rankOf,nextRank,radius,speedOf,beats,create,step,rescue,board,pickQuestion,cleanSave,record,rng,boot};
return api;
});
