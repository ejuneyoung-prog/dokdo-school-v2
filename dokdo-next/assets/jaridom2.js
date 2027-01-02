/* 자리돔 2 · 커지는 바다 (2027-01-01 교수님: "먹으면 커지고, 어떤 걸 먹으면 작아지고, 상대가 쓰러지면 그걸 먹고 내가 커지고").
   2027-01-02 다시 짬: "아이템이 다양해야", "부스터도", "조작이 너무 힘들어", "어장이 몸이 커지는 만큼 조금씩 커져야", "플랑크톤을 먹는 새끼부터 자라나는 모습", "너무 쉽게 멈춘다".
   다 자라면 바다가 넓어지고 나는 다시 작아 보인다. 그 바다에는 다른 물고기와 다른 규칙이 있다.
   2027-01-03 더함: "몸을 2배로 키우는 아이템", "다른 애들도 새우 먹어 가지고 몸을 키우려고", "목표를 명확하게", "뭘 먹으면 친구를 호출 … 몇 초 동안 보호", "5초 무적".
   한 마리가 자라는 놀이다. 첫 편(assets/jaridom.js)은 떼가 길어지는 놀이이고 저장도 따로 한다. 기록은 이 기기에만 저장한다.
   위쪽 절반은 화면 없이도 도는 규칙(검사에서 그대로 쓴다), 아래쪽 boot는 그림·조작·소리다. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else{root.DokdoJari2=api;api.boot();}})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
const KEY='dk-jaridom2-v1',TAU=Math.PI*2,START=10,FULL=100,EDGE=1.2,HEARTS=3;
// 다른 물고기의 이름은 독도 바다 낚시(assets/fishing.js)에 출처와 함께 실린 물고기에서 골랐다. 서로 들이받아 이기고 지는 것은 놀이를 위한 상상이다.
// long 몸 길이, tall 몸 높이(그림), hump 이마 혹
const KINDS=[
 {name:'용치놀래기',body:'#e0764a',belly:'#ffd9a8',long:1.25,tall:.72},{name:'망상어',body:'#b9a17a',belly:'#f1e5cb',long:1,tall:1},
 {name:'벵에돔',body:'#3f5f6e',belly:'#9fc0c8',long:1.05,tall:1},{name:'말쥐치',body:'#8d8f7a',belly:'#dcdab8',long:1.1,tall:1.12},
 {name:'돌돔',body:'#d6d6cb',belly:'#f6f6ee',stripe:'#2b2b2b',long:1,tall:1.08},{name:'연어병치',body:'#7d9aa6',belly:'#dfeaf0',long:1.25,tall:.85},
 {name:'방어',body:'#4f78a8',belly:'#eef3c4',long:1.5,tall:.78},{name:'혹돔',body:'#9a4f45',belly:'#d9a892',long:1.2,tall:1.02,hump:true}];
/* 바다 다섯 곳. cm은 그 바다에서 자라는 몸길이. 새끼 0.5~1.5cm와 어른의 크기는 자료에서, 그 사이는 놀이를 위해 나눈 것이다.
   kinds [작은 쪽, 큰 쪽], big 나보다 큰 물고기 수, pace 다른 물고기 빠르기, see 나를 알아채는 거리, grow 먹은 것이 몸이 되는 비율(클수록 오래 먹어야 자란다), bad 쓰레기 수, smart 다른 물고기가 새우를 알아보는 정도(낮을수록 자주 놓친다) */
const STAGES=[
 {name:'갓 나온 새끼',sea:'플랑크톤 바다',tip:'플랑크톤을 먹고 자라요',cm:[.5,1.5],size:1500,small:[0,1],large:[1],big:1,pace:.5,see:150,grow:.33,smart:.12,bad:3,top:'#56b3c4',bot:'#1f6f8b',young:true},
 {name:'어린 자리돔',sea:'바닷말 숲',tip:'바닷말 속에 숨으면 큰 물고기가 못 찾아요',cm:[1.5,4],size:2000,small:[0,1],large:[2,3],big:3,pace:.74,see:230,grow:.26,smart:.2,bad:6,kelp:12,top:'#3a9a92',bot:'#14524f',young:true},
 {name:'날쌘 자리돔',sea:'바위 골짜기',tip:'화살표 물살을 타면 빨라져요',cm:[4,8],size:2500,small:[0,1,2],large:[3,4],big:5,pace:.94,see:310,grow:.23,smart:.28,bad:10,flow:true,top:'#2f7fa3',bot:'#0f3f5f'},
 {name:'큰 자리돔',sea:'넓은 바다',tip:'빨간 줄이 보이면 비켜요! 방어 떼가 지나가요',cm:[8,12],size:3100,small:[1,2,3],large:[4,6],big:5,pace:.97,see:350,grow:.21,smart:.36,bad:13,dash:true,top:'#2a68a0',bot:'#0c2b52'},
 {name:'무리의 길잡이',sea:'독도 앞바다',tip:'친구를 모아요. 큰 그물이 오면 가운데 틈으로!',cm:[12,17],size:3800,small:[2,3,5],large:[4,6,7],big:6,pace:1.01,see:380,grow:.19,smart:.44,bad:15,pals:true,net:true,top:'#3c86b8',bot:'#123a63'}];
// 먹으면 커지는 것과 작아지는 것. bit은 이긴 물고기가 남긴 먹이.
const FOOD={plankton:1,shrimp:4,bit:2},BAD={bag:-4,bottle:-6,net:-10},BAD_NAME={bag:'비닐',bottle:'페트병',net:'버려진 그물'};
/* 아이템. sec은 가는 시간(0이면 바로). 방울 속에 들어 떠다닌다 */
const ITEMS={
 giant:{icon:'🍄',name:'두 배 커지기',sec:8,tip:'8초 동안 큰 물고기도 이겨요!'},star:{icon:'⭐',name:'반짝 무적',sec:5,tip:'5초 동안 아무도 못 건드려요!'},
 call:{icon:'🦭',name:'강치 부르기',sec:7,tip:'강치가 와서 큰 물고기를 물리쳐요!'},
 boost:{icon:'⚡',name:'번개 지느러미',sec:6,tip:'힘을 안 쓰고 쌩쌩!'},shield:{icon:'🫧',name:'물방울 방패',sec:14,tip:'한 번 막아 줘요'},
 magnet:{icon:'🧲',name:'먹이 자석',sec:9,tip:'먹이가 끌려와요'},slow:{icon:'🐌',name:'느림보 물결',sec:7,tip:'모두 느려져요'},
 twice:{icon:'✨',name:'두 배 먹이',sec:9,tip:'먹으면 두 배로 커져요'},sweep:{icon:'🧹',name:'바다 청소',sec:0,tip:'둘레의 쓰레기가 사라져요'},
 heart:{icon:'❤️',name:'기운 하나',sec:0,tip:'기운이 하나 차요'}};
const ITEM_IDS=Object.keys(ITEMS),PLANKTON=340,SHRIMP=7,RIVALS=14,REACH=22,NEAR=1020,CRUISE=.72,BOOST=1.8,USE=30,FILL=10,PAL_MAX=12;
const clamp=(v,a,b)=>v<a?a:v>b?b:v,wrap=a=>{while(a>Math.PI)a-=TAU;while(a<-Math.PI)a+=TAU;return a;};
function rng(seed){let s=seed>>>0||1;return()=>{s=(s+0x6D2B79F5)>>>0;let t=s;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296;};}
/** 몸집 m(한 바다에서 10→100)의 반지름과 빠르기. 클수록 조금 느리다. */
const radius=m=>5+3.1*Math.sqrt(Math.max(1,m)),speedOf=m=>Math.max(120,222-5*Math.sqrt(Math.max(1,m)));
const GIANT=1.85,POWER=5;/* 두 배 커지기: 보이는 크기와 겨루는 힘 */
const powerOf=f=>f.m*(f.giant>1.4?POWER:1),beats=(a,b)=>powerOf(a)>=powerOf(b)*EDGE,bodyOf=f=>radius(f.m)*(f.giant||1);
/** 화면에 보이는 몸길이(cm). 바다가 바뀌어도 줄지 않고 이어진다. */
const cmOf=(stage,m)=>{const[a,b]=STAGES[stage].cm;return a+(b-a)*clamp((m-START)/(FULL-START),0,1);},cmText=v=>(Math.round(v*10)/10).toFixed(1);
const nameOf=cm=>{let n=STAGES[0].name;for(const s of STAGES)if(cm>=s.cm[0]-1e-9)n=s.name;return n;};
const sizeOf=g=>STAGES[g.stage].size;
/** 나에게서 min~max 떨어진, 바다 안의 한 자리. */
function spot(g,min,max){const W=sizeOf(g);for(let i=0;i<40;i++){const a=g.R()*TAU,d=min+g.R()*(max-min),x=g.me.x+Math.cos(a)*d,y=g.me.y+Math.sin(a)*d;if(x>50&&y>50&&x<W-50&&y<W-50)return[x,y];}return[g.me.x<W/2?W-120:120,g.me.y<W/2?W-120:120];}
function create(seed,stage){
 const g={seed:seed>>>0||1,R:rng(seed),t:0,state:'play',stage:clamp(Math.floor(stage)||0,0,STAGES.length-1),me:{id:0,x:0,y:0,a:0,m:START,mine:true},hearts:HEARTS,energy:100,fish:[],food:[],bad:[],items:[],kelp:[],flows:[],pals:[],trail:[],fx:{},gate:null,ally:null,rush:null,rushT:9,sweep:null,sweepT:12,itemT:5,best:0,ate:0,hurt:0,picked:0,asked:false,inv:3,slow:0,boosting:false,hidden:false,nid:1,view:0,won:false,by:'',events:[]};
 g.from=g.stage;enter(g);return g;
}
/** 새 바다에 들어선다: 바다는 넓어지고, 나는 그 바다에서 다시 작은 물고기다. */
function enter(g){
 const S=STAGES[g.stage],W=S.size,me=g.me;me.x=me.y=W/2;me.m=START;g.fish=[];g.food=[];g.bad=[];g.items=[];g.kelp=[];g.flows=[];g.trail=[];g.rush=g.sweep=g.gate=null;g.rushT=9;g.sweepT=12;g.asked=false;g.inv=3;g.itemT=4;g.pals=g.pals.filter(p=>p.on);
 for(let i=0;i<(S.kelp||0);i++){const a=i/S.kelp*TAU*2.4,d=230+i/S.kelp*(W*.44-230);g.kelp.push({x:W/2+Math.cos(a)*d,y:W/2+Math.sin(a)*d,r:78+g.R()*34,ph:g.R()*TAU});}
 if(S.flow)for(let i=0;i<4;i++)g.flows.push({y:W*(.14+.24*i),h:190,v:i%2?-150:150});
 for(let i=0;i<RIVALS;i++)addFish(g,i);stock(g);g.food=g.food.filter(f=>Math.hypot(f.x-me.x,f.y-me.y)>60);
 if(S.pals)for(let i=0;i<9;i++)addPal(g);
}
/** 다른 물고기 하나. 나보다 작은 것 넷은 늘 있고, 큰 것은 바다마다 정한 수까지. */
function addFish(g,first){
 const S=STAGES[g.stage],me=g.me.m,small=g.fish.filter(f=>me>=f.m*EDGE).length,big=g.fish.filter(f=>f.m>=me*EDGE).length,L=first!=null;
 let m,list=S.small;if(small<4)m=Math.max(4,me*(.35+g.R()*.45));else if(big<S.big){m=me*(1.5+g.R()*.9)+6;list=S.large;}else m=Math.max(4,me*(.45+g.R()*.7));
 const[x,y]=spot(g,L?330:Math.max(640,g.view),L?900:Math.max(NEAR,g.view+260));g.fish.push({id:g.nid++,x,y,a:g.R()*TAU,m,kind:list[Math.floor(g.R()*list.length)],think:g.R()*.4,tx:x,ty:y,care:g.R()<.75});
}
function addPal(g){const[x,y]=spot(g,260,NEAR);g.pals.push({x,y,a:g.R()*TAU,ph:g.R()*TAU,on:false});}
function stock(g){
 const me=g.me,far=Math.max(NEAR,g.view+200)*1.35,keep=o=>Math.abs(o.x-me.x)<far&&Math.abs(o.y-me.y)<far,W=sizeOf(g),S=STAGES[g.stage];
 /* 먹이는 내 둘레에만 둔다: 바다가 아무리 넓어져도 먹을 것이 늘 보인다 */
 g.food=g.food.filter(keep);g.bad=g.bad.filter(keep);let p=0,s=0;for(const f of g.food){if(f.k==='plankton')p++;else if(f.k==='shrimp')s++;}
 while(p<PLANKTON){const[cx,cy]=spot(g,g.t===0?40:Math.max(420,g.view*.9),Math.max(NEAR,g.view+200)),n=Math.min(PLANKTON-p,3+Math.floor(g.R()*4));for(let i=0;i<n;i++,p++)g.food.push({k:'plankton',x:clamp(cx+(g.R()-.5)*120,20,W-20),y:clamp(cy+(g.R()-.5)*120,20,W-20),ph:g.R()*TAU});}
 for(;s<SHRIMP;s++){const[x,y]=spot(g,300,NEAR);g.food.push({k:'shrimp',x,y,ph:g.R()*TAU});}
 while(g.bad.length<S.bad){const[x,y]=spot(g,g.t===0?300:Math.max(520,g.view),Math.max(NEAR,g.view+200)),r=g.R();g.bad.push({k:r<.5?'bag':r<.82?'bottle':'net',x,y,a:g.R()*TAU,ph:g.R()*TAU});}
}
/** 지금 나를 쫓아오는 큰 물고기 수. 둘이 넘으면 나를 지켜 줄 아이템이 가는 쪽 앞에 나타난다. */
const hunters=g=>g.fish.filter(f=>f.mode==='hunt'&&f.at==='me'&&beats(f,g.me)&&Math.hypot(f.x-g.me.x,f.y-g.me.y)<420).length;
function spotAhead(g){const W=sizeOf(g),me=g.me,d=240+g.R()*80,a=me.a+(g.R()-.5)*.7;return[clamp(me.x+Math.cos(a)*d,60,W-60),clamp(me.y+Math.sin(a)*d,60,W-60)];}
function addItem(g){let pool=ITEM_IDS.filter(k=>k!=='heart'||g.hearts<HEARTS);const chased=hunters(g)>1;if(chased)pool=['star','call','giant','shield'];else if(g.hearts<2&&g.R()<.5)pool=['heart'];const[x,y]=chased?spotAhead(g):spot(g,240,620);g.items.push({k:pool[Math.floor(g.R()*pool.length)],x,y,ph:g.R()*TAU,life:26});}
function spill(g,x,y,v,spread){const W=sizeOf(g),n=clamp(Math.round(v/3),1,12),each=v/n;for(let i=0;i<n;i++){const a=g.R()*TAU,d=g.R()*spread;g.food.push({k:'bit',v:each,x:clamp(x+Math.cos(a)*d,20,W-20),y:clamp(y+Math.sin(a)*d,20,W-20),ph:g.R()*TAU});}}
function move(g,f,dt,want,speed,turn=5){const W=sizeOf(g);if(want!=null)f.a+=clamp(wrap(want-f.a),-turn*dt,turn*dt);f.x+=Math.cos(f.a)*speed*dt;f.y+=Math.sin(f.a)*speed*dt;for(const q of g.flows)if(Math.abs(f.y-q.y)<q.h/2)f.x+=q.v*dt;f.x=clamp(f.x,16,W-16);f.y=clamp(f.y,16,W-16);}
const inKelp=g=>g.kelp.some(k=>Math.hypot(k.x-g.me.x,k.y-g.me.y)<k.r);
function think(g,f){
 const me=g.me,S=STAGES[g.stage],W=S.size,r=radius(f.m);let flee=null,fd=1e9,prey=null,pd=1e9;
 for(const o of[me,...g.fish]){if(o===f||o.mine&&(g.hidden||g.inv>0))continue;const d=Math.hypot(o.x-f.x,o.y-f.y);if((beats(o,f)||o.mine&&g.fx.star>0)&&d<190+radius(o.m)&&d<fd){fd=d;flee=o;}else if(beats(f,o)&&d<(o.mine?S.see:260)&&d<pd){pd=d;prey=o;}}
 if(g.ally){const d=Math.hypot(g.ally.x-f.x,g.ally.y-f.y);if(d<230&&f.m>=me.m*EDGE){flee=g.ally;}}
 if(flee){f.tx=f.x+(f.x-flee.x)*3;f.ty=f.y+(f.y-flee.y)*3;f.mode='flee';return;}
 if(prey){f.tx=prey.x;f.ty=prey.y;f.mode='hunt';f.at=prey.mine?'me':'';return;}
 /* 새우를 보면 먹으러 간다. 그리 똑똑하지 않아서 자주 못 알아보고, 가다가 잊기도 한다. 뒤의 바다일수록 조금 더 잘 알아본다 */
 if(g.R()<S.smart){let best=null,bd=330;for(const o of g.food)if(o.k==='shrimp'){const d=Math.hypot(o.x-f.x,o.y-f.y);if(d<bd){bd=d;best=o;}}if(best){f.tx=best.x;f.ty=best.y;f.mode='eat';return;}}
 if(f.mode==='eat'&&g.R()<.75&&Math.hypot(f.tx-f.x,f.ty-f.y)>24)return;
 if(f.mode!=='roam'||Math.hypot(f.tx-f.x,f.ty-f.y)<70){f.tx=clamp(f.x+(g.R()-.5)*900,80,W-80);f.ty=clamp(f.y+(g.R()-.5)*900,80,W-80);f.mode='roam';}
 if(f.care)for(const b of g.bad){const dx=b.x-f.x,dy=b.y-f.y,d=Math.hypot(dx,dy);if(d<r+70&&dx*(f.tx-f.x)+dy*(f.ty-f.y)>0){f.tx=f.x-dy*3;f.ty=f.y+dx*3;break;}}
}
/** 부딪혔다: 방패 → 친구 넷 → 기운 하나. 기운이 다 떨어져야 문제가 나온다. 조금 작아질 뿐 바로 이어서 헤엄친다. */
function bump(g,by,fx,fy){
 const me=g.me;if(g.inv>0||g.state!=='play'||g.fx.star>0||g.ally)return false;g.by=by;
 if(g.fx.shield>0){g.fx.shield=0;g.inv=1.6;g.events.push({t:'shield'});return true;}
 const on=g.pals.filter(p=>p.on);if(on.length>=4){on.slice(-4).forEach(p=>{p.on=false;p.a=g.R()*TAU;});g.inv=2;g.events.push({t:'pals',n:4});return true;}
 g.hearts--;const was=me.m;me.m=Math.max(START*.7,me.m*.75);g.inv=2.6;const a=Math.atan2(me.y-fy,me.x-fx),W=sizeOf(g);me.a=a;me.x=clamp(me.x+Math.cos(a)*46,16,W-16);me.y=clamp(me.y+Math.sin(a)*46,16,W-16);
 g.events.push({t:'bump',name:by,v:me.m-was});if(g.hearts<1){g.hearts=0;g.state=g.asked?'over':'ask';}return true;
}
/** 한 걸음. input: {a: 가고 싶은 쪽(라디안) 또는 null(손을 뗌: 가던 쪽으로 계속 헤엄친다), power: 0~1, boost: 쌩!} */
function step(g,dt,input){
 if(g.state!=='play')return g;dt=Math.min(.05,dt);g.t+=dt;g.events.length=0;g.inv=Math.max(0,g.inv-dt);g.slow=Math.max(0,g.slow-dt);{const star=g.fx.star>0;for(const k in g.fx)g.fx[k]=Math.max(0,g.fx[k]-dt);if(star&&!g.fx.star)g.inv=Math.max(g.inv,1.4);}/* 끝나자마자 부딪히지 않게 */
 const S=STAGES[g.stage],W=S.size,me=g.me,free=g.fx.boost>0,want=!!(input&&input.boost);
 if(!want&&g.energy>=12)g.tired=false;g.boosting=free||want&&!g.tired&&g.energy>0;if(g.boosting&&!free){g.energy=Math.max(0,g.energy-USE*dt);if(!g.energy)g.tired=true;}else g.energy=Math.min(100,g.energy+FILL*dt);
 const idle=!input||input.a==null,pw=g.boosting?1:idle?CRUISE:clamp(input.power==null?1:input.power,.35,1);
 move(g,me,dt,idle?null:input.a,speedOf(me.m)*(g.boosting?BOOST:pw)*(g.slow>0?.5:1),11);
 if(idle){/* 손을 떼고 있으면 벽에 붙어 서지 않고 돌아 나온다 */if(me.x<20||me.x>W-20)me.a=Math.PI-me.a;if(me.y<20||me.y>W-20)me.a=-me.a;}
 g.hidden=!g.boosting&&inKelp(g);
 const calmer=g.fx.slow>0?.4:1;
 for(const f of g.fish){f.think-=dt;if(f.think<=0){f.think=.3+g.R()*.25;think(g,f);}move(g,f,dt,Math.atan2(f.ty-f.y,f.tx-f.x),speedOf(f.m)*S.pace*calmer*(f.mode==='flee'?1.05:f.mode==='hunt'?1+.02*g.stage:.6));}
 const wide=g.fx.giant>0?GIANT:1;me.giant=(me.giant||1)+(wide-(me.giant||1))*Math.min(1,dt*7);if(g.fx.giant>0)g.wasGiant=true;else if(g.wasGiant){g.wasGiant=false;g.inv=Math.max(g.inv,1.4);}
 const r=bodyOf(me),grow=S.grow*(g.fx.twice>0?2:1)*(1+.03*g.pals.filter(p=>p.on).length);
 if(g.fx.magnet>0)for(const o of g.food){const d=Math.hypot(o.x-me.x,o.y-me.y);if(d<270&&d>1){const k=Math.min(d,430*dt)/d;o.x+=(me.x-o.x)*k;o.y+=(me.y-o.y)*k;}}
 else for(const o of g.food){const d=Math.hypot(o.x-me.x,o.y-me.y);if(d<r+REACH+34&&d>1){const k=Math.min(d,150*dt)/d;o.x+=(me.x-o.x)*k;o.y+=(me.y-o.y)*k;}}/* 입 가까이 온 먹이는 빨려 온다 */
 for(let i=g.food.length-1;i>=0;i--){const o=g.food[i];if(Math.hypot(o.x-me.x,o.y-me.y)<r+REACH){const v=(o.k==='bit'?o.v:FOOD[o.k])*grow;me.m+=v;g.energy=Math.min(100,g.energy+(o.k==='shrimp'?12:1.2));g.food.splice(i,1);g.events.push({t:'eat',k:o.k,v});}}
 if(g.inv<=0)for(let i=g.bad.length-1;i>=0;i--){const o=g.bad[i];if(Math.hypot(o.x-me.x,o.y-me.y)<r*.7+6){g.bad.splice(i,1);if(g.fx.star>0||g.ally)continue;if(g.fx.shield>0){g.fx.shield=0;g.events.push({t:'shield'});continue;}const was=me.m;me.m=Math.max(START*.7,me.m+BAD[o.k]);g.hurt++;if(o.k==='net')g.slow=1.1;g.events.push({t:'bad',k:o.k,v:me.m-was});}}
 // 아이템
 g.itemT-=dt;if(g.itemT<=0){if(g.items.length>2&&hunters(g)>1)g.items.shift();if(g.items.length<3)addItem(g);g.itemT=5.5+g.R()*3;}
 for(const o of g.items)o.life-=dt;g.items=g.items.filter(o=>{if(Math.hypot(o.x-me.x,o.y-me.y)<r+30){take(g,o.k);return false;}return o.life>0;});
 // 들이받기: 나와 물고기, 물고기끼리
 for(const f of g.fish){const d=Math.hypot(f.x-me.x,f.y-me.y),R1=Math.max(r,radius(f.m)),R2=Math.min(r,radius(f.m));if(d>R1-R2*.1)continue;
  if(beats(me,f)){f.gone=true;const v=f.m*.18*grow;me.m+=v;g.ate++;spill(g,f.x,f.y,Math.min(18,f.m*.3),radius(f.m)+24);g.events.push({t:'win',name:labelOf(g,f),v});}
  else if(beats(f,me)&&(g.fx.star>0||g.ally)){f.think=1.4;f.tx=f.x+(f.x-me.x)*8;f.ty=f.y+(f.y-me.y)*8;f.mode='flee';const a=Math.atan2(f.y-me.y,f.x-me.x);f.x=clamp(f.x+Math.cos(a)*34,16,W-16);f.y=clamp(f.y+Math.sin(a)*34,16,W-16);f.a=a;g.events.push({t:'shove'});}
  else if(beats(f,me)&&!g.hidden){if(bump(g,labelOf(g,f),f.x,f.y)){f.think=1.6;f.tx=f.x+(f.x-me.x)*6;f.ty=f.y+(f.y-me.y)*6;f.mode='roam';if(g.state!=='play')break;}}}
 /* 다른 물고기도 새우를 먹으면 자란다 */
 for(const f of g.fish){if(f.gone)continue;const q=radius(f.m)+8;for(let i=g.food.length-1;i>=0;i--){const o=g.food[i];if(o.k==='shrimp'&&Math.abs(o.x-f.x)<q&&Math.hypot(o.x-f.x,o.y-f.y)<q){g.food.splice(i,1);f.m=Math.min(FULL*2,f.m*1.14+3);g.stolen=(g.stolen||0)+1;g.events.push({t:'rival',x:f.x,y:f.y-radius(f.m)});}}}
 if(g.ally)allyStep(g,dt,W);
 g.fish=g.fish.filter(f=>!f.gone&&Math.hypot(f.x-me.x,f.y-me.y)<1700);if(g.fish.length<RIVALS)addFish(g);
 if(g.state==='play')hazards(g,dt,S,W,r);schools(g,dt,S,r);
 g.best=Math.max(g.best,cmOf(g.stage,me.m));if(Math.floor(g.t*4)!==Math.floor((g.t-dt)*4))stock(g);
 /* 목표: 다 자라면 다음 바다로 가는 물길이 열린다. 갑자기 넘어가지 않고, 내가 들어갈 때 넘어간다 */
 if(me.m>=FULL&&g.state==='play'){me.m=FULL;if(g.stage===STAGES.length-1){g.won=true;g.state='over';g.events.push({t:'goal'});}
  else if(!g.gate){const[x,y]=spot(g,330,480);g.gate={x:clamp(x,120,W-120),y:clamp(y,120,W-120)};g.events.push({t:'full'});}}
 if(g.gate&&g.state==='play'&&Math.hypot(g.gate.x-me.x,g.gate.y-me.y)<r+52){const was=r;g.stage++;g.hearts=Math.min(HEARTS,g.hearts+1);enter(g);me.giant=1;g.fx.giant=0;g.wasGiant=false;g.ally=null;g.fx.call=0;g.events.push({t:'stage',zoom:Math.max(1.6,was/radius(START))});}
 return g;
}
/** 강치: 나를 쫓는 큰 물고기를 차례로 물리치고, 없으면 내 둘레를 돈다. 그동안은 아무도 나를 못 건드린다. */
function allyStep(g,dt,W){
 const q=g.ally,me=g.me;if(!(g.fx.call>0)){g.ally=null;g.inv=Math.max(g.inv,1.4);g.events.push({t:'bye'});return;}
 let best=null,bd=560;for(const f of g.fish)if(!f.gone&&f.m>=me.m*EDGE){/* 내가 두 배로 커져 있어도 본래 몸집으로 견준다 */const d=Math.hypot(f.x-me.x,f.y-me.y)+Math.hypot(f.x-q.x,f.y-q.y)*.4;if(d<bd){bd=d;best=f;}}
 const tx=best?best.x:me.x+Math.cos(g.t*2.2)*130,ty=best?best.y:me.y+Math.sin(g.t*2.2)*130,d=Math.hypot(tx-q.x,ty-q.y);q.a+=clamp(wrap(Math.atan2(ty-q.y,tx-q.x)-q.a),-9*dt,9*dt);const v=Math.min(470,d/dt);q.x=clamp(q.x+Math.cos(q.a)*v*dt,16,W-16);q.y=clamp(q.y+Math.sin(q.a)*v*dt,16,W-16);
 if(best&&Math.hypot(best.x-q.x,best.y-q.y)<52+radius(best.m)){best.gone=true;q.n++;spill(g,best.x,best.y,Math.min(20,best.m*.25),radius(best.m)+20);g.events.push({t:'saved',name:labelOf(g,best),x:best.x,y:best.y});}
}
const labelOf=(g,f)=>(STAGES[g.stage].young&&f.m<60?'어린 ':'')+KINDS[f.kind].name;
function take(g,k){g.picked++;if(ITEMS[k].sec)g.fx[k]=ITEMS[k].sec;if(k==='boost')g.energy=100;if(k==='giant')g.inv=Math.max(g.inv,.4);if(k==='call'){const a=g.me.a+Math.PI;g.ally={x:clamp(g.me.x+Math.cos(a)*420,20,sizeOf(g)-20),y:clamp(g.me.y+Math.sin(a)*420,20,sizeOf(g)-20),a:g.me.a,n:0};}if(k==='heart')g.hearts=Math.min(HEARTS,g.hearts+1);if(k==='sweep'){const me=g.me,n=g.bad.length;g.bad=g.bad.filter(b=>Math.hypot(b.x-me.x,b.y-me.y)>520);g.me.m+=Math.min(6,n-g.bad.length);}g.events.push({t:'item',k});}
function hazards(g,dt,S,W,r){
 const me=g.me;
 if(S.dash){/* 방어 떼: 1.5초 전에 지나갈 길을 보여 준다 */
  if(!g.rush){g.rushT-=dt;if(g.rushT<=0){const dir=g.R()<.5?1:-1;g.rush={y:clamp(me.y,140,W-140),dir,warn:1.5,x:0};g.events.push({t:'rush'});}}
  else if(g.rush.warn>0){g.rush.warn-=dt;if(g.rush.warn<=0)g.rush.x=me.x-g.rush.dir*900;}
  else{const q=g.rush;q.x+=q.dir*760*dt*(g.fx.slow>0?.5:1);for(let i=0;i<3;i++){const x=q.x-q.dir*i*105,y=q.y+(i-1)*34;if(!g.hidden&&Math.hypot(x-me.x,y-me.y)<r+26)bump(g,'방어 떼',x,y);}if((q.x-me.x)*q.dir>1100){g.rush=null;g.rushT=6.5+g.R()*4;}}}
 if(S.net){/* 버려진 큰 그물: 천천히 밀려오고, 가운데 틈이 있다 */
  if(!g.sweep){g.sweepT-=dt;if(g.sweepT<=0){const dir=g.R()<.5?1:-1;g.sweep={x:me.x-dir*760,dir,y:clamp(me.y+(g.R()-.5)*360,260,W-260),hole:150,half:430,life:16};g.events.push({t:'net'});}}
  else{const q=g.sweep;q.x+=q.dir*118*dt*(g.fx.slow>0?.4:1);const dy=Math.abs(me.y-q.y);if(Math.abs(q.x-me.x)<r+8&&dy<q.half&&dy>q.hole-r*.5)bump(g,'버려진 그물',q.x+q.dir*40,me.y);q.life-=dt;if((q.x-me.x)*q.dir>800||q.life<=0){g.sweep=null;g.sweepT=8+g.R()*5;}}}
}
/** 친구: 다가가면 줄지어 따라온다. 많을수록 먹은 것이 조금씩 더 커지고, 부딪히면 넷이 대신 흩어진다. */
function schools(g,dt,S,r){
 const me=g.me,last=g.trail[0];if(!last||Math.hypot(last[0]-me.x,last[1]-me.y)>8){g.trail.unshift([me.x,me.y]);if(g.trail.length>90)g.trail.pop();}
 if(!g.pals.length)return;let i=0;
 for(const p of g.pals){if(p.on){const q=g.trail[Math.min(g.trail.length-1,5+i*4)]||[me.x,me.y],sx=q[0]+Math.sin(i*2.4)*16,sy=q[1]+Math.cos(i*2.4)*16;if(Math.hypot(sx-p.x,sy-p.y)>2)p.a=Math.atan2(sy-p.y,sx-p.x);const k=Math.min(1,dt*7);p.x+=(sx-p.x)*k;p.y+=(sy-p.y)*k;i++;}
  else{move(g,p,dt,p.a+Math.sin(g.t+p.ph)*.4,46,2);if(i<PAL_MAX&&g.pals.filter(z=>z.on).length<PAL_MAX&&Math.hypot(p.x-me.x,p.y-me.y)<r+34&&g.inv<1.2){p.on=true;g.events.push({t:'pal',n:g.pals.filter(z=>z.on).length});}}}
 if(S.pals){g.pals=g.pals.filter(p=>p.on||Math.hypot(p.x-me.x,p.y-me.y)<1500);if(g.pals.filter(p=>!p.on).length<5)addPal(g);}
}
/** 기운이 다 떨어졌을 때 문제를 맞히면 그 바다에서 이어 간다. 바다마다 한 번. */
function rescue(g,ok){
 if(g.state!=='ask')return false;g.asked=true;if(!ok){g.state='over';return false;}
 g.hearts=2;g.energy=100;g.inv=3;g.rush=g.sweep=g.ally=null;g.fx={};g.rushT=g.sweepT=8;for(const f of g.fish)if(beats(f,g.me)&&Math.hypot(f.x-g.me.x,f.y-g.me.y)<420)f.gone=true;g.fish=g.fish.filter(f=>!f.gone);g.state='play';return true;
}
const SEA_SRC=['forest','effect','nature'];
function pickQuestion(data,used,R){
 const ok=data&&Array.isArray(data.questions)?data.questions.filter(q=>!q.requiresMaterial&&!used.includes(q.id)&&q.ko&&!q.ko.material&&!q.ko.context):[];if(!ok.length)return null;
 const sea=ok.filter(q=>q.sourceIds.some(s=>SEA_SRC.includes(s))),pool=sea.length?sea:ok,q=pool[Math.floor(R()*pool.length)];
 const order=q.ko.choices.map((_,i)=>i);for(let i=order.length-1;i>0;i--){const j=Math.floor(R()*(i+1));[order[i],order[j]]=[order[j],order[i]];}
 return{id:q.id,q:q.ko.q,explain:q.ko.explain,choices:order.map(i=>({text:q.ko.choices[i],right:i===q.answer})),src:q.sourceIds.map(id=>data.sources[id]).filter(Boolean)};
}
/* 조작 세 가지. drag 어디든 누르고 민다 · follow 손가락을 따라온다 · stick 동그라미 */
const MODES=['drag','follow','stick'];
/** 저장. best는 1/1 판의 몸집 점수라 그대로 남겨 두고, 새 판의 몸길이는 mm에 따로 적는다. */
function cleanSave(o){const n=(v,m)=>typeof v==='number'&&isFinite(v)&&v>=1?Math.min(Math.floor(v),m):0;o=o&&typeof o==='object'&&!Array.isArray(o)?o:{};return{best:n(o.best,9999),mm:n(o.mm,170),sea:n(o.sea,STAGES.length-1),plays:n(o.plays,99999),wins:n(o.wins,99999),ate:n(o.ate,999999),mode:MODES.includes(o.mode)?o.mode:'drag',sound:o.sound!==false,used:Array.isArray(o.used)?o.used.filter(Number.isInteger).slice(-60):[]};}
function record(save,g){const s=cleanSave(save),mm=Math.round(g.best*10),out={newBest:mm>s.mm};s.mm=Math.max(s.mm,Math.min(170,mm));s.sea=Math.max(s.sea,g.stage);s.plays++;s.ate+=g.ate;if(g.won)s.wins++;out.save=s;return out;}
/** 끌기 조작: 처음 누른 자리에서 얼마나, 어느 쪽으로 밀었나. 멀리 끌면 기준점이 따라와서 방향을 바로 돌릴 수 있다. */
function dragVector(o,x,y){const dx=x-o.x,dy=y-o.y,d=Math.hypot(dx,dy);if(d>56){o.x=x-dx/d*56;o.y=y-dy/d*56;}if(d<9)return null;return{a:Math.atan2(dy,dx),power:clamp(d/34,.35,1)};}

/* ───────── 화면 ───────── */
function boot(){
 const $=id=>document.getElementById(id),cv=$('sea');if(!cv)return;const c=cv.getContext('2d'),calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
 const read=()=>{try{return cleanSave(JSON.parse(localStorage.getItem(KEY)||'null'));}catch(e){return cleanSave(null);}};
 let save=read(),g=null,vw=0,vh=0,dpr=1,raf=0,last=0,paused=false,keys={},data=null,q=null,ac=null,shake=0,pops=[],cam={x:0,y:0,k:1},zoomT=0,rings=[];
 let hand=null,mouse=null,second=new Set(),lastUp=0,twice=false,press=false;/* hand 방향 잡는 손가락, second 함께 누른 손가락, press 쌩 단추·마우스 */
 const keep=()=>{try{localStorage.setItem(KEY,JSON.stringify(save));}catch(e){}},touchy=()=>!!(window.DokdoJoystick&&window.DokdoJoystick.touchy());
 const stick=window.DokdoJoystick?window.DokdoJoystick.create($('main')):null,PANELS=['title','pause-panel','ask','result'];
 const letGo=()=>{hand=null;second.clear();twice=press=false;keys={};};
 function only(id){for(const p of PANELS)$(p).hidden=p!==id;const play=!id;if(!play)$('banner').hidden=true;document.body.classList.toggle('playing',play);for(const x of['hud','boost','life'])$(x).hidden=!play;if(stick)stick.el.hidden=!play||!touchy()||save.mode!=='stick';$('fx').hidden=!play;}
 function bank(){if(data||bank.on)return;bank.on=true;const s=document.createElement('script');s.src='./assets/course-data.js';s.onload=()=>{data=window.DokdoCourseData||null;};s.onerror=()=>{bank.on=false;s.remove();};document.head.appendChild(s);}
 function size(){const r=cv.getBoundingClientRect();dpr=Math.min(2,window.devicePixelRatio||1);vw=r.width;vh=r.height;cv.width=Math.round(vw*dpr);cv.height=Math.round(vh*dpr);if(g)draw(performance.now()/1000);}
 /* 소리: 짧은 소리 몇 가지. 파일을 받지 않는다. */
 function wake(){if(!save.sound)return;if(!ac){const A=window.AudioContext||window.webkitAudioContext;if(A)try{ac=new A();}catch(e){}}if(window.DokdoLoud)window.DokdoLoud();if(ac&&ac.state!=='running')ac.resume().catch(()=>{});}
 function tone(f,d,type,v,to){if(!ac||!save.sound||ac.state!=='running')return;const o=ac.createOscillator(),n=ac.createGain(),t=ac.currentTime;o.type=type||'sine';o.frequency.setValueAtTime(f,t);if(to)o.frequency.exponentialRampToValueAtTime(to,t+d);n.gain.setValueAtTime(.0001,t);n.gain.linearRampToValueAtTime(v||.12,t+.012);n.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(n).connect(ac.destination);o.start(t);o.stop(t+d+.02);}
 const run=(a,gap,type,v)=>a.forEach((f,i)=>setTimeout(()=>tone(f,.16,type||'triangle',v||.13),i*(gap||80)));let eatAt=0,chain=0,shoveAt=0;
 const SFX={eat(){const n=performance.now();if(n-eatAt<45)return;chain=n-eatAt<420?Math.min(12,chain+1):0;eatAt=n;tone(560*Math.pow(2,[0,2,4,7,9,12,14,16,19,21,24,26,28][chain]/12),.07,'sine',.07);},shrimp:()=>run([700,990]),bad:()=>tone(220,.22,'sawtooth',.09,110),win:()=>run([392,523,784]),lost:()=>tone(300,.5,'sawtooth',.1,70),stage:()=>run([523,659,784,1047],120,'sine',.14),item:()=>run([880,1175,1568],60,'sine',.11),pal:()=>run([784,988],60,'sine',.1),warn:()=>run([330,330],160,'square',.05)};
 /* 그림 */
 function fish(x,y,a,r,K,ring){c.save();c.translate(x,y);c.rotate(a);if(Math.cos(a)<0)c.scale(1,-1);
  const L=r*1.25*(K.long||1),T=r*.84*(K.tall||1),wag=calm?0:Math.sin(performance.now()/90+x*.01)*r*.18;
  if(ring){c.strokeStyle=ring;c.lineWidth=Math.max(2.5,r*.13);c.globalAlpha*=.9;c.beginPath();c.ellipse(0,0,L+r*.34,T+r*.34,0,0,TAU);c.stroke();c.globalAlpha/=.9;}
  c.fillStyle=K.body;c.beginPath();c.moveTo(-L*.78,0);c.lineTo(-L*1.5,-T*.78+wag);c.quadraticCurveTo(-L*1.22,wag*.5,-L*1.5,T*.78+wag);c.closePath();c.fill();
  c.beginPath();c.moveTo(-L*.45,-T*.72);c.quadraticCurveTo(0,-T*1.55,L*.42,-T*.74);c.closePath();c.fill();
  c.beginPath();c.ellipse(0,0,L,T,0,0,TAU);c.fill();if(K.hump){c.beginPath();c.arc(L*.62,-T*.55,T*.46,0,TAU);c.fill();}
  c.fillStyle=K.belly;c.beginPath();c.ellipse(L*.1,T*.34,L*.74,T*.46,0,0,TAU);c.fill();
  if(K.stripe){c.strokeStyle=K.stripe;c.lineWidth=Math.max(2,r*.16);for(const k of[-.5,-.15,.2]){c.beginPath();c.moveTo(L*k,-T*.8);c.lineTo(L*k,T*.8);c.stroke();}}
  c.fillStyle=K.body;c.globalAlpha*=.75;c.beginPath();c.ellipse(-L*.02,T*.12,L*.24,T*.2,.5+(calm?0:Math.sin(performance.now()/140)*.25),0,TAU);c.fill();c.globalAlpha/=.75;
  if(K.dot){c.fillStyle='#fff';c.beginPath();c.arc(-L*.52,-T*.5,Math.max(1.4,r*.13),0,TAU);c.fill();}
  c.fillStyle='#fff';c.beginPath();c.arc(L*.6,-T*.18,Math.max(2.2,r*.2),0,TAU);c.fill();c.fillStyle='#0b1c26';c.beginPath();c.arc(L*.65,-T*.18,Math.max(1.2,r*.11),0,TAU);c.fill();c.restore();}
 const ME=[{body:'#f0cf7a',belly:'#fff6d8',long:1.1,tall:.72},{body:'#dfb24c',belly:'#fff0c4',long:1.05,tall:.85},{body:'#c79a2e',belly:'#ffeeb8',dot:true,tall:.95},{body:'#9a7327',belly:'#f3dca0',dot:true},{body:'#6f5524',belly:'#e8cf8f',dot:true,tall:1.05}];/* 자라면서 색이 짙어지고 등에 흰 점이 생긴다(놀이 그림) */
 const text=(s,x,y,px,col)=>{c.font='700 '+px+'px Gmarket,sans-serif';c.textAlign='center';c.lineWidth=px*.28;c.strokeStyle='rgba(8,24,34,.78)';c.lineJoin='round';c.strokeText(s,x,y);c.fillStyle=col;c.fillText(s,x,y);};
 /* 강치: 옛날 독도 바다에 살던 바다사자. 동글동글한 놀이 그림 */
 function seal(q,t){c.save();c.translate(q.x,q.y);c.rotate(q.a);if(Math.cos(q.a)<0)c.scale(1,-1);const s=calm?0:Math.sin(t*10)*8;c.fillStyle='#5a463a';c.beginPath();c.moveTo(-62,0);c.quadraticCurveTo(-92,-20+s,-112,-18+s);c.lineTo(-104,s);c.lineTo(-112,18+s);c.quadraticCurveTo(-90,16+s,-62,8);c.fill();c.beginPath();c.ellipse(-8,2,68,31,0,0,TAU);c.fill();c.beginPath();c.ellipse(4,28,13,30,.7+(calm?0:Math.sin(t*9)*.35),0,TAU);c.fill();c.fillStyle='#6d5647';c.beginPath();c.arc(56,-10,27,0,TAU);c.fill();c.fillStyle='#8d7464';c.beginPath();c.ellipse(76,-4,15,12,0,0,TAU);c.fill();c.fillStyle='#1b1411';c.beginPath();c.arc(87,-8,4.5,0,TAU);c.fill();c.beginPath();c.arc(62,-18,5,0,TAU);c.fill();c.fillStyle='#fff';c.beginPath();c.arc(63.5,-19.5,1.7,0,TAU);c.fill();c.strokeStyle='rgba(255,255,255,.8)';c.lineWidth=1.6;for(const k of[-5,0,5]){c.beginPath();c.moveTo(78,-1);c.lineTo(98,4+k);c.stroke();}c.restore();}
 function litter(o,t){c.save();c.translate(o.x,o.y);c.rotate(o.a+(calm?0:Math.sin(t+o.ph)*.25));
  if(o.k==='bag'){c.fillStyle='rgba(235,240,244,.82)';c.beginPath();c.moveTo(-11,-10);c.lineTo(11,-12);c.lineTo(14,10);c.lineTo(2,14);c.lineTo(-13,9);c.closePath();c.fill();c.strokeStyle='#8a97a0';c.lineWidth=2;c.stroke();c.beginPath();c.moveTo(-5,-11);c.lineTo(-7,-19);c.moveTo(5,-12);c.lineTo(7,-20);c.stroke();}
  else if(o.k==='bottle'){c.fillStyle='rgba(176,214,226,.9)';c.fillRect(-7,-12,14,24);c.fillStyle='#e8f3f7';c.fillRect(-7,-4,14,7);c.fillStyle='#3d7fb0';c.fillRect(-4,-18,8,6);c.strokeStyle='#5d7f8c';c.lineWidth=2;c.strokeRect(-7,-12,14,24);}
  else{c.strokeStyle='#d9c9a0';c.lineWidth=2.4;for(let i=-2;i<=2;i++){c.beginPath();c.moveTo(i*9,-20);c.lineTo(i*9+4,20);c.moveTo(-20,i*9);c.lineTo(20,i*9+4);c.stroke();}c.strokeStyle='#8a7a52';c.lineWidth=3;c.strokeRect(-20,-20,40,40);}
  c.restore();c.strokeStyle='rgba(255,90,78,.8)';c.lineWidth=2.4;c.setLineDash([5,5]);c.beginPath();c.arc(o.x,o.y,o.k==='net'?32:23,0,TAU);c.stroke();c.setLineDash([]);}
 function weed(k,t,front){c.save();c.globalAlpha=front?.55:.9;c.strokeStyle=front?'#6f9a3c':'#4d7a31';c.lineCap='round';const n=7;for(let i=0;i<n;i++){const a=i/n*TAU+(front?.4:0),d=k.r*(front?.82:.5),x=k.x+Math.cos(a)*d,y=k.y+Math.sin(a)*d+k.r*.45,s=calm?0:Math.sin(t*1.1+k.ph+i)*13;c.lineWidth=front?13:17;c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+s*.5-9,y-k.r*.5,x+s,y-k.r*1.05);c.stroke();}c.restore();}
 /* 화면 밖에 있는 것이 어느 쪽인지 가장자리에 그린다 */
 function edge(icon,o,col){const dx=(o.x-cam.x)*cam.k,dy=(o.y-cam.y)*cam.k;if(Math.abs(dx)<vw/2-10&&Math.abs(dy)<vh/2-10)return;const k=Math.min((vw/2-28)/Math.abs(dx||1),(vh/2-135)/Math.abs(dy||1)),x=vw/2+dx*k,y=vh/2+dy*k,z=col?25:17;c.fillStyle=col||'rgba(10,30,42,.62)';c.beginPath();c.arc(x,y,z,0,TAU);c.fill();if(col){const a=Math.atan2(dy,dx);c.beginPath();c.moveTo(x+Math.cos(a)*(z+13),y+Math.sin(a)*(z+13));c.lineTo(x+Math.cos(a+.6)*z,y+Math.sin(a+.6)*z);c.lineTo(x+Math.cos(a-.6)*z,y+Math.sin(a-.6)*z);c.fill();}c.font=(col?25:18)+'px sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillStyle='#fff';c.fillText(icon,x,y+1);c.textBaseline='alphabetic';}
 function draw(t){
  if(!vw||!g)return;const me=g.me,S=STAGES[g.stage],W=S.size,r=bodyOf(me),base=Math.min(1.15,Math.max(.72,Math.min(vw,vh)/560))*(1.06-clamp((r-15)/21,0,2.2)*.16);
  cam.k+=(base-cam.k)*(zoomT>0?.035:.06);if(calm)cam.k=base;cam.x+=(me.x-cam.x)*.16;cam.y+=(me.y-cam.y)*.16;
  c.setTransform(dpr,0,0,dpr,0,0);const sky=c.createLinearGradient(0,0,0,vh);sky.addColorStop(0,S.top);sky.addColorStop(1,S.bot);c.fillStyle=sky;c.fillRect(0,0,vw,vh);
  const sh=shake>0&&!calm?shake*9:0;c.translate(vw/2+(Math.random()-.5)*sh,vh/2+(Math.random()-.5)*sh);c.scale(cam.k,cam.k);c.translate(-cam.x,-cam.y);
  g.view=Math.min(900,Math.hypot(vw,vh)/2/base+50);/* 보이는 곳 밖에서만 새로 나타나게 */
  const hw=vw/2/cam.k+110,hh=vh/2/cam.k+110,seen=(x,y)=>Math.abs(x-cam.x)<hw&&Math.abs(y-cam.y)<hh;
  /* 바닥 무늬: 헤엄치는 느낌이 나게 물방울과 잔물결을 자리마다 둔다 */
  c.fillStyle='rgba(255,255,255,.07)';const G0=170;for(let i=Math.floor((cam.x-hw)/G0);i<=(cam.x+hw)/G0;i++)for(let j=Math.floor((cam.y-hh)/G0);j<=(cam.y+hh)/G0;j++){const z=((i*73856093^j*19349663)>>>0)%97;c.beginPath();c.arc(i*G0+z,j*G0+(z*7)%131,3+z%11,0,TAU);c.fill();}
  for(const f of g.flows){if(Math.abs(f.y-cam.y)>hh+f.h)continue;c.fillStyle='rgba(190,235,255,.13)';c.fillRect(0,f.y-f.h/2,W,f.h);c.strokeStyle='rgba(225,248,255,.5)';c.lineWidth=5;c.lineCap='round';const d=Math.sign(f.v),off=calm?0:(t*f.v)%150;for(let x=Math.floor((cam.x-hw)/150)*150+off;x<cam.x+hw+150;x+=150)for(const y of[-50,0,50]){c.beginPath();c.moveTo(x-d*12,f.y+y-11);c.lineTo(x,f.y+y);c.lineTo(x-d*12,f.y+y+11);c.stroke();}}
  c.strokeStyle='rgba(215,255,138,.6)';c.lineWidth=7;c.setLineDash([20,16]);c.strokeRect(0,0,W,W);c.setLineDash([]);
  for(const k of g.kelp)if(seen(k.x,k.y)){c.fillStyle='rgba(20,60,30,.34)';c.beginPath();c.arc(k.x,k.y,k.r,0,TAU);c.fill();weed(k,t,false);}
  for(const o of g.food){if(!seen(o.x,o.y))continue;const b=calm?0:Math.sin(t*2+o.ph)*2;
   if(o.k==='plankton'){c.fillStyle='rgba(215,255,138,.24)';c.beginPath();c.arc(o.x,o.y+b,9,0,TAU);c.fill();c.fillStyle=o.ph>4?'#aef0e0':'#d7ff8a';c.beginPath();c.arc(o.x,o.y+b,4.2,0,TAU);c.fill();}
   else if(o.k==='bit'){c.fillStyle='#ffe08a';c.beginPath();c.arc(o.x,o.y+b,4+Math.min(4,o.v),0,TAU);c.fill();}
   else{c.save();c.translate(o.x,o.y+b);c.strokeStyle='#ff9aa8';c.lineWidth=6;c.lineCap='round';c.beginPath();c.arc(0,0,9,.4,Math.PI*1.25);c.stroke();c.fillStyle='#ff6f86';c.beginPath();c.arc(7,4,4.5,0,TAU);c.fill();c.strokeStyle='#ffd0d8';c.lineWidth=1.6;c.beginPath();c.moveTo(9,2);c.lineTo(19,-5);c.moveTo(9,3);c.lineTo(20,1);c.stroke();c.restore();}}
  for(const o of g.bad)if(seen(o.x,o.y))litter(o,t);
  for(const o of g.items){if(!seen(o.x,o.y))continue;const b=calm?0:Math.sin(t*2.4+o.ph)*5,z=24+(calm?0:Math.sin(t*4+o.ph)*1.5);c.globalAlpha=o.life<4&&!calm?.5+.5*Math.sin(t*12):1;c.fillStyle='rgba(255,255,255,.3)';c.beginPath();c.arc(o.x,o.y+b,z,0,TAU);c.fill();c.strokeStyle='#fff';c.lineWidth=3;c.stroke();c.font='27px sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillStyle='#fff';c.fillText(ITEMS[o.k].icon,o.x,o.y+b+1);c.textBaseline='alphabetic';c.globalAlpha=1;}
  const px=Math.max(14,14/cam.k),look=ME[g.stage];
  for(const p of g.pals)if(seen(p.x,p.y))fish(p.x,p.y,p.a,p.on?11:12,look,p.on?null:'rgba(255,255,255,.75)');
  for(const f of g.fish){if(!seen(f.x,f.y))continue;const K=KINDS[f.kind],rr=radius(f.m),danger=beats(f,me),prey=beats(me,f);fish(f.x,f.y,f.a,rr,K,danger?'#ff5a4e':prey?'#d7ff8a':null);text(labelOf(g,f),f.x,f.y-rr-px*.7,px,danger?'#ffc2ba':prey?'#e6ffb0':'#fff');}
  if(g.rush){const q=g.rush;if(q.warn>0){c.fillStyle='rgba(255,80,66,'+(.2+.16*(calm?1:Math.sin(t*14)))+')';c.fillRect(cam.x-hw,q.y-62,hw*2,124);text((q.dir>0?'→ ':'← ')+'방어 떼가 와요!',cam.x,q.y+px*.4,px*1.3,'#fff');}else for(let i=0;i<3;i++)fish(q.x-q.dir*i*105,q.y+(i-1)*34,q.dir>0?0:Math.PI,32,KINDS[6],'#ff5a4e');}
  if(g.sweep){const q=g.sweep;c.strokeStyle='#e5d4a4';c.lineWidth=3;for(const s of[-1,1]){const a=q.y+s*q.hole,b=q.y+s*q.half;for(let y=Math.min(a,b);y<Math.max(a,b);y+=26){c.beginPath();c.moveTo(q.x-15,y);c.lineTo(q.x+15,y+26);c.moveTo(q.x+15,y);c.lineTo(q.x-15,y+26);c.stroke();}c.fillStyle='#ff8c42';for(const y of[a,b]){c.beginPath();c.arc(q.x,y,11,0,TAU);c.fill();}}c.strokeStyle='rgba(215,255,138,.9)';c.lineWidth=4;c.setLineDash([9,9]);c.beginPath();c.moveTo(q.x,q.y-q.hole+16);c.lineTo(q.x,q.y+q.hole-16);c.stroke();c.setLineDash([]);}
  if(g.gate){const q=g.gate,s=calm?0:t*1.6;c.fillStyle='rgba(255,246,190,.22)';c.beginPath();c.arc(q.x,q.y,96,0,TAU);c.fill();c.lineCap='round';for(let i=0;i<3;i++){c.strokeStyle=['#fff6be','#d7ff8a','#ffffff'][i];c.lineWidth=8-i*2;c.beginPath();c.arc(q.x,q.y,76-i*20,s*(i%2?-1:1)+i,s*(i%2?-1:1)+i+4.3);c.stroke();}text('다음 바다로!',q.x,q.y-108,px*1.2,'#fff6be');}
  if(g.ally)seal(g.ally,t);
  for(const o of rings){c.globalAlpha=o.t;c.strokeStyle=o.col;c.lineWidth=5;c.beginPath();c.arc(me.x,me.y,r+(1-o.t)*90,0,TAU);c.stroke();c.globalAlpha=1;}
  if(g.state!=='over'||g.won){const blink=g.inv>0&&!calm&&Math.floor(t*10)%2;if(g.boosting&&!calm){c.strokeStyle='rgba(255,255,255,.55)';c.lineWidth=4;c.lineCap='round';for(const s of[-1,0,1]){const ax=me.x-Math.cos(me.a)*(r*1.8)-Math.sin(me.a)*s*r*.6,ay=me.y-Math.sin(me.a)*(r*1.8)+Math.cos(me.a)*s*r*.6,l=26+Math.random()*26;c.beginPath();c.moveTo(ax,ay);c.lineTo(ax-Math.cos(me.a)*l,ay-Math.sin(me.a)*l);c.stroke();}}
   c.globalAlpha=blink?.5:g.hidden?.6:1;fish(me.x,me.y,me.a,r,look,'#fff');c.globalAlpha=1;
   if(g.fx.star>0){const h=(t*260)%360;c.strokeStyle='hsl('+h+' 95% 72%)';c.lineWidth=7;c.beginPath();c.arc(me.x,me.y,r*1.75+(calm?0:Math.sin(t*12)*3),0,TAU);c.stroke();c.fillStyle='hsl('+((h+120)%360)+' 95% 72% / .2)';c.fill();}
   if(g.fx.shield>0){c.strokeStyle='rgba(190,240,255,.95)';c.lineWidth=5;c.beginPath();c.arc(me.x,me.y,r*1.9,0,TAU);c.stroke();c.fillStyle='rgba(190,240,255,.16)';c.fill();}
   if(g.fx.magnet>0&&!calm){c.strokeStyle='rgba(255,140,200,.5)';c.lineWidth=3;c.beginPath();c.arc(me.x,me.y,270-(t*220)%240,0,TAU);c.stroke();}}
  for(const k of g.kelp)if(seen(k.x,k.y))weed(k,t,true);if(g.hidden)text('쉿, 숨었어요',me.x,me.y-r-px,px,'#d7ff8a');
  for(const p of pops){c.globalAlpha=Math.min(1,p.t*2);text(p.text,p.x,p.y-(1.1-p.t)*46,Math.max(18,18/cam.k),p.col);c.globalAlpha=1;}
  c.setTransform(dpr,0,0,dpr,0,0);
  if(g.gate)edge('🌊',g.gate,'#fff6be');for(const o of g.items)edge(ITEMS[o.k].icon,o);
  if(hand&&hand.touch&&save.mode==='drag'){c.strokeStyle='rgba(255,255,255,.5)';c.lineWidth=3;c.beginPath();c.arc(hand.o.x,hand.o.y,44,0,TAU);c.stroke();c.fillStyle='rgba(255,255,255,.55)';const dx=hand.x-hand.o.x,dy=hand.y-hand.o.y,d=Math.hypot(dx,dy)||1,z=Math.min(d,44)/d;c.beginPath();c.arc(hand.o.x+dx*z,hand.o.y+dy*z,19,0,TAU);c.fill();}
  if(g.slow>0){c.fillStyle='rgba(217,201,160,.18)';c.fillRect(0,0,vw,vh);}
 }
 let fxKey='';function hud(){
  const S=STAGES[g.stage];$('h-count').textContent=cmText(cmOf(g.stage,g.me.m));$('h-sea').textContent=(g.stage+1)+' · '+S.sea;$('h-goal').textContent=g.gate?'🌊 빛나는 물길로 들어가요!':g.stage<STAGES.length-1?'목표 '+cmText(S.cm[1])+'cm':'마지막 목표 '+S.cm[1]+'cm';$('hud').classList.toggle('open',!!g.gate);const bar=$('h-bar');bar.max=FULL-START;bar.value=clamp(g.me.m-START,0,FULL-START);
  const on=g.pals.filter(p=>p.on).length,hp='❤️'.repeat(g.hearts)+'🤍'.repeat(HEARTS-g.hearts)+(on?' 🐟'+on:'');if($('hearts').textContent!==hp){$('hearts').textContent=hp;$('hearts').setAttribute('aria-label','기운 '+g.hearts+'개'+(on?', 친구 '+on+'마리':''));}
  $('boost').style.setProperty('--e',g.fx.boost>0?100:Math.round(g.energy));$('boost').classList.toggle('off',!!g.tired&&!(g.fx.boost>0));
  const l=ITEM_IDS.filter(k=>g.fx[k]>0),key=l.join();if(key!==fxKey){fxKey=key;$('fx').replaceChildren(...l.map(k=>{const s=document.createElement('span');s.dataset.fx=k;s.textContent=ITEMS[k].icon;s.append(document.createElement('i'));return s;}));}for(const k of l){const i=$('fx').querySelector('[data-fx='+k+'] i');if(i)i.style.width=g.fx[k]/ITEMS[k].sec*100+'%';}
 }
 let bannerT=0;function banner(big,small,ms){$('banner-big').textContent=big;$('banner-small').textContent=small;const b=$('banner');b.hidden=false;clearTimeout(bannerT);bannerT=setTimeout(()=>{b.hidden=true;},ms||2400);$('live').textContent=big+'. '+small;}
 function pop(s,col){const up=pops.filter(p=>p.t>.75).length;pops.push({text:s,col,x:g.me.x,y:g.me.y-bodyOf(g.me)-14-up*26/cam.k,t:1.1});if(pops.length>6)pops.shift();}
 const josa=(w,a,b)=>(w.charCodeAt(w.length-1)-44032)%28>0?a:b;
 function events(){for(const e of g.events){
  if(e.t==='eat'){if(e.k==='shrimp'){pop('독도새우!','#ffb3c0');SFX.shrimp();}else SFX.eat();}
  else if(e.t==='bad'){pop(BAD_NAME[e.k]+(e.v<-.05?' · 작아졌어요':' · 퉤!'),'#ff8f85');shake=.6;SFX.bad();}
  else if(e.t==='win'){pop(e.name+' 이겼다!','#d7ff8a');SFX.win();}
  else if(e.t==='bump'){pop('앗! ❤️ −1','#ff8f85');shake=1;SFX.lost();}
  else if(e.t==='pals'){pop('친구들이 대신 흩어졌어요','#ffe08a');shake=.6;SFX.lost();}
  else if(e.t==='shield'){pop('🫧 막았다!','#c8f2ff');rings.push({t:1,col:'#c8f2ff'});SFX.item();}
  else if(e.t==='item'){const I=ITEMS[e.k];banner(I.icon+' '+I.name,I.tip,1700);rings.push({t:1,col:'#fff'});SFX.item();}
  else if(e.t==='pal'){pop('🐟 친구 '+e.n,'#fff');SFX.pal();}
  else if(e.t==='rush'||e.t==='net'){SFX.warn();if(e.t==='net')banner('큰 그물이 와요!','가운데 틈으로 빠져나가요',1900);}
  else if(e.t==='stage'){const S=STAGES[g.stage];cam.x=g.me.x;cam.y=g.me.y;cam.k*=calm?1:e.zoom;zoomT=2.2;pops=[];banner((g.stage+1)+' · '+S.sea,S.tip,3600);SFX.stage();save.sea=Math.max(save.sea,g.stage);keep();}
  else if(e.t==='full'){banner('이 바다에서는 다 컸어요!','빛나는 물길로 들어가면 다음 바다예요',3200);rings.push({t:1,col:'#fff6be'});SFX.stage();}
  else if(e.t==='rival'){if(Math.hypot(e.x-g.me.x,e.y-g.me.y)<420)pops.push({text:'냠! 새우',col:'#ffb3c0',x:e.x,y:e.y-16,t:1});}
  else if(e.t==='saved'){pops.push({text:'강치가 물리쳤다!',col:'#ffe08a',x:e.x,y:e.y-16,t:1.1});SFX.win();}
  else if(e.t==='bye')pop('강치야, 고마워!','#ffe08a');
  else if(e.t==='shove'){if(performance.now()-shoveAt>300){shoveAt=performance.now();pop('튕!','#fff');SFX.pal();}}
  else if(e.t==='goal')SFX.stage();}}
 /** 지금 가고 싶은 쪽. 손을 떼면 null이고, 가던 쪽으로 계속 헤엄친다. */
 function steer(){
  const kx=(keys.ArrowRight||keys.d?1:0)-(keys.ArrowLeft||keys.a?1:0),ky=(keys.ArrowDown||keys.s?1:0)-(keys.ArrowUp||keys.w?1:0);if(kx||ky)return{a:Math.atan2(ky,kx),power:1};
  if(stick&&stick.on)return{a:Math.atan2(stick.y,stick.x),power:Math.hypot(stick.x,stick.y)};
  if(hand&&hand.touch&&save.mode==='drag')return dragVector(hand.o,hand.x,hand.y)||{a:null};
  const p=hand||mouse;if(!p)return{a:null};
  const dx=p.x-vw/2,dy=p.y-(hand&&hand.touch?58:0)-vh/2,d=Math.hypot(dx,dy);/* 손가락에 가리지 않게 손끝 조금 위로 따라온다 */return d<16?{a:null}:{a:Math.atan2(dy,dx),power:clamp(d/95,.35,1)};
 }
 function loop(now){raf=0;if(!g||paused||g.state!=='play')return;const dt=Math.min(.05,(now-last)/1000||0);last=now;zoomT=Math.max(0,zoomT-dt);
  step(g,dt,{...steer(),boost:press||twice||second.size>0||!!keys[' ']});events();shake=Math.max(0,shake-dt*2.4);for(const p of pops)p.t-=dt;pops=pops.filter(p=>p.t>0);for(const o of rings)o.t-=dt*1.6;rings=rings.filter(o=>o.t>0);hud();draw(now/1000);
  if(g.state==='ask'){ask();return;}if(g.state==='over'){finish();return;}raf=requestAnimationFrame(loop);}
 const go=()=>{if(!raf&&g&&!paused&&g.state==='play'){last=performance.now();raf=requestAnimationFrame(loop);}};
 const HOW={drag:'화면 아무 데나 누르고 살짝 밀어요',follow:'손가락을 따라 헤엄쳐요',stick:'동그라미를 밀어요'};
 function start(seed,stage){wake();cancelAnimationFrame(raf);raf=0;g=create(seed==null?(Math.random()*2**32)>>>0:seed,stage);pops=[];rings=[];paused=false;letGo();cam.x=g.me.x;cam.y=g.me.y;cam.k=1;only(null);hud();const S=STAGES[g.stage];banner((g.stage+1)+' · '+S.sea,g.stage?S.tip:cmText(S.cm[1])+'cm까지 자라면 다음 바다가 열려요',3600);bank();go();}
 function ask(){
  letGo();q=data?pickQuestion(data,save.used,g.R):null;
  if(!q){rescue(g,true);only(null);go();return;}/* 문제를 아직 못 받았으면 벌칙 없이 이어 간다 */
  save.used=save.used.concat(q.id).slice(-60);keep();only('ask');$('ask-why').textContent=g.by+josa(g.by,'과','와')+' 부딪혔어요!';$('ask-lead').textContent='문제를 맞히면 기운을 되찾아 이 자리에서 이어 헤엄쳐요.';$('ask-q').textContent=q.q;$('ask-after').hidden=true;
  const box=$('ask-choices');box.replaceChildren();q.choices.forEach(ch=>{const b=document.createElement('button');b.type='button';b.className='j-choice';b.textContent=ch.text;b.onclick=()=>answer(ch,b);box.append(b);});$('ask-q').focus();
 }
 function answer(ch,btn){if(!q||!$('ask-after').hidden)return;[...$('ask-choices').children].forEach((b,i)=>{b.disabled=true;if(q.choices[i].right)b.classList.add('right');});if(!ch.right)btn.classList.add('wrong');
  const ok=ch.right;$('ask-mark').textContent=ok?'정답! 기운이 돌아왔어요':'아쉬워요. 이번 헤엄은 여기까지예요';$('ask-explain').textContent=q.explain;const sb=$('ask-src');sb.replaceChildren();if(q.src.length){sb.append('출처 · ');q.src.forEach((x,i)=>{if(i)sb.append(' · ');if(/^https:\/\//.test(x.url||'')){const l=document.createElement('a');l.href=x.url;l.target='_blank';l.rel='noopener noreferrer';l.textContent=x.title;sb.append(l);}else sb.append(x.title);});}$('ask-next').textContent=ok?'이어서 헤엄치기':'결과 보기';$('ask-after').hidden=false;$('ask-next').onclick=()=>{rescue(g,ok);q=null;if(g.state==='play'){only(null);banner('다시 헤엄쳐요','잠깐은 아무도 나를 못 잡아요');go();}else finish();};$('ask-next').focus();(ok?SFX.win:SFX.lost)();}
 function finish(){
  cancelAnimationFrame(raf);raf=0;const r=record(save,g);save=r.save;keep();only('result');
  $('r-title').textContent=g.won?'다 자라서 무리를 이끌어요!':g.hearts<1&&g.by?g.by+josa(g.by,'과','와')+' 부딪혔어요':'오늘 헤엄은 여기까지';$('r-count').textContent=cmText(g.best)+'cm';$('r-rank').textContent=g.won?STAGES[4].name:nameOf(g.best);
  $('r-detail').textContent=(g.stage+1)+'번째 바다 · 이긴 물고기 '+g.ate+'마리 · 아이템 '+g.picked+'개';$('r-best').textContent=(r.newBest?'새 기록! ':'')+'가장 자랐을 때 '+cmText(save.mm/10)+'cm'+(save.wins?' · 다 자란 횟수 '+save.wins:'');
  const a=$('again');a.textContent=g.stage&&!g.won?'이 바다부터 다시':'한 번 더 헤엄치기';a.dataset.sea=g.stage&&!g.won?g.stage:0;a.focus();
 }
 function seas(){const box=$('t-seas');box.replaceChildren();box.hidden=!save.sea;STAGES.forEach((S,i)=>{const b=document.createElement('button');b.type='button';b.textContent=i+1;b.disabled=i>save.sea;b.setAttribute('aria-label',(i+1)+'번째 '+S.sea+(b.disabled?', 아직 못 가요':'부터 시작'));b.dataset.sea=i;b.onclick=()=>start(null,i);box.append(b);});}
 function title(){g=null;cancelAnimationFrame(raf);raf=0;only('title');$('t-best').textContent=save.mm?'나의 기록 · '+cmText(save.mm/10)+'cm · '+nameOf(save.mm/10)+(save.wins?' · 다 자란 횟수 '+save.wins:''):'';seas();sound();modes();}
 function sound(){for(const id of['sound','sound2']){const b=$(id);b.setAttribute('aria-pressed',String(save.sound));b.textContent=save.sound?'소리 · 켜짐':'소리 · 꺼짐';}}
 function modes(){const pc=!touchy();for(const m of document.querySelectorAll('.j2-modes'))m.hidden=pc;for(const b of document.querySelectorAll('[data-mode]')){const on=b.dataset.mode===save.mode;b.setAttribute('aria-pressed',String(on));}for(const p of document.querySelectorAll('.j2-how'))p.textContent=pc?'마우스를 따라 헤엄쳐요. 화살표 키도 돼요. 누르거나 스페이스를 누르면 쌩!':HOW[save.mode]+'. 손을 떼도 계속 헤엄쳐요. 다른 손가락으로 누르면 쌩!';}
 for(const b of document.querySelectorAll('[data-mode]'))b.onclick=()=>{save.mode=b.dataset.mode;keep();modes();};
 function pause(on){if(!g||g.state!=='play')return;paused=on;if(on){letGo();only('pause-panel');$('resume').focus();}else{only(null);go();}}
 for(const id of['sound','sound2'])$(id).onclick=()=>{save.sound=!save.sound;keep();sound();if(save.sound)wake();else if(window.DokdoLoud&&window.DokdoLoud.stop)window.DokdoLoud.stop();};
 $('start').onclick=()=>start();$('again').onclick=()=>start(null,+$('again').dataset.sea||0);$('home').onclick=title;$('pause').onclick=()=>pause(true);$('resume').onclick=()=>pause(false);$('restart').onclick=()=>start();$('quit').onclick=()=>{paused=false;g.state='over';finish();};
 const bb=$('boost');bb.addEventListener('pointerdown',e=>{e.preventDefault();press=true;try{bb.setPointerCapture(e.pointerId);}catch(x){}});for(const k of['pointerup','pointercancel','lostpointercapture'])bb.addEventListener(k,()=>{press=false;});bb.addEventListener('contextmenu',e=>e.preventDefault());
 const at=e=>{const r=cv.getBoundingClientRect();return{x:e.clientX-r.left,y:e.clientY-r.top};};
 cv.addEventListener('pointerdown',e=>{if(!g||g.state!=='play'||paused)return;e.preventDefault();const p=at(e);try{cv.setPointerCapture(e.pointerId);}catch(x){}
  if(e.pointerType==='mouse'){mouse=p;press=true;return;}
  if(hand||save.mode==='stick'){second.add(e.pointerId);return;}/* 다른 손가락으로 아무 데나 누르면 쌩! */
  twice=performance.now()-lastUp<300;/* 톡톡 두 번 누르고 있어도 쌩! */hand={id:e.pointerId,touch:true,o:{...p},...p};});
 cv.addEventListener('pointermove',e=>{const p=at(e);if(e.pointerType==='mouse'){mouse=p;return;}if(hand&&hand.id===e.pointerId){hand.x=p.x;hand.y=p.y;}});
 cv.addEventListener('pointerleave',e=>{if(e.pointerType==='mouse')mouse=null;});
 for(const k of['pointerup','pointercancel'])cv.addEventListener(k,e=>{if(e.pointerType==='mouse'){press=false;return;}if(hand&&hand.id===e.pointerId){hand=null;twice=false;lastUp=performance.now();}second.delete(e.pointerId);});
 cv.addEventListener('contextmenu',e=>e.preventDefault());
 const kk=e=>/^Key[A-Z]$/.test(e.code||'')?e.code[3].toLowerCase():e.key;/* 한글 입력 상태에서도 WASD와 P가 먹게 */
 addEventListener('keydown',e=>{if(!g||g.state!=='play')return;if(e.key==='Escape'||kk(e)==='p'){pause(!paused);return;}if(paused)return;if([' ','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.key))e.preventDefault();if(/^Arrow|^[wasd]$/.test(kk(e)))mouse=null;keys[kk(e)]=true;});
 addEventListener('keyup',e=>{keys[kk(e)]=false;});addEventListener('blur',letGo);
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&g&&g.state==='play'&&!paused)pause(true);});
 addEventListener('resize',size);if(window.ResizeObserver)new ResizeObserver(size).observe(cv);size();title();
 api.test={game:()=>g,start,get save(){return save;},hand:()=>hand,steer,paused:()=>paused,ready:()=>!!data,cam:()=>cam};
}
const api={KEY,START,FULL,EDGE,HEARTS,RIVALS,KINDS,STAGES,FOOD,BAD,BAD_NAME,ITEMS,ITEM_IDS,PLANKTON,SHRIMP,REACH,CRUISE,BOOST,USE,PAL_MAX,MODES,radius,speedOf,beats,cmOf,nameOf,create,step,hunters,bodyOf,GIANT,take,bump,rescue,labelOf,dragVector,pickQuestion,cleanSave,record,rng,boot};
return api;
});
