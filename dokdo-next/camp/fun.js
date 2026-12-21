// 돈 버는 재미와 B급 웃음(위탁 3호 ④, 2026-12-06). 표와 주사위만 여기 두고 노드 시험으로 확인한다(tests/camp-fun.test.cjs).
// - 황당한 것: 낚시나 통발에 가끔 딸려 나오고 교환소에서 비싸게 팔린다. 실제 독도 이야기가 아니라 놀이 속 우스개다.
// - 몸개그: 드물게 나오고 대황·경험치·기록은 건드리지 않는다(웃기기만 한다).
// - 한마디: 갈매기·장화·문어·엔진 같은 사물과 상황에게 하는 순한 말. 욕, 욕처럼 들리는 말장난, 사람·나라를 깎아내리는 말은 넣지 않는다.
//   12/21 교수님: 낚시에 실패했는데 욕 같은 말이 나오는 것은 이상하다 → 소리가 욕과 비슷한 말장난(시베리아·십장생·개나리·신발끈·귤 까라)을 모두 뺐다.
//   주 사용자가 초등학생이고 학교에서도 쓴다. 문장을 바꾸면 PR 설명의 목록도 같이 고쳐 이준영 교수님 확인을 받는다.
// 저장 칸(dokdo-heal에 덧붙임): odd {우산·장화·동전 id: 개수}.
(function(root){
'use strict';
const ODD=[{id:'umbrella',name:'고장 난 우산',coin:12},{id:'boot',name:'장화 한 짝',coin:10},{id:'oldcoin',name:'옛날 동전',coin:15}];
// 확률: 낚을 때 황당한 것이 딸려 나옴, 통발에 장화, 문어가 먹물을 쏨, 줄이 끊어질 때 물에 빠짐, 바다에서 20초마다 갈매기 똥, 몸개그 뒤에 한마디.
const P={oddFish:.06,bootTrap:.05,ink:.3,dunk:.25,gull:.03,quip:.5};
const GULL_EVERY_MS=20000,JACKPOT_STAR=4;
// 말풍선은 30자까지(healing.js cheer). 엔진 줄은 어선이 생기는 ⑤에서 쓴다.
const QUIP={
 gull:['갈매기야, 여기는 화장실이 아니야!','모자를 쓰고 올 걸 그랬다!','갈매기야, 다음엔 미리 말해 줘!'],
 boot:['장화가 왜 여기서 나와!','장화 주인을 찾습니다!'],
 ink:['문어야, 얼굴은 안 돼!','앞이 캄캄해졌다!'],
 dunk:['어푸어푸, 물이 차다!','수영은 다음에 할게요!'],
 engine:['엔진아, 힘을 내 봐!','엔진도 쉬고 싶은가 봐!']};
const SAY={gull:'철퍼덕! 갈매기 똥이 떨어졌어요',ink:'푸악! 문어가 먹물을 쐈어요',dunk:'풍덩! 물에 빠졌다가 올라왔어요',boot:'통발에 장화 한 짝이 걸려 나왔어요'};
function tidy(st){const o={};if(st.odd&&typeof st.odd==='object')for(const x of ODD){const n=st.odd[x.id];if(Number.isInteger(n)&&n>0)o[x.id]=Math.min(n,99)}st.odd=o;return st}
const byId=id=>ODD.find(x=>x.id===id)||null;
const hit=(p,r)=>r<p;
// 낚을 때: r1이 확률 안이면 r2로 하나를 고른다. 없으면 null.
function oddOnFish(r1,r2){return hit(P.oddFish,r1)?ODD[Math.min(ODD.length-1,Math.floor(r2*ODD.length))]:null}
const bootOnTrap=r=>hit(P.bootTrap,r)?byId('boot'):null;
function keepOdd(st,x){tidy(st);if(!x)return 0;st.odd[x.id]=Math.min(99,(st.odd[x.id]||0)+1);return st.odd[x.id]}
// 팔기: 하나 줄이고 대황을 더한다. 없으면 0.
function sellOdd(st,id){tidy(st);const x=byId(id);if(!x||!(st.odd[id]>0))return 0;st.odd[id]--;if(!st.odd[id])delete st.odd[id];st.c=(st.c||0)+x.coin;st.t=(st.t||0)+x.coin;return x.coin}
const have=st=>{tidy(st);return ODD.filter(x=>st.odd[x.id]>0).map(x=>({...x,n:st.odd[x.id]}))};
// 한마디: 바로 앞과 같은 말은 빼고 고른다.
function quip(kind,r,last){const l=(QUIP[kind]||[]).filter(x=>x!==last);return l.length?l[Math.min(l.length-1,Math.floor(r*l.length))]:''}
const jackpot=(coin,star,odd)=>!!odd||star>=JACKPOT_STAR;
const api={ODD,P,GULL_EVERY_MS,JACKPOT_STAR,QUIP,SAY,tidy,byId,hit,oddOnFish,bootOnTrap,keepOdd,sellOdd,have,quip,jackpot};
if(typeof module==='object'&&module.exports)module.exports=api;else root.DokdoHealFun=api;
})(typeof window!=='undefined'?window:globalThis);
