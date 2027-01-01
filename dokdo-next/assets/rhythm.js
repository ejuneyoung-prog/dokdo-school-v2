/* 독도 리듬 놀이(시제품): 독도코리아 노래에 맞춰 내려오는 불빛을 D·F·J·K(휴대폰은 네 칸)로 친다.
 * 노트는 assets/rhythm-charts.js(tools/rhythm/make_chart.py 생성물), 음원은 앱 배경음악과 같은 파일이다.
 * 기록은 이 기기의 dk-rhythm-* 키에만 저장한다. 서버·통계로 보내는 것은 없다. 어드벤처 도전권·섬 경험치와 연결하지 않는다.
 * 시간은 AudioContext 시계로 잰다. 멈춤은 그 시계를 멈추는 것이라 소리와 노트가 어긋나지 않는다. */
(function(root,factory){const api=factory(root);if(typeof module==='object'&&module.exports)module.exports=api;else{root.DokdoRhythm=api;const d=root.document;if(d&&d.getElementById('board')){const go=()=>{api.game=api.boot(d);};d.readyState==='loading'?d.addEventListener('DOMContentLoaded',go):go();}}})(typeof globalThis!=='undefined'?globalThis:this,function(root){
'use strict';
// ── 규칙 (화면 없이 시험할 수 있는 부분) ──
const WIN={perfect:45,great:90,good:135};
const WEIGHT={perfect:1,great:0.7,good:0.3,miss:0};
const KEYS=['KeyD','KeyF','KeyJ','KeyK'];
const LABELS=['D','F','J','K'];
const SPEED={slow:2000,mid:1500,fast:1100};
// 점수는 1,000점 만점(정확도 기준이라 곡 길이와 상관없이 같은 잣대). 100만 점 시절 기록과 섞이지 않게 저장 이름을 v2로 바꿨다.
const MAX=1000;
// 난이도(12/21 교수님: 너무 쉬운 아이들이 있다 → 극한). 극한은 처음에는 쉽고 뒤로 갈수록 빨라지며 2,000점 만점이다(쉬움·보통은 1,000점 그대로).
const LEVELS=['easy','normal','extreme'];
const MAXOF={easy:MAX,normal:MAX,extreme:2000};
const LEVEL_NAME={easy:['쉬움','Easy'],normal:['보통','Normal'],extreme:['극한','Extreme']};
const maxOf=lv=>MAXOF[lv]||MAX;
// 새 방식의 기록은 점수 잣대가 달라 따로 둔다(쉬움·보통·극한의 dk-rhythm-best-v2 는 뜻도 값도 그대로).
const STORE={best:'dk-rhythm-best-v2',prefs:'dk-rhythm-prefs-v1',story:'dk-rhythm-story-v1'};
const HOLD_GRACE=120;// 꼬리 끝 이만큼 앞에서 떼도 성공으로 친다(ms)
const OFFSET_MAX=400;
// 마구 두드리기: 1초 안에 한 칸에서 3번, 네 칸을 합쳐 6번 헛누르면 콤보가 끊기고 칸이 잠깐 쉰다. 쉬는 동안에도 계속 두드리면 더 쉰다.
const MASH={span:1000,lane:3,all:6,rest:700,more:400};
// 새 방식의 다섯 마당. 마당마다 불빛의 70%를 맞히면 별 하나.
const PARTS=[
 {ko:'짧은 불빛',en:'Short lights',koTip:'선에 닿을 때 톡 눌러요.',enTip:'Tap when a light meets the line.'},
 {ko:'긴 불빛, 미는 불빛',en:'Long and sliding lights',koTip:'파란 불빛은 끝까지 누르고, 노란 불빛은 누른 채 옆 칸으로 밀어요.',enTip:'Hold the blue lights. Press the yellow ones, then slide to the next lane.',koKey:'파란 불빛은 끝까지 누르고, 노란 불빛은 누른 다음 옆 칸도 눌러요.',enKey:'Hold the blue lights. For yellow ones, press, then press the next lane.'},
 {ko:'갈림길',en:'Choose your way',koTip:'왼쪽 두 칸이나 오른쪽 두 칸을 눌러 바닷길을 골라요.',enTip:'Tap the left two or right two lanes to pick a way.'},
 {ko:'메아리',en:'Echo',koTip:'먼저 듣고, 다음에 똑같이 따라 눌러요.',enTip:'Listen first, then play it back in the next bar.'},
 {ko:'등대 켜기',en:'Light the lighthouse',koTip:'이어진 두 불빛을 함께 누르면 등대가 환해져요.',enTip:'Press the two joined lights together to light the lighthouse.'}];
const PATH={calm:['잔잔한 바다','Calm sea'],high:['높은 파도','High waves']};
const STAR_AT=0.7,HIGH_WEIGHT=1.5,HIGH_MISS=-1;

function judge(delta){const a=Math.abs(delta);if(a<=WIN.perfect)return 'perfect';if(a<=WIN.great)return 'great';if(a<=WIN.good)return 'good';return null;}
function totalOf(notes){return notes.reduce((n,x)=>n+(x[2]>0?2:1),0);}// 긴 노트는 머리와 꼬리를 따로 센다
function accuracy(c,total){if(!total)return 0;const s=c.perfect*WEIGHT.perfect+c.great*WEIGHT.great+c.good*WEIGHT.good;return Math.round(s/total*1000)/10;}
function scoreOf(c,total,level){if(!total)return 0;const s=c.perfect*WEIGHT.perfect+c.great*WEIGHT.great+c.good*WEIGHT.good;return Math.round(s/total*maxOf(level));}
function gradeOf(acc,c){if(c&&c.miss===0&&c.good===0&&c.great===0&&c.perfect>0)return 'S+';if(acc>=95)return 'S';if(acc>=90)return 'A';if(acc>=80)return 'B';if(acc>=70)return 'C';return 'D';}
function validChart(notes,duration){if(!Array.isArray(notes)||!notes.length)return false;let last=-1;for(const n of notes){if(!Array.isArray(n)||n.length!==3)return false;const[t,l,len]=n;if(!Number.isInteger(t)||!Number.isInteger(l)||!Number.isInteger(len))return false;if(t<last||t<0||t+len>duration||l<0||l>3||len<0)return false;last=t;}return true;}
// 새 방식 노트: 네 번째 값은 0 짧은·긴 불빛, 1 오른쪽으로 밀기, 2 왼쪽으로 밀기, 3 메아리(보임), 4 메아리(안 보임)
function validStory(s,duration){if(!s||typeof s!=='object'||!Array.isArray(s.parts)||s.parts.length!==5||!Array.isArray(s.fork)||!Array.isArray(s.calls))return false;
 return ['notes','calm','high'].every(k=>Array.isArray(s[k])&&validChart(s[k].map(n=>Array.isArray(n)?n.slice(0,3):n),duration)&&s[k].every(n=>{const to=slideTo(n);return n.length===4&&n[3]>=0&&n[3]<=4&&to<4&&(to>=0||n[3]!==2);}));}
function slideTo(n){return n[3]===1?n[1]+1:n[3]===2?n[1]-1:-1;}
// 소리 맞추기: 두드린 시각과 딱 소리의 차이(여섯 번 이상)에서 가장 튀는 둘을 빼고 평균을 낸다. 들쭉날쭉하면 null.
function syncOffset(diffs){const d=(diffs||[]).filter(Number.isFinite).sort((a,b)=>a-b);if(d.length<6)return null;const m=d.slice(1,-1);if(m[m.length-1]-m[0]>200)return null;const avg=m.reduce((a,b)=>a+b,0)/m.length;return clampOffset(Math.round(avg/10)*10);}
function clampOffset(v){return Math.max(-OFFSET_MAX,Math.min(OFFSET_MAX,v))||0;}
function cleanStory(b){const out={};if(!b||typeof b!=='object')return out;for(const[id,r]of Object.entries(b)){if(!/^[a-z]{2,20}$/.test(id)||!r||typeof r!=='object'||!Number.isInteger(r.score)||r.score<0||r.score>3000||!(r.acc>=0&&r.acc<=100))continue;
 out[id]={score:r.score,acc:r.acc,combo:Number.isInteger(r.combo)&&r.combo>0?r.combo:0,stars:Number.isInteger(r.stars)?Math.max(0,Math.min(5,r.stars)):0,calm:r.calm===true,high:r.high===true};}return out;}
// 별과 지나온 길은 한 번 얻으면 줄지 않는다. 점수·정확도·콤보는 가장 높은 판의 것을 함께 둔다.
function keepStory(old,now){const top=!old||now.score>old.score?now:old,o=old||{};return{score:top.score,acc:top.acc,combo:top.combo,stars:Math.max(o.stars||0,now.stars),calm:!!o.calm||now.path==='calm',high:!!o.high||now.path==='high'};}
function cleanPrefs(p){p=p&&typeof p==='object'?p:{};return{way:p.way==='classic'?'classic':'story',level:LEVELS.includes(p.level)?p.level:'easy',speed:Object.hasOwn(SPEED,p.speed)?p.speed:'mid',offset:Number.isInteger(p.offset)?clampOffset(p.offset):0,song:typeof p.song==='string'?p.song:'',vibe:p.vibe!==false};}
function cleanBest(b){const out={};if(!b||typeof b!=='object')return out;for(const[id,v]of Object.entries(b)){if(!/^[a-z]{2,20}$/.test(id)||!v||typeof v!=='object')continue;for(const lv of LEVELS){const r=v[lv];if(r&&Number.isInteger(r.score)&&r.score>=0&&r.score<=maxOf(lv)&&typeof r.acc==='number'&&r.acc>=0&&r.acc<=100){out[id]=out[id]||{};out[id][lv]={score:r.score,acc:r.acc,grade:typeof r.grade==='string'?r.grade.slice(0,2):gradeOf(r.acc),combo:Number.isInteger(r.combo)?r.combo:0};}}}return out;}
function createStore(ls){return{get(k,d){try{const v=ls&&ls.getItem(k);return v?JSON.parse(v):d;}catch(e){return d;}},set(k,v){try{ls&&ls.setItem(k,JSON.stringify(v));return true;}catch(e){return false;}}};}

// 한 판의 상태. 화면 없이도 돌아가게 시각(ms)만 받는다.
function createRun(notes,opt={}){
 const guard=opt.guard!==false,make=(n,part,path)=>({t:n[0],lane:n[1],len:n[2],kind:n[3]||0,to:slideTo(n),part:part||0,path:path||'',head:null,tail:null,holding:false});
 const state=notes.map(n=>make(n,opt.partOf?opt.partOf(n[0]):0));
 const c={perfect:0,great:0,good:0,miss:0};let combo=0,maxCombo=0,units=0,lean=0,hits=0,log=[];const events=[],rest=[-1e9,-1e9,-1e9,-1e9],parts={};
 function add(kind,n){const high=n.path==='high',p=parts[n.part]=parts[n.part]||{got:0,all:0};c[kind]++;p.all++;
  units+=kind==='miss'?(high?HIGH_MISS:0):WEIGHT[kind]*(high?HIGH_WEIGHT:1);
  if(kind==='miss'){if(n.path!=='calm')combo=0;}else{p.got++;combo++;if(combo>maxCombo)maxCombo=combo;}events.push({kind,lane:n.lane});}
 // 마구 두드리기 살피기
 const resting=(lane,now)=>guard&&now<rest[lane];
 function count(lane,now){log=log.filter(x=>now-x.t<=MASH.span);log.push({lane,t:now});return{lane:log.filter(x=>x.lane===lane).length,all:log.length};}
 function empty(lane,now){if(!guard)return;const n=count(lane,now);if(n.lane<MASH.lane&&n.all<MASH.all)return;combo=0;for(let i=0;i<4;i++)if(i===lane||n.all>=MASH.all){rest[i]=now+MASH.rest;events.push({kind:'rest',lane:i});}}
 return{
  notes:state,counts:c,parts,events,resting,get combo(){return combo;},get maxCombo(){return maxCombo;},get units(){return units;},get hits(){return hits;},
  get lean(){return hits?Math.round(lean/hits):0;},// 평균 얼마나 늦게(+) 이르게(-) 쳤는지
  extend(more,part,path){for(const n of more)state.push(make(n,part,path));state.sort((a,b)=>a.t-b.t||a.lane-b.lane);},
  slide(lane,now){// 밀기: 머리를 친 불빛의 옆 칸에 손이 닿았는가
   for(const n of state){if(n.t-now>WIN.good)break;if(n.to===lane&&n.head&&!n.tail&&now<=n.t+n.len+WIN.good){n.tail='perfect';add('perfect',n);return 'perfect';}}return null;},
  press(lane,now,free){// 가장 이른, 아직 안 친 같은 줄 노트. free 는 헛눌러도 되는 때(메아리를 듣는 마디)
   if(resting(lane,now)){const n=count(lane,now);if(n.lane>=MASH.lane||n.all>=MASH.all)rest[lane]=Math.max(rest[lane],now+MASH.more);return null;}
   let best=null;for(const n of state){if(n.t-now>WIN.good)break;if(n.lane!==lane||n.head)continue;if(now-n.t>WIN.good)continue;best=n;break;}
   if(!best){const k=this.slide(lane,now);if(!k&&!free)empty(lane,now);return k;}
   const k=judge(now-best.t);best.head=k;lean+=now-best.t;hits++;add(k,best);if(best.len>0&&best.to<0)best.holding=true;return k;},
  release(lane,now){for(const n of state){if(n.lane===lane&&n.holding){n.holding=false;n.tail=now>=n.t+n.len-HOLD_GRACE?'perfect':'miss';add(n.tail,n);}}},
  tick(now){for(const n of state){if(n.t-now>WIN.good)break;
    if(!n.head&&now-n.t>WIN.good){n.head='miss';add('miss',n);if(n.len>0){n.tail='miss';add('miss',n);}}
    if(n.holding&&now>=n.t+n.len){n.holding=false;n.tail='perfect';add('perfect',n);}
    if(n.to>=0&&!n.tail&&now>n.t+n.len+WIN.good){n.tail='miss';add('miss',n);}}},
  done(now){const last=state[state.length-1];return !!last&&now>last.t+last.len+WIN.good+200;}
 };}
// 새 방식의 한 판. 곡 가운데에서 길을 고르면 그 길의 노트가 이어진다. 잔잔한 길을 모두 맞히면 1,000점이고,
// 높은 파도에서는 맞힌 점수가 1.5배, 놓치면 점수가 깎인다.
function createStoryRun(story,opt={}){
 const at=story.parts,partOf=t=>{let p=0;while(p<4&&t>=at[p+1])p++;return p;};
 const run=createRun(story.notes,{...opt,partOf}),full=totalOf(story.notes)+totalOf(story.calm);let path='',pick='';
 const choosing=now=>!path&&now>=story.fork[0]&&now<story.fork[1],call=now=>story.calls.find(c=>now>=c[0]&&now<c[2])||null;
 const press=run.press,tick=run.tick;
 const own={story,partOf,choosing,call,
  get path(){return path;},get pick(){return pick;},
  get total(){return totalOf(story.notes)+totalOf(story[path||'calm']);},
  press(lane,now){if(choosing(now)){pick=lane<2?'calm':'high';return 'pick';}const c=call(now);return press.call(run,lane,now,!!c&&now<c[1]);},
  tick(now){if(!path&&now>=story.fork[1]){path=pick||'calm';run.extend(story[path],2,path);}tick(now);},
  score(){return Math.max(0,Math.round(run.units/full*MAX));},
  starred(p){const x=run.parts[p];return !!x&&x.got/x.all>=STAR_AT;},
  stars(){return PARTS.filter((_,i)=>this.starred(i)).length;}};
 return Object.defineProperties({},{...Object.getOwnPropertyDescriptors(run),...Object.getOwnPropertyDescriptors(own)});}

// ── 화면 ──
function boot(doc){
const $=id=>doc.getElementById(id);
const CH=(root.DokdoRhythmCharts||[]).filter(s=>validChart(s.easy,s.duration)&&validChart(s.normal,s.duration));
let ls=null;try{ls=root.localStorage;}catch(e){}
const store=createStore(ls);
let prefs=cleanPrefs(store.get(STORE.prefs,{}));
if(!CH.some(s=>s.id===prefs.song))prefs.song=CH[0]?CH[0].id:'';
// 극한 노트가 없는 옛 노트 파일(캐시)이면 극한 단추를 숨기고 보통으로 돌린다.
const hasExtreme=CH.length>0&&CH.every(s=>validChart(s.extreme,s.duration));if(!hasExtreme){if(prefs.level==='extreme')prefs.level='normal';doc.querySelectorAll('[data-level="extreme"]').forEach(b=>{b.hidden=true});}
// 새 방식 노트가 없는 옛 노트 파일(캐시)이면 새 방식을 숨긴다.
const hasStory=CH.length>0&&CH.every(s=>validStory(s.story,s.duration));if(!hasStory){prefs.way='classic';doc.querySelectorAll('[data-way]').forEach(b=>{b.hidden=true});}
const isStory=()=>prefs.way==='story';
let touchy=!!(root.matchMedia&&root.matchMedia('(pointer: coarse)').matches);// 손가락으로 치는 중이면 칸 아래에 글쇠 이름 대신 동그라미를 그린다
const en=()=>root.DokdoLanguage?.lang==='en';
const tr=(k,e)=>en()?e:k;
const reduce=root.matchMedia&&root.matchMedia('(prefers-reduced-motion: reduce)').matches;
const savePrefs=()=>store.set(STORE.prefs,prefs);
// 진동: 손가락으로 누르는 기기 중 navigator.vibrate가 있는 브라우저(안드로이드 크롬 등)에서만 켬/끔을 보인다(아이폰 사파리에는 없음).
const nav=root.navigator||{};const canVibe=typeof nav.vibrate==='function'&&!!(root.matchMedia&&root.matchMedia('(pointer: coarse)').matches);
const buzz=ms=>{if(!canVibe||!prefs.vibe)return;try{nav.vibrate(ms);}catch(e){}};
const unbuzz=()=>{if(canVibe)try{nav.vibrate(0);}catch(e){}};
const best=()=>cleanBest(store.get(STORE.best,{}));
const storyBest=()=>cleanStory(store.get(STORE.story,{}));
const starRow=(box,list)=>{box.replaceChildren(...list.map(on=>{const i=doc.createElement('i');i.textContent=on===null?'·':'★';i.className=on===false?'off':'';return i;}));};// true 얻은 별, false 못 얻은 별, null 아직
const mmss=ms=>{const s=Math.round(ms/1000);return Math.floor(s/60)+':'+String(s%60).padStart(2,'0');};

function renderSongs(){const box=$('songs');box.replaceChildren();const B=best(),ST=storyBest();
 for(const s of CH){const b=doc.createElement('button');b.type='button';b.className='r-song';b.setAttribute('aria-pressed',String(s.id===prefs.song));
  const t=doc.createElement('b');t.textContent=en()?s.titleEn:s.title;
  const m=doc.createElement('span');m.className='sub';m.textContent=mmss(s.duration)+' · '+Math.round(s.bpm)+' BPM'+(isStory()?'':' · '+tr('노트 ','notes ')+s[prefs.level].length);
  const r=doc.createElement('span');r.className='rec';const rec=isStory()?null:B[s.id]&&B[s.id][prefs.level],sr=isStory()?ST[s.id]:null;r.textContent=sr?'★'+sr.stars+' · '+sr.score.toLocaleString():rec?tr('최고 ','Best ')+rec.score.toLocaleString()+' · '+rec.grade:tr('아직 기록 없음','No record yet');
  b.append(t,m,r);b.onclick=()=>{prefs.song=s.id;savePrefs();renderSongs();};box.append(b);}
 if(!CH.length){const p=doc.createElement('p');p.className='r-note';p.textContent=tr('노트 파일을 불러오지 못했습니다.','Could not load the note charts.');box.append(p);$('start').disabled=true;}}
function renderOptions(){doc.querySelectorAll('[data-level]').forEach(b=>b.setAttribute('aria-pressed',String(!isStory()&&b.dataset.level===prefs.level)));doc.querySelectorAll('[data-way]').forEach(b=>b.setAttribute('aria-pressed',String(isStory())));$('way-hint').textContent=isStory()?tr('한 곡에서 다섯 가지 놀이가 차례로 나와요. 가운데에서 바닷길도 골라요.','Five kinds of play in one song. You also pick a way in the middle.'):prefs.level==='extreme'?tr('처음에는 쉽고 뒤로 갈수록 빨라져요. 2,000점 만점이에요.','Starts easy and keeps getting faster. Out of 2,000.'):tr('처음부터 끝까지 같은 빠르기예요. 1,000점 만점이에요.','The same pace all the way. Out of 1,000.');doc.querySelectorAll('[data-speed]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.speed===prefs.speed)));$('offset').textContent=(prefs.offset>0?'+':'')+prefs.offset+'ms';doc.querySelectorAll('[data-vibe]').forEach(b=>b.setAttribute('aria-pressed',String((b.dataset.vibe==='on')===prefs.vibe)));}
if(canVibe&&$('vibe-group'))$('vibe-group').hidden=false;
doc.querySelectorAll('[data-vibe]').forEach(b=>b.onclick=()=>{prefs.vibe=b.dataset.vibe==='on';savePrefs();renderOptions();if(prefs.vibe)buzz(30);});
doc.querySelectorAll('[data-level]').forEach(b=>b.onclick=()=>{prefs.way='classic';prefs.level=b.dataset.level;savePrefs();renderOptions();renderSongs();});
doc.querySelectorAll('[data-way]').forEach(b=>b.onclick=()=>{prefs.way='story';savePrefs();renderOptions();renderSongs();});
doc.querySelectorAll('[data-speed]').forEach(b=>b.onclick=()=>{prefs.speed=b.dataset.speed;savePrefs();renderOptions();});
const setOffset=v=>{prefs.offset=clampOffset(v);savePrefs();renderOptions();};
$('offset-down').onclick=()=>setOffset(prefs.offset-10);
$('offset-up').onclick=()=>setOffset(prefs.offset+10);

// 소리
let ac=null;const buffers={};
function ctx(){if(!ac){const A=root.AudioContext||root.webkitAudioContext;if(!A)return null;ac=new A();}return ac;}
function decode(a,buf){return new Promise((ok,no)=>{const p=a.decodeAudioData(buf,ok,no);if(p&&p.then)p.then(ok,no);});}
async function load(song){if(buffers[song.id])return buffers[song.id];const r=await root.fetch(song.file);if(!r.ok)throw Error('HTTP '+r.status);const b=await decode(ctx(),await r.arrayBuffer());buffers[song.id]=b;return b;}
function blip(kind){if(!ac||kind==='miss')return;const o=ac.createOscillator(),g=ac.createGain(),t=ac.currentTime;o.type='sine';o.frequency.value=kind==='perfect'?1320:kind==='great'?990:660;g.gain.setValueAtTime(0.0001,t);g.gain.exponentialRampToValueAtTime(0.05,t+0.005);g.gain.exponentialRampToValueAtTime(0.0001,t+0.08);o.connect(g).connect(ac.destination);o.start(t);o.stop(t+0.1);}

// 메아리를 들려주는 소리: 칸마다 높이가 다르고, 노래와 같은 시계에 맞춰 미리 건다.
const TONE=[523,659,784,1047];
function ping(lane,at){const o=ac.createOscillator(),g=ac.createGain();o.type='triangle';o.frequency.value=TONE[lane];g.gain.setValueAtTime(0.0001,at);g.gain.exponentialRampToValueAtTime(0.28,at+0.01);g.gain.exponentialRampToValueAtTime(0.0001,at+0.28);o.connect(g).connect(bus);o.start(at);o.stop(at+0.3);}

// 소리 맞추기: 딱 소리 열 번 가운데 뒤의 여덟 번에 맞춰 두드린다.
const TICK={gap:900,lead:2,taps:8};
let tune=null;const syncBox=$('sync-dialog');
const latency=()=>(ac.outputLatency||ac.baseLatency||0)*1000;
function syncSay(text,button){$('sync-text').textContent=text;$('sync-tap').textContent=button;const n=tune?tune.diffs.length:0;$('sync-dots').replaceChildren(...Array.from({length:TICK.taps},(_,i)=>{const d=doc.createElement('i');d.className=i<n?'on':'';return d;}));}
function syncStop(){if(!tune)return;clearTimeout(tune.timer);tune.out.disconnect();tune=null;}
function syncIdle(){syncStop();syncSay(tr('딱 소리가 나요. 두 번 듣고, 그다음 여덟 번은 소리에 맞춰 두드려요.','You will hear clicks. Listen to two, then tap along with the next eight.'),tr('소리 듣기','Play the clicks'));}
async function syncStart(){const a=ctx();if(!a){syncSay(tr('이 브라우저는 소리 재생을 지원하지 않습니다.','This browser cannot play audio here.'),'');return;}if(a.state==='suspended')await a.resume();if(!syncBox.open)return;syncStop();
 const out=a.createGain();out.connect(a.destination);tune={base:a.currentTime+0.6,diffs:[],used:new Set(),out};
 for(let i=0;i<TICK.lead+TICK.taps;i++){const t=tune.base+i*TICK.gap/1000,o=a.createOscillator(),g=a.createGain();o.type='square';o.frequency.value=i<TICK.lead?880:1320;g.gain.setValueAtTime(0.0001,t);g.gain.exponentialRampToValueAtTime(0.25,t+0.003);g.gain.exponentialRampToValueAtTime(0.0001,t+0.05);o.connect(g).connect(out);o.start(t);o.stop(t+0.06);}
 tune.timer=setTimeout(syncEnd,600+(TICK.lead+TICK.taps)*TICK.gap);syncSay(tr('두 번 듣고, 딱 소리에 맞춰 두드려요.','Listen to two clicks, then tap along.'),tr('두드리기','Tap'));}
function syncTap(){if(!tune){syncStart();return;}const x=(ac.currentTime-tune.base)*1000-latency(),k=Math.round(x/TICK.gap);if(k<TICK.lead||k>=TICK.lead+TICK.taps||tune.used.has(k))return;tune.used.add(k);tune.diffs.push(x-k*TICK.gap);syncSay($('sync-text').textContent,tr('두드리기','Tap'));if(tune.diffs.length===TICK.taps)syncEnd();}
function syncEnd(){const v=syncOffset(tune.diffs);syncStop();if(v===null){syncSay(tr('박자가 들쭉날쭉해서 재지 못했어요. 한 번 더 해 볼까요?','The taps were uneven. Shall we try once more?'),tr('다시 하기','Try again'));return;}
 setOffset(v);syncSay(v?tr('소리가 '+Math.abs(v)+'ms '+(v>0?'늦게':'빠르게')+' 들려요. 그만큼 맞췄어요.','The sound is '+Math.abs(v)+' ms '+(v>0?'late':'early')+'. It is set now.'):tr('딱 맞아요. 그대로 두었어요.','Already in sync. Nothing to change.'),tr('다시 하기','Try again'));}
$('sync-open').onclick=()=>{syncBox.showModal();syncIdle();};
$('sync-close').onclick=()=>syncBox.close();syncBox.addEventListener('close',syncStop);
// 두드린 순간을 재야 하므로 손을 뗄 때(click)가 아니라 닿을 때 받는다.
$('sync-tap').addEventListener('pointerdown',e=>{if(tune){e.preventDefault();syncTap();}});
$('sync-tap').addEventListener('click',()=>{if(!tune)syncStart();});
syncBox.addEventListener('keydown',e=>{if(!tune||e.repeat||!(KEYS.includes(e.code)||e.code==='Space'||e.code==='Enter'))return;if(e.target===$('sync-close'))return;e.preventDefault();syncTap();});

// 한 판
let bus=null,pinged=0,lit=0,beacon=0,cueKey='',countT=0,wasStars='';
let fading=false,loading=false,song=null,run=null,src=null,gain=null,startAt=0,playing=false,paused=false,raf=0,flash=[0,0,0,0],pops=[],glow=0,beatAt=0;
const held=new Set(),pointers=new Map();
const NAME={perfect:'PERFECT',great:'GREAT',good:'GOOD',miss:'MISS'},COL={perfect:'#e8ffa0',great:'#9ee6ff',good:'#ffd79a',miss:'#ff9a9a'};
let total=0,shown=-1;
const fall=()=>SPEED[prefs.speed];
function songNow(){if(!ac)return 0;return (ac.currentTime-startAt)*1000-latency()-prefs.offset;}

async function start(){
 if(loading||playing)return;
 song=CH.find(s=>s.id===prefs.song)||CH[0];if(!song)return;
 const a=ctx();if(!a){$('status').textContent=tr('이 브라우저는 소리 재생을 지원하지 않습니다.','This browser cannot play audio here.');return;}
 loading=true;$('start').disabled=true;$('status').textContent=tr('곡을 불러오는 중… (2~4MB)','Loading the song… (2–4 MB)');
 if(root.DokdoLoud)root.DokdoLoud();
 if(a.state!=='running')await a.resume();
 let buf;try{buf=await load(song);}catch(e){$('status').textContent=tr('곡을 불러오지 못했습니다. 인터넷 연결을 확인하고 다시 눌러 주세요.','Could not load the song. Check the connection and try again.');loading=false;$('start').disabled=false;return;}
 loading=false;$('status').textContent='';$('start').disabled=false;
 begin(buf);}
function begin(buf){
 stopAudio();stopCount();run=isStory()?createStoryRun(song.story):createRun(song[prefs.level]);total=run.story?0:totalOf(song[prefs.level]);shown=-1;pinged=0;lit=0;beacon=0;cueKey='';wasStars='';$('cue').hidden=$('fork').hidden=true;$('hud-stars').hidden=!run.story;fading=false;held.clear();pointers.clear();pops=[];glow=0;flash=[0,0,0,0];beatAt=0;
 $('stage').hidden=false;$('menu').hidden=true;$('result').hidden=true;doc.body.classList.add('r-playing');setInert(true);$('sr').textContent='';
 $('hud-song').textContent=(en()?song.titleEn:song.title)+' · '+(run.story?tr('새 방식','New way'):tr(LEVEL_NAME[prefs.level][0],LEVEL_NAME[prefs.level][1]));
 resize();
 src=ac.createBufferSource();src.buffer=buf;gain=ac.createGain();gain.gain.value=0.9;src.connect(gain);gain.connect(ac.destination);bus=ac.createGain();bus.connect(ac.destination);
 startAt=ac.currentTime+2.0;src.start(startAt);// 2초 뒤 시작: 첫 노트가 내려올 시간
 playing=true;paused=false;cancelAnimationFrame(raf);raf=root.requestAnimationFrame(frame);
 $('board').focus({preventScroll:true});
 if(doc.hidden)pause();}
// 놀이 중에는 판 밖(길잡이·머리말·곡 고르기·바닥글)을 누르거나 탭으로 갈 수 없게 한다. 스페이스로 시작 단추가 다시 눌리던 문제(검수 11/15).
function setInert(on){for(const el of doc.querySelectorAll('body > .way, body > .header, body > .footer, body > .skip, #main > :not(#stage)')){if(on)el.setAttribute('inert','');else el.removeAttribute('inert');}}
// 멈추거나 창을 떠나면 누르고 있던 줄을 모두 뗀 것으로 친다(떼는 신호를 놓쳐 긴 노트가 퍼펙트가 되던 문제).
function releaseAll(){if(!run)return;const now=songNow();for(let i=0;i<4;i++)run.release(i,now);held.clear();pointers.clear();}
function stopAudio(){if(src){try{src.stop();}catch(e){}src.disconnect();src=null;}if(gain){gain.disconnect();gain=null;}if(bus){bus.disconnect();bus=null;}}
function pause(){if(!playing||paused)return;releaseAll();unbuzz();paused=true;cancelAnimationFrame(raf);ac.suspend();$('menu').hidden=false;$('resume').focus();}
// 이어 하기: 3, 2, 1을 센 뒤 이어진다. 세는 동안 다시 멈추면 멈춤 화면으로 돌아간다.
function resume(){if(!paused||countT)return;$('menu').hidden=true;const box=$('count');let n=3;box.hidden=false;const step=()=>{if(!n){stopCount();go();return;}box.textContent=n--;countT=setTimeout(step,700);};step();}
function stopCount(){clearTimeout(countT);countT=0;$('count').hidden=true;}
function halt(){if(countT){stopCount();$('menu').hidden=false;$('resume').focus();return;}pause();}
function go(){if(!paused)return;paused=false;ac.resume();cancelAnimationFrame(raf);raf=root.requestAnimationFrame(frame);$('board').focus({preventScroll:true});}
function leave(){stopCount();playing=false;paused=false;stopAudio();if(ac&&ac.state==='suspended')ac.resume();cancelAnimationFrame(raf);$('stage').hidden=true;doc.body.classList.remove('r-playing');setInert(false);renderSongs();$('start').focus();}
function finish(){playing=false;cancelAnimationFrame(raf);stopAudio();$('cue').hidden=$('fork').hidden=true;root.DokdoTapGuard?.mark(450);
 if(run.story){finishStory();return;}$('r-parts').hidden=true;
 const total=totalOf(song[prefs.level]),c=run.counts,acc=accuracy(c,total),score=scoreOf(c,total,prefs.level),grade=gradeOf(acc,c);
 $('r-grade').textContent=grade;$('r-score').textContent=score.toLocaleString()+' / '+maxOf(prefs.level).toLocaleString();
 $('r-detail').textContent=tr('정확도 '+acc+'% · 최대 콤보 '+run.maxCombo+' · 퍼펙트 '+c.perfect+' · 그레이트 '+c.great+' · 굿 '+c.good+' · 놓침 '+c.miss,'Accuracy '+acc+'% · Max combo '+run.maxCombo+' · Perfect '+c.perfect+' · Great '+c.great+' · Good '+c.good+' · Miss '+c.miss);
 const B=best(),old=B[song.id]&&B[song.id][prefs.level];
 if(!old||score>old.score||(score===old.score&&run.maxCombo>(old.combo||0))){B[song.id]=B[song.id]||{};B[song.id][prefs.level]={score,acc,grade,combo:run.maxCombo};store.set(STORE.best,B);$('r-best').textContent=old?tr('새 최고 기록입니다!','New best!'):tr('첫 기록을 남겼습니다.','First record saved.');}
 else $('r-best').textContent=tr('최고 기록 ','Best ')+old.score.toLocaleString();
 showResult(grade,score);}
function showResult(grade,score){const l=run.lean,b=$('fix-sync');b.hidden=run.hits<20||Math.abs(l)<25;if(!b.hidden){b.textContent=tr('평균 '+Math.abs(l)+'ms '+(l>0?'늦게':'빠르게')+' 쳤어요 · 맞추기','You were '+Math.abs(l)+' ms '+(l>0?'late':'early')+' on average · Fix');b.onclick=()=>{setOffset(prefs.offset+Math.round(l/10)*10);b.hidden=true;$('r-best').textContent=tr('맞췄어요. 다음 판부터 적용돼요.','Done. It applies from the next run.');$('again').focus();};}
 $('result').hidden=false;$('result').scrollTop=0;$('again').focus({preventScroll:true});$('sr').textContent=tr('끝났습니다. ','Finished. ')+grade+' · '+score.toLocaleString()+tr('점','');}
function finishStory(){const c=run.counts,t=run.total,acc=accuracy(c,t),score=run.score(),stars=run.stars();
 starRow($('r-grade'),PARTS.map((_,i)=>run.starred(i)));$('r-score').textContent=score.toLocaleString()+tr('점',' pts');
 const list=$('r-parts');list.hidden=false;list.replaceChildren(...PARTS.map((p,i)=>{const li=doc.createElement('li'),a=doc.createElement('span'),b=doc.createElement('b'),x=run.parts[i];a.textContent=(i+1)+' '+(i===2?tr(...PATH[run.path||'calm']):tr(p.ko,p.en));b.textContent=(x?Math.round(x.got/x.all*100):0)+'%';const st=doc.createElement('i');st.textContent=' ★';st.className=run.starred(i)?'':'off';b.append(st);li.append(a,b);return li;}));
 $('r-detail').textContent=tr('최대 콤보 '+run.maxCombo+' · 켠 등대 불빛 '+lit+'번','Max combo '+run.maxCombo+' · Lighthouse lit '+lit+' times');
 const B=storyBest(),old=B[song.id],now=keepStory(old,{score,acc,combo:run.maxCombo,stars,path:run.path||'calm'});B[song.id]=now;store.set(STORE.story,B);
 const other=!now.calm?'calm':!now.high?'high':'';
 $('r-best').textContent=(!old?tr('첫 기록을 남겼어요.','First record saved.'):score>old.score?tr('새 최고 기록이에요!','New best!'):tr('최고 기록 ','Best ')+now.score.toLocaleString())+(other?' '+tr('다음에는 「'+PATH[other][0]+'」 쪽으로 가 볼까요?','Next time, try “'+PATH[other][1]+'”.'):'');
 showResult(tr('별 '+stars+'개',stars+' stars'),score);}

// 입력
function hit(lane){if(!playing||paused)return;const k=run.press(lane,songNow());flash[lane]=1;if(k==='pick'){buzz(12);return;}if(k){blip(k);pop(k,lane);buzz(k==='perfect'?18:12);}}
function lift(lane){if(!playing||paused)return;run.release(lane,songNow());}
function pop(kind,lane){pops.push({kind,lane,t:root.performance.now()});if(pops.length>12)pops.shift();}
doc.addEventListener('keydown',e=>{if(!playing)return;if(e.code==='Escape'||e.code==='KeyP'){e.preventDefault();if(!e.repeat)paused&&!countT?resume():halt();return;}const lane=KEYS.indexOf(e.code);if(lane<0||e.repeat||e.metaKey||e.ctrlKey||e.altKey)return;e.preventDefault();if(held.has(lane))return;held.add(lane);touchy=false;hit(lane);});
doc.addEventListener('keyup',e=>{const lane=KEYS.indexOf(e.code);if(lane<0)return;held.delete(lane);lift(lane);});
const board=$('board');
function laneAt(x){const r=board.getBoundingClientRect(),L=layout(r.width,r.height),i=Math.floor((x-r.left-L.left)/L.lane);return i>=0&&i<4?i:-1;}
board.addEventListener('pointerdown',e=>{if(!playing)return;e.preventDefault();const lane=laneAt(e.clientX);if(lane<0)return;try{board.setPointerCapture(e.pointerId);}catch(err){}pointers.set(e.pointerId,lane);if(e.pointerType==='touch')touchy=true;hit(lane);});
// 밀기: 누른 채 옆 칸으로 넘어가면 미는 불빛의 꼬리를 친다.
board.addEventListener('pointermove',e=>{if(!playing||paused||!run.story||!pointers.has(e.pointerId))return;const lane=laneAt(e.clientX);if(lane<0||lane===pointers.get(e.pointerId))return;const k=run.slide(lane,songNow());if(!k)return;pointers.set(e.pointerId,lane);flash[lane]=1;blip(k);pop(k,lane);buzz(12);});
const up=e=>{const lane=pointers.get(e.pointerId);if(lane===undefined)return;pointers.delete(e.pointerId);if(!touching(lane))lift(lane);};
function touching(lane){for(const v of pointers.values())if(v===lane)return true;return false;}
board.addEventListener('pointerup',up);board.addEventListener('pointercancel',up);
board.addEventListener('contextmenu',e=>e.preventDefault());
doc.addEventListener('visibilitychange',()=>{if(doc.hidden)halt();});root.addEventListener('blur',()=>{if(playing&&(!paused||countT))halt();});
$('start').onclick=start;$('pause').onclick=()=>paused&&!countT?resume():halt();$('resume').onclick=resume;
$('retry').onclick=()=>{if(ac&&ac.state==='suspended')ac.resume();begin(buffers[song.id]);};
$('again').onclick=()=>begin(buffers[song.id]);$('quit').onclick=leave;$('back').onclick=leave;

// 그리기
let W=0,H=0,dpr=1;const g2=board.getContext('2d');
function resize(){const r=board.getBoundingClientRect();dpr=Math.min(root.devicePixelRatio||1,2);W=Math.max(1,Math.round(r.width));H=Math.max(1,Math.round(r.height));board.width=W*dpr;board.height=H*dpr;}
root.addEventListener('resize',()=>{if(playing){resize();if(paused)draw(songNow());}});
function layout(w,h){const lane=Math.min(110,Math.max(64,(w-32)/4)),width=lane*4,left=(w-width)/2,hitY=h-Math.max(84,h*0.16),horizon=h*0.2;return{lane,width,left,hitY,horizon};}
function sky(L){const g=g2.createLinearGradient(0,0,0,H);g.addColorStop(0,'#081521');g.addColorStop(0.55,'#0f2c3a');g.addColorStop(1,'#123d45');g2.fillStyle=g;g2.fillRect(0,0,W,H);
 // 수평선과 두 섬(서도는 높고 뾰족, 동도는 낮고 넓게) + 동도 등대
 const y=L.horizon,cx=W/2,s=Math.min(W,700)/700;
 g2.fillStyle='#0b2230';g2.fillRect(0,y,W,H-y);
 g2.fillStyle='#1f4450';g2.beginPath();g2.moveTo(cx-210*s,y);g2.quadraticCurveTo(cx-150*s,y-70*s,cx-110*s,y-78*s);g2.quadraticCurveTo(cx-70*s,y-40*s,cx-30*s,y);g2.closePath();g2.fill();
 g2.beginPath();g2.moveTo(cx+20*s,y);g2.quadraticCurveTo(cx+80*s,y-46*s,cx+140*s,y-44*s);g2.quadraticCurveTo(cx+190*s,y-20*s,cx+230*s,y);g2.closePath();g2.fill();
 const lx=cx+132*s,ly=y-44*s;g2.fillStyle='#e9efe6';g2.fillRect(lx-3*s,ly-16*s,6*s,16*s);
 beacon=Math.max(0,beacon-0.02);const beam=0.25+glow*0.75+beacon*1.2;
 if(!reduce){const a=(root.performance.now()/1600)%(Math.PI*2),len=Math.max(W,700);g2.save();g2.globalCompositeOperation='lighter';const grd=g2.createRadialGradient(lx,ly-16*s,0,lx,ly-16*s,len*0.6);grd.addColorStop(0,'rgba(232,255,160,'+(0.35*beam)+')');grd.addColorStop(1,'rgba(232,255,160,0)');g2.fillStyle=grd;g2.beginPath();g2.moveTo(lx,ly-16*s);g2.arc(lx,ly-16*s,len*0.6,a-0.12,a+0.12);g2.closePath();g2.fill();g2.restore();}
 g2.fillStyle='rgba(232,255,160,'+(0.5+beam*0.5)+')';g2.beginPath();g2.arc(lx,ly-17*s,3.2*s+beam*2,0,Math.PI*2);g2.fill();
 // 고른 바닷길: 높은 파도는 물결이 크고 많다.
 if(run.story&&run.path){const big=run.path==='high',t=reduce?0:root.performance.now()/(big?500:1100);g2.lineWidth=2;g2.strokeStyle=big?'rgba(158,230,255,0.28)':'rgba(158,230,255,0.14)';for(let r=0;r<(big?7:4);r++){const wy=y+18+r*(H-y)/(big?7:4);g2.beginPath();for(let x=0;x<=W+12;x+=12){const h=Math.sin(x/(big?34:60)+t+r*1.7)*(big?9:3);x?g2.lineTo(x,wy+h):g2.moveTo(x,wy+h);}g2.stroke();}}}
function frame(){if(!playing||paused)return;const now=songNow();run.tick(now);if(run.story)guide(now);draw(now);
 if(now>song.duration+300){finish();return;}
 if(run.done(now)&&!fading&&now>song.duration-2500){fading=true;gain.gain.setTargetAtTime(0.0001,ac.currentTime,0.6);}
 raf=root.requestAnimationFrame(frame);}
// 새 방식의 안내: 마당이 바뀔 때, 길을 고를 때, 메아리를 듣고 칠 때만 글을 바꾼다.
function guide(now){const st=run.story,p=run.partOf(now),call=run.call(now),choosing=run.choosing(now);
 let key,title='',tip='',cls='';
 if(choosing){key='fork'+run.pick;title=tr('바닷길을 골라요','Pick a way');tip=run.pick?tr('「'+PATH[run.pick][0]+'」 쪽으로 가요.','Heading for “'+PATH[run.pick][1]+'”.'):tr(PARTS[2].koTip,PARTS[2].enTip);}
 else if(call){const listen=now<call[1];key=listen?'listen':'play';title=listen?tr('들어요','Listen'):tr('쳐요!','Your turn!');tip=listen?'':tr('방금 들은 대로','Just as you heard it');cls=listen?'listen':'';}
 else if(p===2&&run.path&&now-st.fork[1]<2600){key='way'+run.path;title=tr(...PATH[run.path]);}
 else if(now-st.parts[p]<5000){const q=PARTS[p],byKey=!touchy&&q.koKey;key='part'+p+byKey;title=(p+1)+' '+tr(q.ko,q.en);tip=byKey?tr(q.koKey,q.enKey):tr(q.koTip,q.enTip);}
 else if(p===4){key='lit'+lit;title=tr('등대 불빛 ','Lighthouse ')+lit;}
 else key='';
 if(key!==cueKey){cueKey=key;$('cue').hidden=!key;$('cue').className='r-cue '+cls;$('cue-title').textContent=title;$('cue-tip').textContent=tip;$('fork').hidden=!choosing;doc.querySelectorAll('#fork [data-path]').forEach(d=>d.classList.toggle('on',d.dataset.path===run.pick));if(/^(part|fork$|way)/.test(key))$('sr').textContent=title+'. '+tip;}
 // 끝난 마당의 별
 const L=PARTS.map((_,i)=>i<p?run.starred(i):null),s=L.join();if(s!==wasStars){wasStars=s;starRow($('hud-stars'),L);$('hud-stars').setAttribute('aria-label',tr('얻은 별 ','Stars ')+L.filter(x=>x).length);}
 // 메아리 소리 걸기: 0.3초 앞의 것까지
 const seq=st.calls.flatMap(c=>c[3]);while(pinged<seq.length&&seq[pinged][0]<now+300){const at=startAt+seq[pinged][0]/1000;if(at>ac.currentTime)ping(seq[pinged][1],at);pinged++;}
 gain.gain.setTargetAtTime(call?0.5:0.9,ac.currentTime,0.2);
 // 함께 누른 두 칸
 if(p===4){let n=0;const N=run.notes;for(let i=1;i<N.length;i++)if(N[i].part===4&&N[i].t===N[i-1].t&&N[i].head&&N[i-1].head&&N[i].head!=='miss'&&N[i-1].head!=='miss')n++;if(n>lit){lit=n;beacon=1;}}}
function draw(now){
 const L=layout(W,H);g2.setTransform(dpr,0,0,dpr,0,0);sky(L);
 const F=fall(),span=L.hitY-L.horizon,yOf=t=>L.hitY-(t-now)/F*span;
 // 박: 곡에서 찾은 박 시각. 지금 막 지난 박(last)과 그 박이 지난 시간으로 판정선·마디 맥박을 만든다.
 const B=song.beats||[];if(beatAt>B.length)beatAt=B.length;while(beatAt>0&&B[beatAt-1]>now)beatAt--;while(beatAt<B.length&&B[beatAt]<=now)beatAt++;
 const last=beatAt-1,since=last>=0?now-B[last]:1e9,bar=last>=0&&last%4===0,pulse=reduce?0:Math.max(0,1-since/(bar?260:180))*(bar?1:0.6);
 if(pulse>0&&bar){g2.fillStyle='rgba(182,216,12,'+(0.07*pulse)+')';g2.fillRect(L.left,L.horizon,L.width,H-L.horizon);}
 // 줄
 for(let i=0;i<4;i++){const x=L.left+i*L.lane;g2.fillStyle=i%2?'rgba(255,255,255,0.035)':'rgba(255,255,255,0.06)';g2.fillRect(x,L.horizon,L.lane,H-L.horizon);
  if(flash[i]>0){g2.fillStyle='rgba(182,216,12,'+(0.22*flash[i])+')';g2.fillRect(x,L.horizon,L.lane,L.hitY-L.horizon);flash[i]=Math.max(0,flash[i]-0.08);}
  if(held.has(i)||touching(i))flash[i]=Math.max(flash[i],0.6);}
 // 박자선: 박마다 가는 가로선이 노트와 같은 속도로 내려온다. 마디 첫 박은 조금 굵고 밝다.
 for(let j=Math.max(0,beatAt-1);j<B.length&&B[j]-now<=F;j++){const y=yOf(B[j]);if(y>L.hitY||y<L.horizon)continue;const m=j%4===0;g2.fillStyle=m?'rgba(255,255,255,0.2)':'rgba(255,255,255,0.08)';g2.fillRect(L.left,y-(m?1:0.5),L.width,m?2:1);}
 // 판정선과 글자: 박마다 한 번 밝고 두꺼워졌다가 돌아온다.
 const lh=4+4*pulse;g2.save();if(pulse>0){g2.shadowColor='#e8ffa0';g2.shadowBlur=18*pulse;}g2.fillStyle=pulse>0.5?'#e8ffa0':'#b6d80c';g2.fillRect(L.left,L.hitY-lh/2,L.width,lh);g2.restore();
 g2.font='700 16px Gmarket,"Apple SD Gothic Neo",sans-serif';g2.textAlign='center';g2.textBaseline='middle';
 for(let i=0;i<4;i++){const x=L.left+(i+0.5)*L.lane;if(touchy){g2.strokeStyle='rgba(255,255,255,0.5)';g2.lineWidth=2;g2.beginPath();g2.arc(x,L.hitY+32,14,0,Math.PI*2);g2.stroke();}else{g2.fillStyle='rgba(255,255,255,0.7)';g2.fillText(LABELS[i],x,L.hitY+28);}
  if(run.resting(i,now)){g2.fillStyle='rgba(8,21,33,0.72)';g2.fillRect(L.left+i*L.lane,L.horizon,L.lane,H-L.horizon);g2.fillStyle='#ffd79a';g2.fillText(tr('쉬어요','Rest'),x,L.hitY-60);}}
 // 메아리: 들려주는 불빛은 속이 빈 파란 테두리
 if(run.story)for(const c of run.story.calls)for(const[t,lane]of c[3]){if(t-now>F||now-t>220)continue;const x=L.left+lane*L.lane+6,w=L.lane-12,y=Math.min(L.hitY,yOf(t));if(t<=now){g2.fillStyle='rgba(158,230,255,0.45)';g2.fillRect(x,L.hitY-46,w,46);continue;}if(y<L.horizon)continue;g2.strokeStyle='#9ee6ff';g2.lineWidth=3;g2.beginPath();if(g2.roundRect)g2.roundRect(x,y-8,w,16,8);else g2.rect(x,y-8,w,16);g2.stroke();}
 // 노트
 let twin=null;
 for(const n of run.notes){if(n.t-now>F)break;const x=L.left+n.lane*L.lane+6,w=L.lane-12;
  if(n.kind===4)continue;// 안 보이는 메아리
  if(n.part===4){if(twin&&twin.t===n.t&&!n.head&&!twin.head){const y=yOf(n.t);if(y>=L.horizon){g2.fillStyle='rgba(255,209,102,0.75)';g2.fillRect(L.left+(twin.lane+0.5)*L.lane,y-3,(n.lane-twin.lane)*L.lane,6);}}twin=n;}
  if(n.to>=0&&n.tail==null&&n.t+n.len-now>-WIN.good){const from=x+w/2,end=L.left+(n.to+0.5)*L.lane,cut=Math.max(0,Math.min(1,(now-n.t)/n.len)),y1=Math.min(L.hitY,yOf(n.t)),y2=Math.min(L.hitY,Math.max(L.horizon,yOf(n.t+n.len))),sx=from+(end-from)*cut,top=Math.max(0,Math.min(1,(now+F-n.t)/n.len)),ex=from+(end-from)*top;g2.strokeStyle='rgba(255,209,102,0.6)';g2.lineWidth=w*0.34;g2.lineCap='round';g2.beginPath();g2.moveTo(sx,y1);g2.lineTo(ex,y2);g2.stroke();
   if(top===1){g2.fillStyle='#232528';g2.fillText(n.to>n.lane?'→':'←',end,y2+1);}}
  else if(n.len>0&&n.tail==null){const y1=Math.min(L.hitY,yOf(n.t)),y2=Math.max(L.horizon,yOf(n.t+n.len));if(y1>y2){g2.fillStyle=n.holding?'rgba(182,216,12,0.55)':'rgba(130,200,220,0.45)';g2.fillRect(x+w*0.3,y2,w*0.4,y1-y2);}}
  if(n.head)continue;const y=yOf(n.t);if(y<L.horizon-10||y>H+20)continue;
  const k=Math.max(0.55,(y-L.horizon)/span);g2.save();if(n.kind===3)g2.globalAlpha=0.38;g2.shadowColor='#e8ffa0';g2.shadowBlur=reduce?0:14*k;g2.fillStyle=n.to>=0?'#ffd166':n.len>0?'#8fe3ff':'#f4ffd0';const h=12*k+4;g2.beginPath();if(g2.roundRect)g2.roundRect(x,y-h/2,w,h,h/2);else g2.rect(x,y-h/2,w,h);g2.fill();g2.restore();}
 // 판정 글자·콤보
 const pn=root.performance.now();
 for(const e of run.events)if(e.kind==='miss')pop('miss',e.lane);run.events.length=0;
 pops=pops.filter(p=>pn-p.t<450);for(const p of pops){const a=1-(pn-p.t)/450;g2.globalAlpha=a;g2.fillStyle=COL[p.kind];g2.font='700 15px Gmarket,"Apple SD Gothic Neo",sans-serif';g2.fillText(NAME[p.kind],L.left+(p.lane+0.5)*L.lane,L.hitY-34-(1-a)*14);g2.globalAlpha=1;}
 if(run.combo>=5){g2.fillStyle='rgba(255,255,255,0.85)';g2.font='700 34px Gmarket,"Apple SD Gothic Neo",sans-serif';g2.fillText(String(run.combo),W/2,L.horizon+(L.hitY-L.horizon)*0.38);g2.font='700 14px Gmarket,"Apple SD Gothic Neo",sans-serif';g2.fillText('COMBO',W/2,L.horizon+(L.hitY-L.horizon)*0.38+26);}
 const c=run.counts,judged=c.perfect+c.great+c.good+c.miss;
 glow+=((judged?accuracy(c,judged)/100:0.3)*Math.min(1,run.combo/30+0.4)-glow)*0.05;
 const sc=run.story?run.score():scoreOf(c,total,prefs.level);if(sc!==shown){shown=sc;$('hud-score').textContent=sc.toLocaleString();}}

// ── 고정 문구 (한국어/영어) ──
function applyStatic(){const E=en();for(const n of doc.querySelectorAll('[data-en]')){if(!n.dataset.ko)n.dataset.ko=n.textContent;n.textContent=E?n.dataset.en:n.dataset.ko;}
 for(const n of doc.querySelectorAll('[data-en-label]')){if(!n.dataset.koLabel)n.dataset.koLabel=n.getAttribute('aria-label');n.setAttribute('aria-label',E?n.dataset.enLabel:n.dataset.koLabel);}
 for(const b of doc.querySelectorAll('[data-language-toggle]')){b.textContent=E?'한국어':'English';b.setAttribute('aria-label',E?'한국어로 바꾸기':'Switch to English');}
 doc.title=E?'Dokdo Rhythm · Dokdo Korea School':'독도 리듬 놀이 · 독도 코리아 스쿨';}
function relabel(){applyStatic();if(syncBox.open)syncIdle();renderSongs();renderOptions();}
for(const b of doc.querySelectorAll('[data-language-toggle]')){if(!root.DokdoLanguage){b.hidden=true;continue;}b.addEventListener('click',()=>root.DokdoLanguage.set(en()?'ko':'en'));}
doc.addEventListener('dokdo:language',relabel);
relabel();
return{get run(){return run;},get song(){return song;},songNow,start,pause,resume,finish};
}
return{MAX,MAXOF,LEVELS,WIN,WEIGHT,KEYS,SPEED,STORE,MASH,PARTS,judge,totalOf,accuracy,scoreOf,gradeOf,validChart,validStory,slideTo,syncOffset,cleanPrefs,cleanBest,cleanStory,keepStory,createStore,createRun,createStoryRun,boot};
});
