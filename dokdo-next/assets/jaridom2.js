/* 고래의 꿈 (처음 이름은 「자리돔 2 · 커지는 바다」. 파일 이름과 저장 키는 기록이 이어지게 그대로 둔다)
   2027-01-05 교수님: "고래의 꿈으로 하고 고래까지 커지게 하자". 상어 다음에 밍크고래와 참고래의 바다 네 곳.
   새끼 고래가 잠들어 0.5cm 물고기가 되는 꿈을 꾸고(첫 장면), 참고래가 될 때 잠에서 깬다(교수님 승인).
   (2027-01-01 교수님: "먹으면 커지고, 어떤 걸 먹으면 작아지고, 상대가 쓰러지면 그걸 먹고 내가 커지고").
   2027-01-02 다시 짬: "아이템이 다양해야", "부스터도", "조작이 너무 힘들어", "어장이 몸이 커지는 만큼 조금씩 커져야", "플랑크톤을 먹는 새끼부터 자라나는 모습", "너무 쉽게 멈춘다".
   다 자라면 바다가 넓어지고 나는 다시 작아 보인다. 그 바다에는 다른 물고기와 다른 규칙이 있다.
   2027-01-03 더함: "몸을 2배로 키우는 아이템", "다른 애들도 새우 먹어 가지고 몸을 키우려고", "목표를 명확하게", "뭘 먹으면 친구를 호출 … 몇 초 동안 보호", "5초 무적".
   2027-01-04 더함: "다 자라면 끝이 아니고 다음 단계 고기로 … 20단계까지", "마지막에는 청새치, 상어", "상어도 자리돔한테 먹힐 수도 있어, 작으면 … 그런 세계관". 종류가 아니라 크기가 이기는 바다다.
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
 {name:'방어',body:'#4f78a8',belly:'#eef3c4',long:1.5,tall:.78},{name:'혹돔',body:'#9a4f45',belly:'#d9a892',long:1.2,tall:1.02,hump:true},
 {name:'청새치',body:'#27559a',belly:'#e4eef6',long:1.7,tall:.66,bill:true},{name:'청상아리',body:'#5d7690',belly:'#f0f4f6',long:1.6,tall:.7,shark:true},{name:'자리돔',body:'#9a7327',belly:'#f3dca0',dot:true},
 {name:'밍크고래',body:'#47596b',belly:'#eef3f6',long:1.75,tall:.82,whale:true,band:true},{name:'참고래',body:'#39505f',belly:'#dfe8ec',long:1.95,tall:.78,whale:true},{name:'대왕오징어',body:'#b5544e',belly:'#e59a86',long:1.5,tall:.8,squid:true}];
/* 내가 되는 물고기 열한 가지와 고래 두 가지. kind는 KINDS 자리, fact는 자료에 있는 것만, gift는 놀이를 위해 지은 재주.
   hp 기운, use 쌩 힘 쓰는 정도, fill 힘 차는 빠르기, fast 헤엄 빠르기, edge 이기는 데 필요한 차이, eat 먹은 것이 몸이 되는 비율, guard 몇 초마다 한 번 막기, net 그물을 지나감, gulp 먹이를 빨아들이는 거리가 늘어남 */
const SPECIES=[
 {kind:10,name:'자리돔',max:17,fact:'2006년 뒤 독도 바다에서 가장 흔해진 물고기 가운데 하나예요. 무리 지어 살아요.',gift:'친구를 부르면 줄지어 따라와요'},
 {kind:1,name:'망상어',max:24,fact:'자리돔, 용치놀래기와 함께 독도 바다에서 늘어난 물고기예요.',gift:'기운이 하나 더 많아요',hp:4},
 {kind:0,name:'용치놀래기',max:34,fact:'자리돔, 망상어와 함께 독도 바다에서 늘어난 물고기예요.',gift:'힘이 두 배 빨리 차요',fill:2},
 {kind:3,name:'말쥐치',max:35,say:'이 놀이에서는 35cm까지',fact:'바닷물이 따뜻해지면서 늘었고, 바위가 많은 곳에 살아요.',gift:'15초마다 한 번 저절로 막아요',guard:15},
 {kind:2,name:'벵에돔',max:50,fact:'어린 벵에돔은 동도와 서도 사이 얕은 바닷말 숲에서 자라요.',gift:'먹으면 더 많이 자라요',eat:1.25},
 {kind:5,name:'연어병치',max:50,say:'50cm쯤 되는 것도 있어요',fact:'독도 바닷속 가지초 둘레를 떼 지어 헤엄쳐요.',gift:'헤엄이 조금 더 빨라요',fast:1.1},
 {kind:4,name:'돌돔',max:80,fact:'어린 돌돔은 동도와 서도 사이 얕은 바닷말 숲에 살아요.',gift:'그물에 걸리지 않아요',net:true},
 {kind:7,name:'혹돔',max:80,say:'80cm가 넘는 것도 있어요',fact:'독도 둘레에서 가장 큰 물고기로 알려졌어요. 밤에는 바위틈이나 굴속에서 자요.',gift:'박치기! 비슷한 크기도 이겨요',edge:1.02},
 {kind:6,name:'방어',max:150,fact:'독도의 바위가 많은 바다에서 볼 수 있어요.',gift:'쌩을 두 배 오래 해요',use:.5},
 {kind:8,name:'청새치',max:290,say:'이 놀이에서는 290cm까지',fact:'290cm쯤 되는 것이 흔한 아주 큰 물고기예요. 독도에 산다는 기록은 찾지 못했어요.',gift:'이 놀이에서 제일 빨라요',fast:1.22},
 {kind:9,name:'청상아리',max:300,say:'이 놀이에서는 300cm까지',fact:'상어예요. 동해에서 3m짜리가 잡힌 적이 있어요.',gift:'힘이 세고 기운이 하나 더 많아요',hp:4,edge:1.05},
 {kind:11,name:'밍크고래',max:700,say:'동해에서 7m짜리가 발견됐어요',fact:'고래는 물고기가 아니에요. 허파로 숨을 쉬러 물 위로 올라와요. 사람은 물속에서 숨을 쉴 수 없으니 따라 하지 않아요!',gift:'큰 입으로 먹이를 한꺼번에 빨아들여요',hp:4,gulp:70},
 {kind:12,name:'참고래',wake:'잠에서 깼어요! 나는 아직 어린',max:2300,say:'23m쯤 돼요',fact:'지구에서 두 번째로 큰 동물이에요. 2022년 동해에서 살아 있는 모습이 카메라에 담겼어요.',gift:'먹이를 더 멀리서 빨아들여요',hp:4,gulp:110}];
/* 바다 스물네 곳. [물고기, 이름, 처음 cm, 끝 cm, 넓이, 작은 쪽, 큰 쪽, 규칙, 위 색, 아래 색, 안내]
   규칙: kelp 바닷말 숨기 · flow 물살 · dash 방어 떼 · pals 친구 · net 큰 그물 · jelly 해파리 · whirl 소용돌이 · dark 깜깜한 바다 · storm 바뀌는 큰 물살 · boss 대장 · air 숨 쉬는 자리에 들러야 함(고래) */
const SEAS=[
 [0,'플랑크톤 바다',.5,1.5,1500,[0,1],[1],'','#56b3c4','#1f6f8b','플랑크톤을 먹고 자라요'],
 [0,'바닷말 숲',1.5,4,2000,[0,1],[2,3],'kelp','#3a9a92','#14524f','바닷말 속에 숨으면 큰 물고기가 못 찾아요'],
 [0,'바위 골짜기',4,8,2500,[0,1,9],[3,4],'flow','#2f7fa3','#0f3f5f','화살표 물살을 타면 빨라져요'],
 [0,'넓은 바다',8,12,3100,[1,2,9],[4,6],'dash','#2a68a0','#0c2b52','빨간 줄이 보이면 비켜요! 방어 떼가 지나가요'],
 [0,'독도 앞바다',12,17,3800,[2,3,8,9],[4,6,7],'pals net','#3c86b8','#123a63','친구를 모아요. 큰 그물이 오면 가운데 틈으로!'],
 [1,'해파리 바다',6,13,2300,[10,0],[2,3],'jelly','#6a8fd0','#2a3f7c','해파리에 닿으면 찌릿! 사이로 헤엄쳐요'],
 [1,'해파리 숲',13,24,2700,[10,0,9],[3,4,7],'jelly kelp','#4f9f9a','#1f4a5c','해파리를 피해 바닷말에 숨어요'],
 [2,'소용돌이 바다',8,20,2500,[10,1],[2,4],'whirl','#3f9fc0','#174a72','소용돌이 둘레에는 새우가 많아요. 가운데는 위험해요!'],
 [2,'빠른 물목',20,34,2900,[10,1,8],[4,5],'whirl flow','#3a8fb5','#123f60','물살을 타고, 소용돌이 가운데는 비켜 가요'],
 [3,'깜깜한 바다',12,35,2500,[10,0,1],[4,7],'dark','#24506e','#0a1f33','어두워요. 빨간 눈이 보이면 달아나요!'],
 [4,'바람 부는 바다',14,30,2700,[10,0,3],[4,6],'storm','#5d93a8','#24506b','바람이 바뀌면 물살 방향도 바뀌어요'],
 [4,'거친 바다',30,50,3100,[0,3,9],[6,7],'storm net','#4b7f99','#1b3f58','큰 물살 속에서 그물 틈을 찾아요'],
 [5,'가지초 둘레',18,50,2800,[10,2,3],[6,7],'dark jelly','#2c4f78','#0c1c38','어둠 속에서 해파리가 빛나요'],
 [6,'바위 지대',20,45,2900,[0,3,2],[6,7],'dash kelp','#3d8f8c','#154b55','빨간 줄이 보이면 비켜요! 바닷말에도 숨을 수 있어요'],
 [6,'깊은 물목',45,80,3200,[2,3,5],[6,7,8],'net whirl','#2f74a0','#0e2f52','돌돔은 그물을 그냥 지나가요. 소용돌이 가운데만 조심해요'],
 [7,'대장의 바다',25,80,3000,[2,4,5],[6,7,8],'boss kelp','#347a86','#123c4c','대장을 만나면 달아나요. 두 배로 커지면 이길 수 있어요!'],
 [8,'먼바다',40,90,3300,[10,4,5],[7,8,9],'pals storm','#3b7fb8','#123763','방어 친구를 모아 큰 물살을 건너요'],
 [8,'큰 그물 바다',90,150,3600,[4,5,7],[8,9],'pals net flow','#2d6aa8','#0e2b55','친구와 물살을 타고 그물 틈으로 지나가요'],
 [9,'푸른 먼바다',90,290,3800,[4,6,7],[9],'whirl net jelly','#2b78c2','#0c2f66','이 놀이에서 제일 빨라요. 마음껏 달려요!'],
 [10,'상어의 바다',100,300,3800,[6,7,8],[9,8],'boss storm dash','#3a6f9e','#0b2340','대장 상어를 피하며 300cm까지! 그다음은 고래예요'],
 /* 다른 고래는 겨루는 상대로 내지 않고 친구로만 나온다 */
 [11,'숨 쉬는 바다',250,450,3800,[6,5,7],[9,8],'air','#4f9cc4','#123f66','고래는 숨을 쉬어요. 숨이 모자라면 빛기둥으로 가요!'],
 [11,'고래 친구들',450,700,3800,[6,8,9],[9,13],'air pals flow','#3f8fc0','#0f3760','고래 친구를 모아 함께 헤엄쳐요. 숨도 잊지 마세요'],
 [12,'깊고 어두운 바다',650,1400,3800,[6,8,9],[13,9],'air dark jelly','#1f4a72','#071a30','어두운 곳에서도 빛기둥은 보여요. 거기서 숨을 쉬어요'],
 [12,'고래의 꿈',1400,2300,3800,[6,8,9],[13,9],'air net boss storm','#3d86b8','#0a2544','대장 대왕오징어와 큰 그물을 피해 23m까지!']];
/* 어려움: 뒤로 갈수록 거칠고, 새 물고기가 되면 한 숨 쉬어 간다. pace 다른 물고기 빠르기, see 나를 알아채는 거리, grow 먹은 것이 몸이 되는 비율, big 나보다 큰 물고기 수, bad 쓰레기 수, smart 새우를 알아보는 정도(낮을수록 자주 놓친다) */
const PACE=[.5,.74,.94,.97,1.01,.84,.92,.87,.95,.88,.92,.98,.93,.95,1,.96,1.01,1.04,1.04,1,.98,1.05,1.03,.97],BIG=[1,3,5,5,6,4,5,4,6,4,5,6,5,5,6,5,6,7,6,5,6,8,7,5],GROW=[.33,.26,.23,.21,.19,.25,.22,.24,.22,.23,.23,.21,.23,.22,.2,.21,.21,.19,.2,.19,.16,.14,.14,.17];
const STAGES=SEAS.map(([who,sea,a,b,size,small,large,rule,top,bot,tip],i)=>{const S={who,sea,tip,name:SPECIES[who].name,cm:[a,b],size,small,large,top,bot,pace:PACE[i],big:BIG[i],grow:GROW[i],see:i?Math.round(230+i*9):150,bad:[3,6,10,13,15][i]||9+Math.round(i*.25),smart:Math.min(.5,.12+.08*Math.min(i,4)+.005*i),young:i<2};for(const k of rule.split(' ').filter(Boolean))S[k]=true;return S;});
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
const powerOf=f=>f.m*(f.giant>1.4?POWER:1),beats=(a,b)=>b.boss?a.giant>1.4:a.boss?!(b.giant>1.4):powerOf(a)>=powerOf(b)*(a.edge||EDGE),bodyOf=f=>radius(f.m)*(f.giant||1);
/** 화면에 보이는 몸길이(cm). 바다가 바뀌어도 줄지 않고 이어진다. */
const cmOf=(stage,m)=>{const[a,b]=STAGES[stage].cm;return a+(b-a)*clamp((m-START)/(FULL-START),0,1);},cmText=v=>v<100?(Math.round(v*10)/10).toFixed(1):String(Math.round(v)),gift=g=>SPECIES[STAGES[g.stage].who];
/** 길이를 [숫자, 단위]로. 고래의 바다에서는 m로 적는다. */
const lenOf=(stage,cm)=>STAGES[stage].cm[1]>300?[(Math.round(cm/10)/10).toFixed(1),'m']:[cmText(cm),'cm'],goalOf=i=>{const b=STAGES[i].cm[1];return b>300?b/100+'m':b+'cm';};
const sizeOf=g=>STAGES[g.stage].size;
/** 나에게서 min~max 떨어진, 바다 안의 한 자리. */
function spot(g,min,max){const W=sizeOf(g);for(let i=0;i<40;i++){const a=g.R()*TAU,d=min+g.R()*(max-min),x=g.me.x+Math.cos(a)*d,y=g.me.y+Math.sin(a)*d;if(x>50&&y>50&&x<W-50&&y<W-50)return[x,y];}return[g.me.x<W/2?W-120:120,g.me.y<W/2?W-120:120];}
/* 고래의 숨: 25초쯤 버티고, 빛기둥 안에서 금세 찬다 */
const VENT=105,AIR_OUT=100/25,AIR_IN=75;
const maxHp=g=>SPECIES[STAGES[g.stage].who].hp||HEARTS;
function create(seed,stage){
 const g={seed:seed>>>0||1,R:rng(seed),t:0,state:'play',stage:clamp(Math.floor(stage)||0,0,STAGES.length-1),me:{id:0,x:0,y:0,a:0,m:START,mine:true},hearts:maxHp({stage:clamp(Math.floor(stage)||0,0,STAGES.length-1)}),guardT:0,jelly:[],whirls:[],wind:null,boss:0,air:100,gasp:0,vents:[],energy:100,fish:[],food:[],bad:[],items:[],kelp:[],flows:[],pals:[],trail:[],fx:{},gate:null,ally:null,rush:null,rushT:9,sweep:null,sweepT:12,itemT:5,best:0,ate:0,hurt:0,picked:0,asked:false,inv:3,slow:0,boosting:false,hidden:false,nid:1,view:0,won:false,by:'',events:[]};
 g.from=g.stage;enter(g);return g;
}
/** 새 바다에 들어선다: 바다는 넓어지고, 나는 그 바다에서 다시 작은 물고기다. */
function enter(g){
 const S=STAGES[g.stage],W=S.size,me=g.me;me.x=me.y=W/2;me.m=START;g.peak=START;me.edge=gift(g).edge;g.guardT=0;g.jelly=[];g.whirls=[];g.vents=[];g.air=100;g.boss=S.boss?6:0;g.wind=S.storm?{a:g.R()*TAU,t:9,v:0}:null;g.fish=[];g.food=[];g.bad=[];g.items=[];g.kelp=[];g.flows=[];g.trail=[];g.rush=g.sweep=g.gate=null;g.rushT=9;g.sweepT=12;g.asked=false;g.inv=3;g.itemT=4;g.pals=S.pals?g.pals.filter(p=>p.on):[];
 const ring=(n,f)=>{for(let i=0;i<n;i++){const a=i/n*TAU*2.4+g.stage,d=250+i/n*(W*.44-250);f(W/2+Math.cos(a)*d,W/2+Math.sin(a)*d,i);}};
 if(S.jelly)ring(Math.round(W/170),(x,y)=>g.jelly.push({x,y,ph:g.R()*TAU,a:g.R()*TAU}));if(S.whirl)ring(5,(x,y)=>g.whirls.push({x:clamp(x+90,260,W-260),y:clamp(y,260,W-260),r:235}));
 for(let i=0,n=S.kelp?Math.round(W/165):0;i<n;i++){const a=i/n*TAU*2.4,d=230+i/n*(W*.44-230);g.kelp.push({x:W/2+Math.cos(a)*d,y:W/2+Math.sin(a)*d,r:78+g.R()*34,ph:g.R()*TAU});}
 if(S.air)ring(9,(x,y)=>g.vents.push({x:clamp(x,160,W-160),y:clamp(y,160,W-160),r:VENT}));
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
 /* 소용돌이 둘레에는 새우가 몰린다: 위험한 만큼 얻는다 */
 for(const q of g.whirls)if(Math.hypot(q.x-me.x,q.y-me.y)<far&&g.food.filter(f=>f.k==='shrimp'&&Math.hypot(f.x-q.x,f.y-q.y)<q.r).length<2){const a=g.R()*TAU,d=q.r*(.5+g.R()*.35);g.food.push({k:'shrimp',x:q.x+Math.cos(a)*d,y:q.y+Math.sin(a)*d,ph:g.R()*TAU});}
 for(;s<SHRIMP;s++){const[x,y]=spot(g,300,NEAR);g.food.push({k:'shrimp',x,y,ph:g.R()*TAU});}
 while(g.bad.length<S.bad){const[x,y]=spot(g,g.t===0?300:Math.max(520,g.view),Math.max(NEAR,g.view+200)),r=g.R();g.bad.push({k:r<.5?'bag':r<.82?'bottle':'net',x,y,a:g.R()*TAU,ph:g.R()*TAU});}
}
/** 지금 나를 쫓아오는 큰 물고기 수. 둘이 넘으면 나를 지켜 줄 아이템이 가는 쪽 앞에 나타난다. */
const hunters=g=>g.fish.filter(f=>f.mode==='hunt'&&f.at==='me'&&beats(f,g.me)&&Math.hypot(f.x-g.me.x,f.y-g.me.y)<420).length;
function spotAhead(g){const W=sizeOf(g),me=g.me,d=240+g.R()*80,a=me.a+(g.R()-.5)*.7;return[clamp(me.x+Math.cos(a)*d,60,W-60),clamp(me.y+Math.sin(a)*d,60,W-60)];}
function addItem(g){let pool=ITEM_IDS.filter(k=>k!=='heart'||g.hearts<maxHp(g));const chased=hunters(g)>1;if(chased)pool=['star','call','giant','shield'];else if(g.hearts<2&&g.R()<.5)pool=['heart'];else if(g.fish.some(f=>f.boss)&&!g.items.some(o=>o.k==='giant')&&g.R()<.5)pool=['giant'];const[x,y]=chased?spotAhead(g):spot(g,240,620);g.items.push({k:pool[Math.floor(g.R()*pool.length)],x,y,ph:g.R()*TAU,life:26});}
function spill(g,x,y,v,spread){const W=sizeOf(g),n=clamp(Math.round(v/3),1,12),each=v/n;for(let i=0;i<n;i++){const a=g.R()*TAU,d=g.R()*spread;g.food.push({k:'bit',v:each,x:clamp(x+Math.cos(a)*d,20,W-20),y:clamp(y+Math.sin(a)*d,20,W-20),ph:g.R()*TAU});}}
function move(g,f,dt,want,speed,turn=5){const W=sizeOf(g);if(want!=null)f.a+=clamp(wrap(want-f.a),-turn*dt,turn*dt);f.x+=Math.cos(f.a)*speed*dt;f.y+=Math.sin(f.a)*speed*dt;for(const q of g.flows)if(Math.abs(f.y-q.y)<q.h/2)f.x+=q.v*dt;if(g.wind&&!f.boss){f.x+=Math.cos(g.wind.a)*g.wind.v*dt;f.y+=Math.sin(g.wind.a)*g.wind.v*dt;}f.x=clamp(f.x,16,W-16);f.y=clamp(f.y,16,W-16);}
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
 if(gift(g).guard&&g.guardT<=0){g.guardT=gift(g).guard;g.inv=1.6;g.events.push({t:'shield'});return true;}
 if(g.fx.shield>0){g.fx.shield=0;g.inv=1.6;g.events.push({t:'shield'});return true;}
 const on=g.pals.filter(p=>p.on);if(on.length>=4){on.slice(-4).forEach(p=>{p.on=false;p.a=g.R()*TAU;});g.inv=2;g.events.push({t:'pals',n:4});return true;}
 g.hearts--;const was=me.m;me.m=Math.max(START*.7,me.m*.75);g.inv=2.6;const a=Math.atan2(me.y-fy,me.x-fx),W=sizeOf(g);me.a=a;me.x=clamp(me.x+Math.cos(a)*46,16,W-16);me.y=clamp(me.y+Math.sin(a)*46,16,W-16);
 g.events.push({t:'bump',name:by,v:me.m-was});if(g.hearts<1){g.hearts=0;g.state=g.asked?'over':'ask';}return true;
}
/** 한 걸음. input: {a: 가고 싶은 쪽(라디안) 또는 null(손을 뗌: 가던 쪽으로 계속 헤엄친다), power: 0~1, boost: 쌩!} */
function step(g,dt,input){
 if(g.state!=='play')return g;dt=Math.min(.05,dt);g.t+=dt;g.events.length=0;g.inv=Math.max(0,g.inv-dt);g.slow=Math.max(0,g.slow-dt);{const star=g.fx.star>0;for(const k in g.fx)g.fx[k]=Math.max(0,g.fx[k]-dt);if(star&&!g.fx.star)g.inv=Math.max(g.inv,1.4);}/* 끝나자마자 부딪히지 않게 */
 const S=STAGES[g.stage],W=S.size,me=g.me,P=gift(g),free=g.fx.boost>0,want=!!(input&&input.boost);
 if(!want&&g.energy>=12)g.tired=false;g.boosting=free||want&&!g.tired&&g.energy>0;if(g.boosting&&!free){g.energy=Math.max(0,g.energy-USE*(P.use||1)*dt);if(!g.energy)g.tired=true;}else g.energy=Math.min(100,g.energy+FILL*(P.fill||1)*dt);
 const idle=!input||input.a==null,pw=g.boosting?1:idle?CRUISE:clamp(input.power==null?1:input.power,.35,1);
 move(g,me,dt,idle?null:input.a,speedOf(me.m)*(P.fast||1)*(g.boosting?BOOST:pw)*(g.slow>0?.5:S.air&&!g.air?.75:1),11);
 if(idle){/* 손을 떼고 있으면 벽에 붙어 서지 않고 돌아 나온다 */const cx=Math.cos(me.a),cy=Math.sin(me.a);if(me.x<20&&cx<0||me.x>W-20&&cx>0)me.a=Math.PI-me.a;if(me.y<20&&cy<0||me.y>W-20&&cy>0)me.a=-me.a;}
 g.hidden=!g.boosting&&inKelp(g);
 const calmer=g.fx.slow>0?.4:1;
 for(const f of g.fish){f.think-=dt;if(f.boss&&f.think<=0&&!g.hidden&&g.inv<=0&&!(g.fx.star>0)&&!g.ally&&!(me.giant>1.4)){f.think=.35;f.tx=me.x;f.ty=me.y;f.mode='hunt';f.at='me';}if(f.think<=0){f.think=.3+g.R()*.25;think(g,f);}move(g,f,dt,Math.atan2(f.ty-f.y,f.tx-f.x),speedOf(f.m)*S.pace*calmer*(f.mode==='flee'?1.05:f.mode==='hunt'?1+.02*Math.min(g.stage,4):.6));}
 const wide=g.fx.giant>0?GIANT:1;me.giant=(me.giant||1)+(wide-(me.giant||1))*Math.min(1,dt*7);if(g.fx.giant>0)g.wasGiant=true;else if(g.wasGiant){g.wasGiant=false;g.inv=Math.max(g.inv,1.4);}
 const r=bodyOf(me),grow=S.grow*(P.eat||1)*(g.fx.twice>0?2:1)*(1+.03*g.pals.filter(p=>p.on).length);
 if(g.fx.magnet>0)for(const o of g.food){const d=Math.hypot(o.x-me.x,o.y-me.y);if(d<270&&d>1){const k=Math.min(d,430*dt)/d;o.x+=(me.x-o.x)*k;o.y+=(me.y-o.y)*k;}}
 else for(const o of g.food){const d=Math.hypot(o.x-me.x,o.y-me.y);if(d<r+REACH+34+(P.gulp||0)&&d>1){const k=Math.min(d,(P.gulp?300:150)*dt)/d;o.x+=(me.x-o.x)*k;o.y+=(me.y-o.y)*k;}}/* 입 가까이 온 먹이는 빨려 온다 */
 for(let i=g.food.length-1;i>=0;i--){const o=g.food[i];if(Math.hypot(o.x-me.x,o.y-me.y)<r+REACH){const v=(o.k==='bit'?o.v:FOOD[o.k])*grow;me.m+=v;g.energy=Math.min(100,g.energy+(o.k==='shrimp'?12:1.2));g.food.splice(i,1);g.events.push({t:'eat',k:o.k,v});}}
 if(g.inv<=0)for(let i=g.bad.length-1;i>=0;i--){const o=g.bad[i];if(Math.hypot(o.x-me.x,o.y-me.y)<r*.7+6){g.bad.splice(i,1);if(g.fx.star>0||g.ally||o.k==='net'&&P.net)continue;if(g.fx.shield>0){g.fx.shield=0;g.events.push({t:'shield'});continue;}const was=me.m;me.m=Math.max(START*.7,me.m+BAD[o.k]);g.hurt++;if(o.k==='net')g.slow=1.1;g.events.push({t:'bad',k:o.k,v:me.m-was});}}
 // 아이템
 g.itemT-=dt;if(g.itemT<=0){if(g.items.length>2&&hunters(g)>1)g.items.shift();if(g.items.length<3)addItem(g);g.itemT=5.5+g.R()*3;}
 for(const o of g.items)o.life-=dt;g.items=g.items.filter(o=>{if(Math.hypot(o.x-me.x,o.y-me.y)<r+30){take(g,o.k);return false;}return o.life>0;});
 // 들이받기: 나와 물고기, 물고기끼리
 for(const f of g.fish){const d=Math.hypot(f.x-me.x,f.y-me.y),R1=Math.max(r,radius(f.m)),R2=Math.min(r,radius(f.m));if(d>R1-R2*.1)continue;
  if(beats(me,f)){f.gone=true;const v=f.boss?16:f.m*.18*grow;me.m+=v;g.ate++;spill(g,f.x,f.y,Math.min(18,f.m*.3),radius(f.m)+24);g.events.push({t:f.boss?'boss':'win',name:labelOf(g,f),v});}
  else if(beats(f,me)&&(g.fx.star>0||g.ally)){f.think=1.4;f.tx=f.x+(f.x-me.x)*8;f.ty=f.y+(f.y-me.y)*8;f.mode='flee';const a=Math.atan2(f.y-me.y,f.x-me.x);f.x=clamp(f.x+Math.cos(a)*34,16,W-16);f.y=clamp(f.y+Math.sin(a)*34,16,W-16);f.a=a;g.events.push({t:'shove'});}
  else if(beats(f,me)&&!g.hidden){if(bump(g,labelOf(g,f),f.x,f.y)){f.think=1.6;f.tx=f.x+(f.x-me.x)*6;f.ty=f.y+(f.y-me.y)*6;f.mode='roam';if(g.state!=='play')break;}}}
 /* 다른 물고기도 새우를 먹으면 자란다 */
 for(const f of g.fish){if(f.gone||f.boss)continue;const q=radius(f.m)+8;for(let i=g.food.length-1;i>=0;i--){const o=g.food[i];if(o.k==='shrimp'&&Math.abs(o.x-f.x)<q&&Math.hypot(o.x-f.x,o.y-f.y)<q){g.food.splice(i,1);f.m=Math.min(FULL*2,f.m*1.14+3);g.stolen=(g.stolen||0)+1;g.events.push({t:'rival',x:f.x,y:f.y-radius(f.m)});}}}
 if(g.ally)allyStep(g,dt,W);
 g.fish=g.fish.filter(f=>!f.gone&&Math.hypot(f.x-me.x,f.y-me.y)<1700);if(g.fish.length<RIVALS)addFish(g);
 if(S.boss&&!g.fish.some(f=>f.boss)&&(g.boss-=dt)<=0){const[x,y]=spot(g,Math.max(700,g.view),NEAR+200);g.fish.push({id:g.nid++,x,y,a:0,m:230,kind:S.who===12?13:S.who===10?9:7,think:1,tx:x,ty:y,care:false,boss:true});g.boss=STAGES[g.stage].who>=10?34:24;g.events.push({t:'bossin'});}
 if(g.state==='play')hazards(g,dt,S,W,r);schools(g,dt,S,r);
 g.best=cmOf(g.stage,g.peak=Math.max(g.peak,me.m));if(Math.floor(g.t*4)!==Math.floor((g.t-dt)*4))stock(g);
 /* 목표: 다 자라면 다음 바다로 가는 물길이 열린다. 갑자기 넘어가지 않고, 내가 들어갈 때 넘어간다 */
 if(me.m>=FULL&&g.state==='play'){me.m=FULL;if(g.stage===STAGES.length-1){g.won=true;g.state='over';g.events.push({t:'goal'});}
  else if(!g.gate){const[x,y]=spot(g,330,480);g.gate={x:clamp(x,120,W-120),y:clamp(y,120,W-120)};g.events.push({t:'full'});}}
 if(g.gate&&g.state==='play'&&Math.hypot(g.gate.x-me.x,g.gate.y-me.y)<r+52){const was=r;g.stage++;g.hearts=STAGES[g.stage].who!==STAGES[g.stage-1].who?maxHp(g):Math.min(maxHp(g),g.hearts+1);enter(g);me.giant=1;g.fx.giant=0;g.wasGiant=false;g.ally=null;g.fx.call=0;g.events.push({t:'stage',fresh:STAGES[g.stage].who!==STAGES[g.stage-1].who,zoom:Math.max(1.6,was/radius(START))});}
 return g;
}
/** 강치: 나를 쫓는 큰 물고기를 차례로 물리치고, 없으면 내 둘레를 돈다. 그동안은 아무도 나를 못 건드린다. */
function allyStep(g,dt,W){
 const q=g.ally,me=g.me;if(!(g.fx.call>0)){g.ally=null;g.inv=Math.max(g.inv,1.4);g.events.push({t:'bye'});return;}
 let best=null,bd=560;for(const f of g.fish)if(!f.gone&&f.m>=me.m*EDGE){/* 내가 두 배로 커져 있어도 본래 몸집으로 견준다 */const d=Math.hypot(f.x-me.x,f.y-me.y)+Math.hypot(f.x-q.x,f.y-q.y)*.4;if(d<bd){bd=d;best=f;}}
 const tx=best?best.x:me.x+Math.cos(g.t*2.2)*130,ty=best?best.y:me.y+Math.sin(g.t*2.2)*130,d=Math.hypot(tx-q.x,ty-q.y);q.a+=clamp(wrap(Math.atan2(ty-q.y,tx-q.x)-q.a),-9*dt,9*dt);const v=Math.min(470,d/dt);q.x=clamp(q.x+Math.cos(q.a)*v*dt,16,W-16);q.y=clamp(q.y+Math.sin(q.a)*v*dt,16,W-16);
 if(best&&Math.hypot(best.x-q.x,best.y-q.y)<52+radius(best.m)){best.gone=true;q.n++;spill(g,best.x,best.y,Math.min(20,best.m*.25),radius(best.m)+20);g.events.push({t:'saved',name:labelOf(g,best),x:best.x,y:best.y});}
}
/** 이름. 상어·청새치·방어도 작을 때는 새끼다. 작으면 누구든 진다. */
const labelOf=(g,f)=>(f.boss?'대장 ':[6,8,9,13].includes(f.kind)?f.m<70?'새끼 ':'':STAGES[g.stage].young&&f.m<60?'어린 ':'')+KINDS[f.kind].name;
function take(g,k){g.picked++;if(ITEMS[k].sec)g.fx[k]=ITEMS[k].sec;if(k==='boost')g.energy=100;if(k==='giant')g.inv=Math.max(g.inv,.4);if(k==='call'){const a=g.me.a+Math.PI;g.ally={x:clamp(g.me.x+Math.cos(a)*420,20,sizeOf(g)-20),y:clamp(g.me.y+Math.sin(a)*420,20,sizeOf(g)-20),a:g.me.a,n:0};}if(k==='heart')g.hearts=Math.min(maxHp(g),g.hearts+1);if(k==='sweep'){const me=g.me,n=g.bad.length;g.bad=g.bad.filter(b=>Math.hypot(b.x-me.x,b.y-me.y)>520);g.me.m+=Math.min(6,n-g.bad.length);}g.events.push({t:'item',k});}
function hazards(g,dt,S,W,r){
 const me=g.me,safe=g.inv>0||g.fx.star>0||!!g.ally;g.guardT=Math.max(0,g.guardT-dt);
 for(const q of g.jelly){q.a+=(g.R()-.5)*dt*2;q.x=clamp(q.x+Math.cos(q.a)*22*dt,40,W-40);q.y=clamp(q.y+Math.sin(q.a)*22*dt,40,W-40);if(!safe&&!(q.rest>g.t)&&Math.hypot(q.x-me.x,q.y-me.y)<r*.8+22){q.rest=g.t+2.5;if(g.fx.shield>0){g.fx.shield=0;g.events.push({t:'shield'});}else{me.m=Math.max(START*.7,me.m-4);g.slow=.9;g.events.push({t:'zap'});}}}
 for(const q of g.whirls){const dx=q.x-me.x,dy=q.y-me.y,d=Math.hypot(dx,dy)||1;if(d<q.r&&!(g.fx.star>0)){const v=(35+110*(1-d/q.r))*dt;me.x=clamp(me.x+(dx*v-dy*v*.8)/d,16,W-16);me.y=clamp(me.y+(dy*v+dx*v*.8)/d,16,W-16);
  if(d<32){const a=g.R()*TAU;me.x=clamp(q.x+Math.cos(a)*(q.r+60),16,W-16);me.y=clamp(q.y+Math.sin(a)*(q.r+60),16,W-16);me.a=a;g.slow=.8;me.m=Math.max(START*.7,me.m-3);g.inv=Math.max(g.inv,.8);g.events.push({t:'spin'});}}}
 if(S.air){/* 숨이 다 떨어져도 기운은 잃지 않는다. 느려지고 조금씩 작아질 뿐이다 */
  const was=g.air,inside=g.vents.some(v=>Math.hypot(v.x-me.x,v.y-me.y)<v.r+r*.4);g.air=clamp(g.air+(inside?AIR_IN:g.fx.star>0||g.ally?0:-AIR_OUT)*dt,0,100);/* 무적과 강치가 지켜 주는 동안은 숨도 줄지 않는다 */
  if(inside&&was<70&&!g.puff){g.puff=true;g.events.push({t:'puff'});}if(!inside&&g.air<70)g.puff=false;
  if(was>=35&&g.air<35)g.events.push({t:'airlow'});if(!g.air&&!(g.fx.star>0)&&!g.ally){me.m=Math.max(START*.7,me.m-1.5*dt);g.gasp-=dt;if(g.gasp<=0){g.gasp=6;g.events.push({t:'airout'});}}else g.gasp=0;}
 if(g.wind){const q=g.wind;q.t-=dt;if(q.t<=0){q.a+=Math.PI*(.5+g.R());q.t=7+g.R()*4;g.events.push({t:'wind'});}q.v+=((q.t<1?0:78)-q.v)*Math.min(1,dt*1.5);}
 if(S.dash){/* 방어 떼: 1.5초 전에 지나갈 길을 보여 준다 */
  if(!g.rush){g.rushT-=dt;if(g.rushT<=0){const dir=g.R()<.5?1:-1;g.rush={y:clamp(me.y,140,W-140),dir,warn:1.5,x:0};g.events.push({t:'rush'});}}
  else if(g.rush.warn>0){g.rush.warn-=dt;if(g.rush.warn<=0)g.rush.x=me.x-g.rush.dir*900;}
  else{const q=g.rush;q.x+=q.dir*760*dt*(g.fx.slow>0?.5:1);for(let i=0;i<3;i++){const x=q.x-q.dir*i*105,y=q.y+(i-1)*34;if(!g.hidden&&Math.hypot(x-me.x,y-me.y)<r+26)bump(g,'방어 떼',x,y);}if((q.x-me.x)*q.dir>1100){g.rush=null;g.rushT=6.5+g.R()*4;}}}
 if(S.net){/* 버려진 큰 그물: 천천히 밀려오고, 가운데 틈이 있다 */
  if(!g.sweep){g.sweepT-=dt;if(g.sweepT<=0){const dir=g.R()<.5?1:-1;g.sweep={x:me.x-dir*760,dir,y:clamp(me.y+(g.R()-.5)*360,260,W-260),hole:150,half:430,life:16};g.events.push({t:'net'});}}
  else{const q=g.sweep;q.x+=q.dir*118*dt*(g.fx.slow>0?.4:1);const dy=Math.abs(me.y-q.y);if(!gift(g).net&&Math.abs(q.x-me.x)<r+8&&dy<q.half&&dy>q.hole-r*.5)bump(g,'버려진 그물',q.x+q.dir*40,me.y);q.life-=dt;if((q.x-me.x)*q.dir>800||q.life<=0){g.sweep=null;g.sweepT=8+g.R()*5;}}}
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
 g.hearts=2;g.energy=100;g.air=100;g.boss=12;g.inv=3;g.rush=g.sweep=g.ally=null;g.fx={};g.rushT=g.sweepT=8;for(const f of g.fish)if(beats(f,g.me)&&Math.hypot(f.x-g.me.x,f.y-g.me.y)<420)f.gone=true;g.fish=g.fish.filter(f=>!f.gone);g.state='play';return true;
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
/** 저장. best는 1/1 판의 몸집 점수, mm는 1/2~3 판의 몸길이라 그대로 남겨 두고, 이제는 가장 멀리 간 곳을 far(바다 번호×100 + 그 바다에서 자란 정도)에 적는다. */
const progress=g=>g.won?STAGES.length*100:g.stage*100+Math.min(99,Math.floor(clamp((g.peak-START)/(FULL-START),0,1)*100));
function cleanSave(o){const n=(v,m)=>typeof v==='number'&&isFinite(v)&&v>=1?Math.min(Math.floor(v),m):0;o=o&&typeof o==='object'&&!Array.isArray(o)?o:{};/* 다섯 바다뿐이던 판에서 다 자란 기록이면 여섯째 바다를 열어 준다 */const wins=n(o.wins,99999),old=o.far===undefined,sea=old&&wins&&o.sea===4?5:n(o.sea,STAGES.length-1);/* 몸길이만 적던 기록은 그 길이만큼 온 것으로 옮긴다 */let far=o.far>STAGES.length*100?0:n(o.far,STAGES.length*100);if(old){const mm=n(o.mm,170);far=Math.min(n(o.sea,STAGES.length-1),4)*100;for(let i=0;i<5;i++){const[a,b]=STAGES[i].cm;if(mm>a*10)far=Math.max(far,i*100+Math.min(99,Math.floor((mm/10-a)/(b-a)*100+1e-6)));}}return{best:n(o.best,9999),mm:n(o.mm,170),/* 스무 바다뿐이던 판에서 상어까지 다 자랐으면 고래 바다를 열어 준다 */sea:Math.max(sea,Math.min(STAGES.length-1,Math.floor(far/100))),far,plays:n(o.plays,99999),wins,ate:n(o.ate,999999),mode:MODES.includes(o.mode)?o.mode:'drag',sound:o.sound!==false,dream:o.dream===true,used:Array.isArray(o.used)?o.used.filter(Number.isInteger).slice(-60):[]};}
function record(save,g){const s=cleanSave(save),far=progress(g),out={newBest:far>s.far};s.far=Math.max(s.far,far);s.sea=Math.max(s.sea,g.stage);s.plays++;s.ate+=g.ate;if(g.won)s.wins++;out.save=s;return out;}
/** 기록을 사람이 읽는 말로: "7번째 바다 · 망상어 18.5cm" */
const farText=far=>{if(far>=STAGES.length*100)return'꿈을 이룬 참고래 · 23m';const i=clamp(Math.floor(far/100),0,STAGES.length-1),S=STAGES[i],p=STAGES[i-1];if(p&&far%100===0&&p.who!==S.who)return i+'번째 바다 · '+p.name+' '+lenOf(i-1,p.cm[1]).join('');/* 새 물고기로 바뀌기만 했으면 다 자란 앞 물고기로 적는다 */return(i?i+1+'번째':'첫 번째')+' 바다 · '+S.name+' '+lenOf(i,S.cm[0]+(S.cm[1]-S.cm[0])*(far%100)/100).join('');};
/** 끌기 조작: 처음 누른 자리에서 얼마나, 어느 쪽으로 밀었나. 멀리 끌면 기준점이 따라와서 방향을 바로 돌릴 수 있다. */
function dragVector(o,x,y){const dx=x-o.x,dy=y-o.y,d=Math.hypot(dx,dy);if(d>56){o.x=x-dx/d*56;o.y=y-dy/d*56;}if(d<9)return null;return{a:Math.atan2(dy,dx),power:clamp(d/34,.35,1)};}

/* ───────── 화면 ───────── */
function boot(){
 const $=id=>document.getElementById(id),cv=$('sea');if(!cv)return;let c=cv.getContext('2d');const calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
 const read=()=>{try{return cleanSave(JSON.parse(localStorage.getItem(KEY)||'null'));}catch(e){return cleanSave(null);}};
 let save=read(),g=null,vw=0,vh=0,dpr=1,raf=0,last=0,paused=false,keys={},data=null,q=null,ac=null,shake=0,pops=[],cam={x:0,y:0,k:1},zoomT=0,rings=[];
 let hand=null,mouse=null,second=new Set(),lastUp=0,twice=false,press=false;/* hand 방향 잡는 손가락, second 함께 누른 손가락, press 쌩 단추·마우스 */
 const keep=()=>{try{localStorage.setItem(KEY,JSON.stringify(save));}catch(e){}},touchy=()=>!!(window.DokdoJoystick&&window.DokdoJoystick.touchy());
 const stick=window.DokdoJoystick?window.DokdoJoystick.create($('main')):null,PANELS=['title','dream','pause-panel','ask','result','meet'];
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
  if(K.squid){/* 대왕오징어: 앞으로 뻗은 다리와 뾰족한 몸통 */if(ring){c.strokeStyle=ring;c.lineWidth=Math.max(2.5,r*.13);c.beginPath();c.ellipse(0,0,L*1.35,T+r*.34,0,0,TAU);c.stroke();}
   c.strokeStyle=K.body;c.lineCap='round';for(let i=0;i<7;i++){const k=(i-3)/3,s=calm?0:Math.sin(performance.now()/160+i*1.3)*r*.16,l=i===1||i===5?1.75:1.3;c.lineWidth=Math.max(2,r*.13);c.beginPath();c.moveTo(L*.45,T*k*.5);c.quadraticCurveTo(L*.9,T*k*1.05+s,L*l,T*k*.75-s);c.stroke();}
   c.fillStyle=K.body;c.beginPath();c.moveTo(-L*1.35,0);c.lineTo(-L*.75,-T*1.05);c.lineTo(-L*.45,-T*.5);c.lineTo(-L*.45,T*.5);c.lineTo(-L*.75,T*1.05);c.closePath();c.fill();c.beginPath();c.moveTo(-L*1.3,0);c.quadraticCurveTo(-L*.3,-T*1.1,L*.3,-T*.55);c.lineTo(L*.3,T*.55);c.quadraticCurveTo(-L*.3,T*1.1,-L*1.3,0);c.fill();c.beginPath();c.ellipse(L*.4,0,L*.25,T*.55,0,0,TAU);c.fill();c.fillStyle=K.belly;c.beginPath();c.ellipse(-L*.35,T*.18,L*.45,T*.26,0,0,TAU);c.fill();
   c.fillStyle='#fff';c.beginPath();c.arc(L*.42,-T*.2,Math.max(2.4,r*.22),0,TAU);c.fill();c.fillStyle='#0b1c26';c.beginPath();c.arc(L*.45,-T*.2,Math.max(1.3,r*.13),0,TAU);c.fill();c.restore();return;}
  if(ring){c.strokeStyle=ring;c.lineWidth=Math.max(2.5,r*.13);c.globalAlpha*=.9;c.beginPath();c.ellipse(0,0,L+r*.34,T+r*.34,0,0,TAU);c.stroke();c.globalAlpha/=.9;}
  c.fillStyle=K.body;c.beginPath();c.moveTo(-L*.78,0);c.lineTo(-L*1.5,-T*.78+wag);c.quadraticCurveTo(-L*1.22,wag*.5,-L*1.5,T*.78+wag);c.closePath();c.fill();
  c.beginPath();if(K.whale){c.moveTo(-L*.62,-T*.6);c.quadraticCurveTo(-L*.56,-T*1.25,-L*.68,-T*1.3);c.quadraticCurveTo(-L*.4,-T*1.15,-L*.28,-T*.85);}else if(K.shark){c.moveTo(-L*.2,-T*.8);c.lineTo(-L*.12,-T*1.95);c.quadraticCurveTo(L*.12,-T*1.3,L*.28,-T*.78);}else if(K.bill){c.moveTo(-L*.5,-T*.7);c.quadraticCurveTo(L*.1,-T*1.2,L*.34,-T*2);c.lineTo(L*.48,-T*.7);}else{c.moveTo(-L*.45,-T*.72);c.quadraticCurveTo(0,-T*1.55,L*.42,-T*.74);}c.closePath();c.fill();
  if(K.bill){c.beginPath();c.moveTo(L*.8,-T*.26);c.lineTo(L*1.75,-T*.02);c.lineTo(L*.8,T*.2);c.closePath();c.fill();}
  c.beginPath();c.ellipse(0,0,L,T,0,0,TAU);c.fill();if(K.hump){c.beginPath();c.arc(L*.62,-T*.55,T*.46,0,TAU);c.fill();}
  c.fillStyle=K.belly;c.beginPath();c.ellipse(L*.1,T*.34,L*.74,T*.46,0,0,TAU);c.fill();
  if(K.whale){/* 턱 밑의 긴 주름과 입 */c.strokeStyle='rgba(40,60,76,.4)';c.lineWidth=Math.max(1.2,r*.05);for(const k of[.2,.42,.62]){c.beginPath();c.moveTo(L*.72,T*k*.8);c.quadraticCurveTo(L*.3,T*(k+.12),-L*.12,T*k);c.stroke();}c.strokeStyle='rgba(15,28,38,.6)';c.lineWidth=Math.max(1.6,r*.07);c.beginPath();c.moveTo(L*.97,T*.02);c.quadraticCurveTo(L*.7,T*.2,L*.44,T*.1);c.stroke();}
  if(K.stripe){c.strokeStyle=K.stripe;c.lineWidth=Math.max(2,r*.16);for(const k of[-.5,-.15,.2]){c.beginPath();c.moveTo(L*k,-T*.8);c.lineTo(L*k,T*.8);c.stroke();}}
  c.fillStyle=K.body;c.globalAlpha*=.75;c.beginPath();c.ellipse(-L*.02,T*.12,L*.24,T*.2,.5+(calm?0:Math.sin(performance.now()/140)*.25),0,TAU);c.fill();c.globalAlpha/=.75;if(K.band){c.fillStyle='#fff';c.beginPath();c.ellipse(L*.04,T*.2,L*.07,T*.17,.5,0,TAU);c.fill();}
  if(K.shark){c.strokeStyle='rgba(20,34,48,.55)';c.lineWidth=Math.max(1.5,r*.07);for(const k of[.22,.31,.4]){c.beginPath();c.moveTo(L*k,-T*.3);c.lineTo(L*(k-.04),T*.22);c.stroke();}}
  if(K.dot){c.fillStyle='#fff';c.beginPath();c.arc(-L*.52,-T*.5,Math.max(1.4,r*.13),0,TAU);c.fill();}
  if(K.sleep){c.strokeStyle='#0b1c26';c.lineWidth=Math.max(2,r*.07);c.lineCap='round';c.beginPath();c.arc(L*.62,-T*.24,r*.17,.25,Math.PI-.25);c.stroke();c.restore();return;}
  c.fillStyle='#fff';c.beginPath();c.arc(L*.6,-T*.18,Math.max(2.2,r*.2),0,TAU);c.fill();c.fillStyle='#0b1c26';c.beginPath();c.arc(L*.65,-T*.18,Math.max(1.2,r*.11),0,TAU);c.fill();c.restore();}
 const ME=[{body:'#f0cf7a',belly:'#fff6d8',long:1.1,tall:.72},{body:'#dfb24c',belly:'#fff0c4',long:1.05,tall:.85},{body:'#c79a2e',belly:'#ffeeb8',dot:true,tall:.95},{body:'#9a7327',belly:'#f3dca0',dot:true},{body:'#6f5524',belly:'#e8cf8f',dot:true,tall:1.05}];/* 자라면서 색이 짙어지고 등에 흰 점이 생긴다(놀이 그림) */
 const look0=()=>!!lookOf(g.stage).whale;
 const lookOf=i=>i<5?ME[i]:KINDS[SPECIES[STAGES[i].who].kind];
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
 function edge(icon,o,col){const dx=(o.x-cam.x)*cam.k,dy=(o.y-cam.y)*cam.k;if(Math.abs(dx)<vw/2-10&&dy<vh/2-10&&dy>95-vh/2)return;/* 위쪽은 기록판에 가린다 */const k=Math.min((vw/2-28)/Math.abs(dx||1),(vh/2-135)/Math.abs(dy||1)),x=vw/2+dx*k,y=vh/2+dy*k,z=col?25:17;c.fillStyle=col||'rgba(10,30,42,.62)';c.beginPath();c.arc(x,y,z,0,TAU);c.fill();if(col){const a=Math.atan2(dy,dx);c.beginPath();c.moveTo(x+Math.cos(a)*(z+13),y+Math.sin(a)*(z+13));c.lineTo(x+Math.cos(a+.6)*z,y+Math.sin(a+.6)*z);c.lineTo(x+Math.cos(a-.6)*z,y+Math.sin(a-.6)*z);c.fill();}c.font=(col?25:18)+'px sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillStyle='#fff';c.fillText(icon,x,y+1);c.textBaseline='alphabetic';}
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
  /* 숨 쉬는 자리: 물 위의 빛이 드는 곳 */
  for(const v of g.vents)if(seen(v.x,v.y)||seen(v.x-v.r,v.y)||seen(v.x+v.r,v.y)){const q=c.createRadialGradient(v.x,v.y,10,v.x,v.y,v.r);q.addColorStop(0,'rgba(255,253,225,.72)');q.addColorStop(1,'rgba(255,253,225,.1)');c.fillStyle=q;c.beginPath();c.arc(v.x,v.y,v.r,0,TAU);c.fill();c.strokeStyle='rgba(255,253,225,.75)';c.lineWidth=4;c.stroke();c.fillStyle='rgba(255,255,255,.75)';for(let i=0;i<6;i++){const k=calm?.5:(t*.35+i/6)%1;c.beginPath();c.arc(v.x+Math.cos(i*2.4)*v.r*.55,v.y+v.r*.6-k*v.r*1.2,3+i%3*2,0,TAU);c.fill();}}
  for(const o of g.food){if(!seen(o.x,o.y))continue;const b=calm?0:Math.sin(t*2+o.ph)*2;
   if(o.k==='plankton'){c.fillStyle='rgba(215,255,138,.24)';c.beginPath();c.arc(o.x,o.y+b,9,0,TAU);c.fill();c.fillStyle=o.ph>4?'#aef0e0':'#d7ff8a';c.beginPath();c.arc(o.x,o.y+b,4.2,0,TAU);c.fill();}
   else if(o.k==='bit'){c.fillStyle='#ffe08a';c.beginPath();c.arc(o.x,o.y+b,4+Math.min(4,o.v),0,TAU);c.fill();}
   else{c.save();c.translate(o.x,o.y+b);c.strokeStyle='#ff9aa8';c.lineWidth=6;c.lineCap='round';c.beginPath();c.arc(0,0,9,.4,Math.PI*1.25);c.stroke();c.fillStyle='#ff6f86';c.beginPath();c.arc(7,4,4.5,0,TAU);c.fill();c.strokeStyle='#ffd0d8';c.lineWidth=1.6;c.beginPath();c.moveTo(9,2);c.lineTo(19,-5);c.moveTo(9,3);c.lineTo(20,1);c.stroke();c.restore();}}
  for(const o of g.bad)if(seen(o.x,o.y))litter(o,t);
  for(const q of g.whirls){if(!seen(q.x-q.r,q.y)&&!seen(q.x+q.r,q.y)&&!seen(q.x,q.y))continue;c.fillStyle='rgba(8,30,56,.25)';c.beginPath();c.arc(q.x,q.y,q.r,0,TAU);c.fill();c.lineCap='round';for(let i=0;i<4;i++){c.strokeStyle='rgba(225,246,255,'+(.2+i*.13)+')';c.lineWidth=7-i;const s=(calm?0:t*(1+i*.5))+i*1.3,z=q.r*(1-i*.23);c.beginPath();c.arc(q.x,q.y,z*.92,s,s+2.1);c.stroke();c.beginPath();c.arc(q.x,q.y,z*.92,s+3.1,s+5.2);c.stroke();}c.fillStyle='rgba(5,18,34,.85)';c.beginPath();c.arc(q.x,q.y,30,0,TAU);c.fill();}
  if(g.wind&&g.wind.v>8){c.strokeStyle='rgba(235,250,255,.34)';c.lineWidth=4;c.lineCap='round';const a=g.wind.a,l=46,G1=150;for(let i=Math.floor((cam.x-hw)/G1);i<=(cam.x+hw)/G1;i++)for(let j=Math.floor((cam.y-hh)/G1);j<=(cam.y+hh)/G1;j++){const z=((i*7+j*13)%5+5)%5/5,k=calm?.5:(t*.7+z)%1,x=i*G1+z*60+Math.cos(a)*k*110,y=j*G1+z*40+Math.sin(a)*k*110;c.globalAlpha=Math.sin(k*Math.PI)*g.wind.v/78;c.beginPath();c.moveTo(x-Math.cos(a)*l,y-Math.sin(a)*l);c.lineTo(x,y);c.lineTo(x-Math.cos(a-.5)*14,y-Math.sin(a-.5)*14);c.moveTo(x,y);c.lineTo(x-Math.cos(a+.5)*14,y-Math.sin(a+.5)*14);c.stroke();}c.globalAlpha=1;}
  for(const q of g.jelly){if(!seen(q.x,q.y))continue;const b=calm?0:Math.sin(t*2.2+q.ph)*5;c.fillStyle=q.rest>g.t?'rgba(255,255,255,.35)':'rgba(255,170,225,.75)';c.beginPath();c.arc(q.x,q.y+b,23,Math.PI,0);c.quadraticCurveTo(q.x,q.y+b+12,q.x-23,q.y+b);c.fill();c.strokeStyle='rgba(255,205,240,.85)';c.lineWidth=3;c.lineCap='round';for(let i=-2;i<=2;i++){c.beginPath();c.moveTo(q.x+i*8,q.y+b+3);c.quadraticCurveTo(q.x+i*8+(calm?0:Math.sin(t*3+i+q.ph)*8),q.y+b+20,q.x+i*7,q.y+b+36);c.stroke();}}
  for(const o of g.items){if(!seen(o.x,o.y))continue;const b=calm?0:Math.sin(t*2.4+o.ph)*5,z=24+(calm?0:Math.sin(t*4+o.ph)*1.5);c.globalAlpha=o.life<4&&!calm?.5+.5*Math.sin(t*12):1;c.fillStyle='rgba(255,255,255,.3)';c.beginPath();c.arc(o.x,o.y+b,z,0,TAU);c.fill();c.strokeStyle='#fff';c.lineWidth=3;c.stroke();c.font='27px sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillStyle='#fff';c.fillText(ITEMS[o.k].icon,o.x,o.y+b+1);c.textBaseline='alphabetic';c.globalAlpha=1;}
  const px=Math.max(14,14/cam.k),look=lookOf(g.stage);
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
  /* 깜깜한 바다: 둘레만 보이고, 나를 노리는 물고기는 눈이 빛난다 */
  if(S.dark){const R0=(210+r)*(g.boosting?1.15:1),q=c.createRadialGradient(me.x,me.y,R0*.45,me.x,me.y,R0);q.addColorStop(0,'rgba(3,10,20,0)');q.addColorStop(1,'rgba(3,10,20,.88)');c.fillStyle=q;c.fillRect(cam.x-hw,cam.y-hh,hw*2,hh*2);for(const f of g.fish)if(seen(f.x,f.y)&&beats(f,me)&&Math.hypot(f.x-me.x,f.y-me.y)>R0*.6){c.fillStyle='#ff6a5c';const z=radius(f.m)*.6;for(const s of[-.3,.3]){c.beginPath();c.arc(f.x+Math.cos(f.a+s)*z,f.y+Math.sin(f.a+s)*z,5,0,TAU);c.fill();}}for(const o of[...g.items,...(g.gate?[g.gate]:[]),...g.jelly,...g.vents])if(seen(o.x,o.y)){const z=o.r||46,w=c.createRadialGradient(o.x,o.y,2,o.x,o.y,z);w.addColorStop(0,'rgba(255,240,200,.6)');w.addColorStop(1,'rgba(255,240,200,0)');c.fillStyle=w;c.beginPath();c.arc(o.x,o.y,z,0,TAU);c.fill();}}
  c.setTransform(dpr,0,0,dpr,0,0);
  if(g.gate)edge('🌊',g.gate,'#fff6be');for(const o of g.items)edge(ITEMS[o.k].icon,o);if(g.vents.length&&g.air<55){let v=g.vents[0];for(const o of g.vents)if(Math.hypot(o.x-me.x,o.y-me.y)<Math.hypot(v.x-me.x,v.y-me.y))v=o;edge('💨',v,g.air<35?'#ff8a5c':'#5fb7e0');}
  if(hand&&hand.touch&&save.mode==='drag'){c.strokeStyle='rgba(255,255,255,.5)';c.lineWidth=3;c.beginPath();c.arc(hand.o.x,hand.o.y,44,0,TAU);c.stroke();c.fillStyle='rgba(255,255,255,.55)';const dx=hand.x-hand.o.x,dy=hand.y-hand.o.y,d=Math.hypot(dx,dy)||1,z=Math.min(d,44)/d;c.beginPath();c.arc(hand.o.x+dx*z,hand.o.y+dy*z,19,0,TAU);c.fill();}
  if(g.slow>0){c.fillStyle='rgba(217,201,160,.18)';c.fillRect(0,0,vw,vh);}
 }
 let fxKey='';function hud(){
  const S=STAGES[g.stage];const len=lenOf(g.stage,cmOf(g.stage,g.me.m));$('h-count').textContent=len[0];$('h-unit').textContent=len[1];$('h-sea').textContent=(g.stage+1)+'/'+STAGES.length+' · '+S.sea;$('h-goal').textContent=g.gate?'🌊 빛나는 물길로!':g.stage<STAGES.length-1?S.name+' · 목표 '+goalOf(g.stage):'마지막 목표 '+goalOf(g.stage);$('hud').classList.toggle('open',!!g.gate);const bar=$('h-bar');bar.max=FULL-START;bar.value=clamp(g.me.m-START,0,FULL-START);
  const on=g.pals.filter(p=>p.on).length,hp='❤️'.repeat(g.hearts)+'🤍'.repeat(maxHp(g)-g.hearts)+(on?(look0()?' 🐋':' 🐟')+on:'');if($('hearts').textContent!==hp){$('hearts').textContent=hp;$('hearts').setAttribute('aria-label','기운 '+g.hearts+'개'+(on?', 친구 '+on+'마리':''));}
  $('boost').style.setProperty('--e',g.fx.boost>0?100:Math.round(g.energy));$('boost').classList.toggle('off',!!g.tired&&!(g.fx.boost>0));
  const l=ITEM_IDS.filter(k=>g.fx[k]>0);if(S.air)l.unshift('air');const key=l.join();if(key!==fxKey){fxKey=key;$('fx').replaceChildren(...l.map(k=>{const s=document.createElement('span');s.dataset.fx=k;s.textContent=k==='air'?'💨':ITEMS[k].icon;s.append(document.createElement('i'));return s;}));}for(const k of l){const i=$('fx').querySelector('[data-fx='+k+'] i');if(i)i.style.width=(k==='air'?g.air:g.fx[k]/ITEMS[k].sec*100)+'%';if(k==='air'&&i)i.parentElement.classList.toggle('low',g.air<35);}
 }
 let meetNext=false;
 /* 새 물고기를 만나는 쪽지: 그림, 크기, 자료에 있는 이야기 한 줄, 재주 */
 function meet(){const S=STAGES[g.stage],P=SPECIES[S.who],was=SPECIES[STAGES[g.stage-1].who];paused=true;letGo();only('meet');$('m-was').textContent=P.wake||(P.gulp?was.name+'로 다 자랐어요! 꿈속에서 드디어 고래로 변했어요':was.name+josa(was.name,'이','가')+' 다 자랐어요! 이번에는');$('m-name').textContent=P.name;$('m-size').textContent=P.say||P.max+'cm까지 자란 기록이 있어요';$('m-fact').textContent=P.fact;$('m-gift').textContent='놀이 재주 · '+P.gift;
  const k=$('m-pic'),x=k.getContext('2d');k.width=640;k.height=300;x.fillStyle=S.top;x.fillRect(0,0,640,300);drawOn(x,()=>fish(300,158,0,74,lookOf(g.stage)));$('m-go').focus();}
 /* 첫 장면: 잠든 새끼 고래와 꿈 방울 속의 0.5cm 물고기 */
 function dream(){only('dream');const k=$('d-pic'),x=k.getContext('2d');k.width=640;k.height=300;const w=x.createLinearGradient(0,0,0,300);w.addColorStop(0,'#2b4a86');w.addColorStop(1,'#0c1c40');x.fillStyle=w;x.fillRect(0,0,640,300);
  x.fillStyle='rgba(255,255,255,.5)';for(let i=0;i<22;i++){x.beginPath();x.arc((i*97)%640,(i*53)%300,1.5+i%3,0,TAU);x.fill();}
  drawOn(x,()=>fish(215,205,.06,50,{...KINDS[12],sleep:true}));
  x.fillStyle='rgba(235,246,255,.93)';for(const[a,b,z]of[[345,160,9],[382,132,15],[500,92,74]]){x.beginPath();x.arc(a,b,z,0,TAU);x.fill();}
  drawOn(x,()=>{fish(500,92,0,17,ME[0]);});x.fillStyle='#9ccf3a';for(const[a,b]of[[546,76],[541,112],[458,62],[462,124]]){x.beginPath();x.arc(a,b,5,0,TAU);x.fill();}
  x.fillStyle='#dbe8ff';x.textAlign='center';for(const[s,a,b]of[[24,300,120],[32,272,88],[42,236,58]]){x.font='700 '+s+'px Gmarket,sans-serif';x.fillText('z',a,b);}
  $('d-go').focus({preventScroll:true});$('dream').scrollTop=0;}
 const drawOn=(x,f)=>{const o=c;c=x;try{f();}finally{c=o;}};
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
  else if(e.t==='pal'){pop((look0()?'🐋':'🐟')+' 친구 '+e.n,'#fff');SFX.pal();}
  else if(e.t==='rush'||e.t==='net'){SFX.warn();if(e.t==='net')banner('큰 그물이 와요!','가운데 틈으로 빠져나가요',1900);}
  else if(e.t==='stage'){const S=STAGES[g.stage];cam.x=g.me.x;cam.y=g.me.y;cam.k*=calm?1:e.zoom;zoomT=2.2;pops=[];banner((g.stage+1)+' · '+S.sea,S.tip,3600);SFX.stage();save.sea=Math.max(save.sea,g.stage);save.far=Math.max(save.far,g.stage*100);keep();if(e.fresh)meetNext=true;}
  else if(e.t==='full'){banner('이 바다에서는 다 컸어요!','빛나는 물길로 들어가면 다음 바다예요',3200);rings.push({t:1,col:'#fff6be'});SFX.stage();}
  else if(e.t==='rival'){if(Math.hypot(e.x-g.me.x,e.y-g.me.y)<420)pops.push({text:'냠! 새우',col:'#ffb3c0',x:e.x,y:e.y-16,t:1});}
  else if(e.t==='saved'){pops.push({text:'강치가 물리쳤다!',col:'#ffe08a',x:e.x,y:e.y-16,t:1.1});SFX.win();}
  else if(e.t==='bye')pop('강치야, 고마워!','#ffe08a');
  else if(e.t==='shove'){if(performance.now()-shoveAt>300){shoveAt=performance.now();pop('튕!','#fff');SFX.pal();}}
  else if(e.t==='zap'){pop('찌릿!','#ffc0ea');shake=.5;SFX.bad();}
  else if(e.t==='spin'){pop('빙글빙글~','#dff4ff');shake=.7;SFX.lost();}
  else if(e.t==='puff'){pop('푸우~! 숨을 쉬었어요','#fffde1');rings.push({t:1,col:'#fffde1'});SFX.item();}
  else if(e.t==='airlow'){banner('💨 숨이 모자라요!','빛기둥으로 가서 숨을 쉬어요',2200);SFX.warn();}
  else if(e.t==='airout'){banner('💨 숨이 없어 몸이 작아져요!','빛기둥으로 가면 바로 괜찮아져요',2200);SFX.warn();}
  else if(e.t==='wind')pop('바람이 바뀌었어요','#dff4ff');
  else if(e.t==='bossin'){banner('대장이 나타났어요!','달아나거나, 두 배로 커져서 겨뤄요',2400);SFX.warn();}
  else if(e.t==='boss'){banner('대장을 이겼어요!','몸이 쑥 자랐어요',2600);shake=.8;SFX.stage();}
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
  if(meetNext){meetNext=false;meet();return;}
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
  $('r-pic').hidden=$('r-story').hidden=!g.won;if(g.won){const k=$('r-pic'),x=k.getContext('2d');k.width=640;k.height=300;const w=x.createLinearGradient(0,0,0,300);w.addColorStop(0,'#8fd0ea');w.addColorStop(1,'#154a74');x.fillStyle=w;x.fillRect(0,0,640,300);drawOn(x,()=>{fish(325,150,0,78,KINDS[12]);fish(590,215,Math.PI,9,ME[0]);});}
  $('r-title').textContent=g.won?'고래의 꿈을 이뤘어요!':g.hearts<1&&g.by?g.by+josa(g.by,'과','와')+' 부딪혔어요':'오늘 헤엄은 여기까지';$('r-count').textContent=lenOf(g.stage,g.best).join('');$('r-rank').textContent=STAGES[g.stage].name;
  $('r-detail').textContent=(g.stage+1)+'/'+STAGES.length+'번째 바다 · 이긴 상대 '+g.ate+'마리 · 아이템 '+g.picked+'개';$('r-best').textContent=(r.newBest?'새 기록! ':'')+'가장 멀리 · '+farText(save.far);
  const a=$('again');a.textContent=g.stage&&!g.won?'이 바다부터 다시':'한 번 더 헤엄치기';a.dataset.sea=g.stage&&!g.won?g.stage:0;a.focus({preventScroll:true});$('result').scrollTop=0;/* 작은 화면에서도 제목과 그림부터 보이게 */
 }
 function seas(){const box=$('t-seas');box.replaceChildren();$('t-pick').hidden=!save.sea;SPECIES.forEach((P,w)=>{const l=STAGES.map((S,i)=>[S,i]).filter(x=>x[0].who===w);if(l[0][1]>save.sea)return;const row=document.createElement('div'),n=document.createElement('span');n.textContent=P.name;row.append(n);for(const[S,i]of l){const b=document.createElement('button');b.type='button';b.textContent=i+1;b.disabled=i>save.sea;b.dataset.sea=i;b.setAttribute('aria-label',(i+1)+'번째 '+S.sea+(b.disabled?', 아직 못 가요':'부터 시작'));b.onclick=()=>start(null,i);row.append(b);}box.append(row);});$('again-dream').hidden=!save.dream;const on=$('resume-sea');on.hidden=!save.sea||save.sea<1;on.textContent=(save.sea+1)+'번째 바다부터 이어 하기';}
 function title(){g=null;cancelAnimationFrame(raf);raf=0;only('title');$('t-best').textContent=save.far||save.plays?'가장 멀리 · '+farText(save.far):'';seas();sound();modes();}
 function sound(){for(const id of['sound','sound2']){const b=$(id);b.setAttribute('aria-pressed',String(save.sound));b.textContent=save.sound?'소리 · 켜짐':'소리 · 꺼짐';}}
 function modes(){const pc=!touchy();for(const m of document.querySelectorAll('.j2-modes'))m.hidden=pc;for(const b of document.querySelectorAll('[data-mode]')){const on=b.dataset.mode===save.mode;b.setAttribute('aria-pressed',String(on));}for(const p of document.querySelectorAll('.j2-how'))p.textContent=pc?'마우스를 따라 헤엄쳐요. 화살표 키도 돼요. 누르거나 스페이스를 누르면 쌩!':HOW[save.mode]+'. 손을 떼도 계속 헤엄쳐요. 다른 손가락으로 누르면 쌩!';}
 for(const b of document.querySelectorAll('[data-mode]'))b.onclick=()=>{save.mode=b.dataset.mode;keep();modes();};
 function pause(on){if(!g||g.state!=='play')return;paused=on;if(on){letGo();only('pause-panel');$('resume').focus();}else{only(null);go();}}
 for(const id of['sound','sound2'])$(id).onclick=()=>{save.sound=!save.sound;keep();sound();if(save.sound)wake();else if(window.DokdoLoud&&window.DokdoLoud.stop)window.DokdoLoud.stop();};
 $('start').onclick=()=>{wake();if(save.dream)start();else dream();};$('d-go').onclick=()=>{save.dream=true;keep();start();};$('again-dream').onclick=()=>{wake();dream();};$('resume-sea').onclick=()=>start(null,save.sea);$('again').onclick=()=>start(null,+$('again').dataset.sea||0);$('home').onclick=title;$('pause').onclick=()=>pause(true);$('resume').onclick=()=>pause(false);$('m-go').onclick=()=>{paused=false;only(null);const S=STAGES[g.stage];banner((g.stage+1)+' · '+S.sea,S.tip,3400);go();};$('restart').onclick=()=>start();$('quit').onclick=()=>{paused=false;g.state='over';finish();};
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
const api={KEY,START,FULL,EDGE,HEARTS,RIVALS,KINDS,SPECIES,STAGES,VENT,lenOf,goalOf,FOOD,BAD,BAD_NAME,ITEMS,ITEM_IDS,PLANKTON,SHRIMP,REACH,CRUISE,BOOST,USE,PAL_MAX,MODES,radius,speedOf,beats,cmOf,cmText,maxHp,progress,farText,create,step,hunters,bodyOf,GIANT,take,bump,rescue,labelOf,dragVector,pickQuestion,cleanSave,record,rng,boot};
return api;
});
