/* 독도 바다 낚시: 수심을 골라 낚싯줄을 내리는 2D 낚시 놀이.
 * 기록은 이 기기의 dk-fish-* 키에만 저장한다. 어드벤처의 도전권·섬 경험치·저장(G.KEY)과 연결하지 않는다.
 * 생물·수심·출처 문구는 사실 확인을 마친 원본 그대로다. 고칠 때는 SRC 출처와 대조한다.
 * 영어 화면: 생물 설명과 '사는 곳'은 출처 문구 그대로 한국어로 두고, 영어 이름은 널리 확실한 것만 붙인다.
 * GA에는 고정된 사건 이름과 생물 id·바다 구역·점수만 보낸다(assets/analytics.js 허용 목록). */
(function(root,factory){const api=factory(root);if(typeof module==='object'&&module.exports)module.exports=api;else{root.DokdoFishing=api;const d=root.document;if(d&&d.getElementById('sea'))api.boot(d);}})(typeof globalThis!=='undefined'?globalThis:this,function(root){
'use strict';
// ── 자료 출처 ──
const SRC=[
 ['독도연구소 「어류」(혹돔·도화볼락·연어병치·가지초)','https://www.dokdo.re.kr/home/cms/cmsCont.do?cntnts_sn=89'],
 ['독도연구소 「해양생태계」(유착나무돌산호 25m·암반 어류·얕은 조숲의 어린 물고기)','https://www.dokdo.re.kr/home/cms/cmsCont.do?cntnts_sn=134'],
 ['해양수산부 「독도주변 해양생태조사 결과」 2014(우점종 변화, 50~80m 냉수대)','https://www.korea.kr/briefing/policyBriefingView.do?newsId=148782503'],
 ['명정구 외 「독도의 하계 조하대 해조상과 수중경관」 2017(대황 10m 전후, 감태 10~20m, 참담치 5~10m)','https://sciwatch.kiost.ac.kr/handle/2020.kiost/1314'],
 ['경북일보 「해조류의 대왕 울릉도·독도 대황」 2013(대황 군락과 전복·소라)','https://www.kyongbuk.co.kr/news/articleView.html?idxno=622134'],
 ['경북매일 2018(독도새우 3종, 수심 150~300m)','https://kbmaeil.com/article/201805040221061'],
 ['서울신문 2019(도화새우 150~300m, 최대 25cm)','https://m.go.seoul.co.kr/news/2019/05/29/20190529500039'],
 ['한국환경생태학회 2011(독도 주변 2,000m 심해, 급경사 해저)','https://koreascience.kr/article/CFKO201123552842182.pdf']
];
// ── 수심대 ──
const ZONES=[
 {id:'A',name:'얕은 바다',en:'Shallow sea',range:'0~10m',top:0,bot:10},
 {id:'B',name:'대황·감태 숲',en:'Kelp forest',range:'10~20m',top:10,bot:20},
 {id:'C',name:'암반과 가지초',en:'Rocks & Gajicho reef',range:'20~40m',top:20,bot:40},
 {id:'D',name:'독도새우 바다',en:'Dokdo shrimp sea',range:'150~300m',top:150,bot:300}
];
// ── 생물 ── kind: fish / shrimp / shell / weed / mussel. en: 널리 확실한 영어 이름이 있을 때만.
const SP=[
 {id:'jari',name:'자리돔',zone:'A',d:[2,10],where:'암반 지역',pts:20,kind:'fish',len:34,c:'#7d8f8c',c2:'#b9c6c2',spd:1.1,fight:.8,src:[3],note:'2006년 뒤 독도 바다의 우점종이 된 물고기입니다.'},
 {id:'yongchi',name:'용치놀래기',zone:'A',d:[3,10],where:'독도 연안',pts:20,kind:'fish',len:40,c:'#c98a5a',c2:'#e7c49a',spd:1.2,fight:.9,stripe:true,src:[3],note:'자리돔·망상어와 함께 늘어난 우점종입니다.'},
 {id:'malj',name:'말쥐치',zone:'A',d:[4,10],where:'암반 지역',pts:40,kind:'fish',len:42,c:'#8d9a6a',c2:'#c9d1a4',spd:.9,fight:1,tall:true,src:[2,3],note:'수온이 오르며 늘어난 어종으로 암반 지역에 삽니다.'},
 {id:'damchi',name:'참담치',zone:'A',d:[6,10],where:'수심 5~10m 바위',pts:10,kind:'mussel',len:26,c:'#3b3f45',c2:'#6d7480',spd:0,fight:.5,src:[4],note:'수심 5~10m 바위에서 모자반·산호말과 함께 붙어 삽니다.'},
 {id:'doldom',name:'돌돔 어린 물고기',en:'Juvenile barred knifejaw',zone:'A',d:[4,9],where:'동도와 서도 사이 얕은 조숲',pts:40,kind:'fish',len:36,c:'#d8d2b8',c2:'#3d4248',spd:1.3,fight:1.3,bands:true,src:[1,2],note:'동도와 서도 사이 얕은 조숲에 어린 돌돔이 삽니다.'},
 {id:'bengae',name:'벵에돔 어린 물고기',en:'Juvenile largescale blackfish',zone:'A',d:[4,9],where:'동도와 서도 사이 얕은 조숲',pts:40,kind:'fish',len:36,c:'#4a5a5c',c2:'#7f9396',spd:1.3,fight:1.3,src:[1,2],note:'얕은 조숲에서 자라는 어린 벵에돔입니다.'},
 {id:'daehwang',name:'대황',zone:'B',d:[10,12],where:'수심 10m 전후',pts:10,kind:'weed',len:70,c:'#5a4a2a',c2:'#8a7340',spd:0,fight:.6,src:[4,5],note:'수심 10m 전후에 큰 숲을 이룹니다. 큰 것은 1.5m 이상 자라고, 울릉도·독도가 원산지라고 합니다.'},
 {id:'gamtae',name:'감태',zone:'B',d:[12,20],where:'수심 10~20m',pts:10,kind:'weed',len:60,c:'#6b5a2c',c2:'#a08a48',spd:0,fight:.6,src:[4],note:'대황보다 조금 깊은 10~20m에 자랍니다.'},
 {id:'jeonbok',name:'전복',en:'Abalone',zone:'B',d:[10,12],where:'대황 군락',pts:20,kind:'shell',len:30,c:'#7a6a5a',c2:'#b7c9c4',spd:0,fight:.9,src:[5],note:'대황 군락은 전복·소라의 먹이가 됩니다.'},
 {id:'sora',name:'소라',en:'Turban shell',zone:'B',d:[10,12],where:'대황 군락',pts:20,kind:'conch',len:28,c:'#8a6f55',c2:'#d0b28c',spd:0,fight:.8,src:[5],note:'대황 군락은 소라의 먹이가 됩니다.'},
 {id:'bangeo',name:'방어',en:'Japanese amberjack',zone:'C',d:[20,34],where:'암반 지역',pts:80,kind:'fish',len:64,c:'#6d8696',c2:'#d9d29a',spd:1.8,fight:1.6,line:true,src:[2],note:'독도 암반 지역에서 볼 수 있는 물고기입니다.'},
 {id:'yeoneo',name:'연어병치',zone:'C',d:[26,38],where:'가지초 중층',pts:80,kind:'fish',len:56,c:'#55626a',c2:'#a3b0b6',spd:1.4,fight:1.5,school:true,src:[1],note:'가지초에서 중층을 떼 지어 헤엄칩니다. 50cm 급도 있습니다.'},
 {id:'dohwa_b',name:'도화볼락',zone:'C',d:[34,40],where:'가지초 해송 주변',pts:80,kind:'fish',len:44,c:'#c46a5a',c2:'#efb59f',spd:.9,fight:1.6,spots:true,src:[1],note:'수심 40m 가지초 해송 주변에 무리 지어 삽니다.'},
 {id:'hokdom',name:'혹돔',en:'Asian sheepshead wrasse',zone:'C',d:[22,40],where:'암반 지대',pts:160,kind:'fish',len:86,c:'#9a4f45',c2:'#d39a85',spd:.8,fight:2.2,hump:true,src:[1],note:'독도 연안에서 가장 큰 물고기로 알려져 있고, 80cm가 넘는 개체도 있습니다. 밤에는 바위틈이나 굴속에서 잡니다.'},
 {id:'mullung',name:'물렁가시붉은새우',zone:'D',d:[150,260],where:'수심 150~300m (독도새우 세 종 전체)',pts:80,kind:'shrimp',len:40,c:'#d86a5a',c2:'#f2b39e',spd:.7,fight:1.7,src:[6,7],note:'독도새우 세 종 가운데 하나로 꽃새우라고도 부릅니다.'},
 {id:'gasibae',name:'가시배새우',zone:'D',d:[170,280],where:'수심 150~300m (독도새우 세 종 전체)',pts:160,kind:'shrimp',len:40,c:'#c9853a',c2:'#efd08e',spd:.7,fight:1.9,spiny:true,src:[6,7],note:'독도새우 세 종 가운데 하나로 닭새우라고도 부릅니다.'},
 {id:'dohwa_s',name:'도화새우',zone:'D',d:[190,300],where:'수심 150~300m',pts:160,kind:'shrimp',len:56,c:'#e08f86',c2:'#fbd3c6',spd:.6,fight:2.4,big:true,src:[6,7],note:'독도새우 가운데 가장 크고(최대 25cm) 귀합니다. 수심 150~300m에 삽니다.'}
];
const PROTECT={name:'유착나무돌산호',depth:25,note:'서도 서쪽 수심 약 25m에 국내 최대 군집이 있는 해양보호생물입니다. 건드리지 않고 지나가요.',src:[2]};
// 이 놀이의 저장 키는 이 넷뿐이다. 어드벤처(games-core.js)의 키를 읽거나 쓰지 않는다.
const KEYS=Object.freeze({dex:'dk-fish-dex',hall:'dk-fish-hall',prog:'dk-fish-prog',nick:'dk-fish-nick'});
// ── 성장 장치 ──
// ── 난이도 ── 힘(fight)으로 별 1~5개를 매기고, 별마다 점수를 두 배로 한다. 쉬운 것은 싸고, 어려울수록 비싸다.
const STAR_PTS=[0,10,20,40,80,160];
function starsOf(s){const f=s.fight;return f<=.6?1:f<=.9?2:f<=1.3?3:f<=1.7?4:5;}
// 미끼에 관심을 보일 확률(지나갈 때 한 번 정함). 대부분은 그냥 지나간다. 별 1(대황·감태·참담치)이 가장 드물게 걸린다.
// 움직이지 않는 생물(해조류·조개류)은 입질 없이 바로 걸린다(!).
const BAIT=[0,.2,.45,.4,.32,.25];
function baitChance(s){return BAIT[starsOf(s)];}
// 지나가는 생물 하나가 바늘에 다가왔을 때: 관심이 없으면 지나가고, 있으면 톡톡 건드리다가(이때 당기면 달아남) 문다.
function approach(s,rnd=Math.random){if(rnd()>=baitChance(s))return{want:false,ignore:3+rnd()*3};return{want:true,nibble:s.spd?.7+rnd()*1.3:0};}
// 점수 체계를 바꾸며(2026-11-07) 한 판 점수가 옛날의 절반쯤이 되어 기준도 절반으로 낮췄다. 낮추기만 해서 누구도 강등되지 않는다.
// ── 미끼 ── 하루에 10개를 그냥 주고, 오늘 스쿨 퀴즈를 하나 맞힐 때마다 2개를 더 준다. 다 쓰면 퀴즈를 풀고 와야 한다.
// 스쿨 기록은 이 기기의 저장값(SCHOOL_KEY)을 읽기만 하고 쓰지 않는다. 오늘(한국 시각) 점수를 받은 문항 수를 센다.
const BAIT_FREE=10,BAIT_PER_QUIZ=2,SCHOOL_KEY='dokdo-korea-school-cinematic-v1';
function kstDay(now){return new Date(now+9*3600000).toISOString().slice(0,10);}
function quizToday(school,day){const m=school&&typeof school==='object'&&school.m;if(!m||typeof m!=='object')return 0;let n=0;for(const r of Object.values(m))if(r&&r.courseRewardDay===day)n++;return n;}
function baitLeft(prog,quiz,day){const used=prog&&prog.bait&&prog.bait.day===day?Math.max(0,prog.bait.used|0):0;return Math.max(0,BAIT_FREE+BAIT_PER_QUIZ*Math.max(0,quiz|0)-used);}
function useBait(prog,day){if(!prog.bait||prog.bait.day!==day)prog.bait={day,used:0};prog.bait.used++;}
const LEVELS=[[0,'견습 어부','Apprentice angler'],[150,'독도 어부','Dokdo angler'],[500,'대황 숲 어부','Kelp forest angler'],[1250,'가지초 베테랑','Gajicho reef veteran'],[2500,'독도새우 명인','Dokdo shrimp master'],[5000,'독도 바다지기','Dokdo sea guardian']];
const UNLOCK_NEED={B:['얕은 바다 생물 3종','3 shallow-sea species'],C:['대황·감태 숲 생물 3종','3 kelp-forest species'],D:['혹돔 또는 도감 10종','the Asian sheepshead wrasse or 10 guide entries']};
const BADGES=[['first','첫 손맛','First bite'],['daehwang','대황 숲 지기','Kelp forest keeper'],['hokdom','혹돔과의 대결','Wrasse showdown'],['shrimp1','첫 독도새우','First Dokdo shrimp'],['shrimp3','독도새우 3종','All 3 Dokdo shrimp'],['combo5','5연속 낚시','5 in a row'],['perfect','완벽한 손맛','Perfect touch'],['coral','보호생물을 지켰어요','Protected the coral'],['score1000','한 판 600점','600 points in a round'],['zoneA','얕은 바다 도감 완성','Shallow sea guide complete'],['zoneB','대황 숲 도감 완성','Kelp forest guide complete'],['zoneC','가지초 도감 완성','Gajicho guide complete'],['zoneD','독도새우 도감 완성','Dokdo shrimp guide complete'],['dexAll','독도 바다 박사','Dokdo sea expert'],['mission','오늘의 임무 완수',"Today's mission done"]];
const MISSIONS=[
 {t:'자리돔 3마리 살피고 놓아주기',k:'sp',id:'jari',n:3},{t:'참담치 2곳 사진 찍기',k:'sp',id:'damchi',n:2},{t:'대황 2곳 살피기',k:'sp',id:'daehwang',n:2},
 {t:'감태 2곳 살피기',k:'sp',id:'gamtae',n:2},{t:'전복 1곳 사진 찍기',k:'sp',id:'jeonbok',n:1},{t:'한 판에 400점',k:'score',n:400},
 {t:'5연속으로 성공하기',k:'combo',n:5},{t:'한 판에 5종 만나기',k:'kinds',n:5},{t:'연어병치 2마리 살피고 놓아주기',k:'sp',id:'yeoneo',n:2},{t:'독도새우 1마리 살피고 놓아주기',k:'shrimp',n:1}];

// ── 순수 규칙 (화면 없이 시험할 수 있음) ──
function createStore(storage){return{get(k,d){try{const v=storage.getItem(k);return v?JSON.parse(v):d;}catch(e){return d;}},set(k,v){try{storage.setItem(k,JSON.stringify(v));return true;}catch(e){return false;}}};}
function loadSaved(store){return{dex:store.get(KEYS.dex,{}),hall:store.get(KEYS.hall,[]),prog:Object.assign({xp:0,unlocked:['A'],badges:{},mission:{}},store.get(KEYS.prog,{}))};}
function unlockReady(z,dex){if(z==='B')return SP.filter(s=>s.zone==='A'&&dex[s.id]).length>=3;if(z==='C')return SP.filter(s=>s.zone==='B'&&dex[s.id]).length>=3;if(z==='D')return !!dex.hokdom||SP.filter(s=>dex[s.id]).length>=10;return false;}
function newlyUnlocked(unlocked,dex){const out=[];for(const z of ['B','C','D'])if(!unlocked.includes(z)&&unlockReady(z,dex))out.push(z);return out;}
function maxDepthFor(isOpen){return isOpen('D')?300:isOpen('C')?40:isOpen('B')?20:10;}
function dayKey(d){return d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate();}
function todayMission(d){const k=dayKey(d||new Date());let h=0;for(const ch of k)h=(h*31+ch.charCodeAt(0))>>>0;return MISSIONS[h%MISSIONS.length];}
function levelOf(xp){let i=0;for(let k=0;k<LEVELS.length;k++)if(xp>=LEVELS[k][0])i=k;return i;}
// 세계 좌표: 수면 y=0. 깊이(m)를 세계 y로 바꿈 (중간 구간은 줄여 그림)
function yOf(m){if(m<=40)return m*24;if(m<=150)return 960+(m-40)*1.6;if(m<=300)return 1136+(m-150)*3.2;return 1616+(m-300)*.15;}
function mOf(y){if(y<=960)return y/24;if(y<=1136)return 40+(y-960)/1.6;if(y<=1616)return 150+(y-1136)/3.2;return 300+(y-1616)/.15;}
function mult(combo){return 1+.1*Math.min(10,Math.max(0,combo-1));}
function sizeFor(r){return r<.15?{key:'big',mult:1.5}:r<.45?{key:'small',mult:.8}:{key:'normal',mult:1};}
function isGolden(golden,timeLeft){return !!(golden&&timeLeft<=golden.from&&timeLeft>golden.to);}
function isPerfect(f){return f.got>0&&f.clean;}
function scoreCatch({pts,size,first,perfect,combo,gold,deep=0}){
 let p=pts*size.mult;const lines=[{id:'base',pts,size:size.key,v:Math.round(p)}];
 if(first){lines.push({id:'first',v:Math.round(pts*.5)});p+=pts*.5;}
 if(perfect){lines.push({id:'perfect',v:Math.round(pts*.3)});p+=pts*.3;}
 if(deep){lines.push({id:'deep',v:deep});p+=deep;}
 if(combo>1){const m=mult(combo);lines.push({id:'combo',combo,m,v:Math.round(p*(m-1))});p*=m;}
 if(gold){lines.push({id:'gold',v:Math.round(p)});p*=2;}
 return{total:Math.round(p),lines};
}
// ── 끌어올리기(타이밍) ── 챔질에 성공하면 공이 좌우로 오간다. 공이 초록 칸에 있을 때 톡 누르면 한 칸 끌어올린다.
// 별이 많을수록 칸이 좁고 공이 빠르며 더 여러 번 성공해야 한다. 끌어올릴수록(물고기가 지칠수록) 공이 조금씩 빨라진다.
// 놓치면 조금 다시 내려가고, 세 번 놓치면 줄이 끊어진다. 처음 몇 마리는 공을 느리게 해 손에 익게 한다.
const BAR=[0,.26,.22,.18,.15,.12],SPEED=[0,.55,.7,.85,1.05,1.3],NEED=[0,2,3,3,4,5],LIVES=3;
function startFight(s,hookY,easy){const n=starsOf(s);return{pos:0,dir:1,speed:SPEED[n]*(easy?.8:1),zw:BAR[n],zone:.62,need:NEED[n],got:0,miss:0,startY:hookY,goalY:hookY,flash:0,flashOk:false,total:0,clean:true};}
// 맞힌 뒤 새 칸은 공에서 .25 넘게 떨어진 곳에만 둔다(공이 바로 새 칸 안에 남아 공짜로 한 번 더 맞는 일이 없게).
function newZone(f,rnd){const h=f.zw/2,lo=[h,Math.max(h,f.pos-.25)],hi=[Math.min(1-h,f.pos+.25),1-h];const a=Math.max(0,lo[1]-lo[0]),b=Math.max(0,hi[1]-hi[0]);let u=rnd()*(a+b);f.zone=u<a?lo[0]+u:hi[0]+(u-a);if(a+b<=0)f.zone=f.pos<.5?1-h:h;}
function fightStep(f,s,hookY,tap,dt,rnd=Math.random){
 f.total+=dt;if(f.flash>0)f.flash-=dt;
 // 고르는 값(주지 않으면 예전 그대로): wait 시작 전에 공이 멈춰 있는 시간(이때 누른 것은 세지 않는다 — 입질에 연달아 누른 손이 곧바로 빗나감이 되지 않게),
 // rest 빗나간 뒤 다시 셀 때까지의 틈(연타로 한꺼번에 줄이 끊어지지 않게), lives 버티는 횟수.
 if(f.wait>0){f.wait-=dt;return{hookY,reel:false,hit:null,outcome:null};}
 if(f.rested>0){f.rested-=dt;tap=false;}
 const sp=f.speed*(1+.12*f.got);f.pos+=f.dir*sp*dt;if(f.pos>=1){f.pos=2-f.pos;f.dir=-1;}if(f.pos<=0){f.pos=-f.pos;f.dir=1;}
 let hit=null;
 if(tap&&f.got<f.need){hit=Math.abs(f.pos-f.zone)<=f.zw/2;f.flash=.35;f.flashOk=hit;
  if(hit){f.got++;f.goalY=f.got>=f.need?0:f.startY*(1-f.got/f.need);newZone(f,rnd);}
  else{f.miss++;f.clean=false;f.goalY=Math.min(f.startY,f.goalY+f.startY/f.need*.5);if(f.rest>0)f.rested=f.rest;}}
 hookY+=(f.goalY-hookY)*Math.min(1,dt*6);
 if(f.miss>=(f.lives||LIVES))return{hookY,reel:false,hit,outcome:'snapped'};
 if(f.got>=f.need&&hookY<=3)return{hookY:0,reel:false,hit,outcome:'landed'};
 return{hookY,reel:!!hit,hit,outcome:null};
}
// ── 바다마다 다른 노는 법 ── 얕은 바다는 위의 공 맞추기. 아래 셋은 이 페이지에서만 쓴다(캠프 낚시는 공 맞추기 그대로).
// 해조류·조개류·어린 물고기는 건드리지 않고 사진으로 기록한다. 미끼도 쓰지 않는다.
const PHOTO=Object.freeze(['damchi','doldom','bengae','daehwang','gamtae','jeonbok','sora']);
const isPhoto=s=>PHOTO.includes(s.id);
// 깊은 바다 보너스: 한 마리에 품이 더 드는 바다일수록 더 준다.
const DEEP={A:0,B:0,C:90,D:110};
const TOOLS=[
 {id:'line',name:'튼튼한 줄',en:'Strong line',t:'한 번 더 버텨요',e:'One more chance'},
 {id:'reel',name:'부드러운 릴',en:'Smooth reel',t:'움직임이 차분해요',e:'Calmer moves'},
 {id:'lamp',name:'밝은 등',en:'Bright lamp',t:'더 잘 보여요',e:'See more'}];
const WAYS={A:['공 맞추기','Hit the green'],B:['해초 사이로 비켜 내리기','Steer through the kelp'],C:['당겼다 놓았다 힘 겨루기','Pull and let go'],D:['불빛 몇 번으로 찾기','Find them with a few lights']};
const HINT={B:['◀ ▶를 눌러 해초 사이를 지나요. 생물 옆을 지나면 사진이 찍혀요.','Press ◀ ▶ to pass between the kelp. Pass close to take a photo.'],C:['지쳤을 때 꾹 당기고, 달아날 때는 손을 떼요.','Hold to pull while it is tired. Let go when it runs.'],D:['바다를 눌러 자리를 정하고 불을 켜요. 새우가 보이면 통발을 놓아요.','Tap the sea to aim and use a light. Drop a trap where you see shrimp.']};
const clamp=(v,a,b)=>v<a?a:v>b?b:v;
// 대황 숲: 줄이 저절로 내려가고 좌우로 비켜 해초 사이를 지난다. x는 0~1, d는 지나온 해초 줄 수.
const ROWS=7;
function startForest(tool,dive,rnd=Math.random){
 const gap=Math.max(.2,.3-.02*dive),rows=[],items=[],list=SP.filter(s=>s.zone==='B');let c=.5;
 for(let i=0;i<ROWS;i++){const lo=Math.max(gap/2+.05,c-.4),hi=Math.min(.95-gap/2,c+.4);c=i?lo+rnd()*(hi-lo):.35+rnd()*.3;rows.push(c);}
 // 생물 셋은 길에서 조금 벗어난 곳에 있다. 사진을 찍으려면 돌아가야 한다.
 for(const i of[1,3,5]){const m=(rows[i]+rows[i-1])/2,off=(rnd()<.5?-1:1)*(.14+rnd()*.1);let x=m+off;if(x<.1||x>.9)x=m-off;items.push({s:list[Math.floor(rnd()*list.length)],d:i+.5,x:clamp(x,.08,.92),got:false,gone:false});}
 return{x:.5,d:0,v:.86*(1+.06*Math.min(5,dive))*(tool==='reel'?.86:1),gap,rows,items,snag:0,stop:0,wait:.9,lives:LIVES+(tool==='line'?1:0),reach:tool==='lamp'?.15:.1,photos:[]};
}
// dir: -1 왼쪽, 1 오른쪽, 0 그대로. 돌려주는 값: {photo, snag, outcome}
function forestStep(f,dir,dt){
 const out={photo:null,snag:false,outcome:null};if(f.wait>0){f.wait-=dt;return out;}if(f.stop>0){f.stop-=dt;return out;}
 f.x=clamp(f.x+dir*.72*dt,.04,.96);const was=f.d;f.d+=f.v*dt;
 for(const q of f.items)if(!q.got&&!q.gone&&Math.abs(f.d-q.d)<.28&&Math.abs(f.x-q.x)<f.reach){q.got=true;f.photos.push(q.s);out.photo=q.s;}
 const k=Math.floor(f.d)-1;if(Math.floor(f.d)>Math.floor(was)&&k>=0&&k<ROWS&&Math.abs(f.x-f.rows[k])>f.gap/2){f.snag++;f.stop=.7;out.snag=true;const near=f.items.find(q=>q.d>f.d&&!q.got);if(near)near.gone=true;f.x+=(f.rows[k]-f.x)*.5;if(f.snag>=f.lives)out.outcome='stuck';}
 if(f.d>=ROWS+.6)out.outcome='done';return out;
}
// 가지초: 물고기가 달아나는 때와 지친 때가 번갈아 온다. 달아날 때 당기면 줄이 팽팽해져 끊어진다.
function startTug(s,tool,rnd=Math.random){const n=starsOf(s);return{n,dist:1,ten:.2,run:false,t:1.6+rnd()*.5,miss:0,lives:LIVES+(tool==='line'?1:0),soft:tool==='reel'?.9:1,warn:tool==='lamp'?.75:.5,flash:0,clean:true,total:0};}
function tugStep(f,hold,dt,rnd=Math.random){
 f.total+=dt;f.flash=Math.max(0,f.flash-dt);f.t-=dt;const hard=f.n>=5;
 if(f.t<=0){f.run=!f.run;f.t=f.run?(hard?.95:.9)+rnd()*.5:(hard?1.35:1.6)+rnd()*.7;}
 if(hold&&!f.was)f.ten+=f.run?.14:.05; // 홱 당기면 줄이 놀란다. 마구 두드리기는 통하지 않는다
 f.was=hold;
 if(hold){f.ten+=(f.run?(hard?1.06:1):.1)*f.soft*dt;f.dist-=(f.run?.02:hard?.19:.2)*dt;}else{f.ten=Math.max(0,f.ten-.42*dt);f.dist+=(f.run?.07:.025)*dt;}
 let slip=false;if(f.ten>=1){slip=true;f.miss++;f.clean=false;f.ten=.5;f.dist+=.14;f.flash=.4;}
 return{slip,soon:!f.run&&f.t<f.warn,outcome:f.miss>=f.lives?'snapped':f.dist>=1.4?'away':f.dist<=0?'landed':null};
}
// 독도새우 바다: 깜깜한 바다에서 불빛은 몇 번뿐. 본 자리를 기억해 통발을 놓는다. 너비를 1로 본 좌표.
function startDark(tool,high,rnd=Math.random){
 const list=SP.filter(s=>s.zone==='D'),k=Math.sqrt(high/1.25),shrimp=[];
 for(let i=0;i<4;i++){const s=list[i<2?0:i-1];let x=.5,y=.5;for(let j=0;j<40;j++){x=.12+rnd()*.76;y=.14+rnd()*(high-.28);if(Math.hypot(x-.5,y-high/2)>.16&&shrimp.every(q=>Math.hypot(q.x-x,q.y-y)>.22*k))break;}const a=rnd()*6.283,v=(starsOf(s)>4?.07:.045)*(tool==='reel'?.7:1);shrimp.push({s,x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,puff:.6+rnd()*2.5});}
 return{x:.5,y:high/2,high,k,shrimp,lights:3+(tool==='lamp'?1:0),traps:2+(tool==='line'?1:0),lit:null,puffs:[],usedL:0,usedT:0,r:(tool==='lamp'?.25:.2)*k};
}
function darkStep(f,dt,rnd=Math.random){
 if(f.lit){f.lit.t-=dt;if(f.lit.t<=0)f.lit=null;}
 for(const q of f.shrimp){q.x+=q.vx*dt;q.y+=q.vy*dt;if(q.x<.06||q.x>.94)q.vx*=-1;if(q.y<.08||q.y>f.high-.08)q.vy*=-1;q.x=clamp(q.x,.06,.94);q.y=clamp(q.y,.08,f.high-.08);
  // 거품은 새우 둘레 어딘가에서 올라온다. 어디를 비출지 알려 주는 실마리다.
  q.puff-=dt;if(q.puff<=0){q.puff=2.4+rnd()*2;const a=rnd()*6.283,r=(.1+rnd()*.13)*f.k;f.puffs.push({x:clamp(q.x+Math.cos(a)*r,.05,.95),y:clamp(q.y+Math.sin(a)*r,.05,f.high-.05),t:1.5});}}
 for(const b of f.puffs){b.t-=dt;b.y-=.03*dt;}f.puffs=f.puffs.filter(b=>b.t>0);
}
function darkLight(f){if(f.lights<=0||f.lit)return false;f.lights--;f.usedL++;f.lit={x:f.x,y:f.y,t:1.5};return true;}
const trapR=(s,f)=>(starsOf(s)>4?.08:.095)*f.k;
// 불을 한 번은 켜 봐야 통발을 놓을 수 있다. 빈 통발은 올리는 데 시간이 걸린다.
function darkTrap(f){if(!f.usedL)return{got:null,outcome:null,early:true};if(f.traps<=0)return{got:null,outcome:'empty'};f.traps--;f.usedT++;let best=null,bd=9;for(const q of f.shrimp){const d=Math.hypot(q.x-f.x,q.y-f.y);if(d<trapR(q.s,f)&&d<bd){bd=d;best=q.s;}}return{got:best,outcome:best?'landed':f.traps<=0?'empty':null};}

// 키 입력 판정. 잡은 카드가 떠 있을 때 누르고 있는 스페이스(자동 반복)는 무시한다.
function keyAction(st,key,repeat,inInput){
 if(inInput)return{prevent:false,act:null};
 if(st==='catch'&&(key===' '||key==='Enter'))return{prevent:true,act:repeat?null:'close'};
 if(!['play','bite','fight'].includes(st))return{prevent:false,act:null};
 if(key===' '||key==='ArrowDown')return{prevent:true,act:repeat?null:'press'};
 if(key==='ArrowUp')return{prevent:true,act:'up'};
 return{prevent:false,act:null};
}
// 캔버스 논리 크기: 상자 CSS 폭에 맞추되 360~900 사이. 휴대폰에서도 생물·글자가 줄지 않게 한다.
// boxHeight를 주면(낚시하는 동안의 휴대폰) 그 높이를 꽉 채운다.
function fitSize(boxWidth,boxHeight){const bw=Number(boxWidth)||900,W=Math.max(360,Math.min(900,Math.round(bw)));return{W,H:boxHeight?Math.round(W*boxHeight/bw):bw<560?Math.round(W*1.25):560};}
function pixelRatio(dpr){return Math.max(1,Math.min(2,Number(dpr)||1));}
// 첫 판 안내: 처음 하는 사람의 첫 마리에서만. 예전 저장(coachDone 없음)이라도 도감에 한 마리라도 있으면 띄우지 않는다.
function needsCoach(prog,dex){return !prog.coachDone&&!Object.keys(dex||{}).length;}
function coachStep(st,holdMain,hookY,fight){if(st==='play')return holdMain||hookY<=8?1:2;if(st==='bite')return 2;if(st==='fight')return fight&&fight.got>0?4:3;return 0;}
const COACH=[null,['1/4 내리기 · 단추를 누르고 있으면 줄이 내려갑니다.','1/4 Drop · Hold the button to let the line down.'],['2/4 기다리기 · 입질할 땐 참고, 느낌표(!)가 뜨면 바로 누릅니다.','2/4 Wait · Hold still while it nibbles, then press as soon as the ! appears.'],['3/4 톡 · 공이 초록 칸에 왔을 때 한 번 누릅니다.','3/4 Tap · Press once when the ball is in the green.'],['4/4 끌어올리기 · 맞힐 때마다 한 칸씩 올라오고, 세 번 놓치면 달아납니다.','4/4 Bring it up · Each hit pulls it up a step; miss three times and it gets away.']];
function shrimpCount(runCount){return SP.filter(q=>q.kind==='shrimp').reduce((a,q)=>a+(runCount[q.id]||0),0);}
function missionDone(m,run){if(m.k==='sp')return (run.runCount[m.id]||0)>=m.n;if(m.k==='score')return run.score>=m.n;if(m.k==='combo')return run.bestCombo>=m.n;if(m.k==='kinds')return new Set(run.caughtRun).size>=m.n;if(m.k==='shrimp')return shrimpCount(run.runCount)>=m.n;return false;}
function missionProgress(m,run){if(m.k==='sp')return Math.min(m.n,run.runCount[m.id]||0);if(m.k==='score')return Math.min(m.n,run.score);if(m.k==='combo')return Math.min(m.n,run.bestCombo);if(m.k==='kinds')return Math.min(m.n,new Set(run.caughtRun).size);if(m.k==='shrimp')return Math.min(m.n,shrimpCount(run.runCount));return 0;}

// ── 화면 ──
// 시험 모드 단추는 주소에 ?operator=1 이 있을 때만 운영자에게 보입니다.
function operatorView(search){try{return new URLSearchParams(search||'').get('operator')==='1';}catch(e){return false;}}
function boot(doc){
const $=id=>doc.getElementById(id);
let ls=null;try{ls=root.localStorage;}catch(e){}
const store=createStore(ls);
let {dex,hall,prog}=loadSaved(store);
const en=()=>root.DokdoLanguage?.lang==='en';
const tr=(ko,e)=>en()?e:ko;
const nm=s=>en()&&s.en?s.en:s.name;
const zn=z=>en()&&z.en?z.en:z.name;
const zr=z=>en()&&z.rangeEn?z.rangeEn:z.range;
const need=z=>UNLOCK_NEED[z][en()?1:0];
const FONT='Gmarket,"Apple SD Gothic Neo","Malgun Gothic",sans-serif';
const calm=!!root.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
const track=(n,p)=>{try{root.DokdoAnalytics?.track(n,p);}catch(e){}};
let testMode=false;
const today=()=>dayKey(new Date());
function saveProg(){store.set(KEYS.prog,prog);}
const baitNow=()=>{const d=kstDay(Date.now());return baitLeft(prog,quizToday(store.get(SCHOOL_KEY,null),d),d);};
function noBait(){$('nobait').hidden=false;}
// 판 도중에 미끼가 떨어져도 그 판은 끝까지 한다.
let toldBait=false;function spendBait(){if(baitNow()>0){useBait(prog,kstDay(Date.now()));saveProg();}else if(!toldBait){toldBait=true;say(tr('미끼를 다 썼지만 이번 판은 끝까지 할 수 있어요.','Out of bait, but you can finish this round.'));}}
const tool=()=>TOOLS.some(q=>q.id===prog.tool)?prog.tool:'line';
function isOpen(z){return testMode||prog.unlocked.includes(z);}
function maxDepth(){return maxDepthFor(isOpen);}
function nextNeed(){for(const z of ['B','C','D'])if(!isOpen(z))return {zone:ZONES.find(q=>q.id===z),need:need(z)};return null;}
function ig(n){const c=n.charCodeAt(n.length-1);return c>=0xAC00&&c<=0xD7A3&&(c-0xAC00)%28?n+'이':n+'가';}
function badge(id){if(prog.badges[id])return false;prog.badges[id]=today();saveProg();return true;}
const badgeName=id=>{const b=BADGES.find(q=>q[0]===id);return en()?b[2]:b[1];};
function missionText(m){if(!en())return m.t;if(m.k==='sp'){const s=SP.find(q=>q.id===m.id);return (isPhoto(s)?'Photograph ':'Meet and release ')+m.n+' × '+nm(s);}if(m.k==='score')return 'Score '+m.n+' in one round';if(m.k==='combo')return m.n+' successes in a row';if(m.k==='kinds')return 'Meet '+m.n+' species in one round';if(m.k==='shrimp')return 'Meet and release '+m.n+' Dokdo shrimp';return m.t;}

const cv=$('sea');let cx=cv.getContext('2d');
function cxSwap(ctx,fn){const keep=cx;cx=ctx;try{fn();}finally{cx=keep;}}
let W=900,H=560;
let DPR=1;
function fit(){const bx=$('box'),full=root.getComputedStyle($('stage')).position==='fixed',sz=fitSize(bx.clientWidth||900,full?bx.clientHeight:0);W=sz.W;H=sz.H;DPR=pixelRatio(root.devicePixelRatio);const pw=Math.round(W*DPR),ph=Math.round(H*DPR);if(cv.width!==pw||cv.height!==ph){cv.width=pw;cv.height=ph;}}
const narrow=()=>W<600;
const LOCK_BAND=90;let revealY=null;
function wrap(text,maxW){const words=String(text).split(' '),out=[];let line='';for(const w of words){const next=line?line+' '+w:w;if(line&&cx.measureText(next).width>maxW){out.push(line);line=w;}else line=next;}if(line)out.push(line);return out;}
const SKY=150;
const WORLD_BOTTOM=yOf(300)+220,BOAT_X=.34;

// ── 소리 ──
let ac=null;function actx(){if(!ac){try{ac=new (root.AudioContext||root.webkitAudioContext)();}catch(e){}}if(ac&&ac.state!=='running')ac.resume().catch(()=>{});return ac;}
function tone(f1,f2,dur,g,type,delay=0){const a=actx();if(!a)return;const o=a.createOscillator(),v=a.createGain(),t=a.currentTime+delay;o.type=type||'sine';o.frequency.setValueAtTime(f1,t);o.frequency.exponentialRampToValueAtTime(Math.max(30,f2),t+dur);v.gain.setValueAtTime(g,t);v.gain.exponentialRampToValueAtTime(.0001,t+dur);o.connect(v).connect(a.destination);o.start(t);o.stop(t+dur+.05);}
const sfx={bite(){tone(880,660,.12,.2,'square');tone(880,660,.12,.2,'square',.16);},reel(){tone(320+Math.random()*60,300,.04,.05,'triangle');},
 fanfare(rare){[523,659,784,1047].forEach((f,i)=>tone(f,f,.22,.18,'triangle',i*.09));if(rare)[1319,1568].forEach((f,i)=>tone(f,f,.35,.12,'sine',.4+i*.12));},
 miss(){tone(400,160,.35,.18,'sawtooth');},splash(){tone(200,80,.25,.15,'triangle');},no(){tone(300,300,.15,.12,'square');}};

// ── 상태 ──
let nib=null,lockUntil=0,autoUp=false;let st='idle',score=0,timeLeft=180,hookY=0,camY=0,holdMain=false,holdUp=false,caughtRun=[],bite=null,fight=null,last=0,t=0,flash=null,bubbles=[],combo=0,bestCombo=0,golden=null,splash=[],limitWarned=false,runCount={};
let crit=[],target='A',way=null,dive=0,side={l:false,r:false,kl:false,kr:false};
const HX=()=>W*BOAT_X+40,inSea=()=>['play','bite','fight','tug','forest','dark'].includes(st);
const run=()=>({runCount,score,bestCombo,caughtRun});
function spawn(){crit=[];for(const s of SP){const n=s.kind==='fish'?(s.school?4:s.id==='hokdom'?1:2):s.kind==='shrimp'?5:3;for(let i=0;i<n;i++){const m=s.d[0]+Math.random()*(s.d[1]-s.d[0]);crit.push({s,x:s.spd?Math.random()*W:W*BOAT_X+40+(Math.random()-.5)*180,y:yOf(m),dir:Math.random()<.5?-1:1,ph:Math.random()*6.28,cool:0});}}}
function zoneAt(m){if(m<=0.3)return null;if(m<10)return ZONES[0];if(m<20)return ZONES[1];if(m<=40)return ZONES[2];if(m<150)return {name:'찬물이 깔린 깊은 바다',en:'Deep sea over a cold-water layer',range:'40~150m'};if(m<=300)return ZONES[3];return {name:'해산 아래 심해',en:'Deep sea below the seamount',range:'300m 아래',rangeEn:'below 300m'};}

// ── 그리기 ──
function lerp(a,b,k){return a+(b-a)*k;}
function seaColor(y){const m=mOf(y);const k=Math.min(1,m/300);const r=Math.round(lerp(78,14,k)),g=Math.round(lerp(158,40,k)),b=Math.round(lerp(150,44,k));return `rgb(${r},${g},${b})`;}
function drawBackground(){
 const skyTop=-SKY-camY;cx.fillStyle='#dfe9e4';cx.fillRect(0,skyTop,W,SKY);
 const top=Math.max(0,-camY),g=cx.createLinearGradient(0,top,0,H);g.addColorStop(0,seaColor(Math.max(0,camY+top)));g.addColorStop(1,seaColor(camY+H));cx.fillStyle=g;cx.fillRect(0,top,W,H-top);
 // 해산 실루엣 (뒤 배경): 수면 위로 동도·서도, 아래로 넓어지는 화산체
 cx.save();cx.translate(0,-camY);
 const cxm=W*.68,k=Math.max(.6,Math.min(1,W/900));
 cx.fillStyle='rgba(20,48,50,.55)';cx.beginPath();cx.moveTo(cxm-110*k,0);
 cx.bezierCurveTo(cxm-160*k,240,cxm-260*k,700,cxm-330*k,1100);cx.bezierCurveTo(cxm-420*k,1500,cxm-560*k,1800,cxm-700*k,WORLD_BOTTOM);
 cx.lineTo(cxm+700*k,WORLD_BOTTOM);cx.bezierCurveTo(cxm+560*k,1800,cxm+420*k,1500,cxm+330*k,1100);cx.bezierCurveTo(cxm+260*k,700,cxm+160*k,240,cxm+110*k,0);cx.closePath();cx.fill();
 // 수면 위 두 섬 (서도 왼쪽 높고 뾰족, 동도 오른쪽 낮고 평평)
 cx.save();cx.translate(cxm,0);cx.scale(k,k);cx.fillStyle='#4f5b4e';cx.beginPath();cx.moveTo(-105,0);cx.lineTo(-92,-58);cx.lineTo(-70,-96);cx.lineTo(-52,-70);cx.lineTo(-30,-40);cx.lineTo(-18,0);cx.fill();
 cx.fillStyle='#5d6a5a';cx.beginPath();cx.moveTo(6,0);cx.lineTo(18,-44);cx.lineTo(44,-60);cx.lineTo(78,-58);cx.lineTo(96,-30);cx.lineTo(108,0);cx.fill();cx.restore();
 cx.fillStyle='#232528';cx.font='500 14px '+FONT;cx.textAlign='center';cx.fillText(tr('서도','Seodo'),cxm-62*k,-104*k-4);cx.fillText(tr('동도','Dongdo'),cxm+58*k,-68*k-4);
 for(let i=0;i<14;i++){const x=(i*71+30)%W,base=yOf(13+(i%3)),h=110+(i%4)*14;weed(x,base,h,'#4c3f22','#7b6533',t*1.2+i);}
 for(let i=0;i<3;i++){const x=W*.18+i*W*.3,base=yOf(40);seaFan(x,base);}
 coral(W*.47,yOf(PROTECT.depth));
 cx.textAlign='left';cx.font='500 14px '+FONT;
 for(const z of ZONES){const y=yOf(z.top);cx.fillStyle='rgba(255,255,255,.18)';cx.fillRect(0,y,W,1);cx.fillStyle='rgba(255,255,255,.85)';cx.fillText(zn(z)+' · '+z.range,12,y+20);}
 const gapY=yOf(40),gapH=yOf(150)-gapY;cx.fillStyle='rgba(255,255,255,.06)';cx.fillRect(0,gapY+2,W,gapH-4);cx.fillStyle='rgba(255,255,255,.75)';wrap(tr('40~150m · 수심 50~80m 아래로 찬물이 깔립니다 (줄여 그림)','40~150m · Cold water lies below 50~80m (drawn compressed)'),W-24).forEach((l,n,a)=>cx.fillText(l,12,gapY+gapH/2+5+(n-(a.length-1)/2)*20));
 const by=yOf(300);cx.fillStyle='rgba(255,255,255,.75)';wrap(tr('해산은 약 2,000m 심해저까지 이어집니다','The seamount continues to the deep seafloor at about 2,000m'),W-24).forEach((l,n)=>cx.fillText(l,12,by+40+n*20));
 cx.restore();
}
function weed(x,base,h,c1,c2,ph){const sy=base-camY;if(sy<-h-20||sy-h>H+20)return;cx.save();cx.translate(x,base);cx.strokeStyle=c1;cx.lineWidth=5;cx.beginPath();cx.moveTo(0,0);cx.quadraticCurveTo(Math.sin(ph)*6,-h*.5,Math.sin(ph)*10,-h*.62);cx.stroke();
 cx.fillStyle=c2;for(let k=0;k<5;k++){const a=-1.2+k*.6+Math.sin(ph+k)*.12;cx.save();cx.translate(Math.sin(ph)*10,-h*.62);cx.rotate(a);cx.beginPath();cx.ellipse(0,-h*.22,6,h*.24,0,0,6.283);cx.fill();cx.restore();}cx.restore();}
function seaFan(x,base){cx.save();cx.translate(x,base);cx.strokeStyle='#2c2f2a';cx.lineWidth=3;const br=(len,a,d)=>{if(d>4)return;cx.save();cx.rotate(a);cx.beginPath();cx.moveTo(0,0);cx.lineTo(0,-len);cx.stroke();cx.translate(0,-len);br(len*.72,-.45,d+1);br(len*.72,.4,d+1);cx.restore();};br(40,0,0);cx.restore();}
function coral(x,base){cx.save();cx.translate(x,base);cx.fillStyle='#e6b36a';const blob=(bx,by,r)=>{cx.beginPath();cx.arc(bx,by,r,0,6.283);cx.fill();};for(let i=0;i<9;i++)blob(-40+i*10,-6-Math.abs(4-i)*5,9);if(st==='tug'){cx.restore();return;}cx.fillStyle='#232528';cx.fillRect(-60,10,120,22);cx.fillStyle='#FFD23F';cx.font='500 14px '+FONT;cx.textAlign='center';cx.fillText(tr('보호생물','Protected'),0,26);cx.restore();}

function drawCreature(c,x,y,scale,dir,ph){const s=c.kind?c:c.s;const L=s.len*scale;cx.save();cx.translate(x,y);cx.scale(dir,1);
 if(s.kind==='fish'){const h=L*(s.tall?.6:s.hump?.48:.38);cx.fillStyle=s.c;cx.beginPath();cx.ellipse(0,0,L/2,h/2,0,0,6.283);cx.fill();
  if(s.hump){cx.beginPath();cx.ellipse(L*.3,-h*.32,L*.13,h*.22,0,0,6.283);cx.fill();}
  cx.beginPath();cx.moveTo(-L*.45,0);cx.lineTo(-L*.7,-h*.42+Math.sin(ph)*3);cx.lineTo(-L*.7,h*.42+Math.sin(ph)*3);cx.closePath();cx.fill();
  cx.fillStyle=s.c2;cx.beginPath();cx.ellipse(L*.02,h*.14,L*.36,h*.2,0,0,6.283);cx.fill();
  if(s.stripe){cx.fillStyle='rgba(60,90,140,.55)';cx.fillRect(-L*.35,-h*.08,L*.7,h*.12);}
  if(s.bands){cx.fillStyle=s.c2;for(let k=-2;k<=2;k++)cx.fillRect(k*L*.14-L*.03,-h*.45,L*.07,h*.9);}
  if(s.line){cx.fillStyle=s.c2;cx.fillRect(-L*.45,-h*.05,L*.85,h*.1);}
  if(s.spots){cx.fillStyle='rgba(255,255,255,.55)';for(let k=0;k<4;k++){cx.beginPath();cx.arc(-L*.2+k*L*.12,-h*.12,L*.03,0,6.283);cx.fill();}}
  cx.fillStyle='#fff';cx.beginPath();cx.arc(L*.33,-h*.08,Math.max(2,L*.05),0,6.283);cx.fill();cx.fillStyle='#232528';cx.beginPath();cx.arc(L*.34,-h*.08,Math.max(1.2,L*.025),0,6.283);cx.fill();}
 else if(s.kind==='shrimp'){cx.strokeStyle=s.c;cx.fillStyle=s.c;cx.lineWidth=Math.max(2,L*.05);for(let k=0;k<6;k++){cx.beginPath();cx.ellipse(-L*.3+k*L*.12,Math.sin(k*.6)*L*.04,L*.09,L*.12-k*L*.008,0,0,6.283);cx.fill();}
  cx.fillStyle=s.c2;for(let k=0;k<5;k++){cx.beginPath();cx.ellipse(-L*.28+k*L*.12,-L*.03,L*.05,L*.05,0,0,6.283);cx.fill();}
  cx.beginPath();cx.moveTo(L*.36,-L*.04);cx.quadraticCurveTo(L*.8,-L*.3+Math.sin(ph)*4,L*1.05,-L*.12);cx.moveTo(L*.36,0);cx.quadraticCurveTo(L*.8,-L*.12,L*1.0,L*.06+Math.sin(ph)*4);cx.stroke();
  if(s.spiny){cx.strokeStyle=s.c2;for(let k=0;k<5;k++){cx.beginPath();cx.moveTo(-L*.3+k*L*.12,-L*.1);cx.lineTo(-L*.32+k*L*.12,-L*.2);cx.stroke();}}
  cx.fillStyle='#232528';cx.beginPath();cx.arc(L*.34,-L*.08,Math.max(1.5,L*.03),0,6.283);cx.fill();}
 else if(s.kind==='shell'){cx.fillStyle=s.c;cx.beginPath();cx.ellipse(0,0,L*.5,L*.34,0,0,6.283);cx.fill();cx.strokeStyle=s.c2;cx.lineWidth=2;for(let k=1;k<4;k++){cx.beginPath();cx.ellipse(-L*.1,0,L*.12*k,L*.08*k,0,0,6.283);cx.stroke();}}
 else if(s.kind==='conch'){cx.fillStyle=s.c;cx.beginPath();cx.moveTo(-L*.5,L*.25);cx.lineTo(L*.4,L*.25);cx.lineTo(L*.1,-L*.45);cx.closePath();cx.fill();cx.fillStyle=s.c2;for(let k=0;k<4;k++)cx.fillRect(-L*.3+k*L*.18,L*.02-k*L*.1,L*.12,L*.06);}
 else if(s.kind==='mussel'){cx.fillStyle=s.c;cx.beginPath();cx.ellipse(0,0,L*.5,L*.22,-.3,0,6.283);cx.fill();cx.strokeStyle=s.c2;cx.lineWidth=2;cx.beginPath();cx.moveTo(-L*.45,L*.1);cx.lineTo(L*.45,-L*.1);cx.stroke();}
 else if(s.kind==='weed'){cx.strokeStyle=s.c;cx.lineWidth=Math.max(2,L*.06);cx.beginPath();cx.moveTo(0,L*.45);cx.lineTo(0,-L*.05);cx.stroke();cx.fillStyle=s.c2;for(let k=0;k<4;k++){cx.save();cx.translate(0,-L*.05);cx.rotate(-1+k*.66+Math.sin(ph+k)*.1);cx.beginPath();cx.ellipse(0,-L*.2,L*.06,L*.22,0,0,6.283);cx.fill();cx.restore();}}
 cx.restore();}

function drawWorld(){
 cx.save();cx.translate(0,-camY);
 for(const c of crit){if(c.y<camY-60||c.y>camY+H+60)continue;if(c===bite?.c&&(st==='fight'||st==='bite'||st==='tug'))continue;drawCreature(c,c.x,c.y+Math.sin(c.ph)*3,1,c.dir,c.ph);}
 if(maxDepth()<300&&revealY!==null){const ly=revealY,nn=nextNeed();cx.fillStyle='rgba(6,20,24,.95)';cx.fillRect(0,ly,W,WORLD_BOTTOM-ly+H);cx.strokeStyle='#FFD23F';cx.setLineDash([10,8]);cx.lineWidth=2;cx.beginPath();cx.moveTo(0,ly);cx.lineTo(W,ly);cx.stroke();cx.setLineDash([]);
  if(nn){cx.font='500 15px '+FONT;cx.textAlign='left';cx.fillStyle='#FFD23F';const ls=wrap(tr('잠김 · '+nn.zone.name,'Locked · '+nn.zone.en),W-28).concat(wrap(tr('열리는 조건: '+nn.need,'Opens with '+nn.need),W-28));ls.forEach((l,n)=>{cx.fillStyle=n?'rgba(255,255,255,.85)':'#FFD23F';cx.fillText(l,14,ly+28+n*21);});}}
 const bx=W*BOAT_X;cx.fillStyle='#e9e2cf';cx.beginPath();cx.moveTo(bx-46,-6);cx.lineTo(bx+46,-6);cx.lineTo(bx+32,12);cx.lineTo(bx-32,12);cx.closePath();cx.fill();
 cx.fillStyle='#232528';cx.fillRect(bx-10,-34,6,28);cx.fillStyle='#B6D80C';cx.beginPath();cx.moveTo(bx-4,-34);cx.lineTo(bx+20,-28);cx.lineTo(bx-4,-22);cx.fill();
 cx.strokeStyle='rgba(255,255,255,.9)';cx.lineWidth=1.5;cx.beginPath();cx.moveTo(bx+40,-20);cx.lineTo(bx+40,hookY);cx.stroke();
 cx.strokeStyle='#e8e8e8';cx.lineWidth=3;cx.beginPath();cx.arc(bx+40,hookY+6,6,0,Math.PI);cx.stroke();
 if(st==='bite'||st==='fight'||st==='tug'){const c=bite.c,z=st==='tug'&&way.run?Math.sin(t*16)*12:0;drawCreature(c,bx+40+z,hookY+20,1,c.dir,t*8);}
 if(st==='bite'){cx.fillStyle='#FFD23F';cx.font='700 34px '+FONT;cx.textAlign='center';cx.fillText('!',bx+40,hookY-14+Math.sin(t*20)*3);}
  if(nib&&st==='play'){cx.fillStyle='rgba(255,255,255,.85)';cx.font='700 18px '+FONT;cx.textAlign='center';cx.fillText(isPhoto(nib.c.s)?tr('다가와요…','coming…'):tr('입질…','nibble…'),bx+40+Math.sin(t*14)*3,hookY-12);}
 for(const p of splash){cx.fillStyle='rgba(255,255,255,'+p.a+')';cx.beginPath();cx.arc(p.x,p.y,p.r,0,6.283);cx.fill();}
 for(const b of bubbles){cx.strokeStyle='rgba(255,255,255,'+b.a+')';cx.lineWidth=1.5;cx.beginPath();cx.arc(b.x,b.y,b.r,0,6.283);cx.stroke();}
 cx.strokeStyle='rgba(255,255,255,.7)';cx.lineWidth=2;cx.beginPath();for(let x=0;x<=W;x+=20)cx.lineTo(x,Math.sin(x*.03+t*2)*2);cx.stroke();
 cx.restore();
 if(combo>1&&!(st==='tug'&&narrow())){cx.fillStyle='rgba(35,37,40,.8)';cx.fillRect(12,12,170,40);cx.fillStyle='#B6D80C';cx.font='700 22px '+FONT;cx.textAlign='left';cx.fillText(combo+' COMBO  x'+mult(combo).toFixed(1),22,40,150);}
 if(isGolden(golden,timeLeft)){const gy=narrow()&&combo>1?58:12;cx.save();cx.translate(0,gy-12);cx.fillStyle='rgba(255,210,63,.92)';cx.fillRect(W-252,12,240,40);cx.fillStyle='#232528';cx.font='500 16px '+FONT;cx.textAlign='center';cx.fillText(tr('황금 시간 · 점수 2배 '+Math.ceil(timeLeft-golden.to)+'초','Golden time · 2x points '+Math.ceil(timeLeft-golden.to)+'s'),W-132,38,228);cx.restore();}
 if(st==='fight')drawFight();if(st==='tug')drawTug();
 if(flash){cx.font='500 16px '+FONT;const ls=wrap(flash.text,W-56),fw=narrow()?W-24:Math.min(W-40,Math.max(520,Math.max(...ls.map(l=>cx.measureText(l).width))+32)),fy=narrow()?(combo>1?104:64):18,fh=20+ls.length*22;cx.fillStyle='rgba(35,37,40,.86)';cx.fillRect((W-fw)/2,fy,fw,fh);cx.fillStyle='#fff';cx.textAlign='center';ls.forEach((l,n)=>cx.fillText(l,W/2,fy+27+n*22));}
}
// 대황 숲: 바늘은 위쪽에 머물고 해초가 아래에서 다가온다
function drawForest(){const f=way,top=H*.24,sp=H*.2,hx=f.x*W,g=cx.createLinearGradient(0,0,0,H);g.addColorStop(0,'#2f7f78');g.addColorStop(1,'#123f3f');cx.fillStyle=g;cx.fillRect(0,0,W,H);
 const yAt=d=>top+(d-f.d)*sp;
 for(let i=0;i<f.rows.length;i++){const y=yAt(i+1);if(y<-70||y>H+70)continue;const a=(f.rows[i]-f.gap/2)*W,b=(f.rows[i]+f.gap/2)*W;
  for(const [x0,x1] of [[0,a],[b,W]]){cx.fillStyle='#4c3f22';cx.beginPath();cx.roundRect?cx.roundRect(x0-20,y-7,x1-x0+(x0?40:20),14,7):cx.rect(x0,y-7,x1-x0,14);cx.fill();
   const edge=x0?x0+11:x1-11;for(let x=x0+11;x<x1-4;x+=23)leaf(x,y,i+x);leaf(edge,y,i);}}
 for(const q of f.items){const y=yAt(q.d);if(y<-60||y>H+60||q.gone)continue;cx.fillStyle=q.got?'rgba(182,216,12,.35)':'rgba(255,255,255,.2)';cx.beginPath();cx.arc(q.x*W,y,Math.min(40,f.reach*W),0,6.283);cx.fill();drawCreature(q.s,q.x*W,y,Math.min(1,44/q.s.len),1,t*3);if(!q.got){cx.strokeStyle='#FFD23F';cx.lineWidth=2;cx.beginPath();cx.arc(q.x*W,y,Math.min(40,f.reach*W),0,6.283);cx.stroke();}}
 cx.strokeStyle='rgba(255,255,255,.9)';cx.lineWidth=1.5;cx.beginPath();cx.moveTo(W*.5,0);cx.quadraticCurveTo(W*.5,top*.5,hx,top-16);cx.stroke();
 // 사진기
 const no=f.stop>0?Math.sin(t*50)*4:0;cx.fillStyle=f.stop>0?'#ff8a80':'#FFD23F';cx.beginPath();cx.roundRect?cx.roundRect(hx-17+no,top-14,34,26,6):cx.rect(hx-17+no,top-14,34,26);cx.fill();cx.fillStyle='#232528';cx.beginPath();cx.arc(hx+no,top,8,0,6.283);cx.fill();cx.fillStyle='#bfe9ff';cx.beginPath();cx.arc(hx+no-2,top-2,3,0,6.283);cx.fill();
 panel(tr('사진 '+f.photos.length+'장','Photos '+f.photos.length),f.lives,f.snag);}
function leaf(x,y,ph){cx.fillStyle='#7b6533';for(const k of [-1,1]){cx.save();cx.translate(x,y);cx.rotate(k*(.5+Math.sin(t*1.4+ph)*.12));cx.beginPath();cx.ellipse(0,k*17,6,20,0,0,6.283);cx.fill();cx.restore();}}
function panel(text,lives,miss){cx.fillStyle='rgba(35,37,40,.86)';cx.fillRect(0,H-38,W,38);cx.fillStyle='#fff';cx.font='500 16px '+FONT;cx.textAlign='left';cx.fillText(text,14,H-13);cx.textAlign='right';cx.fillStyle='#FF8A80';cx.fillText('♥'.repeat(Math.max(0,lives-miss))+'♡'.repeat(Math.min(lives,miss)),W-14,H-13);}
// 가지초: 줄 힘 겨루기
function drawTug(){const f=way,bw=W-80,bx=40,by=H-92,soon=!f.run&&f.t<f.warn;cx.fillStyle='rgba(35,37,40,.92)';cx.fillRect(bx-28,by-44,bw+56,130);
 cx.font='700 18px '+FONT;cx.textAlign='center';cx.fillStyle=f.run?'#FF8A80':soon?'#FFD23F':'#B6D80C';cx.fillText(f.run?tr('달아나요! 손을 떼요','It runs! Let go'):soon?tr('곧 달아나요','About to run'):tr('지쳤어요! 꾹 당겨요','It is tired! Hold to pull'),W/2,by-18,bw);
 cx.fillStyle='#383C41';cx.fillRect(bx,by,bw,20);cx.fillStyle=f.ten>.75?'#FF8A80':f.ten>.5?'#FFD23F':'#B6D80C';cx.fillRect(bx,by,bw*Math.min(1,f.ten),20);
 cx.font='500 14px '+FONT;cx.textAlign='left';cx.fillStyle='#fff';cx.fillText(tr('줄 팽팽함','Line tension'),bx,by+40);cx.fillText(tr('배까지','To the boat'),bx,by+66);
 const x0=bx+(en()?96:58),w=bx+bw-x0-70;cx.fillStyle='#383C41';cx.fillRect(x0,by+55,w,12);cx.fillStyle='#8fd3ff';cx.fillRect(x0,by+55,w*clamp(1-f.dist,0,1),12);
 cx.textAlign='right';cx.fillStyle='#FF8A80';cx.fillText('♥'.repeat(Math.max(0,f.lives-f.miss))+'♡'.repeat(Math.min(f.lives,f.miss)),bx+bw,by+66);}
// 독도새우 바다: 불빛을 켠 자리만 보인다
function drawDark(){const f=way,X=x=>x*W,Y=y=>y*W;cx.fillStyle='#0c2c3c';cx.fillRect(0,0,W,H);
 cx.fillStyle='#16394a';for(let i=0;i<9;i++){cx.beginPath();cx.ellipse((i*137+40)%W,(i*211+60)%H,46,20,i,0,6.283);cx.fill();}
 for(const q of f.shrimp)drawCreature(q.s,X(q.x),Y(q.y),.8,q.vx<0?-1:1,t*6);
 cx.fillStyle='#03090f';cx.beginPath();cx.rect(0,0,W,H);if(f.lit)cx.arc(X(f.lit.x),Y(f.lit.y),f.r*W,0,6.283);cx.fill('evenodd');
 if(f.lit){cx.strokeStyle='#FFE9A8';cx.lineWidth=3;cx.beginPath();cx.arc(X(f.lit.x),Y(f.lit.y),f.r*W,0,6.283);cx.stroke();}
 for(const b of f.puffs){cx.strokeStyle='rgba(190,230,255,'+Math.min(.9,b.t)+')';cx.lineWidth=2;for(const o of [[0,0,5],[8,-10,3],[-6,-14,3]]){cx.beginPath();cx.arc(X(b.x)+o[0],Y(b.y)+o[1],o[2],0,6.283);cx.stroke();}}
 const ax=X(f.x),ay=Y(f.y),r=.095*f.k*W;cx.strokeStyle='#B6D80C';cx.lineWidth=3;cx.setLineDash([8,6]);cx.beginPath();cx.arc(ax,ay,r,0,6.283);cx.stroke();cx.setLineDash([]);cx.beginPath();cx.moveTo(ax-8,ay);cx.lineTo(ax+8,ay);cx.moveTo(ax,ay-8);cx.lineTo(ax,ay+8);cx.stroke();
 cx.fillStyle='rgba(35,37,40,.9)';cx.fillRect(0,H-38,W,38);cx.fillStyle='#fff';cx.font='500 16px '+FONT;cx.textAlign='left';cx.fillText(tr('거품 가까이에 새우가 있어요','Shrimp are near the bubbles'),14,H-13,W-28);}
function drawFlash(){if(!flash)return;cx.font='500 16px '+FONT;cx.textAlign='center';const ls=wrap(flash.text,W-56),fh=20+ls.length*22;cx.fillStyle='rgba(35,37,40,.9)';cx.fillRect(12,10,W-24,fh);cx.fillStyle='#fff';ls.forEach((l,n)=>cx.fillText(l,W/2,37+n*22));}
function drawFight(){const f=fight,bw=W-80,bx=40,by=H-86;cx.fillStyle='rgba(35,37,40,.9)';cx.fillRect(bx-12,by-34,bw+24,112);
 cx.fillStyle='#fff';cx.font='500 15px '+FONT;cx.textAlign='left';cx.fillText(nm(bite.c.s)+' '+'★'.repeat(starsOf(bite.c.s)),bx,by-12,bw-(narrow()?110:170));
 cx.textAlign='right';cx.fillStyle='#B6D80C';cx.fillText(isPhoto(bite.c.s)?tr('사진 찍기','Photo'):tr('수면까지 '+Math.max(0,Math.round(mOf(hookY)))+'m',Math.max(0,Math.round(mOf(hookY)))+'m to surface'),bx+bw,by-12);
 const fl=f.flash>0;cx.fillStyle=fl?(f.flashOk?'#3d5a12':'#5a2622'):'#383C41';cx.fillRect(bx,by,bw,22);
 cx.fillStyle=fl&&f.flashOk?'#d8ff3a':'rgba(182,216,12,.85)';cx.fillRect(bx+(f.zone-f.zw/2)*bw,by,f.zw*bw,22);
 cx.fillStyle='#FFD23F';cx.beginPath();cx.arc(bx+f.pos*bw,by+11,10,0,6.283);cx.fill();
 cx.textAlign='left';cx.font='500 14px '+FONT;cx.fillStyle='#A7ABB0';cx.fillText(isPhoto(bite.c.s)?tr('초점','Focus'):tr('끌어올림','Pulled'),bx,by+46);
 for(let i=0;i<f.need;i++){cx.fillStyle=i<f.got?'#B6D80C':'#383C41';cx.beginPath();cx.arc(bx+92+i*20,by+41,7,0,6.283);cx.fill();}
 cx.textAlign='right';cx.fillStyle='#FF8A80';cx.fillText('♥'.repeat(Math.max(0,f.lives-f.miss))+'♡'.repeat(Math.min(f.lives,f.miss)),bx+bw,by+46);}

// ── 진행 ──
function el(tag,cls,text){const e=doc.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e;}
function setInfo(){const m=mOf(hookY),z=zoneAt(m),box=$('info');box.replaceChildren();if(!z){box.append(el('b','',tr('지금 위치: 배 위','Now: on the boat')),el('span','f-note',st==='idle'?tr('처음에는 얕은 바다(0~10m)만 열려 있습니다. 생물을 모으면 대황 숲, 가지초, 독도새우 바다(150~300m)가 차례로 열립니다.','At first only the shallow sea (0~10m) is open. Collect creatures to open the kelp forest, Gajicho reef and the Dokdo shrimp sea (150~300m) in turn.'):tr('내리기를 눌러 줄을 내려 보세요.','Press Drop to let your line down.')));return;}
 const near=SP.filter(s=>{const zz=ZONES.find(q=>q.id===s.zone);return zz&&zz===z;}).map(nm);box.append(el('b','',tr('지금 위치: ','Now: ')+zn(z)+' ('+zr(z)+')'),el('span','f-note',near.length?tr('이곳에 사는 생물: ','Living here: ')+near.join(', '):tr('이 수심은 화면에서 줄여 그렸습니다. 더 내려가 보세요.','This depth is drawn compressed on screen. Keep going down.')));}
function hud(){$('h-score').textContent=score;const s=Math.max(0,Math.ceil(timeLeft));$('h-time').textContent=Math.floor(s/60)+':'+String(s%60).padStart(2,'0');$('h-depth').textContent=Math.round(mOf(hookY))+'m';const got=SP.filter(s=>dex[s.id]).length;$('h-dex').textContent=got+'/'+SP.length;}
function say(text,sec=2.2){flash={text,until:t+sec};}
function start(){actx();if(baitNow()<=0){$('start').hidden=true;$('end').hidden=true;noBait();return;}toldBait=false;way=null;dive=0;side.l=side.r=side.kl=side.kr=false;if(!isOpen(target))target='A';score=0;timeLeft=180;hookY=0;camY=-SKY;caughtRun=[];combo=0;bestCombo=0;runCount={};limitWarned=false;nib=null;autoUp=false;lockUntil=0;const g0=40+Math.random()*100;golden={from:g0+20,to:g0,announced:false};st='play';coachOn=needsCoach(prog,dex);spawn();$('start').hidden=true;if(root.innerWidth<900)$('stage')?.scrollIntoView?.({block:'start',behavior:calm?'auto':'smooth'});$('end').hidden=true;$('b-main').disabled=false;$('stage')?.classList.add('is-live');mainLabel();renderSeas();if(target!=='A')say(seaLine(target),3);setInfo();hud();track('fish_start',{});}
const NEAR={A:['얕은 바다','Shallow'],B:['대황 숲','Kelp'],C:['가지초','Gajicho'],D:['독도새우','Shrimp']};
const seaLine=z=>zn(ZONES.find(q=>q.id===z))+' · '+WAYS[z][en()?1:0];
function setBtn(id,big,small){const b=$(id);b.querySelector('span').textContent=big;b.querySelector('small').textContent=small;}
function mainLabel(){const two=st==='forest'||st==='dark',ph=bite&&isPhoto(bite.c.s);$('b-main').hidden=two;$('b-pair').hidden=!two;
 if(st==='forest'){setBtn('b-l','◀',tr('왼쪽','Left'));setBtn('b-r','▶',tr('오른쪽','Right'));$('b-l').disabled=$('b-r').disabled=false;return;}
 if(st==='dark'){setBtn('b-l',tr('불 켜기','Light'),tr(way.lights+'번 남음',way.lights+' left'));setBtn('b-r',tr('통발 놓기','Drop trap'),tr(way.traps+'번 남음',way.traps+' left'));$('b-l').disabled=!way.lights;$('b-r').disabled=!way.usedL;return;}
 const go={A:tr('누르는 동안 줄이 내려가요','Hold to let the line down'),B:tr('꾹 눌러 숲까지 내려요','Hold to reach the kelp'),C:tr('20m보다 깊이 내려 기다려요','Drop below 20m and wait'),D:tr('꾹 눌러 깊은 바다까지 내려요','Hold to reach the deep sea')}[target];
 const [big,small]=st==='fight'?(ph?[tr('찰칵!','Click!'),tr('공이 초록 칸에 오면 찍어요','Shoot when the ball is in the green')]:[tr('톡!','Tap!'),tr('공이 초록 칸에 오면 눌러요','Press when the ball is in the green')]):
  st==='tug'?[tr('꾹 당기기','Hold to pull'),tr('달아날 때는 손을 떼요','Let go when it runs')]:
  st==='bite'?(ph?[tr('사진기!','Camera!'),tr('지금 누르면 찍을 수 있어요','Press now to take a photo')]:[tr('챔질!','Strike!'),tr('지금 누르면 걸려요','Press now to hook it')]):
  nib?[tr('참아요','Wait'),tr('! 가 뜨면 눌러요','Press when ! appears')]:
  autoUp?[tr('줄 감는 중','Reeling up'),tr('누르면 다시 내려가요','Press to drop again')]:
  [tr('내리기','Drop'),st==='play'?go+(target==='B'?'':(n=>tr(' · 미끼 '+n+'개',' · bait '+n))(baitNow())):go];
 setBtn('b-main',big,small);}
// 어느 바다로 갈지 고른다. 바늘이 물속에 있으면 먼저 감아 올린다.
function renderSeas(){const box=$('seas');box.replaceChildren();for(const z of ZONES){const o=isOpen(z.id),b=el('button','f-sea',NEAR[z.id][en()?1:0]);b.setAttribute('aria-label',zn(z)+(o?'':tr(' · 잠김',' · locked')));b.type='button';b.dataset.z=z.id;b.setAttribute('aria-pressed',String(target===z.id));if(!o)b.classList.add('locked');b.onclick=()=>goSea(z.id);box.append(b);}}
function goSea(z){if(!isOpen(z)){say(tr('아직 잠긴 바다예요 · '+zn(ZONES.find(q=>q.id===z))+'. 열리는 조건: '+need(z),'Still locked. Opens with '+need(z)),3);sfx.no();return;}
 if(!['idle','over','play'].includes(st)||nib)return;target=z;prog.sea=z;saveProg();limitWarned=false;if(st==='play'&&hookY>8){autoUp=true;holdMain=false;}say(seaLine(z),2.6);renderSeas();mainLabel();}
function renderTools(){for(const id of ['tools','tools2']){const box=$(id);box.replaceChildren();for(const q of TOOLS){const b=el('button','f-tool');b.type='button';b.dataset.t=q.id;b.setAttribute('aria-pressed',String(tool()===q.id));b.append(el('b','',tr(q.name,q.en)),el('small','',tr(q.t,q.e)));b.onclick=()=>{prog.tool=q.id;saveProg();renderTools();};box.append(b);}}}
const met=z=>{prog.met=prog.met&&typeof prog.met==='object'?prog.met:{};prog.met[z]=(prog.met[z]|0)+1;saveProg();if(prog.met[z]<=2)say(HINT[z][en()?1:0],3.6);else flash=null;};
function enterForest(){way=startForest(tool(),dive++);met('B');if(prog.met.B<=2)way.wait=2.4;st='forest';holdMain=false;side.l=side.r=side.kl=side.kr=false;mainLabel();}
function enterDark(){spendBait();way=startDark(tool(),(H-38)/W);met('D');st='dark';holdMain=false;side.l=side.r=side.kl=side.kr=false;mainLabel();}
// 줄을 감아 올리고 다시 내릴 준비를 한다
function back(){way=null;if(bite){bite.c.cool=5;bite.c.hold=false;}bite=null;fight=null;st='play';lockUntil=t+.5;autoUp=true;holdMain=false;mainLabel();}
function doLight(){if(st!=='dark'||t<lockUntil)return;if(darkLight(way)){tone(520,780,.2,.1,'sine');mainLabel();}}
function doTrap(){if(st!=='dark'||t<lockUntil)return;const r=darkTrap(way);if(r.early){say(tr('먼저 불을 켜 새우를 찾아요.','Use a light first to find shrimp.'),1.5);sfx.no();return;}globalThis.DokdoHaptic?.buzz('tap');lockUntil=t+1.3;sfx.splash();
 if(r.got){const perfect=way.usedT===1&&way.usedL<=2;way=null;const a=award(r.got,perfect);showCard(r.got,a);}
 else{combo=0;if(r.outcome==='empty'){say(tr('통발이 비었어요. 다시 내려가 볼까요?','The traps are empty. Try another dive?'));sfx.miss();back();}else{say(tr('여기에는 없어요. 통발이 '+way.traps+'번 남았어요.','Nothing here. Traps left: '+way.traps));sfx.no();mainLabel();}}}
function step(dt){t+=dt;if(flash&&t>flash.until)flash=null;
 for(const c of crit){if(c.s.spd&&!c.hold){c.x+=c.dir*c.s.spd*40*dt;if(c.x<-80){c.x=W+60;}if(c.x>W+80){c.x=-60;}}c.ph+=dt*(c.s.spd?6:1.5);if(c.cool>0)c.cool-=dt;}
 for(const b of bubbles){b.y-=30*dt;b.a-=dt*.5;}bubbles=bubbles.filter(b=>b.a>0);
 if(inSea()){timeLeft-=dt;if(timeLeft<=0){end();return;}}
 if(golden&&!golden.announced&&timeLeft<=golden.from){golden.announced=true;say(tr('황금 시간! 20초 동안 점수 2배','Golden time! Double points for 20 seconds'),2.5);[784,988,1175].forEach((f,i)=>tone(f,f,.18,.14,'triangle',i*.08));}
 if(st==='play'){const sp=380,here=ZONES.find(q=>q.id===target),lim=Math.min(yOf(maxDepth()),yOf(here.bot));if(holdMain){hookY=Math.min(lim,hookY+sp*dt*(hookY>yOf(40)?3.5:hookY<yOf(here.top)?2:1));
  if(target==='B'&&hookY>=yOf(10)){enterForest();return;}if(target==='D'&&hookY>=yOf(160)){enterDark();return;}
  if(hookY>=lim-1&&maxDepth()>here.bot&&!limitWarned){limitWarned=true;say(tr('더 깊은 바다는 위쪽 단추로 골라요.','Pick a deeper sea with the buttons above.'));}
  if(hookY>=lim-1&&maxDepth()<300&&!limitWarned){limitWarned=true;const nn=nextNeed();say(tr('낚싯줄이 여기까지예요. '+(nn?nn.need+'을 모으면 다음 바다('+nn.zone.name+')가 열려요':''),'Your line ends here.'+(nn?' Collect '+nn.need+' to open the next sea ('+nn.zone.en+').':'')),3);sfx.no();}}if(hookY<lim-30)limitWarned=false;if(holdUp||autoUp)hookY=Math.max(0,hookY-sp*1.6*dt);if(autoUp&&hookY<=0){autoUp=false;mainLabel();}
  if((holdMain||holdUp)&&Math.random()<.2)bubbles.push({x:W*BOAT_X+40+Math.random()*10-5,y:hookY,r:2+Math.random()*3,a:.8});
  // 보호생물
  const coralY=yOf(PROTECT.depth);if(Math.abs(hookY-coralY)<18&&!step.warned){step.warned=true;if(target==='C')say(tr('유착나무돌산호는 해양보호생물이에요. 건드리지 않고 지나가요.','This coral (유착나무돌산호) is a protected marine species. Pass by without touching it.'));sfx.no();if(badge('coral'))renderProg();}
  if(Math.abs(hookY-coralY)>40)step.warned=false;
  // 입질
  if(nib){const nc=nib.c,k=Math.min(1,dt*4);nc.x+=(W*BOAT_X+40-nc.x)*k;nc.y+=(hookY+20-nc.y)*k;if(holdMain||holdUp){say(tr('너무 일찍 눌렀어요. 느낌표(!)가 뜰 때 눌러요.','Too early. Press when the ! appears.'));nib.c.cool=5;nib.c.hold=false;nib=null;combo=0;sfx.miss();lockUntil=t+.5;autoUp=true;holdMain=false;mainLabel();}else if(t>nib.until){const c=nib.c;nib=null;bite={c,until:t+(c.s.spd?1.1:1.6)};st='bite';sfx.bite();globalThis.DokdoHaptic?.buzz('cue');mainLabel();}}
  else if(!holdMain&&!holdUp&&!autoUp&&hookY>8){const hx=W*BOAT_X+40;for(const c of crit){if(c.cool>0||c.s.zone==='B'||c.s.zone==='D')continue;const dx=Math.abs(c.x-hx),dy=Math.abs(c.y-hookY);const reach=c.s.spd?40:56;if(dy<reach&&dx<reach+c.s.len*.5){const a=approach(c.s,()=>Math.max(0,Math.random()-(tool()==='lamp'?.1:0)));if(!a.want){c.cool=a.ignore;continue;}if(!isPhoto(c.s))spendBait();if(!a.nibble){bite={c,until:t+1.6};st='bite';sfx.bite();globalThis.DokdoHaptic?.buzz('cue');mainLabel();break;}c.hold=true;nib={c,until:t+a.nibble};mainLabel();break;}}}
 }else if(st==='bite'){if(t>bite.until){say(isPhoto(bite.c.s)?tr('늦었어요. 사진을 못 찍었어요.','Too late for a photo.'):tr(ig(bite.c.s.name)+' 미끼만 물고 달아났어요.',nm(bite.c.s)+' stole the bait and got away.'));bite.c.cool=4;bite.c.hold=false;bite=null;st='play';sfx.miss();combo=0;lockUntil=t+.5;autoUp=true;holdMain=false;mainLabel();}}
 else if(st==='fight'){const s=bite.c.s,ph=isPhoto(s),r=fightStep(fight,s,ph?0:hookY,tapQ,dt);tapQ=false;if(!ph)hookY=r.hookY;if(ph&&r.hit)tone(1200,900,.05,.1,'square');if(r.reel)sfx.reel();else if(r.hit===false)sfx.no();
  if(r.outcome==='landed'){if(!ph)for(let k=0;k<18;k++)splash.push({x:W*BOAT_X+40,y:0,vx:(Math.random()-.5)*220,vy:-120-Math.random()*200,r:2+Math.random()*4,a:1});sfx.splash();globalThis.DokdoHaptic?.buzz('big');landed();}
  else if(r.outcome==='snapped'){say(ph?tr('흔들려서 사진을 못 찍었어요.','The photo came out blurry.'):tr(ig(s.name)+' 줄을 끊고 달아났어요.',nm(s)+' broke the line and got away.'));sfx.miss();combo=0;back();}}
 else if(st==='tug'){const s=bite.c.s,r=tugStep(way,holdMain,dt);hookY+=(way.startY*clamp(way.dist,.05,1.3)-hookY)*Math.min(1,dt*5);if(r.slip){sfx.no();globalThis.DokdoHaptic?.buzz('cue');}if(holdMain&&!way.run&&Math.random()<dt*9)sfx.reel();
  if(r.outcome==='landed'){hookY=0;sfx.splash();globalThis.DokdoHaptic?.buzz('big');fight={got:1,clean:way.clean};way=null;landed();}
  else if(r.outcome){say(r.outcome==='away'?tr(ig(s.name)+' 멀리 달아났어요. 지쳤을 때 당겨요.',nm(s)+' got away. Pull while it is tired.'):tr('줄이 끊어졌어요. 달아날 때는 손을 떼요.','The line broke. Let go when it runs.'));sfx.miss();combo=0;back();}}
 else if(st==='forest'){const f=way,r=forestStep(f,(side.r||side.kr?1:0)-(side.l||side.kl?1:0),dt);hookY=yOf(10+Math.min(10,10*f.d/ROWS));
  if(r.photo){const a=award(r.photo,f.snag===0);f.list=f.list||[];f.list.push([r.photo,a]);tone(1200,900,.06,.14,'square');say(tr('찰칵! ','Click! ')+nm(r.photo)+' +'+a.pts,1.2);}
  if(r.snag){combo=0;sfx.no();globalThis.DokdoHaptic?.buzz('cue');if(!r.outcome)say(tr('해초에 걸렸어요!','Caught on the kelp!'),.9);}
  if(r.outcome){if(f.list){const last=f.list.find(q=>q[1].first)||f.list[f.list.length-1];hookY=0;way=null;showCard(last[0],merge(f.list),f.list);}else{say(r.outcome==='stuck'?tr('줄이 걸려서 다시 올라와요.','The line is stuck, so it comes back up.'):tr('사진을 못 찍었어요. 노란 동그라미 가까이 지나가요.','No photos. Pass close to the yellow rings.'));sfx.miss();back();}}}
 else if(st==='dark'){const k=.5*dt;way.x=clamp(way.x+((side.kr?1:0)-(side.kl?1:0))*k,.05,.95);way.y=clamp(way.y+((side.kd?1:0)-(side.ku?1:0))*k,.05,way.high-.05);darkStep(way,dt);}
 for(const p of splash){p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=500*dt;p.a-=dt*1.2;}splash=splash.filter(p=>p.a>0);
 const camMax=maxDepth()>=300?WORLD_BOTTOM-H:Math.min(WORLD_BOTTOM-H,yOf(maxDepth())+LOCK_BAND-H);const camTo=Math.max(-SKY,Math.min(camMax,hookY-H*.45));camY+=(camTo-camY)*Math.min(1,dt*4);
}
function hook(){if(st==='bite'&&bite.c.s.zone==='C'){way=startTug(bite.c.s,tool());way.startY=hookY;met('C');holdMain=false;st='tug';sfx.splash();mainLabel();return;}
 if(st==='bite'){fight=startFight(bite.c.s,isPhoto(bite.c.s)?0:hookY,Object.keys(dex).length<3);fight.lives=LIVES+(tool()==='line'?1:0);if(tool()==='reel')fight.speed*=.85;tapQ=false;st='fight';sfx.splash();mainLabel();}}
function lineText(l){if(l.id==='base'){const size={big:tr('큰 녀석!','Big one!'),small:tr('작은 녀석','Little one'),normal:tr('보통 크기','Regular size')}[l.size];return tr('기본 '+l.pts+'점 · ','Base '+l.pts+' pts · ')+size;}if(l.id==='first')return tr('처음 발견 보너스','First-find bonus');if(l.id==='perfect')return tr('완벽한 손맛','Perfect touch');if(l.id==='deep')return tr('깊은 바다 보너스','Deep-sea bonus');if(l.id==='combo')return tr(l.combo+'연속 x'+l.m.toFixed(1),l.combo+' in a row x'+l.m.toFixed(1));if(l.id==='gold')return tr('황금 시간 x2','Golden time x2');return l.text||'';}
// 기록 한 번의 몫: 도감·점수·배지·임무·바다 열림
function award(s,perfect){const first=!dex[s.id];dex[s.id]=(dex[s.id]||0)+1;store.set(KEYS.dex,dex);
 combo++;bestCombo=Math.max(bestCombo,combo);runCount[s.id]=(runCount[s.id]||0)+1;
 const size=isPhoto(s)?{key:'normal',mult:1}:sizeFor(Math.random()),gold=isGolden(golden,timeLeft);
 const sc=scoreCatch({pts:s.pts,size,first,perfect,combo,gold,deep:DEEP[s.zone]});const lines=sc.lines.map(l=>[lineText(l),l.v]);
 const pts=sc.total;score+=pts;prog.xp+=pts;caughtRun.push(s.id);
 const got=[];const give=id=>{if(badge(id))got.push(badgeName(id));};
 give('first');if(s.id==='daehwang')give('daehwang');if(s.id==='hokdom')give('hokdom');if(s.kind==='shrimp')give('shrimp1');
 if(SP.filter(q=>q.kind==='shrimp').every(q=>dex[q.id]))give('shrimp3');if(combo>=5)give('combo5');if(perfect)give('perfect');if(score>=1000)give('score1000');
 for(const z of ZONES){if(SP.filter(q=>q.zone===z.id).every(q=>dex[q.id])&&badge('zone'+z.id)){got.push(badgeName('zone'+z.id));score+=200;prog.xp+=200;lines.push([tr(z.name+' 도감 완성',z.en+' guide complete'),200]);}}
 if(SP.every(q=>dex[q.id]))give('dexAll');
 const m=todayMission();if(!prog.mission[today()]&&missionDone(m,run())){prog.mission[today()]=true;prog.xp+=300;give('mission');lines.push([tr('오늘의 임무 완수',"Today's mission complete"),'+300 XP']);}
 const opened=[];for(const z of newlyUnlocked(prog.unlocked,dex)){prog.unlocked.push(z);opened.push(zn(ZONES.find(q=>q.id===z)));}
 if(coachOn){coachOn=false;prog.coachDone=true;}
 saveProg();track('fish_catch',{species:s.id,zone:s.zone});hud();renderDex(s.id);renderProg();if(opened.length)renderSeas();
 return{first,pts,lines,got,opened};}
function merge(list){const o={first:list.some(q=>q[1].first),pts:0,lines:[],got:[],opened:[]};for(const [s,a] of list){o.pts+=a.pts;o.lines.push([nm(s),a.pts]);o.got.push(...a.got);o.opened.push(...a.opened);for(const l of a.lines)if(typeof l[1]!=='number'||l[1]===200)o.lines.push(l);}return o;}
function landed(){const c=bite.c,s=c.s,perfect=isPerfect(fight);
 c.x=c.s.spd?(Math.random()<.5?-60:W+60):HX()+(Math.random()-.5)*180;c.cool=c.s.spd?3:6;c.hold=false;bite=null;fight=null;showCard(s,award(s,perfect));}
function resume(){$('catch').hidden=true;st='play';$('b-main').disabled=false;if(hookY>8)autoUp=true;mainLabel();last=root.performance.now();}
function showCard(s,a,shots){st='catch';const photo=!!shots||isPhoto(s),{first,pts,lines,got,opened}=a;
 holdMain=false;side.l=side.r=side.kl=side.kr=false;lockUntil=t+.6;$('b-main').disabled=true;sfx.fanfare(starsOf(s)>=4||first);mainLabel();
 const card=$('catch-card');card.replaceChildren();const eb=el('span','f-eyebrow',(first?tr('NEW · 새로 발견!','NEW · First find!'):photo?'PHOTO':'CATCH')+' · '+tr('난이도 ','Difficulty ')+'★'.repeat(starsOf(s)));
 const h=el('h2','',shots&&shots.length>1?tr('사진 '+shots.length+'장을 찍었어요',shots.length+' photos taken'):tr(photo?'찰칵! ':'빠밤! ',photo?'Click! ':'Ta-da! ')+nm(s));const pc=doc.createElement('canvas');pc.width=360;pc.height=170;pc.style.maxWidth='240px';pc.style.margin='0 auto';pc.style.width='100%';pc.setAttribute('aria-hidden','true');
 const big=el('div','f-big','+'+pts);
 const bl=el('div','f-bonus');for(const [k,v] of lines){const d=el('span','',k+'  ');const b2=el('b','',typeof v==='number'?'+'+v:v);d.append(b2);bl.append(d);}
 const extra=[];for(const z of opened)extra.push(el('div','f-unlock',tr('새 바다가 열렸습니다 · ','New sea opened · ')+z));
 if(got.length)extra.push(el('p','f-note',tr('배지 획득: ','Badges earned: ')+got.join(', ')));
 const p=el('p','f-note',s.note+' ('+tr('사는 곳: ','Lives in: ')+s.where+')');if(en())p.lang='ko';
 const ok=el('button','primary',photo?tr('기록하기','Save the record'):tr('기록하고 놓아주기','Record and release'));ok.type='button';ok.onclick=()=>{if(t<lockUntil)return;resume();};
 card.append(eb,h,pc,big,bl,...extra,p,ok);$('catch').hidden=false;$('catch').scrollTop=0;setTimeout(()=>ok.focus({preventScroll:true}),0);
 const pcx=pc.getContext('2d');let ft=0;const anim=()=>{if($('catch').hidden)return;ft+=.016;pcx.clearRect(0,0,360,170);pcx.save();pcx.translate(180,85);for(let k=0;k<14;k++){pcx.rotate(Math.PI*2/14);pcx.fillStyle=k%2?'rgba(182,216,12,.22)':'rgba(255,210,63,.18)';pcx.beginPath();pcx.moveTo(0,0);pcx.lineTo(-16,-180);pcx.lineTo(16,-180);pcx.fill();}pcx.restore();
  pcx.save();pcx.translate(180,85+Math.sin(ft*4)*4);pcx.rotate(Math.sin(ft*3)*.08);cxSwap(pcx,()=>drawCreature(s,0,0,Math.min(2.6,180/s.len),1,ft*6));pcx.restore();
  for(let k=0;k<8;k++){const a=ft*2+k*.8,r=60+((ft*60+k*20)%70);pcx.fillStyle='#FFD23F';pcx.beginPath();pcx.arc(180+Math.cos(a)*r,85+Math.sin(a)*r*.6,2.5,0,6.283);pcx.fill();}
  if(!calm)root.requestAnimationFrame(anim);};anim();}
function endDetail(){const kinds=new Set(caughtRun).size;return tr('만난 생물 '+caughtRun.length+'번 · '+kinds+'종 · 최고 '+bestCombo+'연속','Met '+caughtRun.length+' · '+kinds+' species · Best combo '+bestCombo);}
function end(){st='over';coachOn=false;nib=null;way=null;bite=null;fight=null;autoUp=false;mainLabel();renderTools();timeLeft=0;hud();$('b-main').disabled=true;$('stage')?.classList.remove('is-live');holdMain=holdUp=false;$('catch').hidden=true;
 $('e-score').textContent=score;$('e-detail').textContent=endDetail();if(score>=600&&badge('score1000'))renderProg();const m=todayMission();if(!prog.mission[today()]&&missionDone(m,run())){prog.mission[today()]=true;prog.xp+=300;badge('mission');saveProg();}renderProg();$('save-msg').textContent='';
 const can=score>0;$('save-btn').disabled=!can;$('nick').disabled=!can;$('nick').value=store.get(KEYS.nick,'');if(!can)$('save-msg').textContent=tr('점수가 있어야 명예의 전당에 오릅니다.','You need a score to enter the hall of fame.');$('end').hidden=false;track('fish_complete',{score});}

// ── 도감·순위 ──
function renderDex(newId){const box=$('dex');box.replaceChildren();for(const s of SP){const b=doc.createElement('button');b.type='button';const got=dex[s.id];b.className=got?(s.id===newId?'got new':'got'):'';
 const pc=doc.createElement('canvas');pc.width=120;pc.height=70;pc.setAttribute('aria-hidden','true');const pcx=pc.getContext('2d');if(got){cxSwap(pcx,()=>drawCreature(s,60,36,Math.min(1.3,90/s.len),1,1));}else{pcx.globalAlpha=.25;cxSwap(pcx,()=>drawCreature(Object.assign({},s,{c:'#7d8a80',c2:'#7d8a80'}),60,36,Math.min(1.3,90/s.len),1,1));}
 const nmEl=el('span','',got?nm(s):'?');const sm=el('small','',got?tr(s.pts+'점 · '+got+'번',s.pts+' pts · met '+got):ZONES.find(z=>z.id===s.zone).range);
 b.append(pc,nmEl,sm);b.onclick=()=>showDex(s);box.append(b);}}
let shownDex=null;
function showDex(s){shownDex=s;const box=$('dex-info');box.replaceChildren();if(!s){box.append(el('span','f-note',tr('도감 칸을 누르면 사는 곳과 자료 출처가 보입니다.','Tap a guide entry to see where it lives and its sources.')));if(en())box.append(el('span','f-note','Species notes and habitats are shown in Korean, as written in the sources.'));return;}
 const b=el('b','',dex[s.id]?nm(s)+(en()&&s.en?' ('+s.name+')':''):tr('아직 못 만난 생물','Not met yet'));const z=ZONES.find(q=>q.id===s.zone);
 const p=el('span','',tr('난이도 ','Difficulty ')+'★'.repeat(starsOf(s))+' · '+(s.pts)+tr('점 · ',' pts · ')+(dex[s.id]?s.note+' ':'')+tr('사는 곳: ','Lives in: ')+s.where+tr(' · 게임 속 바다: ',' · Game sea: ')+zn(z));
 const r=el('span','f-note',tr('자료: ','Sources: ')+s.src.map(i=>SRC[i-1][0].split('(')[0].trim()).join(', '));box.append(b,p,r);}
function renderProg(){const i=levelOf(prog.xp),cur=LEVELS[i],nx=LEVELS[i+1],L=en()?2:1;$('lv-name').textContent=cur[L];$('lv-xp').textContent=prog.xp.toLocaleString('en-US')+' XP'+(nx?tr(' · 다음 '+nx[1]+' '+nx[0].toLocaleString('en-US'),' · Next: '+nx[2]+' at '+nx[0].toLocaleString('en-US')):'');$('lv-bar').style.width=(nx?100*(prog.xp-cur[0])/(nx[0]-cur[0]):100)+'%';
 const zb=$('zones');zb.replaceChildren();for(const z of ZONES){const d=el('div');const open=isOpen(z.id);d.className=open?'open':'';const b=el('span','',(open?tr('열림 · ','Open · '):tr('잠김 · ','Locked · '))+zn(z));const sm=el('small','',open?z.range:(UNLOCK_NEED[z.id]?tr('열리는 조건: '+need(z.id),'Opens with '+need(z.id)):''));d.append(b,sm);zb.append(d);}
 const m=todayMission(),done=!!prog.mission[today()],mb=$('mission');mb.className='f-mission'+(done?' done':'');mb.replaceChildren();const mt=el('b','',tr('오늘의 임무 · ',"Today's mission · ")+missionText(m));const mp=el('span','f-note',done?tr('완수했습니다. +300 XP를 받았어요.','Complete! You earned +300 XP.'):missionLine(m));mb.append(mt,mp);
 const bb=$('badges');bb.replaceChildren();for(const b of BADGES){const sp=el('span',prog.badges[b[0]]?'on':'',en()?b[2]:b[1]);bb.append(sp);}
 const openN=ZONES.filter(z=>isOpen(z.id)).length,badgeN=BADGES.filter(b=>prog.badges[b[0]]).length;$('zones-sum').textContent=tr('바다 단계 · '+openN+'/4 열림','Sea stages · '+openN+'/4 open');$('badges-sum').textContent=tr('배지 · '+badgeN+'/'+BADGES.length,'Badges · '+badgeN+'/'+BADGES.length);
 testLabel();}
function missionLine(m){return tr('이번 판 '+missionProgress(m,run())+' / '+m.n+' · 완수하면 +300 XP','This round '+missionProgress(m,run())+' / '+m.n+' · +300 XP when complete');}
function testLabel(){$('test').textContent=testMode?tr('시험 모드 켜짐: 모든 바다 열림 (만난 기록은 저장됩니다)','Test mode on: all seas open (records are still saved)'):tr('시험 모드: 모든 바다 열기 (운영자 확인용)','Test mode: open all seas (for operator checks)');}
$('test').hidden=!operatorView(root.location?.search);
$('test').onclick=()=>{testMode=!testMode;$('test').setAttribute('aria-pressed',String(testMode));renderProg();renderSeas();};
function renderHall(){const ol=$('hall');ol.replaceChildren();if(!hall.length){const e=el('li','f-empty',tr('아직 기록이 없습니다. 첫 번째 이름을 남겨 보세요.','No records yet. Be the first to leave your name.'));e.style.display='block';ol.append(e);return;}
 hall.slice(0,10).forEach((r,i)=>{const li=doc.createElement('li');li.innerHTML='<span class="rk"></span><span class="nm"><span></span><small></small></span><span class="sc"></span>';li.querySelector('.rk').textContent=i+1;li.querySelector('.nm span').textContent=r.name;li.querySelector('.nm small').textContent=tr(r.kinds+'종 · ',r.kinds+' species · ')+r.date;li.querySelector('.sc').textContent=r.score;ol.append(li);});}
$('save-form').addEventListener('submit',e=>{e.preventDefault();if(score<=0)return;const name=$('nick').value.trim().slice(0,12)||tr('익명','Anonymous');store.set(KEYS.nick,name);const d=new Date();
 hall.push({name,score,kinds:new Set(caughtRun).size,date:(d.getMonth()+1)+'/'+d.getDate()});hall.sort((a,b)=>b.score-a.score);hall=hall.slice(0,30);const ok=store.set(KEYS.hall,hall);renderHall();$('save-btn').disabled=true;$('save-msg').textContent=ok?tr('명예의 전당에 올렸습니다.','Added to the hall of fame.'):tr('이 브라우저는 저장을 막고 있어 순위를 남기지 못했습니다.','This browser is blocking storage, so your score could not be saved.');});
renderTools();target=isOpen(prog.sea)?prog.sea:'A';$('again').onclick=start;$('go').onclick=start;globalThis.DokdoHaptic?.bindToggle($('f-haptic'),on=>tr(on?'진동 켜짐':'진동 꺼짐',on?'Vibration on':'Vibration off'));// 미끼 카드를 닫으면 끝 카드가 떠 있을 때는 그대로, 아니면 시작 카드로 돌아간다(어떤 순서로 눌러도 카드가 하나는 남는다).
$('nobait-close').onclick=()=>{$('nobait').hidden=true;if($('end').hidden)$('start').hidden=false;};

// ── 입력 ──
let tapQ=false;const press=(v)=>{if(v&&t<lockUntil)return;if(v){autoUp=false;globalThis.DokdoHaptic?.buzz('tap');}if(st==='bite'&&v){hook();return;}if(st==='fight'){if(v)tapQ=true;holdMain=false;return;}if(st==='forest'||st==='dark'){holdMain=false;return;}holdMain=v;if(v&&st==='play')mainLabel();};
const bm=$('b-main');
bm.addEventListener('pointerdown',e=>{e.preventDefault();actx();press(true);});['pointerup','pointercancel','pointerleave'].forEach(n=>bm.addEventListener(n,()=>press(false)));
// 바다 그림을 눌러도 큰 단추와 같다(휴대폰에서 단추를 찾지 않아도 되게). 겹친 안내 카드를 누를 때는 반응하지 않는다.
 const sea=$('sea'),live=()=>['play','bite','fight','tug'].includes(st);
 // 숲에서는 바다의 왼쪽·오른쪽 절반을, 어두운 바다에서는 비출 자리를 누른다.
 const spotAt=e=>{const r=sea.getBoundingClientRect();way.x=clamp((e.clientX-r.left)/r.width,.05,.95);way.y=clamp((e.clientY-r.top)/r.width,.05,way.high-.05);};
 sea.addEventListener('pointerdown',e=>{if(st==='forest'){e.preventDefault();const r=sea.getBoundingClientRect();side[e.clientX-r.left<r.width/2?'l':'r']=true;}else if(st==='dark'){e.preventDefault();spotAt(e);}});
 sea.addEventListener('pointermove',e=>{if(st==='dark'&&e.buttons)spotAt(e);});
 for(const n of ['pointerup','pointercancel','pointerleave'])sea.addEventListener(n,()=>{side.l=side.r=false;});
 for(const [id,k] of [['b-l','l'],['b-r','r']]){const b=$(id);b.addEventListener('pointerdown',e=>{e.preventDefault();actx();if(st==='forest')side[k]=true;});for(const n of ['pointerup','pointercancel','pointerleave'])b.addEventListener(n,()=>{side[k]=false;});b.addEventListener('contextmenu',e=>e.preventDefault());b.onclick=()=>{if(k==='l')doLight();else doTrap();};}
 sea.addEventListener('pointerdown',e=>{if(!live())return;e.preventDefault();actx();press(true);});['pointerup','pointercancel','pointerleave'].forEach(n=>sea.addEventListener(n,()=>{if(holdMain)press(false);}));
const SIDE={ArrowLeft:'kl',ArrowRight:'kr',ArrowUp:'ku',ArrowDown:'kd'};
doc.addEventListener('keydown',e=>{if((st==='forest'||st==='dark')&&!e.target.closest?.('input,textarea')){if(SIDE[e.key]){e.preventDefault();side[SIDE[e.key]]=true;}else if(st==='dark'&&(e.key===' '||e.key==='Enter')&&!e.target.closest?.('button')){e.preventDefault();if(!e.repeat)(e.key===' '?doTrap:doLight)();}return;}
 const k=keyAction(st==='tug'?'fight':st,e.key,e.repeat,!!e.target.closest?.('input,textarea'));if(k.prevent)e.preventDefault();
 if(k.act==='close'){if(t<lockUntil)return;resume();}else if(k.act==='press')press(true);else if(k.act==='up')holdUp=true;});
doc.addEventListener('keyup',e=>{if(SIDE[e.key])side[SIDE[e.key]]=false;if(e.key===' '||e.key==='ArrowDown'){e.preventDefault();press(false);}if(e.key==='ArrowUp')holdUp=false;});

// ── 고정 문구 (한국어/영어) ──
function applyStatic(){const E=en();for(const n of doc.querySelectorAll('[data-en]')){if(!n.dataset.ko)n.dataset.ko=n.textContent;n.textContent=E?n.dataset.en:n.dataset.ko;}
 for(const n of doc.querySelectorAll('[data-en-label]')){if(!n.dataset.koLabel)n.dataset.koLabel=n.getAttribute('aria-label');n.setAttribute('aria-label',E?n.dataset.enLabel:n.dataset.koLabel);}
 for(const n of doc.querySelectorAll('[data-en-ph]')){if(!n.dataset.koPh)n.dataset.koPh=n.getAttribute('placeholder');n.setAttribute('placeholder',E?n.dataset.enPh:n.dataset.koPh);}
 for(const b of doc.querySelectorAll('[data-language-toggle]')){b.textContent=E?'한국어':'English';b.setAttribute('aria-label',E?'한국어로 바꾸기':'Switch to English');}
 doc.title=E?'Dokdo Sea Fishing · Dokdo Korea School':'독도 바다 낚시 · 독도 코리아 스쿨';
 if(st==='over')$('e-detail').textContent=endDetail();}
function relabel(){applyStatic();mainLabel();renderSeas();renderTools();renderDex();renderHall();renderProg();showDex(shownDex);setInfo();}
for(const b of doc.querySelectorAll('[data-language-toggle]')){if(!root.DokdoLanguage){b.hidden=true;continue;}b.addEventListener('click',()=>root.DokdoLanguage.set(en()?'ko':'en'));}
doc.addEventListener('dokdo:language',relabel);

// ── 그리기 고리 ──
const realCx=cx;
function loop(now){const dt=Math.min(.05,(now-(last||now))/1000);last=now;fit();if(st!=='catch'&&st!=='over')step(dt);else t+=dt;
 const openY=yOf(maxDepth());revealY=revealY===null||calm?openY:revealY+(openY-revealY)*Math.min(1,dt*1.5);if(Math.abs(openY-revealY)<1)revealY=openY;coach();
 cx=realCx;cx.setTransform(DPR,0,0,DPR,0,0);cx.clearRect(0,0,W,H);if(st==='forest'){drawForest();drawFlash();}else if(st==='dark'){drawDark();drawFlash();}else{drawBackground();drawWorld();}setInfoThrottle();hud();root.requestAnimationFrame(loop);}
let coachOn=false,coachShown=0;
function coach(){const box=$('coach');if(!box)return;const n=coachOn?coachStep(st,holdMain,hookY,fight):0;box.hidden=!n;if(n&&n!==coachShown||n&&box.dataset.lang!==(en()?'en':'ko')){box.textContent=COACH[n][en()?1:0];box.dataset.lang=en()?'en':'ko';}coachShown=n;}
let infoT=0;function setInfoThrottle(){if(t-infoT>.4){infoT=t;setInfo();if(st==='play')renderMissionLine();}}
function renderMissionLine(){const m=todayMission();if(prog.mission[today()])return;const sp=$('mission').querySelector('.f-note');if(sp)sp.textContent=missionLine(m);}
SRC.forEach(([text,u])=>{const li=doc.createElement('li');const a=doc.createElement('a');a.href=u;a.target='_blank';a.rel='noopener';a.textContent=text;li.append(a);$('src-list').append(li);});
relabel();hud();fit();camY=-SKY;root.requestAnimationFrame(loop);
// 브라우저 시험에서만 쓰는 손잡이
api.test={get s(){return{st,target,hookY,autoUp,score,timeLeft,way,nib,bite,combo,W,H};},set time(v){timeLeft=v;},enterForest,enterDark,open:z=>{prog.unlocked=[...new Set([...prog.unlocked,...z])];renderSeas();renderProg();},bite:id=>{const c=crit.find(q=>q.s.id===id);nib=null;bite={c,until:t+9};st='bite';autoUp=false;hookY=yOf(c.s.d[0]+1);mainLabel();},end};
}

const api={PHOTO,isPhoto,DEEP,TOOLS,WAYS,HINT,ROWS,startForest,forestStep,startTug,tugStep,startDark,darkStep,darkLight,darkTrap,BAIT_FREE,BAIT_PER_QUIZ,SCHOOL_KEY,kstDay,quizToday,baitLeft,useBait,BAR,SPEED,NEED,LIVES,STAR_PTS,starsOf,baitChance,approach,SRC,ZONES,SP,PROTECT,KEYS,LEVELS,BADGES,MISSIONS,UNLOCK_NEED,createStore,loadSaved,unlockReady,newlyUnlocked,maxDepthFor,dayKey,todayMission,levelOf,yOf,mOf,mult,sizeFor,isGolden,isPerfect,scoreCatch,startFight,fightStep,keyAction,missionDone,missionProgress,fitSize,pixelRatio,needsCoach,coachStep,COACH,operatorView,boot};
return api;
});
