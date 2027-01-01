/* 독도에서 살아남기: 폭풍에 휩쓸린 가족과 삽살개 보리가 열흘째 태풍이 오기 전에 뗏목을 만들어 섬을 빠져나가는 놀이.
   낮에는 모자란 먹을 것을 나누고 한 식구를 내보낸다. 나간 식구는 며칠 뒤에야 돌아온다. 밤에는 크게 걸지, 안전하게 갈지 고른다.
   위쪽은 화면 없이도 도는 규칙(검사와 모의 실행에서 그대로 쓴다), 아래쪽 boot는 그림·글·소리다.
   이야기, 섬, 날씨, 확률은 모두 상상이다. 돌·풀·동물을 가져가는 행동, 헤엄쳐 나가는 행동은 넣지 않는다.
   아이들이 하는 놀이라 죽는 장면은 없다. 지치면 눕고, 모두 누우면 지나가던 배가 구해 준다. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else{root.DokdoSurvival=api;api.boot();}})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
const KEY='dokdo-survival-v2',LAST=10,HP=4,NEED=3,START=7,MAX=20;
const WHO={dad:['아빠','👨'],mom:['엄마','👩'],me:['솔이','🧒'],dog:['보리','🐕']},IDS=Object.keys(WHO);
const PARTS={log:['통나무','🪵'],rope:['밧줄','🪢'],sail:['돛','⛵'],oar:['노','🛶'],map:['나침반','🧭']},PIDS=Object.keys(PARTS);
/* 내보낼 곳. food·part·none은 돌아왔을 때의 확률(%), hurt는 그와 따로 다쳐서 올 확률. 화면의 숫자가 곧 실제 확률이다. */
const PLACES={
 shore:{name:'선착장 바닷가',icon:'🏖️',days:[1,2],food:60,part:20,none:20,hurt:10,map:25,med:15},
 far:{name:'큰가제바위 둘레',icon:'🪨',days:[2,3],food:20,part:60,none:20,hurt:30,map:45,med:30},
 spring:{name:'서도 물골',icon:'💧',days:[1,2],food:90,part:0,none:10,hurt:20,map:25},/* 서도에 배를 댄 뒤에 열린다. 마실 물을 길어 온다 */
 light:{name:'등대 길',icon:'🗼',days:[1,1],food:0,part:0,none:0,hurt:20,map:0,ok:80}
};
/* 두 번째 탈출 길(1/1 교수님: 서도에 정박 → 발전기 고치기 → 등대 돌리기 → SOS, "지도에 맞게 니가 설계하라고"). 한 번에 한 걸음씩, 실패해도 해 둔 걸음은 남는다. 서도에 닿으면 물골에서 마실 물을 길을 수 있다.
   발전기와 등대가 이어져 있다는 것은 놀이를 위해 지은 이야기다. */
const STEPS=[
 ['서도에 배 대기','주민숙소 앞 바위에 밧줄을 걸어 배를 댔대요! 이제 발전기까지 갈 수 있어요.','물살이 세서 서도에 배를 대지 못했대요.'],
 ['발전기 고치기','털털털… 발전기가 돌아가요! 서도에 불이 들어왔어요!','발전기가 켜질 듯 말 듯하다 꺼졌대요.'],
 ['동도로 전깃줄 잇기','바다를 건너 동도까지 전기를 이었어요! 이제 등대만 남았어요.','파도가 높아 전깃줄을 잇지 못했대요. 다시 해야 해요.'],
 ['등대 돌리기','절벽 위를 보세요. 등대가 빙글빙글 돌아요! 이제 SOS를 보낼 수 있어요!','등대가 끼익 소리만 내고 멈췄대요.']
],SOS='sssLLLsss';
/* 독도 코리아 월드 지도 여섯 조각(1/1 교수님: "생존 게임에서 지도를 얻으면"). 탈출하지 못해도 모은 조각은 남는다. */
const MAPS=['서쪽 바다','탕건봉 쪽','동쪽 바다','서도 남쪽','선착장 쪽','동도 쪽'];
const SKY={calm:['잔잔한 밤','🌙'],rain:['비 오는 밤','🌧️'],wind:['바람 센 밤','🌬️'],storm:['비바람 치는 밤','⛈️']};
/* 밤마다 다른 일. a는 크게 걸기, b는 안전하게. 한 번의 도전에서 같은 일은 다시 나오지 않는다.
   meal 먹을 것 · part 뗏목 재료 · one 그 식구(없으면 집에 있는 한 식구) · all 집에 있는 모두 · ready 뗏목 탈출 확률(띄울 때까지 남는다) · home 나간 식구가 내일 돌아옴 · next 이어지는 일
   if: 나올 수 있는 때. {w}는 이 일의 주인공, {o}는 나가 있는 식구. */
const EVENTS={
 horn:{icon:'🌫️',q:[920102],text:'안개 속에서 뱃고동이 울려요. 우리를 못 본 것 같아요!',a:{t:'장작을 몽땅 태워 크게 알린다',ok:40,win:{meal:4},y:'배는 길을 못 찾았지만, 물결을 타고 먹을 것이 든 상자가 밀려왔어요!',lose:{all:-1},n:'배는 그냥 지나갔어요. 불이 꺼져 모두 밤새 떨었어요.'},b:{t:'장작을 아끼고 모여 앉는다',ok:100,win:{all:1},y:'뱃고동이 멀어졌어요. 그래도 모두 따뜻하게 잤어요.'}},
 crate:{icon:'📦',text:'커다란 상자가 물살에 떠내려가요! 지금 아니면 못 건져요.',a:{t:'하나뿐인 밧줄 고리를 던진다',ok:50,win:{part:1,meal:2},y:'걸렸다! 상자 안에 재료와 도시락이 있어요!',lose:{part:-1},n:'밧줄이 끌려가면서 모아 둔 재료까지 쓸려 갔어요.',lose0:{one:-1},n0:'밧줄에 끌려 {w}이(가) 넘어졌어요.'},b:{t:'발밑에 밀려온 것만 줍는다',ok:100,win:{meal:2},y:'통조림 두 개를 주웠어요.'}},
 leak:{icon:'⛺',sky:['rain','storm'],text:'천막이 새요! 빗물이 먹을 것 쪽으로 흘러와요.',a:{t:'빗속으로 나가 천막을 다시 친다',ok:50,win:{meal:2,one:1},y:'해냈어요! 상자 밑에서 잊고 있던 도시락도 찾았어요.',lose:{all:-1},n:'천막이 날아가 온 가족이 비를 맞았어요.'},b:{t:'젖은 것은 버리고 안쪽에 모인다',ok:100,win:{meal:-1},y:'아깝지만 모두 젖지 않았어요.'}},
 gust:{icon:'💨',sky:['wind','storm'],if:g=>count(g)>0,text:'돌풍이에요! 모아 둔 뗏목 재료가 날아가려고 해요!',a:{t:'온 가족이 매달려 붙잡는다',ok:60,win:{part:1},y:'하나도 안 놓쳤어요. 바람에 밀려온 것까지 건졌어요!',lose:{part:-1,one:-1},n:'손이 미끄러졌어요. 재료 하나가 어둠 속으로 사라졌어요.'},b:{t:'먹을 것으로 눌러 둔다',need:{meal:2},ok:100,win:{},say:'재료를 지켜요',y:'도시락은 젖었지만 재료는 무사해요.'}},
 surge:{icon:'🌊',sky:['storm','wind'],text:'집채만 한 파도가 바닷가로 몰려와요!',a:{t:'뗏목 재료부터 끌어올린다',ok:50,win:{part:1,ready:10},y:'간신히 끌어올렸어요. 파도가 재료 하나를 더 두고 갔어요!',lose:{all:-1,part:-1},n:'파도가 모두를 덮쳤어요. 재료도 하나 잃었어요.',lose0:{all:-1},n0:'파도가 모두를 덮쳤어요. 온몸이 흠뻑 젖었어요.'},b:{t:'다 두고 높은 곳으로 뛴다',ok:100,win:{meal:-2},y:'모두 무사해요. 먹을 것 조금이 쓸려 갔어요.'}},
 night:{icon:'👣',text:'바스락… 바스락… 천막 밖에서 누가 먹을 것을 뒤지는 소리가 나요.',a:{t:'불을 들고 확 나가 본다',ok:50,win:{meal:3},y:'휴, 상자 덮개가 바람에 흔들린 소리였어요. 안에 도시락이!',lose:{one:-2},n:'어둠 속에서 발을 헛디뎠어요. {w}이(가) 크게 넘어졌어요.'},b:{t:'숨죽이고 아침을 기다린다',ok:60,win:{one:1},y:'소리가 멎었어요. 어느새 잠이 들었어요.',lose:{meal:-1},n:'아침에 보니 도시락 하나가 없어졌어요.'}},
 sniff:{icon:'🐕',if:g=>home(g,'dog')&&g.hp.dog>0,text:'보리가 바위틈을 보며 낑낑거려요. 안쪽은 캄캄해요.',a:{t:'보리를 따라 들어간다',ok:50,win:{part:1,meal:1},y:'보리가 떠밀려 온 짐을 찾아냈어요! 잘했어, 보리!',lose:{dog:-2},n:'돌이 굴러떨어져 보리가 다리를 다쳤어요.'},b:{t:'보리를 꼭 안고 잔다',ok:100,win:{dog:1,one:1},y:'보리의 따뜻한 숨소리에 마음이 놓였어요.'}},
 fever:{icon:'🤒',if:g=>IDS.some(k=>home(g,k)&&g.sick[k]&&!(g.care&&g.care.who===k)),sick:1,text:'{w} 몸이 뜨거워요. 끙끙 앓고 있어요.',a:{t:'젖은 수건으로 밤새 열을 식힌다',ok:40,win:{one:2},say:'열이 내려요 · ❤️ +2',y:'새벽에 열이 뚝 떨어졌어요! 모두 부둥켜안았어요.',lose:{all:-1},n:'열은 그대로예요. 밤을 새운 가족들까지 지쳤어요.'},b:{t:'도시락 두 개를 아픈 {w}에게 준다',need:{meal:2},ok:100,win:{one:2},say:'열이 내려요 · ❤️ +2',y:'조금씩 받아먹더니 숨소리가 편안해졌어요.'}},
 light:{icon:'🔦',q:[920221],text:'수평선에 불빛이 깜빡여요. 배일까요?',a:{t:'천막 앞에서 불을 크게 흔든다',ok:40,win:{meal:3,ready:20},y:'불빛이 세 번 깜빡였어요! 물길을 알려 주고 먹을 것을 띄워 보냈어요.',lose:{one:-2},n:'불빛은 그냥 멀어졌어요. 밤새 불을 흔든 {w}이(가) 지쳐 쓰러졌어요.'},b:{t:'잘못 본 거라 여기고 눕는다',ok:100,win:{one:1},y:'푹 잤어요. 그 불빛은 정말 배였을까요?'}},
 fight:{icon:'💢',text:'“이대로 있으면 다 굶어요!” 모두 날카로워져 말다툼이 났어요.',a:{t:'지금 당장 재료를 찾으러 나간다',ok:40,win:{part:1,one:1},y:'화난 힘으로 재료를 찾아냈어요. 미안하다고 서로 안아 줬어요.',lose:{all:-1},n:'밤새 헤매기만 했어요. 모두 지쳤어요.'},b:{t:'도시락 하나를 나눠 먹고 푼다',need:{meal:1},ok:100,win:{all:1},y:'한 입씩 나눠 먹으니 웃음이 나왔어요.'}},
 bottle:{icon:'🍾',text:'유리병에 쪽지가 있어요. “절벽 밑에 숨겨 두었다. 밀물이 오기 전에.”',a:{t:'물이 차기 전에 달려간다',ok:40,win:{part:2,map:1},y:'찾았다! 뗏목 재료가 두 개나 있어요!',lose:{one:-2},n:'물이 먼저 찼어요. {w}이(가) 바위에 세게 부딪혔어요.'},b:{t:'깨끗한 그릇에 빗물을 받아 끓인다',ok:100,win:{meal:1},y:'한 끼 마실 물이 생겼어요.'}},
 smell:{icon:'🥫',if:g=>g.meal>1,text:'통조림 하나가 불룩해요. 냄새도 이상해요. 옆의 것들은 괜찮을까요?',a:{t:'더미를 끝까지 뒤져 본다',ok:50,win:{meal:2},y:'불룩한 것은 버렸어요. 밑에서 멀쩡한 통조림을 두 개 더 찾았어요!',lose:{meal:-2},n:'뒤지다가 멀쩡한 것까지 바닷물에 빠뜨렸어요.'},b:{t:'불룩한 것만 버린다',ok:100,win:{meal:-1},y:'잘했어요. 상한 것은 먹지 않아요.'}},
 tune:{icon:'📡',if:g=>count(g)>=2,text:'지지직… “곧 물길이 잠깐 열립니다.” 라디오가 끊겼어요.',a:{t:'밤을 새워 뗏목을 손본다',ok:60,win:{ready:20},y:'매듭을 모두 다시 묶었어요. 뗏목이 훨씬 튼튼해졌어요!',lose:{all:-1},n:'어두워서 손만 다치고 하나도 못 고쳤어요.'},b:{t:'잘못 들었겠지, 푹 잔다',ok:100,win:{one:1},y:'오랜만에 깊이 잤어요.'}},
 bird:{icon:'🐦',q:[920061],text:'지친 바닷새가 천막 안으로 들어와 꾸벅꾸벅 졸아요.',a:{t:'천막을 내주고 밖에서 잔다',ok:60,win:{next:'birdback'},say:'내일 좋은 일이 있을지도',y:'새가 푹 자고 날아올랐어요. 꼭 고맙다고 하는 것 같아요.',lose:{one:-1},n:'새는 잘 쉬었지만 {w}이(가) 밤새 추위에 떨었어요.'},b:{t:'한쪽에서 조용히 같이 잔다',ok:100,win:{one:1},y:'숨소리가 하나 더 늘어난 밤이었어요.'}},
 birdback:{icon:'🕊️',q:[920061],text:'어제 그 새가 돌아와 절벽 끝을 빙빙 돌아요. 따라오라는 것 같아요.',a:{t:'새를 따라 절벽 밑으로 간다',ok:70,win:{part:1,meal:2},y:'새가 맴돌던 곳에 부서진 배의 짐이 있었어요!',lose:{one:-1},n:'어두워서 새를 놓쳤어요. {w} 무릎이 까졌어요.'},b:{t:'손을 흔들어 인사한다',ok:100,win:{all:1},y:'새도 우리도 마음이 놓이는 밤이에요.'}},
 voice:{icon:'🗣️',if:g=>!!g.out,text:'멀리서 {o} 목소리가 들린 것 같아요! 바람 소리일까요?',a:{t:'불을 들고 마중 나간다',ok:50,win:{home:1},y:'“여기야!” 길을 잃었던 {o}을(를) 찾았어요. 아침이면 도착해요!',lose:{one:-2},n:'바람 소리였어요. {w}만 다쳐서 돌아왔어요.'},b:{t:'장작을 더 넣고 기다린다',ok:100,win:{one:1},y:'불빛이 보이면 길을 찾을 거예요.'}},
 barrel:{icon:'🛢️',text:'쿵… 쿵… 꽉 잠긴 통이 바위에 부딪혀요.',a:{t:'어른이 살펴보고 조심조심 연다',ok:50,win:{meal:4},y:'뚜껑이 펑! 먹을 것이 가득해요!',lose:{one:-1,meal:-1},n:'통이 굴러가 도시락을 깔아뭉갰어요. {w} 손도 다쳤어요.'},b:{t:'통째로 굴려 와 뗏목에 묶는다',ok:100,win:{ready:10},y:'빈 통을 뗏목 옆에 묶었어요. 물에 더 잘 뜰 거예요.'}},
 sleep:{icon:'💤',text:'모두 기운이 없어 일찍 누웠어요. 모닥불이 꺼져 가요.',a:{t:'남은 힘으로 불씨를 살린다',ok:50,win:{all:1},y:'불이 살아났어요. 몸이 녹으니 조금 기운이 나요.',lose:{meal:-1},n:'불씨를 살리다 도시락 하나를 엎질렀어요.'},b:{t:'서로 꼭 붙어서 잔다',ok:100,win:{},say:'아침을 기다려요',y:'서로의 온기로 밤을 넘겼어요.'}},
 rope:{icon:'🪢',if:g=>count(g)>0&&count(g)<5,text:'쓸 만한 재료가 물가에 걸려 있어요. 파도가 곧 데려갈 것 같아요.',a:{t:'멀찍이 서서 긴 막대로 끌어온다',ok:50,win:{part:1},y:'조금만 더… 잡았다!',lose:{one:-2},n:'막대가 부러지면서 {w}이(가) 뒤로 넘어졌어요.'},b:{t:'포기하고 밀려온 물통을 줍는다',ok:100,win:{meal:1},y:'뚜껑을 안 뜯은 생수통이에요.'}}
};
const FOLLOW=['birdback','sleep'],EIDS=Object.keys(EVENTS);
const fresh=()=>({v:2,plays:0,wins:0,best:0,fast:0,stars:0,sound:true,told:0,map:[],seen:[],asked:[],run:null});
function rnd(g){g.rng=(g.rng+0x6D2B79F5)|0;let t=Math.imul(g.rng^g.rng>>>15,1|g.rng);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;}
const roll=(g,p)=>p>=100||rnd(g)*100<p,pick=(g,a)=>a[Math.floor(rnd(g)*a.length)];
const shuffle=(a,R)=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(R()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;};
const count=g=>g.parts.length,home=(g,k)=>!(g.out&&(g.out.who===k||g.out.mate===k)),homes=g=>IDS.filter(k=>home(g,k)),lying=g=>IDS.filter(k=>g.hp[k]<1);
const heal=(g,k,n)=>{const was=g.hp[k];g.hp[k]=Math.max(0,Math.min(HP,was+n));return g.hp[k]-was;};
function start(s,seed){
 if(s.run)return false;const g=s.run={rng:seed|0,day:1,meal:START,hp:{dad:HP,mom:HP,me:HP,dog:HP},parts:[],out:null,ev:'',who:'',sky:'calm',next:'',used:[],luck:0,ready:0,quiz:1,qid:0,phase:'day',end:'',why:'',tries:0,found:[],lamp:0,how:'',rest:'',rest2:'',gift:0,sick:{},med:1,care:null,ill:0};
 weather(g);return true;
}
function weather(g){const r=rnd(g)*100;g.sky=g.day===1?'calm':g.day>=7?(r<15?'calm':r<40?'rain':r<65?'wind':'storm'):(r<40?'calm':r<70?'rain':r<95?'wind':'storm');}
/** 하루에 한 번 탐험을 보낸다. 누워 있거나 이미 나가 있으면 보낼 수 없고, 집에 사람 하나는 남아야 한다. 오늘 아침에 돌아온 식구는 하루 쉰다. 솔이는 아직 어려서 모닥불을 지킨다. */
const nurses=(g,who)=>IDS.filter(x=>x!==who&&x!=='dog'&&home(g,x)&&g.hp[x]>0&&!g.sick[x]);
const resting=(g,k)=>g.rest===k||g.rest2===k;
/** 둘이 함께(1/2 교수님: "갈 때 같이 보낼 수 있어야 돼. 혼자 보내는 게 아니라. 그런 변수도 줘야지"): 앞장서는 사람은 아빠나 엄마. 솔이는 어른과 함께 바닷가와 물골까지만, 보리는 배를 타고 고치는 길에는 못 간다.
    얻는 것: 빈손이 줄고, 덜 다치고, 등대 일이 잘된다. 치르는 것: 도시락 PACK개를 싸 가고, 둘 다 다음 날 쉬고, 집에 서 있는 사람이 하나뿐이면 밤일이 HANDS만큼 어려워진다. */
const PACK=2,HANDS=10,MATE=15;
const canJoin=(g,who,m,place)=>['dad','mom'].includes(who)&&!!WHO[m]&&m!==who&&g.meal>=PACK&&!g.out&&!g.sick[m]&&g.hp[m]>0&&!resting(g,m)&&IDS.some(x=>x!==who&&x!==m&&x!=='dog'&&g.hp[x]>0)&&!(g.care&&g.care.how==='nurse'&&!nurses(g,g.care.who).some(x=>x!==who&&x!==m))&&(!place||!(m==='me'&&(place==='far'||place==='light'))&&!(m==='dog'&&(place==='spring'||place==='light')));
const short=g=>IDS.filter(k=>k!=='dog'&&home(g,k)&&g.hp[k]>0).length<2&&!!(g.out&&g.out.mate);
const duo=(a,b)=>WHO[a][0]+(b?'와 '+WHO[b][0]:'');/* 이름이 모두 받침 없이 끝난다 */
const canSend=(g,k)=>k!=='me'&&!g.out&&!g.sick[k]&&g.hp[k]>0&&g.day<LAST&&!resting(g,k)&&IDS.some(x=>x!==k&&x!=='dog'&&g.hp[x]>0)&&!(g.care&&g.care.how==='nurse'&&!nurses(g,g.care.who).some(x=>x!==k));
/** 병(1/1 교수님: "너무 쉽고 긴장감도 없고 병도 없고"): 비바람 친 밤 뒤나 지쳤을 때 열이 난다. 내버려 두면 날마다 체력이 1 줄고 다른 식구에게 옮을 수 있다.
    약은 우리 배 구급상자에서 나오고 어른이 챙긴다. 약은 꼭 낫고, 간호는 먹을 것 하나를 쓰고 60%로 낫는다(못 나아도 그날은 더 나빠지지 않는다). 하루에 한 명만 돌볼 수 있다. */
const NURSE=60,ILL={calm:8,wind:14,rain:24,storm:34};
const sickOnes=g=>IDS.filter(k=>g.sick[k]&&home(g,k));
const canCare=(g,k,how)=>g.phase==='day'&&!g.care&&!!g.sick[k]&&home(g,k)&&(how==='med'?g.med>0&&['dad','mom'].some(x=>home(g,x)&&g.hp[x]>0):g.meal>0&&nurses(g,k).length>0);
function care(s,who,how){const g=s.run;if(!g||!['med','nurse'].includes(how)||!canCare(g,who,how))return false;g.care={who,how};if(how==='med')g.med--;else g.meal--;return true;}
function illOdds(g,sky){if(g.day<3||sickOnes(g).length>1)return 0;return Math.min(80,ILL[sky]+(homes(g).some(k=>g.hp[k]<=1)?12:0)+(sickOnes(g).length?12:0)+(!g.ill&&g.day>=4?40:0));}
/** 아침마다: 돌본 식구는 낫고, 내버려 둔 식구는 나빠지고, 누군가 새로 앓을 수 있다. 이 때문에 마지막 한 사람까지 쓰러지지는 않는다. */
function ail(g,sky){
 const o={cured:'',held:'',worse:[],caught:''},c=g.care;g.care=null;
 for(const k of sickOnes(g)){if(c&&c.who===k){if(c.how==='med'||roll(g,NURSE)){delete g.sick[k];heal(g,k,1);o.cured=k;}else o.held=k;continue;}const was=g.hp[k];heal(g,k,-1);if(over(g))g.hp[k]=was;if(g.hp[k]<was)o.worse.push(k);g.sick[k]=Math.min(9,g.sick[k]+1);}
 if(roll(g,illOdds(g,sky))){const l=homes(g).filter(k=>!g.sick[k]&&k!==o.cured);if(l.length){const weak=l.slice().sort((a,b)=>g.hp[a]-g.hp[b])[0],k=rnd(g)<.5?weak:pick(g,l);g.sick[k]=1;g.ill=Math.min(99,g.ill+1);o.caught=k;}}
 return o;
}
/** 밤사이 사고: 나흘째 아침부터, 다른 소식이 없는 아침에 가끔 생긴다. */
const SHOCK=26;
function shock(g){if(g.day<4||!roll(g,SHOCK))return null;const l=['tent'];if(count(g)>0)l.push('tide');if(g.meal>1)l.push('wet');const kind=pick(g,l),was={...g.hp},o={kind,...apply(g,kind==='tide'?{part:-1}:kind==='wet'?{meal:-2}:{all:-1})};if(over(g)){g.hp=was;return null;}return o;}
/** 머뭇거리면 지나가는 일. 정한 시간 안에 고르지 못하면 기회도 가고 한 식구가 놀라 지친다. */
const URGENT=['crate','surge','gust','bottle','voice'],HURRY=15;
function hesitate(s){const g=s.run;if(!g||g.phase!=='night'||!URGENT.includes(g.ev))return null;const o=apply(g,{one:-1});o.win=false;o.text=say(g,'망설이는 사이에 모두 지나가 버렸어요. 놀란 {w}이(가) 주저앉았어요.');g.phase='dawn';if(over(g))finish(s,'down','모두 지쳐 자리에 누웠어요.');return o;}
/** 태풍 전에 돌아올 수 없는 길은 보내지 않는다(가장 늦게 돌아와도 열흘째 낮까지). */
const canPlace=(g,place)=>g.day+PLACES[place].days[1]<=LAST;
/** 보리는 코가 좋아 먹을 것을 잘 찾지만, 많이 물고 오지 못하고 큰 재료는 끌고 오기 힘들다. */
function trip(who,place,mate){if(mate){const T=trip(who,place),c=Math.round(T.none*.6),toPart=place==='far'&&mate!=='dog';return{food:T.food+(toPart?0:c),part:T.part+(toPart?c:0),none:T.none-c,hurt:Math.round(T.hurt/2)};}const P=PLACES[place],dog=who==='dog';if(dog&&place==='shore')return{food:P.food+10,part:P.part,none:P.none-10,hurt:P.hurt};if(dog&&place==='far')return{food:P.food+10,part:P.part-20,none:P.none+10,hurt:P.hurt};return{food:P.food,part:P.part,none:P.none,hurt:P.hurt};}
/** 등대 길에는 사람만 보낸다. 첫걸음에는 배를 띄울 재료가 하나라도 있어야 한다(쓰지는 않는다). 성공 확률은 떠날 때 정해진다. */
const canLamp=(g,k)=>k!=='dog'&&g.lamp<STEPS.length&&(g.lamp>0||count(g)>0),canSpring=(g,k)=>k!=='dog'&&g.lamp>0,lampOdds=(g,mate)=>Math.max(10,Math.min(95,PLACES.light.ok+(mate?MATE:0)-(g.day>=6?10:0)+g.luck));
/** 낮을 마친다: 고른 식구만 먹고, 먹지 못한 식구는 체력이 1 준다. 떠나는 식구는 우리 도시락을 먹지 않고, 그날은 굶은 것으로 치지도 않는다. */
function spend(s,give,send,place,mate){
 const g=s.run;if(!g||g.phase!=='day')return null;mate=send&&mate||'';if(mate&&!canJoin(g,send,mate,place))return null;const fed=[...new Set(give||[])].filter(k=>WHO[k]&&home(g,k)&&k!==send&&k!==mate).slice(0,g.meal-(mate?PACK:0)),hp={};
 if(send&&!(WHO[send]&&PLACES[place]&&canSend(g,send)&&canPlace(g,place)&&(place!=='light'||canLamp(g,send))&&(place!=='spring'||canSpring(g,send))))return null;
 for(const k of homes(g)){if(k===send||k===mate)continue;const n=heal(g,k,fed.includes(k)?1:-1);if(n)hp[k]=n;}g.meal-=fed.length+(mate?PACK:0);
 if(send){const[a,b]=PLACES[place].days;g.out={who:send,mate,place,left:g.day,back:g.day+(rnd(g)<.5?a:b),p:place==='light'?lampOdds(g,mate):0};}
 if(over(g)){finish(s,'down',g.meal<1?'먹을 것이 떨어져 모두 기운을 잃었어요.':'모두 지쳐 자리에 누웠어요.');return{hp,fed};}
 g.phase='night';event(s);return{hp,fed};
}
/** 아직 없는 지도 조각 하나를 찾는다. 다 모았으면 아무 일도 없다. */
function findMap(s){const g=s.run,l=MAPS.map((_,i)=>i).filter(i=>!s.map.includes(i));if(!l.length)return -1;const i=pick(g,l);s.map.push(i);g.found.push(i);return i;}
const over=g=>IDS.every(k=>k==='dog'||g.hp[k]<1);
/* 집에 서 있는 어른이 없는 밤(아빠와 엄마가 함께 떠난 날): 솔이가 천막에서 할 수 있는 일만 나온다. 아이 혼자 밤바다나 절벽으로 가는 이야기는 내지 않는다 */
const KID=['horn','leak','gust','smell','bird','tune','fever'];
function event(s){
 const g=s.run,alone=!['dad','mom'].some(k=>home(g,k)&&g.hp[k]>0),fit=k=>{const e=EVENTS[k];return!FOLLOW.includes(k)&&(!alone||KID.includes(k))&&!g.used.includes(k)&&(!e.sky||e.sky.includes(g.sky))&&(!e.if||e.if(g));};let id=alone?'':g.next;g.next='';
 const able=homes(g).filter(k=>k!=='dog'&&g.hp[k]>0),up=able.length?able:homes(g);if(!able.length)id='sleep';/* 서 있는 사람이 집에 없는 밤은 조용히 넘어간다 */
 if(!id){const l=EIDS.filter(fit),own=l.filter(k=>EVENTS[k].sky&&!s.seen.includes(k)),neu=l.filter(k=>!s.seen.includes(k));id=pick(g,own.length&&rnd(g)<.6?own:neu.length?neu:l.length?l:[alone?'sleep':'horn']);}
 g.ev=id;if(id!=='sleep')g.used.push(id);s.seen=s.seen.filter(x=>x!==id).concat(id).slice(-12);
 g.who=EVENTS[id].sick?sickOnes(g).find(k=>!(g.care&&g.care.who===k))||up[0]:pick(g,up);
}
/** 보이는 확률이 곧 실제 확률이다. 엿새째부터 바다가 거칠어져 10 줄고, 라디오 퀴즈를 맞히면 그날은 20 오른다. */
function odds(g,c){const o=EVENTS[g.ev][c];return o.ok>=100?100:Math.max(10,Math.min(90,o.ok-(g.day>=6?10:0)-(short(g)?HANDS:0)+g.luck));}
/** 잃을 재료가 없을 때는 다른 값을 치른다(글과 실제가 어긋나지 않게). */
const loseOf=(g,c)=>{const e=EVENTS[g.ev][c],l=e.lose||{};return l.part<0&&!count(g)&&e.lose0?e.lose0:l;};
const canPick=(g,c)=>{const n=EVENTS[g.ev][c].need;return!n||g.meal>=(n.meal||0);};
function apply(g,x){
 const o={meal:0,got:[],lost:[],hp:{}},hurt=(k,n)=>{const d=heal(g,k,n);if(d)o.hp[k]=(o.hp[k]||0)+d;};
 if(x.meal){const was=g.meal;g.meal=Math.max(0,Math.min(MAX,g.meal+x.meal));o.meal=g.meal-was;}
 for(let i=0;i<(x.part||0);i++){const l=PIDS.filter(k=>!g.parts.includes(k));if(l.length){const k=pick(g,l);g.parts.push(k);o.got.push(k);}else{g.meal=Math.min(MAX,g.meal+2);o.meal+=2;}}
 for(let i=0;i<-(x.part||0)&&g.parts.length;i++){const k=pick(g,g.parts);g.parts=g.parts.filter(y=>y!==k);o.lost.push(k);}
 if(x.all)for(const k of homes(g))if(x.all>0||g.hp[k]>0)hurt(k,x.all);if(x.one)hurt(g.who,x.one);if(x.dog&&home(g,'dog'))hurt('dog',x.dog);
 if(x.ready)g.ready+=x.ready;if(x.home&&g.out)g.out.back=g.day+1;if(x.next)g.next=x.next;return o;
}
function choose(s,c){
 const g=s.run;if(!g||g.phase!=='night'||!EVENTS[g.ev]||!['a','b'].includes(c)||!canPick(g,c))return null;
 const e=EVENTS[g.ev][c],p=odds(g,c),win=roll(g,p),need=e.need&&e.need.meal||0;const bare=!win&&loseOf(g,c)!==(e.lose||{})&&!!e.lose0;g.meal-=need;const o=apply(g,win?e.win:loseOf(g,c));o.meal-=need;
 if(win&&g.ev==='fever'){delete g.sick[g.who];o.cured=1;}if(win&&e.win.map)o.map=findMap(s);o.win=win;o.p=p;o.text=say(g,win?e.y:bare?e.n0:e.n);g.phase='dawn';if(over(g))finish(s,'down','모두 지쳐 자리에 누웠어요.');return o;
}
/** 글 속의 {w}이(가) 같은 자리를 이름과 알맞은 토씨로 바꾼다. */
function say(g,t){const n={w:WHO[g.who]?WHO[g.who][0]:'누군가',o:g.out?duo(g.out.who,g.out.mate):'누군가'};return t.replace(/\{([wo])\}(이\(가\)|을\(를\))?/g,(_,k,j)=>n[k]+(j?josa(n[k],j[0]==='이'?'이가':'을를'):''));}
const josa=(w,p)=>(p==='은는'?'은는':p)[(w.charCodeAt(w.length-1)-44032)%28>0?0:1];
/** 수수께끼의 도움(1/1 교수님: "미스테리한 요소를 넣어서 쉽게", "성공은 70~80%"): 탈출 준비가 뒤처진 아침이나 먹을 것이 떨어져 쓰러질 것 같은 아침,
    젖은 자국과 함께 필요한 것이 놓여 있다. 한 판에 GIFTS번까지(1/1 교수님: "너무 쉽고" → 세 번에서 한 번으로). 누가 놓고 갔는지는 끝까지 말해 주지 않는다(옛날 독도에 살던 강치일까요?). */
const GIFTS=1,PACE=[[9,1],[7,.6],[5,.3]];
function helper(g){
 if(g.gift>=GIFTS)return null;const raft=count(g)/NEED,lamp=g.lamp/STEPS.length,want=(PACE.find(p=>g.day>=p[0])||[0,0])[1];
 if(Math.max(raft,lamp)<want){g.gift++;if(g.lamp>0&&lamp>=raft&&!(g.out&&g.out.place==='light')){const step=g.lamp;g.lamp++;return{kind:'lamp',step,n:g.gift};}return{kind:'part',n:g.gift,...apply(g,{part:1})};}
 if(g.meal<1&&IDS.some(k=>k!=='dog'&&g.hp[k]<=1)){g.gift++;return{kind:'meal',n:g.gift,...apply(g,{meal:3})};}
 return null;
}
/** 새벽: 나갔던 식구가 돌아올 수도 있다. 열흘째 밤이 지나면 태풍이 온다. */
function dawn(s){
 const g=s.run;if(!g||g.phase!=='dawn')return null;g.luck=0;g.ev='';g.rest=g.rest2='';s.best=Math.max(s.best,g.day);
 if(g.day>=LAST){finish(s,'storm','태풍이 섬을 덮치기 직전, 지나가던 배가 우리를 찾아냈어요.');return{end:1};}
 const sky=g.sky;g.day++;g.quiz=1;g.qid=0;g.phase='day';weather(g);let back=null;const sick=ail(g,sky);
 if(g.out&&g.out.back<=g.day&&g.out.place==='light'){const{who,mate,left,p}=g.out,win=roll(g,p),step=g.lamp;g.out=null;if(win)g.lamp=Math.min(STEPS.length,g.lamp+1);const o=apply(g,{});if(roll(g,PLACES.light.hurt/(mate?2:1))){const k=mate&&rnd(g)<.5?mate:who,d=heal(g,k,-1);if(d)o.hp[k]=d;}back={who,mate,kind:'lamp',win,step,hurt:!!(o.hp[who]||o.hp[mate]),days:g.day-left,...o};}
 else if(g.out&&g.out.back<=g.day){const{who,mate,place,left}=g.out,T=trip(who,place,mate);g.out=null;const r=rnd(g)*100,k=r<T.food?'food':r<T.food+T.part?'part':'none',hurt=roll(g,T.hurt);
  const o=apply(g,k==='food'?{meal:(place==='spring'?5:place==='far'?4:3)+(rnd(g)<.5?1:0)-(who==='dog'?1:0)+(mate?1:0)}:k==='part'?{part:1,meal:place==='far'?1:0}:{});if(hurt){const k=mate&&rnd(g)<.5?mate:who,d=heal(g,k,-2);if(d)o.hp[k]=d;}if(roll(g,PLACES[place].map))o.map=findMap(s);if(PLACES[place].med&&roll(g,PLACES[place].med)){g.med=Math.min(9,g.med+1);o.med=1;}back={who,mate,place,kind:k,hurt,days:g.day-left,...o};}
 if(back){g.rest=back.who;g.rest2=back.mate;}
 if(back&&over(g)&&back.who!=='dog')g.hp[back.who]=1;/* 마지막으로 서 있던 식구는 돌아오자마자 쓰러지지 않는다 */
 const gift=back?null:helper(g);return{back,gift,sick,shock:back||gift||sick.caught?null:shock(g)};/* 식구가 돌아온 아침에는 그 이야기만 한다 */
}
/** 탈출: 재료 셋이면 떠날 수 있다. 식구가 하나라도 나가 있으면 떠나지 않는다. */
const canGo=g=>g.phase==='day'&&count(g)>=NEED&&!g.out;
const goOdds=g=>Math.max(10,Math.min(95,({3:50,4:70,5:90})[Math.min(5,count(g))]-10*lying(g).length-10*IDS.filter(k=>g.sick[k]&&g.hp[k]>0).length+g.ready+g.luck));
function launch(s){
 const g=s.run;if(!g||!canGo(g))return null;const p=goOdds(g),win=roll(g,p);g.tries++;
 if(win){findMap(s);finish(s,'saved','');return{win,p};}
 const o=apply(g,{part:-2,all:-1});g.ready=0;g.phase='dawn';o.win=false;o.p=p;if(over(g))finish(s,'down','뒤집힌 뗏목에서 겨우 헤어 나왔지만 모두 쓰러졌어요.');return o;
}
/** 등대가 돌면 SOS를 보낼 수 있다. 나가 있는 식구가 있으면 기다린다. */
const canSOS=g=>g.phase==='day'&&g.lamp>=STEPS.length&&!g.out;
function rescue(s){const g=s.run;if(!g||!canSOS(g))return false;g.how='sos';findMap(s);finish(s,'saved','');return true;}
/** 라디오 퀴즈: 하루 한 번. 맞히면 그날 밤 도전과 탈출의 성공 확률이 20 오른다. */
function radioCall(s,ok){const g=s.run;if(!g||!g.quiz||!['day','night'].includes(g.phase))return false;g.quiz=0;if(ok)g.luck=20;return true;}
const starsOf=g=>g.end!=='saved'?0:1+(lying(g).length?0:1)+(g.day<=7?1:0);
function finish(s,end,why){const g=s.run;g.end=end;g.why=why;g.phase='end';s.plays++;s.best=Math.max(s.best,g.day);if(end==='saved'){s.wins++;s.fast=s.fast?Math.min(s.fast,g.day):g.day;s.stars=Math.max(s.stars,starsOf(g));}}
function close(s){if(!s.run||s.run.phase!=='end')return false;s.run=null;return true;}
function cleanSave(o){
 const s=fresh();if(!o||typeof o!=='object'||Array.isArray(o)||o.v!==2)return s;
 const int=(v,m)=>typeof v==='number'&&isFinite(v)&&v>0?Math.min(Math.floor(v),m):0,one=(v,ok,d)=>ok.includes(v)?v:d,some=(v,ok,n)=>Array.isArray(v)?[...new Set(v.filter(x=>ok.includes(x)))].slice(-n):[];
 for(const k of['plays','wins'])s[k]=int(o[k],99999);s.best=int(o.best,LAST);s.fast=int(o.fast,LAST);s.stars=int(o.stars,3);s.told=o.told?1:0;s.map=some(o.map,MAPS.map((_,i)=>i),6);s.sound=o.sound!==false;s.seen=some(o.seen,EIDS,12);s.asked=Array.isArray(o.asked)?o.asked.filter(Number.isInteger).slice(-60):[];
 const r=o.run;if(!r||typeof r!=='object'||typeof r.rng!=='number'||!r.hp||typeof r.hp!=='object'||!['day','night','dawn','end'].includes(r.phase))return s;
 const end=one(r.end,['saved','storm','down'],''),ev=one(r.ev,EIDS,''),who=one(r.who,IDS,'me');if((r.phase==='night'&&!ev)||(r.phase==='end'&&!end))return s;
 const g={rng:r.rng|0,day:Math.max(1,int(r.day,LAST)),meal:int(r.meal,MAX),hp:{},parts:some(r.parts,PIDS,5),out:null,ev,who,sky:one(r.sky,Object.keys(SKY),'calm'),next:one(r.next,FOLLOW,''),used:some(r.used,EIDS,30),luck:r.luck?20:0,ready:int(r.ready,60),quiz:r.quiz?1:0,qid:int(r.qid,9999999),phase:r.phase,end:r.phase==='end'?end:'',why:typeof r.why==='string'?r.why.slice(0,80):'',tries:int(r.tries,99),found:some(r.found,MAPS.map((_,i)=>i),6),lamp:int(r.lamp,STEPS.length),how:r.how==='sos'?'sos':'',rest:one(r.rest,IDS,''),rest2:one(r.rest2,IDS,''),gift:int(r.gift,GIFTS),sick:{},med:r.med===undefined?1:int(r.med,9),care:null,ill:int(r.ill,99)};
 for(const k of IDS){g.hp[k]=int(r.hp[k],HP);if(r.sick&&int(r.sick[k],9))g.sick[k]=int(r.sick[k],9);}if(r.care&&Object.hasOwn(WHO,r.care.who)&&g.sick[r.care.who]&&Object.hasOwn(WHO,r.care.who)&&['med','nurse'].includes(r.care.how))g.care={who:r.care.who,how:r.care.how};const t=r.out;if(t&&typeof t==='object'&&WHO[t.who]&&Object.hasOwn(WHO,t.who)&&Object.hasOwn(PLACES,t.place)){const left=Math.min(g.day,Math.max(1,int(t.left,LAST)));g.out={who:t.who,mate:['dad','mom'].includes(t.who)&&IDS.includes(t.mate)&&t.mate!==t.who?t.mate:'',place:t.place,left,back:Math.max(left+1,Math.min(left+3,int(t.back,LAST+3))),p:int(t.p,95)};}
 if(g.out&&g.out.place==='light'&&(g.out.who==='dog'||g.out.mate==='dog'||g.lamp>=STEPS.length))g.out=null;
 if(over(g)&&g.phase!=='end')return s;s.run=g;return s;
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
 const master=G(0),pad=G(.5),sea=G(.12),wind=G(0),bell=G(.25);
 /* 1/1 교수님: "음악이 안 나오네", "미스테리한 게 좀 적어". 작은 스피커에서도 들리도록 가운데 음을 더하고 전체를 키웠다. 갑자기 커지지 않게 눌러 준다. */
 if(ac.createDynamicsCompressor){const cp=ac.createDynamicsCompressor();cp.threshold.value=-16;cp.knee.value=12;cp.ratio.value=5;cp.attack.value=.02;cp.release.value=.4;master.connect(cp).connect(dest);}else master.connect(dest);
 // 낮게 깔리는 음: 라와 미, 아주 조금 어긋난 라가 천천히 울렁인다
 const low=ac.createBiquadFilter();low.type='lowpass';low.frequency.value=420;pad.connect(low).connect(master);
 for(const[f,v,type]of[[110,.16,'triangle'],[110.7,.13,'triangle'],[164.81,.07,'sine'],[55,.12,'sine'],[220,.11,'triangle'],[220.9,.07,'triangle'],[261.63,.05,'sine'],[329.63,.045,'sine']]){const g=G(v);O(type,f).connect(g).connect(pad);}
 const slow=G(.12);O('sine',.07).connect(slow).connect(pad.gain);
 // 파도와 바람: 잡음 하나를 다르게 거른다
 const n=ac.sampleRate*4,buf=ac.createBuffer(1,n,ac.sampleRate),d=buf.getChannelData(0);let b=0,seed=7;for(let i=0;i<n;i++){seed=(seed*16807)%2147483647;b=(b+.02*(seed/1073741823.5-1))/1.02;d[i]=b*3.2;}for(let i=0;i<4000;i++){const k=i/4000;d[i]=d[i]*k+d[n-4000+i]*(1-k);}
 const src=ac.createBufferSource();src.buffer=buf;src.loop=true;src.loopEnd=(n-4000)/ac.sampleRate;src.start();
 const lp=ac.createBiquadFilter();lp.type='lowpass';lp.frequency.value=520;src.connect(lp).connect(sea).connect(master);const swell=G(.07);O('sine',.11).connect(swell).connect(sea.gain);
 // 빗소리: 쉬이 하고 내리는 높은 잡음. 비가 굵을수록 커진다
 const rn=ac.sampleRate*3,rb=ac.createBuffer(1,rn,ac.sampleRate),rd=rb.getChannelData(0);for(let i=0;i<rn;i++){seed=(seed*16807)%2147483647;rd[i]=(seed/1073741823.5-1)*(seed%997<3?1:.34);}const rs=ac.createBufferSource(),rain=G(0),hp=ac.createBiquadFilter(),top=ac.createBiquadFilter();rs.buffer=rb;rs.loop=true;rs.start();hp.type='highpass';hp.frequency.value=900;top.type='lowpass';top.frequency.value=6200;rs.connect(hp).connect(top).connect(rain).connect(master);
 const bp=ac.createBiquadFilter();bp.type='bandpass';bp.frequency.value=640;bp.Q.value=3;src.connect(bp).connect(wind).connect(master);const sweep=G(190);O('sine',.17).connect(sweep).connect(bp.frequency);
 // 드문드문 떠오르는 음과 긴 메아리
 const echo=ac.createDelay(1.5),fb=G(.46),wet=G(.5);echo.delayTime.value=.78;bell.connect(master);bell.connect(echo);echo.connect(fb).connect(echo);echo.connect(wet).connect(master);
 const t0=ac.currentTime+1;let i=0;
 const note=(f,t,k=1)=>{for(const[m,v]of[[1,.3*k],[2.005,.07*k],[3.01,.018*k]]){const o=ac.createOscillator(),g=ac.createGain();o.type='sine';o.frequency.value=f*m;g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(v,t+.5);g.gain.exponentialRampToValueAtTime(.0001,t+4.4);o.connect(g).connect(bell);o.start(t);o.stop(t+4.5);}};
 // 멀리서 부르는 듯한 소리: 천천히 미끄러지며 떨리는 가는 음. 한 바퀴(32초)에 두 번, 메아리 속으로 사라진다
 const call=(a,b,t)=>{const o=ac.createOscillator(),v=ac.createOscillator(),vg=ac.createGain(),g=ac.createGain();o.type='sine';v.frequency.value=4.6;vg.gain.setValueAtTime(0,t);vg.gain.linearRampToValueAtTime(5,t+2);v.connect(vg).connect(o.frequency);o.frequency.setValueAtTime(a,t);o.frequency.setValueAtTime(a,t+1.4);o.frequency.exponentialRampToValueAtTime(b,t+3.6);g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(.17,t+1.5);g.gain.linearRampToValueAtTime(.1,t+3.4);g.gain.exponentialRampToValueAtTime(.0001,t+5.6);o.connect(g).connect(bell);for(const x of[o,v]){x.start(t);x.stop(t+5.7);}};
 /* 모닥불(1/2 교수님: "장작 타는 소리는 만들어서", "ASMR 같은 느낌도 나게"): 낮게 웅웅대는 불길, 사각거리는 잔불, 왼쪽 오른쪽에서 톡톡 튀는 장작. 열넷 초를 그 자리에서 만들어 되풀이한다. 받아 오는 파일 없음 */
 const fire=G(0);{const sr=ac.sampleRate,N=sr*14|0,fb_=ac.createBuffer(2,N,sr),ch=[fb_.getChannelData(0),fb_.getChannelData(1)];let sd=4242;const R=()=>{sd=(sd*16807)%2147483647;return sd/2147483647;},T2=Math.PI*2;
  for(const x of ch){let a=0,h=0,p=0;for(let j=0;j<N;j++){const w=R()*2-1,u=j/N*T2;a+=.012*(w-a);h+=.35*(w-h);const hi=w-h;p=p*.78+hi*.22;x[j]=a*1.0*(.75+.25*Math.sin(u*5+1)*Math.sin(u*3))+p*.016*(.6+.4*Math.sin(u*7));}}
  const snap=(at,amp,f,d,pan)=>{const n=Math.min(N,d*6*sr|0),w=T2*f/sr;let y1=0,y2=0;const q=Math.exp(-1/(d*sr)),k=2*q*Math.cos(w);for(let j=0;j<n;j++){const e=j<d*sr*.6?(R()*2-1)*Math.exp(-j/(d*sr*.25)):0,y=e+k*y1-q*q*y2;y2=y1;y1=y;const v=(y*.16+e*.55)*amp,i2=(at+j)%N;ch[0][i2]+=v*(1-pan);ch[1][i2]+=v*pan;}};
  /* 잔불은 쉼 없이 사각사각, 장작은 1초에 한두 번 톡, 가끔 딱 하고 터지며 부스러기가 흩어진다 */
  for(let s0=0;s0<14;s0+=.015+R()*R()*.16)snap(s0*sr|0,.05+R()*R()*.2,1800+R()*4200,.0006+R()*.0016,.1+R()*.8);
  for(let s0=.2;s0<14;s0+=.25+R()*.85)snap(s0*sr|0,.22+R()*.3,900+R()*1900,.002+R()*.003,.15+R()*.7);
  for(let s0=.9;s0<13.6;s0+=1.3+R()*2.2){const at=s0*sr|0,pan=.2+R()*.6;snap(at,.6+R()*.3,620+R()*700,.005+R()*.004,pan);snap(at,.35,240+R()*120,.011,pan);const m=5+(R()*9|0);for(let q=0;q<m;q++)snap(at+((.015+R()*R()*.4)*sr|0),.08+R()*.2,2000+R()*3800,.0008+R()*.0018,pan*.6+R()*.4);}
  for(const x of ch)for(let j=0;j<N;j++)x[j]=.42*Math.tanh(x[j]*1.5);/* 튀는 소리가 귀를 찌르지 않게 둥글린다 */
  const q=ac.createBufferSource();q.buffer=fb_;q.loop=true;q.start();q.connect(fire).connect(master);}
 return{count:()=>i,
  /** 다음 음을 미리 걸어 둔다. */
  tick(until){for(;;){const t=t0+Math.floor(i/TUNE.length)*TUNE_LEN+TUNE[i%TUNE.length][1];if(t>until)return;if(t>=ac.currentTime){note(TUNE[i%TUNE.length][0],t);note(TUNE[i%TUNE.length][0]*2,t+1.6,.4);/* 한 옥타브 위에서 작게 되받는 소리 */if(i%8===3)call(622.25,440,t+1.6);if(i%8===7)call(466.16,554.37,t+1.6);}i++;}},
  /** deep 0(낮)~1(밤), gale 0~1(바람), on 소리 켜짐, wet_ 0~1(비) */
  set(deep,gale,on,wet_){const t=ac.currentTime,to=(p,v,k)=>p.setTargetAtTime(v,t,k);to(master.gain,on?.95+.1*deep:0,on?1.2:.12);to(pad.gain,.5+.4*deep,1.5);to(bell.gain,.34+.2*deep,1.5);to(fire.gain,(.7+.3*deep)*(1-.45*(wet_||0))*(1-.3*gale),1);to(wind.gain,.05+2.3*gale,.8);to(rain.gain,.62*(wet_||0),.8);to(low.frequency,1150-350*deep,1.5);}};
}
/* ───────── 화면 ───────── */
const TIMES=['day','dusk','night'],IW=780,IH=1688,BAND=[743,472];/* 식구·뗏목 그림은 전체 그림의 743부터 472줄만 잘라 둔 것 */
const WIDE={w:940,h:1180,x:.5,y:.61},FIRE=[370,1078];
// 집에 있는 식구와 모은 재료만 보인다. 좌표는 780×1688 그림 기준.
const SPOT={
 dad:[[150,950],[175,934],[204,948],[207,985],[211,1020],[219,1113],[190,1123],[160,1123],[101,1115],[137,1012],[139,992],[147,985]],
 me:[[257,1012],[280,995],[302,1010],[305,1050],[315,1129],[270,1139],[225,1133],[248,1050],[255,1032]],
 dog:[[419,1032],[436,1011],[470,1013],[487,1034],[494,1054],[530,1054],[547,1066],[560,1050],[548,1022],[558,1009],[575,1016],[581,1045],[568,1078],[569,1140],[540,1150],[462,1147],[450,1090],[424,1089],[417,1050]],
 mom:[[613,966],[640,948],[667,962],[669,995],[675,1020],[705,1118],[660,1129],[599,1119],[603,1020],[609,1000]],
 hull:[[448,1028],[500,1010],[540,994],[600,985],[680,998],[780,988],[780,1086],[700,1079],[448,1067]],
 sail:[[603,814],[638,790],[736,794],[754,981],[657,986],[656,1012],[638,1014],[638,992],[603,992]]
};
const INTRO=['솔이네 가족은 삽살개 보리와 함께\n배를 타고 독도로 가고 있었어요.','갑자기 하늘이 새까매졌어요.\n산더미 같은 파도가 배를 삼켰어요.','…눈을 떠 보니 동도 바닷가.\n배는 산산조각이 났어요.','지지직… 부서진 라디오에서 소리가 났어요.\n“열흘 뒤 큰 태풍이 옵니다.\n배는 모두 항구로 돌아갔습니다.”','구하러 올 배가 없어요.\n태풍이 오기 전에, 모두 함께 나가야 해요.'];
/* 지도에 적는 이름, 월드에서의 자리(%), 이름표를 놓는 자리(%). */
/* 등대 길이 지도에서 지나는 자리(%): 출발, 서도 주민숙소 앞, 발전기(상상으로 둔 자리), 동도, 등대 */
const ROUTE=[[60.3,71],[51.5,59],[40.5,50],[61.5,58],[70.5,56]];
const MARKS=[['탕건봉', 36.8, 19.5, '', 47, 8], ['물골', 34.3, 41.5, '', 22, 12], ['서도 대한봉', 35.6, 42.2, '', 12, 24], ['보찰바위', 9.8, 79, '', 11, 89], ['코끼리바위', 39.2, 67.6, '', 25, 81], ['큰가제바위 ↑', 30, 1.5, '', 31, 7], ['삼형제굴바위', 57.7, 37.4, '', 74, 20], ['촛대바위', 54.1, 55.7, '', 62, 44], ['등대', 69.1, 60.1, '', 68, 33], ['독립문바위', 95.1, 64.6, '', 91, 48], ['천장굴', 73.6, 70.3, '', 80, 89], ['독도경비대', 71.5, 74, '', 91, 79], ['주민숙소 Lv10', 48.9, 52.5, 'go', 34, 91], ['선착장', 57.2, 70.5, 'go', 66, 90], ['정상 캠핑 Lv20', 80.2, 52.6, 'go', 82, 34]];
function boot(){
 const $=id=>document.getElementById(id),cv=$('scene');if(!cv)return;const c=cv.getContext('2d');
 /* 움직이는 배경: 그림이 먼저 뜨고, 3D가 준비되면 바꾼다. 주소 끝에 ?3d=0 이면 그림만, ?3d=1 이면 느린 기기에서도 3D */
 const cv3=$('scene3d'),q3=new URLSearchParams(location.search).get('3d');let three=null,tried3=!cv3||q3==='0',live3=false,tipAt=0,turned=false,sealDay=0;
 if(cv3&&q3!=='0'){const add=(src,sri)=>new Promise((ok,no)=>{const e=document.createElement('script');e.src=src;if(sri)e.integrity=sri;e.onload=ok;e.onerror=no;document.head.appendChild(e);});
  const go=()=>add('./assets/vendor/three-0.160.0.min.js','sha384-qOkzR5Ke/XkQxuGVJ9hpFEpDlcoLtWwVYhnJf06cLIZa2vaIptSqaubivErzmD5O').then(()=>add('./camp/world3d.js')).then(()=>add('./camp/flag.js')).then(()=>add('./camp/captain.js')).then(()=>add('./assets/survival3d.js')).then(()=>{three=window.DokdoSurvival3D.start(cv3,{base:'./camp/',force:q3==='1'});tried3=true;}).catch(()=>{three=null;tried3=true;});
  if(document.readyState==='complete')setTimeout(go,300);else addEventListener('load',()=>setTimeout(go,300),{once:true});}
 {const pts=new Map();let gap=0;const drop=e=>{if(!pts.delete(e.pointerId))return;gap=0;if(!pts.size&&three)three.hold(false);};
  cv.addEventListener('pointerdown',e=>{if(!live3||!three)return;pts.set(e.pointerId,[e.clientX,e.clientY]);gap=0;try{cv.setPointerCapture(e.pointerId);}catch(x){}three.hold(true);});
  cv.addEventListener('pointermove',e=>{const p=pts.get(e.pointerId);if(!p||!live3||!three)return;const dx=e.clientX-p[0],dy=e.clientY-p[1];p[0]=e.clientX;p[1]=e.clientY;
   if(pts.size===1){three.turn(-dx/Math.max(200,cv.clientWidth)*3.4,-dy/Math.max(200,cv.clientHeight)*1.6);/* 아래로 밀면 하늘, 위로 밀면 위에서 내려다본다 */if(Math.abs(dx)+Math.abs(dy)>2)turned=true;}
   else if(pts.size===2){const[a,b]=[...pts.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]);if(gap>0&&d>0){three.zoom(gap/d);turned=true;}gap=d;}});
  cv.addEventListener('pointerup',drop);cv.addEventListener('pointercancel',drop);
  cv.addEventListener('wheel',e=>{if(!live3||!three)return;e.preventDefault();three.zoom(Math.exp(Math.max(-60,Math.min(60,e.deltaY))*.004));turned=true;},{passive:false});}
 const coarse=matchMedia('(pointer: coarse)').matches,calm=matchMedia('(prefers-reduced-motion: reduce)').matches,mark=ms=>window.DokdoTapGuard&&window.DokdoTapGuard.mark(ms),newSeed=()=>(Math.random()*2**32)|0;
 const read=()=>{try{const v=localStorage.getItem(KEY);return v?JSON.parse(v):null;}catch(e){return null;}};
 let raw=read(),begun=!!(raw&&raw.v===2),s=cleanSave(raw),view='title',vw=0,vh=0,raf=0,clock=0,storm=0,wetness=0,flash=0,tense=0,jolt=0,glow=0,bolt=0,boltAt=0,beam=0,data=null,pops=[],deck=null,give=new Set(),send=null,quick=1,soft=0;
 const keep=()=>{begun=true;try{localStorage.setItem(KEY,JSON.stringify(s));}catch(e){}};
 const img={};const load=n=>{const i=new Image();i.decoding='async';i.src='./assets/survival/'+n+'.webp';img[n]=i;i.onload=()=>{if(!raf)draw(0);};};for(const t of TIMES)for(const k of['cove-','crew-','raft-','far-'])load(k+t);
 /* ── 소리 ── */
 let ac=null,mus=null,musAt=0,beatAt=0;
 const wake=()=>{if(!ac){const A=window.AudioContext||window.webkitAudioContext;if(A)try{ac=new A();}catch(e){}}if(s.sound&&window.DokdoLoud)window.DokdoLoud();if(ac&&ac.state!=='running')ac.resume().catch(()=>{});if(ac&&!mus)try{mus=makeMusic(ac,ac.destination);}catch(e){}};
 const music=n=>{if(!mus||n-musAt<300)return;musAt=n;mus.set(Math.max(0,Math.min(1,(clock-.2)/1.6)),storm,s.sound,wetness);mus.tick(ac.currentTime+1.5);};
 const tone=(f,d,v,type,to,at)=>{if(!s.sound||!ac)return;const o=ac.createOscillator(),g=ac.createGain(),t=ac.currentTime+(at||0);o.type=type||'triangle';o.frequency.setValueAtTime(f,t);if(to)o.frequency.exponentialRampToValueAtTime(to,t+d);g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(v,t+.01);g.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(g).connect(ac.destination);o.start(t);o.stop(t+d+.02);};
 const run=(a,gap)=>a.forEach((f,i)=>tone(f,.22,.06,'triangle',0,i*(gap||.08)));
 const SFX={good:()=>run([523,659,784]),big:()=>run([392,523,659,784,1047],.1),none:()=>tone(220,.25,.04,'sine',170),bad:()=>{tone(130,.6,.16,'sawtooth',45);tone(70,.5,.2,'sine',40);},dawn:()=>run([392,494,587,784],.14),tick:()=>tone(900,.03,.022,'square'),step:()=>{for(let i=0;i<5;i++)tone(90,.09,.13,'sine',55,i*.42);},bark:()=>{for(const t of[0,.28])tone(420,.12,.09,'sawtooth',190,t);},cough:()=>{for(const t of[0,.3,.85])tone(240,.13,.1,'sawtooth',110,t);},crash:()=>{tone(90,.7,.3,'sawtooth',32);tone(52,1.1,.34,'sine',26,.05);}};
 const beat=()=>{tone(62,.16,.24,'sine',42);tone(54,.18,.17,'sine',38,.2);};/* 쿵쿵, 심장 소리 */
 const danger=()=>{const g=s.run;return!!g&&view==='play'&&g.phase!=='end'&&(g.day>=LAST-1||IDS.some(k=>g.hp[k]<=1));};
 function bank(){if(data||bank.on)return;bank.on=true;const e=document.createElement('script');e.src='./assets/course-data.js';e.onload=()=>{data=window.DokdoCourseData||null;};e.onerror=()=>{bank.on=false;e.remove();};document.head.append(e);}
 const el=(t,k,x)=>{const e=document.createElement(t);if(k)e.className=k;if(x!=null)e.textContent=x;return e;},btn=(k,x,fn)=>{const b=el('button',k,x);b.type='button';b.onclick=fn;return b;};
 /* ── 그림 ── */
 /* 급한 밤: 막대가 다 줄기 전에 고른다. 퀴즈를 푸는 동안과 화면을 떠난 동안은 멈춘다 */
 let hurry=null,old=null;const late=()=>{const x=hesitate(s);hurry=null;if(!x)return;keep();SFX.crash();jolt=1;pop(x);if(s.run.phase==='end'){hush(x.text,ending);return;}scene(x.text,'bad');};
 const OMEN={calm:'바다가 잔잔해요. 오늘 밤은 조용할 것 같아요.',rain:'먼 하늘이 시커멓게 내려앉아요. 밤에 비가 오겠어요.',wind:'물결 끝이 하얗게 부서져요. 바람이 심상치 않아요.',storm:'물새가 한 마리도 보이지 않아요. 무언가 다가오고 있어요…'};
 let sea=0,forceSea=null,quiet=null,rolling=false;/* sea 1: 뗏목으로 바다에 나간 장면 */
 function want(){const g=s.run;if(view==='title')return 1.35;if(view==='tale'||view==='sos'||(quiet&&g&&g.how==='sos'))return 2;if(sea>.5||forceSea)return 1.1;if(!g)return 1.35;if(g.phase==='end')return g.end==='saved'?0:2;return g.phase==='day'?(quiet?1.6:.05):1.9;}
 function size(){const r=cv.getBoundingClientRect(),d=Math.min(2,window.devicePixelRatio||1);if(!r.width)return;vw=r.width;vh=r.height;cv.width=Math.round(vw*d);cv.height=Math.round(vh*d);c.setTransform(d,0,0,d,0,0);draw(performance.now()/1000);}
 function draw(t){
  if(!vw)return;const g=s.run,rough=storm,side=cv.parentElement.clientWidth-vw>40,play=view==='play'||view==='sos',top=!side&&play&&!quiet?$('hud').offsetHeight:0,free=side||!play||quiet?vh:view==='sos'?$('sos').offsetTop:$('panel').offsetTop;
  // 모닥불 둘레(890~1150)를 가리는 것 없는 칸(top~free) 한가운데에 둔다.
  const k=Math.max(vw/IW,vh/IH),title=view==='title'&&!side?vh*.3:0,mid=title||(play?Math.min((top+free)/2,free-135*k):vh*.5);
  /* 월드의 선착장을 움직이는 3D로 그린다. 켤 수 없으면 아래 그림으로 그린다. */
  const live=three&&three.ready&&three.frame({w:vw,h:vh,t,calm,clock,rough,wet:wetness,tense,jolt,beam,view,mid,far:Math.max(sea,view==='title'||view==='tale'?.3:0),lamp:g?g.lamp:0,seal:!!g&&sealDay===g.day&&g.phase==='day',parts:g?g.parts:['log','rope','sail'],home:['dad','mom','me','dog'].filter(id=>!g||home(g,id)),down:g?['dad','mom','me','dog'].filter(id=>g.hp[id]<1||g.sick[id]):[],sick:g?IDS.filter(id=>g.sick[id]):[],ev:g&&g.phase==='night'?g.ev:''});
  if(cv3.hidden===!!live){cv3.hidden=!live;live3=!!live;cv.style.touchAction=live?'none':'';cv.style.cursor=live?'grab':'';}
  if(live&&play&&!tipAt)tipAt=t;
  if(live){c.clearRect(0,0,vw,vh);deck={top:mid-vh*.1,bottom:mid+vh*.08,free,hud:top,live:1};}else{
  c.fillStyle='#12202b';c.fillRect(0,0,vw,vh);c.save();
  let ox=Math.min(0,Math.max(vw-IW*k,vw/2-395*k)),oy=Math.min(0,Math.max((side||!play||quiet?vh:Math.min(vh,free+24))-IH*k,mid-1020*k));deck={top:oy+930*k,bottom:oy+1150*k,free,hud:top};
  // 바람이 세면 화면이 크게 흔들린다. 숨죽이는 순간에는 모닥불 쪽으로 다가간다.
  const px=vw/2,py=oy+1020*k;c.translate(px,py);if(jolt>0&&!calm)c.translate(Math.sin(t*71)*jolt*jolt*22,Math.cos(t*83)*jolt*jolt*18);if(!calm){const e=Math.min(vw,vh)/500;c.translate((Math.sin(t*.11)*6+Math.sin(t*.37)*2+rough*(Math.sin(t*5.3)*3.2+Math.sin(t*8.1+1)*2.4+Math.sin(t*1.4)*9))*e,(Math.sin(t*.43)*2.5+rough*(Math.sin(t*6.7)*2.8+Math.sin(t*1.9)*5))*e);c.rotate(Math.sin(t*.31)*.003+rough*(Math.sin(t*1.6)*.014+Math.sin(t*4.4)*.005));}const z=1.05+(calm?0:Math.sin(t*.083)*.012)+rough*.05+tense*.16;c.scale(z,z);c.translate(-px,-py);c.translate(ox,oy);c.scale(k,k);
  const a=Math.min(1,Math.floor(clock)),f=Math.max(0,Math.min(1,clock-a));
  const pair=(name,x,y,w,h)=>{const p=img[name+TIMES[a]],q=img[name+TIMES[a+1]];if(p&&p.naturalWidth)c.drawImage(p,x,y,w,h);if(f>0&&q&&q.naturalWidth){c.globalAlpha=f;c.drawImage(q,x,y,w,h);c.globalAlpha=1;}};
  pair('cove-',0,0,IW,IH);
  // 앞쪽 바다를 가는 띠로 나누어 물결처럼 옆으로 흔든다.
  if(!calm)for(let y=1385;y<IH&&oy+y*k<vh+40;y+=6){const m=Math.min(1,(y-1385)/120),dx=(Math.sin(y*.045-t*1.15)*5+Math.sin(y*.021+t*.7)*4)*m*(1+rough*2);const strip=(p,al)=>{if(!p||!p.naturalWidth)return;c.globalAlpha=al;c.drawImage(p,0,y,IW,7,dx-10*m,y,IW+20*m,7);c.globalAlpha=1;};strip(img['cove-'+TIMES[a]],1);if(f>0)strip(img['cove-'+TIMES[a+1]],f);}
  const put=(name,id)=>{c.save();c.beginPath();SPOT[id].forEach((p,i)=>i?c.lineTo(p[0],p[1]):c.moveTo(p[0],p[1]));c.clip();pair(name,0,BAND[0],IW,BAND[1]);c.restore();},own=g?g.parts:[];
  if(view!=='tale'){if(own.includes('log')||own.length>1)put('raft-','hull');if(own.includes('sail'))put('raft-','sail');}
  for(const id of['dad','mom','me','dog'])if(!g||home(g,id))put('crew-',id);
  const dark=Math.max(0,clock-.4)/1.6,R=(190+rough*30)*(1+(calm?0:Math.sin(t*9)*.05+Math.sin(t*21)*.04+rough*Math.sin(t*33)*.08)),w=c.createRadialGradient(FIRE[0],FIRE[1],4,FIRE[0],FIRE[1],R);w.addColorStop(0,'rgba(255,190,90,'+(.1+.36*dark).toFixed(3)+')');w.addColorStop(1,'rgba(255,150,50,0)');c.fillStyle=w;c.fillRect(FIRE[0]-R,FIRE[1]-R,R*2,R*2);
  if(!calm)for(let i=0;i<9;i++){const q=(t*(.24+i*.013)+i*.37)%1,x=FIRE[0]+Math.sin(t*1.3+i*2)*12+rough*q*190+(i%3-1)*9,y=FIRE[1]-20-q*190;c.fillStyle='rgba(255,180,80,'+((1-q)*(.35+.5*dark)).toFixed(3)+')';c.fillRect(x,y,2.6,2.6);}
  // 등대가 살아나면 절벽 위에서 불빛이 돈다. SOS를 보낼 때는 누르는 만큼 번쩍인다.
  if(g&&g.lamp>=STEPS.length&&(dark>.1||view==='sos')){const A=view==='sos'?1.95:calm?2.2:1.57+Math.sin(t*.55)*1.15,al=view==='sos'?Math.min(1,beam)*.75:.3*dark,X=640,Y=150;c.save();c.translate(X,Y);c.rotate(A);const q=c.createLinearGradient(0,0,1500,0);q.addColorStop(0,'rgba(255,246,200,'+al.toFixed(3)+')');q.addColorStop(1,'rgba(255,246,200,0)');c.fillStyle=q;c.beginPath();c.moveTo(0,-5);c.lineTo(1500,-190);c.lineTo(1500,190);c.lineTo(0,5);c.fill();c.restore();const r=c.createRadialGradient(X,Y,0,X,Y,90);r.addColorStop(0,'rgba(255,250,220,'+Math.min(1,al*1.6).toFixed(3)+')');r.addColorStop(1,'rgba(255,250,220,0)');c.fillStyle=r;c.fillRect(X-90,Y-90,180,180);}
  c.restore();
  if(sea>.01){const F=WIDE,kk=Math.max(vw/F.w,vh/F.h)*(1.14+tense*.35+rough*.06),sx=calm?0:Math.sin(t*.9)*vw*.012*(1+rough*2),sy=calm?0:Math.sin(t*1.3)*vh*.012*(1+rough*2),my=vh*.5,fx=Math.min(0,Math.max(vw-F.w*kk,vw/2-F.w*F.x*kk+sx)),fy=Math.min(0,Math.max(vh-F.h*kk,my-F.h*F.y*kk+sy));const one=(n,al)=>{const p=img['far-'+n];if(p&&p.naturalWidth){c.globalAlpha=al*sea;c.drawImage(p,fx,fy,F.w*kk,F.h*kk);}};one(TIMES[a],1);if(f>0)one(TIMES[a+1],f);c.globalAlpha=1;}
  if(rough>.02){c.fillStyle='rgba(14,22,32,'+(.22*rough).toFixed(3)+')';c.fillRect(0,0,vw,vh);}
  }
  if(!calm&&rough>.02)for(let i=0;i<9;i++){const y=vh*(.08+((i*37)%80)/100),x=((i*260+t*(200+rough*900+i*40))%(vw+700))-400,q=c.createLinearGradient(x,0,x+340,0);q.addColorStop(0,'rgba(220,232,240,0)');q.addColorStop(.5,'rgba(220,232,240,'+(.16*rough)+')');q.addColorStop(1,'rgba(220,232,240,0)');c.fillStyle=q;c.fillRect(x,y,340,2+i%3);}
  if(wetness>.02){c.strokeStyle='rgba(200,222,240,'+(.42*wetness).toFixed(3)+')';c.lineWidth=1.4;c.beginPath();const sl=3+rough*13;for(let i=0;i<150;i++){const h=n=>{const q=Math.sin(i*n)*43758.5;return q-Math.floor(q);},x=(h(12.9898)*(vw+80)+(calm?0:t*(60+rough*420)))%(vw+80)-40,y=(h(78.233)*(vh+40)+(calm?0:t*(720+i%7*55)))%(vh+40)-20;c.moveTo(x,y);c.lineTo(x-sl,y+20);}c.stroke();}
  if(bolt>0){const q=bolt>.75||bolt<.55?bolt:.25;c.fillStyle='rgba(214,228,255,'+(.5*q).toFixed(3)+')';c.fillRect(0,0,vw,vh);}
  const low=danger()&&!quiet,V=Math.max(tense,low?.55+(calm?0:.2*Math.sin(t*3.4)):0);if(V>.02){const q=c.createRadialGradient(vw/2,vh*.5,Math.min(vw,vh)*.28,vw/2,vh*.5,Math.max(vw,vh)*.72);q.addColorStop(0,'rgba(10,6,6,0)');q.addColorStop(1,'rgba('+(low?60:10)+',6,8,'+(.78*V).toFixed(3)+')');c.fillStyle=q;c.fillRect(0,0,vw,vh);}
  if(glow>0){const R=Math.max(vw,vh)*(1.3-glow*.7),q=c.createRadialGradient(vw/2,vh*.5,0,vw/2,vh*.5,R);q.addColorStop(0,'rgba(255,246,196,'+(.85*glow).toFixed(3)+')');q.addColorStop(1,'rgba(182,216,12,0)');c.fillStyle=q;c.fillRect(0,0,vw,vh);}
  if(flash>0){c.fillStyle='rgba(190,40,20,'+(flash*.34).toFixed(3)+')';c.fillRect(0,0,vw,vh);}
  if(live&&!turned&&play&&tipAt&&t-tipAt<9){const tx=coarse?'👆 밀면 둘러보고, 두 손가락으로 벌리면 가까이 보여요':'🖱️ 끌면 둘러보고, 휠을 굴리면 가까이 보여요',al=Math.min(1,(t-tipAt)*2,(9-(t-tipAt))*1.2);c.font='700 14px Gmarket,sans-serif';c.textAlign='center';const tw=Math.min(vw-24,c.measureText(tx).width+28),ty=Math.max(top+26,mid-vh*.2);c.globalAlpha=al*.86;c.fillStyle='#232528';c.beginPath();c.roundRect?c.roundRect(vw/2-tw/2,ty-17,tw,32,16):c.rect(vw/2-tw/2,ty-17,tw,32);c.fill();c.globalAlpha=al;c.fillStyle='#fff';c.fillText(tx,vw/2,ty+5,tw-20);c.globalAlpha=1;}
  c.font='700 21px Gmarket,sans-serif';c.textAlign='center';for(const p of pops){c.globalAlpha=Math.min(1,p.t*1.5);const y=(side?vh*.34:mid-vh*.05)-(2.2-p.t)*22-p.i*29;c.lineWidth=5;c.strokeStyle='#232528';c.strokeText(p.text,vw/2,y);c.fillStyle=p.col;c.fillText(p.text,vw/2,y);c.globalAlpha=1;}
 }
 let last=0;function loop(n){raf=0;const dt=Math.min(.05,(n-last)/1000||0),g=s.run,w=want(),on=(view==='play'||view==='ask')&&g&&g.phase!=='end',bad=on&&g.phase!=='day',k=bad||forceSea?g?g.sky:'':'';last=n;
  clock+=calm?w-clock:Math.sign(w-clock)*Math.min(Math.abs(w-clock),dt*1.3);const go=(x,y,r)=>x+(y-x)*Math.min(1,dt*r);
  storm=go(storm,view==='tale'?(tale.at===1?1:0):forceSea?.75:k==='wind'?.85:k==='storm'?1:0,2);wetness=go(wetness,view==='tale'?(tale.at===1?1:0):k==='rain'?.8:k==='storm'?1:0,2);tense=calm?0:go(tense,rolling?1:0,2.4);sea=calm?(forceSea?1:0):go(sea,forceSea?1:0,2.2);flash=Math.max(0,flash-dt*1.1);jolt=Math.max(0,jolt-dt*1.25);glow=Math.max(0,glow-dt*.95);bolt=Math.max(0,bolt-dt*1.5);beam=Math.max(0,beam-dt*2.1);
  // 번개와 천둥: 비바람 치는 밤에 드문드문. 깜빡임은 7초에 한 번을 넘지 않는다.
  if((k==='storm'||(view==='tale'&&tale.at===1))&&n>boltAt){boltAt=n+7000+Math.random()*6000;if(!calm)bolt=1;tone(74,1.9,.3,'sawtooth',28,.5);tone(41,2.6,.34,'sine',24,.6);}
  if(hurry&&view==='play'&&!rolling&&!quiet&&!document.hidden){hurry.left-=dt;hurry.bar.style.width=Math.max(0,hurry.left/hurry.max*100)+'%';hurry.bar.classList.toggle('red',hurry.left<5);if(hurry.left<=0)late();}
  if((rolling||hurry&&view==='play'||danger())&&!document.hidden&&n-beatAt>(rolling?620:hurry&&view==='play'?hurry.left<5?430:800:1150)){beatAt=n;beat();}
  for(let i=pops.length-1;i>=0;i--)if((pops[i].t-=dt)<=0)pops.splice(i,1);music(n);draw(n/1000);if(!document.hidden)raf=requestAnimationFrame(loop);}
 const go=()=>{if(!raf){last=performance.now();raf=requestAnimationFrame(loop);}};

 /* ── 화면 바꾸기 ── */
 function show(id,focus){mark(420);view=id;for(const p of['title','tale','play','ask','sos','end'])$(p).hidden=p!==id&&!((id==='ask'||id==='sos')&&p==='play');$('panel').hidden=id==='sos'||id==='ask';document.body.classList.toggle('playing',id!=='title'&&id!=='end');document.body.classList.toggle('telling',id==='tale');if($(id).scrollTop)$(id).scrollTop=0;size();const f=focus&&$(focus);if(f)f.focus({preventScroll:true});}
 const tell=t=>{$('live').textContent=t;};
 function sounds(){$('sound').textContent=s.sound?'소리 · 켜짐':'소리 · 꺼짐';$('sound').setAttribute('aria-pressed',String(s.sound));}
 function title(){$('start').textContent=s.run&&s.run.phase==='end'?'지난 결과 보기':s.run?s.run.day+'일째부터 이어서 하기':begun&&s.plays?'다시 도전하기':'이야기 시작하기';const n=$('t-now');n.hidden=!s.plays;n.textContent='도전 '+s.plays+'번 · 탈출 '+s.wins+'번'+(s.fast?' · 가장 빨리 '+s.fast+'일':'')+(s.stars?' · 별 '+s.stars+'/3':'');const m=$('t-map');m.hidden=!s.plays&&!s.map.length;m.textContent='🗺️ 지도 · '+(s.map.length>5?'완성!':s.map.length+'/6 조각');sounds();show('title');}
 function forward(){if(s.run&&s.run.phase==='end'){ending();return;}if(s.run){fresh_();show('play');scene();return;}if(!start(s,newSeed()))return;keep();fresh_();tale();}
 const fresh_=()=>{send=null;give=new Set();const g=s.run;if(g&&g.phase==='day')for(const k of homes(g).sort((a,b)=>g.hp[a]-g.hp[b]))if(give.size<g.meal)give.add(k);};/* 먹을 것이 있는 만큼, 지친 식구부터 골라 둔다. 아끼려면 눌러서 뺀다 */
 /* ── 시작하는 이야기: 한 장씩. 누르면 다음 장, 본 적이 있으면 건너뛰기가 보인다 ── */
 function tale(){let i=-1,id=0;const box=$('tale-text'),next=()=>{clearTimeout(id);i++;tale.at=i;if(i>=INTRO.length){stop();return;}box.textContent=INTRO[i];box.classList.remove('in');void box.offsetWidth;box.classList.add('in');tell(INTRO[i]);if(i===1)SFX.bad();$('tale-next').textContent=i===INTRO.length-1?'살아남기 시작':'다음';mark(500);},stop=()=>{clearTimeout(id);tale.at=-1;s.told=1;keep();show('play');SFX.dawn();scene('섬에서 맞는 첫 아침이에요. 도시락은 '+s.run.meal+'개뿐이에요.','');};show('tale');$('tale-skip').hidden=!s.told;$('tale-next').onclick=next;$('tale-skip').onclick=stop;next();$('tale-next').focus({preventScroll:true});}
 tale.at=-1;
 function pop(o){pops=[];let i=0;const add=(t,up)=>pops.push({text:t,col:up?'#d9f25a':'#ffb09a',t:2.2,i:i++});if(o.meal)add('먹을 것 '+(o.meal>0?'+':'−')+Math.abs(o.meal),o.meal>0);for(const k of o.got||[])add(PARTS[k][1]+' '+PARTS[k][0]+' 얻음!',1);for(const k of o.lost||[])add(PARTS[k][1]+' '+PARTS[k][0]+' 잃음',0);if(o.map>=0)add('🗺️ 지도 조각 찾음! '+s.map.length+'/6',1);if(o.med)add('💊 약 찾음!',1);for(const k in o.hp||{})add(WHO[k][0]+' ❤️ '+(o.hp[k]>0?'+':'−')+Math.abs(o.hp[k]),o.hp[k]>0);if((o.lost||[]).length||Object.values(o.hp||{}).some(v=>v<0))flash=1;}
 function hud(){const g=s.run,left=LAST-g.day;$('h-day').textContent=g.day+'일째';const t=$('h-storm');t.textContent=left?'🌀 태풍까지 '+left+'일':'🌀 오늘 밤 태풍!';t.classList.toggle('low',left<=2);
  const m=$('h-meal');m.replaceChildren(el('small','','먹을 것 · 약'),el('b','','🍱'+g.meal+' 💊'+g.med));m.classList.toggle('low',g.meal<3);const p=$('h-parts');p.replaceChildren(el('small','',count(g)<NEED?'⛵ 재료 '+count(g)+'/'+NEED+' · 🗼 등대 '+g.lamp+'/'+STEPS.length:'뗏목 재료 '+count(g)+'개 · 떠날 수 있어요'));const r=el('span','v-got');for(const k of PIDS){const i=el('i',g.parts.includes(k)?'on':'',PARTS[k][1]);i.title=PARTS[k][0];r.append(i);}p.append(r);p.setAttribute('aria-label','뗏목 재료 다섯 가지 가운데 '+count(g)+'가지: '+(g.parts.map(k=>PARTS[k][0]).join(', ')||'아직 없음'));}
 const sign=n=>(n>0?'+':'−')+Math.abs(n);
 function gets(g,x,bad){const a=[];if(x.part)a.push('뗏목 재료 '+sign(x.part));if(x.meal)a.push('🍱 '+sign(x.meal));if(x.all)a.push('모두 ❤️ '+sign(x.all));if(x.one)a.push(WHO[g.who][0]+' ❤️ '+sign(x.one));if(x.dog)a.push('보리 ❤️ '+sign(x.dog));if(x.ready)a.push('⛵ 뗏목 탈출 +'+x.ready+'%');if(x.map&&s.map.length<6)a.push('🗺️ 지도 조각');if(x.home&&g.out)a.push(duo(g.out.who,g.out.mate)+' 내일 도착');return a.join(' · ')||(bad?'허탕':'');}
 function bar(p){const m=el('i','v-bar');m.setAttribute('aria-hidden','true');for(let i=0;i<10;i++)m.append(el('u',i<Math.round(p/10)?'on':''));return m;}
 const act=(c,t,good,p,bad,fn)=>{const b=btn('v-btn v-act2 '+c,'',fn);b.append(el('b','',t));const q=el('div','v-l2');if(p!==null&&p<100){q.append(bar(p),el('b','v-p','성공 '+p+'%'));b.append(q);const r=el('div','v-l2');if(good)r.append(el('span','v-get',good));if(bad)r.append(el('span','v-lose','실패하면 '+bad));b.append(r);}else if(good){q.append(el('span',/^\D*−/.test(good)?'v-lose':'v-get',good));b.append(q);}return b;};
 function scene(text,cls){
  const g=s.run;if(!g)return;if(g.phase==='end'){ending();return;}hud();const st=$('story'),box=$('choices'),lines=[];box.replaceChildren();box.className='v-choices'+(g.phase==='night'?' two':'');old=hurry;hurry=null;if(text)lines.push(el('p','v-line '+(cls||''),text));$('panel').classList.remove('rolling');
  if(g.phase==='day')day(g,lines,box);else if(g.phase==='night')dusk(g,lines,box);else{$('h-act').textContent=g.day+'일째 밤';box.append(btn('v-btn lime','아침 기다리기',morning));}
  fold(g,lines);st.replaceChildren(...lines);st.scrollTop=0;tell(lines.map(x=>x.textContent).join(' '));mark(soft?40:330);size();
 }
 /* 1/1 교수님: "설명은 확장시키면 보이게". 낮에는 꼭 알아야 할 한 줄만 두고 나머지는 접는다. 날이 바뀌면 다시 접힌다. 밤에는 고르는 데 필요한 글뿐이라 접지 않는다 */
 const CALM_MORNING='무사히 아침을 맞았어요.';let openDay=0;
 function fold(g,lines){
  const b=$('more'),st=$('story');let extra=0;
  if(g.phase==='day'){const has=c=>lines.find(x=>x.classList.contains(c)),main=text0&&text0!==CALM_MORNING?has('v-line'):has('v-ask')||lines[0];for(const x of lines){const more=x!==main&&!x.classList.contains('v-keep')&&!x.classList.contains('v-warn');x.classList.toggle('v-more',more);extra+=more?1:0;}}
  const open=openDay===g.day;b.hidden=!extra;b.setAttribute('aria-expanded',String(open));b.textContent=open?'접기 ▴':'설명 보기 ▾';st.classList.toggle('open',open);
 }
 function day(g,lines,box){
  for(const k of[...give])if(!home(g,k))give.delete(k);$('h-act').textContent=g.day+'일째 낮'+(g.day>=LAST?' · 마지막 날':'');const o=g.out;
  if(o)lines.push(el('p','v-ask'+(text0?' v-opt':''),WHO[o.who][1]+(o.mate?WHO[o.mate][1]:'')+' '+duo(o.who,o.mate)+josa(duo(o.who,o.mate),'이가')+' 탐험을 떠난 지 '+(g.day-o.left)+'일째. '+(g.day-o.left>=PLACES[o.place].days[1]?'돌아올 때가 됐는데…':'아직 소식이 없어요.')));
  lines.push(el('p',(o?'v-hint':'v-ask')+(text0?' v-opt':'')+(g.meal<1?' v-keep':''),g.meal<1?'먹을 것이 하나도 없어요. 오늘은 모두 굶어요 ❤️ −1':'먹을 것을 아끼려면 얼굴을 눌러요. 굶으면 ❤️ −1'));
  if(canSOS(g)){const b=btn('v-btn lime v-sig','🗼 등대로 SOS 보내기',signal);b.dataset.sos='';box.append(b,btn('v-btn v-mapbtn','🗺️ 지도',chart));return;}
  const row=el('div','v-crew');for(const k of IDS){const away=!home(g,k),h=g.hp[k],b=btn('v-who','',()=>{if(give.has(k))give.delete(k);else if(give.size<g.meal-pack())give.add(k);else return;SFX.tick();soft=1;scene(text0,cls0);soft=0;const f=document.querySelector('[data-who='+k+']');if(f)f.focus({preventScroll:true});}),on=give.has(k);b.dataset.who=k;b.disabled=away||going(k)||(!on&&give.size>=g.meal-pack());b.setAttribute('aria-pressed',String(on));b.classList.toggle('on',on);b.classList.toggle('away',away);b.classList.toggle('low',!away&&h<=1);
   b.setAttribute('aria-label',WHO[k][0]+', '+(away?'탐험 중이에요':going(k)?'탐험을 떠날 준비를 해요':'체력 '+h+'/4, '+(g.sick[k]?'아파요, ':'')+(on?'먹어요':'안 먹어요')));const p=el('span','v-pips');for(let i=0;i<HP;i++)p.append(el('u',i<h?'on':''));b.append(el('i','',WHO[k][1]),el('b','',WHO[k][0]),p,el('small','',away?'탐험 중':going(k)?'탐험 준비':on?'🍱 먹어요':h<1?'누웠어요':'안 먹어요'));if(!away&&g.sick[k])b.append(el('em','v-ill','🤒'));row.append(b);}
  box.append(row);const r=el('div','v-row'),ill=sickOnes(g);
  if(ill.length){if(g.care)lines.push(el('p','v-hint','🤒 오늘 밤 '+WHO[g.care.who][0]+josa(WHO[g.care.who][0],'을를')+' 돌봐요. 내일 아침을 기다려요.'));else{const b=btn('v-btn sick','🤒 '+WHO[ill[0]][0]+' 돌보기',nurse);b.dataset.care='';r.append(b);}}
  if(!o&&IDS.some(k=>canSend(g,k))&&Object.keys(PLACES).some(p=>canPlace(g,p))){const b=btn('v-btn'+(send?' hot':''),send?'🔦 오늘 탐험: '+duo(send.who,send.mate)+' · '+PLACES[send.place].name+' (바꾸기)':'🔦 탐험 보내기',party);b.id='c-send';r.append(b);}
  const radio=g.quiz&&(canGo(g)||(send&&send.place==='light'&&lampOdds(g,send.mate)<95));if(radio)r.append(quizBtn());if(r.firstChild)box.append(r);
  if(canGo(g)){const p=goOdds(g),b=act('go','⛵ 뗏목 타고 탈출하기','',p,'재료 −2 · 모두 ❤️ −1',sail);b.dataset.go='';box.append(b);}else if(count(g)>=NEED&&o)lines.push(el('p','v-hint v-keep','뗏목은 준비됐어요. 하지만 '+duo(o.who,o.mate)+' 없이는 떠날 수 없어요.'));if(g.day>=LAST-1&&!canSOS(g))lines.push(el('p','v-hint v-warn',g.day>=LAST?'🌀 오늘 밤 태풍이 와요. 지금이 마지막 기회예요!':'🌀 내일 밤 태풍이 와요. 떠날 준비를 서둘러요!'));else lines.push(el('p','v-hint',OMEN[g.sky]));
  const n=btn('v-btn lime',give.size+pack()?'🌙 밤 맞이하기 · 🍱 '+(give.size+pack())+'개':'🌙 밤 맞이하기',()=>{const x=spend(s,[...give],send&&send.who,send&&send.place,send&&send.mate);if(!x)return;const w=send;keep();SFX.none();send=null;if(s.run.phase==='end'){pop(x);hush('모두 지쳐서 누워 버렸어요…',ending);return;}pop(x);scene(w?duo(w.who,w.mate)+josa(duo(w.who,w.mate),'이가')+(w.mate?' 나란히':'')+(w.place==='shore'?' 바닷가를 따라 걸어갔어요.':' 널빤지 배를 저어 바다로 나갔어요.')+' 꼭 돌아와야 해요.':'','');});n.id='c-night';const last=el('div','v-row'),mp=btn('v-btn v-mapbtn','🗺️',chart);mp.setAttribute('aria-label','지도');last.append(mp,n);box.append(last);
 }
 let text0='',cls0='';const scene0=scene;scene=function(t,k){text0=t||'';cls0=k||'';scene0(t,k);};
 const quizBtn=()=>{const b=btn('v-btn','📻 퀴즈 +20%',ask);b.dataset.radio='';return b;};
 function dusk(g,lines,box){const e=EVENTS[g.ev];$('h-act').textContent=SKY[g.sky][1]+' '+g.day+'일째 · '+SKY[g.sky][0]+(g.luck?' · 📻 +20%':'')+(g.day>=6?' · 거친 바다 −10%':'')+(short(g)?' · 일손 부족 −'+HANDS+'%':'');lines.push(el('p','v-ask',e.icon+' '+say(g,e.text)),el('p','v-hp2',homes(g).map(k=>WHO[k][1]+(g.sick[k]?'🤒':'')+'❤️'+g.hp[k]).join(' ')));
  if(URGENT.includes(g.ev)){const m=el('div','v-hurry'),u=el('u');m.setAttribute('role','timer');m.setAttribute('aria-label',HURRY*(calm?2:1)+'초 안에 골라요');m.append(u,el('span','','⏳ 시간이 다 되면 '+WHO[g.who][0]+' ❤️ −1'));lines.push(m);const max=HURRY*(calm?2:1);hurry={ev:g.ev,day:g.day,left:old&&old.ev===g.ev&&old.day===g.day?old.left:max,max,bar:u};}
  for(const k of['a','b']){const o=e[k],p=odds(g,k),need=o.need?'🍱 −'+o.need.meal:'',b=act(k==='a'?'risk':'',say(g,o.t),[need,o.say||gets(g,o.win)].filter(Boolean).join(' · '),p,gets(g,loseOf(g,k),1),()=>{const x=choose(s,k);if(!x)return;hurry=null;keep();const after=()=>{(x.win?x.p<50||x.got.length>1?SFX.big:SFX.good:SFX.bad)();pop(x);if(s.run.phase==='end'){hush(x.text,ending);return;}scene(x.text,x.win?'good':'bad');};if(x.p<100)gamble(x.p,x.win,say(g,o.t),after);else{rolling=true;$('choices').replaceChildren();$('story').replaceChildren(el('p','v-ask',say(g,o.t)),el('p','v-hold','…'));setTimeout(()=>{rolling=false;after();},(calm?300:1300)*quick);}});b.disabled=!canPick(g,k);b.dataset.ev=k;box.append(b);}
  if(g.quiz){const q=quizBtn();q.classList.add('v-float');box.append(q);}}
 /* ── 결과가 나오기 전, 숨죽이는 시간 ── 불빛이 확률 막대 위를 오가다 멈춘 칸이 결과다. 초록 칸이면 성공. */
 function gamble(p,win,label,then){rolling=true;const box=$('choices'),st=$('story'),N=20,edge=Math.round(p/5),end=win?Math.floor(Math.random()*edge):edge+Math.floor(Math.random()*(N-edge)),T=(calm?900:2100+(100-p)*16)*quick,total=2*N*3+end,t0=performance.now();
  $('panel').classList.add('rolling');st.replaceChildren(el('p','v-ask',label));box.replaceChildren();const m=el('div','v-roll');m.setAttribute('aria-hidden','true');const cells=Array.from({length:N},(_,i)=>{const u=el('u',i<edge?'on':'');m.append(u);return u;});box.append(m,el('p','v-hold','과연…'));tell('과연… 성공 확률 '+p+'퍼센트');size();let was=-1,done=false;
  const stop=()=>{if(done)return;done=true;if(was>=0)cells[was].classList.remove('at');cells[end].classList.add('at','end');box.lastChild.textContent=win?'성공!':'실패…';box.lastChild.className='v-hold '+(win?'good':'bad');if(win)glow=1;else{jolt=1;flash=1;tone(48,.9,.42,'sine',24);}setTimeout(()=>{rolling=false;then();},900*quick);};
  const stepf=()=>{if(done)return;const q=Math.min(1,(performance.now()-t0)/T),e=1-Math.pow(1-q,2.6),pos=Math.round(total*e)%(2*N),i=pos<N?pos:2*N-1-pos;if(q>=1){stop();return;}if(!calm&&i!==was){if(was>=0)cells[was].classList.remove('at');cells[i].classList.add('at');was=i;SFX.tick();}setTimeout(stepf,30);};stepf();}
 /* 밤이 끝나면 멀어지는 화면과 글 한 줄. 누르면 바로 넘어간다. */
 const LINES=['오늘도 배는 지나가지 않았어요.','모닥불이 조금씩 작아져요.','파도 소리뿐이에요.','보리가 귀를 쫑긋 세웠다가 다시 누워요.','집에서는 지금 누가 우리를 찾고 있을까요?'];
 function hush(line,then,ms){const q=$('quiet');q.textContent=line;q.hidden=false;document.body.classList.add('quiet');let over=false;const end=()=>{if(over)return;over=true;clearTimeout(id);removeEventListener('pointerdown',tap,true);removeEventListener('keydown',tap,true);quiet=null;q.hidden=true;document.body.classList.remove('quiet');size();then();},from=performance.now(),tap=e=>{e.preventDefault();e.stopPropagation();if(performance.now()-from>600)end();},id=setTimeout(end,(calm?1800:ms||3600)*quick);quiet=end;addEventListener('pointerdown',tap,true);addEventListener('keydown',tap,true);size();tell(line);}
 function morning(){const g=s.run,o0=g.out?{...g.out}:null,d=g.day,x=dawn(s);if(!x){scene();return;}keep();
  const N=k=>WHO[k][0],J=(k,p)=>josa(WHO[k][0],p),q0=x.sick||{worse:[]},ill=[q0.cured?'☀️ '+N(q0.cured)+J(q0.cured,'이가')+' 열이 내렸어요!':'',q0.held?'🤒 '+N(q0.held)+J(q0.held,'은는')+' 아직 아파요. 그래도 더 나빠지지는 않았어요.':'',q0.worse.length?'🤒 '+q0.worse.map(N).join(', ')+'의 열이 더 올랐어요 ❤️ −1.':'',q0.caught?'🤒 '+N(q0.caught)+J(q0.caught,'이가')+(q0.caught==='dog'?' 밥을 먹지 않고 웅크려 있어요. 아픈가 봐요.':' 몸을 떨어요. 이마가 뜨거워요!'):''].filter(Boolean).join(' ');
  const tellIll=()=>{if(!ill)return;text0=[text0,ill].filter(Boolean).join(' ');cls0=q0.caught||q0.worse.length?'bad':cls0||'good';scene(text0,cls0);if(q0.caught||q0.worse.length)SFX.cough();};
  const then=()=>{news();if(s.run.phase!=='end')tellIll();},news=()=>{if(s.run.phase==='end'){ending();return;}
   if(x.shock){const q=x.shock;fresh_();SFX.crash();jolt=1;pop(q);scene(q.kind==='tide'?'🌊 밤사이 물이 차올라 '+(q.lost.length?PARTS[q.lost[0]][0]+josa(PARTS[q.lost[0]][0],'을를'):'재료를')+' 끌고 갔어요!':q.kind==='wet'?'🌊 밤사이 파도가 넘쳐 도시락이 바닷물에 젖었어요.':'💨 새벽에 천막이 무너졌어요! 모두 추위에 떨었어요.','bad');return;}
   if(x.gift){const q=x.gift,P=k=>PARTS[k][1]+' '+PARTS[k][0],what=q.kind==='lamp'?'밤사이 누가 「'+STEPS[q.step][0]+'」를 해 놓았어요':q.kind==='meal'?'🍱 먹을 것 '+q.meal+'개가 놓여 있어요':q.got&&q.got[0]?P(q.got[0])+josa(PARTS[q.got[0]][0],'이가')+' 놓여 있어요':'🍱 먹을 것이 놓여 있어요';
    hush('…바닥에 젖은 자국이 나 있어요.',()=>{fresh_();pop(q);SFX.big();glow=.7;sealDay=s.run.day;scene(['🦭 누가 다녀갔을까요? 젖은 자국 끝에, ','🦭 또 그 자국이에요. 바다 쪽에서 컹컹 소리가 났어요. ','🦭 물 위로 매끈한 머리가 올라왔다 사라졌어요. 옛날 독도에 살던 강치일까요? '][Math.max(0,s.plays-1)%3]+what+'.','good');},2600);return;}
   fresh_();SFX.dawn();scene(d+1===LAST?'마지막 날이에요. 오늘 밤, 태풍이 와요!':LAST-g.day<=3?'하늘이 점점 검어져요. 태풍이 가까워요.':CALM_MORNING,'');};
  const line=x.end?'하늘이 무너지는 소리가 나요…':o0&&!x.back?duo(o0.who,o0.mate)+josa(duo(o0.who,o0.mate),'은는')+(g.day-o0.left>1?' 오늘도':' 아직')+' 돌아오지 않았어요.':LINES[(d-1)%LINES.length];
  hush(q0.caught&&!x.back?'콜록… 콜록…':x.shock?'쿵!! …무슨 소리죠?':line,()=>{if(!x.back){then();return;}const b=x.back,n=duo(b.who,b.mate);(b.who==='dog'?SFX.bark:SFX.step)();
   hush(b.who==='dog'?'…멀리서 짖는 소리가 들려요!':(b.mate?'저벅저벅… 여러 발소리가 들려요!':'저벅… 저벅… 누가 오고 있어요.'),()=>{fresh_();const lk=[b.who,b.mate].filter(k=>k&&b.hp[k]<0),lame=b.hurt&&lk.length?' 그런데 '+(b.mate?duo(...lk)+josa(duo(...lk),'이가')+' ':'')+'다리를 절뚝거려요.':'';pop(b);if(b.kind==='none'||b.kind==='lamp'&&!b.win)SFX.none();else SFX.big();if(b.kind==='lamp'&&b.win)glow=1;
    scene(b.kind==='lamp'?n+josa(n,'이가')+' 돌아왔어요. '+STEPS[b.step][b.win?1:2]+(b.hurt?' 손을 다쳤어요.':''):b.kind==='none'?(b.who==='dog'?'보리가 꼬리를 축 늘어뜨리고 왔어요. 아무것도 못 찾았대요.':n+josa(n,'이가')+' 고개를 저었어요. 빈손이에요.')+lame+(b.map>=0?' 그런데 주머니에 낡은 지도 조각이 있어요!':'')+(b.med?' 그래도 우리 배에 있던 구급상자는 찾았대요. 💊 +1':''):(b.who==='dog'?'보리가 입에 무언가를 물고 달려와요! ':b.place==='spring'?n+josa(n,'이가')+' 물골에서 맑은 물을 가득 길어 왔어요! ':b.mate==='dog'?WHO[b.who][0]+'가 손을 흔들고 보리가 꼬리를 쳐요! ':n+josa(n,'이가')+' 웃으며 손을 흔들어요! ')+[...b.got.map(k=>PARTS[k][1]+' '+PARTS[k][0]),b.meal>0?'🍱 '+b.meal+'개':''].filter(Boolean).join(', ')+josa(b.meal>0?'개':PARTS[b.got[0]||'log'][0],'을를')+' 가져왔어요.'+lame+(b.map>=0?(b.who==='dog'?' 입에 낡은 지도 조각도 물고 있어요!':' 품속에서 낡은 지도 조각도 꺼내요!'):'')+(b.med?' 우리 배에 있던 구급상자도 찾았어요! 💊 +1':''),b.kind==='lamp'?(b.win?'good':'bad'):lame?'bad':b.kind==='none'?'':'good');tellIll();},3000);});}
 /* ── 탈출 ── */
 function sail(){const x=launch(s);if(!x)return;keep();forceSea=1;const g=s.run;show('play');
  hush('밧줄을 풀었어요. 이제 돌아볼 수 없어요.',()=>{$('hud').hidden=true;gamble(x.p,x.win,'🌊 산더미 같은 파도를 넘어요. 꽉 잡아요!',()=>{$('hud').hidden=false;(x.win?SFX.big:SFX.bad)();hush(x.win?'저기, 불빛이에요. 사람들이 있어요!':'쾅! 뗏목이 뒤집혔어요…',()=>{forceSea=null;if(s.run.phase==='end'){ending();return;}pop(x);scene('눈을 떠 보니 다시 그 바닷가예요. '+(x.lost.length?x.lost.map(k=>PARTS[k][0]).join(', ')+josa(PARTS[x.lost[x.lost.length-1]][0],'을를')+' 잃었어요. ':'')+'그래도 모두 무사해요.','bad');},4000);});},3200);}
 /* ── SOS ── 짧게 셋, 길게 셋, 짧게 셋. 틀리면 그 묶음만 다시 한다. */
 let sent='';function signal(){if(!canSOS(s.run))return;sent='';const dots=$('o-dots');const paint=()=>{dots.replaceChildren();[...SOS].forEach((x,i)=>dots.append(el('i',(x==='L'?'long':'')+(i<sent.length?' on':i===sent.length?' now':''))));$('o-text').textContent=sent.length<3?'먼저 짧게 세 번!':sent.length<6?'이번에는 길게 세 번!':'마지막, 짧게 세 번!';};
  const push=x=>{const long=x==='L';beam=long?1.5:.75;tone(660,long?.7:.18,.12,'sine');if(SOS[sent.length]!==x){sent=sent.slice(0,Math.floor(sent.length/3)*3);jolt=.5;paint();$('o-text').textContent='앗, 이 묶음만 다시! '+(sent.length===3?'길게 세 번':'짧게 세 번');tell($('o-text').textContent);return;}sent+=x;paint();if(sent===SOS){$('o-short').disabled=$('o-long').disabled=true;setTimeout(()=>{if(!rescue(s))return;keep();glow=1;SFX.big();show('play');$('hud').hidden=true;hush('…저 멀리, 불빛이 세 번 깜빡여요!',()=>{$('hud').hidden=false;ending();},4600);},900*quick);}};
  $('o-short').disabled=$('o-long').disabled=false;$('o-short').onclick=()=>push('s');$('o-long').onclick=()=>push('L');$('o-back').onclick=()=>{show('play');scene();};paint();show('sos','o-title');}
 /* ── 내보내기 ── */
 /* 탐험 갈 사람을 정하거나 바꾸거나 그만둔다. 빠졌던 도시락은 남는 사람에게 돌려준다 */
 const crewOf=x=>x?[x.who,x.mate].filter(Boolean):[],going=k=>crewOf(send).includes(k),pack=()=>send&&send.mate?PACK:0;
 const plan=to=>{const was=crewOf(send);send=to;const now=crewOf(to);for(const k of now)give.delete(k);for(const k of[...give].reverse())if(give.size>s.run.meal-pack())give.delete(k);for(const k of was)if(!now.includes(k)&&give.size<s.run.meal-pack())give.add(k);};
 const sheet=$('sheet');let team=[];function party(){const g=s.run,b=$('s-list');$('s-title').textContent='누가 탐험을 떠날까요?';const first=IDS.filter(k=>k!=='dog'&&canSend(g,k)).sort((a,b)=>g.hp[b]-g.hp[a])[0]||(canSend(g,'dog')?'dog':'');team=send&&canSend(g,send.who)?crewOf(send):first?[first]:[];
  /* 얼굴을 누르면 들어가고 다시 누르면 빠진다. 둘까지. 어른이 앞장선다 */
  const grown=k=>k==='dad'||k==='mom',sort=l=>l.sort((a,b)=>IDS.indexOf(a)-IDS.indexOf(b)),ok1=l=>l.length===1?canSend(g,l[0]):l.length===2&&canSend(g,l[0])&&canJoin(g,l[0],l[1]),next=k=>{if(team.includes(k)){const l=team.filter(x=>x!==k);return ok1(l)?l:[];}for(const l of[sort([...team,k]),team[0]?sort([team[0],k]):null,[k]])if(l&&l.length<3&&ok1(l))return l;return null;};
  const paint=()=>{b.replaceChildren();const[chosen,mate]=team,two=!!mate,w=el('div','v-crew');for(const k of IDS){if(!home(g,k))continue;const on=team.includes(k),x=btn('v-who'+(on?' on':''),'',()=>{const l=next(k);if(!l)return;team=l;SFX.tick();paint();b.querySelector('[data-go-who='+k+']').focus({preventScroll:true});});x.dataset.goWho=k;x.disabled=!next(k);x.setAttribute('aria-pressed',String(on));const p=el('span','v-pips');for(let i=0;i<HP;i++)p.append(el('u',i<g.hp[k]?'on':''));x.append(el('i','',WHO[k][1]),el('b','',WHO[k][0]),p);w.append(x);}
   const left=IDS.filter(k=>k!=='dog'&&home(g,k)&&!team.includes(k)&&g.hp[k]>0),info=!chosen?'탐험할 가족의 얼굴을 눌러요. 둘까지 함께 갈 수 있어요.':two?'🤝 '+duo(chosen,mate)+'! 덜 다치고 빈손도 줄고, 등대 일도 더 잘돼요. 대신 도시락 '+PACK+'개를 싸 가고, 돌아오면 둘 다 하루 쉬어요.'+(left.length<2?' ⚠️ 집을 지킬 사람이 '+WHO[left[0]][0]+'뿐이라 밤일이 어려워져요(−'+HANDS+'%).':''):chosen==='dog'?'보리는 코가 좋아 먹을 것을 잘 찾지만, 큰 재료는 끌고 오기 힘들어요.':'혼자 가면 도시락을 쓰지 않아요. 얼굴을 하나 더 누르면 함께 가요'+(g.meal<PACK?'(도시락 '+PACK+'개가 있어야 해요)':'')+'.';
   b.append(el('p','v-hint',info+(g.rest&&home(g,g.rest)?' '+duo(g.rest,g.rest2)+josa(duo(g.rest,g.rest2),'은는')+' 오늘 아침 탐험에서 돌아와 하루 쉬어요.':'')),w);const go=id=>{plan({who:chosen,mate:mate||'',place:id});sheet.close();SFX.tick();scene(text0,cls0);},joins=id=>!two||canJoin(g,chosen,mate,id),no=id=>mate==='me'?'솔이에게는 너무 위험한 길이에요':mate==='dog'?'보리는 '+(id==='light'?'기계를 고칠':'물을 길을')+' 수 없어요':'';
   for(const id in PLACES){const P=PLACES[id];if(id===(g.lamp?'shore':'spring'))continue;/* 서도에 배를 대면 바닷가 대신 물골 */if(id==='light'){if(g.lamp>=STEPS.length)continue;const p=lampOdds(g,mate),x=btn('v-pick','',()=>go(id));x.disabled=!chosen||!joins(id)||!canLamp(g,chosen)||!canPlace(g,id);x.dataset.place=id;x.append(el('i','',P.icon),el('b','',P.name+' '+(g.lamp+1)+'/'+STEPS.length+' · '+STEPS[g.lamp][0]),el('span','','성공 '+p+'% · 내일 돌아와요'),el('small','',!g.lamp&&!count(g)?'뗏목 재료가 하나는 있어야 배를 띄워요':!joins(id)?no(id):chosen==='dog'?'보리는 기계를 고칠 수 없어요':g.day+STEPS.length-g.lamp>LAST?'🌀 태풍 전에 남은 걸음을 다 마치기 어려워요':(g.lamp===1||g.lamp===2?'⚠️ 진짜 전깃줄과 발전기는 만지지 않아요':'네 걸음을 마치면 SOS를 보낼 수 있어요')));b.append(x);continue;}const T=trip(chosen||'dad',id,mate),x=btn('v-pick','',()=>go(id));const late=!canPlace(g,id);x.disabled=!chosen||late||!joins(id)||(id==='spring'&&!canSpring(g,chosen));x.dataset.place=id;x.append(el('i','',P.icon),el('b','',P.name+' · '+P.days.join('~')+'일'),el('span','',id==='spring'?'마실 물 가득 '+T.food+'% · 빈손 '+T.none+'%':'먹을 것 '+T.food+'% · 재료 '+T.part+'% · 빈손 '+T.none+'%'),el('small','',late?'🌀 태풍 전에 돌아오지 못해요':!joins(id)?no(id):(T.hurt>=30?'⚠️ ':'')+'다쳐서 올 확률 '+T.hurt+'%'+(P.med?' · 💊 약 '+P.med+'%':'')+(s.map.length<6?' · 🗺️ 지도 조각 '+P.map+'%':'')));b.append(x);}
   if(send)b.append(btn('v-btn','탐험 보내지 않기',()=>{plan(null);sheet.close();scene(text0,cls0);}));};paint();sheet.showModal();sheet.scrollTop=0;}
 function nurse(){const g=s.run,b=$('s-list');$('s-title').textContent='누구를 돌볼까요?';b.replaceChildren(el('p','v-hint','하루에 한 명만 돌볼 수 있어요. 내버려 두면 날마다 ❤️ −1이고, 다른 가족도 앓기 쉬워요.'),el('p','v-hint','진짜로는 주운 약을 먹지 않아요. 약은 꼭 어른에게 받아요.'));
  for(const k of sickOnes(g))for(const how of['med','nurse']){const x=btn('v-pick','',()=>{if(!care(s,k,how))return;keep();for(const y of[...give])if(give.size>s.run.meal)give.delete(y);sheet.close();const had=send;if(send&&!(canSend(s.run,send.who)&&(!send.mate||canJoin(s.run,send.who,send.mate,send.place))))plan(null);else if(send)plan(send);SFX.good();scene((how==='med'?'💊 어른이 구급상자를 살펴보고 '+WHO[k][0]+'에게 맞는 약을 챙겼어요. 내일이면 나을 거예요.':'밤새 곁을 지키기로 했어요. 제발 나아야 할 텐데…')+(had&&!send?' 탐험은 다시 골라 주세요.':''),how==='med'?'good':'');});x.disabled=!canCare(g,k,how);x.dataset.cure=how;x.append(el('i','',how==='med'?'💊':'🤲'),el('b','',WHO[k][0]+(how==='med'?'에게 약 주기':' 밤새 간호하기')),el('span','',how==='med'?'내일 꼭 나아요 · 남은 약 '+g.med+'개':'🍱 −1 · 나을 확률 '+NURSE+'%'),el('small','',how==='med'?(g.med?'언제 또 구할지 몰라요':'약이 없어요. 탐험에서 구급상자를 찾아올 수 있어요'):'낫지 않아도 그날은 더 나빠지지 않아요'));b.append(x);}
  sheet.showModal();sheet.scrollTop=0;}
 $('more').onclick=()=>{const g=s.run;if(!g)return;openDay=openDay===g.day?0:g.day;fold(g,[...$('story').children]);size();};
 $('s-close').onclick=()=>sheet.close();sheet.addEventListener('click',e=>{if(e.target===sheet)sheet.close();});
 /* ── 지도 ── 모은 조각만 보인다. 여섯 장을 다 모으면 이름이 나타나고 월드로 가는 길이 열린다. */
 const atlas=$('atlas');function chart(){const b=$('m-box'),all=s.map.length>5;b.replaceChildren();MAPS.forEach((n,i)=>{const d=el('div',s.map.includes(i)?'on':'',s.map.includes(i)?'':'?');d.style.backgroundPosition=(i%3*50)+'% '+(i>2?100:0)+'%';b.append(d);});const g=s.run,step=g&&g.phase!=='end'?g.lamp:0,live0=!all||!!(g&&g.phase!=='end'),v=document.createElementNS('http://www.w3.org/2000/svg','svg');v.setAttribute('viewBox','0 0 100 100');v.setAttribute('preserveAspectRatio','none');for(let i=0;i<4;i++){const l=document.createElementNS('http://www.w3.org/2000/svg','path');l.setAttribute('d','M'+ROUTE[i].join(' ')+'L'+ROUTE[i+1].join(' '));l.setAttribute('class',i<step?'on':'');v.append(l);}b.append(v);ROUTE.forEach(([x,y],i)=>{const t=el('em',(i<=step?'on':'')+(live0?'':' off'),i?String(i):'🏕️');t.style.left=x+'%';t.style.top=y+'%';b.append(t);});
  const o=$('m-steps'),live=live0;v.style.display=live?'':'none';b.classList.toggle('live',live);o.hidden=!live;o.replaceChildren();STEPS.forEach((x,i)=>o.append(el('li',i<step?'on':'',(i+1)+' '+x[0]+(i<step?' ✓':''))));o.append(el('li','','🗼 SOS 보내기'));
  if(all&&!live0){v.style.display='';v.replaceChildren();for(const[n,x,y,k,u,w]of MARKS){const l=document.createElementNS('http://www.w3.org/2000/svg','path');l.setAttribute('d','M'+x+' '+y+'L'+u+' '+w);l.setAttribute('class','tag '+k);v.append(l);const o=el('s',k),t=el('span',k,n);o.style.left=x+'%';o.style.top=y+'%';t.style.left=u+'%';t.style.top=w+'%';b.append(o,t);}}b.setAttribute('aria-label',all?'완성한 독도 코리아 월드 지도':'지도 조각 여섯 장 가운데 '+s.map.length+'장: '+(s.map.map(i=>MAPS[i]).join(', ')||'아직 없음'));
  $('m-text').textContent=all?'여섯 조각을 모두 모았어요! 이제 이 지도를 들고 진짜로 걸어 볼까요?':'탐험을 다녀오거나 탈출하면 조각이 나와요. 탈출에 실패해도 모은 조각은 남아요.';$('m-go').hidden=!all;atlas.showModal();atlas.scrollTop=0;}
 $('t-map').onclick=chart;$('e-map').onclick=chart;$('m-close').onclick=()=>atlas.close();atlas.addEventListener('click',e=>{if(e.target===atlas)atlas.close();});
 /* ── 라디오 퀴즈 ── */
 function ask(){
  const g=s.run,q=data&&pickQuestion(data,s.asked,Math.random,(EVENTS[g.ev]||{}).q,g.qid);bank();if(!q){scene('지직… 라디오 소리가 약해요. 잠시 뒤에 다시 들어 봐요.');return;}g.qid=q.id;keep();
  show('ask','a-q');$('a-after').hidden=true;$('a-list').replaceChildren();$('a-q').textContent=q.q;
  q.choices.forEach(o=>$('a-list').append(btn('v-choice',o.text,e=>{if(s.run!==g||!g.quiz||!$('a-after').hidden)return;s.asked.push(q.id);s.asked=s.asked.slice(-60);radioCall(s,o.right);keep();const hit=e.currentTarget;[...$('a-list').children].forEach((b,i)=>{b.disabled=true;if(q.choices[i].right){b.classList.add('right');b.textContent='○ '+b.textContent;}});if(!o.right){hit.classList.add('wrong');hit.textContent='✕ '+hit.textContent;}
   $('a-mark').textContent=o.right?'맞았어요! 오늘은 성공 확률이 20% 올라요.':'아쉬워요. 내일 다시 들어 봐요.';$('a-why').textContent=q.explain;const m=$('a-src');m.replaceChildren('출처 · ');q.src.forEach((x,i)=>{if(i)m.append(', ');const a=el('a','',x.title);a.href=x.url;a.target='_blank';a.rel='noopener noreferrer';m.append(a);});
   $('a-next').replaceChildren(btn('v-btn lime','돌아가기',()=>{show('play');scene(o.right?'📻 자신감이 생겼어요! 오늘은 성공 확률이 20% 올라요.':'',o.right?'good':'');}));
   (o.right?SFX.big:SFX.none)();$('a-after').hidden=false;mark(420);$('a-next').firstElementChild.focus({preventScroll:true});$('a-after').scrollIntoView({block:'nearest'});})));
 }
 /* ── 끝 ── */
 function ending(){
  const g=s.run,ok=g.end==='saved',n=starsOf(g),away=g.out?duo(g.out.who,g.out.mate):'';$('e-title').textContent=ok?(g.how==='sos'?'구조 성공! ':'탈출 성공! ')+g.day+'일 만에 집으로':'탈출하지 못했어요 · '+g.day+'일째';$('e-stars').textContent=ok?'★'.repeat(n)+'☆'.repeat(3-n):'';$('e-stars').setAttribute('aria-label','별 3개 가운데 '+n+'개');
  const lackN=NEED-count(g);$('e-text').textContent=ok?g.how==='sos'?'짧게 셋, 길게 셋, 짧게 셋. 등대 불빛을 보고 배가 달려왔어요. 아빠, 엄마, 솔이, 보리. 넷이 함께 돌아왔어요.':'파도를 넘고 또 넘어, 저 멀리 불빛이 보였어요. 아빠, 엄마, 솔이, 보리. 넷이 함께 돌아왔어요.':g.why+(g.end==='storm'?' 모두 무사하지만, 우리 힘으로 나가지는 못했어요.':' 지나가던 배가 모두를 구해 줬어요. 우리 힘으로 나가지는 못했어요.')+(away?' 탐험을 떠난 '+away+'도 찾았어요.':'')+(lackN>0?' 뗏목 재료 '+lackN+'가지만 더 있었다면!':g.tries?' 한 번만 더 파도를 넘었다면!':' 뗏목은 다 만들었는데. 하루만 먼저 떠났다면!');
  const u=$('e-goals');u.replaceChildren();for(const[t,y]of[['뗏목이나 등대로 탈출하기',ok],['아무도 눕지 않고 탈출하기',ok&&!lying(g).length],['7일 안에 탈출하기',ok&&g.day<=7]]){const li=el('li',y?'on':'',(y?'★ ':'☆ ')+t);u.append(li);}
  $('e-next').textContent='도전 '+s.plays+'번 · 탈출 '+s.wins+'번'+(s.fast?' · 가장 빨리 '+s.fast+'일':'');const f=$('e-map');f.hidden=!s.map.length;f.textContent=(g.found.length?'🗺️ 이번에 찾은 지도 조각 '+g.found.length+'장 · ':'🗺️ 지도 조각 ')+s.map.length+'/6'+(s.map.length>5?' · 지도 완성!':'');if(ok)SFX.big();else SFX.none();forceSea=null;show('end','e-title');
 }
 $('start').onclick=()=>{wake();bank();forward();};$('leave').onclick=title;$('again').onclick=()=>{wake();close(s);forward();};$('e-home').onclick=()=>{close(s);keep();title();};
 $('sound').onclick=()=>{s.sound=!s.sound;if(begun)keep();sounds();if(s.sound){wake();SFX.good();}else if(window.DokdoLoud)window.DokdoLoud.stop();musAt=0;};
 /* 아이폰은 앱을 오가면 소리가 멈춘다. 다음 누름에 다시 켠다 */
 addEventListener('click',()=>{if(s.sound&&view!=='title')wake();},true);
 addEventListener('storage',e=>{if(e.key===KEY)location.reload();});/* 다른 창에서 이어 하면 이 창도 그 기록을 따른다(실패를 되돌릴 수 없게) */
 document.addEventListener('visibilitychange',()=>{if(document.hidden){if(ac)ac.suspend().catch(()=>{});return;}if(ac)ac.resume().catch(()=>{});go();});window.addEventListener('resize',size);if(window.ResizeObserver)new ResizeObserver(size).observe(cv);
 clock=1.35;title();go();api.test={three:()=>({orbit:three&&three.orbit?three.orbit():null,tried:tried3,on:!!three,ready:!!(three&&three.ready),dead:!!(three&&three.dead),err:three?three.error:'',px:three&&three.ready?three.pixel():null}),get save(){return s;},set save(v){s=v;keep();title();},scene,settle(){clock=want();},deck:()=>deck,skip(){if(quiet)quiet();},quiet:()=>!!quiet,rolling:()=>rolling,fast(v){quick=v;},feel:()=>({storm,wetness,tense,sea}),music:()=>mus?{notes:mus.count(),state:ac.state}:null};
}
const api={KEY,LAST,HP,NEED,START,WHO,IDS,PARTS,PLACES,MAPS,MARKS,ROUTE,SKY,EVENTS,FOLLOW,fresh,start,spend,canSend,canJoin,PACK,HANDS,MATE,duo,short,trip,odds,canPick,choose,say,dawn,canGo,goOdds,launch,helper,GIFTS,radioCall,starsOf,STEPS,SOS,canLamp,canSpring,canPlace,loseOf,lampOdds,canSOS,rescue,sickOnes,canCare,care,illOdds,ail,shock,SHOCK,NURSE,hesitate,URGENT,HURRY,close,cleanSave,homes,lying,count,pickQuestion,makeMusic,TUNE,TUNE_LEN,INTRO,boot};
return api;
});
