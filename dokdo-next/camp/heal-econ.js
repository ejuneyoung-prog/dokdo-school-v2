// 독도 코리아 월드 2·3단계 계산(2026-11-07 교수님 승인안). 화면(three.js)과 떼어 노드 시험으로 확인한다.
// - 레벨: 누적 경험치 60×(L-1)². 스쿨 경험치(스쿨 기록의 xp, 읽기만 함)와 힐링 경험치를 더한다. 스쿨 경험치는 절대 깎지 않는다.
// - 힐링 경험치 하루 상한: 놀이(낚시·요리) 100, 바다 쓰레기 줍기 50. 한국 시각 날짜로 센다.
// - 장소: 배 Lv1, 동도 선착장 Lv1(11/20 교수님: 처음부터 열고 체험을 여기서 시작), 서도 주민숙소 Lv10, 동도 정상 캠핑 Lv20. 이미 대황으로 연 곳은 그대로 열어 둔다.
// - 대황(화폐)과 레벨은 따로 센다. 처음 들어오면 대황 100 환영 선물.
// - 물고기 이름·별은 낚시 페이지(assets/fishing.js)의 사실 확인을 마친 자료를 그대로 쓴다.
(function(root){
'use strict';
const K=60,CAP={game:100,clean:50},GIFT=100,CATCH_DAY=10,CLEAN_XP=5;
const xpFor=L=>K*(L-1)*(L-1);
function levelOf(xp){xp=Math.max(0,Math.floor(xp)||0);let L=Math.floor(1+Math.sqrt(xp/K));while(xpFor(L+1)<=xp)L++;while(L>1&&xpFor(L)>xp)L--;return L}
const PLACES=[['sea',1,'배'],['dock',1,'동도 선착장'],['stay',10,'서도 주민숙소'],['camp',20,'동도 정상 캠핑']];
const placeLv=m=>{const p=PLACES.find(q=>q[0]===m);return p?p[1]:1};
// 스쿨 기록(문자열이나 객체)에서 xp만 읽는다. 이상한 값은 0으로 본다.
function schoolXp(raw){try{const v=typeof raw==='string'?JSON.parse(raw):raw,x=v&&v.xp;return Number.isFinite(x)&&x>0?Math.floor(x):0}catch(e){return 0}}
const kstDay=(now=Date.now())=>new Date(now+9*3600000).toISOString().slice(0,10);
// 저장값을 고쳐 읽는다. 옛 기록(1단계)에는 새 칸이 없으므로 0으로 채운다. gd는 사용 설명서 칸(11/20): 0 옛 기록(띄우지 않음), 2 이 브라우저에서 처음 만든 기록(설명서 대기), 1 마침·건너뜀.
function tidy(st){for(const k of ['hx','xG','xC','fN','gift','ate','gd','fT','ru','rs','ntAt','ntN'])if(!Number.isFinite(st[k])||st[k]<0)st[k]=0;if(typeof st.xD!=='string')st.xD='';
 const f={};if(st.fish&&typeof st.fish==='object')for(const[id,n]of Object.entries(st.fish))if(/^[a-z_]{2,12}$/.test(id)&&Number.isInteger(n)&&n>0)f[id]=Math.min(n,999);st.fish=f;return st}
function roll(st,day){if(st.xD!==day){st.xD=day;st.xG=0;st.xC=0;st.fN=0}}
// 경험치를 받을 수 있는 만큼만 더하고, 실제로 더한 양을 돌려준다.
function earn(st,kind,amt,day){roll(st,day);const key=kind==='clean'?'xC':'xG',room=Math.max(0,CAP[kind==='clean'?'clean':'game']-st[key]),g=Math.max(0,Math.min(room,Math.floor(amt)||0));st[key]+=g;st.hx+=g;return g}
function level(st,school){const xp=(st.hx||0)+(school||0),L=levelOf(xp);return{xp,L,cur:xpFor(L),next:xpFor(L+1)}}
// 이미 산 곳(pass 비트)은 레벨과 상관없이 열려 있다.
const BIT={camp:1,stay:2};
// 1단계에 서도나 동도 정상을 산 사람은 그보다 낮은 선착장도 열어 둔다.
const open=(m,L,pass)=>L>=placeLv(m)||!!(BIT[m]&&((pass|0)&BIT[m]))||(m==='dock'&&((pass|0)&3)>0);
function nextPlace(L,pass){return PLACES.find(p=>!open(p[0],L,pass))||null}
function welcome(st){if(st.gift)return 0;st.gift=1;st.c=(st.c||0)+GIFT;st.t=(st.t||0)+GIFT;return GIFT}
// 낚시: 배에서 닿는 얕은 바다(0~40m)의 물고기·조개와 해조류 대황·감태(11/08 교수님 제안, 출처: 명정구 외 2017). 어린 물고기·보호생물은 넣지 않는다.
// 미역은 프로젝트 출처 자료에서 독도 기록을 확인하지 못해 넣지 않았다(확인 필요).
const FISH_IDS=['jari','yongchi','malj','jeonbok','sora','bangeo','yeoneo','dohwa_b','hokdom','daehwang','gamtae'];
// 대황은 따면 바로 화폐 대황 1개가 된다(창고에 쌓지 않음).
const DIRECT={daehwang:1};
// fight(버티는 힘)도 함께 옮긴다. 겨루기(fishing.js startFight)가 이 값으로 별을 다시 센다. 12/21까지 이 칸이 없어 어떤 것이 물든 별 5개(가장 어려운 겨루기)로 겨루고 있었다.
function pool(SP,starsOf){if(!Array.isArray(SP)||typeof starsOf!=='function')return[];return FISH_IDS.map(id=>SP.find(s=>s&&s.id===id)).filter(Boolean).map(s=>({id:s.id,name:s.name,kind:s.kind,star:starsOf(s),fight:s.fight}))}
// 별이 많을수록 드물다(무게 1/별).
function pick(list,r){if(!list.length)return null;const w=list.map(f=>1/f.star),tot=w.reduce((a,b)=>a+b,0);let t=Math.min(.999999,Math.max(0,r))*tot;for(let i=0;i<list.length;i++){t-=w[i];if(t<0)return list[i]}return list[list.length-1]}
const catchesLeft=(st,day)=>{roll(st,day);return Math.max(0,CATCH_DAY-st.fN)};
function land(st,f,day){roll(st,day);if(!f||st.fN>=CATCH_DAY)return null;st.fN++;st.fT=(st.fT||0)+1;const coin=DIRECT[f.id]||0;if(!coin)st.fish[f.id]=(st.fish[f.id]||0)+1;return{xp:earn(st,'game',f.star*3,day),coin}}
// 낚싯대(12/21 교수님: 문제를 많이 맞힌 사람은 낚시가 조금 쉬워지게, 너무 쉽게는 말고): 스쿨 경험치(읽기만 함, 처음 맞힌 문제 하나에 10)로 정해진다.
// 좋은 낚싯대일수록 라임 칸이 넓고(wide), 가장 좋은 낚싯대는 한 번 더 버틴다(lives). 이 숫자를 크게 올리면 낚시가 너무 쉬워진다.
const RODS=[{xp:0,name:'대나무 낚싯대',wide:1,lives:0},{xp:100,name:'튼튼한 낚싯대',wide:1.1,lives:0},{xp:300,name:'좋은 낚싯대',wide:1.2,lives:0},{xp:600,name:'명인의 낚싯대',wide:1.3,lives:1}];
// 12/21 교수님: 초보는 낚싯대가 좋지 않고, 문제를 연속으로 맞히면 낚싯대가 좋아지게. up은 힐링존에서 ROD_STREAK번 연속 정답으로 올린 단계(st.ru)이고,
// 스쿨 경험치로 정해진 단계에 더한다(가장 좋은 낚싯대를 넘지 않는다). st.rs는 지금 이어 가는 연속 정답 수.
const ROD_STREAK=3;
function rod(school,up){const x=Number.isFinite(school)&&school>0?Math.floor(school):0,u=Number.isFinite(up)&&up>0?Math.floor(up):0;let b=0;while(b+1<RODS.length&&RODS[b+1].xp<=x)b++;const i=Math.min(RODS.length-1,b+u);return{n:i,base:b,name:RODS[i].name,wide:RODS[i].wide,lives:RODS[i].lives,next:RODS[i+1]||null}}
// 연속 정답 하나를 적는다. ROD_STREAK번을 채우면 한 단계 오르고 다시 0부터 센다. 틀리면 0으로 돌아간다. 가장 좋은 낚싯대면 아무것도 바꾸지 않는다.
function rodAnswer(st,right,school){if(!rod(school,st.ru).next)return{up:false,streak:0,max:true};if(!right){st.rs=0;return{up:false,streak:0,max:false}}st.rs=(st.rs|0)+1;if(st.rs<ROD_STREAK)return{up:false,streak:st.rs,max:false};st.rs=0;st.ru=(st.ru|0)+1;return{up:true,streak:0,max:!rod(school,st.ru).next}}
// 그물(12/21 교수님: 던져 두고 30분 뒤에 건지면 가득, 40분·50분이면 조금씩 빠져나가고, 1시간이면 구멍으로 다 빠져나간다).
// READY분 뒤부터 건질 수 있고 FULL마리가 들어 있다. 그 뒤 LEAK분마다 한 마리씩 빠져나가 READY+FULL×LEAK분(=60분)에 빈다.
// 첫 그물만 FIRST분이면 찬다(통발의 첫 3분과 같은 까닭: 처음 온 날 결과를 보고 가게).
const NET={READY:30,FIRST:3,FULL:5,LEAK:6};
// 던진 지 min분이 지났을 때 그물에 남은 마리 수. 아직 차지 않았으면 -1.
function netCount(min,first){const e=min-(first?NET.FIRST:NET.READY);return!(e>=0)?-1:Math.max(0,NET.FULL-Math.floor(e/NET.LEAK))}
// 그물에 든 것: 해조류를 뺀 물고기·조개에서 고르게 뽑는다(낚시는 별이 많을수록 드물지만 그물은 고르게 → 좋은 것이 더 자주 든다).
// 던진 시각(seed)으로 정해지므로 다시 열어도 같다. 별이 적은 것부터 놓는다: 늦으면 뒤에서부터, 곧 좋은 것부터 빠져나간다.
function netFish(list,seed,min,first){const n=netCount(min,first);if(n<=0||!Array.isArray(list))return[];const src=list.filter(f=>f&&f.kind!=='weed'&&!DIRECT[f.id]);if(!src.length)return[];
 let a=(Math.floor(seed)>>>0)||1;const rnd=()=>{a=(a+0x6D2B79F5)>>>0;let t=a;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296};
 const all=[];for(let i=0;i<NET.FULL;i++)all.push(src[Math.floor(rnd()*src.length)]);return all.sort((x,y)=>x.star-y.star).slice(0,n)}
// 건진 것을 창고에 넣는다. 하루 낚시 10마리와는 따로 세고, 경험치는 놀이 하루 상한 안에서만 받는다.
function netHaul(st,list,day){let xp=0;for(const f of list){st.fish[f.id]=Math.min(999,(st.fish[f.id]||0)+1);xp+=earn(st,'game',f.star*3,day)}st.fT=(st.fT||0)+list.length;st.ntAt=0;st.ntN=(st.ntN||0)+1;return{n:list.length,xp}}
// 낚시 등급(12/21 교수님: 얼마를 달성하면 성장하는 것이 보이게): 지금까지 낚은 수(st.fT, 낚시와 그물을 합쳐)로 정해진다. 12/21 전에 낚은 것은 세어 두지 않아 0에서 시작한다.
const RANKS=[[0,'새내기 낚시꾼'],[5,'견습 낚시꾼'],[20,'동네 낚시꾼'],[50,'솜씨 좋은 낚시꾼'],[100,'낚시 명인'],[200,'독도 낚시왕']];
function rank(n){n=Number.isFinite(n)&&n>0?Math.floor(n):0;let i=0;while(i+1<RANKS.length&&RANKS[i+1][0]<=n)i++;const nx=RANKS[i+1]||null;return{i,name:RANKS[i][1],n,cur:RANKS[i][0],next:nx?nx[0]:null,nextName:nx?nx[1]:null}}
// 월드 등급(1/1 교수님: "렙업 개념으로", "등급제 도입"): 레벨로만 정해진다. 레벨 공식(60×(L-1)²)과 장소가 열리는 레벨은 그대로다.
// 등급마다 타는 배(boat, world3d.js KINDS)와 고를 수 있는 티셔츠(top, captain.js LOOKS.top 번호)가 하나씩 열린다. 이미 가진 배보다 낮아지지는 않는다.
const GRADES=[{lv:1,name:'섬 손님',boat:'raft',boatName:'뗏목',top:0},{lv:5,name:'뱃사람',boat:'small',boatName:'돛단배',top:1},{lv:10,name:'섬 이웃',boat:'mid',boatName:'쌍돛 어선',top:2},{lv:15,name:'바다 지킴이',boat:'big',boatName:'수호선',top:3},{lv:20,name:'독코민',boat:'big',boatName:'수호선',top:3}];
function grade(L){let i=0;while(i+1<GRADES.length&&GRADES[i+1].lv<=L)i++;return{i,...GRADES[i],next:GRADES[i+1]||null}}
/** 탈 배: 가진 배(have)와 등급의 배 가운데 큰 쪽. */
const BOATS=['raft','small','mid','big'];
const boatOf=(L,...have)=>BOATS[Math.max(BOATS.indexOf(grade(L).boat),...have.map(k=>BOATS.indexOf(k)))];
const topOpen=(i,L)=>{const g=GRADES.find(q=>q.top===i);return!g||L>=g.lv};
// 대물: 별 4개부터(12/21 교수님: 대물이면 대물이라는 느낌을 주게).
const BIG_STAR=4;
// 셀 때: 물고기·조개는 마리, 해조류는 묶음
const unit=f=>f&&f.kind==='weed'?'묶음':'마리';
// 교환소: 물고기 한 마리를 대황으로. 별 1·2·3·4·5 → 1·2·3·5·8.
const SELL={1:1,2:2,3:3,4:5,5:8};
function sell(st,f){if(!f||!(st.fish[f.id]>0))return 0;st.fish[f.id]--;if(!st.fish[f.id])delete st.fish[f.id];return SELL[f.star]||1}
// 요리: 동도 선착장(11/20부터 Lv1)과 동도 정상 캠핑 자리에서(11/08 교수님 승인으로 선착장 추가). 모닥불 단계(지금은 꾸미기의 모닥불 하나 = 1단계)가 오를수록 메뉴가 는다.
const MENU=[{id:'grill',name:'구이',need:1,fire:0,per:4},{id:'stew',name:'매운탕',need:2,fire:1,per:6}];
const COOK_AT=['dock','camp'];
const menu=fire=>MENU.filter(m=>(fire|0)>=m.fire);
function cook(st,f,dish,fire,day){if(!f||f.kind==='weed'||!dish||(fire|0)<dish.fire||!((st.fish[f.id]||0)>=dish.need))return null;st.fish[f.id]-=dish.need;if(!st.fish[f.id])delete st.fish[f.id];st.ate++;return{xp:earn(st,'game',f.star*dish.per,day),name:f.name+' '+dish.name}}
function pickup(st,day){return earn(st,'clean',CLEAN_XP,day)}
const api={K,CAP,GIFT,CATCH_DAY,CLEAN_XP,xpFor,levelOf,PLACES,placeLv,schoolXp,kstDay,tidy,roll,earn,level,open,nextPlace,welcome,FISH_IDS,DIRECT,unit,pool,pick,catchesLeft,land,RODS,ROD_STREAK,rod,rodAnswer,NET,netCount,netFish,netHaul,RANKS,rank,GRADES,grade,boatOf,topOpen,BIG_STAR,SELL,sell,MENU,COOK_AT,menu,cook,pickup};
if(typeof module==='object'&&module.exports)module.exports=api;else root.DokdoHealEcon=api;
})(typeof window!=='undefined'?window:globalThis);
