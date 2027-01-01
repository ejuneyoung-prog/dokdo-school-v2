/* 독도 탐험: 안개 낀 지도에서 낌새만 보고 길을 고르고, 떠밀려 온 것을 모아 배를 키워 가는 놀이.
   위쪽은 화면 없이도 도는 규칙(검사와 모의 실행에서 그대로 쓴다), 아래쪽 boot는 그림·글·소리다.
   저장 칸 v·stage·boat·style·suit는 독도 월드가 읽는 약속이다. 이름과 값을 바꾸지 않는다.
   사실은 이미 앱에 출처가 있는 문장만 쓴다. 길·낌새·만남은 모두 상상이다. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else{root.DokdoExpedition=api;api.boot();}})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
const KEY='dokdo-expedition-v1',LAST_STAGE=4,RULE=2,DEPTH=10,HP=7,EVENT_AT=5;
const SRC={
 sutdol:['대한민국 한국관광공사 · 숫돌바위','https://korean.visitkorea.or.kr/detail/ms_detail.do?cotid=603167d6-1056-43c1-8a3d-c8640dd25938'],
 encykorea:["한국민족문화대백과사전 '독도'",'https://encykorea.aks.ac.kr/Article/E0015953'],
 reserve:['대한민국 국가유산청 · 독도 천연보호구역','https://www.heritage.go.kr/heri/cul/culSelectDetail.do?VdkVgwKey=16%2C03360000%2C37&pageNo=1_1_2_0'],
 arch:['대한민국 한국관광공사 · 독립문바위','https://korean.visitkorea.or.kr/detail/ms_detail.do?cotid=0fe4eeb6-3f6a-48b1-ab75-c8d4ab6b43be']
};
const ITEMS={wood:['나무','🪵'],rope:['밧줄','🪢'],buoy:['부표','🟠'],cloth:['돛천','⛵'],clue:['뱃길 단서','🧭']};
// 열 단계의 자리. 5단계부터는 이름만 보여 준다.
const LADDER=[['동도 바닷가','맨손'],['섬 앞바다','통나무 뗏목'],['안개 속 물길','통나무 뗏목'],['돛을 다는 날','돛단배'],['바람 길','돛단배'],['먼바다','돛단배'],['두 개의 돛','쌍돛 어선'],['거친 물결','쌍돛 어선'],['밤바다','쌍돛 어선'],['독도를 지키는 길','수호선']];
const STAGES={
 1:{name:'동도 바닷가',need:{wood:5,rope:3,buoy:2},build:'뗏목 만들기',signs:[['bird','물새 소리가 나요','🐦'],['wave','파도 부서지는 소리가 커요','🌊'],['wind','짠 바람이 훅 불어요','💨'],['glint','안개 속에서 뭔가 반짝여요','✨'],['pebble','자갈 구르는 소리가 나요','👣'],['gap','바위틈이 어둡고 좁아요','🔦']]},
 2:{name:'섬 앞바다',need:{buoy:6,cloth:6,rope:5},build:'구명조끼 만들기',signs:[['calm','물이 거울처럼 잔잔해요','🪞'],['foam','하얀 거품 줄이 길게 이어져요','🫧'],['weed','바닷말이 둥둥 떠 있어요','🌿'],['cold','물이 갑자기 차가워요','🧊'],['circle','갈매기들이 빙빙 돌아요','🕊️'],['knock','뭔가 통통 부딪치는 소리가 나요','🥁']]},
 3:{name:'안개 속 물길',need:{},build:'',signs:[['echo','파도 소리가 메아리쳐요','📣'],['dark','물빛이 짙어요','🌘'],['warm','따뜻한 바람이 불어요','🍃'],['swirl','물이 천천히 맴돌아요','🌀'],['light','안개 너머가 조금 밝아요','🌤️'],['smell','바다 냄새가 짙어요','🐚']]},
 4:{name:'돛을 다는 날',need:{wood:12,cloth:18,rope:10},build:'돛 달기',signs:[['spray','물보라가 얼굴에 튀어요','💦'],['cloud','구름이 낮게 깔렸어요','☁️'],['flap','돛천이 펄럭이는 소리가 나요','🎏'],['ripple','물결이 반짝반짝 부서져요','🌟'],['hum','멀리서 웅웅 소리가 나요','🎐'],['float','물 위에 뭔가 떠 있어요','🛟']]}
};
/* 단계마다 새 규칙 하나. 2 물때 · 3 쫓아오는 안개 · 4 바람. 첫 탐험에서 한 번 알려 주고, 기지에는 늘 적어 둔다. */
const LESSON={
 2:'세 걸음마다 밀물과 썰물이 바뀌어요. 썰물이 되면 ⇄가 붙은 두 낌새의 뜻이 서로 바뀌어요.',
 3:'안개가 두 걸음마다 한 칸씩 쫓아와요. 안개에 덮인 길로 돌아가면 한 칸마다 힘이 1칸 들어요.',
 4:'바람을 거스르면 힘이 2칸 들지만 하나 더 주워요. 바람을 타면 힘이 들지 않아요. 바람은 두 걸음마다 바뀌어요.'
};
/* 낌새의 성격 여섯 가지. 누가 어떤 낌새에 붙는지는 저장 기록마다 다르게 섞인다.
   그래서 친구의 답은 내 답이 아니고, 내 수첩만 믿을 수 있다. */
const NATURE=[
 {id:'rich', find:64,big:24,rest:0, quiet:8, nest:0, hit:4,   good:1},
 {id:'fair', find:60,big:6, rest:6, quiet:16,nest:0, hit:12, good:1},
 {id:'rest', find:14,big:0, rest:60,quiet:16,nest:0, hit:10, good:1},
 {id:'gamble',find:0,big:38,rest:0, quiet:0, nest:0, hit:62, good:0},
 {id:'empty',find:6, big:0, rest:0, quiet:56,nest:28,hit:10, good:0},
 {id:'harsh',find:8, big:0, rest:0, quiet:8, nest:0, hit:84, good:0}
];
const KINDS=['find','big','rest','quiet','nest','hit'];
const CHOICES={
 1:{key:'first',title:'물에 젖은 가방, 무엇부터 챙길까요?',a:['water','물부터','힘이 늘 2칸 더 많아요.'],b:['food','먹을 것부터','탐험마다 한 번, 도시락을 먹고 힘을 3칸 채워요.']},
 2:{key:'style',title:'뗏목에 짐을 어떻게 실을까요?',a:['load','짐을 많이','찾을 때마다 하나 더 얻어요. 그 대신 위험을 만나면 힘이 1칸 더 빠져요.'],b:['light','가볍게','떠나서 두 걸음까지는 걸어도 힘이 빠지지 않아요. 위험을 만나면 빠져요.']}
};
const TOOLS={
 staff:{name:'나무 지팡이',icon:'🦯',cost:{wood:3,rope:1},text:'큰 위험을 만나면 힘이 1칸 덜 빠져요. 그래도 1칸은 빠져요'},
 line:{name:'안전줄',icon:'🪢',cost:{rope:3},text:'지쳐도 모은 것을 4분의 1쯤만 잃어요'},
 flag:{name:'깃대',icon:'🚩',cost:{wood:3,rope:2},text:'갈림길마다 길이 하나 더 보여요'}
};
// 바위. look은 화면에서 고를 때 주는 설명이고, fact·src는 찾은 뒤에 보여 준다.
const ROCKS=[
 {id:'sutdol',name:'숫돌바위',need:7,look:'기둥이 옆으로 누운 듯, 가로줄이 겹겹이 난 바위예요.',fact:'숫돌바위는 동도 선착장 부근에 있어요. 바위의 성질이 칼을 가는 숫돌과 비슷해서 붙은 이름이에요. 가로로 누운 주상절리가 특징이에요.',src:'sutdol'},
 {id:'chotdae',name:'촛대바위',need:9,look:'촛대처럼 길쭉하게 솟은 바위예요.',fact:"촛대처럼 길쭉하게 솟은 바위예요. '권총바위'라고도 불러요.",src:'encykorea'},
 {id:'samhyeong',name:'삼형제굴바위',need:11,look:'동굴이 세 개 뚫린 바위예요.',fact:'바위에 동굴 3개가 뚫려 있어 어민들이 삼형제굴바위라고 불렀어요.',src:'encykorea'}
];
const DECOY={id:'dongnip',name:'독립문바위',fact:'독립문바위는 동도 해안에 문처럼 뚫린 바위예요.',src:'arch'};
/* 탐험마다 한 번, 세 걸음째부터 여섯 걸음째 사이에 만나는 일. a·b 가운데 하나를 고른다. */
const EVENTS=[
 {id:'net',on:[1,2,3],text:'버려진 그물이 바위에 걸려 있어요. 바닷새가 다칠 수 있어요.',a:'무전으로 알리고 함께 걷는다',b:'그냥 지나간다'},
 {id:'fog',on:[1,2,3],text:'안개가 확 짙어졌어요. 바로 앞도 보이지 않아요.',a:'걷힐 때까지 기다린다',b:'그대로 나아간다'},
 {id:'log',on:[1,2],text:'커다란 통나무가 물결에 떠밀려 와요.',a:'뭍에 닿을 때까지 기다린다',b:'작은 나무만 줍는다'},
 {id:'basket',on:[1,2,3],text:'빈 바구니가 뒤집힌 채 떠밀려 와 있어요.',a:'들춰 본다',b:'옆에 앉아 쉰다'},
 {id:'lost',on:[2],text:'안개 속에서 작은 배가 길을 잃었어요. 뱃고동이 들려요.',a:'손전등으로 길을 비춰 준다',b:'내 길을 간다'},
 {id:'thanks',on:[3],text:'지난번에 불빛으로 도운 배를 다시 만났어요. 무엇을 부탁할까요?',a:'안개 쫓아 주기',b:'뱃길 단서 나누기'},
 {id:'gust',on:[4],text:'돌풍이 불어와요. 뗏목이 기우뚱해요!',a:'몸을 낮추고 기다린다',b:'그대로 나아간다'},
 {id:'crate',on:[4],text:'돛천이 든 상자 두 개가 멀어져 가요. 하나만 따라갈 수 있어요.',a:'멀리 있는 큰 상자',b:'가까운 작은 상자'}
];

/* ───────── 기록 ───────── */
const next32=a=>{a=(a+0x6D2B79F5)|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return[a,((t^t>>>14)>>>0)/4294967296];};
function rnd(r){const[s,v]=next32(r.rng);r.rng=s;return v;}
const shuffle=(list,rng)=>{const a=list.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;};
const emptyBag=()=>({wood:0,rope:0,buoy:0,cloth:0,clue:0});
const fresh=seed=>({v:1,stage:1,boat:'',style:'',suit:'',first:'',seed:seed|0,bag:emptyBag(),store:emptyBag(),rule:RULE,taught:[],helped:0,tools:[],notes:{},rocks:[],trips:0,falls:0,best:0,asked:[],lastEvent:'',sound:true,run:null});
/* 이 기록에서 낌새의 성격. 단계마다 다시 섞인다. */
function nature(save,stage,sign){const st=STAGES[stage],r={rng:(save.seed^Math.imul(stage,0x9E3779B1))|0},order=shuffle(NATURE,()=>rnd(r));return order[st.signs.findIndex(s=>s[0]===sign)];}
/* 2단계의 물때: 좋은 낌새 하나와 나쁜 낌새 하나가 썰물에 서로 바뀐다. 어느 둘인지는 화면과 수첩에 늘 보인다. */
function swaps(save){const r={rng:(save.seed^0x5bd1e995)|0},ids=STAGES[2].signs.map(x=>x[0]),pick=g=>{const a=ids.filter(x=>{const n=nature(save,2,x);return g?n.good&&n.id!=='rest':!n.good&&n.id!=='empty';});return a[Math.floor(rnd(r)*a.length)];};return[pick(1),pick(0)];}
const lowTide=r=>r.stage===2&&r.rule===RULE&&(Math.floor(r.step/3)+r.turn)%2===1;
/* 지금 이 낌새가 지닌 뜻. 수첩에도 이 뜻의 자리에 적는다. */
function meaning(save,sign){const r=save.run;if(!r||!lowTide(r))return sign;const[a,b]=swaps(save);return sign===a?b:sign===b?a:sign;}
/* 3단계의 안개가 덮은 칸 수. 돌아갈 때 드는 힘이기도 하다. */
const covered=r=>r.stage===3&&r.rule===RULE&&!r.won&&!r.free?Math.max(0,Math.floor(r.step/2)-r.push):0;
/* 4단계의 바람. -1 왼쪽으로, 1 오른쪽으로, 0 잠잠함 */
const windOf=r=>r.stage!==4||r.step<r.calm?0:(Math.floor(r.step/2)+r.turn)%2?1:-1;
/* i번째 길의 바람: -1 거스름, 1 탐, 0 옆바람 */
const sail=(r,i)=>{const w=windOf(r),n=r.opts.length,side=i===0?-1:i===n-1?1:0;return w*side;};
const maxHp=s=>HP+(s.first==='water'?2:0);
const playStage=s=>Math.min(s.stage,LAST_STAGE);
const target=s=>ROCKS.find(r=>!s.rocks.includes(r.id))||null;
const needs=s=>s.stage===3?(target(s)?{clue:target(s).need}:{}):STAGES[s.stage]?STAGES[s.stage].need:{};
const pending=s=>{const c=CHOICES[s.stage];return c&&!s[c.key]?c:null;};
function decide(s,v){const c=pending(s);if(!c||(v!==c.a[0]&&v!==c.b[0]))return false;s[c.key]=v;return true;}
const both=s=>Object.fromEntries(Object.keys(ITEMS).map(k=>[k,s.bag[k]+s.store[k]]));
/* 다음 단계로 넘어갈 때 남은 재료는 창고로 옮긴다. 창고 재료는 도구를 만들 때만 쓴다. */
function stash(s){for(const k in s.bag){s.store[k]=Math.min(9999,s.store[k]+s.bag[k]);s.bag[k]=0;}}
const covers=(bag,cost)=>Object.keys(cost).every(k=>bag[k]>=cost[k]);
const pay=(bag,cost)=>{for(const k in cost)bag[k]-=cost[k];};
const canMake=(s,id)=>!!TOOLS[id]&&!s.run&&!s.tools.includes(id)&&covers(both(s),TOOLS[id].cost);
function make(s,id){if(!canMake(s,id))return false;const cost=TOOLS[id].cost;for(const k in cost){const a=Math.min(cost[k],s.store[k]);s.store[k]-=a;s.bag[k]-=cost[k]-a;}s.tools.push(id);return true;}
const canBuild=s=>!s.run&&!pending(s)&&[1,2,4].includes(s.stage)&&covers(s.bag,STAGES[s.stage].need);
function build(s){if(!canBuild(s))return false;pay(s.bag,STAGES[s.stage].need);if(s.stage===1)s.boat='raft';else if(s.stage===2)s.suit='vest';else s.boat='small';s.stage++;stash(s);return true;}

/* ───────── 탐험 한 번 ───────── */
function fork(s){const r=s.run,st=STAGES[r.stage],n=s.tools.includes('flag')?3:2;const first=r.stage===1&&!s.trips&&!r.step,ids=st.signs.map(x=>x[0]).filter(x=>!first||nature(s,1,x).good);r.opts=shuffle(ids,()=>rnd(r)).slice(0,n); // 맨 첫 갈림길에는 좋은 낌새만 나온다
 r.phase='fork';}
function depart(s,seed){
 if(s.run||pending(s))return false;const hp=maxHp(s);
 s.run={stage:playStage(s),step:0,hp,got:emptyBag(),rng:seed|0,opts:[],trail:[],phase:'fork',food:s.first==='food'?1:0,quiz:0,peek:0,event:'',met:0,rocks:[],last:null,rule:RULE,at:0,turn:0,push:0,calm:0,back:0,free:0};
 s.run.at=3+Math.floor(rnd(s.run)*4);s.run.turn=rnd(s.run)<.5?0:1;
 fork(s);return true;
}
/* 단계마다 위험의 세기가 다르다: 1~3걸음, 4~6걸음, 7걸음부터 */
const HARM={1:[1,1,2],2:[1,2,3],3:[1,3,3],4:[3,5,5]},tier=(st,step)=>HARM[st][step<=3?0:step<=6?1:2],rich=step=>step<=3?1:step<=6?2:4;
/* 무엇을 주웠나: 깊이 들어가야 부표·돛천이 나온다. */
function loot(r,n){
 const table=r.stage===1?(r.step<=3?['wood','wood','rope']:['wood','rope','buoy','buoy']):r.stage===2?(r.step<=3?['rope','buoy','wood']:['cloth','cloth','buoy','rope']):r.stage===3?['clue','clue','clue','clue','wood','rope']:(r.step<=3?['wood','rope','wood']:['cloth','cloth','cloth','wood','rope']);
 const got={};for(let i=0;i<n;i++){const k=table[Math.floor(rnd(r)*table.length)];got[k]=(got[k]||0)+1;}
 for(const k in got)r.got[k]+=got[k];return got;
}
const hurt=(s,n)=>{const d=Math.max(1,n+(s.style==='load'&&s.run.stage>=2?1:0)-(s.tools.includes('staff')?1:0));s.run.hp-=d;return d;};
/* 한 걸음 뒤 다음 차례를 정한다: 지침 → 바위 → 만남 → 갈림길 → 안개 끝 */
function settle(s){
 const r=s.run;r.hp=Math.max(0,Math.min(maxHp(s),r.hp));
 if(r.hp<=0){r.phase=r.quiz?'fallen':'quiz';return;}
 const t=r.stage===3&&s.stage===3&&target(s);
 if(t&&r.seen!==r.step&&s.bag.clue+r.got.clue>=t.need){const others=ROCKS.filter(x=>x.id!==t.id).map(x=>x.id).concat(DECOY.id);r.rocks=shuffle([t.id].concat(shuffle(others,()=>rnd(r)).slice(0,2)),()=>rnd(r));r.phase='rock';return;}
 if(r.step===(r.at||EVENT_AT)&&!r.met){r.met=1;const list=EVENTS.filter(e=>e.on.includes(r.stage)&&e.id!==s.lastEvent&&e.id!=='thanks'&&!(e.id==='lost'&&s.helped));r.event=s.lastEvent=r.stage===3&&s.helped===1?'thanks':list[Math.floor(rnd(r)*list.length)].id;r.phase='event';return;}
 if(r.step>=DEPTH){r.phase='edge';return;}
 fork(s);
}
/* 길을 고른다. 결과 {k,got,hp,sign}. k는 KINDS 가운데 하나. */
function go(s,i){
 const r=s.run;if(!r||r.phase!=='fork'||!r.opts[i])return null;
 const sign=r.opts[i],key=meaning(s,sign),p=nature(s,r.stage,key),wind=sail(r,i);r.step++;r.peek=0;if(LESSON[r.stage]&&!s.taught.includes(r.stage))s.taught.push(r.stage);
 let x=rnd(r)*100,k='quiet';for(const id of KINDS){if(x<p[id]){k=id;break;}x-=p[id];}
 const before=r.hp,t=tier(r.stage,r.step),free=s.style==='light'&&r.stage>=2&&r.step<=2;let got={};
 if(!free)r.hp-=1-wind;
 const extra=(s.style==='load'&&r.stage>=2?1:0)+(wind<0?1:0);
 if(k==='find')got=loot(r,rich(r.step)+extra);else if(k==='big')got=loot(r,rich(r.step)*2+1+extra);
 else if(k==='rest')r.hp+=3;else if(k==='nest')r.hp--;else if(k==='hit')hurt(s,t);
 r.hp=Math.min(maxHp(s),r.hp);
 const n=s.notes[r.stage]||(s.notes[r.stage]={}),m=n[key]||(n[key]={find:0,big:0,rest:0,quiet:0,nest:0,hit:0});m[k]=Math.min(999,m[k]+1);
 r.trail.push([sign,k,r.opts.length,i]);s.best=Math.max(s.best,r.step);
 r.last={k,got,hp:Math.max(0,r.hp)-before,sign,key};settle(s);return r.last;
}
function meet(s,c){
 const r=s.run;if(!r||r.phase!=='event'||(c!=='a'&&c!=='b'))return null;
 const before=r.hp;let got={},k='good',text='';
 if(r.event==='net'){if(c==='a'){r.hp--;r.got.rope+=4;got={rope:4};text='어른들과 함께 그물을 걷어 냈어요. 쓸 만한 밧줄이 나왔고, 바닷새도 안전해졌어요.';}else{k='quiet';text='그물을 두고 지나왔어요. 자꾸 뒤가 돌아봐져요.';}}
 else if(r.event==='fog'){if(c==='a'){r.hp--;r.peek=1;text='안개가 조금 걷혔어요. 다음 갈림길이 어떤 길인지 보여요.';}else if(rnd(r)<.5){k='quiet';text='더듬더듬 나아갔어요. 다행히 아무 일도 없었어요.';}else{k='hit';hurt(s,2);text='앞을 못 보고 바위에 부딪혔어요.';}}
 else if(r.event==='log'){if(c==='a'){if(rnd(r)<.6){r.got.wood+=5;got={wood:5};text='통나무가 뭍에 닿았어요! 큼직한 나무가 생겼어요.';}else{k='hit';hurt(s,2);text='물결이 통나무를 도로 데려갔어요. 기다리느라 힘만 빠졌어요.';}}else{r.got.wood+=1;got={wood:1};text='작은 나무 하나를 주웠어요.';}}
 else if(r.event==='lost'){if(c==='a'){r.hp--;s.helped=1;text='불빛을 본 배가 뱃머리를 돌렸어요. 고맙다고 손을 흔들어요. 다시 만날지도 몰라요.';}else{k='quiet';text='뱃고동 소리가 안개 속으로 멀어졌어요.';}}
 else if(r.event==='thanks'){s.helped=2;if(c==='a'){r.push+=3;text='배가 환한 불빛으로 안개를 밀어냈어요. 온 길이 세 칸 다시 보여요.';}else{r.got.clue+=4;got={clue:4};text='배에 탄 사람들이 뱃길 단서를 나눠 주었어요.';}}
 else if(r.event==='gust'){if(c==='a'){r.hp--;r.calm=r.step+2;text='돌풍이 지나갔어요. 두 걸음 동안 바람이 잠잠해요.';}else if(rnd(r)<.5){k='quiet';text='아슬아슬하게 빠져나왔어요.';}else{k='hit';hurt(s,2);text='뗏목이 크게 흔들렸어요.';}}
 else if(r.event==='crate'){if(c==='b'){r.got.cloth+=1;got={cloth:1};text='작은 상자에서 돛천을 꺼냈어요.';}else if(rnd(r)<.5){r.got.cloth+=4;got={cloth:4};text='큰 상자를 따라잡았어요! 돛천이 가득해요.';}else{k='hit';hurt(s,2);text='한참 따라갔지만 놓쳤어요. 힘만 빠졌어요.';}}
 else if(c==='a'){const x=rnd(r);if(x<.5){got=r.stage===3?{clue:3}:r.stage===2?{cloth:2,buoy:1}:{buoy:2,rope:1};for(const q in got)r.got[q]+=got[q];text='바구니 밑에 쓸 만한 것이 있어요!';}else if(x<.75){k='quiet';text='아무것도 없어요.';}else{k='hit';hurt(s,2);text='바구니가 무거워 뒤로 넘어졌어요.';}}
 else{r.hp+=2;k='rest';text='바구니 옆에서 숨을 골랐어요.';}
 r.hp=Math.min(maxHp(s),r.hp);r.last={k,got,hp:Math.max(0,r.hp)-before,text};settle(s);return r.last;
}
/* 안개 속 그림자 셋 가운데 찾는 바위를 고른다. 틀리면 힘이 빠지고, 한 걸음 더 간 뒤 다시 고를 수 있다. */
function spot(s,id){
 const r=s.run,t=target(s);if(!r||r.phase!=='rock'||!r.rocks.includes(id))return null;const before=r.hp;
 r.seen=r.step;
 if(id!==t.id){hurt(s,2);r.last={k:'miss',got:{},hp:Math.max(0,r.hp)-before,rock:id};settle(s);return r.last;}
 let left=t.need;const a=Math.min(left,r.got.clue);r.got.clue-=a;s.bag.clue-=left-a;s.rocks.push(id);r.hp=Math.min(maxHp(s),r.hp+2);
 r.last={k:'rock',got:{},hp:r.hp-before,rock:id};
 if(!target(s)){s.stage=4;r.phase='edge';r.won=1;stash(s);}else settle(s);
 return r.last;
}
function eat(s){const r=s.run;if(!r||!r.food||r.phase!=='fork'||r.hp>=maxHp(s))return false;r.food=0;r.hp=Math.min(maxHp(s),r.hp+3);return true;}
function rescue(s,ok){const r=s.run;if(!r||r.phase!=='quiz')return false;r.quiz=1;if(!ok){r.phase='fallen';return true;}r.hp=2;if(r.back){r.back=0;r.free=1;r.phase='edge';return true;}settle(s);return true;}
const lose=(s,n)=>s.tools.includes('line')?Math.ceil(n/4):Math.ceil(n/2);
/* 탐험을 끝낸다. 지쳐 쓰러졌으면 일부를 잃고, 스스로 돌아가면 모두 가져간다.
   안개에 덮인 길을 지날 힘이 모자라면 먼저 문제를 만난다({quiz:true}). */
function home(s){
 const r=s.run;if(!r||(r.phase==='fork'&&!r.step)||!['fork','edge','fallen'].includes(r.phase))return null;
 const fog=r.phase==='fallen'?0:covered(r);
 if(fog&&r.hp<=fog){r.hp=0;if(!r.quiz){r.back=1;r.phase='quiz';return{quiz:true};}r.phase='fallen';}
 const fell=r.phase==='fallen',to=r.stage===s.stage?s.bag:s.store,kept=emptyBag(),lost=emptyBag();
 for(const k in kept){lost[k]=fell?lose(s,r.got[k]):0;kept[k]=r.got[k]-lost[k];to[k]=Math.min(9999,to[k]+kept[k]);}
 s.trips++;if(fell)s.falls++;s.run=null;return{fell,kept,lost,step:r.step,won:!!r.won,fog};
}

/* 저장한 값은 언제든 상할 수 있으므로 칸마다 다시 확인한다. */
function cleanSave(o,seed){
 const s=fresh(seed==null?1:seed);if(!o||typeof o!=='object'||Array.isArray(o)||o.v!==1)return s;
 const int=(v,m)=>typeof v==='number'&&isFinite(v)&&v>0?Math.min(Math.floor(v),m):0,one=(v,ok,d)=>ok.includes(v)?v:d,bag=b=>{const out=emptyBag();if(b&&typeof b==='object')for(const k in out)out[k]=int(b[k],9999);return out;},set=(v,ok)=>Array.isArray(v)?ok.filter(x=>v.includes(x)):[];
 s.stage=Math.max(1,int(o.stage,10));s.first=one(o.first,['water','food'],'');s.style=one(o.style,['load','light'],'');
 s.boat=one(o.boat,['raft','small','mid','big'],s.stage>1?'raft':'');s.suit=one(o.suit,['vest','dry','guard'],s.stage>2?'vest':'');
 if(s.stage<2){s.boat='';s.style='';}if(s.stage<3)s.suit='';
 if(typeof o.seed==='number'&&isFinite(o.seed))s.seed=o.seed|0;
 s.bag=bag(o.bag);s.store=bag(o.store);if(o.rule!==RULE&&s.stage>3)stash(s); // 예전에 3단계를 마친 기록의 재료는 창고에 그대로 둔다
 s.taught=Array.isArray(o.taught)?[2,3,4].filter(x=>o.taught.includes(x)):[];s.helped=int(o.helped,2);
 s.tools=set(o.tools,Object.keys(TOOLS));s.rocks=s.stage<3?[]:s.stage>3?ROCKS.map(r=>r.id):ROCKS.map(r=>r.id).filter((id,i,all)=>all.slice(0,i+1).every(x=>Array.isArray(o.rocks)&&o.rocks.includes(x))).slice(0,2);
 for(const st in STAGES){const n=o.notes&&typeof o.notes==='object'&&o.notes[st];if(!n||typeof n!=='object')continue;for(const[id]of STAGES[st].signs){const m=n[id];if(!m||typeof m!=='object')continue;(s.notes[st]||(s.notes[st]={}))[id]=Object.fromEntries(KINDS.map(k=>[k,int(m[k],999)]));}}
 s.trips=int(o.trips,99999);s.falls=int(o.falls,99999);s.best=int(o.best,DEPTH);s.asked=Array.isArray(o.asked)?o.asked.filter(x=>Number.isInteger(x)).slice(-60):[];s.lastEvent=one(o.lastEvent,EVENTS.map(e=>e.id),'');s.sound=o.sound!==false;
 const r=o.run;
 if(r&&typeof r==='object'&&!pending(s)&&(r.stage===playStage(s)||r.stage===3&&s.stage===4)&&['fork','event','rock','quiz','edge','fallen'].includes(r.phase)&&typeof r.rng==='number'){
  const ids=STAGES[r.stage].signs.map(x=>x[0]),rocks=ROCKS.map(x=>x.id).concat(DECOY.id),opts=Array.isArray(r.opts)?r.opts.filter(x=>ids.includes(x)):[],rk=Array.isArray(r.rocks)?r.rocks.filter(x=>rocks.includes(x)):[],ev=one(r.event,EVENTS.map(e=>e.id),'');
  const ok=(r.phase!=='fork'||opts.length>=2)&&(r.phase!=='event'||ev)&&(r.phase!=='rock'||(target(s)&&rk.includes(target(s).id)&&s.bag.clue+int(r.got&&r.got.clue,999)>=target(s).need));
  if(ok)s.run={stage:r.stage,step:int(r.step,DEPTH),hp:Math.min(int(r.hp,99),maxHp(s)),got:bag(r.got),rng:r.rng|0,opts,trail:Array.isArray(r.trail)?r.trail.filter(t=>Array.isArray(t)&&ids.includes(t[0])&&KINDS.includes(t[1])&&(t[2]===2||t[2]===3)&&Number.isInteger(t[3])&&t[3]>=0&&t[3]<t[2]).map(t=>t.slice(0,4)).slice(-DEPTH):[],phase:r.phase,food:r.food?1:0,quiz:r.quiz?1:0,peek:r.peek?1:0,event:ev,met:r.met?1:0,rocks:rk,last:null,seen:int(r.seen,DEPTH),won:r.won?1:0,rule:r.rule===RULE?RULE:0,at:int(r.at,6),turn:r.turn?1:0,push:int(r.push,9),calm:int(r.calm,DEPTH+2),back:r.back?1:0,free:r.free?1:0};
  if(s.run&&['fork','event','rock'].includes(s.run.phase)&&s.run.hp<1)s.run.hp=1;
 }
 return s;
}
/* 지쳤을 때 묻는 문제: 그림 자료 없이 답할 수 있는 본 과정 문항. 바위·자연 문항을 먼저, 최근에 푼 것은 뺀다. */
const ASK_SRC=['names','sutdol','arch','cave','geology','nature','reserve','location','facility','effect','forest','visit'];
function pickQuestion(data,asked,R){
 const ok=data&&Array.isArray(data.questions)?data.questions.filter(q=>!q.requiresMaterial&&q.ko&&!q.ko.material&&!q.ko.context&&q.sourceIds.some(x=>ASK_SRC.includes(x))):[];if(!ok.length)return null;
 const left=ok.filter(q=>!asked.includes(q.id)),pool=left.length?left:ok,q=pool[Math.floor(R()*pool.length)];
 return{id:q.id,q:q.ko.q,explain:q.ko.explain,choices:shuffle(q.ko.choices.map((_,i)=>i),R).map(i=>({text:q.ko.choices[i],right:i===q.answer})),src:q.sourceIds.map(id=>data.sources[id]).filter(Boolean)};
}
/* ───────── 화면 ───────── */
const TALK={
 1:{find:['떠밀려 온 것을 찾았어요!','바위 사이에 쓸 만한 것이 끼어 있었어요.'],big:['와, 한가득 쌓여 있어요! 양손이 무거워요.'],rest:['바람이 없는 자리예요. 앉아서 푹 쉬었어요.'],quiet:['아무것도 없어요. 안개뿐이에요.','헛걸음이었어요. 파도만 철썩여요.'],nest:['알을 품은 괭이갈매기가 있어요. 놀라지 않게 멀리 돌아갔어요.'],hit:['젖은 바위에서 미끄러졌어요!','큰 물결이 덮쳤어요!']},
 2:{find:['물에 뜬 것을 건져 올렸어요!','노 끝에 뭔가 걸렸어요. 쓸 만해요!'],big:['와, 떠밀려 온 것이 한데 모여 있어요!'],rest:['물결이 잔잔해요. 노를 놓고 쉬었어요.'],quiet:['아무것도 없어요. 안개뿐이에요.','한참 저었는데 빈 바다예요.'],nest:['바닷새들이 물 위에서 쉬고 있어요. 멀리 돌아갔어요.'],hit:['뗏목이 숨은 바위에 쿵 부딪혔어요!','옆에서 큰 물결이 들이쳤어요!']},
 3:{find:['노 끝에 뭔가 걸렸어요!','안개 틈으로 바위 그림자가 스쳤어요!'],big:['안개가 확 걷혔어요! 뱃길이 멀리까지 보여요.'],rest:['잔잔한 물이에요. 노를 놓고 쉬었어요.'],quiet:['왔던 자리 같아요. 안개뿐이에요.','아무것도 보이지 않아요.'],nest:['바닷새들이 물 위에서 쉬고 있어요. 멀리 돌아갔어요.'],hit:['소용돌이에 뗏목이 휙 돌았어요!','안개 속에서 바위에 쿵 부딪혔어요!']},
 4:{find:['바람에 밀려온 것을 건졌어요!','물 위에 뜬 것을 건져 올렸어요!'],big:['와, 바람이 한곳에 모아 둔 것이 있어요!'],rest:['바람이 막힌 자리예요. 노를 놓고 쉬었어요.'],quiet:['바람 소리뿐이에요. 아무것도 없어요.','한참 저었는데 빈 바다예요.'],nest:['바닷새들이 물 위에서 쉬고 있어요. 멀리 돌아갔어요.'],hit:['큰 물결이 뗏목을 덮쳤어요!','바람에 뗏목이 휙 기울었어요!']}
};
const ROCK_SVG={
 sutdol:'<path d="M12 86 18 46 34 30 70 24 98 36 108 86z" fill="#7d8890"/><path d="M19 46h84M17 56h89M15 66h92M14 76h94M32 34h66" stroke="#3f474e" stroke-width="3.5" fill="none"/><path d="M40 46v10M66 56v10M50 66v10M82 46v10M30 76v9M76 76v9" stroke="#3f474e" stroke-width="2.5"/>',
 chotdae:'<path d="M46 86 50 44 53 14 60 5 67 15 69 46 76 86z" fill="#7d8890"/><path d="M24 86 34 70 50 74 72 70 90 78 98 86z" fill="#69747c"/><path d="M58 16 57 70M65 34 66 66" stroke="#3f474e" stroke-width="2.5" fill="none"/>',
 samhyeong:'<path d="M6 86 14 44 32 26 58 20 88 28 106 50 114 86z" fill="#7d8890"/><path d="M20 86q0-26 11-26t11 26zM49 86q0-32 12-32t12 32zM81 86q0-24 10-24t10 24z" fill="#22282d"/>',
 dongnip:'<path fill-rule="evenodd" d="M10 86 16 40 34 22 78 18 100 34 110 86zM42 86h36q2-40-18-40T42 86z" fill="#7d8890"/>'
};
function boot(){
 const $=id=>document.getElementById(id),cv=$('map');if(!cv)return;const c=cv.getContext('2d'),fogCv=document.createElement('canvas'),fc=fogCv.getContext('2d');
 const calm=matchMedia('(prefers-reduced-motion: reduce)').matches,mark=ms=>window.DokdoTapGuard&&window.DokdoTapGuard.mark(ms),newSeed=()=>(Math.random()*2**32)|0;
 const read=()=>{try{const v=localStorage.getItem(KEY);return v?JSON.parse(v):null;}catch(e){return null;}};
 let raw=read(),begun=!!(raw&&raw.v===1),s=cleanSave(raw,newSeed()),view='title',vw=0,vh=0,raf=0,walk=1,shake=0,from={x:0,y:0},pop=[],data=null,busy=false,sure=false;
 const keep=()=>{begun=true;try{localStorage.setItem(KEY,JSON.stringify(s));}catch(e){}};
 // 소리(합성음)
 let ac=null;const wake=()=>{if(!ac){const A=window.AudioContext||window.webkitAudioContext;if(A)try{ac=new A();}catch(e){}}if(s.sound&&window.DokdoLoud)window.DokdoLoud();if(ac&&ac.state!=='running')ac.resume().catch(()=>{});};
 const tone=(f,d,v,type,to,at)=>{if(!s.sound||!ac)return;const o=ac.createOscillator(),g=ac.createGain(),t=ac.currentTime+(at||0);o.type=type||'triangle';o.frequency.setValueAtTime(f,t);if(to)o.frequency.exponentialRampToValueAtTime(to,t+d);g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(v,t+.01);g.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(g).connect(ac.destination);o.start(t);o.stop(t+d+.02);};
 const SFX={find:()=>[523,659].forEach((f,i)=>tone(f,.2,.06,'triangle',0,i*.08)),big:()=>[523,659,784,1047].forEach((f,i)=>tone(f,.25,.06,'triangle',0,i*.08)),rest:()=>tone(330,.5,.05,'sine',440),quiet:()=>tone(220,.2,.03,'sine',180),nest:()=>[900,700].forEach((f,i)=>tone(f,.12,.03,'triangle',f*.8,i*.14)),hit:()=>tone(120,.35,.12,'sawtooth',50),good:()=>SFX.find(),miss:()=>SFX.hit(),rock:()=>SFX.big(),step:()=>tone(180,.08,.03,'sine',140)};
 function bank(){if(data||bank.on)return;bank.on=true;const e=document.createElement('script');e.src='./assets/course-data.js';e.onload=()=>{data=window.DokdoCourseData||null;};e.onerror=()=>{bank.on=false;e.remove();};document.head.append(e);}
 const el=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e;};
 const btn=(cls,text,fn)=>{const b=el('button',cls,text);b.type='button';b.onclick=fn;return b;};
 const itemText=(got,sign)=>Object.keys(ITEMS).filter(k=>got[k]>0).map(k=>ITEMS[k][1]+' '+ITEMS[k][0]+' '+(sign||'')+got[k]).join('  ');
 const link=k=>{const a=el('a','',SRC[k][0]);a.href=SRC[k][1];a.target='_blank';a.rel='noopener noreferrer';return a;};

 /* ── 그림 ── */
 function size(){const r=cv.getBoundingClientRect(),d=Math.min(2,window.devicePixelRatio||1);if(!r.width)return;vw=r.width;vh=r.height;GAP=Math.max(54,Math.min(98,vh*.25));cv.width=Math.round(vw*d);cv.height=Math.round(vh*d);c.setTransform(d,0,0,d,0,0);fogCv.width=Math.ceil(vw/2);fogCv.height=Math.ceil(vh/2);fc.setTransform(.5,0,0,.5,0,0);draw(performance.now()/1000);}
 let GAP=92;
 // 갈림길 자리: 걸어온 길(trail)만 있으면 언제나 같은 지도가 나온다.
 const branch=(p,n,i)=>({x:p.x*.45+(i-(n-1)/2)*Math.min(112,(vw-90)/n),y:p.y-GAP});
 function points(){const out=[{x:0,y:0}],r=s.run;if(r)for(const t of r.trail)out.push(branch(out[out.length-1],t[2],t[3]));return out;}
 function person(x,y,k,o){ // (x,y)=발밑
  c.save();c.translate(x,y);c.scale(k,k);const vest=s.suit==='vest';
  if(s.tools.includes('staff')){c.strokeStyle='#a9793f';c.lineWidth=3;c.beginPath();c.moveTo(15,1);c.lineTo(12,-38);c.stroke();}
  if(s.tools.includes('flag')){c.strokeStyle='#d9dde0';c.lineWidth=2;c.beginPath();c.moveTo(-14,-8);c.lineTo(-16,-58);c.stroke();c.fillStyle='#B6D80C';c.beginPath();c.moveTo(-16,-58);c.lineTo(-36,-51);c.lineTo(-15.5,-44);c.fill();}
  c.fillStyle='#39424b';c.fillRect(-7,-14,6,14);c.fillRect(1,-14,6,14);
  c.fillStyle='#8a5a2e';c.beginPath();c.roundRect(-15,-33,9,17,3);c.fill();
  c.fillStyle=vest?'#f0802e':'#4c91a8';c.beginPath();c.roundRect(-10,-35,20,23,6);c.fill();
  if(vest){c.fillStyle='#ffe9d2';c.fillRect(-10,-27,20,3);c.fillRect(-1,-35,2,23);}
  if(s.tools.includes('line')){c.strokeStyle='#e6cf9a';c.lineWidth=3;c.beginPath();c.ellipse(8,-15,5,6,0,0,7);c.stroke();}
  c.fillStyle='#f3cfa6';c.beginPath();c.arc(0,-43,10,0,7);c.fill();
  c.fillStyle='#B6D80C';c.beginPath();c.arc(0,-46,10.5,Math.PI,0);c.fill();c.fillRect(-14,-47,28,3.5);
  c.fillStyle='#232528';c.beginPath();c.arc(-3.5,-41,1.4,0,7);c.arc(3.5,-41,1.4,0,7);c.fill();
  c.restore();
 }
 function raft(x,y,k,part){ // 통나무 다섯 개. part만큼만 그린다(만드는 중)
  c.save();c.translate(x,y);c.scale(k,k);const n=Math.round(5*part);
  for(let i=0;i<5;i++){const on=i<n;c.globalAlpha=on?1:.28;c.fillStyle=on?(i%2?'#a77643':'#94663a'):'#d9dde0';c.beginPath();c.roundRect(-40+i*2,-6+i*4,80,6,3);if(on)c.fill();else{c.strokeStyle='#d9dde0';c.setLineDash([4,4]);c.lineWidth=1.5;c.stroke();}}
  c.globalAlpha=1;c.setLineDash([]);if(part>=1){c.strokeStyle='#e6cf9a';c.lineWidth=3;c.beginPath();c.moveTo(-24,-7);c.lineTo(-18,17);c.moveTo(24,-7);c.lineTo(30,17);c.stroke();
   if(s.style==='load'){c.fillStyle='#8a5a2e';c.fillRect(-36,-18,15,14);c.fillStyle='#b98043';c.fillRect(-33,-29,12,11);c.strokeStyle='#5f3d1d';c.lineWidth=1.5;c.strokeRect(-36,-18,15,14);c.strokeRect(-33,-29,12,11);}
   if(s.boat==='small'){c.strokeStyle='#5f3d1d';c.lineWidth=4;c.beginPath();c.moveTo(26,-4);c.lineTo(26,-74);c.stroke();c.fillStyle='#f4f1e6';c.beginPath();c.moveTo(30,-72);c.quadraticCurveTo(66,-44,58,-14);c.lineTo(30,-14);c.fill();c.fillStyle='#B6D80C';c.fillRect(30,-34,28,6);}}
  c.restore();
 }
 const avatar=(x,y,k,sea,t)=>{const bob=calm||!sea?0:Math.sin(t*2)*2;if(sea){raft(x,y+bob+6,k*.9,1);person(x+(s.style==='load'?6:0)*k,y+bob+6,k,0);}else person(x,y,k,0);};
 function isles(cx,y,k,a){c.save();c.translate(cx,y);c.scale(k,k);c.globalAlpha=a;c.fillStyle='#66737c';c.beginPath();c.moveTo(-120,0);c.lineTo(-96,-44);c.lineTo(-74,-62);c.lineTo(-58,-96);c.lineTo(-44,-70);c.lineTo(-22,-40);c.lineTo(-10,0);c.fill();c.beginPath();c.moveTo(18,0);c.lineTo(30,-34);c.lineTo(50,-52);c.lineTo(84,-56);c.lineTo(104,-38);c.lineTo(122,0);c.fill();c.fillStyle='#7f8d96';c.beginPath();c.moveTo(-58,-96);c.lineTo(-44,-70);c.lineTo(-22,-40);c.lineTo(-10,0);c.lineTo(-48,0);c.fill();c.beginPath();c.moveTo(84,-56);c.lineTo(104,-38);c.lineTo(122,0);c.lineTo(74,0);c.fill();c.fillStyle='#66737c';c.beginPath();c.moveTo(-3,0);c.lineTo(3,-13);c.lineTo(10,0);c.fill();c.restore();}
 function mist(t,y0,y1,n,a){for(let i=0;i<n;i++){const w=vw*(.5+(i%3)*.2),x=((i*137+(calm?0:t*(6+i%4*3)))%(vw+w*2))-w,y=y0+(y1-y0)*((i*.37)%1),g=c.createRadialGradient(0,0,0,0,0,1);g.addColorStop(0,'rgba(208,218,222,'+a+')');g.addColorStop(1,'rgba(208,218,222,0)');c.save();c.translate(x,y);c.scale(w,34);c.fillStyle=g;c.beginPath();c.arc(0,0,1,0,7);c.fill();c.restore();}}
 function drawCamp(t){ // 쉬는 자리: 배가 점점 되어 가는 모습
  const pn=view==='play'?null:$(view),top=Math.max(130,Math.min(pn&&pn.offsetTop||300,420)),g=c.createLinearGradient(0,0,0,top);g.addColorStop(0,'#2b3a43');g.addColorStop(1,'#6d828b');c.fillStyle=g;c.fillRect(0,0,vw,vh);
  isles(vw/2,top*.6,Math.min(1.15,top/210),.85);c.fillStyle='#2f5a68';c.fillRect(0,top*.62,vw,vh);c.strokeStyle='#ffffff2e';c.lineWidth=2;for(let i=0;i<9;i++){const x=(i*83+(calm?0:t*8))%(vw+60)-30,y=top*(.67+(i%4)*.055);c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+11,y-4,x+22,y);c.stroke();}
  mist(t,top*.3,top*.68,7,.34);
  c.fillStyle='#8a8272';c.beginPath();c.moveTo(0,top*.9);c.quadraticCurveTo(vw*.45,top*.78,vw,top*.94);c.lineTo(vw,vh);c.lineTo(0,vh);c.fill();
  const need=STAGES[1].need,keys=Object.keys(need),part=s.stage>1?1:keys.reduce((a,k)=>a+Math.min(1,s.bag[k]/need[k]),0)/keys.length,k=Math.max(.9,Math.min(1.35,top/190));
  raft(vw*.62,top*.87,k,part);person(vw*.33,top*.95,k,0);
 }
 const shades={},shade=id=>shades[id]||(shades[id]=Object.assign(new Image(),{src:'data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="360" height="276" viewBox="0 0 120 92">'+ROCK_SVG[id]+'</svg>')}));
 function drawMap(t){
  const r=s.run,sea=r.stage>1,pts=points(),n=pts.length-1,cur=pts[n],e=walk<1?1-(1-walk)**3:1,me=walk<1&&n?{x:pts[n-1].x+(cur.x-pts[n-1].x)*e,y:pts[n-1].y+(cur.y-pts[n-1].y)*e}:cur;
  const ox=vw/2-me.x*.35+(shake>0&&!calm?Math.sin(t*70)*7*shake:0),oy=vh*(vh<240?.86:.72)-me.y,P=p=>[ox+p.x,oy+p.y];
  const low=lowTide(r),wind=windOf(r);c.fillStyle=sea?(r.stage===3?'#1f4552':r.stage===4?'#2b6070':low?'#4a8087':'#275866'):'#6f6a5e';c.fillRect(0,0,vw,vh);
  // 바닥 무늬: 지도와 함께 움직인다
  const y0=Math.floor((-oy)/46);for(let j=y0-1;j<y0+vh/46+2;j++)for(let i=-1;i<vw/64+1;i++){const h=Math.sin(i*12.9+j*78.2)*43758.5,q=h-Math.floor(h),x=ox-vw/2+i*64+q*40,y=oy+j*46+q*20;if(sea){c.strokeStyle='#ffffff1f';c.lineWidth=2;c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+9,y-5,x+18,y);c.quadraticCurveTo(x+27,y+5,x+36,y);c.stroke();}else{c.fillStyle=q>.5?'#7e786a':'#615c51';c.beginPath();c.ellipse(x,y,7+q*13,4+q*7,q,0,7);c.fill();}}
  if(!sea){c.fillStyle='#2f6472';c.beginPath();c.moveTo(0,0);for(let y=-20;y<=vh+20;y+=20)c.lineTo(vw*.1+Math.sin((y-oy)*.021)*16+(calm?0:Math.sin(t*1.1+y*.02)*3),y);c.lineTo(0,vh);c.fill();}
  if(wind){c.strokeStyle='#ffffff70';c.lineWidth=3;c.lineCap='round';for(let i=0;i<9;i++){const x=(((i*97+(calm?0:t*90*wind))%(vw+80))+vw+80)%(vw+80)-40,y=vh*(.12+(i*.37)%1*.8);c.beginPath();c.moveTo(x,y);c.lineTo(x+34*wind,y);c.lineTo(x+26*wind,y-6);c.moveTo(x+34*wind,y);c.lineTo(x+26*wind,y+6);c.stroke();}}
  const showOpts=r.phase==='fork'&&walk>=1,opts=showOpts?r.opts.map((o,i)=>branch(cur,r.opts.length,i)):[];
  const path=(a,b,col,w,dash)=>{const[x1,y1]=P(a),[x2,y2]=P(b);c.strokeStyle=col;c.lineWidth=w;c.setLineDash(dash||[]);c.lineCap='round';c.beginPath();c.moveTo(x1,y1);c.bezierCurveTo(x1,y1-GAP*.5,x2,y2+GAP*.5,x2,y2);c.stroke();c.setLineDash([]);};
  // 안 간 길, 걸어온 길
  r.trail.forEach((q,i)=>{for(let j=0;j<q[2];j++)if(j!==q[3]){const b=branch(pts[i],q[2],j);path(pts[i],b,'#ffffff30',5,[2,12]);const[x,y]=P(b);c.fillStyle='#d5dde066';c.font='700 19px Gmarket,sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText('?',x,y);}});
  for(let i=1;i<=n;i++)path(pts[i-1],pts[i],'#f1ead7',7);
  opts.forEach(o=>path(cur,o,'#ffffff8c',6,[3,13]));
  // 안개: 걸어온 곳만 걷힌다
  fc.globalCompositeOperation='source-over';fc.clearRect(0,0,vw,vh);fc.fillStyle='rgba(199,210,215,.9)';fc.fillRect(0,0,vw,vh);for(let i=0;i<8;i++){const x=((i*151+(calm?0:t*(9+i%3*5)))%(vw+240))-120,y=vh*((i*.31)%1),g=fc.createRadialGradient(x,y,0,x,y,110);g.addColorStop(0,'rgba(236,241,243,.6)');g.addColorStop(1,'rgba(236,241,243,0)');fc.fillStyle=g;fc.fillRect(x-110,y-110,220,220);}
  fc.globalCompositeOperation='destination-out';const hole=(p,R,a)=>{const[x,y]=P(p),g=fc.createRadialGradient(x,y,R*.25,x,y,R);g.addColorStop(0,'rgba(0,0,0,'+a+')');g.addColorStop(1,'rgba(0,0,0,0)');fc.fillStyle=g;fc.fillRect(x-R,y-R,R*2,R*2);};
  const dim=covered(r);pts.slice(0,walk<1?n:n+1).forEach((p,i)=>{if(i>=dim)hole(p,96,.95);});hole(me,128,1);opts.forEach(o=>hole(o,46,.55));c.drawImage(fogCv,0,0,vw,vh);
  if(r.phase==='rock'&&walk>=1){const w=Math.min(vw*.31,190,vh*.4);r.rocks.forEach((id,i)=>{const im=shade(id);if(im.complete&&im.naturalWidth){c.globalAlpha=.55+(calm?0:Math.sin(t*1.3+i*2)*.14);c.drawImage(im,vw/2+(i-1)*vw*.325-w/2,vh*.42-w*.77,w,w*.77);c.globalAlpha=1;}});}
  // 지나온 자리에 무엇이 있었는지
  const DOT={find:['#B6D80C','＋'],big:['#B6D80C','★'],rest:['#8fd0e0','♥'],quiet:['#a7abb0','·'],nest:['#a7abb0','♪'],hit:['#ff8a6b','!']};
  c.textAlign='center';c.textBaseline='middle';for(let i=1;i<=n;i++){if(i===n&&walk<1||i<dim)continue;const[x,y]=P(pts[i]),d=DOT[r.trail[i-1][1]];if(i===n)continue;c.fillStyle='#232528';c.beginPath();c.arc(x,y,16,0,7);c.fill();c.fillStyle=d[0];c.beginPath();c.arc(x,y,13,0,7);c.fill();c.fillStyle='#232528';c.font='700 17px Gmarket,sans-serif';c.fillText(d[1],x,y+1);}
  opts.forEach((o,i)=>{const[x,y]=P(o),z=calm?0:Math.sin(t*2+i*2)*2.5;c.fillStyle='#232528e6';c.beginPath();c.arc(x,y+z,24,0,7);c.fill();c.strokeStyle='#ffffffb0';c.lineWidth=2;c.stroke();c.font='23px sans-serif';c.fillStyle='#fff';c.fillText(STAGES[r.stage].signs.find(q=>q[0]===r.opts[i])[2],x,y+z+1);});
  const[mx,my]=P(me);c.fillStyle='#0003';c.beginPath();c.ellipse(mx,my+2,20,6,0,0,7);c.fill();avatar(mx,my+(walk<1&&!sea&&!calm?-Math.abs(Math.sin(walk*12))*5:0),.95,sea,t);
  c.font='700 20px Gmarket,sans-serif';c.textAlign='left';for(const q of pop){const a=Math.min(1,q.t*1.6);c.globalAlpha=a;c.lineWidth=5;c.strokeStyle='#232528';c.strokeText(q.text,mx+34,my-6-(1.6-q.t)*20-q.i*26);c.fillStyle=q.col;c.fillText(q.text,mx+34,my-6-(1.6-q.t)*20-q.i*26);c.globalAlpha=1;}
 }
 function draw(t){if(!vw)return;if(view==='play'&&s.run)drawMap(t);else drawCamp(t);}
 let last=0;function loop(n){raf=0;const dt=Math.min(.05,(n-last)/1000||0);last=n;if(walk<1)walk=Math.min(1,walk+dt/.6);shake=Math.max(0,shake-dt*2.6);for(let i=pop.length-1;i>=0;i--)if((pop[i].t-=dt)<=0)pop.splice(i,1);draw(n/1000);if(!document.hidden)raf=requestAnimationFrame(loop);}
 const wakeLoop=()=>{if(!raf){last=performance.now();raf=requestAnimationFrame(loop);}};

 /* ── 화면 바꾸기 ── */
 const PANELS=['title','camp','pick','made','play','ask','result'];
 function show(id,focus){mark(420);view=id==='ask'?'play':id;for(const p of PANELS)$(p).hidden=p!==id&&!(id==='ask'&&p==='play');document.body.classList.toggle('playing',id==='play'||id==='ask');$(id).scrollTop=0;size();const f=focus&&$(focus);if(f)f.focus({preventScroll:true});}
 const say=t=>{$('live').textContent=t;};
 function ladder(box){box.replaceChildren();LADDER.forEach(([name,boat],i)=>{const li=el('li',s.stage>i+1?'done':s.stage===i+1&&i<LAST_STAGE?'now':i>=LAST_STAGE?'lock':'');li.append(el('b','',String(i+1)),el('span','',name),el('small','',i>=LAST_STAGE?boat+' · 준비 중':s.stage>i+1?boat+' · 완료':boat));box.append(li);});}
 function sounds(){$('sound').textContent=s.sound?'소리 · 켜짐':'소리 · 꺼짐';$('sound').setAttribute('aria-pressed',String(s.sound));}
 function title(){$('start').textContent=s.run?'하던 탐험 이어서 하기':begun?'이어서 하기':'탐험 시작';$('t-now').textContent=begun?(s.stage>LAST_STAGE?'4단계까지 해냈어요 · 탐험 '+s.trips+'번':s.stage===4?'3단계까지 해냈어요 · 지금 4단계 '+LADDER[3][0]+' · 탐험 '+s.trips+'번':'지금 '+s.stage+'단계 · '+LADDER[s.stage-1][0]+' · 탐험 '+s.trips+'번'):'';$('t-now').hidden=!begun;$('reset').hidden=!begun;$('reset').textContent='처음부터 새로 하기';sure=false;ladder($('t-ladder'));sounds();show('title');}
 function forward(){ // 지금 해야 할 화면으로
  if(s.run){show('play');scene();return;}const p=pending(s);if(p){pick(p);return;}camp();
 }
 function pick(p){$('p-title').textContent=p.title;const b=$('p-list');b.replaceChildren();for(const o of[p.a,p.b]){const x=btn('x-pick','',()=>{if(!decide(s,o[0]))return;keep();SFX.find();camp();});x.append(el('b','',o[1]),el('span','',o[2]));x.dataset.pick=o[0];b.append(x);}show('pick','p-title');}
 function bar(k,have,need){const d=el('div','x-bar'+(have>=need?' full':'')),p=document.createElement('progress');p.max=need;p.value=Math.min(have,need);p.setAttribute('aria-hidden','true');d.append(el('span','',ITEMS[k][1]+' '+ITEMS[k][0]),p,el('b','',Math.min(have,9999)+' / '+need));return d;}
 function camp(){
  const over=s.stage>LAST_STAGE,st=STAGES[s.stage],need=needs(s),t=s.stage===3?target(s):null;
  $('c-step').textContent=over?'1~4단계 완료':s.stage===4?'1~3단계 완료 · 지금 4단계':s.stage+'단계 · 모두 10단계';$('c-name').textContent=over?'돛단배가 떴어요':st.name;
  $('c-goal').textContent=over?'다음 이야기 「'+LADDER[4][0]+'」은 준비하고 있어요. 그동안 바람 부는 바다를 다시 다녀와도 좋아요. 가장 멀리 간 기록은 '+s.best+'걸음이에요.':s.stage===1?'떠밀려 온 것을 모아 뗏목을 만들어요. 부표는 네 걸음째부터 나와요.':s.stage===2?'물에 뜬 것을 건져 구명조끼를 만들어요. 돛천은 네 걸음째부터 나와요.':s.stage===4?'돛대로 쓸 나무와 돛천을 모아 뗏목에 돛을 달아요. 돛천은 네 걸음째부터 나와요.':t.name+'를 찾아요. '+t.look+' 단서를 다 모으면 안개 속에 그림자가 나타나요.';
  $('c-rule').hidden=!LESSON[playStage(s)];$('c-rule').textContent=LESSON[playStage(s)]||'';
  const b=$('c-bars');b.replaceChildren(...Object.keys(need).map(k=>bar(k,s.bag[k],need[k])));
  $('c-rocks').hidden=s.stage<3;$('c-rocks').replaceChildren(...ROCKS.map(r=>el('li',s.rocks.includes(r.id)?'on':'',s.rocks.includes(r.id)?'✓ '+r.name:'？')));
  const ready=canBuild(s);$('c-build').hidden=!ready;$('c-build').textContent=ready?st.build:'';$('c-go').className=ready?'x-btn':'x-btn lime';$('c-go').textContent='탐험 떠나기';
  const spare=itemText(Object.fromEntries(Object.entries(both(s)).map(([k,v])=>[k,k in need?s.store[k]:k==='clue'?0:v])));$('c-spare').textContent=spare?'창고에 남은 것 · '+spare+' (도구를 만들 때 써요)':'';$('c-spare').hidden=!spare;
  const box=$('c-tools');box.replaceChildren();for(const id in TOOLS){const T=TOOLS[id],own=s.tools.includes(id),x=btn('x-tool'+(own?' own':''),'',()=>{if(make(s,id)){keep();SFX.big();say(T.name+' 완성. '+T.text);camp();$('c-tools').querySelector('[data-tool='+id+']').focus({preventScroll:true});}});x.dataset.tool=id;x.disabled=!canMake(s,id);const cost=Object.keys(T.cost).map(k=>ITEMS[k][0]+' '+T.cost[k]).join(' · ');x.append(el('i','',T.icon),el('b','',T.name),el('span','',T.text),el('small','',own?'가지고 있어요':canMake(s,id)?'만들기 · '+cost:'필요한 것 · '+cost));box.append(x);}
  ladder($('c-ladder'));show('camp','c-name');
 }
 /* ── 탐험 ── */
 function hud(){const r=s.run,m=maxHp(s),b=$('h-hp');b.replaceChildren();for(let i=0;i<m;i++)b.append(el('i',i<r.hp?'on':''));b.classList.toggle('low',r.hp<=2);b.setAttribute('aria-label','힘 '+m+'칸 가운데 '+r.hp+'칸');$('h-step').textContent=r.step+' / '+DEPTH+'걸음';$('h-got').textContent=itemText(r.got)||'아직 빈손';const t=ruleNow(r);$('h-rule').hidden=!t;$('h-rule').textContent=t;}
 const icon=(st,id)=>STAGES[st].signs.find(x=>x[0]===id)[2];
 function ruleNow(r){
  if(r.rule!==RULE)return'';
  if(r.stage===2){const[a,b]=swaps(s),low=lowTide(r),left=3-r.step%3;return(low?'🏖️ 썰물':'🌊 밀물')+' · '+left+'걸음 뒤 '+(low?'밀물':'썰물')+' · '+icon(2,a)+'⇄'+icon(2,b)+(low?' 뜻 바뀜':'');}
  if(r.stage===3)return r.won||r.free?'':'🌫️ 안개에 덮인 길 '+covered(r)+'칸 · 돌아갈 때 힘 '+covered(r);
  if(r.stage===4){const w=windOf(r);return w?'💨 바람 '+(w>0?'오른쪽 →':'← 왼쪽')+' · '+(2-r.step%2)+'걸음 뒤 바뀜':'💨 바람이 잠잠해요';}
  return'';
 }
 const visits=(st,id)=>{const m=(s.notes[st]||{})[id];return m?KINDS.reduce((a,k)=>a+m[k],0):0;};
 function scene(text,cls){
  const r=s.run;if(!r)return;hud();const box=$('choices');box.replaceChildren();$('rocks').replaceChildren();$('rocks').hidden=true;
  if(r.phase==='quiz'){ask();return;}
  if(r.phase==='fallen'){finish();return;}
  const lines=[];if(text)lines.push(el('p','x-line '+(cls||''),text));
  if(r.phase==='fork'){
   if(!r.step&&!text&&LESSON[r.stage]&&!s.taught.includes(r.stage))lines.push(el('p','x-hint','새 규칙 · '+LESSON[r.stage]));
   const fog=covered(r),low=lowTide(r);
   lines.push(el('p','x-ask',r.step?'더 갈까요, 돌아갈까요?':r.stage===1?'안개가 자욱해요. 어느 쪽으로 갈까요?':'물길이 갈라져요. 어느 쪽으로 갈까요?'));
   r.opts.forEach((id,i)=>{const q=STAGES[r.stage].signs.find(x=>x[0]===id),key=meaning(s,id),v=visits(r.stage,key),x=btn('x-way','',()=>move(i)),good=r.peek?nature(s,r.stage,key).good:-1,wind=sail(r,i);x.append(el('i','',q[2]),el('b','',q[1]),el('small',good===1?'good':good===0?'bad':'',good===1?'괜찮아 보여요':good===0?'위험해 보여요':v?v+'번 가 봤어요':'처음 봐요'));if(key!==id)x.append(el('em','','⇄ 지금은 '+icon(2,key)+' 뜻'));if(wind)x.append(el('em',wind>0?'with':'against',wind>0?'바람 타기 · 힘 0':'거스르기 · 힘 2'));box.append(x);});
   const row=el('div','x-row');if(r.food&&r.hp<maxHp(s))row.append(btn('x-btn eat','🍙 도시락 · 힘 +3',()=>{if(eat(s)){keep();SFX.rest();scene('도시락을 먹었어요. 힘이 났어요.','good');}}));
   if(r.step)row.append(btn('x-btn back',fog?(r.hp<=fog?'돌아가기 · 힘이 모자라요':'들고 돌아가기 · 힘 '+fog):'모은 것 들고 돌아가기',finish));if(row.children.length)box.append(row);
  }else if(r.phase==='event'){const e=EVENTS.find(x=>x.id===r.event);lines.push(el('p','x-ask',e.text));for(const k of['a','b'])box.append(btn('x-btn pick',e[k],()=>{if(busy)return;const o=meet(s,k);if(!o)return;keep();after(o,o.text);}));}
  else if(r.phase==='rock'){const t=target(s);lines.push(el('p','x-ask','안개 속에 그림자 셋이 보여요. '+t.name+'는 어느 것일까요?'),el('p','x-hint',t.look));const b=$('rocks');b.hidden=false;r.rocks.forEach((id,i)=>{const x=btn('x-rock','',()=>{if(busy)return;const o=spot(s,id);if(!o)return;keep();if(o.k==='rock'){const R=ROCKS.find(q=>q.id===id);after(o,R.name+'를 찾았어요!',R);}else after(o,'다른 바위였어요. 뱃머리를 돌리느라 힘이 빠졌어요. 다음 걸음이나 다음 탐험에서 다시 찾아봐요.');});x.innerHTML='<svg viewBox="0 0 120 92" aria-hidden="true">'+ROCK_SVG[id]+'<path d="M0 86h120v6H0z" fill="#4f7f8d"/></svg>';x.setAttribute('aria-label',(i+1)+'번 그림자. '+(id===DECOY.id?'문처럼 뚫린 바위예요.':ROCKS.find(q=>q.id===id).look));x.dataset.rock=id;b.append(x);});}
  else if(r.phase==='edge'){lines.push(el('p','x-ask',r.won?'바위 세 곳을 모두 찾았어요. 이제 돌아가요!':r.free?'숨을 고르고 길을 다시 찾았어요. 이제 돌아가요!':'더 갈 곳이 없어요. 여기가 안개의 끝이에요!'));box.append(btn('x-btn lime',covered(r)?'들고 돌아가기 · 힘 '+covered(r):'모은 것 들고 돌아가기',finish));}
  $('story').replaceChildren(...lines);$('story').scrollTop=0;say(lines.map(x=>x.textContent).join(' '));mark(320);
 }
 function after(o,text,rock){ // 결과를 보여 주고 다음 차례로
  const cls=o.k==='hit'||o.k==='miss'?'bad':o.k==='quiet'||o.k==='nest'?'':'good';(SFX[o.k]||SFX.quiet)();pop=[];const gain=Object.keys(o.got);gain.forEach((k,i)=>pop.push({text:ITEMS[k][0]+' +'+o.got[k],col:'#d9f25a',t:1.6,i}));if(o.hp<-1||o.hp>0)pop.push({text:'힘 '+(o.hp>0?'+':'')+o.hp,col:o.hp>0?'#a9e4f2':'#ffb09a',t:1.6,i:gain.length});if(cls==='bad')shake=1;
  scene(text+(gain.length?' '+itemText(o.got,'+'):''),cls);
  if(rock&&s.run){const p=el('p','x-fact',rock.fact+' ');const m=el('small','','출처 · ');m.append(link(rock.src));p.append(m);$('story').insertBefore(p,$('story').children[1]||null);say(rock.name+'를 찾았어요. '+rock.fact);$('story').replaceChildren($('story').children[0],p);$('rocks').hidden=true;$('choices').replaceChildren(btn('x-btn lime','계속하기',()=>scene()));}
 }
 function move(i){
  if(busy)return;const r=s.run,o=go(s,i);if(!o)return;keep();busy=true;walk=calm?1:0;pop=[];SFX.step();$('choices').replaceChildren();$('story').replaceChildren(el('p','x-line','안개 속으로 들어가요…'));
  const list=TALK[r.stage][o.k],text=list[Math.floor(Math.random()*list.length)];
  setTimeout(()=>{busy=false;walk=1;if(s.run!==r||view!=='play')return;after(o,text);},calm?120:640);
 }
 function finish(){
  if(busy)return;const o=home(s);if(!o)return;keep();pop=[];if(o.quiz){ask();return;}$('r-title').textContent=o.won?'안개 속 물길을 해냈어요!':o.fell?'지쳐서 돌아왔어요':'무사히 돌아왔어요';
  const got=itemText(o.kept),lost=itemText(o.lost);$('r-text').textContent=(o.step?o.step+'걸음까지 다녀왔어요. ':'')+(o.fog&&!o.fell?'안개에 덮인 길을 지나느라 힘이 '+o.fog+'칸 들었어요. ':'')+(o.fell?'지치기 전에 돌아서면 모두 가져올 수 있어요.':o.won?'숫돌바위, 촛대바위, 삼형제굴바위를 모두 찾았어요.':o.step>=DEPTH?'안개의 끝이었어요. 다음에는 다른 길로 가 볼까요?':'다음에는 수첩을 보고 더 멀리 가 볼까요?');
  $('r-got').textContent=got?'가져온 것 · '+got:'가져온 것이 없어요';$('r-lost').hidden=!lost;$('r-lost').textContent=lost?'잃어버린 것 · '+lost:'';
  const need=needs(s);$('r-bars').replaceChildren(...Object.keys(need).map(k=>bar(k,s.bag[k],need[k])));if(o.won)SFX.big();show('result','r-title');
 }
 function ask(){
  const r=s.run,q=data&&pickQuestion(data,s.asked,Math.random);show('ask','a-q');$('a-after').hidden=true;$('a-list').replaceChildren();
  if(!q){$('a-q').textContent='문제를 불러오지 못했어요. 이번에는 그냥 일어나요!';$('a-list').append(btn('x-btn lime','다시 일어나기',()=>{rescue(s,true);keep();show('play');scene(r.free?'':'숨을 고르고 다시 일어났어요.','good');}));return;}
  $('a-q').textContent=q.q;q.choices.forEach(o=>$('a-list').append(btn('x-choice',o.text,e=>{
   if(s.run!==r||r.phase!=='quiz')return;rescue(s,o.right);s.asked.push(q.id);s.asked=s.asked.slice(-60);keep();const hit=e.currentTarget;[...$('a-list').children].forEach((b,i)=>{b.disabled=true;if(q.choices[i].right){b.classList.add('right');b.textContent='○ '+b.textContent;}});if(!o.right){hit.classList.add('wrong');hit.textContent='✕ '+hit.textContent;}
   $('a-mark').textContent=o.right?'맞았어요! 다시 일어나요.':'아쉬워요. 돌아가야 해요.';$('a-why').textContent=q.explain;const m=$('a-src');m.replaceChildren('출처 · ');q.src.forEach((x,i)=>{if(i)m.append(', ');const a=el('a','',x.title);a.href=x.url;a.target='_blank';a.rel='noopener noreferrer';m.append(a);});
   (o.right?SFX.big:SFX.hit)();$('a-after').hidden=false;mark(420);$('a-next').textContent=o.right&&!r.free?'이어서 탐험하기':'돌아가기';$('a-next').onclick=()=>{if(o.right){show('play');scene(r.free?'':'다시 일어났어요. 힘이 2칸 남았어요.','good');}else finish();};$('a-next').focus({preventScroll:true});$('a-after').scrollIntoView({block:'nearest'});})));
 }
 /* ── 수첩 ── */
 const book=$('book');
 function openBook(){
  const b=$('b-body');b.replaceChildren();const now=s.run?s.run.stage:playStage(s);
  const[sa,sb]=swaps(s),low=!!s.run&&lowTide(s.run);
  for(const st of[now].concat([1,2,3,4].filter(x=>x!==now&&x<=s.stage&&s.notes[x]))){
   b.append(el('h3','',STAGES[st].name+(st===now?' · 지금':'')));if(LESSON[st])b.append(el('p','x-note',LESSON[st]+(st===2?' 수첩에는 본래 뜻의 자리에 적어요.'+(s.run&&s.run.stage===2?' 지금은 '+(low?'썰물이에요.':'밀물이에요.'):''):'')));const ul=el('ul','x-notes');for(const[id,text,icon]of STAGES[st].signs){const m=(s.notes[st]||{})[id],n=visits(st,id),li=el('li',s.run&&s.run.stage===st&&s.run.phase==='fork'&&s.run.opts.includes(id)?'here':'');li.append(el('i','',icon),el('b','',text+(st===2&&(id===sa||id===sb)?' ⇄ 썰물에는 '+STAGES[2].signs.find(x=>x[0]===(id===sa?sb:sa))[2]+' 자리를 봐요':'')));
    if(!n)li.append(el('small','','아직 안 가 봤어요'));else{const good=m.find+m.big+m.rest,meh=m.quiet+m.nest,g=el('span','x-mix');for(const[k,v]of[['g',good],['m',meh],['h',m.hit]])if(v){const z=el('u',k);z.style.flexGrow=v;g.append(z);}li.append(g,el('small','',[['주움',m.find],['많이 주움',m.big],['쉼',m.rest],['헛걸음',meh],['위험',m.hit]].filter(x=>x[1]).map(x=>x[0]+' '+x[1]).join(' · ')));}ul.append(li);}b.append(ul);}
  if(s.rocks.length){b.append(el('h3','','찾은 바위'));for(const r of ROCKS.filter(x=>s.rocks.includes(x.id))){const p=el('p','x-rockfact');p.append(el('b','',r.name),' '+r.fact+' ');const m=el('small','','출처 · ');m.append(link(r.src));p.append(m);b.append(p);}}
  book.showModal();book.scrollTop=0;
 }
 $('close-book').onclick=()=>book.close();book.addEventListener('click',e=>{if(e.target===book)book.close();});for(const id of['h-book','c-book'])$(id).onclick=openBook;
 $('start').onclick=()=>{wake();bank();if(!begun)keep();forward();};
 $('c-go').onclick=()=>{wake();bank();if(!depart(s,newSeed()))return;keep();walk=1;pop=[];show('play');scene();};
 $('c-build').onclick=()=>{const st=s.stage;if(!build(s))return;keep();SFX.big();$('m-title').textContent=st===1?'뗏목이 떴어요!':st===2?'구명조끼를 입었어요!':'돛이 바람을 안았어요!';$('m-text').textContent=st===1?'통나무를 밧줄로 묶고 부표를 달았어요. 이제 바닷가를 떠나 섬 앞바다로 나가요. 여기서는 낌새가 모두 새로워요. 남은 재료는 창고에 두었어요.':st===4?'돛대를 세우고 돛천을 펼쳤어요. 이제 뗏목이 아니라 돛단배예요. 4단계까지 모두 해냈어요!':'부표와 돛천을 엮어 만들었어요. 이제 안개 속 물길로 들어가 바위 세 곳을 찾아요.';$('m-next').textContent=st===4?'기지로 돌아가기':'다음 단계로';show('made','m-title');};
 $('m-next').onclick=forward;$('r-next').onclick=forward;$('leave').onclick=()=>{busy=false;walk=1;title();};$('c-home').onclick=title;
 $('sound').onclick=()=>{s.sound=!s.sound;if(begun)keep();sounds();if(s.sound){wake();SFX.find();}else if(window.DokdoLoud)window.DokdoLoud.stop();};
 $('reset').onclick=()=>{if(!sure){sure=true;$('reset').textContent='정말 지울까요? 모은 것과 수첩이 모두 사라져요. 한 번 더 누르면 지워요';mark(700);return;}const sound=s.sound;s=fresh(newSeed());s.sound=sound;begun=false;try{localStorage.removeItem(KEY);}catch(e){}title();};
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)wakeLoop();});window.addEventListener('resize',size);if(window.ResizeObserver)new ResizeObserver(size).observe(cv);
 title();wakeLoop();
 api.test={get save(){return s;},set save(v){s=v;keep();title();},get busy(){return busy;},forward};
}
const api={KEY,RULE,LESSON,HARM,swaps,meaning,lowTide,covered,windOf,sail,stash,SRC,ITEMS,LADDER,STAGES,NATURE,KINDS,CHOICES,TOOLS,ROCKS,DECOY,EVENTS,DEPTH,LAST_STAGE,fresh,nature,maxHp,target,needs,pending,decide,covers,canMake,make,canBuild,build,depart,go,meet,spot,eat,rescue,home,lose,cleanSave,pickQuestion,playStage,boot};
return api;
});
