/* Dokdo curriculum v3 (explicitly authored). Old file name retained for client compatibility.
 * Question identity, concept mastery, age/reading path, and legacy game rank are separate.
 */
(function(r,f){const d=typeof module==='object'&&module.exports?require('./course-data.js'):r.DokdoCourseData;const a=f(d);if(typeof module==='object'&&module.exports)module.exports=a;else r.DokdoStarter=a;})(typeof globalThis!=='undefined'?globalThis:this,function(DATA){
'use strict';
if(!DATA||DATA.questions.length!==240)throw Error('The complete Dokdo course data is required.');
const VERSION=DATA.version;
const BANDS=[
{id:'u7',ko:'만 7세 이하 · 함께 읽기',en:'Age 7 and under · read together',track:'early',start:1,max:2},
{id:'8-9',ko:'만 8–9세',en:'Age 8–9',track:'early',start:1,max:2},
{id:'10-11',ko:'만 10–11세',en:'Age 10–11',track:'primary',start:1,max:2},
{id:'12-13',ko:'만 12–13세 · 초6~중2',en:'Age 12–13',track:'upper',start:2,max:3},
{id:'14-16',ko:'만 14–16세 · 중2~고2',en:'Age 14–16',track:'middle',start:2,max:4},
{id:'17-19',ko:'만 17–19세 · 고2~',en:'Age 17–19',track:'high',start:3,max:4},
{id:'20+',ko:'만 20세 이상',en:'Age 20 and over',track:'adult',start:3,max:4}];
const STAGES={ko:['','독도와 첫 만남','생명과 생활','기록 속 독도','자료로 설명하기'],en:['','Meet Dokdo','Life and living','Dokdo in records','Explain with evidence']};
const COG={ko:['','알아보기','이어보기','자료읽기','따져보기'],en:['','Recognise','Connect','Read evidence','Evaluate']};
const DIFFICULTY={ko:['','기초 확인','개념 연결','자료 활용','심화 연습'],en:['','Foundations','Connections','Using evidence','Extended practice']};
const ids=new Map(DATA.questions.map(q=>[q.id,q]));
const families=new Map();for(const q of DATA.questions){if(!families.has(q.familyId))families.set(q.familyId,[]);families.get(q.familyId).push(q);}
const band=id=>BANDS.find(b=>b.id===id);
const trackName=(p,l='ko')=>DATA.tracks[p.course?.track||band(p.ageBand)?.track||'early'][l];
const trackKeys=Object.keys(DATA.tracks);
/* 두 번째 바퀴: 초등 세 과정에서 열두 단원을 마치면, 같은 단원의 같은 개념을 그 과정에서
 * 아직 내지 않은 문제로 다시 만납니다. 새 문항을 만들지 않고 문항 번호도 그대로 씁니다.
 * 기록은 course.lap2(단원)와 course.stars(세 단원마다 섞어 풀기)에 따로 두어, 첫 바퀴의
 * course.completed와 승급 계산은 건드리지 않습니다. 값은 난이도 상한입니다. */
const LAP={early:2,primary:2,upper:3};
const LAP_KEY=/^(early|primary|upper):(1[0-2]|[1-9])$/,STAR_KEY=/^(early|primary|upper):[1-4]$/;
const dated=(map,key)=>map==null||typeof map==='object'&&!Array.isArray(map)&&Object.entries(map).every(([k,v])=>key.test(k)&&typeof v==='string'&&Number.isFinite(Date.parse(v)));
/* 독도 도전: 하 → 중 → 상 → 최상. 단추 하나로 차례로만 올라갑니다. 한 판은 다섯 문제이고, 넷을 처음에 맞히면 다음 단계입니다.
 * 하·중은 쉬운 문항을 실제로 많이 틀린 순서로 나눈 것(tools/content/miss-rank.json), 상·최상은 자료를 읽는 난이도 3·4입니다. */
const CLIMB={size:5,pass:4,names:{ko:['하','중','상','최상'],en:['Easy','Medium','Hard','Expert']}};
const MISSED=new Set([2,14,22,25,26,30,42,46,50,54,61,62,69,70,74,77,78,82,86,89,90,94,101,102,105,106,110,114,118,121,122,126,130,133,134,141,142,145,149,150,154,161,166,169,170,173,174,178,182,185,189,194,197,201,206,209,213,218,221,229].map(n=>n+920000));
const goodClimb=c=>c==null||typeof c==='object'&&!Array.isArray(c)&&['step','right','asked'].every(k=>Number.isSafeInteger(c[k])&&c[k]>=0)&&c.step<=4&&c.right<=c.asked&&(c.doneAt==null||typeof c.doneAt==='string'&&Number.isFinite(Date.parse(c.doneAt)));
function emptyCourse(track){return {version:2,track,unit:DATA.tracks[track].startUnit,completed:{}};}
function migrateProfile(p){
 if(!p)return p;
 if(!p.course)p.course=emptyCourse(p.easy?'early':band(p.ageBand)?.track||'early');
 return p;
}
function profile(ageBand,easy=false,previous=null){
 const b=band(ageBand);if(!b)throw Error('Select a school/age band first.');
 const p={...(previous||{}),version:1,ageBand,easy:!!easy,stage:Math.max(previous?.stage||1,b.start),readingMax:easy?1:b.max,completed:{...(previous?.completed||{})},placement:previous?.placement||null};
 const track=easy?'early':b.track;
 p.course=previous?.course?JSON.parse(JSON.stringify(previous.course)):emptyCourse(track);
 if(p.course.track!==track){p.course.track=track;p.course.unit=DATA.tracks[track].startUnit;}
 return p;
}
function valid(p){
 if(!p||!band(p.ageBand)||!Number.isInteger(p.stage)||p.stage<1||p.stage>4)return false;
 const c=p.course;if(c==null)return true;
 if(c.version!==2||!DATA.tracks[c.track]||!Number.isInteger(c.unit)||c.unit<1||c.unit>12||!c.completed||typeof c.completed!=='object'||Array.isArray(c.completed)||!dated(c.lap2,LAP_KEY)||!dated(c.stars,STAR_KEY)||!goodClimb(c.climb))return false;
 return Object.entries(c.completed).every(([k,v])=>/^(early|primary|upper|middle|high|adult):(1[0-2]|[1-9])$/.test(k)&&typeof v==='string'&&Number.isFinite(Date.parse(v)));
}
function ensureProfile(p){migrateProfile(p);if(!valid(p))throw Error('Invalid course profile.');return p;}
function translated(q,lang='ko'){
 const t=q[lang]||q.ko;return {id:q.id,unit:q.unit,stage:q.stage,difficulty:q.difficulty,cognitive:q.cognitive,conceptId:q.conceptId,familyId:q.familyId,group:q.familyId,q:t.q,choices:t.choices.slice(),choiceIds:q.choiceIds.slice(),answer:q.answer,explain:t.explain,fact:t.fact,wrong:t.wrong.slice(),material:t.material,context:t.context,scope:t.scope,goal:t.goal,topic:t.topic,requiresMaterial:q.requiresMaterial,source:DATA.sources[q.sourceIds[0]],sources:q.sourceIds.map(k=>DATA.sources[k]),curriculum:true,pilot:false};
}
function getQuestion(id,lang='ko'){const q=ids.get(+id);if(!q)throw Error('Question is not in the active Dokdo curriculum.');return translated(q,lang);}
function isActive(id){return ids.has(+id);}
function pool(stage,lang='ko',p=null){return DATA.questions.filter(q=>q.stage===stage&&(!p||DATA.tracks[ensureProfile(p).course.track].questionIds.includes(q.id))).map(q=>translated(q,lang));}
function shuffled(a,rng=Math.random){a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
function unitInfo(n){return DATA.units.find(x=>x.id===+n);}
function unitQuestions(p,n=p.course?.unit,lang='ko'){
 const c=ensureProfile(p).course,t=DATA.tracks[c.track];n=n||c.unit;
 return t.questionIds.map(id=>ids.get(id)).filter(q=>q.unit===n).map(q=>translated(q,lang));
}
function trackDone(c,track=c.track){return DATA.units.every(u=>c.completed[track+':'+u.id]);}
/* 다른 초등 과정에서 이미 마친 단원의 문제는 뒤로 미룹니다. 그 기록은 이 바퀴를 도는 동안
 * 바뀌지 않으므로, 틀려서 같은 단원을 다시 해도 같은 다섯 문제가 나옵니다. */
function lapQuestions(p,n=p.course?.unit,lang='ko'){
 const c=ensureProfile(p).course,max=LAP[c.track];if(!max)return [];
 const met=new Set();
 for(const k of Object.keys(LAP))if(k!==c.track){
  if(c.completed[k+':'+n])for(const id of DATA.tracks[k].questionIds)met.add(id);
  // 다른 과정에서 두 번째 바퀴까지 돈 단원은 쉬운 두 문제를 모두 만난 것입니다.
  if(c.lap2?.[k+':'+n])for(const q of DATA.questions)if(q.unit===+n&&q.difficulty<=2)met.add(q.id);
 }
 const own=new Set(DATA.tracks[c.track].questionIds);
 return unitInfo(n).families.map(f=>{
  const fresh=families.get(f).filter(q=>!own.has(q.id)&&q.difficulty<=max).sort((a,b)=>a.difficulty-b.difficulty);
  return fresh.find(q=>!met.has(q.id))||fresh[0];
 }).map(q=>translated(q,lang));
}
function lapState(p){
 const c=ensureProfile(p).course,open=!!LAP[c.track]&&trackDone(c),keys=Object.keys(c.lap2||{}).filter(k=>k.startsWith(c.track+':'));
 const stars=Object.keys(c.stars||{}).filter(k=>k.startsWith(c.track+':')).length;
 return {open,count:keys.length,total:12,done:open&&keys.length===12,stars,starReady:open&&stars<Math.floor(keys.length/3)};
}
/* 세 단원마다 한 번, 그 세 단원의 문제를 섞어 다섯 개를 냅니다. */
function starLesson(p,lang='ko',rng=Math.random){
 const l=lapState(p);if(!l.starReady)return [];const c=p.course;
 const units=Object.entries(c.lap2).filter(([k])=>k.startsWith(c.track+':')).map(([k,at])=>[+k.split(':')[1],at]).sort((a,b)=>a[1].localeCompare(b[1])||a[0]-b[0]).map(x=>x[0]).slice(l.stars*3,l.stars*3+3);
 const sets=units.map(u=>shuffled(lapQuestions(p,u,lang),rng));
 return shuffled([...sets.map(s=>s[0]),...shuffled(sets.flatMap(s=>s.slice(1)),rng).slice(0,2)],rng);
}
function completeStar(p,now=Date.now()){
 const l=lapState(p);if(!l.starReady)return false;
 (p.course.stars||(p.course.stars={}))[p.course.track+':'+(l.stars+1)]=new Date(now).toISOString();return true;
}
/* 이번 수업이 두 번째 바퀴의 다섯 문제였으면 그 단원을 적고 다음 단원으로 넘깁니다. */
function completeLap(p,unit,ids,now=Date.now()){
 const c=ensureProfile(p).course;if(!lapState(p).open)return false;
 const lap=c.lap2||{},key=c.track+':'+unit,first=!lap[key]&&lapQuestions(p,unit).every(q=>ids.includes(q.id));
 if(first){lap[key]=new Date(now).toISOString();c.lap2=lap;}
 let next=unit%12+1;for(let step=1;step<=12;step++){const u=(unit-1+step)%12+1;if(!lap[c.track+':'+u]){next=u;break;}}
 c.unit=next;return first;
}
function climbState(p){
 const c=p&&ensureProfile(p).course.climb||{step:0,right:0,asked:0},done=c.step>=4,at=Math.min(3,c.step);
 return {step:c.step,at,done,right:c.right,asked:c.asked,rate:c.asked?Math.round(100*c.right/c.asked):0,name:{ko:CLIMB.names.ko[at],en:CLIMB.names.en[at]}};
}
function climbPool(at){return DATA.questions.filter(q=>at===0?q.difficulty<=2&&!MISSED.has(q.id):at===1?MISSED.has(q.id):q.difficulty===at+1);}
/* 아직 못 맞힌 문제부터, 서로 다른 개념으로 다섯 개를 냅니다. */
function climbLesson(p,records={},lang='ko',rng=Math.random){
 const pool=shuffled(climbPool(climbState(p).at),rng).sort((a,b)=>(records[a.id]?.cor>0)-(records[b.id]?.cor>0)),used=new Set(),out=[];
 for(const q of pool)if(out.length<CLIMB.size&&!used.has(q.familyId)){used.add(q.familyId);out.push(translated(q,lang));}
 return shuffled(out,rng);
}
/* 정답률은 도전에서 처음 고른 답만, 중간에 나간 판까지 모두 셉니다. 최상을 통과하면 그때 값으로 굳습니다. */
function climbAnswer(p,ok){
 const c=ensureProfile(p).course,x=c.climb||(c.climb={step:0,right:0,asked:0});if(x.step>=4)return;
 x.asked++;if(ok)x.right++;
}
function climbFinish(p,first,now=Date.now()){
 const c=ensureProfile(p).course,x=c.climb;if(!x||x.step>=4||!(first>=CLIMB.pass&&first<=CLIMB.size))return false;
 x.step++;if(x.step===4)x.doneAt=new Date(now).toISOString();return true;
}
function groupRecords(records,family){return (families.get(family)||[]).map(q=>({id:q.id,q,r:records[q.id]})).filter(x=>x.r);}
function groupMastery(records,family){
 const rows=groupRecords(records,family),days=new Set();for(const {r} of rows)for(const d of r.courseIndependentDays||[])days.add(d);
 return {known:rows.some(x=>x.r.courseLearned||x.r.cor>0),days:[...days].sort(),mastered:days.size>=2};
}
function lesson(p,records={},lang='ko',n=5,rng=Math.random,mode='daily',now=Date.now()){
 ensureProfile(p);
 // A unit is a fixed set of five concepts, but presenting them in data order
// every time made a repeated unit feel like the same lesson replayed.
 if(mode==='star')return starLesson(p,lang,rng);
 if(mode==='climb')return climbLesson(p,records,lang,rng);
 if(mode!=='review'){
  const first=unitQuestions(p,p.course.unit,lang);
  if(!lapState(p).open)return shuffled(first,rng).slice(0,n);
  const second=lapQuestions(p,p.course.unit,lang);
  if(!p.course.lap2?.[p.course.track+':'+p.course.unit])return shuffled(second,rng).slice(0,n);
  // 두 바퀴를 다 돈 단원은 개념마다 두 문제 가운데 하나를 골라, 다섯 문제가 늘 같지 않게 합니다.
  return shuffled(second.map(q=>rng()<.5?q:first.find(x=>x.familyId===q.familyId)),rng).slice(0,n);
 }
 const selected=DATA.tracks[p.course.track].questionIds.map(id=>ids.get(id));
 const rows=selected.map(q=>({q,rs:groupRecords(records,q.familyId)})).filter(x=>x.rs.some(y=>y.r.courseLearned||y.r.cor>0));
 rows.sort((a,b)=>{
  const due=x=>x.rs.map(y=>y.r.due||'9999').sort()[0];return due(a).localeCompare(due(b))||a.q.id-b.q.id;
 });
 return rows.slice(0,n).map(x=>translated(x.q,lang));
}
function createPlacement(p){
 ensureProfile(p);const track=p.course.track,b=band(p.ageBand),level=p.easy?1:b.start;
 const plans={early:[1,2,4,6,3],primary:[2,1,3,6,4],upper:[3,2,7,4,8],middle:[2,4,6,8,11],high:[2,3,7,8,9],adult:[2,6,8,9,11]};
 return {track,stage:level,min:p.easy?1:['middle','high','adult'].includes(track)?2:1,max:p.easy?2:b.max,streak:0,used:[],answers:[],total:5,unitPlan:plans[track]};
}
function pickPlacement(session,lang='ko',rng=Math.random){
 const i=session.answers.length;if(i>=5)throw Error('Placement is complete.');const unit=session.unitPlan[i];
 const candidates=DATA.questions.filter(q=>q.unit===unit&&q.difficulty===session.stage&&!session.used.some(id=>ids.get(id)?.familyId===q.familyId));
 if(!candidates.length)throw Error('No eligible Dokdo placement question. No legacy fallback.');
 const q=candidates[Math.min(candidates.length-1,Math.floor(rng()*candidates.length))];session.used.push(q.id);return translated(q,lang);
}
function recordPlacement(session,item,correct,skipped=false){
 if(!isActive(item.id)||session.answers.some(a=>a.id===item.id))return false;
 session.answers.push({id:item.id,stage:item.difficulty,unit:item.unit,correct:!!correct,skipped:!!skipped});
 if(!correct){session.stage=Math.max(session.min,session.stage-1);session.streak=0;}
 else if(++session.streak>=2){session.stage=Math.min(session.max,session.stage+1);session.streak=0;}
 return true;
}
function recommend(session){const correct=session.answers.filter(a=>a.correct);return Math.max(session.min,Math.min(session.max,correct.length?Math.round(correct.reduce((n,a)=>n+a.stage,0)/correct.length):session.min));}
function recommendUnit(session){return session.answers.find(a=>!a.correct)?.unit||DATA.tracks[session.track].startUnit;}
function courseEvidence(p,records,today){
 ensureProfile(p);const groups=DATA.tracks[p.course.track].questionIds.map(id=>ids.get(id).familyId);
 const count=groups.filter(g=>groupMastery(records,g).mastered).length;
 const completed=Object.keys(p.course.completed).filter(k=>k.startsWith(p.course.track+':')).length;
 return {count,concepts:count,total:groups.length,completed,ready:completed===12&&count>=12};
}
function completeUnit(p,unit,now=Date.now()){
 ensureProfile(p);if(!unitInfo(unit))throw Error('Unknown unit.');const key=p.course.track+':'+unit,first=!p.course.completed[key];
 p.course.completed[key]=p.course.completed[key]||new Date(now).toISOString();
 // 아직 마치지 않은 단원을 먼저 찾습니다.
 let next=null;for(let step=1;step<=12;step++){const u=(unit-1+step)%12+1;if(!p.course.completed[p.course.track+':'+u]){next=u;break;}}
 // 열두 단원을 모두 마친 사람은 예전에 이 자리에서 제자리에 묶였습니다. 다음
 // 단원이 없다고 같은 단원을 계속 돌려주면, 매번 똑같은 다섯 문제만 나오고
 // 앱 안에서 빠져나갈 길이 없었습니다. 다 마쳤으면 다음 단원으로 돌립니다.
 if(next===null)next=unit%12+1;
 p.course.unit=next;return first;
}
function advanceTrack(p,records){
 ensureProfile(p);if(!courseEvidence(p,records).ready)return false;const i=trackKeys.indexOf(p.course.track);if(i>=trackKeys.length-1)return false;
 p.course.track=trackKeys[i+1];p.course.unit=DATA.tracks[p.course.track].startUnit;return true;
}
return {DATA,VERSION,BANDS,STAGES,COG,DIFFICULTY,band,profile,valid,migrateProfile,ensureProfile,trackName,getQuestion,isActive,pool,unitInfo,unitQuestions,lapQuestions,lapState,completeLap,completeStar,CLIMB,climbState,climbPool,climbAnswer,climbFinish,groupRecords,groupMastery,lesson,createPlacement,pickPlacement,recordPlacement,recommend,recommendUnit,courseEvidence,completeUnit,advanceTrack,shuffled};
});