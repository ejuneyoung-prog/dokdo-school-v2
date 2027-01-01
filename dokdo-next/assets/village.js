/* 독도 타이쿤의 이장 이야기 규칙. 직책이 오를 때마다 하는 일이 하나씩 늘어난다.
   화면 없이 도는 규칙만 둔다(tests/village.test.cjs에서 그대로 쓴다). 그림과 단추는 tycoon.js에 있다.
   돌·풀·동물을 가져가는 일은 넣지 않는다. 승진은 짓기 말고 줍기·나누기·건지기·비켜 주기·지키기로 한다. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.DokdoVillage=api;})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
const DAYS=7;
const RANKS=[
 {name:'새내기 대원',job:'쓰레기 줍기',goal:8,rule:'쓰레기를 누르면 고양이가 주워요. 여러 개를 이어 누르면 순서대로 가요. 8개를 줍고 갈매기가 보낸 첫 편지의 퀴즈를 맞혀요.'},
 {name:'분리배출 반장',job:'바르게 담기',goal:12,rule:'이제 주운 것은 손에 들어요. 손이 차면 종류대로 나눠 담아요. 안에 물이 남은 것은 먼저 비워요. 한 번에 바르게 12개!'},
 {name:'바다 반장',job:'그물 건지기',goal:5,rule:'버려진 그물이 섬으로 떠내려와요. 그물을 누르면 배가 가요. 배는 한 척뿐이니 급한 것부터! 진짜 그물을 보면 만지지 말고 어른에게 알려요.'},
 {name:'쉼터 반장',job:'쉼터 지키기',goal:3,rule:'바닷새가 쉬는 동안 그 땅을 지나지 않아요. 빈 땅을 눌러 길을 돌아가며 쓰레기를 주워요. 줍기 단추는 돌아가는 길을 몰라요!'},
 {name:'마을 청년',job:'큰 파도 막기',goal:3,rule:'큰 파도가 와요. 친구 셋을 세 곳에 나눠 보내요. 친구마다 자신 있는 곳이 있고, 파도마다 바뀌어요. 두 곳 이상 지키면 성공! 진짜 파도가 높은 날에는 바닷가에 가지 않아요.'},
 {name:'독도 이장',job:'이장의 하루',goal:DAYS,rule:'내가 바로 독도 이장! 아침마다 할 일을 하나 골라 섬을 가꿔요. 미뤄 둔 일은 다음에 더 커져요. 7일 동안 고른 일로 우리 섬 이야기가 정해져요.'}
];
const BINS=['페트병','캔','종이팩','바다 쓰레기'],binOf=i=>Math.min(3,i%10),wet=i=>i>=10;
const rnd=v=>{v.rng=(v.rng+0x6D2B79F5)|0;let t=Math.imul(v.rng^v.rng>>>15,1|v.rng);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};
const fresh=(seed=1)=>({rank:0,n:0,hold:[],run:0,care:0,job:0,waves:0,told:-1,day:1,term:1,plan:'',got:0,left:0,wait:{},val:[0,0,0],stars:0,best:0,last:'',offer:[],rng:seed|0});
const int=(x,m)=>typeof x==='number'&&isFinite(x)&&x>0?Math.min(Math.floor(x),m):0;
/* 저장에 직책이 없으면 한 번만 정한다: 등대를 켠 사람은 이장, 첫 편지까지 읽은 사람은 나눔 반장. */
function clean(o,save,seed=1){
 const v=fresh(seed),bag=Array.isArray(save&&save.bag)?save.bag.reduce((a,n)=>a+int(n,1e6),0):0;
 if(!o||typeof o!=='object'||Array.isArray(o)){v.rank=save&&save.ended?5:bag>=8&&int(save.quiz,5)>0?1:0;v.care=Math.min(save&&save.ended?200:90,bag);return v;}
 v.rank=int(o.rank,5);v.n=int(o.n,99);v.run=int(o.run,1e6);v.care=int(o.care,1e6);v.job=int(o.job,3);v.waves=int(o.waves,1e6);v.told=typeof o.told==='number'&&o.told>=0?int(o.told,5):-1;
 v.hold=Array.isArray(o.hold)?o.hold.filter(i=>Number.isInteger(i)&&i>=0&&i<=12&&i%10<5).slice(0,40):[];
 v.day=Math.max(1,int(o.day,DAYS));v.term=Math.max(1,int(o.term,999));v.plan=Object.hasOwn(PLANS,String(o.plan))?String(o.plan):'';v.got=int(o.got,999);v.left=typeof o.left==='number'&&o.left>0?Math.min(o.left,300):0;
 for(const k in PLANS)if(o.wait&&int(o.wait[k],9))v.wait[k]=int(o.wait[k],9);
 if(Array.isArray(o.val)&&o.val.length===3)v.val=o.val.map(x=>int(x,DAYS));v.stars=int(o.stars,DAYS);v.best=int(o.best,DAYS);v.last=Object.hasOwn(PLANS,String(o.last))?String(o.last):'';
 v.offer=Array.isArray(o.offer)&&o.offer.length===3&&o.offer.every(k=>Object.hasOwn(PLANS,String(k)))?o.offer.map(String):[];if(typeof o.rng==='number'&&isFinite(o.rng))v.rng=o.rng|0;
 return v;
}
/* 시설은 저마다 다른 힘을 준다. lv는 시설 일곱 개의 단계(0~3) */
const POWER=[l=>'나눌 때 코인 +'+(3+2*l),l=>'배 빠르기 +'+l*15+'%',l=>'한 번에 드는 개수 '+(6+2*l)+'개',l=>'쉼터 지키는 시간 +'+3*l+'초',l=>'이장의 하루 +'+4*l+'초',l=>'파도 대비 시간 +'+4*l+'초',l=>'맡긴 친구 빠르기 +'+l*15+'%'];
const cap=lv=>6+2*lv[2],sortPay=lv=>3+2*lv[0],boatSpeed=lv=>40*(1+.15*lv[1]),friendSpeed=lv=>1+.15*lv[6],waveTime=lv=>26+4*lv[5];
/* 나누기: 물이 남은 것은 먼저 비우고, 종류에 맞는 통에 넣는다. 틀려도 벌은 없고 다시 고른다. */
function sortTry(v,bin,missed){const i=v.hold[0];if(i==null)return null;if(wet(i))return bin==='pour'?(v.hold[0]=i-10,'poured'):'wet';if(bin!==binOf(i))return'wrong';v.hold.shift();v.care++;if(missed){v.run=0;return'late';}v.run++;return'right';}
/* 쉼터: 타원 안으로 지나가는 곧은 길인지 본다. */
const SHELTERS=[[166,192,32,14],[238,196,32,14],[318,196,32,14]];
const inside=(z,p,pad=0)=>((p[0]-z[0])/(z[2]+pad))**2+((p[1]-z[1])/(z[3]+pad))**2<1;
function crosses(z,a,b){const ax=(a[0]-z[0])/z[2],ay=(a[1]-z[1])/z[3],dx=(b[0]-a[0])/z[2],dy=(b[1]-a[1])/z[3],q=dx*dx+dy*dy,t=q?Math.max(0,Math.min(1,-(ax*dx+ay*dy)/q)):0;return(ax+dx*t)**2+(ay+dy*t)**2<1;}
const shelterPlan=(n,lv)=>({need:3+n,time:26+3*lv[3]});
function pickShelter(v,cat){const far=SHELTERS.map((z,i)=>[i,Math.hypot(z[0]-cat[0],z[1]-cat[1])]).filter(x=>!inside(SHELTERS[x[0]],cat,6)).sort((a,b)=>b[1]-a[1]);return SHELTERS[far[Math.floor(rnd(v)*Math.min(2,far.length))][0]];}
/* 큰 파도: 세 곳의 높이와 친구 셋. 그날 자신 있는 곳에서는 힘이 2, 다른 곳에서는 1. 자신 있는 곳은 파도마다 바뀐다. */
const PLACES=['바닷가','부두','온실'],FRIENDS=['바닷게','강치','갈매기'];
const WAVES=[[[2,1,1],[2,2,1]],[[3,1,1],[3,2,1]],[[3,3,1],[4,3,1]],[[3,3,2],[4,3,2]]];
const mix=(v,a)=>{for(let i=a.length-1;i>0;i--){const j=Math.floor(rnd(v)*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;};
function makeWave(v){const set=WAVES[Math.min(3,v.waves)];return{need:mix(v,set[Math.floor(rnd(v)*set.length)].slice()),home:mix(v,[0,1,2])};}
function force(at,home){const p=[0,0,0];at.forEach((x,i)=>{if(x>=0)p[x]+=x===home[i]?2:1;});return p;}
const held=(wave,at)=>force(at,wave.home).map((p,i)=>p>=wave.need[i]);
/* 막아 내면 다음 파도가 세지고, 못 막으면 한 단계 약해진다. */
const waved=(v,n)=>{v.waves=n>=2?Math.min(99,v.waves+1):Math.max(0,Math.min(3,v.waves)-1);};
/* 이장의 하루 */
const PLANS={
 clean:{name:'바닷가 큰 청소',icon:'bottle',val:0,base:16,step:3,text:'밀려온 쓰레기를 주워요',unit:'개',time:60},
 sea:{name:'그물 건지는 날',icon:'net',val:0,base:6,step:.7,text:'그물이 둘씩 떠내려와요',unit:'개',time:60},
 life:{name:'새들의 쉼터 날',icon:'bird',val:1,base:14,step:3,text:'넓은 쉼터를 돌아가며 주워요',unit:'개',time:60},
 sort:{name:'분리배출 하는 날',icon:'can',val:2,base:10,step:1.7,text:'모아 둔 것을 한 번에 바르게 담아요',unit:'개',time:38},
 ship:{name:'독도 바다 지키는 날',icon:'boat',val:0,base:2,text:'일본 배가 나타나면 배를 타고 나가 항의 방송을 해요',unit:'척',time:0},
 wave:{name:'큰 파도 막는 날',icon:'seal',val:1,base:4,text:'파도가 이어져요. 한 번에 두 곳씩 지켜요',unit:'곳',time:0}
};
const target=(v,id)=>{const P=PLANS[id],late=v.day-1,more=(v.wait[id]||0)+2*Math.min(3,v.term-1);return id==='ship'?(late>=3||v.term>1||more>=4?3:2):id==='wave'?(late>=3||v.term>1||more>=4?6:4):id==='sea'?Math.min(11,P.base+Math.round(late*P.step)+Math.ceil(more/2)):P.base+Math.round(late*P.step)+more;};
/* 미뤄서 목표가 정말 커졌을 때만 참 */
const grew=(v,id)=>target(v,id)>target({...v,wait:{}},id),dayTime=(id,lv)=>PLANS[id].time?PLANS[id].time+4*lv[4]+(id==='life'?3*lv[3]:0):0;
function offer(v){if(v.offer.length)return v.offer;const a=mix(v,Object.keys(PLANS).filter(k=>k!==v.last)).slice(0,3);if(v.day===1&&v.term===1&&!a.includes('ship'))a[0]='ship';return v.offer=a;}
function choose(v,id,lv){if(v.plan||!v.offer.includes(id))return false;for(const k of v.offer)if(k!==id)v.wait[k]=Math.min(6,(v.wait[k]||0)+2);v.plan=id;v.got=0;v.left=dayTime(id,lv);v.offer=[];if(id==='sort'){v.hold=v.hold.slice(0,6);while(v.hold.length<target(v,id)+4){const i=Math.floor(rnd(v)*5);v.hold.push(i<3&&rnd(v)<.35?i+10:i);}}return true;}
/* 하루를 마친다. 7일이 지나면 이야기가 정해지고 다음 임기로 넘어간다. */
function closeDay(v){if(!v.plan)return null;const id=v.plan,won=v.got>=target(v,id),out={id,won,got:v.got,need:target(v,id),end:null};if(won){v.stars++;v.val[PLANS[id].val]++;v.care+=6;delete v.wait[id];}if(id==='sort')v.hold=[];v.last=id;v.plan='';v.got=0;v.left=0;
 if(v.day>=DAYS){out.end=ending(v);v.best=Math.max(v.best,v.stars);v.day=1;v.term++;v.val=[0,0,0];v.stars=0;v.wait={};}else v.day++;return out;}
const ENDS=[['맑은 바다 마을','그물도 쓰레기도 줄어 바다가 말갛게 빛나요.'],['새들이 쉬어 가는 마을','비켜 준 자리마다 바닷새가 돌아와 쉬어요.'],['척척 나눠 담는 마을','모두가 바르게 나눠 담아 섬이 반짝반짝해요.'],['다시 가꾸는 마을','아직 할 일이 많아요. 다음 7일에 다시 해 봐요!']];
function ending(v){const m=Math.max(...v.val),i=v.stars<3?3:v.val.indexOf(m);return{i,name:ENDS[i][0],text:ENDS[i][1],stars:v.stars};}
/* 항의 방송: 출처가 있는 근거만 쓴다. 빈칸(___)에 맞는 말을 골라 방송문을 잇는다. 첫 번째 말이 정답이다.
   실제 사람을 놀리거나 배끼리 부딪치는 일은 넣지 않는다. 근거를 들어 돌아가 달라고 말한다. */
const M='https://dokdo.mofa.go.kr/kor/';
const PROOFS=[
 {line:'1900년 대한제국 ___ 제41호에 독도를 울도군이 맡는다고 적혀 있습니다.',pick:['칙령','노래','일기'],why:'칙령 제41호에 적힌 석도는 오늘날의 독도로 풀이해요.',src:['외교부 · 칙령 제41호와 독도 관할 해설',M+'include/print_faq.jsp?class_faq=q8']},
 {line:'1906년 울도군수 ___은 독도가 우리 군에 속한다고 보고했습니다.',pick:['심흥택','이순신','장영실'],why:'보고서에 본군 소속 독도라고 적혀 있어요.',src:['외교부 · 심흥택 보고서(1906)',M+'pds/part02_view04.jsp']},
 {line:'1906년 지령 제3호에서는 독도가 일본 땅이라는 주장을 ___.',pick:['부인했습니다','칭찬했습니다','받아들였습니다'],why:'대한제국은 사실이 아니라고 하고 조사를 지시했어요.',src:['외교부 · 지령 제3호(1906)',M+'pds/part02_view05.jsp']},
 {line:'1877년 일본 태정관도 울릉도와 독도는 일본과 ___ 섬이라고 했습니다.',pick:['관계없는','하나로 이어진','가장 가까운'],why:'일본 최고 행정기관이 내무성에 내린 지시예요.',src:['외교부 · 태정관지령(1877)',M+'pds/part05_view03.jsp']},
 {line:'1696년 일본 막부는 일본 어민이 ___로 건너가는 것을 금지했습니다.',pick:['울릉도','거제도','강화도'],why:'이 명령을 울릉도 도해금지령이라고 해요.',src:['외교부 · 울릉도 도해금지령(1696)',M+'pds/part05_view06.jsp']},
 {line:'조선의 『세종실록』 ___에 우산과 무릉 두 섬이 적혀 있습니다.',pick:['지리지','요리책','동화집'],why:'무릉은 울릉도, 우산은 독도로 풀이해요.',src:['외교부 · 세종실록 지리지(1454)',M+'pds/part06_view02.jsp']}
];
const castPlan=v=>({n:v.day<=2&&v.term===1?1:v.day<=5?2:3,time:30+(v.day>2?10:0)});
function cast(v){const P=castPlan(v);return{time:P.time,lines:mix(v,PROOFS.map((_,i)=>i)).slice(0,P.n).map(i=>({i,order:mix(v,[0,1,2])}))};}
/* 승진 */
const ready=(v,save)=>v.rank===0?save.bag.reduce((a,n)=>a+n,0)>=8&&save.quiz>=1:v.rank<5&&v.n>=RANKS[v.rank].goal;
function promote(v,save){if(!ready(v,save))return false;v.rank++;v.n=0;if(v.rank<5)v.waves=0;v.care+=10;return true;}
/* 섬이 얼마나 가꿔졌나(0~100). 꽃과 새가 이만큼 늘어난다. */
const bloom=v=>Math.min(100,Math.floor(v.care/2)+v.rank*6);
return{DAYS,RANKS,BINS,POWER,PLACES,FRIENDS,PLANS,SHELTERS,WAVES,ENDS,rnd,fresh,clean,cap,sortPay,boatSpeed,friendSpeed,waveTime,binOf,wet,sortTry,inside,crosses,shelterPlan,pickShelter,makeWave,waved,force,held,PROOFS,cast,target,grew,dayTime,offer,choose,closeDay,ending,ready,promote,bloom};
});
