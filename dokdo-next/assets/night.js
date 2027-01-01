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
 {id:'an',name:'안용복',look:'gat',piece:'어부의 노',hello:'파도 소리 사이로 거친 목소리가 들린다. “문 좀 여시오. 나는 안용복이라 하오.”',again:'익숙한 기침 소리. “또 왔소. 안용복이오. 오늘도 물길이 거칠구려.”',claims:[
  {q:920130,src:'an',say:'“1693년, 울릉도에서 고기를 잡다가 박어둔과 함께 일본으로 끌려갔소.”',lie:'“1693년, 제주도에서 고기를 잡다가 박어둔과 함께 일본으로 끌려갔소.”',fact:'안용복과 박어둔은 1693년 울릉도에서 물고기를 잡다가 일본으로 끌려갔다.'},
  {q:920132,src:'an',say:'“1696년에는 다시 일본으로 건너갔소.”',lie:'“1693년 뒤로는 두 번 다시 일본에 가지 않았소.”',fact:'안용복은 1696년에 다시 일본에 갔다.'},
  {q:920133,src:'an',say:'“내 이야기는 『숙종실록』에 적혀 있소.”',lie:'“내 이야기는 『세종실록』에 적혀 있소.”',fact:'안용복의 활동은 『숙종실록』에 기록되어 있다.'}],
  thanks:'안용복이 젖은 노를 벽에 기대 놓는다. “먼 길이었소. 그대가 기억해 주니 됐소.”'},
 {id:'shim',name:'울도군수 심흥택',look:'hat',piece:'군수의 붓',hello:'종이 스치는 소리. “급히 전할 보고가 있소. 심흥택이오.”',again:'먹 냄새가 문틈으로 먼저 들어온다. “심흥택이오. 아직 적지 못한 것이 남았소.”',claims:[
  {q:920162,src:'shim',say:'“나는 울도군을 맡은 군수요. 섬의 일을 살피고 있소.”',lie:'“나는 제주도를 맡은 군수요. 섬의 일을 살피고 있소.”',fact:'심흥택은 울도군수였다.'},
  {q:920161,src:'shim',say:'“독도의 상황을 위에 보고한 해는 1906년이오.”',lie:'“독도의 상황을 위에 보고한 해는 1406년이오.”',fact:'심흥택은 1906년에 독도 상황을 보고했다. 보고서에는 ‘본군 소속 독도’라고 적었다. 본군은 울도군이다.'}],
  thanks:'군수가 책상에 붓을 내려놓는다. “기록은 남아야 하오. 누군가 읽을 때까지.”'},
 {id:'light',name:'등대에서 온 사람',look:'coat',piece:'등대의 유리 조각',hello:'손전등 불빛이 문틈으로 흔들린다. “등대에서 왔어요. 문 좀 열어 주세요!”',again:'손전등이 세 번 깜박인다. “등대에서 왔어요. 오늘은 바람이 더 세네요!”',claims:[
  {q:920101,src:'facility',say:'“독도등대는 동도에 있잖아요. 거기서 오는 길이에요.”',lie:'“독도등대는 서도에 있잖아요. 거기서 오는 길이에요.”',fact:'독도등대는 동도에 있다.'},
  {q:920102,src:'facility',say:'“등대 빛은 지나가는 배가 위치를 알아보게 도와줘요.”',lie:'“등대 빛은 물고기를 섬으로 불러 모으려고 켜요.”',fact:'등대의 빛은 바다를 지나는 배가 위치를 알아보게 돕는다.'},
  {q:920231,src:'address',say:'“등대 주소요? 독도이사부길 63이에요.”',lie:'“등대 주소요? 독도안용복길 3이에요.”',fact:'독도등대의 주소는 독도이사부길 63이다.'}],
  thanks:'들어온 사람이 숨을 고른다. “불빛이 보여서 살았어요. 이 유리 조각, 가지고 계세요.”'},
 {id:'west',name:'서도에 다녀온 집배원',look:'coat',piece:'서도에서 온 엽서',hello:'문고리가 살짝 돌아갔다 멈춘다. “편지 왔어요. 서도에 다녀오는 길이에요.”',again:'종이 봉투가 문을 톡톡 친다. “편지가 한 통 더 있었어요. 집배원이에요.”',claims:[
  {q:920229,src:'address',say:'“편지를 전하고 왔어요. 주민숙소 주소는 독도안용복길 3이에요.”',lie:'“편지를 전하고 왔어요. 주민숙소 주소는 독도이사부길 63이에요.”',fact:'서도 주민숙소의 주소는 독도안용복길 3이다.'},
  {q:920238,src:'location',say:'“독도의 두 큰 섬 가운데 서도가 더 높아요.”',lie:'“독도의 두 큰 섬 가운데 동도가 더 높아요.”',fact:'두 큰 섬 가운데 서도가 동도보다 더 높다.'}],
  thanks:'“고마워요. 편지를 다 전했더니 밤이 깊었네요.” 엽서 한 장이 책상 위에 놓인다.'},
 {id:'bird',name:'새를 살피는 연구원',look:'hood',piece:'새를 그린 쪽지',hello:'“계세요? 새를 살피러 온 연구원이에요. 안개 때문에 길을 잃었어요.”',again:'날갯짓 같은 소리가 먼저 난다. “저예요, 새를 살피는 연구원. 오늘도 늦었네요.”',claims:[
  {q:920066,src:'reserve',say:'“괭이갈매기는 독도에서 알을 낳고 새끼를 길러요.”',lie:'“괭이갈매기는 독도에서 잠깐 쉬기만 하고 알은 낳지 않아요.”',fact:'괭이갈매기는 독도에서 알을 낳고 새끼를 기른다.'},
  {q:920067,src:'reserve',say:'“바다제비와 슴새도 독도에서 번식하는 새예요.”',lie:'“바다제비와 슴새는 독도에서 번식하지 않아요.”',fact:'괭이갈매기·바다제비·슴새는 독도에서 번식하는 바닷새다.'}],
  thanks:'연구원이 새를 그린 쪽지를 건넨다. “덕분에 길을 찾았어요. 오늘 본 새를 그렸어요.”'},
 {id:'order',name:'대한제국 전령',look:'hat',piece:'칙령의 두루마리',hello:'말발굽 소리가 날 리 없는데, 문밖에서 숨찬 목소리가 외친다. “칙령이오!”',again:'숨소리가 문밖에서 멎는다. “전령이오! 지난밤에 다 전하지 못한 말이 있소.”',claims:[
  {q:920151,src:'decree',say:'“칙령 제41호요. 울도군이 울릉전도와 죽도, 석도를 맡는다 하였소.”',lie:'“칙령 제41호요. 울도군이 제주도와 거제도를 맡는다 하였소.”',fact:'칙령(황제의 명령) 제41호는 울도군이 울릉전도·죽도·석도를 맡는다고 적었다. 대한민국 외교부는 석도를 오늘날의 독도로 풀이한다.'},
  {q:920142,src:'decree',say:'“울릉도의 이름을 울도로 바꾼다 하였소.”',lie:'“울릉도의 이름을 거제도로 바꾼다 하였소.”',fact:'칙령 제41호는 울릉도의 이름을 울도로 바꾸었다.'}],
  thanks:'전령이 두루마리를 펼쳐 보인다. 먹 냄새가 난다. “1900년의 밤에서 달려왔소.”'},
 {id:'name',name:'바위 이름을 적는 사람',look:'coat',piece:'이름 적은 종이',hello:'돌을 두드리듯 가벼운 노크. “바위 이름을 적으러 다니는 사람입니다.”',again:'연필 깎는 소리가 나다가 멈춘다. “바위 이름을 적는 사람입니다. 아직 빈칸이 많아요.”',claims:[
  {q:920193,src:'names',say:'“가제바위의 ‘가제’는 강치를 부르던 옛 이름이지요.”',lie:'“가제바위의 ‘가제’는 고래를 부르던 옛 이름이지요.”',fact:'가제바위의 ‘가제’는 강치의 옛 이름이다.'},
  {q:920197,src:'names',say:'“탕건봉은 서도에 있습니다. 머리에 쓰던 탕건을 닮았지요.”',lie:'“탕건봉은 동도에 있습니다. 머리에 쓰던 탕건을 닮았지요.”',fact:'탕건봉은 서도에 있고, 옛날 머리쓰개인 탕건을 닮아 붙은 이름이다.'}],
  thanks:'그가 바위 이름을 적은 종이를 쥐여 준다. “이름을 부르면, 사라진 것도 잠깐 돌아옵니다.”'}
];
const LAST={id:'gangchi',name:'강치',look:'gangchi',piece:'젖은 발자국',q:920093,src:'gangchi',fact:'강치는 독도에 무리 지어 살았지만 지금은 사라진 바다 동물이다. 사람들이 지나치게 많이 잡은 일이 강치가 사라지는 데 큰 영향을 주었다.'};
/* 일곱 밤. 밤마다 수칙이 하나씩 바뀐다. need=새벽까지 바르게 가려야 할 노크 수 */
const NIGHTS=[
 {name:'첫째 밤',title:'틀린 말',need:3,rule:'그림자는 사람을 흉내 내지만 독도 이야기를 하나 틀린다. 수첩과 맞춰 볼 것.'},
 {name:'둘째 밤',title:'젖은 손님',need:3,rule:'말이 모두 맞아도 발자국을 볼 것. 문 쪽으로 또렷하면 손님이다. 거꾸로 찍혔거나 아예 없으면 그림자다.'},
 {name:'셋째 밤',title:'젖은 수첩',need:4,rule:'수첩 두 쪽이 물에 젖었다. 진짜 손님을 들이면 젖은 쪽을 하나씩 다시 적어 준다.'},
 {name:'넷째 밤',title:'둘이 함께',need:4,rule:'둘이 함께 오면 그중 하나는 그림자다. 한 명만 들일 것. 혼자 온 손님은 발자국도 볼 것.'},
 {name:'다섯째 밤',title:'귀띔',need:4,rule:'가장 먼저 들인 손님이 귀띔을 해 준다. 그 귀띔은 이 밤 내내 맞거나 내내 틀린다. 처음 몇 번은 수첩과 맞춰 볼 것. 젖어서 못 읽는 쪽은 귀띔을 믿을지 정할 것.'},
 {name:'여섯째 밤',title:'정전',need:4,rule:'전기가 나갔다. 두 번째 말을 들으려면 등불 하나를 써야 한다. 그림자를 물리치면 등불 하나가 돌아온다.'},
 {name:'일곱째 밤',title:'마지막 문',need:5,rule:'지난밤의 수칙이 모두 찾아온다. 새벽 네 시에는 그동안 들인 손님들과 함께 마지막 문을 지킬 것.'}
];
const HOME='진짜 집에서는 모르는 사람에게 문을 열지 않아요';
// 발자국. 진짜는 젖어 있어도 문 쪽으로 이어진다.
const FEET={good:['문 쪽으로 신발 자국이 또렷하게 이어진다.','물이 흥건하지만, 신발 자국은 문 쪽으로 이어진다.','모래 묻은 발자국 둘이 문 앞에 나란히 멈춰 있다.'],bad:['발자국이 거꾸로 찍혀 있다. 뒤꿈치가 문 쪽이다.','바닥이 깨끗하다. 비가 오는데 발자국이 하나도 없다.','물웅덩이만 있고 발자국은 아예 없다.']};
const DAWN=['','바람이 잠깐 멎는다. 어젯밤과 같은 자리에서 소리가 난다.','젖은 수첩 위로 물방울이 하나 떨어진다. 문밖에서도 물 떨어지는 소리가 난다.','이번에는 혼자다. 발소리가 사람보다 낮은 곳에서 난다.','방 안의 손님도 입을 다문다. 아무도 귀띔하지 않는다.','등불이 한 번 흔들린다. 소리는 서두르지 않는다.','이제는 아는 소리다. 여섯 밤 동안 들은 소리다.'];
const RULES=[
 '문밖의 손님에게는 먼저 말을 걸 것.',
 '진짜 손님을 두 번 돌려보내지 말 것. 두 번째부터는 등불이 하나씩 꺼진다.',
 '무전기에서 내 목소리가 들리면, 대답하지 말 것.',
 '등대 불이 꺼지면, 등불을 들어 대신 비출 것.',
 '지붕에서 고양이 소리가 나도 놀라지 말 것.',
 '시계가 거꾸로 돌면, 지금 시각을 소리 내어 읽을 것.',
 '창에 비친 내가 늦게 움직이면, 먼저 손을 흔들 것.',
 '새벽 다섯 시, 문 아래쪽에서 두드리는 소리가 나면 ……  (여기서 종이가 찢겨 있다)'
];
// 노크 사이에 생기는 일. good=수칙대로 한 선택
const EVENTS=[
 {id:'radio',text:'무전기가 저절로 켜진다. 지지직— 그리고 목소리가 들린다. 내 목소리다. “…여보세요? 거기 누구 있어요?”',a:'대답한다',b:'대답하지 않는다',good:'b',
  win:'숨을 참고 기다린다. 목소리가 작게 웃더니 꺼진다. 등불이 조금 밝아졌다.',lose:'“여기 있어요.” 하고 말하자 무전기가 똑같이 따라 한다. “여기 있어요. 여기 있어요. 여기—” 등불 하나가 꺼졌다.',softLose:'“여기 있어요.” 하고 말하자 무전기가 메아리처럼 따라 한다. 그러고는 뚝 끊긴다. 등불 하나가 꺼졌다.'},
 {id:'beam',text:'창밖을 쓸고 지나가던 등대 불빛이 멈춘다. 그리고 꺼진다. 바다가 통째로 사라진 것처럼 깜깜하다.',a:'등불을 들어 창밖을 비춘다',b:'커튼을 닫고 숨는다',good:'a',
  win:'등불을 높이 든다. 어둠 속에서 작은 배 한 척이 뱃머리를 돌린다. 잠시 뒤 등대가 다시 켜진다.',lose:'커튼을 닫자 방 안쪽이 더 어두워진다. 등 뒤에서 누군가 커튼을 닫는 소리가 한 번 더 났다. 등불 하나가 꺼졌다.',softLose:'커튼을 닫자 방 안쪽이 더 어두워진다. 바다가 보이지 않으니 마음이 불안하다. 등불 하나가 꺼졌다.'},
 {id:'roof',text:'지붕 위에서 소리가 난다. 야옹. 야아옹. 한 마리가 아니다. 이 섬에 고양이가 있었나?',a:'불을 끄고 책상 밑에 숨는다',b:'창을 열고 지붕을 본다',good:'b',
  win:'지붕 끝에 하얀 새들이 나란히 앉아 있다. 괭이갈매기다. 울음소리가 고양이를 닮아 붙은 이름이다. 마음이 놓이자 등불이 밝아진다.',lose:'불을 끄자마자 후회한다. 어둠 속에서는 모든 소리가 가까워진다. 등불 하나가 다시 켜지지 않는다.',src:'reserve'},
 {id:'clock',text:'째깍. 째깍. 벽시계 바늘이 천천히 거꾸로 돈다. 아까 지나간 시간이 다시 온다.',a:'지금 시각을 소리 내어 읽는다',b:'바늘이 멈출 때까지 지켜본다',good:'a',
  win:'또박또박 시각을 읽는다. 바늘이 뚝 멈추더니 앞으로 간다. 등불이 조금 밝아졌다.',lose:'바늘을 따라 눈이 돈다. 정신을 차리니 등불 하나가 꺼져 있다.'},
 {id:'glass',text:'창에 비친 내가 나보다 조금 늦게 움직인다. 고개를 돌리면, 한 박자 뒤에 따라 돌린다.',a:'움직이지 않고 버틴다',b:'먼저 손을 흔든다',good:'b',
  win:'손을 흔들자 창 속의 내가 허둥지둥 따라 흔든다. 그러고는 박자가 맞는다. 등불이 조금 밝아졌다.',lose:'가만히 있자 창 속의 내가 먼저 웃는다. 등불 하나가 꺼졌다.',softLose:'가만히 있자 창에 김이 서려 아무것도 보이지 않는다. 등불 하나가 꺼졌다.'}
];
const ENDINGS={
 dawn:{name:'모두 기억한 밤',text:'문을 열자 젖은 발자국 하나가 문턱을 넘는다. 강치다. 아무 말 없이 난로 곁에 앉아 있다가, 첫 햇살이 들자 고개를 한 번 숙이고 사라진다.\n\n수첩의 찢긴 자리에 글씨가 떠오른다.\n‘문을 열어 줄 것. 기억하러 온 것이니.’\n\n그림자는 잊힌 자리에 생긴다. 오늘 밤, 이 섬에는 그림자가 없다.'},
 pass:{name:'강치가 지나간 새벽',text:'문을 열자 젖은 발자국이 문턱을 넘는다. 강치다. 난로 곁에 앉아 빈 의자들을 가만히 바라본다.\n\n오늘 밤 놓친 것이 하나쯤 있었다는 것을 아는 눈치다.\n\n해가 뜨자 발자국만 남았다. 다음 밤에는 모두 알아볼 수 있을까.'},
 shut:{name:'끝내 열지 않은 문',text:'소리는 한참 더 이어지다 멈춘다.\n\n아침에 문을 여니 문턱에 작은 물웅덩이가 있다. 발자국은 바다 쪽으로 이어져 있다. 사람의 발자국은 아니다.\n\n바다 쪽에서 낮은 울음소리가 들린 것 같다. 누구였을까. 다음에는 열어 줄 수 있을까.'},
 alone:{name:'아무도 들이지 않은 밤',came:'문을 열자 젖은 발자국 하나가 문턱 앞에서 멈춘다. 강치다. 빈 의자들을 한참 바라보다가 바다로 돌아간다.\n\n',text:'손님을 한 명도 들이지 못했다. 그렇게 아침이 왔다.\n\n근무 일지를 펼친다. 적을 것이 없다. 이름도, 이야기도.\n\n빈 종이 위에 그림자 하나가 천천히 앉는다. 그림자는 비어 있는 곳을 가장 좋아한다.'},
 dark:{name:'문밖의 사람',text:'마지막 등불이 꺼진다.\n\n눈을 떠 보니 춥다. 안개 속이다. 눈앞에 문이 있고, 문틈으로 따뜻한 불빛이 새어 나온다.\n\n안에서 누군가 수첩을 넘기는 소리가 들린다. 문을 두드린다. 똑. 똑. 똑.\n\n“문 좀 열어 주세요. 저는… 저는 누구였죠?”\n\n그때 등대 불빛이 한 바퀴 돌아온다. 손에 쥔 수첩이 바람에 펼쳐진다.\n‘괜찮다. 다시 읽고, 다시 불을 켜면 된다.’'}
};
function rng(seed){let s=seed>>>0||1;return()=>{s=(s+0x6D2B79F5)>>>0;let t=s;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296;};}
const mix=(a,R)=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(R()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;};

/* 하룻밤. 안용복은 늘 온다. 밤 번호(1~7)에 따라 손님이 오는 방식이 달라진다. friends=지난밤들에 들인 손님 */
function create(seed,soft,night,friends){
 const n=Math.max(1,Math.min(7,night||1)),pals=(friends||[]).filter(x=>GUESTS.some(p=>p.id===x)),R=rng(seed||1),crowd=n===4||n===7?7:5,ids=mix([GUESTS[0],...mix(GUESTS.slice(1),R).slice(0,crowd-1)],R),ev=mix(n===1?EVENTS.slice(0,3):EVENTS,R).slice(0,2),steps=[];
 // 문 앞에 오는 차례 다섯. pair는 둘이 함께 온다.
 const slots=n===4?['foot',...mix(['foot','foot','pair','pair'],R)]:n===7?['foot','pair','cost','pair','wet']:Array.from({length:5},(_,i)=>n===2?'foot':n===6?'cost':n===3&&i>2||n===5&&i===4?'wet':'solo'),solo=slots.map((x,i)=>x==='pair'?-1:i).filter(i=>i>=0);
 const count=n<3||n===7?2:n===4?1+(R()<.5?1:0):2+(R()<.5?1:0);let bad;
 // 젖은 쪽을 채워 주거나 귀띔할 진짜 손님이 앞에 꼭 있게 한다
 do bad=mix(solo,R).slice(0,count);while(n===3&&(bad.filter(i=>i<3).length>2||bad.filter(i=>i<4).length>2)||n===5&&bad.includes(0)&&bad.includes(1));
 const say=(c,lie)=>({ok:!lie,text:lie?c.lie:c.say,lie:lie?c.lie:null,fact:c.fact,src:c.src,q:c.q}),wet=[];let k=0,feet=0;
 slots.forEach((kind,i)=>{
  if(kind==='pair'){const two=[ids[k++],ids[k++]],real=R()<.5?0:1;steps.push({type:'pair',ids:two.map(p=>p.id),real,claims:two.map((p,j)=>({...say(mix(p.claims,R)[0],j!==real),who:p.id})),asked:0,done:null});}
  else{
   const p=ids[k++],isBad=bad.includes(i),cs=mix(p.claims,R).slice(0,2),prints=kind==='foot'||n===7,byFoot=prints&&isBad&&(feet++===0||R()<.5),liar=isBad&&!byFoot?Math.floor(R()*2):-1,s={type:'knock',id:p.id,shadow:isBad,claims:cs.map((c,j)=>say(c,j===liar)),asked:0,done:null};
   if(prints){s.foot={ok:!byFoot,text:FEET[byFoot?'bad':'good'][Math.floor(R()*3)]};s.looked=0;}
   if(kind==='cost')s.cost=true;if(kind==='wet')wet.push(p.id);steps.push(s);
  }
  if(i===1)steps.push({type:'event',id:ev[0].id,done:null});if(i===3)steps.push({type:'event',id:ev[1].id,done:null});
 });
 if(n===7){ // 마지막 문: 세 말 가운데 틀린 하나. 들인 손님 하나가 제 말을 가려 준다
  const own=mix(GUESTS.filter(p=>pals.includes(p.id)),R)[0],rest=mix(GUESTS.filter(p=>p!==own),R),three=own?[own,rest[0],rest[1]]:rest.slice(0,3);
  steps.push({type:'gate',claims:mix(three.map((p,j)=>({...say(mix(p.claims,R)[0],j===1),who:p.id,known:!!own&&j===0})),R),asked:0,done:null});
 }
 steps.push({type:'last',id:'gangchi',done:null});
 const HOURS=n===7?['22:00','22:40','23:30','00:20','01:10','02:00','03:00','04:00','05:00']:['22:00','22:50','23:40','00:30','01:20','02:20','03:20','05:00'];steps.forEach((s,i)=>s.at=HOURS[i]);
 return{night:n,steps,soft:soft===true,i:0,lamp:n===6?LAMP_MAX:LAMP,pals,wet,dried:[],inside:[],truth:R()<.5,right:0,pieces:[],opens:0,fooled:0,missed:0,safe:0,end:null,last:null};
}
// 다음 밤으로 가려면: 바르게 가린 노크가 need번 넘고, 속은 일과 돌려보낸 일이 각각 한 번까지. 일곱째 밤은 마지막 문도 지켜야 한다
const clear=g=>(g.end==='dawn'||g.end==='pass')&&g.right>=NIGHTS[g.night-1].need&&g.fooled<2&&g.missed<2&&(g.night<7||g.gate);
/* 다섯째 밤의 귀띔: 가장 먼저 들인 손님이 밤새 맞히거나 밤새 틀린다 */
function tip(g){const s=now(g);if(g.night!==5||!g.inside.length||!s||s.type!=='knock')return null;const bad=s.shadow===g.truth,who=guest(g.inside[0]),old=['an','shim','order'].includes(who.id);return{who:who.id,bad,text:who.name+'이 귀띔한다. '+(bad?old?'“저 말에는 틀린 것이 있소. 열지 마시오.”':'“저 말에는 틀린 것이 있어요. 열지 마세요.”':old?'“저 손님은 믿어도 되오.”':'“저 손님은 믿어도 돼요.”')};}
const guest=id=>id==='gangchi'?LAST:GUESTS.find(p=>p.id===id);
const now=g=>g.steps[g.i];
// 말을 건다: 두 번까지. 첫 번째 말, 두 번째 말이 차례로 나온다.
// 정전인 밤의 두 번째 말은 등불 하나를 쓴다. 마지막 등불은 쓰지 않는다.
const canAsk=g=>{const s=now(g);return!!s&&!g.end&&(s.type==='knock'||s.type==='pair')&&!s.done&&s.asked<s.claims.length&&!(s.cost&&s.asked&&g.lamp<2);};
function ask(g){if(!canAsk(g))return null;const s=now(g);if(s.cost&&s.asked)g.lamp--;return s.claims[s.asked++];}
function look(g){const s=now(g);if(g.end||!s||!s.foot||s.done||s.looked)return null;s.looked=1;return s.foot;}
// 진짜를 들이면 방에 남는다. 젖은 쪽이 있으면 하나를 다시 적어 준다(다섯째 밤은 귀띔만 한다).
function welcome(g,id){g.opens++;g.right++;g.pieces.push(id);g.inside.push(id);if(g.night===5)return null;const page=g.wet.find(x=>!g.dried.includes(x)&&!g.steps.some(s=>s.id===x&&s.done));if(page)g.dried.push(page);return page||null;}
// 진짜를 돌려보낸 값: 첫 번째는 그냥 지나가고 두 번째부터 등불이 꺼진다
function miss(g){g.missed++;if(g.missed>1)g.lamp--;}
const lost=g=>g.missed>1?' 등불 하나가 꺼졌다.':'';
/* 고른다. knock·last는 'open'/'shut', pair는 'left'/'right'/'none', event는 'a'/'b', gate는 'c0'~'c2'. 결과 {k, text, facts}를 돌려준다. */
function choose(g,c){
 const s=now(g);if(g.end||!s||s.done)return null;let r;
 if(s.type==='event'){const e=EVENTS.find(x=>x.id===s.id);if(c!=='a'&&c!=='b')return null;const good=c===e.good;g.lamp=good?Math.min(LAMP_MAX,g.lamp+1):g.lamp-1;r={k:good?'good':'bad',text:good?e.win:g.soft&&e.softLose||e.lose,facts:good&&e.src?[{fact:'괭이갈매기는 울음소리가 고양이를 닮아 붙은 이름이다. 독도에서 번식하는 바닷새다.',src:e.src}]:[]};}
 else if(s.type==='gate'){
  const x=s.claims[['c0','c1','c2'].indexOf(c)],lie=s.claims.find(y=>!y.ok);if(!x||x.known)return null;
  if(!x.ok){g.right++;g.gate=true;g.lamp=Math.min(LAMP_MAX,g.lamp+1);r={k:'safe',text:'“그 말이 틀렸다.” 말이 떨어지자 사방의 노크가 한꺼번에 멎는다. 들인 손님들의 등불이 창마다 켜진다.',facts:[lie]};}
  else{g.fooled++;g.lamp--;r={k:'bad',text:'그 말은 맞는 말이었다. 그림자들이 낮게 웃는다. 등불 하나가 꺼졌다.',facts:[lie]};}
 }
 else if(s.type==='pair'){
  if(!['left','right','none'].includes(c))return null;const i=c==='left'?0:c==='right'?1:-1,p=guest(s.ids[s.real]),lie=s.claims.find(x=>!x.ok),ok=s.claims[s.real];
  if(i<0){miss(g);r={k:'missed',text:'둘 다 들이지 않는다. 발소리 하나가 머뭇거리다 멀어진다. 다른 하나는 처음부터 소리가 없었다. '+p.name+', 진짜였다.'+lost(g),facts:[lie,ok]};}
  else if(i===s.real){welcome(g,p.id);r={k:'welcome',who:p.id,text:'한 명만 안으로 들인다. 옆에 서 있던 그림자가 벽에 스미듯 사라진다.\n\n'+p.thanks,facts:[lie,ok]};}
  else{g.opens++;g.lamp--;g.fooled++;r={k:'fooled',text:'문을 열자 들어온 것은 찬 바람뿐이다. 진짜 손님은 놀라 물러섰다. 어둠이 속삭인다. “고마워. 둘 중에 나를 골랐구나.” 등불 하나가 꺼졌다.',facts:[lie]};}
 }
 else if(c!=='open'&&c!=='shut')return null;
 else if(s.type==='last'){const open=c==='open';if(open){g.opens++;if(g.inside.length)g.pieces.push('gangchi');else g.came=true;}r={k:open?'last-open':'last-shut',text:'',facts:[]};}
 else{
  const p=guest(s.id),wrong=s.claims.find(x=>!x.ok);
  if(c==='open'){
   if(s.shadow){g.opens++;g.lamp--;g.fooled++;r={k:'fooled',text:'문을 연다. 아무도 없다. 아니, 문밖의 어둠이 조금 더 짙다. 어둠이 '+p.name+'의 목소리로 속삭인다. “'+(wrong?'고마워. 하나 틀렸는데, 몰랐구나.':'고마워. 발밑은 안 봤구나.')+'” 등불 하나가 꺼졌다.',facts:wrong?[wrong]:s.claims,foot:!wrong};}
   else{const page=welcome(g,s.id);r={k:'welcome',who:s.id,text:p.thanks+(page?'\n\n그러고는 젖은 수첩을 보더니 「'+guest(page).name+'」 쪽을 다시 적어 준다.':''),facts:s.claims};}
  }else if(s.shadow){g.safe++;g.right++;const lit=s.cost&&g.lamp<LAMP_MAX;if(lit)g.lamp++;r={k:'safe',text:(g.soft?'대답하지 않는다. 문밖에서 한숨 소리가 난다. “…들켰네. '+(wrong?'수첩을 잘 읽었구나':'발밑까지 봤구나')+'.” 그림자가 물러간다.':'대답하지 않는다. 문밖이 조용해진다. 이윽고 무언가 문을 천천히 쓸고 지나가는 소리가 난다. “…어떻게 알았지?” 그림자가 물러간다.')+(lit?' 등불 하나가 돌아왔다.':''),facts:wrong?[wrong]:s.claims,foot:!wrong};}
  else{miss(g);r={k:'missed',text:'문을 열지 않는다. 발소리가 한참 머뭇거리다 멀어진다. 창밖으로 '+p.name+'의 뒷모습이 안개에 묻힌다. 진짜였다.'+lost(g),facts:s.claims};}
 }
 s.done=c;g.last=r;
 if(g.lamp<=0){g.lamp=0;g.pend='dark';}else if(s.type==='last')g.pend=!g.inside.length?'alone':c==='shut'?'shut':(g.missed===0&&g.fooled===0?'dawn':'pass');
 return r;
}
function next(g){const s=now(g);if(g.end||!s||!s.done)return g;if(g.pend){g.end=g.pend;return g;}g.i++;return g;}
/* level: 다음에 지킬 밤(1~7), 8이면 일곱 밤을 모두 지킴. friends: 지킨 밤에 들인 손님 */
// 수첩: 손님마다 확인할 사실
const notebook=()=>GUESTS.map(p=>({id:p.id,name:p.name,facts:p.claims.map(c=>({fact:c.fact,src:c.src}))}));
function cleanSave(o){o=o&&typeof o==='object'?o:{};const pick=(v,ok)=>Array.isArray(v)?[...new Set(v.filter(x=>typeof x==='string'&&ok.includes(x)))]:[];const n=o.nights;return{ends:pick(o.ends,Object.keys(ENDINGS)),pieces:pick(o.pieces,GUESTS.map(p=>p.id).concat('gangchi')),nights:typeof n==='number'&&isFinite(n)&&n>=1?Math.min(Math.floor(n),9999):0,sound:o.sound!==false,soft:o.soft===true,level:typeof o.level==='number'&&o.level>=1?Math.min(8,Math.floor(o.level)):1,friends:pick(o.friends,GUESTS.map(p=>p.id))};}
function record(save,g){const s=cleanSave(save),fresh=!s.ends.includes(g.end);if(fresh)s.ends.push(g.end);const got=g.end==='dark'?[]:g.pieces.filter(p=>!s.pieces.includes(p));s.pieces.push(...got);s.nights++;const won=clear(g),first=won&&s.level===g.night;if(first)s.level++;if(won)s.friends=[...new Set(s.friends.concat(g.inside))];return{save:s,fresh,got,won,first};}

/* ───────── 화면 ───────── */
function boot(){
 const $=id=>document.getElementById(id),cv=$('room');if(!cv)return;const c=cv.getContext('2d');
 let save;try{save=cleanSave(JSON.parse(localStorage.getItem(KEY)||'{}'));}catch(e){save=cleanSave({});}
 const keep=()=>{try{localStorage.setItem(KEY,JSON.stringify(save));}catch(e){}};
 const calmOS=matchMedia('(prefers-reduced-motion: reduce)').matches,calm=()=>calmOS||save.soft;
 const mark=ms=>window.DokdoTapGuard&&window.DokdoTapGuard.mark(ms);
 let g=null,vw=0,vh=0,raf=0,open=0,openTo=0,scare=0,beamOff=0,typing=null,knockT=0,shown='',picked=0,on=false;
 /* 소리: 바람, 노크, 지지직, 낮은 울림. 모두 합성음 */
 let ac=null,wind=null;
 const wake=()=>{if(!ac){const A=window.AudioContext||window.webkitAudioContext;if(A)try{ac=new A();}catch(e){}}if(save.sound&&window.DokdoLoud)window.DokdoLoud();if(ac&&ac.state!=='running')ac.resume().catch(()=>{});};
 const noise=()=>{if(!noise.b){const b=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate),d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;noise.b=b;}const s=ac.createBufferSource();s.buffer=noise.b;return s;};
 function breeze(on){if(!ac)return;if(on&&save.sound&&!wind){const s=noise(),f=ac.createBiquadFilter(),v=ac.createGain(),l=ac.createOscillator(),lg=ac.createGain();s.loop=true;f.type='bandpass';f.frequency.value=330;f.Q.value=.8;v.gain.value=.05;l.frequency.value=.13;lg.gain.value=170;l.connect(lg).connect(f.frequency);s.connect(f).connect(v).connect(ac.destination);s.start();l.start();wind={s,l};}else if((!on||!save.sound)&&wind){wind.s.stop();wind.l.stop();wind=null;}}
 /* 스산한 배경음: 어긋난 낮은 음, 드문드문 울리는 오르골, 멀리서 미끄러지는 가는 소리. 받아 오는 파일은 없고 가락도 새로 지었다.
    갑자기 커지는 소리는 넣지 않는다. 밤이 깊고 등불이 적을수록 조금 짙어진다. 약하게 하기를 고르면 절반만 낸다. */
 const TUNE=[[659.26,0],[622.25,2.6],[523.25,5.4],[493.88,9],[440,11.6],[415.3,15.2],[493.88,18.4],[329.63,22.2]],BAR=28;let mus=null;
 function music(){
  const G=v=>{const x=ac.createGain();x.gain.value=v;return x;},O=(type,f)=>{const o=ac.createOscillator();o.type=type;o.frequency.value=f;o.start();return o;};
  const out=G(0),low=ac.createBiquadFilter(),pad=G(.5),box=G(.5),echo=ac.createDelay(2),back=G(.5),wet=G(.55);low.type='lowpass';low.frequency.value=300;
  pad.connect(low).connect(out);for(const[f,v,k]of[[55,.3,'sine'],[82.41,.16,'triangle'],[82.9,.15,'triangle'],[116.54,.05,'sine'],[110.6,.08,'triangle']]){const x=G(v);O(k,f).connect(x).connect(pad);}
  const sway=G(.16);O('sine',.06).connect(sway).connect(pad.gain);echo.delayTime.value=.93;box.connect(out);box.connect(echo);echo.connect(back).connect(echo);echo.connect(wet).connect(out);out.connect(ac.destination);
  const t0=ac.currentTime+1.5;let i=0;
  const bell=(f,at)=>{for(const[m,v]of[[1,.085],[2.76,.018],[5.4,.006]]){const o=ac.createOscillator(),x=ac.createGain();o.frequency.value=f*m;x.gain.setValueAtTime(.0001,at);x.gain.linearRampToValueAtTime(v,at+.02);x.gain.exponentialRampToValueAtTime(.0001,at+3.2/m**.5);o.connect(x).connect(box);o.start(at);o.stop(at+3.3);}};
  const wail=(a,b,at)=>{const o=ac.createOscillator(),x=ac.createGain(),l=ac.createOscillator(),lg=ac.createGain();l.frequency.value=5;lg.gain.value=6;l.connect(lg).connect(o.frequency);o.frequency.setValueAtTime(a,at);o.frequency.exponentialRampToValueAtTime(b,at+4);x.gain.setValueAtTime(.0001,at);x.gain.linearRampToValueAtTime(.05,at+2);x.gain.exponentialRampToValueAtTime(.0001,at+5.4);o.connect(x).connect(box);for(const n of[o,l]){n.start(at);n.stop(at+5.5);}};
  const thump=at=>{for(const d of[0,.32]){const o=ac.createOscillator(),x=ac.createGain();o.frequency.setValueAtTime(62,at+d);o.frequency.exponentialRampToValueAtTime(38,at+d+.2);x.gain.setValueAtTime(.0001,at+d);x.gain.linearRampToValueAtTime(d?.1:.15,at+d+.02);x.gain.exponentialRampToValueAtTime(.0001,at+d+.28);o.connect(x).connect(out);o.start(at+d);o.stop(at+d+.3);}};
  return{out,get notes(){return i;},tick(deep){for(;;){const at=t0+Math.floor(i/8)*BAR+TUNE[i%8][1];if(at>ac.currentTime+2)return;if(at>=ac.currentTime){bell(TUNE[i%8][0]*(Math.floor(i/8)%3===2?.5:1),at);if(i%8===3)wail(698.46,466.16,at+1.2);if(i%8===7)wail(392,554.37,at+1);if(deep>.5)thump(at+1.4);}i++;}},
   set(on,deep){const at=ac.currentTime;out.gain.setTargetAtTime(on?(save.soft?.32:.62)*(.8+.3*deep):0,at,on?1.5:.15);low.frequency.setTargetAtTime(300+160*deep,at,2);}};
 }
 const depth=()=>!g?0:Math.min(1,(g.night/7)*.35+(g.i||0)/Math.max(1,g.steps.length)*.4+(g.lamp<=1?.35:0));
 function haunt(){const on=!!(save.sound&&g&&!g.end&&!document.hidden);if(!ac)return;if(!mus&&on)mus=music();if(!mus)return;if(on)mus.tick(depth());mus.set(on,depth());}
 setInterval(haunt,700);
 /* 손님 목소리: assets/night/voice/<이름>.mp3 를 낮고 울리게 바꿔 낸다. VOICED에 적힌 손님만 받아 온다. 진짜와 그림자에 같은 소리를 써서 답이 새지 않는다. */
 const VOICED=[],clips={};let talking=null;
 const hush=()=>{if(talking){try{talking.stop();}catch(e){}talking=null;}};
 function speak(id){if(!VOICED.includes(id)||!ac||!save.sound)return;hush();const go=b=>{if(!save.sound||!g)return;const s=ac.createBufferSource(),lp=ac.createBiquadFilter(),v=ac.createGain(),d=ac.createDelay(1),f=ac.createGain(),w=ac.createGain();s.buffer=b;s.playbackRate.value=.84;lp.type='lowpass';lp.frequency.value=2100;v.gain.value=save.soft?.5:.9;d.delayTime.value=.19;f.gain.value=.36;w.gain.value=.4;s.connect(lp).connect(v).connect(ac.destination);v.connect(d);d.connect(f).connect(d);d.connect(w).connect(ac.destination);s.start();talking=s;};
  if(clips[id]){go(clips[id]);return;}fetch('./assets/night/voice/'+id+'.mp3').then(x=>x.ok?x.arrayBuffer():Promise.reject()).then(b=>ac.decodeAudioData(b)).then(b=>{clips[id]=b;go(b);}).catch(()=>{});}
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
  if(!vw)return;const s=g&&now(g),lamp=g?g.night===6&&g.lamp?Math.max(2,g.lamp):g.lamp:2,q=calm();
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
  const k=on&&s&&!g.end&&s.type!=='event'&&!s.done?s:null,seen=s&&s.done&&s.type!=='event'?s:null,who=k||seen;
  if(who&&!(seen&&(seen.done==='shut'||seen.done==='none'||seen.type==='gate'))){const p=guest(who.type==='pair'?seen&&g.last&&g.last.who||who.ids[0]:who.id||'name');const eyes=seen&&g.last&&g.last.k==='fooled';
   if(eyes&&save.soft){c.fillStyle='#0b141d';c.fillRect(dx,dy,dw,dh);}else if(eyes){c.fillStyle='#04070b';c.fillRect(dx,dy,dw,dh);const by=floorY-dh*.62,bl=!q&&Math.sin(t*1.7)>.97?.1:1;c.fillStyle='#dfe9e4';for(const e of[-1,1]){c.beginPath();c.ellipse(w/2+e*dw*.13,by,dw*.05,dw*.034*bl,0,0,7);c.fill();}}
   else{const real=seen&&g.last&&(g.last.k==='welcome'||g.last.k==='last-open'),cast=who.type==='pair'&&!seen?who.ids:who.type==='gate'?['name','an','bird']:[p.id],m=cast.length;
    cast.forEach((id,i)=>{const z=guest(id),x=w/2+(m>1?(i-(m-1)/2)*dw*(m>2?.2:.27):0),hh=dh*(id==='gangchi'?.62:m>1?.84-i%2*.05:.84);c.save();c.translate(x+(q?0:Math.sin(t*.8+i*2)*1.5),floorY+2);c.scale(m>1?.58:1,1);figure(z.look,0,0,hh,real?'#3b2a1e':'#0a1119');c.restore();if(real){c.fillStyle='#ffdf9e';const seal=id==='gangchi',ey=seal?floorY-dh*.62*.5:floorY-hh*.76,ex=seal?dh*.1:0;for(const e of seal?[0]:[-1,1]){c.beginPath();c.arc(x+ex+e*dh*.034,ey,2.6,0,7);c.fill();}}});}}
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
  if(on&&g&&!g.end&&now(g)&&!now(g).done&&now(g).type!=='event'){knockT-=dt;if(knockT<=0){knockT=9;knock(now(g).type==='last');}}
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
  knockT=9;knock(s.type==='last');if(s.type==='knock'||s.type==='last')setTimeout(()=>{if(g&&now(g)===s&&!s.done)speak(s.type==='last'?'gangchi':s.id);},1300);
  if(s.type==='gate'){const pal=s.claims.find(x=>x.known);type('새벽 네 시. 노크 소리가 문에서도, 벽에서도, 지붕에서도 난다. 그림자들이 남의 목소리를 빌려 한꺼번에 말한다.\n\n“이 가운데 하나는 틀린 말이다. 찾아봐라.”'+(pal?'\n\n먼저 들인 '+guest(pal.who).name+'이 고개를 끄덕인다. 이 말은 맞는 말이다.\n'+pal.text:''),()=>buttons(s.claims.map((x,i)=>x.known?null:[x.text,'claim',()=>act('c'+i)]).filter(Boolean)));return;}
  if(s.type==='pair'){type('똑똑. 똑똑. 노크가 겹쳐 들린다. 창에 그림자 둘이 나란히 서 있다.\n\n왼쪽은 '+guest(s.ids[0]).name+', 오른쪽은 '+guest(s.ids[1]).name+'. 둘 중 하나만 진짜다.',knockButtons);return;}
  if(s.type==='last'){type('새벽 다섯 시. 소리가 난다. 문 아래쪽에서.'+(DAWN[g.night-1]?' '+DAWN[g.night-1]:'')+'\n\n툭. 툭. 무언가 젖은 것이 바닥에 끌리는 소리. 사람 목소리는 들리지 않는다. 수첩을 넘겨 보지만, 마지막 수칙은 찢겨 있다.',()=>buttons([['문을 열어 준다','open',()=>act('open')],['열어 주지 않는다','shut',()=>act('shut')]]));return;}
  const hint=tip(g),p=guest(s.id);type('똑. 똑. 똑.\n\n'+(g.night>1?p.again:p.hello)+(hint?'\n\n'+hint.text:''),knockButtons);
 }
 function knockButtons(){
  const s=now(g),list=[],two=s.foot&&!s.looked&&canAsk(g)?' half':'';
  if(canAsk(g))list.push([s.type==='pair'?s.asked?'오른쪽 손님에게 묻는다':'왼쪽 손님에게 묻는다':!s.asked?'말을 걸어 본다':s.cost?'등불 하나를 쓰고 더 묻는다':'한 번 더 물어본다','talk'+two,talk]);
  if(s.foot&&!s.looked)list.push(['👣 발자국을 본다','foot'+two,feet]);
  if(s.type==='pair')list.push(['왼쪽 손님을 들인다','open left',()=>act('left')],['오른쪽 손님을 들인다','open right',()=>act('right')],['둘 다 들이지 않는다','shut wide',()=>act('none')]);
  else list.push(['문을 열어 준다','open',()=>act('open')],['열어 주지 않는다','shut',()=>act('shut')]);
  buttons(list);
 }
 function line(text){const li=document.createElement('p');li.textContent=text;$('said').append(li);$('live').textContent=text;tone(210,.12,.03,'sine',180);lamps();knockButtons();li.scrollIntoView({block:'nearest'});const f=$('choices').querySelector('.talk,.foot')||$('said');f.focus({preventScroll:true});}
 function talk(){finishTyping();const s=now(g),x=ask(g);if(!x)return;line((s.type==='pair'?(s.asked===1?'왼쪽 ':'오른쪽 ')+guest(x.who).name+' · ':'')+x.text);}
 function feet(){finishTyping();const x=look(g);if(x)line('👣 '+x.text);}
 const LEAD={fooled:'그림자가 틀린 것은 여기였어요',safe:'그림자가 틀린 것을 찾아냈어요',welcome:'자료에서 확인한 사실',missed:'손님의 말은 모두 맞았어요',good:'알아 두기'};
 function act(ch){
  finishTyping();const s=now(g),r=choose(g,ch);if(!r)return;buttons([]);$('said').replaceChildren();beamOff=s.id==='beam'&&r.k==='good'?0:beamOff;
  if(s.type==='last'){openTo=ch==='open'?1:0;const run=g;setTimeout(()=>{if(g!==run)return;next(g);finale();},ch==='open'&&!calm()?1300:300);return;}
  openTo=r.k==='welcome'||r.k==='fooled'?1:0;if(r.k==='fooled'||r.k==='bad')if(!calm())scare=1;(SFX[r.k]||(()=>{}))();lamps();
  type(r.text,()=>{cite($('facts'),r.facts,r.foot?'말은 모두 맞았어요. 발자국이 이상했어요':s.type==='gate'?'틀린 말은 이것이었어요':LEAD[r.k]||'알아 두기');if(r.facts.length)$('live').textContent=r.text+' '+$('facts').textContent;buttons([[g.pend?'…':'다음','next',()=>{next(g);if(g.end)finale();else scene();}]]);const f=$('choices').firstElementChild;f&&f.focus({preventScroll:true});});
 }
 function finale(){
  const e=ENDINGS[g.end],r=record(save,g);save=r.save;keep();breeze(false);clearInterval(typing);panel('ending');openTo=g.end==='dawn'||g.end==='pass'?1:0;
  $('e-no').textContent='결말 '+save.ends.length+' / '+Object.keys(ENDINGS).length+(r.fresh?' · 새 결말!':'');$('e-name').textContent=e.name;$('e-text').textContent=(g.came&&e.came||'')+(r.won&&g.night===7?'창마다 등불이 켜져 있다. 일곱 밤 동안 들인 손님들이 문 앞에 나란히 섰다. 그림자는 더 들어올 자리가 없다.\n\n':'')+e.text;
  cite($('e-facts'),g.end==='dark'?[]:[LAST],'이 이야기에 담긴 사실');
  $('e-sum').textContent='들인 손님 '+g.inside.length+'명 · 물리친 그림자 '+g.safe+' · 그림자에게 속은 일 '+g.fooled+' · 돌려보낸 진짜 손님 '+g.missed;
  const N=NIGHTS[g.night-1],to=r.won&&g.night<7?g.night+1:g.night;picked=to;$('e-night').textContent=r.won?(g.night===7?'일곱 밤을 모두 지켰어요!':N.name+'을 지켰어요 · 다음 수칙 「'+NIGHTS[g.night].title+'」'):g.end==='dark'||g.end==='alone'||g.end==='shut'?N.name+'을 다시 지켜요':g.fooled>1?'그림자에게 두 번 속았어요. 한 번까지면 이 밤을 지킨 거예요':g.missed>1?'진짜 손님을 두 번 돌려보냈어요. 한 번까지면 이 밤을 지킨 거예요':g.night===7&&!g.gate?'마지막 문의 틀린 말을 찾으면 이 밤을 지킨 거예요':'바르게 가린 노크 '+g.right+'번 · '+N.need+'번이면 이 밤을 지킨 거예요';$('e-night').className='n-step'+(r.won?' on':'');$('again').textContent=r.won&&g.night<7?NIGHTS[to-1].name+'으로':N.name+'을 다시 지킨다';
  $('e-got').textContent=r.got.length?'새 기억 조각 · '+r.got.map(p=>guest(p).piece).join(', '):'기억 조각 '+save.pieces.length+' / '+(GUESTS.length+1);
  if(g.end==='dawn')SFX.welcome();else if(g.end==='dark')SFX.bad();$('ending').scrollTop=0;$('again').focus({preventScroll:true});size();
 }
 const sounds=()=>{for(const id of['sound','sound2']){$(id).textContent=save.sound?'소리 · 켜짐':'소리 · 꺼짐';$(id).setAttribute('aria-pressed',String(save.sound));}};
 function title(){
  const box=$('t-ends');box.replaceChildren();Object.keys(ENDINGS).forEach(k=>{const li=document.createElement('li'),on=save.ends.includes(k);li.className=on?'on':'';li.textContent=on?ENDINGS[k].name:'???';box.append(li);});
  const pb=$('t-pieces');pb.replaceChildren();GUESTS.concat(LAST).forEach(p=>{const li=document.createElement('li'),on=save.pieces.includes(p.id);li.className=on?'on':'';li.textContent=on?p.piece:'?';pb.append(li);});
  $('t-count').textContent=save.nights?'밤 근무 '+save.nights+'번 · 결말 '+save.ends.length+'/5 · 기억 조각 '+save.pieces.length+'/8':'오늘이 첫 밤 근무예요.';
  const best=Math.min(7,save.level);if(!picked||picked>best)picked=best;const nb=$('t-nights');nb.replaceChildren();
  NIGHTS.forEach((n,i)=>{const b=document.createElement('button'),on=i<best;b.type='button';b.className='n-night'+(save.level>i+1?' done':'');b.disabled=!on;b.textContent=(i+1)+(save.level>i+1?' ✓':'');b.setAttribute('aria-label',n.name+(on?' '+n.title:' 아직 잠김'));b.setAttribute('aria-pressed',String(picked===i+1));b.onclick=()=>{picked=i+1;title();nb.children[i].focus({preventScroll:true});};nb.append(b);});
  $('t-rule').textContent=NIGHTS[picked-1].name+' · '+NIGHTS[picked-1].title;$('start').textContent=NIGHTS[picked-1].name+' 근무 시작';
  sounds();
 }
 // 밤마다 먼저 오늘의 수칙과 집에서의 약속을 보여 준다
 function brief(){const n=NIGHTS[g.night-1];$('clock').textContent='21:30';$('facts').hidden=true;$('said').replaceChildren();lamps();const pals=g.night===7&&g.pals.length?'\n\n그동안 들인 손님 '+g.pals.length+'명이 곁에 있다.':'';$('story').textContent=n.name+' · '+n.title+'\n\n오늘의 수칙. '+n.rule+pals;shown=$('story').textContent;$('live').textContent=shown;$('skip').hidden=true;const h=document.createElement('p');h.className='n-home';h.textContent='🏠 '+HOME+'.';$('said').append(h);buttons([['근무 시작','next',()=>{on=true;scene();}]]);$('choices').firstElementChild.focus({preventScroll:true});}
 function start(soft,seed,night){if(night)picked=night;if(typeof soft==='boolean'&&soft!==save.soft){save.soft=soft;keep();}wake();on=false;g=create(typeof seed==='number'?seed:(Math.random()*2**31)|0,save.soft,picked||Math.min(7,save.level),save.friends);open=openTo=0;scare=0;panel('play');size();breeze(true);brief();go();}
 // 수첩
 const book=$('book'); RULES.forEach(x=>{const li=document.createElement('li');li.textContent=x;$('b-rules').append(li);});
 function pages(){ // 젖은 쪽은 읽을 수 없고, 손님이 다시 적어 주면 보인다. 첫째 밤만 지금 손님 쪽을 표시한다
  const f=$('b-facts'),s=on&&g&&now(g),n=NIGHTS[(g?g.night:picked||1)-1];f.replaceChildren();$('b-tonight').textContent=n.name+' · '+n.rule;
  for(const p of notebook()){const h=document.createElement('h3'),ul=document.createElement('ul'),wet=!!g&&g.wet.includes(p.id)&&!g.dried.includes(p.id)&&!g.steps.some(x=>x.id===p.id&&x.done);h.textContent=p.name;if(g&&g.night===1&&s&&s.type==='knock'&&s.id===p.id)h.classList.add('here');
   if(wet){const li=document.createElement('li');li.className='wet';li.textContent='물에 젖어 글씨가 번졌다. 읽을 수 없다.';ul.append(li);}else{if(g&&g.dried.includes(p.id)){const li=document.createElement('li');li.className='again';li.textContent='손님이 다시 적어 준 쪽';ul.append(li);}for(const x of p.facts){const li=document.createElement('li');li.textContent=x.fact;ul.append(li);}}
   f.append(h,ul);}
 }
 $('open-book').onclick=()=>{finishTyping();pages();book.showModal();const here=book.querySelector('.here');book.scrollTop=0;if(here)here.scrollIntoView({block:'center'});};
 $('close-book').onclick=()=>book.close();book.addEventListener('click',e=>{if(e.target===book)book.close();});
 $('skip').onclick=finishTyping;$('story').addEventListener('click',finishTyping);
 $('start').onclick=()=>start(false);$('start-soft').onclick=()=>start(true);$('again').onclick=()=>start();$('home').onclick=()=>{g=null;openTo=0;panel('title');title();size();$('start').focus({preventScroll:true});};
 $('leave').onclick=()=>{clearInterval(typing);typing=null;breeze(false);hush();g=null;haunt();openTo=0;panel('title');title();size();$('start').focus({preventScroll:true});};
 $('sound').onclick=$('sound2').onclick=()=>{save.sound=!save.sound;keep();sounds();if(save.sound)wake();else{hush();if(window.DokdoLoud)window.DokdoLoud.stop();}breeze(!!(g&&!g.end));haunt();};
 document.addEventListener('visibilitychange',()=>{if(document.hidden){breeze(false);hush();haunt();}else{if(g&&!g.end){wake();breeze(true);}go();}});
 window.addEventListener('resize',size);if(window.ResizeObserver)new ResizeObserver(size).observe(cv);
 title();panel('title');size();go();
 api.test={start,get music(){return mus&&{notes:mus.notes,level:mus.out.gain.value};},get game(){return g;},get save(){return save;},finishTyping,get text(){return shown;}};
}
const api={KEY,NIGHTS,HOME,FEET,clear,tip,canAsk,look,SRC,GUESTS,LAST,RULES,EVENTS,ENDINGS,LAMP,LAMP_MAX,create,now,ask,choose,next,notebook,cleanSave,record,boot};
return api;
});
