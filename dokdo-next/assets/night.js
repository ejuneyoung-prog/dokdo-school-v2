/* 한밤의 노크: 독도의 상상 속 초소에서 밤을 새우며 문을 열지 말지 고르는 이야기 놀이.
   위쪽은 화면 없이도 도는 이야기와 규칙(검사에서 그대로 쓴다), 아래쪽 boot는 그림·글·소리다.
   사실(claims의 fact)은 본 과정 문항에서 확인한 내용만 쓰고 문항 번호(q)와 출처(src)를 함께 적는다. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else{root.DokdoNight=api;api.boot();}})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
const KEY='dk-night-v1',LAMP=2,LAMP_MAX=3;
// 제목과 주소는 본 과정 출처(data/course-v2.json)와 같아야 한다. 검사가 대조한다.
const SRC={
 an:['대한민국 외교부 · 안용복의 활동과 기록','https://dokdo.mofa.go.kr/kor/include/print_faq.jsp?class_faq=q5'],
 shim:['대한민국 외교부 자료실 · 심흥택 보고서(1906)','https://dokdo.mofa.go.kr/kor/pds/part02_view04.jsp'],
 facility:['대한민국 외교부 · 독도 주요시설물','https://dokdo.mofa.go.kr/kor/introduce/facility.jsp'],
 address:['대한민국 해양수산부 · 독도의 주소와 위치','https://www.mof.go.kr/doc/ko/selectDoc.do?bbsSeq=27&docSeq=20937&menuSeq=929'],
 location:['대한민국 외교부 · 독도의 구성 및 위치','https://dokdo.mofa.go.kr/kor/introduce/location.jsp'],
 reserve:['대한민국 국가유산청 · 독도 천연보호구역','https://www.heritage.go.kr/heri/cul/culSelectDetail.do?VdkVgwKey=16%2C03360000%2C37&pageNo=1_1_2_0'],
 decree:['대한민국 외교부 자료실 · 대한제국 칙령 제41호','https://dokdo.mofa.go.kr/kor/pds/part02_view02.jsp'],
 names:['대한민국 한국해양과학기술원 · 독도의 지명','https://www.dokdo.re.kr/home/cms/cmsCont.do?cntnts_sn=65'],
 gangchi:['대한민국 해양수산부 · 독도 강치 연구 발표(2022)','https://www.mof.go.kr/doc/ko/selectDoc.do?bbsSeq=10&docSeq=45126&menuSeq=971']
};
// 손님. say=진짜의 말, lie=그림자가 틀리게 하는 말, fact=수첩에 적힌 사실
const GUESTS=[
 {id:'an',name:'안용복',look:'gat',piece:'어부의 노',hello:'파도 소리 사이로 거친 목소리가 들린다. “문 좀 여시오. 나는 안용복이라 하오.”',claims:[
  {q:920130,src:'an',say:'“1693년, 울릉도에서 고기를 잡다가 박어둔과 함께 일본으로 끌려갔소.”',lie:'“1693년, 제주도에서 고기를 잡다가 박어둔과 함께 일본으로 끌려갔소.”',fact:'안용복과 박어둔은 1693년 울릉도에서 물고기를 잡다가 일본으로 끌려갔다.'},
  {q:920132,src:'an',say:'“1696년에는 다시 일본으로 건너갔소.”',lie:'“1693년 뒤로는 두 번 다시 일본에 가지 않았소.”',fact:'안용복은 1696년에 다시 일본에 갔다.'},
  {q:920133,src:'an',say:'“내 이야기는 『숙종실록』에 적혀 있소.”',lie:'“내 이야기는 『세종실록』에 적혀 있소.”',fact:'안용복의 활동은 『숙종실록』에 기록되어 있다.'}],
  thanks:'안용복이 젖은 노를 벽에 기대 놓는다. “먼 길이었소. 그대가 기억해 주니 됐소.”'},
 {id:'shim',name:'울도군수 심흥택',look:'hat',piece:'군수의 붓',hello:'종이 스치는 소리. “급히 전할 보고가 있소. 심흥택이오.”',claims:[
  {q:920162,src:'shim',say:'“나는 울도군을 맡은 군수요. 섬의 일을 살피고 있소.”',lie:'“나는 제주도를 맡은 군수요. 섬의 일을 살피고 있소.”',fact:'심흥택은 울도군수였다.'},
  {q:920161,src:'shim',say:'“독도의 상황을 위에 보고한 해는 1906년이오.”',lie:'“독도의 상황을 위에 보고한 해는 1406년이오.”',fact:'심흥택은 1906년에 독도 상황을 보고했다. 보고서에는 ‘본군 소속 독도’라고 적었다. 본군은 울도군이다.'}],
  thanks:'군수가 책상에 붓을 내려놓는다. “기록은 남아야 하오. 누군가 읽을 때까지.”'},
 {id:'light',name:'등대에서 온 사람',look:'coat',piece:'등대의 유리 조각',hello:'손전등 불빛이 문틈으로 흔들린다. “등대에서 왔어요. 문 좀 열어 주세요!”',claims:[
  {q:920101,src:'facility',say:'“독도등대는 동도에 있잖아요. 거기서 오는 길이에요.”',lie:'“독도등대는 서도에 있잖아요. 거기서 오는 길이에요.”',fact:'독도등대는 동도에 있다.'},
  {q:920102,src:'facility',say:'“등대 빛은 지나가는 배가 위치를 알아보게 도와줘요.”',lie:'“등대 빛은 물고기를 섬으로 불러 모으려고 켜요.”',fact:'등대의 빛은 바다를 지나는 배가 위치를 알아보게 돕는다.'},
  {q:920231,src:'address',say:'“등대 주소요? 독도이사부길 63이에요.”',lie:'“등대 주소요? 독도안용복길 3이에요.”',fact:'독도등대의 주소는 독도이사부길 63이다.'}],
  thanks:'들어온 사람이 숨을 고른다. “불빛이 보여서 살았어요. 이 유리 조각, 가지고 계세요.”'},
 {id:'west',name:'서도에 다녀온 집배원',look:'coat',piece:'서도에서 온 엽서',hello:'문고리가 살짝 돌아갔다 멈춘다. “편지 왔어요. 서도에 다녀오는 길이에요.”',claims:[
  {q:920229,src:'address',say:'“편지를 전하고 왔어요. 주민숙소 주소는 독도안용복길 3이에요.”',lie:'“편지를 전하고 왔어요. 주민숙소 주소는 독도이사부길 63이에요.”',fact:'서도 주민숙소의 주소는 독도안용복길 3이다.'},
  {q:920238,src:'location',say:'“독도의 두 큰 섬 가운데 서도가 더 높아요.”',lie:'“독도의 두 큰 섬 가운데 동도가 더 높아요.”',fact:'두 큰 섬 가운데 서도가 동도보다 더 높다.'}],
  thanks:'“고마워요. 편지를 다 전했더니 밤이 깊었네요.” 엽서 한 장이 책상 위에 놓인다.'},
 {id:'bird',name:'새를 살피는 연구원',look:'hood',piece:'하얀 깃털',hello:'“계세요? 새를 살피러 온 연구원이에요. 안개 때문에 길을 잃었어요.”',claims:[
  {q:920066,src:'reserve',say:'“괭이갈매기는 독도에서 알을 낳고 새끼를 길러요.”',lie:'“괭이갈매기는 독도에서 잠깐 쉬기만 하고 알은 낳지 않아요.”',fact:'괭이갈매기는 독도에서 알을 낳고 새끼를 기른다.'},
  {q:920067,src:'reserve',say:'“바다제비와 슴새도 독도에서 번식하는 새예요.”',lie:'“바다제비와 슴새는 독도에서 번식하지 않아요.”',fact:'괭이갈매기·바다제비·슴새는 독도에서 번식하는 바닷새다.'}],
  thanks:'연구원이 옷에 붙은 깃털을 건넨다. “덕분에 길을 찾았어요. 이 깃털은 선물이에요.”'},
 {id:'order',name:'대한제국 전령',look:'hat',piece:'칙령의 두루마리',hello:'말발굽 소리가 날 리 없는데, 문밖에서 숨찬 목소리가 외친다. “칙령이오!”',claims:[
  {q:920151,src:'decree',say:'“칙령 제41호요. 울도군이 울릉전도와 죽도, 석도를 맡는다 하였소.”',lie:'“칙령 제41호요. 울도군이 제주도와 거제도를 맡는다 하였소.”',fact:'칙령(황제의 명령) 제41호는 울도군이 울릉전도·죽도·석도를 맡는다고 적었다. 대한민국 외교부는 석도를 오늘날의 독도로 풀이한다.'},
  {q:920142,src:'decree',say:'“울릉도의 이름을 울도로 바꾼다 하였소.”',lie:'“울릉도의 이름을 거제도로 바꾼다 하였소.”',fact:'칙령 제41호는 울릉도의 이름을 울도로 바꾸었다.'}],
  thanks:'전령이 두루마리를 펼쳐 보인다. 먹 냄새가 난다. “1900년의 밤에서 달려왔소.”'},
 {id:'name',name:'바위 이름을 적는 사람',look:'coat',piece:'이름 적은 종이',hello:'돌을 두드리듯 가벼운 노크. “바위 이름을 적으러 다니는 사람입니다.”',claims:[
  {q:920193,src:'names',say:'“가제바위의 ‘가제’는 강치를 부르던 옛 이름이지요.”',lie:'“가제바위의 ‘가제’는 고래를 부르던 옛 이름이지요.”',fact:'가제바위의 ‘가제’는 강치의 옛 이름이다.'},
  {q:920197,src:'names',say:'“탕건봉은 서도에 있습니다. 머리에 쓰던 탕건을 닮았지요.”',lie:'“탕건봉은 동도에 있습니다. 머리에 쓰던 탕건을 닮았지요.”',fact:'탕건봉은 서도에 있고, 옛날 머리쓰개인 탕건을 닮아 붙은 이름이다.'}],
  thanks:'그가 바위 이름을 적은 종이를 쥐여 준다. “이름을 부르면, 사라진 것도 잠깐 돌아옵니다.”'}
];
const LAST={id:'gangchi',name:'강치',look:'gangchi',piece:'젖은 발자국',q:920093,src:'gangchi',fact:'강치는 독도에 무리 지어 살았지만 지금은 사라진 바다 동물이다. 사람들이 지나치게 많이 잡은 일이 강치가 사라지는 데 큰 영향을 주었다.'};
const RULES=[
 '문밖의 손님에게는 먼저 말을 걸 것.',
 '그림자는 사람을 흉내 낸다. 하지만 독도 이야기를 꼭 하나 틀린다. 수첩과 맞춰 볼 것.',
 '무전기에서 내 목소리가 들리면, 대답하지 말 것.',
 '등대 불이 꺼지면, 등불을 들어 대신 비출 것.',
 '지붕에서 고양이 소리가 나도 놀라지 말 것.',
 '새벽 다섯 시, 문 아래쪽에서 두드리는 소리가 나면 ……  (여기서 종이가 찢겨 있다)'
];
// 노크 사이에 생기는 일. good=수칙대로 한 선택
const EVENTS=[
 {id:'radio',text:'무전기가 저절로 켜진다. 지지직— 그리고 목소리가 들린다. 내 목소리다. “…여보세요? 거기 누구 있어요?”',a:'대답한다',b:'대답하지 않는다',good:'b',
  win:'숨을 참고 기다린다. 목소리가 작게 웃더니 꺼진다. 등불이 조금 밝아졌다.',lose:'“여기 있어요.” 하고 말하자 무전기가 똑같이 따라 한다. “여기 있어요. 여기 있어요. 여기—” 등불 하나가 꺼졌다.',softLose:'“여기 있어요.” 하고 말하자 무전기가 메아리처럼 따라 한다. 그러고는 뚝 끊긴다. 등불 하나가 꺼졌다.'},
 {id:'beam',text:'창밖을 쓸고 지나가던 등대 불빛이 멈춘다. 그리고 꺼진다. 바다가 통째로 사라진 것처럼 깜깜하다.',a:'등불을 들어 창밖을 비춘다',b:'커튼을 닫고 숨는다',good:'a',
  win:'등불을 높이 든다. 어둠 속에서 작은 배 한 척이 뱃머리를 돌린다. 잠시 뒤 등대가 다시 켜진다.',lose:'커튼을 닫자 방 안쪽이 더 어두워진다. 등 뒤에서 누군가 커튼을 닫는 소리가 한 번 더 났다. 등불 하나가 꺼졌다.',softLose:'커튼을 닫자 방 안쪽이 더 어두워진다. 바다가 보이지 않으니 마음이 불안하다. 등불 하나가 꺼졌다.'},
 {id:'roof',text:'지붕 위에서 소리가 난다. 야옹. 야아옹. 한 마리가 아니다. 이 섬에 고양이가 있었나?',a:'불을 끄고 책상 밑에 숨는다',b:'창을 열고 지붕을 본다',good:'b',
  win:'지붕 끝에 하얀 새들이 나란히 앉아 있다. 괭이갈매기다. 울음소리가 고양이를 닮아 붙은 이름이다. 마음이 놓이자 등불이 밝아진다.',lose:'불을 끄자마자 후회한다. 어둠 속에서는 모든 소리가 가까워진다. 등불 하나가 다시 켜지지 않는다.',src:'reserve'}
];
const ENDINGS={
 dawn:{name:'모두 기억한 밤',text:'문을 열자 젖은 발자국 하나가 문턱을 넘는다. 강치다. 아무 말 없이 난로 곁에 앉아 있다가, 첫 햇살이 들자 고개를 한 번 숙이고 사라진다.\n\n수첩의 찢긴 자리에 글씨가 떠오른다.\n‘문을 열어 줄 것. 기억하러 온 것이니.’\n\n그림자는 잊힌 자리에 생긴다. 오늘 밤, 이 섬에는 그림자가 없다.'},
 pass:{name:'강치가 지나간 새벽',text:'문을 열자 젖은 발자국이 문턱을 넘는다. 강치다. 난로 곁에 앉아 빈 의자들을 가만히 바라본다.\n\n오늘 밤 놓친 것이 하나쯤 있었다는 것을 아는 눈치다.\n\n해가 뜨자 발자국만 남았다. 다음 밤에는 모두 알아볼 수 있을까.'},
 shut:{name:'끝내 열지 않은 문',text:'소리는 한참 더 이어지다 멈춘다.\n\n아침에 문을 여니 문턱에 작은 물웅덩이가 있다. 발자국은 바다 쪽으로 이어져 있다. 사람의 발자국은 아니다.\n\n바다 쪽에서 낮은 울음소리가 들린 것 같다. 누구였을까. 다음에는 열어 줄 수 있을까.'},
 alone:{name:'아무도 들이지 않은 밤',text:'한 번도 문을 열지 않았다. 그렇게 아침이 왔다.\n\n근무 일지를 펼친다. 적을 것이 없다. 이름도, 이야기도.\n\n빈 종이 위에 그림자 하나가 천천히 앉는다. 그림자는 비어 있는 곳을 가장 좋아한다.'},
 dark:{name:'문밖의 사람',text:'마지막 등불이 꺼진다.\n\n눈을 떠 보니 춥다. 안개 속이다. 눈앞에 문이 있고, 문틈으로 따뜻한 불빛이 새어 나온다.\n\n안에서 누군가 수첩을 넘기는 소리가 들린다. 문을 두드린다. 똑. 똑. 똑.\n\n“문 좀 열어 주세요. 저는… 저는 누구였죠?”\n\n그때 등대 불빛이 한 바퀴 돌아온다. 손에 쥔 수첩이 바람에 펼쳐진다.\n‘괜찮다. 다시 읽고, 다시 불을 켜면 된다.’'}
};
function rng(seed){let s=seed>>>0||1;return()=>{s=(s+0x6D2B79F5)>>>0;let t=s;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296;};}
const mix=(a,R)=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(R()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;};

// 하룻밤: 안용복은 늘 오고 나머지 넷은 바뀐다. 손님 다섯(그림자 둘 또는 셋) + 사이사이 일 둘 + 새벽 다섯 시의 노크
function create(seed,soft){
 const R=rng(seed||1),guests=mix([GUESTS[0],...mix(GUESTS.slice(1),R).slice(0,4)],R),count=R()<.5?2:3,shadow=mix([0,1,2,3,4],R).slice(0,count),ev=mix(EVENTS,R).slice(0,2),steps=[];
 guests.forEach((p,i)=>{
  const bad=shadow.includes(i),pair=mix(p.claims,R).slice(0,2),liar=bad?Math.floor(R()*2):-1;
  steps.push({type:'knock',id:p.id,shadow:bad,claims:pair.map((c,k)=>({ok:k!==liar,text:k===liar?c.lie:c.say,lie:k===liar?c.lie:null,fact:c.fact,src:c.src,q:c.q})),asked:0,done:null});
  if(i===1)steps.push({type:'event',id:ev[0].id,done:null});if(i===3)steps.push({type:'event',id:ev[1].id,done:null});
 });
 steps.push({type:'last',id:'gangchi',done:null});
 const HOURS=['22:00','22:50','23:40','00:30','01:20','02:20','03:20','05:00'];steps.forEach((s,i)=>s.at=HOURS[i]);
 return{steps,soft:soft===true,i:0,lamp:LAMP,pieces:[],opens:0,fooled:0,missed:0,safe:0,end:null,last:null};
}
const guest=id=>id==='gangchi'?LAST:GUESTS.find(p=>p.id===id);
const now=g=>g.steps[g.i];
// 말을 건다: 두 번까지. 첫 번째 말, 두 번째 말이 차례로 나온다.
function ask(g){const s=now(g);if(g.end||!s||s.type!=='knock'||s.done||s.asked>=s.claims.length)return null;return s.claims[s.asked++];}
/* 고른다. knock·last는 'open'/'shut', event는 'a'/'b'. 결과 {k, text, facts}를 돌려준다. */
function choose(g,c){
 const s=now(g);if(g.end||!s||s.done)return null;let r;
 if(s.type==='event'){const e=EVENTS.find(x=>x.id===s.id);if(c!=='a'&&c!=='b')return null;const good=c===e.good;g.lamp=good?Math.min(LAMP_MAX,g.lamp+1):g.lamp-1;r={k:good?'good':'bad',text:good?e.win:g.soft&&e.softLose||e.lose,facts:good&&e.src?[{fact:'괭이갈매기는 울음소리가 고양이를 닮아 붙은 이름이다. 독도에서 번식하는 바닷새다.',src:e.src}]:[]};}
 else if(c!=='open'&&c!=='shut')return null;
 else if(s.type==='last'){const open=c==='open';if(open){g.opens++;g.pieces.push('gangchi');}r={k:open?'last-open':'last-shut',text:'',facts:[]};}
 else{
  const p=guest(s.id),wrong=s.claims.find(x=>!x.ok);
  if(c==='open'){g.opens++;
   if(s.shadow){g.lamp--;g.fooled++;r={k:'fooled',text:'문을 연다. 아무도 없다. 아니, 문밖의 어둠이 조금 더 짙다. 어둠이 '+p.name+'의 목소리로 속삭인다. “고마워. 하나 틀렸는데, 몰랐구나.” 등불 하나가 꺼졌다.',facts:[wrong]};}
   else{g.pieces.push(s.id);r={k:'welcome',text:p.thanks,facts:s.claims};}
  }else if(s.shadow){g.safe++;r={k:'safe',text:g.soft?'대답하지 않는다. 문밖에서 한숨 소리가 난다. “…들켰네. 수첩을 잘 읽었구나.” 그림자가 물러간다.':'대답하지 않는다. 문밖이 조용해진다. 이윽고 무언가 문을 천천히 쓸고 지나가는 소리가 난다. “…어떻게 알았지?” 그림자가 물러간다.',facts:[wrong]};}
  else{g.missed++;r={k:'missed',text:'문을 열지 않는다. 발소리가 한참 머뭇거리다 멀어진다. 창밖으로 '+p.name+'의 뒷모습이 안개에 묻힌다. 진짜였다.',facts:s.claims};}
 }
 s.done=c;g.last=r;
 if(g.lamp<=0){g.lamp=0;g.pend='dark';}else if(s.type==='last')g.pend=c==='shut'?(g.opens===0?'alone':'shut'):(g.missed===0&&g.fooled===0?'dawn':'pass');
 return r;
}
function next(g){const s=now(g);if(g.end||!s||!s.done)return g;if(g.pend){g.end=g.pend;return g;}g.i++;return g;}
// 수첩: 손님마다 확인할 사실
const notebook=()=>GUESTS.map(p=>({id:p.id,name:p.name,facts:p.claims.map(c=>({fact:c.fact,src:c.src}))}));
function cleanSave(o){o=o&&typeof o==='object'?o:{};const pick=(v,ok)=>Array.isArray(v)?[...new Set(v.filter(x=>typeof x==='string'&&ok.includes(x)))]:[];const n=o.nights;return{ends:pick(o.ends,Object.keys(ENDINGS)),pieces:pick(o.pieces,GUESTS.map(p=>p.id).concat('gangchi')),nights:typeof n==='number'&&isFinite(n)&&n>=1?Math.min(Math.floor(n),9999):0,sound:o.sound!==false,soft:o.soft===true};}
function record(save,g){const s=cleanSave(save),fresh=!s.ends.includes(g.end);if(fresh)s.ends.push(g.end);const got=g.end==='dark'?[]:g.pieces.filter(p=>!s.pieces.includes(p));s.pieces.push(...got);s.nights++;return{save:s,fresh,got};}

/* ───────── 화면 ───────── */
function boot(){
 const $=id=>document.getElementById(id),cv=$('room');if(!cv)return;const c=cv.getContext('2d');
 let save;try{save=cleanSave(JSON.parse(localStorage.getItem(KEY)||'{}'));}catch(e){save=cleanSave({});}
 const keep=()=>{try{localStorage.setItem(KEY,JSON.stringify(save));}catch(e){}};
 const calmOS=matchMedia('(prefers-reduced-motion: reduce)').matches,calm=()=>calmOS||save.soft;
 const mark=ms=>window.DokdoTapGuard&&window.DokdoTapGuard.mark(ms);
 let g=null,vw=0,vh=0,raf=0,open=0,openTo=0,scare=0,beamOff=0,typing=null,knockT=0,shown='';
 /* 소리: 바람, 노크, 지지직, 낮은 울림. 모두 합성음 */
 let ac=null,wind=null;
 const wake=()=>{if(!ac){const A=window.AudioContext||window.webkitAudioContext;if(A)try{ac=new A();}catch(e){}}if(ac&&ac.state==='suspended')ac.resume().catch(()=>{});};
 const noise=()=>{if(!noise.b){const b=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate),d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;noise.b=b;}const s=ac.createBufferSource();s.buffer=noise.b;return s;};
 function breeze(on){if(!ac)return;if(on&&save.sound&&!wind){const s=noise(),f=ac.createBiquadFilter(),v=ac.createGain(),l=ac.createOscillator(),lg=ac.createGain();s.loop=true;f.type='bandpass';f.frequency.value=330;f.Q.value=.8;v.gain.value=.05;l.frequency.value=.13;lg.gain.value=170;l.connect(lg).connect(f.frequency);s.connect(f).connect(v).connect(ac.destination);s.start();l.start();wind={s,l};}else if((!on||!save.sound)&&wind){wind.s.stop();wind.l.stop();wind=null;}}
 const tone=(f,d,v,type,to,at)=>{if(!ac||!save.sound)return;const o=ac.createOscillator(),a=ac.createGain(),t=ac.currentTime+(at||0);o.type=type||'sine';o.frequency.setValueAtTime(f,t);if(to)o.frequency.exponentialRampToValueAtTime(to,t+d);a.gain.setValueAtTime(.0001,t);a.gain.linearRampToValueAtTime(v,t+.01);a.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(a).connect(ac.destination);o.start(t);o.stop(t+d+.02);};
 const knock=low=>{const f=low?85:130;for(let i=0;i<3;i++){tone(f,.13,save.soft?.09:.2,'triangle',f*.55,i*.36);}};
 const hiss=()=>{if(!ac||!save.sound)return;const s=noise(),v=ac.createGain();v.gain.value=save.soft?.02:.045;s.connect(v).connect(ac.destination);s.start();s.stop(ac.currentTime+.7);};
 const SFX={fooled:()=>{tone(70,1.6,save.soft?.08:.17,'sawtooth',38);if(!save.soft)tone(1180,1,.02,'sine',1120);},welcome:()=>{[392,523,659].forEach((f,i)=>tone(f,.6,.06,'triangle',0,i*.13));},safe:()=>{if(!save.soft)tone(900,.8,.012,'sawtooth',500);tone(330,.7,.05,'sine',0,.8);},missed:()=>{tone(330,.7,.05,'sine',220);},good:()=>{tone(523,.4,.05,'triangle');tone(784,.6,.05,'triangle',0,.15);},bad:()=>{tone(90,1.2,save.soft?.07:.14,'sawtooth',45);}};

 /* 그림 */
 function size(){const r=cv.getBoundingClientRect(),d=Math.min(2,window.devicePixelRatio||1);vw=r.width;vh=r.height;cv.width=Math.round(vw*d);cv.height=Math.round(vh*d);c.setTransform(d,0,0,d,0,0);draw(performance.now()/1000);}
 function figure(kind,x,y,h,col){ // (x,y)=발밑 가운데
  c.save();c.translate(x,y);c.scale(h/200,h/200);c.fillStyle=col;c.beginPath();
  if(kind==='gangchi'){c.moveTo(-74,0);c.quadraticCurveTo(-70,-46,-18,-64);c.quadraticCurveTo(-8,-108,14,-116);c.quadraticCurveTo(46,-122,52,-98);c.quadraticCurveTo(62,-92,50,-86);c.quadraticCurveTo(40,-60,44,-30);c.quadraticCurveTo(60,-12,76,0);c.closePath();c.fill();c.beginPath();c.moveTo(-60,-6);c.lineTo(-104,-20);c.lineTo(-96,4);c.fill();c.restore();return;}
  c.moveTo(-52,0);c.quadraticCurveTo(-58,-96,-34,-122);c.quadraticCurveTo(0,-138,34,-122);c.quadraticCurveTo(58,-96,52,0);c.closePath();c.fill();
  c.beginPath();c.ellipse(0,-150,21,25,0,0,Math.PI*2);c.fill();
  if(kind==='gat'){c.beginPath();c.ellipse(0,-166,52,8,0,0,Math.PI*2);c.fill();c.fillRect(-19,-194,38,28);}
  else if(kind==='hat'){c.beginPath();c.moveTo(-26,-160);c.quadraticCurveTo(-27,-196,-10,-198);c.lineTo(12,-198);c.quadraticCurveTo(27,-194,26,-160);c.fill();c.beginPath();c.ellipse(-40,-164,24,6,.12,0,Math.PI*2);c.ellipse(40,-164,24,6,-.12,0,Math.PI*2);c.fill();}
  else if(kind==='hood'){c.beginPath();c.moveTo(-34,-124);c.quadraticCurveTo(-38,-190,0,-194);c.quadraticCurveTo(38,-190,34,-124);c.fill();}
  else if(kind==='coat'){c.beginPath();c.ellipse(0,-172,30,9,0,0,Math.PI*2);c.fill();c.fillRect(-20,-190,40,18);}
  c.restore();
 }
 function draw(t){
  if(!vw)return;const s=g&&now(g),lamp=g?g.lamp:2,q=calm();
  const bright=lamp>0?.28+lamp*.24:0,w=vw,h=vh,floorY=h*.86;
  let bg=c.createLinearGradient(0,0,0,h);bg.addColorStop(0,'#101a26');bg.addColorStop(1,'#0a1119');c.fillStyle=bg;c.fillRect(0,0,w,h);
  c.strokeStyle='#00000055';c.lineWidth=1.5;const pw=Math.max(34,w/14);for(let x=(w/2)%pw;x<w;x+=pw){c.beginPath();c.moveTo(x,0);c.lineTo(x,floorY);c.stroke();}
  c.fillStyle='#0b0f15';c.fillRect(0,floorY,w,h-floorY);
  // 창: 바다, 두 섬, 등대 불빛
  const win=(x,y,ww,hh)=>{c.save();c.beginPath();c.rect(x,y,ww,hh);c.clip();const dawn=g&&g.end&&g.end!=='dark';let sky=c.createLinearGradient(0,y,0,y+hh);sky.addColorStop(0,dawn?'#5a6f9a':'#152539');sky.addColorStop(1,dawn?'#f3b98a':'#2a4256');c.fillStyle=sky;c.fillRect(x,y,ww,hh);
   c.fillStyle='#0a141d';c.fillRect(x,y+hh*.74,ww,hh);c.beginPath();c.moveTo(x,y+hh*.76);c.lineTo(x+ww*.18,y+hh*.36);c.lineTo(x+ww*.3,y+hh*.3);c.lineTo(x+ww*.46,y+hh*.76);c.fill();c.beginPath();c.moveTo(x+ww*.54,y+hh*.76);c.lineTo(x+ww*.68,y+hh*.5);c.lineTo(x+ww*.84,y+hh*.47);c.lineTo(x+ww,y+hh*.76);c.fill();
   const lx=x+ww*.77,ly=y+hh*.4;c.fillStyle='#dfe8ea';c.fillRect(lx-2,ly,4,hh*.09);
   if(beamOff<=0){const a=q?2.7:t*.7,len=ww*1.4;c.fillStyle='rgba(255,240,190,.26)';c.beginPath();c.moveTo(lx,ly);c.lineTo(lx+Math.cos(a)*len,ly+Math.sin(a)*len*.22-8);c.lineTo(lx+Math.cos(a)*len,ly+Math.sin(a)*len*.22+16);c.fill();c.fillStyle='#fff4c4';c.beginPath();c.arc(lx,ly,3,0,7);c.fill();}
   c.fillStyle='rgba(190,210,220,.10)';for(let i=0;i<4;i++){const fx=x+((i*ww*.4+(q?0:t*9*(i%2?1:.6)))%(ww*1.6))-ww*.3;c.beginPath();c.ellipse(fx,y+hh*(.55+i*.09),ww*.36,hh*.07,0,0,7);c.fill();}
   c.restore();c.strokeStyle='#3a2c20';c.lineWidth=7;c.strokeRect(x,y,ww,hh);c.lineWidth=4;c.beginPath();c.moveTo(x+ww/2,y);c.lineTo(x+ww/2,y+hh);c.stroke();};
  const dh=h*.7,dw=Math.min(dh*.56,w*.4),dx=w/2-dw/2,dy=floorY-dh;
  if(w>330)win(Math.max(10,dx-dw*.94),h*.16,dw*.72,h*.3);
  // 문밖
  c.save();c.beginPath();c.rect(dx,dy,dw,dh);c.clip();let out=c.createLinearGradient(0,dy,0,floorY);out.addColorStop(0,'#24384a');out.addColorStop(1,'#101b26');c.fillStyle=out;c.fillRect(dx,dy,dw,dh);
  const k=s&&!g.end&&s.type!=='event'&&!s.done?s:null,seen=s&&s.done&&s.type!=='event'?s:null,who=k||seen;
  if(who&&!(seen&&(seen.done==='shut'))){const p=guest(who.id);const eyes=seen&&g.last&&g.last.k==='fooled';
   if(eyes&&save.soft){c.fillStyle='#0b141d';c.fillRect(dx,dy,dw,dh);}else if(eyes){c.fillStyle='#04070b';c.fillRect(dx,dy,dw,dh);const by=floorY-dh*.62,bl=!q&&Math.sin(t*1.7)>.97?.1:1;c.fillStyle='#dfe9e4';for(const e of[-1,1]){c.beginPath();c.ellipse(w/2+e*dw*.13,by,dw*.05,dw*.034*bl,0,0,7);c.fill();}}
   else{const real=seen&&g.last&&(g.last.k==='welcome'||g.last.k==='last-open');figure(p.look,w/2+(q?0:Math.sin(t*.8)*1.5),floorY+2,p.id==='gangchi'?dh*.62:dh*.84,real?'#3b2a1e':'#0a1119');if(real){c.fillStyle='#ffdf9e';const ey=p.id==='gangchi'?floorY-dh*.62*.5:floorY-dh*.84*.76,ex=p.id==='gangchi'?dh*.1:0;for(const e of p.id==='gangchi'?[0]:[-1,1]){c.beginPath();c.arc(w/2+ex+e*dh*.034,ey,2.6,0,7);c.fill();}}}}
  c.fillStyle='rgba(180,205,215,.09)';for(let i=0;i<5;i++){c.beginPath();c.ellipse(dx+((i*dw*.43+(q?0:t*12))%(dw*1.5))-dw*.25,floorY-dh*(.08+i*.13),dw*.42,dh*.05,0,0,7);c.fill();}
  c.restore();
  // 문짝(열리면 왼쪽으로 접힌다)
  const leaf=dw*(1-open*.86);c.fillStyle='#33251a';c.beginPath();c.moveTo(dx,dy);c.lineTo(dx+leaf,dy+open*dh*.05);c.lineTo(dx+leaf,floorY+open*dh*.03);c.lineTo(dx,floorY);c.closePath();
  const pane=[dx+leaf*.24,dy+dh*.13,leaf*.52,dh*.3];c.save();if(pane[2]>4){c.rect(pane[0]+pane[2],pane[1],-pane[2],pane[3]);}c.fill('evenodd');c.restore();
  if(pane[2]>4){c.fillStyle='rgba(170,195,205,.16)';c.fillRect(...pane);c.strokeStyle='#1f150d';c.lineWidth=5;c.strokeRect(...pane);c.lineWidth=3;c.beginPath();c.moveTo(pane[0]+pane[2]/2,pane[1]);c.lineTo(pane[0]+pane[2]/2,pane[1]+pane[3]);c.stroke();}
  c.strokeStyle='#1f150d';c.lineWidth=2;for(let i=1;i<4;i++){c.beginPath();c.moveTo(dx+leaf*i/4,dy+dh*.48);c.lineTo(dx+leaf*i/4,floorY-6);c.stroke();}
  c.fillStyle='#c9a35a';c.beginPath();c.arc(dx+leaf*.88,dy+dh*.55,Math.max(3,dw*.032*(1-open*.6)),0,7);c.fill();
  c.strokeStyle='#4a3827';c.lineWidth=9;c.strokeRect(dx-4,dy-4,dw+8,dh+10);
  // 책상과 등불
  const tx=Math.min(w-64,dx+dw+Math.max(58,dw*.52)),ty=floorY-h*.14;c.fillStyle='#2b1f15';c.fillRect(tx-46,ty,Math.max(110,w-tx+46),8);c.fillRect(tx-34,ty,7,h*.2);
  const fl=q?1:1+Math.sin(t*9)*.03+Math.sin(t*23)*.02;
  c.fillStyle='#8a7a5a';c.fillRect(tx-12,ty-6,24,6);c.fillRect(tx-9,ty-44,18,5);c.strokeStyle='#8a7a5a';c.lineWidth=2;c.strokeRect(tx-11,ty-39,22,33);
  if(bright>0){c.fillStyle='#ffd27a';c.beginPath();c.moveTo(tx-5,ty-10);c.quadraticCurveTo(tx-7,ty-22,tx,ty-32*fl);c.quadraticCurveTo(tx+7,ty-22,tx+5,ty-10);c.fill();}
  // 어둠과 빛
  const R=Math.max(w,h)*(.32+bright*.75)*fl,dark=c.createRadialGradient(tx,ty-20,10,tx,ty-20,R);dark.addColorStop(0,'rgba(255,190,90,'+(.26*bright).toFixed(3)+')');dark.addColorStop(.35,'rgba(60,34,12,'+(.12*bright).toFixed(3)+')');dark.addColorStop(1,'rgba(0,3,8,'+(.84-bright*.5).toFixed(3)+')');c.fillStyle=dark;c.fillRect(0,0,w,h);
  if(scare>0){c.fillStyle='rgba(0,0,0,'+(scare*.8).toFixed(3)+')';c.fillRect(0,0,w,h);}
 }
 let last=0;function loop(n){raf=0;const dt=Math.min(.05,(n-last)/1000||0);last=n;open+=(openTo-open)*Math.min(1,dt*3.2);scare=Math.max(0,scare-dt*1.2);
  if(g&&!g.end&&now(g)&&!now(g).done&&now(g).type!=='event'){knockT-=dt;if(knockT<=0){knockT=9;knock(now(g).type==='last');}}
  draw(n/1000);if(!document.hidden)raf=requestAnimationFrame(loop);}
 const go=()=>{if(!raf){last=performance.now();raf=requestAnimationFrame(loop);}};

 /* 글 */
 function type(text,done){ // 한 글자씩. 누르면 한꺼번에
  const el=$('story');shown=text;clearInterval(typing);el.textContent='';$('live').textContent=text;const end=()=>{clearInterval(typing);typing=null;el.textContent=text;$('skip').hidden=true;done&&done();};
  if(calm()){end();return;}let i=0;$('skip').hidden=false;typing=setInterval(()=>{i+=2;el.textContent=text.slice(0,i);if(i>=text.length)end();},34);type.end=end;
 }
 const finishTyping=()=>{if(typing&&type.end)type.end();};
 const panel=id=>{mark(450);for(const p of['title','play','ending'])$(p).hidden=p!==id;$(id).scrollTop=0;document.body.classList.toggle('playing',id==='play');};
 function lamps(){const b=$('lamps');b.replaceChildren();for(let i=0;i<LAMP_MAX;i++){const e=document.createElement('i');e.className=i<g.lamp?'on':'';b.append(e);}b.setAttribute('aria-label','등불 '+g.lamp+'개');}
 function buttons(list){mark(400);const b=$('choices');b.replaceChildren();for(const[label,cls,fn]of list){const e=document.createElement('button');e.type='button';e.className='n-btn '+cls;e.textContent=label;e.onclick=fn;b.append(e);}}
 function cite(el,facts,lead){el.replaceChildren();if(!facts.length){el.hidden=true;return;}el.hidden=false;const h=document.createElement('b');h.textContent=lead;el.append(h);const seen=[];for(const f of facts){if(f.lie){const d=document.createElement('p');d.className='n-lie';d.textContent='✕ 그림자의 말 · '+f.lie;el.append(d);}const p=document.createElement('p');p.textContent=(f.lie?'○ 맞는 사실 · ':'')+f.fact;el.append(p);if(!seen.includes(f.src))seen.push(f.src);}
  const s=document.createElement('small');s.append('출처 · ');seen.forEach((k,i)=>{if(i)s.append(', ');const a=document.createElement('a');a.href=SRC[k][1];a.target='_blank';a.rel='noopener noreferrer';a.textContent=SRC[k][0];s.append(a);});el.append(s);}
 function scene(){
  const s=now(g);openTo=0;beamOff=s.id==='beam'?1:0;$('clock').textContent=s.at;$('facts').hidden=true;lamps();$('said').replaceChildren();buttons([]);$('story').focus({preventScroll:true});
  if(s.type==='event'){const e=EVENTS.find(x=>x.id===s.id);if(e.id==='radio')hiss();type(e.text,()=>buttons([[e.a,'',()=>act('a')],[e.b,'',()=>act('b')]]));return;}
  knockT=9;knock(s.type==='last');
  if(s.type==='last'){type('새벽 다섯 시. 소리가 난다. 문 아래쪽에서.\n\n툭. 툭. 무언가 젖은 것이 바닥에 끌리는 소리. 사람 목소리는 들리지 않는다. 수첩을 넘겨 보지만, 마지막 수칙은 찢겨 있다.',()=>buttons([['문을 열어 준다','open',()=>act('open')],['열어 주지 않는다','shut',()=>act('shut')]]));return;}
  type('똑. 똑. 똑.\n\n'+guest(s.id).hello,knockButtons);
 }
 function knockButtons(){const s=now(g),list=[];if(s.asked<s.claims.length)list.push([s.asked?'한 번 더 물어본다':'말을 걸어 본다','talk',talk]);list.push(['문을 열어 준다','open',()=>act('open')],['열어 주지 않는다','shut',()=>act('shut')]);buttons(list);}
 function talk(){finishTyping();const x=ask(g);if(!x)return;const li=document.createElement('p');li.textContent=x.text;$('said').append(li);$('live').textContent=x.text;tone(210,.12,.03,'sine',180);knockButtons();li.scrollIntoView({block:'nearest'});const f=$('choices').querySelector('.talk')||$('said');f.focus({preventScroll:true});}
 const LEAD={fooled:'그림자가 틀린 것은 여기였어요',safe:'그림자가 틀린 것을 찾아냈어요',welcome:'자료에서 확인한 사실',missed:'손님의 말은 모두 맞았어요',good:'알아 두기'};
 function act(ch){
  finishTyping();const s=now(g),r=choose(g,ch);if(!r)return;buttons([]);$('said').replaceChildren();beamOff=s.id==='beam'&&r.k==='good'?0:beamOff;
  if(s.type==='last'){openTo=ch==='open'?1:0;const run=g;setTimeout(()=>{if(g!==run)return;next(g);finale();},ch==='open'&&!calm()?1300:300);return;}
  openTo=ch==='open'?1:0;if(r.k==='fooled'||r.k==='bad')if(!calm())scare=1;(SFX[r.k]||(()=>{}))();lamps();
  type(r.text,()=>{cite($('facts'),r.facts,LEAD[r.k]||'알아 두기');if(r.facts.length)$('live').textContent=r.text+' '+$('facts').textContent;buttons([[g.pend?'…':'다음','next',()=>{next(g);if(g.end)finale();else scene();}]]);const f=$('choices').firstElementChild;f&&f.focus({preventScroll:true});});
 }
 function finale(){
  const e=ENDINGS[g.end],r=record(save,g);save=r.save;keep();breeze(false);clearInterval(typing);panel('ending');openTo=g.end==='dawn'||g.end==='pass'?1:0;
  $('e-no').textContent='결말 '+save.ends.length+' / '+Object.keys(ENDINGS).length+(r.fresh?' · 새 결말!':'');$('e-name').textContent=e.name;$('e-text').textContent=e.text;
  cite($('e-facts'),g.end==='dark'?[]:[LAST],'이 이야기에 담긴 사실');
  $('e-sum').textContent='들인 손님 '+g.pieces.filter(p=>p!=='gangchi').length+'명 · 물리친 그림자 '+g.safe+' · 그림자에게 속은 일 '+g.fooled+' · 돌려보낸 진짜 손님 '+g.missed;
  $('e-got').textContent=r.got.length?'새 기억 조각 · '+r.got.map(p=>guest(p).piece).join(', '):'기억 조각 '+save.pieces.length+' / '+(GUESTS.length+1);
  if(g.end==='dawn')SFX.welcome();else if(g.end==='dark')SFX.bad();$('again').focus({preventScroll:true});size();
 }
 const sounds=()=>{for(const id of['sound','sound2']){$(id).textContent=save.sound?'소리 · 켜짐':'소리 · 꺼짐';$(id).setAttribute('aria-pressed',String(save.sound));}};
 function title(){
  const box=$('t-ends');box.replaceChildren();Object.keys(ENDINGS).forEach(k=>{const li=document.createElement('li'),on=save.ends.includes(k);li.className=on?'on':'';li.textContent=on?ENDINGS[k].name:'???';box.append(li);});
  const pb=$('t-pieces');pb.replaceChildren();GUESTS.concat(LAST).forEach(p=>{const li=document.createElement('li'),on=save.pieces.includes(p.id);li.className=on?'on':'';li.textContent=on?p.piece:'?';pb.append(li);});
  $('t-count').textContent=save.nights?save.nights+'번째 밤까지 지켰어요 · 결말 '+save.ends.length+'/5 · 기억 조각 '+save.pieces.length+'/8':'오늘이 첫 밤 근무예요.';
  sounds();
 }
 function start(soft,seed){if(typeof soft==='boolean'&&soft!==save.soft){save.soft=soft;keep();}wake();g=create(typeof seed==='number'?seed:(Math.random()*2**31)|0,save.soft);open=openTo=0;scare=0;panel('play');size();breeze(true);scene();go();}
 // 수첩
 const book=$('book');(()=>{const r=$('b-rules');RULES.forEach(x=>{const li=document.createElement('li');li.textContent=x;r.append(li);});const f=$('b-facts');for(const p of notebook()){const h=document.createElement('h3');h.textContent=p.name;const ul=document.createElement('ul');for(const x of p.facts){const li=document.createElement('li');li.textContent=x.fact;ul.append(li);}f.append(h,ul);}})();
 $('open-book').onclick=()=>{finishTyping();const s=g&&now(g);book.showModal();for(const h of book.querySelectorAll('h3'))h.classList.toggle('here',!!(s&&s.type==='knock'&&h.textContent===guest(s.id).name));const here=book.querySelector('.here');book.scrollTop=0;if(here)here.scrollIntoView({block:'center'});};
 $('close-book').onclick=()=>book.close();book.addEventListener('click',e=>{if(e.target===book)book.close();});
 $('skip').onclick=finishTyping;$('story').addEventListener('click',finishTyping);
 $('start').onclick=()=>start(false);$('start-soft').onclick=()=>start(true);$('again').onclick=()=>start();$('home').onclick=()=>{g=null;openTo=0;panel('title');title();size();$('start').focus({preventScroll:true});};
 $('leave').onclick=()=>{clearInterval(typing);typing=null;breeze(false);g=null;openTo=0;panel('title');title();size();$('start').focus({preventScroll:true});};
 $('sound').onclick=$('sound2').onclick=()=>{save.sound=!save.sound;keep();sounds();if(save.sound)wake();breeze(!!(g&&!g.end));};
 document.addEventListener('visibilitychange',()=>{if(document.hidden){breeze(false);}else{if(g&&!g.end){wake();breeze(true);}go();}});
 window.addEventListener('resize',size);if(window.ResizeObserver)new ResizeObserver(size).observe(cv);
 title();panel('title');size();go();
 api.test={start,get game(){return g;},finishTyping,get text(){return shown;}};
}
const api={KEY,SRC,GUESTS,LAST,RULES,EVENTS,ENDINGS,LAMP,LAMP_MAX,create,now,ask,choose,next,notebook,cleanSave,record,boot};
return api;
});
