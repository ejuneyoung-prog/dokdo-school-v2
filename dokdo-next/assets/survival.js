/* 독도에서 살아남기: 떠내려온 뗏목에서 다섯 밤을 버티고 구조 신호기를 고쳐 구조선을 부르는 놀이.
   낮에는 떠내려오는 것 셋 가운데 하나를 건지고, 밤에는 낮에 준비한 것으로 버틴다.
   위쪽은 화면 없이도 도는 규칙(검사와 모의 실행에서 그대로 쓴다), 아래쪽 boot는 그림·글·소리다.
   표류, 예보, 밤에 생기는 일은 모두 상상이다. 돌·풀·동물을 가져가는 행동은 넣지 않는다. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else{root.DokdoSurvival=api;api.boot();}})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
const KEY='dokdo-survival-v1',DAYS=5,ACTS=2,HP=10,RAFT=5,PARTS=3,SHOW=2;
/* 1/1 교수님: "좀 어려워", "너무 많은 선택을 강요해". 하루에 두 번만 건지고, 떠내려오는 것도 둘 가운데 하나만 고른다.
   저녁은 저절로 밤이 되고, 밤에는 막아 줄 것이 있으면 고르지 않아도 된다. 재료는 한 가지만 든다. */
const ITEMS={food:['식량','🍙'],water:['물','💧'],wood:['나무','🪵'],rope:['밧줄','🪢'],part:['부품','⚙️']};
/* 떠내려오는 것. ok는 성공 확률(%), 넷째 날부터 바다가 거칠어져 10 낮아진다. far는 실패하면 다치는 것. 화면의 숫자가 곧 실제 확률이다. */
const DRIFT={
 plank:{name:'떠밀려 온 나무',icon:'🪵',w:18,ok:90,gain:{wood:2}},
 logs:{name:'나무 한 무더기',icon:'🪵',w:9,far:1,ok:70,gain:{wood:4,rope:1}},
 rope:{name:'엉킨 밧줄',icon:'🪢',w:14,ok:90,gain:{rope:2}},
 net:{name:'버려진 그물',icon:'🕸️',w:9,far:1,ok:70,gain:{rope:4}},
 jug:{name:'뚜껑 닫힌 보급 물통',icon:'💧',w:14,ok:90,gain:{water:3}},
 buoy:{name:'가까운 보급 부표',icon:'🟠',w:13,ok:90,gain:{food:2,water:1}},
 buoy2:{name:'먼 보급 부표',icon:'🟠',w:9,far:1,ok:60,gain:{food:3,water:3}},
 part:{name:'반짝이는 기계 부품',icon:'⚙️',w:26,far:1,ok:70,gain:{part:1}},
 part2:{name:'기계 부품 꾸러미',icon:'⚙️',w:5,far:1,ok:50,gain:{part:2}},
 blur:{name:'안개 속 무언가',icon:'❔',w:6,far:1,ok:50,gain:{part:1,food:1}}
};
/* 묻는 말도 날마다 다르다 */
const ASKS=['첫날이에요. 무엇부터 건질까요?','물살이 빨라요. 하나만 붙잡을 수 있어요!','꼬르륵… 지금 가장 모자란 것은 무엇일까요?','구름이 몰려와요. 오늘 밤에 쓸 것을 골라요.','마지막 고비예요. 무엇이 있어야 버틸까요?'];
/* 날마다 다른 사건(1/1 교수님: "같은 패턴이 너무 반복된다"). 낮의 첫 행동이고, 한 번의 도전에서 같은 사건은 다시 나오지 않는다.
   ok 성공 확률 · need 드는 재료 · win/lose 결과 · next 다음 날로 이어지는 사건 */
const EVENTS={
 fog:{icon:'🌫️',q:[920102],text:'아침부터 안개가 짙어요. 어디선가 뱃고동 소리가 들려요.',a:{t:'냄비를 두드려 알린다',ok:70,win:{next:'boat'},say:'내일 좋은 일이 있을지도',y:'뿌우! 뱃고동이 한 번 대답하고 멀어졌어요. 내일도 귀 기울여 봐요.',lose:{hp:-1},n:'팔만 아프고 소리는 멀어졌어요.'},b:{t:'안개가 걷히길 기다린다',ok:100,win:{hp:1},y:'푹 쉬었더니 기운이 나요.'}},
 ship:{icon:'🚢',q:[920221],text:'수평선에 배가 지나가요! 너무 멀어서 우리를 못 볼 것 같아요.',a:{t:'배가 지나간 쪽으로 간다',ok:60,win:{part:1,food:1},y:'배가 지나간 자리에 상자가 떠 있어요!',lose:{raft:-1},n:'배가 만든 물결에 뗏목이 쿵쿵 흔들렸어요.'},b:{t:'가까운 나무를 건진다',ok:90,win:{wood:2},y:'물결을 타고 온 나무를 건졌어요.',lose:{},n:'나무가 물살에 쓸려 갔어요.'}},
 leak:{icon:'🛟',text:'쩍! 통나무 사이가 벌어졌어요.',a:{t:'밧줄로 꽉 묶는다',need:{rope:1},ok:90,win:{},say:'뗏목을 지켜요',y:'단단히 묶었어요!',lose:{raft:-1},n:'밧줄이 미끄러져 조금 벌어졌어요.'},b:{t:'틈에 낀 반짝이는 것부터 꺼낸다',ok:60,win:{part:1},y:'부품이었어요! 통나무는 저절로 맞물렸어요. 휴!',lose:{raft:-2},n:'꺼내는 사이 통나무 하나가 떨어져 나갔어요.'}},
 gull:{icon:'🐦',q:[920061],text:'지친 바닷새가 돛대에 내려앉았어요. 꾸벅꾸벅 졸고 있어요.',a:{t:'조용히 쉬게 둔다',ok:100,win:{next:'birdback'},say:'내일 좋은 일이 있을지도',y:'새가 한참 자고 날아올랐어요. 또 만날 수 있을까요?'},b:{t:'돛을 돌려 빠른 물길을 탄다',ok:70,win:{part:1},y:'새는 놀라 날아갔지만 부품을 건졌어요.',lose:{},n:'새도 날아가고 아무것도 못 건졌어요.'}},
 crate:{icon:'📦',text:'커다란 상자가 둥둥 떠 있어요. 꽤 무거워 보여요.',a:{t:'장대로 끌어당긴다',ok:60,win:{part:1,food:1},y:'상자 안에 기계 부품이 들어 있어요!',lose:{raft:-1},n:'상자가 뗏목을 쿵 들이받았어요.'},b:{t:'상자를 뜯어 나무로 쓴다',ok:90,win:{wood:3},y:'튼튼한 판자가 세 장! 지붕도 뗏목도 고칠 수 있어요.',lose:{},n:'너무 단단해서 그냥 떠나보냈어요.'}},
 dolphin:{icon:'🐬',q:[920089],text:'돌고래 떼가 멀리서 지나가요. 가까이 가면 놀랄 거예요.',a:{t:'멀리서 조용히 지켜본다',ok:70,win:{water:2,food:1},y:'돌고래가 지나간 뒤 보급 부표가 보였어요!',lose:{raft:-1},n:'물결이 일어 통나무가 삐걱거려요.'},b:{t:'돛 그늘에서 쉰다',ok:100,win:{hp:2},y:'찰싹찰싹 헤엄 소리를 들으며 푹 쉬었어요.'}},
 sun:{icon:'☀️',q:[920058],text:'햇볕이 쨍쨍해요. 목이 바짝바짝 말라요.',a:{t:'나무로 그늘을 만든다',need:{wood:1},ok:90,win:{hp:2},y:'그늘에서 쉬니 살 것 같아요.',lose:{water:-1},n:'그늘이 자꾸 쓰러져 물을 더 마셨어요.'},b:{t:'모자를 쓰고 부품을 찾는다',ok:60,win:{part:1},y:'물 위에서 반짝! 장대로 부품을 건졌어요.',lose:{water:-2},n:'땀만 뻘뻘. 물을 많이 마셨어요.'}},
 current:{icon:'🌀',q:[920029],text:'물길이 둘로 갈라져요. 왼쪽은 빠르고 오른쪽은 잔잔해요.',a:{t:'빠른 물길로 간다',ok:60,win:{part:1},y:'씽! 떠내려온 부품을 제일 먼저 건졌어요.',lose:{raft:-2},n:'바위에 쿵! 뗏목이 많이 상했어요.'},b:{t:'잔잔한 물길로 간다',ok:90,win:{wood:1,rope:1},y:'천천히 가며 재료를 모았어요.',lose:{},n:'너무 잔잔해서 아무것도 없었어요.'}},
 bottle:{icon:'🍾',text:'유리병이 통통 부딪혀요. 안에 쪽지가 보여요.',a:{t:'장대로 건져 쪽지를 읽는다',ok:80,win:{next:'map'},say:'내일 좋은 일이 있을지도',y:'“빨간 부표 옆에 상자를 띄워 두었다.” 내일 찾아가 봐요!',lose:{},n:'글씨가 물에 번져 읽을 수 없어요.'},b:{t:'병은 두고 내 물통을 살핀다',ok:100,win:{water:1},y:'빗물이 조금 더 모여 있었어요.'}},
 wet:{icon:'🧺',text:'밤새 물이 튀어 식량 바구니가 젖었어요.',a:{t:'햇볕에 널어 말린다',ok:70,win:{food:1},y:'바싹 말랐어요. 바닥에 있던 것까지 찾았어요!',lose:{food:-2},n:'물결이 식량을 쓸어 갔어요.'},b:{t:'젖지 않은 것부터 먹는다',need:{food:1},ok:100,win:{hp:2},y:'배가 부르니 힘이 나요.'}},
 boat:{icon:'📯',q:[920102],text:'어제 대답하던 뱃고동이 다시 울려요. 안개가 짙어 배는 보이지 않아요.',a:{t:'등불을 흔든다',ok:80,win:{food:2,water:2},y:'배는 길을 못 찾았지만, 우리 쪽으로 보급 부표를 띄워 보냈어요!',lose:{},n:'안개가 등불을 삼켰어요. 뱃고동이 멀어져요.'},b:{t:'뱃고동 소리를 따라간다',ok:70,win:{part:1},y:'배는 놓쳤지만, 배가 지나간 자리에 부품이 떠 있었어요!',lose:{raft:-1},n:'안개 속에서 바위를 스쳤어요.'}},
 birdback:{icon:'🕊️',q:[920061],text:'어제 쉬어 간 바닷새가 돌아와 머리 위를 빙빙 돌아요.',a:{t:'새가 나는 쪽으로 간다',ok:90,win:{part:1,food:1},y:'새가 맴돌던 곳에 보급 상자가 있었어요!',lose:{},n:'새가 너무 높이 날아 놓쳤어요.'},b:{t:'손을 흔들고 쉰다',ok:100,win:{hp:2},y:'새도 나도 오늘은 편안해요.'}},
 map:{icon:'🗺️',text:'쪽지에 적힌 빨간 부표가 보여요! 그런데 물결이 세요.',a:{t:'부표에 묶인 상자를 연다',ok:70,win:{part:2},y:'찾았다! 상자 안에 부품이 들어 있어요.',lose:{raft:-1},n:'물결에 밀려 뗏목이 긁혔어요.'},b:{t:'부표에 걸린 도시락과 물통을 건진다',ok:90,win:{food:1,water:2},y:'장대 끝에 쏙! 배부터 채울 수 있게 됐어요.',lose:{},n:'물결이 먼저 채 갔어요.'}}
};
const FOLLOW=['boat','birdback','map'];
const THREATS={
 rain:{name:'차가운 비',icon:'🌧️',by:'roof',text:['차가운 비가 쏟아져요. 온몸이 젖어요.','빗줄기가 점점 굵어져요. 담요까지 젖어 가요.'],cost:'wood',use:'나무로 비막이를 덧댄다'},
 cold:{name:'매서운 추위',icon:'🥶',by:'roof',text:['입김이 하얗게 나와요. 손끝이 시려요.','밤바람이 얼음장 같아요. 이가 딱딱 부딪혀요.'],cost:'wood',use:'나무로 바람막이를 세운다'},
 wind:{name:'강풍',icon:'🌬️',by:'anchor',text:['바람이 세져요. 돛대가 휘청거려요.','윙윙! 짐이 날아갈 것 같아요.'],cost:'rope',use:'밧줄로 짐을 단단히 묶는다'},
 surge:{name:'큰 너울',icon:'🌊',by:'anchor',text:['집채만 한 너울이 다가와요.','뗏목이 하늘로 솟았다 뚝 떨어져요.'],cost:'rope',use:'밧줄로 통나무를 더 묶는다'},
 calm:{name:'잔잔한 밤',icon:'🌙',by:'',text:['오늘 밤은 바다가 조용해요.','물결 소리만 찰랑찰랑 들려요.'],cost:'',use:''}
};
const CRAFT={
 raft:{name:'뗏목 고치기',icon:'🛠️',cost:{wood:2},text:'부서진 뗏목을 2칸 고쳐요',last:0},
 roof:{name:'지붕',icon:'⛺',cost:{wood:2},text:'비와 추위를 막아 줘요',last:2},
 anchor:{name:'닻줄',icon:'⚓',cost:{rope:2},text:'강풍과 너울을 막아 줘요',last:2},
 barrel:{name:'빗물통',icon:'🪣',cost:{wood:2},text:'아침마다 물 1, 비 온 다음 날은 물 3',last:0},
 radio:{name:'구조 신호기',icon:'📡',cost:{part:PARTS,wood:1},text:'다섯째 밤을 넘기면 구조선이 와요',last:0}
};
/* 지난 도전에서 버틴 밤이 쌓이면 열린다. 떠날 때 하나만 고른다. */
const PERKS={
 none:{name:'준비물 없이',icon:'🙂',at:0,text:'처음 그대로 시작해요'},
 jug:{name:'빗물통',icon:'🪣',at:3,text:'빗물통을 달고 시작해요'},
 rope:{name:'튼튼한 닻줄',icon:'⚓',at:8,text:'닻줄을 달고 시작해요'},
 body:{name:'튼튼한 몸',icon:'💪',at:15,text:'체력이 13칸이에요'},
 note:{name:'신호기 부품',icon:'📡',at:25,text:'부품 1을 가지고 시작해요'}
};
/* 두 번째로 생기는 밤의 일. a·b 가운데 고른다. need는 a에 드는 재료 */
const NIGHTS=[
 {id:'jug',text:'물통이 데굴데굴 굴러가요!',a:'줄을 잡고 물통을 붙든다',b:'그냥 둔다',ok:60,la:'물을 지켜요',lb:'물 −2'},
 {id:'light',text:'멀리 배 불빛이 보여요. 등을 흔들어 볼까요?',a:'밤새 흔든다',b:'잠을 잔다',ok:60,la:'🍙 식량 +2 💧 물 +2 · 내일 할 일 −1',lb:'❤️ 체력 +1'},
 {id:'wood',text:'어둠 속에서 나무 부딪히는 소리가 나요.',a:'긴 장대로 끌어온다',b:'이불을 덮고 잔다',ok:70,la:'🪵 나무 +2',lb:'❤️ 체력 +1'},
 {id:'leak',text:'통나무를 묶은 밧줄이 느슨해졌어요.',a:'밧줄 1로 다시 묶는다',b:'손으로 꼭 붙잡는다',need:{rope:1},la:'뗏목을 지켜요',lb:'뗏목 −1'},
 {id:'stars',text:'구름이 걷히고 별이 쏟아져요.',a:'별을 보며 푹 쉰다',b:'별빛에 도구를 손본다',la:'❤️ 체력 +2',lb:'🪵 나무 +1 🪢 밧줄 +1'}
];

const next32=a=>{a=(a+0x6D2B79F5)|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return[a,((t^t>>>14)>>>0)/4294967296];};
const rnd=g=>{const[s,v]=next32(g.rng);g.rng=s;return v;};
const shuffle=(list,rng)=>{const a=list.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;};
const fresh=()=>({v:1,nights:0,plays:0,wins:0,stars:0,best:0,perk:'none',asked:[],seen:[],sound:true,run:null});
const open=(s,id)=>!!PERKS[id]&&s.nights>=PERKS[id].at;
const maxHp=g=>HP+(g.perk==='body'?3:0);
/* ───────── 한 번의 도전 ───────── */
function start(s,perk,seed){
 if(s.run||!open(s,perk))return false;s.perk=perk;
 s.run={rng:seed|0,perk,day:1,acts:ACTS,hp:HP,raft:RAFT,ev:'',plan:[],next:'',bag:{food:3,water:3,wood:1,rope:1,part:0},made:{raft:0,roof:0,anchor:0,barrel:0,radio:0},drift:[],sky:[],threat:'',tip:0,quiz:1,qid:0,why:'',phase:'day',step:'',scene:'',tired:0,wet:0,last:null,end:'',lastScene:''};
 const g=s.run;g.hp=maxHp(g);if(perk==='jug')g.made.barrel=1;if(perk==='rope')g.made.anchor=2;if(perk==='note')g.bag.part+=1;
 forecast(g);story(s);deal(g);return true;
}
/* 오늘의 사건. 어제 고른 것에서 이어지는 일이 먼저다. 다음으로 아직 한 번도 못 본 사건부터 나온다(s.seen). */
function story(s){
 const g=s.run,saw=id=>{g.ev=id;s.seen=s.seen.filter(x=>x!==id).concat(id).slice(-40);};
 if(g.next){const n=g.next;g.next='';saw(n);return;}
 if(!g.plan.length){const mix=a=>{for(let i=a.length-1;i>0;i--){const j=Math.floor(rnd(g)*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;},all=Object.keys(EVENTS).filter(k=>!FOLLOW.includes(k)&&k!==g.ev);g.plan=mix(all.filter(k=>!s.seen.includes(k))).concat(mix(all.filter(k=>s.seen.includes(k))));}
 saw(g.plan.shift());
}
/* 예보: 확률대로 정직하게 정해진다. 어젯밤과 같은 일은 이어서 오지 않는다. */
function forecast(g){
 const all=Object.keys(THREATS).filter(k=>k!=='calm'&&k!==g.threat),main=all[Math.floor(rnd(g)*all.length)],rest=all.filter(k=>k!==main).concat(g.day>1&&g.day<DAYS?['calm']:[]),other=rest[Math.floor(rnd(g)*rest.length)],p=70+Math.floor(rnd(g)*3)*10;
 g.sky=[[main,p],[other,100-p]];g.threat=rnd(g)*100<p?main:other;g.tip=0;
}
/* 성공 확률(%). 화면에 그대로 보여 준다. 100인 것은 언제나 100이다. */
const fade=(g,p)=>p>=100?100:Math.max(20,p-(g.day>=4?10:0));
const driftOdds=(g,id)=>fade(g,DRIFT[id].ok),eventOdds=(g,c)=>fade(g,EVENTS[g.ev][c].ok);
function nightOdds(g,c){if(g.step==='scene'){const e=NIGHTS.find(x=>x.id===g.scene);return c==='a'?e.ok||100:e.okb||100;}return g.threat==='calm'?100:fade(g,guard(g)?90:c==='b'?70:NAKED);}
const NAKED=50;
const roll=(g,p)=>rnd(g)*100<p;
const KIND={plank:'mat',logs:'mat',rope:'rope',net:'rope',jug:'eat',buoy:'eat',buoy2:'eat',part:'part',part2:'part',blur:'part'};
function deal(g){
 const ids=Object.keys(DRIFT).filter(k=>!(DRIFT[k].gain.part&&(g.made.radio||g.bag.part>=PARTS))),out=[],draw=list=>{let x=rnd(g)*list.reduce((a,k)=>a+DRIFT[k].w,0);return list.find(k=>(x-=DRIFT[k].w)<0)||list[list.length-1];};
 if(g.bag.food<1||g.bag.water<1)out.push(draw(ids.filter(k=>KIND[k]==='eat'&&(g.bag.food>0||DRIFT[k].gain.food))));/* 굶고 있으면 먹을 것이 하나는 온다 */
 if(!g.made.radio&&g.bag.part<Math.min(PARTS,g.day-1))out.push('part');/* 부품이 뒤처지면 하나는 꼭 떠내려온다 */
 while(out.length<SHOW)out.push(draw(ids.filter(k=>!out.some(o=>KIND[o]===KIND[k]))));g.drift=out;
}
const add=(g,o)=>{for(const k in o)g.bag[k]=Math.max(0,Math.min(99,g.bag[k]+o[k]));};
/* 첫 이틀에는 쓰러지지 않는다. 배우는 시간이다 */
const floor=g=>g.day<=2?1:0;
const heal=(g,n)=>{const b=g.hp;g.hp=Math.max(floor(g),Math.min(maxHp(g),g.hp+n));return g.hp-b;};
const mend=(g,n)=>{const b=g.raft;g.raft=Math.max(floor(g),Math.min(RAFT,g.raft+n));return g.raft-b;};
const down=g=>g.hp<=0||g.raft<=0;
const covers=(g,cost)=>Object.keys(cost).every(k=>g.bag[k]>=cost[k]);
const spend=(g,cost)=>{for(const k in cost)g.bag[k]-=cost[k];};
function used(s){const g=s.run;if(down(g)){g.why=g.raft<=0?'뗏목이 부딪혀 부서졌어요.':'무리하다 지쳐 쓰러졌어요.';finish(s,'down');return;}g.acts--;if(g.acts<=0){g.phase='dusk';g.ev='';}else deal(g);}
const farHurt=g=>g.day>=4?2:1;
/* 떠내려오는 것 건지기. 실패하면 놓치고, 멀리 있는 것은 다치기도 한다. */
function grab(s,i){
 const g=s.run;if(!g||g.phase!=='day'||!g.drift[i])return null;const id=g.drift[i],d=DRIFT[id],win=roll(g,driftOdds(g,id)),gain=win?{...d.gain}:{};let hp=0;
 /* 부품은 필요한 만큼만 */if(gain.part)gain.part=Math.min(gain.part,PARTS-g.bag.part);if(win)add(g,gain);else if(d.far)hp=heal(g,-farHurt(g));else if(g.day<=2){gain.wood=1;add(g,gain);}/* 첫 이틀은 놓쳐도 나무 하나는 남는다 */
 g.last={k:win?'good':hp?'bad':'none',id,gain,hp,raft:0};used(s);return g.last;
}
/* 오늘의 사건에서 a·b 가운데 하나 */
const canEvent=(g,c)=>g.phase==='day'&&!!g.ev&&covers(g,EVENTS[g.ev][c].need||{});
function choose(s,c){
 const g=s.run;if(!g||!canEvent(g,c))return null;const o=EVENTS[g.ev][c],win=roll(g,eventOdds(g,c)),x=win?o.win:o.lose||{},gain={};let swap=false;
 for(const k in o.need||{})gain[k]=-o.need[k];
 for(const k in ITEMS)if(x[k]){let n=x[k];if(k==='part'){const room=g.made.radio?0:PARTS-g.bag.part;if(room<=0){gain.wood=(gain.wood||0)+1;swap=true;continue;}n=Math.min(n,room);}if(n<0)n=-Math.min(-n,g.bag[k]);gain[k]=(gain[k]||0)+n;}
 add(g,gain);const hp=x.hp?heal(g,x.hp):0,raft=x.raft?mend(g,x.raft):0;if(x.next)g.next=x.next;const id=g.ev;g.ev='';
 g.last={k:win?'good':'bad',id:'ev-'+id,gain,hp,raft,text:win?swap?'가 보니 부품 대신 쓸 만한 나무가 있었어요.':o.y:o.n};used(s);return g.last;
}
/* 만들기: 한 번 쓰고 닳은 지붕과 닻줄은 다시 만들어 고친다. */
const canMake=(g,id)=>!!CRAFT[id]&&g.phase==='day'&&covers(g,CRAFT[id].cost)&&(id==='raft'?g.raft<RAFT:CRAFT[id].last?g.made[id]<CRAFT[id].last:!g.made[id]);
function make(s,id){const g=s.run;if(!g||!canMake(g,id))return null;spend(g,CRAFT[id].cost);let raft=0;if(id==='raft')raft=mend(g,2);else g.made[id]=CRAFT[id].last||1;g.last={k:'made',id,gain:{},hp:0,raft};return g.last;}/* 만들기는 할 일을 줄이지 않는다. 대비한 사람이 손해 보지 않게 */
function rest(s){const g=s.run;if(!g||g.phase!=='day')return null;g.last={k:'rest',id:'',gain:{},hp:heal(g,2)};used(s);return g.last;}
/* 하루 한 번 라디오 퀴즈. 듣기만 되는 라디오라 도움을 부를 수는 없다. 맞히면 지금 가장 모자란 것이 온다. */
function lacking(g){const b=g.bag;if(Math.min(b.food,b.water)<2)return b.water<=b.food?'water':'food';const T=THREATS[g.sky[0][0]];if(T.by&&!g.made[T.by]&&b[T.cost]<2)return T.cost;return b.water<=b.food?'water':'food';}
function radioCall(s,ok){const g=s.run;if(!g||!g.quiz||!['day','dusk'].includes(g.phase))return null;g.quiz=0;g.qid=0;const gain=ok?{[lacking(g)]:1}:{};add(g,gain);return g.last={k:ok?'call':'none',id:'',gain,hp:0};}
/* ───────── 밤 ───────── */
function sleep(s){const g=s.run;if(!g||(g.phase!=='dusk'&&g.phase!=='day'))return false;g.phase='night';g.step='threat';g.quiz=0;g.wet=0;return true;}
const guard=g=>{const by=THREATS[g.threat].by;return by&&g.made[by]>0?by:'';};
/* a 버틴다 · b 재료 2를 쓴다 */
const canNight=(g,c)=>g.step==='threat'?c==='a'||(g.threat!=='calm'&&c==='b'&&!guard(g)&&g.bag[THREATS[g.threat].cost]>=2):c==='b'||c==='a'&&covers(g,(NIGHTS.find(e=>e.id===g.scene)||{}).need||{});
function night(s,c){
 const g=s.run;if(!g||g.phase!=='night'||!canNight(g,c))return null;const win=roll(g,nightOdds(g,c));let hp=0,raft=0,gain={},k='good',text='';
 if(g.step==='threat'){
  const by=guard(g),T=THREATS[g.threat];
  if(g.threat==='calm'){hp=heal(g,2);text='물결 소리를 들으며 푹 잤어요.';k='rest';}
  else{if(by)g.made[by]--;if(c==='b')gain[T.cost]=-2;if(g.threat==='rain')g.wet=1;
   const how=by?CRAFT[by].name+(by==='roof'?'이 막아 줬어요. ':'이 뗏목을 붙잡아 줬어요. '):c==='b'?(T.cost==='wood'?'나무로 든든히 막았어요. ':'밧줄로 단단히 묶었어요. '):'꼭 붙잡고 버텼어요. ';
   if(win)text=how+'아무 일도 없었어요!';
   else{k='bad';const late=g.day>=3?1:0;
    if(T.by==='roof'){hp=heal(g,-(by?1:2+late*2));if(g.threat==='rain'&&!by&&g.bag.food>0)gain.food=-1;text=g.threat==='rain'?'빗물이 새어 들어왔어요. 몸이 으슬으슬해요.'+(gain.food?' 식량도 젖어 버렸어요.':''):'추위가 파고들었어요. 잠을 거의 못 잤어요.';}
    else{raft=mend(g,-(by?1:1+late));const big=['food','water','wood','rope'].filter(x=>x!==(c==='b'?T.cost:'')).sort((a,b)=>g.bag[b]-g.bag[a])[0],n=by?0:Math.min(1+late,g.bag[big]);if(n)gain[big]=-n;text=(g.threat==='wind'?'돌풍에 뗏목이 삐걱거리며 부서졌어요.':'너울이 뗏목을 덮쳤어요. 통나무가 떨어져 나갔어요.')+(n?' '+ITEMS[big][0]+'도 떠내려갔어요.':'');}
    if(by)text=CRAFT[by].name+'이 거의 막았지만, '+text;}
   if(by&&!g.made[by])text+=' '+CRAFT[by].name+'은 다 해졌어요.';add(g,gain);}
  const list=NIGHTS.filter(e=>e.id!==g.lastScene&&(e.id!=='stars'||g.threat==='calm')&&(e.id!=='jug'||g.bag.water>0));g.scene=g.lastScene=list[Math.floor(rnd(g)*list.length)].id;g.step=g.day%2?'dawn':'scene';/* 밤에 한 번 더 고르는 일은 이틀에 한 번만 */
 }else{
  if(g.scene==='jug'){if(c==='a'){if(win)text='꽉 잡았어요! 물을 지켰어요.';else{hp=heal(g,-1);k='bad';text='물은 지켰지만 무릎을 찧었어요.';}}else{gain={water:-Math.min(2,g.bag.water)};k='bad';text='물이 쏟아졌어요.';}}
  else if(g.scene==='light'){if(c==='a'){g.tired=1;if(win){gain={food:2,water:2};text='배는 오지 못했지만 보급 부표가 물결을 타고 왔어요!';}else{k='none';text='불빛은 그대로 멀어졌어요. 팔만 아파요.';}}else{hp=heal(g,1);k='rest';text='잠이 보약이에요. 조금 나아졌어요.';}}
  else if(g.scene==='wood'){if(c==='a'){if(win){gain={wood:2};text='나무를 건졌어요!';}else{raft=mend(g,-1);k='bad';text='나무가 뗏목을 쿵 쳤어요.';}}else{hp=heal(g,1);k='rest';text='소리를 자장가 삼아 푹 잤어요.';}}
  else if(g.scene==='leak'){if(c==='a'){gain={rope:-1};text='단단히 묶었어요. 이제 안심이에요.';}else{raft=mend(g,-1);k='bad';text='손이 미끄러져 통나무가 벌어졌어요.';}}
  else if(c==='a'){hp=heal(g,2);k='rest';text='별을 세다가 잠들었어요. 몸이 가벼워요.';}else{gain={rope:1,wood:1};text='낡은 매듭을 풀어 재료를 건졌어요.';}
  add(g,gain);g.step='dawn';
 }
 g.last={k,id:'',gain,hp,raft,text};if(down(g)){g.why=g.raft<=0?THREATS[g.threat].name+'에 뗏목이 부서졌어요.':THREATS[g.threat].by==='roof'?THREATS[g.threat].name+'에 몸이 꽁꽁 얼었어요.':'밤새 지쳐 쓰러졌어요.';finish(s,'down');}return g.last;
}
/* 아침: 먹고 마시고, 모자라면 그만큼 체력이 준다. */
function dawn(s){
 const g=s.run;if(!g||g.phase!=='night'||g.step!=='dawn')return null;
 const lack=Math.max(0,1-g.bag.food)+Math.max(0,1-g.bag.water);add(g,{food:-1,water:-1});const hp=lack?heal(g,-2*lack):0,gain={};
 if(g.made.barrel){gain.water=g.wet?3:1;add(g,gain);}
 s.nights++;s.best=Math.max(s.best,g.day);
 if(g.hp<=0){g.why='먹을 것과 물이 떨어졌어요.';finish(s,'down');return g.last={k:'bad',id:'dawn',gain,hp,lack};}
 if(g.day>=DAYS&&g.made.radio){finish(s,'saved');return g.last={k:'good',id:'dawn',gain,hp,lack};}
 g.day++;g.acts=ACTS-(g.tired?1:0);g.tired=0;g.quiz=1;g.qid=0;g.phase='day';g.step='';forecast(g);story(s);deal(g);return g.last={k:lack?'bad':'good',id:'dawn',gain,hp,lack};
}
const starsOf=g=>g.end!=='saved'?0:1+(g.hp>=5?1:0)+(g.raft>=3?1:0);
function finish(s,end){const g=s.run;g.end=end;g.phase='end';s.plays++;if(end==='saved'){s.wins++;s.stars=Math.max(s.stars,starsOf(g));}}
function close(s){if(!s.run||s.run.phase!=='end')return false;s.run=null;return true;}

function cleanSave(o){
 const s=fresh();if(!o||typeof o!=='object'||Array.isArray(o)||o.v!==1)return s;
 const int=(v,m)=>typeof v==='number'&&isFinite(v)&&v>0?Math.min(Math.floor(v),m):0,one=(v,ok,d)=>ok.includes(v)?v:d;
 for(const k of['nights','plays','wins'])s[k]=int(o[k],99999);s.stars=int(o.stars,3);s.best=int(o.best,999);s.perk=one(o.perk,Object.keys(PERKS),'none');if(!open(s,s.perk))s.perk='none';s.sound=o.sound!==false;s.seen=Array.isArray(o.seen)?[...new Set(o.seen.filter(x=>Object.hasOwn(EVENTS,x)))].slice(-40):[];s.asked=Array.isArray(o.asked)?o.asked.filter(Number.isInteger).slice(-60):[];
 const r=o.run;if(!r||typeof r!=='object'||typeof r.rng!=='number'||!['day','dusk','night','end'].includes(r.phase))return s;
 const T=Object.keys(THREATS),sky=Array.isArray(r.sky)?r.sky.filter(x=>Array.isArray(x)&&T.includes(x[0])&&int(x[1],100)).map(x=>[x[0],int(x[1],100)]):[],drift=Array.isArray(r.drift)?r.drift.filter(x=>typeof x==='string'&&Object.hasOwn(DRIFT,x)):[],scene=one(r.scene,NIGHTS.map(e=>e.id),''),step=one(r.step,['threat','scene','dawn'],''),end=one(r.end,['down','saved'],'');
 const EV=Object.keys(EVENTS),raft=int(r.raft,RAFT);if(!Array.isArray(r.plan)||(!raft&&r.phase!=='end')||sky.length!==2||!T.includes(r.threat)||drift.length!==SHOW||(r.phase==='night'&&(!step||step==='scene'&&!scene))||(r.phase==='end'&&!end))return s;
 const g={rng:r.rng|0,perk:one(r.perk,Object.keys(PERKS),'none'),day:Math.max(1,int(r.day,999)),acts:int(r.acts,ACTS),hp:0,raft,ev:one(r.ev,EV,''),plan:r.plan.filter(x=>EV.includes(x)).slice(0,20),next:one(r.next,FOLLOW,''),bag:{},made:{},drift,sky,threat:r.threat,tip:r.tip?1:0,qid:int(r.qid,9999999),why:typeof r.why==='string'?r.why.slice(0,60):'',quiz:r.quiz?1:0,phase:r.phase,step:r.phase==='night'?step:'',scene,tired:r.tired?1:0,wet:r.wet?1:0,last:null,end:r.phase==='end'?end:'',lastScene:one(r.lastScene,NIGHTS.map(e=>e.id),'')};
 g.hp=int(r.hp,maxHp(g));for(const k in ITEMS)g.bag[k]=int(r.bag&&r.bag[k],99);for(const k in CRAFT)g.made[k]=int(r.made&&r.made[k],CRAFT[k].last||1);
 if(g.phase!=='end'&&g.hp<1)g.hp=1;if(g.phase==='day'&&g.acts<1)g.phase='dusk';s.run=g;return s;
}
const ASK_SRC=['names','sutdol','arch','cave','geology','nature','reserve','location','facility','effect','forest','visit','address'];
function pickQuestion(data,asked,R,want,fixed){
 const ok=data&&Array.isArray(data.questions)?data.questions.filter(q=>!q.requiresMaterial&&q.ko&&!q.ko.material&&!q.ko.context&&q.sourceIds.some(x=>ASK_SRC.includes(x))):[];if(!ok.length)return null;
 const as=q=>({id:q.id,q:q.ko.q,explain:q.ko.explain,choices:shuffle(q.ko.choices.map((_,i)=>i),R).map(i=>({text:q.ko.choices[i],right:i===q.answer})),src:q.sourceIds.map(id=>data.sources[id]).filter(Boolean)});
 const keep=ok.find(q=>q.id===fixed);if(keep)return as(keep);const fit=ok.find(q=>(want||[]).includes(q.id)&&!asked.includes(q.id));if(fit)return as(fit);
 const left=ok.filter(q=>!asked.includes(q.id)),from=q=>q.sourceIds.find(x=>ASK_SRC.includes(x)),near=asked.slice(-3).map(id=>ok.find(q=>q.id===id)).filter(Boolean).map(from),far=(left.length?left:ok).filter(q=>!near.includes(from(q))),pool=far.length?far:left.length?left:ok,q=pool[Math.floor(R()*pool.length)];
 return as(q);
}
/* ───────── 배경음 ─────────
   낮고 느린 단조 음을 그 자리에서 만들어 낸다(받아 오는 파일 없음). 낮에는 옅고 밤에는 짙어진다.
   갑자기 커지는 소리는 넣지 않는다. 초등학생이 하는 놀이다. */
const TUNE=[[220,0],[261.63,3.2],[233.08,6.4],[164.81,10.4],[220,15.2],[329.63,18.4],[311.13,21.6],[233.08,25.6]],TUNE_LEN=32;
function makeMusic(ac,dest){
 const G=v=>{const g=ac.createGain();g.gain.value=v;return g;},O=(type,f)=>{const o=ac.createOscillator();o.type=type;o.frequency.value=f;o.start();return o;};
 const master=G(0),pad=G(.5),sea=G(.12),wind=G(0),bell=G(.25);master.connect(dest);
 // 낮게 깔리는 음: 라와 미, 아주 조금 어긋난 라가 천천히 울렁인다
 const low=ac.createBiquadFilter();low.type='lowpass';low.frequency.value=420;pad.connect(low).connect(master);
 for(const[f,v,type]of[[110,.16,'triangle'],[110.7,.13,'triangle'],[164.81,.07,'sine'],[55,.12,'sine']]){const g=G(v);O(type,f).connect(g).connect(pad);}
 const slow=G(.12);O('sine',.07).connect(slow).connect(pad.gain);
 // 파도와 바람: 잡음 하나를 다르게 거른다
 const n=ac.sampleRate*4,buf=ac.createBuffer(1,n,ac.sampleRate),d=buf.getChannelData(0);let b=0,seed=7;for(let i=0;i<n;i++){seed=(seed*16807)%2147483647;b=(b+.02*(seed/1073741823.5-1))/1.02;d[i]=b*3.2;}for(let i=0;i<4000;i++){const k=i/4000;d[i]=d[i]*k+d[n-4000+i]*(1-k);}
 const src=ac.createBufferSource();src.buffer=buf;src.loop=true;src.loopEnd=(n-4000)/ac.sampleRate;src.start();
 const lp=ac.createBiquadFilter();lp.type='lowpass';lp.frequency.value=520;src.connect(lp).connect(sea).connect(master);const swell=G(.07);O('sine',.11).connect(swell).connect(sea.gain);
 const bp=ac.createBiquadFilter();bp.type='bandpass';bp.frequency.value=640;bp.Q.value=3;src.connect(bp).connect(wind).connect(master);const sweep=G(190);O('sine',.17).connect(sweep).connect(bp.frequency);
 // 드문드문 떠오르는 음과 긴 메아리
 const echo=ac.createDelay(1.5),fb=G(.46),wet=G(.5);echo.delayTime.value=.78;bell.connect(master);bell.connect(echo);echo.connect(fb).connect(echo);echo.connect(wet).connect(master);
 const t0=ac.currentTime+1;let i=0;
 const note=(f,t)=>{for(const[m,v]of[[1,.2],[2.005,.035]]){const o=ac.createOscillator(),g=ac.createGain();o.type='sine';o.frequency.value=f*m;g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(v,t+.5);g.gain.exponentialRampToValueAtTime(.0001,t+4.4);o.connect(g).connect(bell);o.start(t);o.stop(t+4.5);}};
 // 멀리서 부르는 듯한 소리: 천천히 미끄러지며 떨리는 가는 음. 한 바퀴(32초)에 두 번, 메아리 속으로 사라진다
 const call=(a,b,t)=>{const o=ac.createOscillator(),v=ac.createOscillator(),vg=ac.createGain(),g=ac.createGain();o.type='sine';v.frequency.value=4.6;vg.gain.setValueAtTime(0,t);vg.gain.linearRampToValueAtTime(5,t+2);v.connect(vg).connect(o.frequency);o.frequency.setValueAtTime(a,t);o.frequency.setValueAtTime(a,t+1.4);o.frequency.exponentialRampToValueAtTime(b,t+3.6);g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(.11,t+1.5);g.gain.linearRampToValueAtTime(.07,t+3.4);g.gain.exponentialRampToValueAtTime(.0001,t+5.6);o.connect(g).connect(bell);for(const x of[o,v]){x.start(t);x.stop(t+5.7);}};
 return{count:()=>i,
  /** 다음 음을 미리 걸어 둔다. */
  tick(until){for(;;){const t=t0+Math.floor(i/TUNE.length)*TUNE_LEN+TUNE[i%TUNE.length][1];if(t>until)return;if(t>=ac.currentTime){note(TUNE[i%TUNE.length][0],t);if(i%8===3)call(622.25,440,t+1.6);if(i%8===7)call(466.16,554.37,t+1.6);}i++;}},
  /** deep 0(낮)~1(밤), gale 0~1(바람), on 소리 켜짐 */
  set(deep,gale,on){const t=ac.currentTime,to=(p,v,k)=>p.setTargetAtTime(v,t,k);to(master.gain,on?.62+.1*deep:0,on?1.6:.12);to(pad.gain,.45+.4*deep,1.5);to(bell.gain,.26+.2*deep,1.5);to(wind.gain,.05+.75*gale,1.2);to(low.frequency,520-170*deep,1.5);}};
}
/* ───────── 화면 ───────── */
const WIDE={w:940,h:1180,x:.5,y:.61};/* 멀리서 내려다본 그림에서 뗏목의 자리 */
const TIMES=['day','dusk','night'],IW=780,IH=1688;
// 만든 것이 있는 자리만 물건이 모두 달린 그림(1번)으로 바꿔 보여 준다. 좌표는 780×1688 그림 기준.
const FULL={x:120,y:540,w:640,h:620},SPOT={roof:[[150,1090],[150,900],[424,900],[424,1012],[372,1094]],barrel:[[598,980],[712,980],[712,1106],[640,1106],[628,1062],[598,1052]],anchor:[[478,1056],[600,1050],[628,1062],[640,1108],[596,1140],[478,1122]],radio:[[400,552],[546,552],[546,700],[484,700],[466,708],[452,708],[400,700]]};
const LAMP=[186,1004];
function boot(){
 const $=id=>document.getElementById(id),cv=$('scene');if(!cv)return;const c=cv.getContext('2d');
 const calm=matchMedia('(prefers-reduced-motion: reduce)').matches,mark=ms=>window.DokdoTapGuard&&window.DokdoTapGuard.mark(ms),newSeed=()=>(Math.random()*2**32)|0;
 const read=()=>{try{const v=localStorage.getItem(KEY);return v?JSON.parse(v):null;}catch(e){return null;}};
 let raw=read(),begun=!!(raw&&raw.v===1),s=cleanSave(raw),view='title',vw=0,vh=0,raf=0,clock=0,storm=0,wetness=0,flash=0,data=null,pops=[],deck=null;
 const keep=()=>{begun=true;try{localStorage.setItem(KEY,JSON.stringify(s));}catch(e){}};
 const img={};const load=n=>{const i=new Image();i.decoding='async';i.src='./assets/survival/'+n+'.webp';img[n]=i;i.onload=()=>{if(!raf)draw(0);};};for(const t of TIMES){load(t);load('far-'+t);}const later=()=>{if(!img.day1)for(const t of TIMES)load(t+'1');};
 let ac=null;const wake=()=>{if(!ac){const A=window.AudioContext||window.webkitAudioContext;if(A)try{ac=new A();}catch(e){}}if(ac&&ac.state==='suspended')ac.resume().catch(()=>{});if(ac&&!mus)try{mus=makeMusic(ac,ac.destination);}catch(e){}};
 let mus=null,musAt=0;// 배경음은 처음 누른 뒤에 시작하고, 소리를 끄거나 화면을 벗어나면 멈춘다
 const music=n=>{if(!mus||n-musAt<400)return;musAt=n;mus.set(Math.max(0,Math.min(1,(clock-.2)/1.6)),storm,s.sound);mus.tick(ac.currentTime+1.5);};
 const tone=(f,d,v,type,to,at)=>{if(!s.sound||!ac)return;const o=ac.createOscillator(),g=ac.createGain(),t=ac.currentTime+(at||0);o.type=type||'triangle';o.frequency.setValueAtTime(f,t);if(to)o.frequency.exponentialRampToValueAtTime(to,t+d);g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(v,t+.01);g.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(g).connect(ac.destination);o.start(t);o.stop(t+d+.02);};
 const run=(a,gap)=>a.forEach((f,i)=>tone(f,.22,.06,'triangle',0,i*(gap||.08)));
 const SFX={good:()=>run([523,659]),made:()=>run([392,523,659,784]),call:()=>run([880,1175],.12),bird:()=>run([1047,1319,1568],.1),rest:()=>tone(330,.5,.05,'sine',440),none:()=>tone(220,.2,.03,'sine',180),hurt:()=>{run([523]);tone(120,.3,.1,'sawtooth',55,.1);},bad:()=>tone(110,.5,.13,'sawtooth',45),dawn:()=>run([392,494,587,784],.14)};
 function bank(){if(data||bank.on)return;bank.on=true;const e=document.createElement('script');e.src='./assets/course-data.js';e.onload=()=>{data=window.DokdoCourseData||null;};e.onerror=()=>{bank.on=false;e.remove();};document.head.append(e);}
 const el=(t,k,x)=>{const e=document.createElement(t);if(k)e.className=k;if(x!=null)e.textContent=x;return e;},btn=(k,x,fn)=>{const b=el('button',k,x);b.type='button';b.onclick=fn;return b;};
 const list=(o,sign)=>Object.keys(ITEMS).filter(k=>o[k]).map(k=>ITEMS[k][1]+' '+ITEMS[k][0]+' '+(o[k]>0?sign||'':'−')+Math.abs(o[k])).join('  ');

 /* ── 그림 ── */
 let far=1,farHold=0,quiet=null,tight=false;
 function want(){const g=s.run;if(quiet)return 1.8;if(!g||view==='title'||view==='pick')return .55;if(g.phase==='end')return g.end==='saved'?0:2;if(g.phase==='night')return g.step==='dawn'?1.6:1.85;if(g.phase==='dusk')return 1.15;return[1.15,.7,.05][Math.min(2,g.acts)];}
 function size(){const r=cv.getBoundingClientRect(),d=Math.min(2,window.devicePixelRatio||1);if(!r.width)return;vw=r.width;vh=r.height;cv.width=Math.round(vw*d);cv.height=Math.round(vh*d);c.setTransform(d,0,0,d,0,0);draw(performance.now()/1000);}
 function draw(t){
  if(!vw)return;const g=s.run,rough=storm,side=cv.parentElement.clientWidth-vw>40,top=!side&&view==='play'?$('hud').offsetHeight:0,free=side?vh:view==='play'?$('panel').offsetTop:vh*.5;
  // 돛 끝(700)에서 통나무 밑(1190)까지가 뗏목이다. 가리는 것 없는 칸(top~free) 한가운데에 둔다. 넓은 화면은 옆 칸으로 나누므로 전체가 빈칸이다.
  const k=Math.max(vw/IW,vh/IH),mid=Math.min((top+free)/2+65*k,side||view!=='play'?1e9:free-184*k);// 작은 휴대폰에서는 통나무가 가리지 않는 쪽을 먼저 지킨다
  c.fillStyle='#12202b';c.fillRect(0,0,vw,vh);c.save();
  // 뗏목 한가운데(445, 1010)를 화면의 mid 높이에 둔다. 그림이 끊기지 않게 가장자리를 지킨다.
  let ox=Math.min(0,Math.max(vw-IW*k,vw/2-445*k)),oy=Math.min(0,Math.max((side||view!=='play'?vh:Math.min(vh,free+24))-IH*k,mid-1010*k));deck={top:oy+700*k,bottom:oy+1190*k,free,hud:top};tight=view==='play'&&!side&&free-top<380*k;/* 작은 휴대폰: 가까운 뗏목이 들어갈 자리가 없으면 멀리서 본 장면으로 */
  c.translate(vw/2,vh);if(!calm){const e=Math.min(vw,vh)/500;c.translate((Math.sin(t*.11)*9+Math.sin(t*.37)*3)*e,(Math.sin(t*.62)*(4.5+rough*8)+Math.sin(t*.23)*3)*e);c.rotate(Math.sin(t*.47)*(.0085+rough*.013)+Math.sin(t*.19)*.003);const z=1.06+Math.sin(t*.083)*.018+rough*.03;c.scale(z,z);}c.translate(-vw/2,-vh);c.translate(ox,oy);c.scale(k,k);
  const a=Math.min(1,Math.floor(clock)),f=Math.max(0,Math.min(1,clock-a));
  const pair=(suffix,x,y,w,h)=>{const p=img[TIMES[a]+suffix],q=img[TIMES[a+1]+suffix];if(p&&p.naturalWidth)c.drawImage(p,x,y,w,h);if(f>0&&q&&q.naturalWidth){c.globalAlpha=f;c.drawImage(q,x,y,w,h);c.globalAlpha=1;}};
  pair('',0,0,IW,IH);
  // 앞쪽 바다(통나무 밑 1215부터)를 가는 띠로 나누어 물결처럼 옆으로 흔든다. 뗏목에 닿는 곳은 0에서 시작해 이음매가 없다.
  if(!calm)for(let y=1215;y<IH&&oy+y*k<vh+20;y+=6){const m=Math.min(1,(y-1215)/160),dx=(Math.sin(y*.045-t*1.15)*5+Math.sin(y*.021+t*.7)*4)*m*(1+rough);const strip=(p,al)=>{if(!p||!p.naturalWidth)return;c.globalAlpha=al;c.drawImage(p,0,y,IW,7,dx-10*m,y,IW+20*m,7);c.globalAlpha=1;};strip(img[TIMES[a]],1);if(f>0)strip(img[TIMES[a+1]],f);}
  if(g)for(const id in SPOT)if(g.made[id]){c.save();c.beginPath();SPOT[id].forEach((p,i)=>i?c.lineTo(p[0],p[1]):c.moveTo(p[0],p[1]));c.clip();pair('1',FULL.x,FULL.y,FULL.w,FULL.h);c.restore();}
  const dark=Math.max(0,clock-.4)/1.6;if(dark>0){const R=150*(1+(calm?0:Math.sin(t*9)*.03+Math.sin(t*21)*.02)),w=c.createRadialGradient(LAMP[0],LAMP[1],4,LAMP[0],LAMP[1],R);w.addColorStop(0,'rgba(255,190,90,'+(.5*dark).toFixed(3)+')');w.addColorStop(1,'rgba(255,150,50,0)');c.fillStyle=w;c.fillRect(LAMP[0]-R,LAMP[1]-R,R*2,R*2);}
  if(!calm){c.lineCap='round';for(let i=0;i<26;i++){const y=1210+((i*97)%440),x=((i*211+t*(8+i%5*3))%(IW+80))-40,o=.05+.13*Math.max(0,Math.sin(t*1.7+i*2.1));c.strokeStyle=dark>.5?'rgba(150,190,220,'+o*.6+')':'rgba(255,255,255,'+o+')';c.lineWidth=2+y/700;c.beginPath();c.moveTo(x,y);c.lineTo(x+14+y/60,y);c.stroke();}}
  // 섬 앞을 지나는 옅은 안개
  if(!calm)for(let i=0;i<3;i++){const x=((i*430+t*(7+i*3))%(IW+700))-450,y=585+i*46,q=c.createRadialGradient(x+210,y,10,x+210,y,230),al=(.10+.05*Math.sin(t*.2+i*2))*(clock>1.2?.55:1);q.addColorStop(0,'rgba(222,232,240,'+al.toFixed(3)+')');q.addColorStop(1,'rgba(222,232,240,0)');c.save();c.translate(0,y*.72);c.scale(1,.28);c.fillStyle=q;c.fillRect(x-30,y-240,480,480);c.restore();}
  c.restore();
  // 멀리서 내려다본 장면(1/1 교수님: "멀리서도 잡아주는 버드뷰랑 같이 보여주면 더 쓸쓸할 거 같어"). 가까운 장면 위에 천천히 겹친다.
  if(far>.01){const F=WIDE,kk=Math.max(vw/F.w,vh/F.h)*1.12*(calm?1:1+.05*Math.sin(t*.09)),my=side||view!=='play'||quiet?(quiet?vh*.5:vh*.56):(top+free)/2,fx=Math.min(0,Math.max(vw-F.w*kk,vw/2-F.w*F.x*kk+(calm?0:Math.sin(t*.13)*vw*.012))),fy=Math.min(0,Math.max(vh-F.h*kk,my-F.h*F.y*kk+(calm?0:Math.sin(t*.1)*vh*.008)));
   deck.far={top:fy+(F.y-.045)*F.h*kk,bottom:fy+(F.y+.045)*F.h*kk};const put=(n,al)=>{const p=img['far-'+n];if(p&&p.naturalWidth){c.globalAlpha=al*far;c.drawImage(p,fx,fy,F.w*kk,F.h*kk);}};put(TIMES[a],1);if(f>0)put(TIMES[a+1],f);c.globalAlpha=1;
   if(!calm)for(let i=0;i<4;i++){const x=((i*340+t*(9+i*2))%(vw+700))-350,y=vh*(.16+i*.2),q=c.createRadialGradient(0,0,10,0,0,260),al=far*(.07+.03*Math.sin(t*.2+i*2))*(clock>1.2?.5:1);q.addColorStop(0,'rgba(222,232,240,'+al.toFixed(3)+')');q.addColorStop(1,'rgba(222,232,240,0)');c.save();c.translate(x,y);c.scale(1,.3);c.fillStyle=q;c.fillRect(-260,-260,520,520);c.restore();}}
  if(rough>.02){c.fillStyle='rgba(14,22,32,'+(.2*rough).toFixed(3)+')';c.fillRect(0,0,vw,vh);}
  if(!calm&&rough>.02)for(let i=0;i<4;i++){const y=vh*(.16+i*.09),x=((i*260+t*(60+rough*260))%(vw+500))-300,q=c.createLinearGradient(x,0,x+260,0);q.addColorStop(0,'rgba(220,232,240,0)');q.addColorStop(.5,'rgba(220,232,240,'+(.13*rough)+')');q.addColorStop(1,'rgba(220,232,240,0)');c.fillStyle=q;c.fillRect(x,y,260,3+i%2*2);}
  if(wetness>.02){c.strokeStyle='rgba(200,222,240,'+(.42*wetness).toFixed(3)+')';c.lineWidth=1.4;c.beginPath();for(let i=0;i<110;i++){const h=n=>{const q=Math.sin(i*n)*43758.5;return q-Math.floor(q);},x=(h(12.9898)*(vw+40)+(calm?0:t*60))%(vw+40)-20,y=(h(78.233)*(vh+40)+(calm?0:t*(620+i%7*45)))%(vh+40)-20;c.moveTo(x,y);c.lineTo(x-3,y+17);}c.stroke();}
  if(flash>0){c.fillStyle='rgba(190,40,20,'+(flash*.34).toFixed(3)+')';c.fillRect(0,0,vw,vh);}
  c.font='700 21px Gmarket,sans-serif';c.textAlign='center';for(const p of pops){c.globalAlpha=Math.min(1,p.t*1.5);const y=mid-vh*.06-(1.8-p.t)*26-p.i*29;c.lineWidth=5;c.strokeStyle='#232528';c.strokeText(p.text,vw/2,y);c.fillStyle=p.col;c.fillText(p.text,vw/2,y);c.globalAlpha=1;}
 }
  /* 지금 어느 장면이어야 하나: 첫 화면과 하루의 끝은 멀리서, 놀이 중에는 16초 가까이 · 7초 멀리 */
 const wantFar=n=>forceFar!==null?forceFar:quiet||view==='title'||view==='pick'||view==='end'?1:tight?1:calm||pops.length||n<farHold?0:(n-farHold)%23000>16000?1:0;
 let forceFar=null,last=0;function loop(n){raf=0;const dt=Math.min(.05,(n-last)/1000||0),g=s.run,w=want();last=n;clock+=calm?w-clock:Math.sign(w-clock)*Math.min(Math.abs(w-clock),dt*1.1);
  const ng=g&&g.phase==='night'&&g.step!=='dawn'&&view==='play',ss=ng&&g.threat==='wind'?1:ng&&g.threat==='rain'?.45:0,ws=ng&&g.threat==='rain'?1:0;const wf=wantFar(n);far+=calm?wf-far:Math.sign(wf-far)*Math.min(Math.abs(wf-far),dt*(quiet?.9:.55));storm+=(ss-storm)*Math.min(1,dt*2);wetness+=(ws-wetness)*Math.min(1,dt*2);flash=Math.max(0,flash-dt*1.6);
  for(let i=pops.length-1;i>=0;i--)if((pops[i].t-=dt)<=0)pops.splice(i,1);music(n);draw(n/1000);if(!document.hidden)raf=requestAnimationFrame(loop);}
 const go=()=>{if(!raf){last=performance.now();raf=requestAnimationFrame(loop);}};

 /* ── 화면 바꾸기 ── */
 function show(id,focus){mark(420);view=id;farHold=performance.now()+(id==='play'?0:0);for(const p of['title','pick','play','ask','end'])$(p).hidden=p!==id&&!(id==='ask'&&p==='play');document.body.classList.toggle('playing',id==='play'||id==='ask');$(id).scrollTop=0;size();const f=focus&&$(focus);if(f)f.focus({preventScroll:true});}
 const say=t=>{$('live').textContent=t;};
 function sounds(){$('sound').textContent=s.sound?'소리 · 켜짐':'소리 · 꺼짐';$('sound').setAttribute('aria-pressed',String(s.sound));}
 function title(){$('start').textContent=s.run&&s.run.phase==='end'?'지난 결과 보기':s.run?s.run.day+'일째부터 이어서 하기':begun?'다시 도전하기':'뗏목에 오르기';const n=$('t-now');n.hidden=!s.plays;n.textContent=s.plays?'도전 '+s.plays+'번 · 구조 '+s.wins+'번 · 가장 오래 '+s.best+'밤'+(s.stars?' · 별 '+s.stars+'/3':''):'';sounds();show('title');}
 function forward(){if(s.run&&s.run.phase==='end'){ending();return;}if(s.run){later();show('play');scene();return;}if(s.nights<PERKS.jug.at){later();begin('none');return;}pick();}
 const begin=id=>{if(!start(s,id,newSeed()))return;keep();clock=0;SFX.dawn();show('play');scene(id==='none'?'뗏목이 바다로 떠내려왔어요. 부품 3개를 모아 구조 신호기를 고쳐요!':PERKS[id].name+' 덕분에 든든하게 시작해요!','good');};/* 첫 도전은 준비물 고르기 없이 바로 */
 function pick(){const b=$('p-list');b.replaceChildren();for(const id in PERKS){const P=PERKS[id],ok=open(s,id),x=btn('v-pick'+(ok?'':' lock'),'',()=>{wake();later();begin(id);});x.disabled=!ok;x.dataset.perk=id;x.append(el('i','',ok?P.icon:'🔒'),el('b','',P.name),el('span','',ok?P.text:'지금까지 버틴 밤 '+s.nights+'/'+P.at));b.append(x);}show('pick','p-title');}
 function pop(o){pops=[];let i=0;for(const k in o.gain||{})if(o.gain[k])pops.push({text:ITEMS[k][0]+' '+(o.gain[k]>0?'+':'−')+Math.abs(o.gain[k]),col:o.gain[k]>0?'#d9f25a':'#ffb09a',t:1.8,i:i++});if(o.hp)pops.push({text:'체력 '+(o.hp>0?'+':'−')+Math.abs(o.hp),col:o.hp>0?'#a9e4f2':'#ffb09a',t:1.8,i:i++});if(o.raft)pops.push({text:'뗏목 '+(o.raft>0?'+':'−')+Math.abs(o.raft),col:o.raft>0?'#a9e4f2':'#ffb09a',t:1.8,i:i++});if(o.hp<0||o.raft<0)flash=1;farHold=performance.now()+2200;}
 function hud(){const g=s.run,m=maxHp(g);$('h-day').textContent=g.day+'일째';const b=$('h-hp');b.replaceChildren();for(let i=0;i<m;i++)b.append(el('i',i<g.hp?'on':''));b.classList.toggle('low',g.hp<=3);b.setAttribute('aria-label','체력 '+m+'칸 가운데 '+g.hp+'칸');b.prepend(el('em','','❤️'));const w=$('h-raft');w.replaceChildren(el('em','','🛟'));for(let i=0;i<RAFT;i++)w.append(el('i',i<g.raft?'on':''));w.classList.toggle('low',g.raft<=2);w.setAttribute('aria-label','뗏목 '+RAFT+'칸 가운데 '+g.raft+'칸');
  const r=$('h-bag');r.replaceChildren();for(const k in ITEMS){const d=el('div',(k==='food'||k==='water')&&g.bag[k]<2?'low':'');d.append(el('small','',ITEMS[k][1]+' '+ITEMS[k][0]),el('b','',k==='part'?(g.made.radio?'완성':g.bag[k]+'/'+PARTS):String(g.bag[k])));r.append(d);}
  const f=$('h-sky');f.hidden=g.phase==='night'||g.phase==='end';f.textContent='오늘 밤 예보 · '+THREATS[g.sky[0][0]].icon+' '+THREATS[g.sky[0][0]].name+' · 10번 중 '+g.sky[0][1]/10+'번';}
 const cost=x=>['hp','raft'].concat(Object.keys(ITEMS)).filter(k=>x[k]<0).map(k=>(k==='hp'?'체력':k==='raft'?'뗏목':ITEMS[k][0])+' −'+-x[k]).join(', ');
 const gainOf=x=>['hp','raft'].concat(Object.keys(ITEMS)).filter(k=>x[k]>0).map(k=>(k==='hp'?'❤️ 체력':k==='raft'?'🛟 뗏목':ITEMS[k][1]+' '+ITEMS[k][0])+' +'+x[k]).join('  ');
 function odds(p,lose){const b=el('span','v-odds');if(p>=100){b.append(el('b','','꼭 돼요'));return b;}const m=el('i','v-bar');m.setAttribute('aria-hidden','true');for(let i=0;i<10;i++)m.append(el('u',i<p/10?'on':''));b.append(m,el('b','','성공 '+p+'%'),el('small','',lose?'놓치면 '+lose:'놓치면 허탕'));return b;}
 const act=(c,t,get,p,lose,go)=>{const b=btn('v-btn v-act2 '+c,'',go);b.append(el('b','',t));const q=el('div','v-l2');if(get)q.append(el('span','v-get',get));if(p!==null)q.append(odds(p,lose));if(q.firstChild)b.append(q);return b;};
 function scene(text,cls){
  const g=s.run;if(!g)return;if(g.phase==='end'){ending();return;}if(g.phase==='dusk'&&sleep(s)){keep();text=(text?text+' ':'')+'해가 지고 밤이 됐어요.';}hud();const st=$('story'),box=$('choices'),lines=[];box.replaceChildren();box.className='v-choices';if(text)lines.push(el('p','v-line '+(cls||''),text));
  if(g.phase==='day'){
   $('h-act').textContent='오늘 '+g.acts+'번 더 할 수 있어요'+(g.day===4&&g.acts===ACTS?' · 바다가 거칠어져 성공 확률이 10% 줄었어요':'');
   if(g.ev){const e=EVENTS[g.ev];lines.push(el('p','v-ask',e.icon+' '+e.text));for(const k of['a','b']){const o=e[k],need=Object.keys(o.need||{}).map(x=>ITEMS[x][1]+' '+ITEMS[x][0]+' −'+o.need[x]).join(' '),b=act('',o.t+(need?' · '+need:''),o.say||gainOf(o.win),eventOdds(g,k),cost(o.lose||{}),()=>{const x=choose(s,k);if(!x)return;keep();done(x);});b.disabled=!canEvent(g,k);b.dataset.ev=k;box.append(b);}box.append(tools());}
   else{lines.push(el('p','v-ask',ASKS[(g.day-1)%ASKS.length]));const row=el('div','v-drift');g.drift.forEach((id,i)=>{const d=DRIFT[id],x=btn('v-card','',()=>{const o=grab(s,i);if(!o)return;keep();done(o);});x.dataset.drift=id;x.append(el('i','',d.icon),el('b','',d.name),el('span','',d.blur?'무엇이 나올까요?':list(d.gain,'+').replace(/  /g,'\n')),odds(driftOdds(g,id),d.far?'체력 −'+farHurt(g):''));row.append(x);});box.append(row,tools());}
  }
  else if(g.step==='threat'){const T=THREATS[g.threat],by=guard(g),late=g.day>=3;$('h-act').textContent=g.day+'일째 밤';lines.push(el('p','v-ask',T.icon+' '+T.text[g.day%T.text.length]));if(T.by&&!by)lines.push(el('p','v-hint',CRAFT[T.by].name+'이 있으면 훨씬 잘 막아요.'));
   const lose=T.by==='roof'?'체력 −'+(by?1:late?4:2):'뗏목 −'+(by?1:late?2:1);
   if(!T.by)box.append(act('lime','푹 잔다','❤️ 체력 +2',null,'',()=>pickNight('a')));
   else if(by)box.append(act('lime',CRAFT[by].icon+' '+CRAFT[by].name+'을 믿고 잔다','',nightOdds(g,'a'),lose,()=>pickNight('a')));
   else{if(canNight(g,'b'))box.append(act('',T.use+' · '+ITEMS[T.cost][1]+' −2','',nightOdds(g,'b'),lose,()=>pickNight('b')));box.append(act('',canNight(g,'b')?'재료를 쓰지 않고 버틴다':'꼭 붙잡고 버틴다','',nightOdds(g,'a'),lose,()=>pickNight('a')));}}
  else if(g.step==='scene'){const e=NIGHTS.find(x=>x.id===g.scene);$('h-act').textContent=g.day+'일째 밤';lines.push(el('p','v-ask',e.text));for(const k of['a','b']){const p=nightOdds(g,k),b=act('',e[k],(k==='a'?e.la:e.lb)||'',p<100?p:null,e.id==='jug'&&k==='a'?'체력 −1':e.id==='wood'&&k==='a'?'뗏목 −1':'',()=>pickNight(k));b.disabled=!canNight(g,k);box.append(b);}}
  else morning('','');/* 저장했다가 새벽에 돌아온 경우 */
  st.replaceChildren(...lines);st.scrollTop=0;say(lines.map(x=>x.textContent).join(' '));mark(330);size();
 }
 /* 밤이 끝나면 멀리서 본 뗏목을 잠깐 보여 주고 저절로 아침이 된다. 누르면 바로 넘어간다. */
 const LINES=['오늘도 배는 오지 않았어요.','등불 하나만 깜빡여요.','물결 소리뿐이에요.','저 섬에는 누가 살까요?','집에서는 지금 무얼 하고 있을까요?'];
 function hush(line,then){const q=$('quiet');q.textContent=line;q.hidden=false;document.body.classList.add('quiet');let over=false;const end=()=>{if(over)return;over=true;clearTimeout(id);removeEventListener('pointerdown',tap,true);removeEventListener('keydown',tap,true);quiet=null;q.hidden=true;document.body.classList.remove('quiet');farHold=performance.now();size();then();},from=performance.now(),tap=e=>{e.preventDefault();e.stopPropagation();if(performance.now()-from>350)end();},id=setTimeout(end,calm?1800:4200);quiet=end;addEventListener('pointerdown',tap,true);addEventListener('keydown',tap,true);size();say(line);}
 function morning(text,cls){const g=s.run,day=g.day,o=dawn(s);if(!o){ending();return;}keep();
  const then=()=>{if(s.run.phase==='end'){ending();return;}SFX[o.lack?'bad':'dawn']();pop({hp:o.hp,gain:o.gain});scene((text?'간밤 · '+text+' ':'')+(o.lack?'먹을 것이나 물이 모자라 체력이 '+-o.hp+' 줄었어요.':'식량 1을 먹고 물 1을 마셨어요.')+(o.gain.water?' 빗물통에서 물 '+o.gain.water+'을 얻었어요.':'')+(day>=DAYS&&!g.made.radio?' 다섯 밤이 지났어요. 이제 신호기만 고치면 구조선이 와요!':'')+(g.acts<ACTS?' 밤을 새워서 오늘은 한 번만 할 수 있어요.':''),o.lack?'bad':cls||'good');};
  hush(s.run.phase==='end'&&s.run.end==='saved'?'저기, 불빛이 다가와요!':LINES[(day-1)%LINES.length],then);}
 /* 할 수 있는 것만 보인다 */
 function tools(){const g=s.run,row=el('div','v-row');if(canMake(g,'radio')){const b=btn('v-btn lime v-sig','📡 구조 신호기 고치기!',()=>{const o=make(s,'radio');if(o){keep();done(o);}});b.dataset.signal='';row.append(b);return row;}
  const n=Object.keys(CRAFT).filter(k=>k!=='radio'&&canMake(g,k)).length;if(n)row.append(btn('v-btn hot','🔨 만들기',craft));if(!g.ev&&g.hp<=maxHp(g)-4)row.append(btn('v-btn','😴 쉬기 +2',()=>{const o=rest(s);if(o){keep();done(o);}}));if(g.quiz){const b=btn('v-btn','📻 라디오 퀴즈',ask);b.dataset.radio='';row.append(b);}return row;}
 const josa=w=>(w.charCodeAt(w.length-1)-44032)%28>0,up=g=>Object.fromEntries(Object.entries(g).filter(([,v])=>v>0));
 function done(o){(SFX[o.k]||SFX.none)();pop(o);const n=o.id&&DRIFT[o.id]?DRIFT[o.id].name:'';
  scene(o.text?o.text+(Object.values(o.gain).some(v=>v>0)?' '+list(up(o.gain),'+')+'.':''):o.k==='made'?CRAFT[o.id].name+(o.id==='raft'?'를 마쳤어요.':' 완성! '+CRAFT[o.id].text+'.'):o.k==='rest'?'잠깐 눈을 붙였어요. 기운이 나요.':o.k==='none'?n+(josa(n)?'을':'를')+' 놓쳤어요.'+(o.gain.wood?' 그래도 나무 하나가 손에 남았어요.':''):o.k==='bad'?'손을 뻗다 미끄러져 부딪혔어요. 아무것도 못 건졌어요.':(n?n+'에서 ':'')+list(o.gain,'+')+' 얻었어요!',o.k==='bad'?'bad':o.k==='none'?'':'good');}
 function pickNight(k){const o=night(s,k);if(!o)return;keep();(SFX[o.k]||SFX.none)();pop(o);const cls=o.k==='bad'?'bad':o.k==='none'?'':'good';if(s.run.phase==='night'&&s.run.step==='dawn')setTimeout(()=>morning(o.text,cls),0);else scene(o.text,cls);}
 /* ── 만들기 ── */
 const sheet=$('sheet');function craft(){const g=s.run,b=$('s-list');b.replaceChildren();for(const id in CRAFT){if(id==='raft'&&g.raft>=RAFT)continue;const C=CRAFT[id],ok=canMake(g,id),have=g.made[id],full=C.last?have>=C.last:have,x=btn('v-pick','',()=>{const o=make(s,id);if(!o)return;keep();sheet.close();done(o);});x.disabled=!ok;x.dataset.craft=id;x.append(el('i','',C.icon),el('b','',C.name+(C.last&&have?' · '+have+'번 더 막아요':have?' · 있어요':'')),el('span','',C.text),el('small',ok?'ok':'',full?'지금은 만들지 않아도 돼요':(C.last&&have?'고치기 · ':'필요한 것 · ')+Object.keys(C.cost).map(k=>ITEMS[k][0]+' '+g.bag[k]+'/'+C.cost[k]).join('  ')));b.append(x);}sheet.showModal();sheet.scrollTop=0;}
 $('s-close').onclick=()=>sheet.close();sheet.addEventListener('click',e=>{if(e.target===sheet)sheet.close();});
 /* ── 라디오 퀴즈 ── */
 function ask(){
  const g=s.run,q=data&&pickQuestion(data,s.asked,Math.random,(EVENTS[g.ev||s.seen[s.seen.length-1]]||{}).q,g.qid);bank();if(!q){scene('지직… 라디오 소리가 약해요. 잠시 뒤에 다시 들어 봐요.');return;}g.qid=q.id;keep();
  show('ask','a-q');$('a-after').hidden=true;$('a-list').replaceChildren();$('a-q').textContent=q.q;
  q.choices.forEach(o=>$('a-list').append(btn('v-choice',o.text,e=>{if(s.run!==g||!g.quiz||!$('a-after').hidden)return;s.asked.push(q.id);s.asked=s.asked.slice(-60);if(!o.right)radioCall(s,false);keep();const hit=e.currentTarget;[...$('a-list').children].forEach((b,i)=>{b.disabled=true;if(q.choices[i].right){b.classList.add('right');b.textContent='○ '+b.textContent;}});if(!o.right){hit.classList.add('wrong');hit.textContent='✕ '+hit.textContent;}
   $('a-mark').textContent=o.right?'맞았어요! 부표가 있는 곳을 알아냈어요.':'아쉬워요. 내일 다시 들어 봐요.';$('a-why').textContent=q.explain;const m=$('a-src');m.replaceChildren('출처 · ');q.src.forEach((x,i)=>{if(i)m.append(', ');const a=el('a','',x.title);a.href=x.url;a.target='_blank';a.rel='noopener noreferrer';m.append(a);});
   const n=$('a-next');n.replaceChildren();if(o.right)n.append(btn('v-btn lime','보급 부표 건지기',()=>{const r=radioCall(s,true);if(!r)return;keep();show('play');SFX.call();pop(r);scene('라디오가 알려 준 곳에 보급 부표가 있었어요! '+list(r.gain,'+')+'.','good');}));else n.append(btn('v-btn lime','뗏목으로 돌아가기',()=>{show('play');scene();}));
   (o.right?SFX.call:SFX.none)();$('a-after').hidden=false;mark(420);n.firstElementChild.focus({preventScroll:true});$('a-after').scrollIntoView({block:'nearest'});})));
 }
 /* ── 끝 ── */
 function ending(){
  const g=s.run,ok=g.end==='saved',n=starsOf(g);$('e-title').textContent=ok?'구조선이 왔어요!':g.day+'일째, 지나가던 배가 구해 줬어요';$('e-stars').textContent=ok?'★'.repeat(n)+'☆'.repeat(3-n):'';$('e-stars').setAttribute('aria-label','별 3개 가운데 '+n+'개');
  $('e-text').textContent=ok?'신호를 보고 구조선이 찾아왔어요. '+g.day+'밤을 버텼어요.':g.why+(g.made.radio?' 신호기는 다 고쳤어요. '+(g.day<DAYS?'다섯째 밤까지만 버티면 됐는데!':'하룻밤만 더 버티면 됐는데!'):g.bag.part>=PARTS?' 부품은 다 모았어요. 신호기만 고치면 됐는데!':' 신호기까지 부품 '+(PARTS-g.bag.part)+'개 남았어요!')+' 버틴 밤은 다음 도전에 힘이 돼요.';
  const u=$('e-goals');u.replaceChildren();for(const[t,y]of[['신호기를 고쳐 구조되기',ok],['체력 5칸 이상 남기기',ok&&g.hp>=5],['뗏목 3칸 이상 남기기',ok&&g.raft>=3]]){const li=el('li',y?'on':'',(y?'★ ':'☆ ')+t);u.append(li);}
  const next=Object.values(PERKS).find(p=>p.at>s.nights);$('e-next').textContent=next?'모두 합쳐 '+s.nights+'밤 · '+(next.at-s.nights)+'밤 더 버티면 열리는 것 · '+next.name:'준비물을 모두 열었어요 · 모두 합쳐 '+s.nights+'밤';$('e-more').hidden=!ok;$('change').hidden=s.nights<PERKS.jug.at;if(ok)SFX.made();else SFX.none();show('end','e-title');
 }
 $('start').onclick=()=>{wake();bank();forward();};$('leave').onclick=title;$('again').onclick=()=>{wake();close(s);begin(open(s,s.perk)?s.perk:'none');};$('change').onclick=()=>{close(s);keep();pick();};$('e-home').onclick=()=>{close(s);keep();title();};$('p-home').onclick=title;
 $('sound').onclick=()=>{s.sound=!s.sound;if(begun)keep();sounds();if(s.sound){wake();SFX.good();}musAt=0;};
 document.addEventListener('visibilitychange',()=>{if(document.hidden){if(ac)ac.suspend().catch(()=>{});return;}if(ac)ac.resume().catch(()=>{});go();});window.addEventListener('resize',size);if(window.ResizeObserver)new ResizeObserver(size).observe(cv);
 clock=.55;title();go();api.test={get save(){return s;},set save(v){s=v;keep();title();},forward,scene,settle(){clock=want();},deck:()=>deck,far(v){forceFar=v;if(v!==null)far=v;},skip(){if(quiet)quiet();},quiet:()=>!!quiet,music:()=>mus?{notes:mus.count(),state:ac.state}:null};
}
const api={KEY,DAYS,ACTS,PARTS,ITEMS,DRIFT,SHOW,THREATS,CRAFT,PERKS,NIGHTS,fresh,open,maxHp,start,grab,KIND,EVENTS,FOLLOW,ASKS,RAFT,choose,canEvent,driftOdds,eventOdds,nightOdds,canMake,make,rest,radioCall,sleep,guard,canNight,night,dawn,starsOf,close,cleanSave,pickQuestion,makeMusic,TUNE,TUNE_LEN,boot};
return api;
});
