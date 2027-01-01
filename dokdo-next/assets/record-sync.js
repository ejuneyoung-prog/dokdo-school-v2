/* 로그인한 사람의 배움·어드벤처 섬 기록을 계정에 저절로 담고, 다른 기기에서 저절로 이어 줍니다.
 * privateRecordsEnabled가 true일 때만 record-sync-boot.js가 불러옵니다. 규칙은 docs/PERSONAL-RECORDS.ko.md 참고.
 *
 * 지키는 것
 * - 이 기기의 기록이 누구 것인지 모르면 계정에 담지 않고 한 번만 묻습니다(공용 기기에서 남의 기록이 섞이지 않게).
 * - 다른 사람의 기록이나 저장되지 않은 기록은 지우지 않고 따로 둡니다.
 * - 마지막으로 맞춘 기록(기준본)과 견주어 어느 쪽이 새로 바뀐 것인지 가립니다. 그래야 쓴 초대권이 되돌아오거나 끝낸 놀이가 되살아나지 않습니다.
 * - 합친 기록의 성취가 어느 한쪽보다 줄어들면 아무것도 쓰지 않습니다. */
(function(root,factory){
 const node=typeof module==='object'&&module.exports;
 const api=factory(node?require('./app-model.js'):root.DokdoAppModel,node?require('./games-core.js'):root.DokdoGames,node?require('./personal-records.js'):root.DokdoRecords);
 if(node)module.exports=api;else root.DokdoRecordSync=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(M,G,R){
'use strict';
const LINK='dokdo-account-link-v1',BASE='dokdo-account-base-v1',ASIDE='dokdo-private-aside-v1',DEVICE='dokdo-account-device-v1',ANSWER='dokdo-account-answer-v1',LOCK='dokdo-account-sync',BUSY='dokdo-page-busy',ASIDE_LIMIT=20,ASIDE_SIZE=2500000;
const EMPTY={version:1,school:null,game:null},DAY=86400000,C=M.Core;
const clone=x=>JSON.parse(JSON.stringify(x)),union=(a,b)=>Array.from(new Set([...(a||[]),...(b||[])])),max=(a,b)=>Math.max(a||0,b||0),equal=(a,b)=>R.encode(a??null)===R.encode(b??null);
/* 같은지 비교할 때만 쓰는 짧은 지문입니다. 암호가 아닙니다. */
function print(value){
 const text=R.encode(value);let a=0xdeadbeef,b=0x41c6ce57,c=0x9e3779b9;
 for(let i=0;i<text.length;i++){const n=text.charCodeAt(i);a=Math.imul(a^n,2654435761);b=Math.imul(b^n,1597334677);c=Math.imul(c^n,2246822507)^(c>>>13);}
 return [a,b,c].map(x=>(x>>>0).toString(16).padStart(8,'0')).join('')+'-'+text.length;
}
/* 바다 그림이 흐른 시간은 화면을 열어 두기만 해도 바뀌므로 견주지 않습니다. */
function digest(snapshot){const s=snapshot.school;return print(s?.scene?{...snapshot,school:{...s,scene:{...s.scene,timeSec:0}}}:snapshot);}
/* 누가 무엇을 이루었는지만 본 지문입니다. 날짜가 넘어가거나 화면만 열어 본 것은 '누군가 더 쓴 기록'으로 치지 않습니다. */
function essence({school:s,game:g}){
 const p=s?.learningProfile,o=g?.growth;
 return print([s?[s.name,s.nick,s.xp,s.gcHit,s.gcSummons,s.m,s.passed,s.badgesEver,s.visual?.unlocks,p&&[p.stage,p.completed,p.course?.completed,...(p.course?.lap2?[p.course.lap2,p.course.stars||null]:[]),...(p.course?.climb?[p.course.climb]:[])]]:0,g?[g.xp,g.sequence,g.best,o&&[o.cleared,o.cleanup,o.seals,o.runnerScore]]:0].flat().map(x=>x??null));
}
function readLink(storage){
 try{const v=JSON.parse(storage.getItem(LINK));return v&&v.version===1&&typeof v.uid==='string'&&v.uid&&Number.isSafeInteger(v.revision)&&v.revision>=0&&typeof v.hash==='string'?v:null;}catch(e){return null;}
}
function readAside(storage){
 const raw=storage.getItem(ASIDE);if(raw===null)return[];
 const list=JSON.parse(raw);if(!Array.isArray(list))throw Error('ASIDE_INVALID');return list;
}
function hasContent(snapshot){
 const s=snapshot.school,g=snapshot.game;
 return !!(s&&(s.name||s.nick||s.xp>0||Object.values(s.m||{}).some(r=>r&&(r.att>0||r.cor>0||r.courseLearned)))||g&&(g.xp>0||g.sequence>0||g.active||g.best.blocks>0||g.best.runner>0));
}
/* a가 b의 성취를 모두 담고 있는지 봅니다. 쓰면 줄어드는 초대권, 끊기면 0이 되는 연속일, 이름과 꾸밈은 성취가 아니라서 보지 않습니다. */
const COUNTS=['cor','att','seen','earned','lightBest'],GROWS=['cleared','cleanup','seals','quizFlowers','runnerScore'],BESTS=['blocks','runner','rounds'],DAILY=60;
const least=(a,b,keys)=>keys.every(k=>(a?.[k]||0)>=(b?.[k]||0)),holds=(a,b)=>(b||[]).every(x=>(a||[]).includes(x)),owns=(a,b)=>Object.keys(b||{}).every(k=>a?.[k]);
const journey=s=>(s.visual?.journey?.legacy||0)+(s.visual?.journey?.earned||0);
/* 두 기기의 도전 가운데 더 높이 오른 쪽을 고릅니다. 같은 단계면 더 많이 푼 쪽, 그것도 같으면 앞쪽입니다. 섞어서 더하지 않습니다. */
const higher=(x,y)=>!y?x:!x?y:y.step>x.step||y.step===x.step&&y.asked>x.asked?y:x;
function coversSchool(a,b){
 const w=a.weekly,v=b.weekly;
 return least(a,b,['xp','best'])&&['passed','badgesEver'].every(k=>holds(a[k],b[k]))&&owns(a.visual.unlocks,b.visual.unlocks)&&journey(a)>=journey(b)
  &&owns(a.learningProfile?.completed,b.learningProfile?.completed)&&higher(a.learningProfile?.course?.climb,b.learningProfile?.course?.climb)===(a.learningProfile?.course?.climb)&&['completed','lap2','stars'].every(k=>owns(a.learningProfile?.course?.[k],b.learningProfile?.course?.[k]))&&(a.learningProfile?.stage||0)>=(b.learningProfile?.stage||0)
  &&w.key>=v.key&&(w.key>v.key||least(w,v,['correct','eligible'])&&owns(w.credits,v.credits))
  &&Object.entries(b.m).every(([id,r])=>{const n=a.m[id];return !!n&&least(n,r,COUNTS)&&(!r.courseLearned||!!n.courseLearned)&&holds(n.courseIndependentDays,r.courseIndependentDays)&&holds(n.pilotIndependentDays,r.pilotIndependentDays);});
}
function coversGame(first,second,now){
 const a=G.roll(clone(first),now),b=G.roll(clone(second),now),today=k=>a[k].length>=DAILY||holds(a[k],b[k]);
 return a.xp>=b.xp&&least(a.best,b.best,BESTS)&&least(a.growth,b.growth,GROWS)&&holds(a.growth.legacy,b.growth.legacy)&&holds(a.growth.gardenLegacy,b.growth.gardenLegacy)
  &&a.day>=b.day&&least(a,b,['used','bonus'])&&today('answered')&&today('credited');
}
/* 기준본에서 한쪽만 바뀌었으면 바뀐 쪽을, 둘 다 바뀌었거나 기준본이 없으면 앞쪽(a)을 고릅니다. */
const pick=(base,a,b,k)=>base&&equal(a?.[k],base[k])?b?.[k]:a?.[k];
function choose(out,base,a,b,keys){for(const k of keys){const v=pick(base,a,b,k);if(v===undefined)delete out[k];else out[k]=clone(v);}}
/* 쓰면 줄고 얻으면 느는 수입니다. 두 기기가 기준본 뒤에 얻고 쓴 것을 모두 셉니다. */
const tally=(base,a,b,k)=>Math.max(0,(a[k]||0)+(b[k]||0)-(base[k]||0));
function mergeWeekly(a,b){
 const periods=new Map(),latest=[a.key,b.key].sort().pop();
 for(const w of [a,b])for(const p of [...(w.history||[]),w]){const old=periods.get(p.key);periods.set(p.key,{key:p.key,correct:max(old?.correct,p.correct),eligible:max(old?.eligible,p.eligible)});}
 const top=a.key===latest?a:b,other=top===a?b:a,now=periods.get(latest);periods.delete(latest);
 const kept=new Map([...(b.history||[]),...(a.history||[])].map(p=>[p.key,p]));
 return {...clone(top),...now,credits:{...(other.key===latest?other.credits:{}),...top.credits},history:[...periods.values()].map(p=>({...(kept.get(p.key)||{}),...p})).sort((x,y)=>x.key<y.key?-1:1)};
}
/* 연속일은 숫자만 보면 안 되고 '언제까지 이어졌는지'와 함께 봐야 합니다. 두 기기의 날들이 맞닿아 있으면 이어 붙입니다. */
function mergeStreak(out,a,b){
 const [last,before]=(a.lastDay||'')>(b.lastDay||'')||a.lastDay===b.lastDay&&(a.streak||0)>=(b.streak||0)?[a,b]:[b,a];
 out.lastDay=last.lastDay||'';out.streak=last.streak||0;
 for(const k of ['shelter','sheltered'])if(last[k]===undefined)delete out[k];else out[k]=last[k];
 if(!last.lastDay||!before.lastDay||!last.streak||!before.streak)return;
 const at=d=>Math.round(Date.parse(d+'T00:00:00Z')/DAY),end=at(last.lastDay),start=end-last.streak+1;
 if(at(before.lastDay)>=start-1)out.streak=Math.max(last.streak,end-Math.min(start,at(before.lastDay)-before.streak+1)+1);
}
const CHOICES=['name','nick','flag','school','schoolCat','introDay','introOff','grade','run','started','recent','recentG','seaDensity','gangchiVisits'],LOOKS=['language','reduceMotion','birdsEnabled','birdVisit','event','geometry'];
function mergeSchool(a,b,base,now){
 const out=M.mergeStates(a,M.backupText(b,b.visual.language,now),now);
 for(const[id,r]of Object.entries(base?.m||{}))if(a.m[id]&&b.m[id]){if(equal(a.m[id],r))out.m[id]=clone(b.m[id]);else if(equal(b.m[id],r))out.m[id]=clone(a.m[id]);}
 choose(out,base,a,b,CHOICES);choose(out.visual,base?.visual,a.visual,b.visual,LOOKS);
 if(!out.name)out.name=a.name||b.name||'';if(!out.school){out.school=a.school||b.school||'';out.schoolCat=(a.school?a:b).schoolCat||'';}
 // 기준본이 없으면 초대를 더 많이 쓴 쪽의 남은 초대권을 따릅니다. 쓴 것을 되돌려 주지 않습니다.
 const summons=(a.gcSummons||0)-(b.gcSummons||0);
 out.gcSummons=base?tally(base,a,b,'gcSummons'):max(a.gcSummons,b.gcSummons);
 out.gcHit=base?tally(base,a,b,'gcHit'):summons?(summons>0?a:b).gcHit||0:max(a.gcHit,b.gcHit);
 if(base){const j=out.visual.journey,old=base.visual.journey;j.earned=Math.max(j.earned,tally(old,a.visual.journey,b.visual.journey,'earned'));j.inviteRemainder=pick(old,a.visual.journey,b.visual.journey,'inviteRemainder');}
 mergeStreak(out,a,b);
 out.xp=Math.max(out.xp||0,a.xp||0,b.xp||0);out.weekly=mergeWeekly(a.weekly,b.weekly);
 const profile=pick(base,a,b,'learningProfile'),stage=max(a.learningProfile?.stage,b.learningProfile?.stage);
 if(base&&profile&&!equal(a.learningProfile,b.learningProfile)&&(equal(a.learningProfile,base.learningProfile)||equal(b.learningProfile,base.learningProfile))&&(profile.stage||0)>=stage)out.learningProfile=clone(profile);
 const p=out.learningProfile,both=pickMap=>Object.assign({},pickMap(b),pickMap(a));
 if(p){p.completed=Object.assign(both(s=>s.learningProfile?.completed),p.completed);if(p.course){p.course.completed=Object.assign(both(s=>s.learningProfile?.course?.completed),p.course.completed);for(const k of ['lap2','stars']){const all=Object.assign(both(s=>s.learningProfile?.course?.[k]),p.course[k]);if(Object.keys(all).length)p.course[k]=all;}const top=higher(a.learningProfile?.course?.climb,b.learningProfile?.course?.climb);if(top){p.course.climb=clone(top);if([a,b].some(s=>s.learningProfile?.course?.climb?.sent))p.course.climb.sent=true;}}}
 out.seenLevel=max(a.seenLevel,b.seenLevel);out.topReported=!!(a.topReported||b.topReported);
 return out;
}
/* 한 기기에서 끝낸 놀이가 다른 기기의 '하던 놀이'로 되살아나면 보상을 두 번 받게 됩니다. */
function mergeActive(a,b,base){
 const x=a.active,y=b.active,was=base?.active?.id,number=id=>Number(id.split('-').pop())||0;
 if(x&&y){
  if(x.id===y.id&&x.kind===y.kind)return (y.revision||0)>(x.revision||0)?y:x;
  if(was)return x.id===was?y:x;
  return b.sequence>a.sequence?y:x;
 }
 const one=x||y,other=x?b:a;if(!one)return null;
 return (base?was===one.id:other.sequence>=number(one.id))?null:one;
}
function mergeGame(first,second,old,now){
 const [a,b,base]=[first,second,old].map(g=>g?G.roll(clone(g),now):null),out=clone(a),sameDay=!!base&&base.day===a.day&&base.day===b.day,extra=(x,y)=>x.bonus+y.credited.filter(f=>!x.credited.includes(f)).length;
 out.day=a.day>=b.day?a.day:b.day;out.used=sameDay?Math.max(a.used,b.used,tally(base,a,b,'used')):max(a.used,b.used);out.bonus=Math.min(DAILY,Math.max(a.bonus,b.bonus,extra(a,b),extra(b,a)));
 for(const k of ['answered','credited'])out[k]=union(a[k],b[k]).slice(0,DAILY);
 out.xp=max(a.xp,b.xp);out.sequence=max(a.sequence,b.sequence);
 for(const k of BESTS)out.best[k]=max(a.best[k],b.best[k]);
 for(const k of GROWS)out.growth[k]=max(a.growth[k],b.growth[k]);
 for(const k of ['legacy','gardenLegacy'])out.growth[k]=union(a.growth[k],b.growth[k]);
 out.equipped=clone(pick(base,a,b,'equipped'));out.active=clone(mergeActive(a,b,base));return out;
}
/* 두 기록을 합칩니다. base는 두 기록이 갈라지기 전에 마지막으로 맞춘 기록이고, 모르면 비워 둡니다.
 * 앞쪽(first)이 이 기기입니다. 성취를 하나라도 담지 못하면 멈춥니다. */
function reconcile(first,second,now=Date.now(),base=null){
 const a=R.validate(first),b=R.validate(second),o=base?R.validate(base):EMPTY;
 const join=(x,y,old,covers,merge)=>{
  if(!x||!y)return x||y;if(!old&&equal(x,y))return x;
  if(old&&equal(y,old)&&covers(x,y,now))return x;if(old&&equal(x,old)&&covers(y,x,now))return y;
  const out=merge(x,y,old,now);if(!covers(out,x,now)||!covers(out,y,now))throw Error('RECORD_CONFLICT');return out;
 };
 try{return R.validate({version:1,school:join(a.school,b.school,o.school,coversSchool,mergeSchool),game:join(a.game,b.game,o.game,coversGame,mergeGame)});}catch(e){throw Error('RECORD_CONFLICT');}
}
/* a가 b에서 이어진 기록인지 봅니다. 초기화했거나 옛 백업으로 바꾼 기록이면 아닙니다. */
function covers(a,b,now){return(!b.school||!!a.school&&coversSchool(a.school,b.school,now))&&(!b.game||!!a.game&&coversGame(a.game,b.game,now));}
/* 시계가 앞선 기기가 올린 날짜를 바로잡습니다. 서버가 저장한 때보다 하루 넘게 뒤인 날짜는 있을 수 없으므로, 저장한 날로 고칩니다.
 * 그대로 두면 다른 기기까지 도전권과 연속일이 며칠씩 멈춥니다. */
function settle(snapshot,savedAt){
 const time=Date.parse(savedAt);if(!Number.isFinite(time))return snapshot;
 const today=C.dayKey(time),edge=C.addDays(today,1),out=clone(snapshot),s=out.school,late=d=>typeof d==='string'&&d>edge,fix=(o,k)=>{if(late(o[k]))o[k]=today;};
 if(out.game)fix(out.game,'day');
 if(s){
  fix(s,'lastDay');fix(s,'introDay');
  const w=s.weekly,week=C.weekKey(time),far=C.weekKey(time+DAY);
  if(w.key>far||(w.history||[]).some(p=>p.key>far)){const past=(w.history||[]).filter(p=>p.key<=far),now=w.key<=far?w:{...w,...(past.length&&past[past.length-1].key===week?past.pop():{key:week,correct:0,eligible:0}),credits:{}};s.weekly={...now,history:past};}
  for(const r of Object.values(s.m)){
   if(late(r.lastAdvancedDay)&&r.due)r.due=C.addDays(r.due,Math.round((Date.parse(today)-Date.parse(r.lastAdvancedDay))/DAY));
   for(const k of ['lastAdvancedDay','courseRewardDay','courseFirstDay'])fix(r,k);
   for(const k of ['courseIndependentDays','pilotIndependentDays'])if((r[k]||[]).some(late))r[k]=union(r[k].map(d=>late(d)?today:d));
   if(Date.parse(r.lastAnsweredAt)>time+DAY)r.lastAnsweredAt=new Date(time).toISOString();
  }
 }
 return R.validate(out);
}
/* cloud()는 서버가 확인한 사용자에게 묶인 {uid, read(), revision(), save(expected,snapshot)}를 돌려줍니다.
 * uid가 달라지면 그 회차를 버립니다. */
function createSync({storage,locks,cloud,isChild=()=>false,idle=()=>true,now=()=>Date.now(),onState=()=>{}}){
 let state={status:'starting'},cache=null,synced=null,stopped=false,touched=false; // touched: 이 기기의 기록을 바꿨는데 아직 화면에 알리지 않았습니다.
 const set=next=>{if(touched)next={...next,wrote:true};state=next;if(!stopped)onState(next);return next;};
 const raws=()=>storage.getItem(M.KEY)+'\n'+storage.getItem(G.KEY),stamp=()=>new Date(now()).toISOString(),newId=()=>now().toString(36)+Math.random().toString(36).slice(2,8);
 const exclusive=run=>locks.request(LOCK,run);
 function put(key,value){if(value===null)storage.removeItem(key);else storage.setItem(key,value);if(storage.getItem(key)!==value)throw Error('WRITE_FAILED');}
 const linkText=link=>link&&JSON.stringify({version:1,at:stamp(),...link}),asideText=list=>list.length?JSON.stringify(list):null;
 /* 기록, 주인, 기준본, 따로 둔 기록을 한 번에 바꿉니다. 따로따로 쓰면 그 사이에 창이 꺼졌을 때 남의 기록으로 잘못 적힙니다.
  * 하나라도 쓰지 못하면 모두 되돌립니다. */
 function commit(changes){
  const old=Object.keys(changes).map(k=>[k,storage.getItem(k)]);
  try{for(const[k,v]of Object.entries(changes))put(k,v);}catch(e){for(const[k,v]of old)try{put(k,v);}catch(x){}throw e;}
 }
 const record=(link,base)=>({[LINK]:linkText(link),[BASE]:base&&JSON.stringify(base)});
 /* 어느 창에서든 수업이나 놀이를 하고 있으면(BUSY) 기다립니다. 로그아웃(force)은 기다리지 않습니다. */
 function writeDevice(before,{schoolRaw,gameRaw},changes,force=false){
  const write=()=>locks.request(M.KEY+'-write',()=>locks.request(G.KEY,()=>{
   if(storage.getItem(M.KEY)!==before.schoolRaw||storage.getItem(G.KEY)!==before.gameRaw||!force&&!idle())throw Error('DEVICE_BUSY');
   put(R.BACKUP,JSON.stringify({version:1,at:stamp(),schoolRaw:before.schoolRaw,gameRaw:before.gameRaw}));
   commit({[M.KEY]:schoolRaw,[G.KEY]:gameRaw,...changes});
   if(!force)touched=true;
   try{storage.setItem(DEVICE,JSON.stringify({id:newId(),force}));}catch(e){} // 다른 창에 새로 읽으라고 알립니다.
  }));
  return force?write():locks.request(BUSY,{ifAvailable:true},lock=>{if(!lock)throw Error('DEVICE_BUSY');return write();});
 }
 const parse=e=>R.validate({version:1,school:e.schoolRaw===null?null:JSON.parse(e.schoolRaw),game:e.gameRaw===null?null:JSON.parse(e.gameRaw)});
 function readBase(link){try{const base=JSON.parse(storage.getItem(BASE));return base&&link?.hash&&digest(base)===link.hash?base:null;}catch(e){return null;}}
 /* 올리다 끊겨 도착했는지 모르는 기록이 있으면 기준본을 믿지 않습니다. */
 const sureBase=link=>link?.pending?.length?null:readBase(link);
 /* 따로 둘 자리가 차면 본인 것이 아니라고 답한 것부터, 그다음은 오래된 것부터 비웁니다. 자리가 없다고 멈추면 앞사람 기록이 화면에 남습니다. */
 function keep(list,entry,home,uid=null){
  const out=[...list,{id:newId(),at:stamp(),...entry}],spare=e=>e!==out[out.length-1]&&e.id!==home&&!(uid&&(e.uid===uid||e.from===uid)); // 지금 로그인하는 사람의 것도 남깁니다.
  while(out.length>ASIDE_LIMIT||JSON.stringify(out).length>ASIDE_SIZE){let i=out.findIndex(e=>spare(e)&&!e.uid&&!e.from);if(i<0)i=out.findIndex(spare);if(i<0)break;out.splice(i,1);}
  return out;
 }
 /* 다른 창의 수업이 끝나기를 기다리는 동안 답을 기억합니다. 그사이 기록이 바뀌면 다시 묻습니다. */
 function remembered(uid,mark){try{const v=JSON.parse(storage.getItem(ANSWER));return v?.uid===uid&&v.mark===mark?v.answer:undefined;}catch(e){return undefined;}}
 function toRaw(snapshot,local){
  const school=snapshot.school?clone(snapshot.school):null;
  // 복구 번호는 계정에 올리지 않으므로 이 기기의 값을 그대로 둡니다.
  if(school&&local)try{const old=JSON.parse(local.schoolRaw||'null');if(old?.recoveryCode)school.recoveryCode=old.recoveryCode;}catch(e){}
  return {schoolRaw:school?JSON.stringify(school):null,gameRaw:snapshot.game?JSON.stringify(snapshot.game):null};
 }
 async function readCloud(api){
  if(cache&&cache.uid===api.uid&&await api.revision()===cache.revision)return cache;
  const row=await api.read();if(!row){cache=null;return null;}
  if(!Number.isSafeInteger(row.revision)||row.revision<1)throw Error('RECORD_INVALID');
  const raw=R.validate(row.snapshot);
  return cache={uid:api.uid,revision:row.revision,raw,snapshot:settle(raw,row.updated_at),updatedAt:row.updated_at};
 }
 /* 이 기기를 지금 로그인한 사람의 것으로 맞춥니다. 끝나면 {link}, 물어야 하면 {ask}, 기다려야 하면 {wait}입니다. */
 async function own(uid,remote,answer){
  const local=R.capture(storage),content=hasContent(local.snapshot);let link=readLink(storage),list=readAside(storage);
  if(link&&link.uid===uid&&link.revision>0&&!remote){link={...link,open:false,revision:0,hash:'',mark:'',pending:[]};commit(record(link,null));} // 계정 기록이 지워졌습니다. 다시 올리기 전에 새로 묻습니다.
  const stored=!!link&&!!link.mark&&essence(local.snapshot)===link.mark; // 이룬 것이 모두 link.uid의 계정에 저장된 상태
  if(link&&link.uid===uid&&(link.open||stored)){if(!link.open){link={...link,open:true};commit({[LINK]:linkText(link)});}return{link};}
  const theirs=!!link&&link.open&&!stored,unknown=content&&!stored&&!theirs,borrowed=link?.guest!==undefined;
  if(unknown){
   const mark=essence(local.snapshot);if(answer!=='mine'&&answer!=='other')answer=remembered(uid,mark);
   if(!answer)return{ask:R.summary(local.snapshot)};
   if(answer==='other')commit({[ANSWER]:JSON.stringify({uid,mark,answer})});
  }
  if(unknown&&answer==='mine'){
   link=link?.uid===uid?{...link,open:true}:{uid,revision:0,hash:'',mark:'',open:true,...(borrowed?{guest:link.guest}:{})};
   commit(link.hash?{[LINK]:linkText(link)}:record(link,null));return{link};
  }
  if(!idle())return{wait:true};
  const unsaved={schoolRaw:local.schoolRaw,gameRaw:local.gameRaw,base:sureBase(link),pending:link?.pending||[]};
  // 빌려 쓰던 기기라면 원래 주인의 기록은 이미 따로 있습니다. 지금 기록은 저장되지 않은 것만 남깁니다.
  if(borrowed&&content&&!stored)list=keep(list,theirs?{uid:link.uid,...unsaved}:{uid:null,from:link.uid,...unsaved},link.guest,uid);
  const home=borrowed?list.find(e=>e.id===link.guest):null;
  if(home?.link?.uid===uid){ // 원래 주인이 로그인했습니다. 그 기록부터 제자리에 돌려놓습니다.
   await writeDevice(local,home,{...record(home.link,home.base),[ASIDE]:asideText(list.filter(e=>e!==home))});
   return{again:true};
  }
  let guest=borrowed?link.guest:'';
  if(!borrowed&&content){list=keep(list,{uid:null,link:link?{...link,open:theirs}:null,...unsaved},null,uid);guest=list[list.length-1].id;}
  const target=remote?remote.snapshot:content?EMPTY:local.snapshot;
  link={uid,revision:remote?.revision||0,hash:digest(target),mark:essence(target),guest,open:true};
  const changes={...record(link,target),[ASIDE]:asideText(list),[ANSWER]:null};
  if(digest(target)===digest(local.snapshot)){commit(changes);return{link};}
  await writeDevice(local,toRaw(target,null),changes);return{link,wrote:true};
 }
 /* 저장소에 적힌 주인을 다시 확인합니다. 바꾸기가 끝나지 않았거나 그사이 로그인이 풀렸으면 아무것도 올리지 않습니다. */
 const attached=uid=>{const link=readLink(storage);if(!link||link.uid!==uid||!link.open)throw Error('DEVICE_BUSY');};
 async function step(answer){
  if(isChild())return stay();
  const api=await cloud();if(!api?.uid)return set({status:'signed-out'});
  const uid=api.uid,remote=await readCloud(api);let mine;
  do mine=await own(uid,remote,answer);while(mine.again);
  if(mine.ask)return set({status:'ask',summary:mine.ask});
  if(mine.wait)return set({status:'waiting'});
  attached(uid);let link=mine.link,local=R.capture(storage),base=readBase(link),target=local.snapshot;
  const list=readAside(storage),waiting=list.filter(e=>e.uid===uid),ahead=!!remote&&(remote.revision!==link.revision||!base);
  // 초기화했거나 옛 백업으로 줄어든 기록은 올리지 않습니다. 마지막으로 맞춘 성취를 되살린 뒤에 잇습니다.
  const shrunk=!!base&&!covers(target,base,now());if(shrunk)target=reconcile(target,base,now());
  if(ahead&&link.pending?.length)base=null;
  // 1. 내려받기: 다른 기기가 먼저 저장한 것과, 전에 저장하지 못해 따로 둔 내 기록을 합칩니다.
  const arrived=ahead&&!!link.pending?.includes(digest(remote.raw)); // 전에 보낸 저장이 도착해 있었습니다.
  if(arrived){base=remote.raw;if(!covers(target,remote.snapshot,now()))target=reconcile(target,remote.snapshot,now());} // 도착한 줄 모르고 초기화했을 수도 있습니다.
  else if(ahead){target=reconcile(target,remote.snapshot,now(),base);base=remote.snapshot;}
  for(const e of waiting)target=reconcile(target,parse(e),now(),e.base||null);
  if(ahead||shrunk||waiting.length){
   if(ahead)link={...link,revision:remote.revision,hash:digest(base),mark:essence(base),pending:[]};
   // 따로 둔 기록에도 도착했는지 모르는 저장이 딸려 있을 수 있습니다. 뒤늦게 도착해도 두 번 세지 않게 이어받습니다.
   link={...link,pending:union(link.pending,waiting.flatMap(e=>e.pending||[]))};
   const changes={...(ahead?record(link,base):{[LINK]:linkText(link)}),...(waiting.length?{[ASIDE]:asideText(list.filter(e=>e.uid!==uid))}:{})};
   if(digest(target)!==digest(local.snapshot)){
    if(!idle())return set({status:'waiting'});
    await writeDevice(local,toRaw(target,local),changes);local=R.capture(storage);
   }else commit(changes);
  }
  // 2. 올리기: 이 기기에서 새로 바뀐 것이 있을 때만 보냅니다.
  const hash=digest(local.snapshot);let updatedAt=remote?.updatedAt||null;
  if(hasContent(local.snapshot)&&(!remote||hash!==link.hash)){
   attached(uid);const unsure=link.pending||[];link={...link,pending:union(unsure,[hash]).slice(-20)};commit({[LINK]:linkText(link)});
   let row;try{row=await api.save(remote?.revision||0,local.snapshot);}catch(e){if(e.message==='CLOUD_CONFLICT')commit({[LINK]:linkText({...link,pending:unsure})});throw e;}
   if(!row||row.revision!==(remote?.revision||0)+1)throw Error('SAVE_UNCONFIRMED');
   updatedAt=row.updated_at;cache={uid,revision:row.revision,raw:local.snapshot,snapshot:local.snapshot,updatedAt};
   link={...link,revision:row.revision,hash,mark:essence(local.snapshot),pending:[]};commit(record(link,local.snapshot));
  }
  synced=local.schoolRaw+'\n'+local.gameRaw;
  const claim=readAside(storage).find(e=>!e.uid&&e.from===uid);
  return set({status:'saved',wrote:false,updatedAt,summary:R.summary(local.snapshot),...(claim?{claim:R.summary(parse(claim))}:{})});
 }
 /* 만 14세 미만으로 고른 기기입니다. 기록을 보내지도 받지도 않고, 로그아웃할 때 이 기기에 따로 둔 본인 기록만 제자리에 놓습니다. */
 async function stay(){
  let uid=null;if(readAside(storage).some(e=>e.uid))try{uid=(await cloud())?.uid;}catch(e){}
  const wants=()=>readAside(storage).filter(e=>e.uid===uid);if(!uid||!wants().length)return set({status:'child'});
  if(!idle())return set({status:'child'});
  let mine;do mine=await own(uid,{revision:0,snapshot:EMPTY},'other');while(mine.again);
  if(mine.link){
   attached(uid);const local=R.capture(storage);let target=local.snapshot;for(const e of wants())target=reconcile(target,parse(e),now(),e.base||null);
   await writeDevice(local,toRaw(target,local),{[ASIDE]:asideText(readAside(storage).filter(e=>e.uid!==uid))});
  }
  return set({status:'child'});
 }
 const failure=e=>({status:e.message==='RECORD_CONFLICT'?'conflict':e.message==='DEVICE_BUSY'?'waiting':'error'});
 async function sync(answer){
  if(stopped)return state;if(!locks?.request)return set({status:'unsupported'});
  const report=r=>{touched=false;return r;};
  return exclusive(async()=>{
   for(let attempt=0;;attempt++)try{return report(await step(answer));}catch(e){
    cache=null;if(e.message==='CLOUD_CONFLICT'&&attempt<2)continue; // 다른 기기가 먼저 저장했습니다. 새로 읽고 다시 맞춥니다.
    return report(set(failure(e)));
   }
  });
 }
 /* 로그아웃 단추 없이 풀렸던 내 기록일 수도 있는 것에 답합니다. '네'면 다음 맞춤 때 합치고, '아니요'면 다시 묻지 않습니다. */
 function claim(answer){
  return exclusive(async()=>{
   const uid=(await cloud())?.uid,list=readAside(storage);if(!uid)return;
   const i=list.findIndex(e=>!e.uid&&e.from===uid);if(i<0)return;
   list[i]={...list[i],from:null,uid:answer==='mine'?uid:null};commit({[ASIDE]:asideText(list)});
  });
 }
 /* 로그아웃 직전에 부릅니다. 이 기기를 계정에서 떼고, 계정에서 가져온 기록이면 원래 상태로 돌려놓습니다.
  * back은 원래 있던 기록을 돌려놓았는지, saved는 내 기록이 모두 계정에 있는지입니다. */
 async function release(uid){
  if(!locks?.request)return false;
  return exclusive(async()=>{
   const link=readLink(storage);if(!link||link.uid!==uid||!link.open)return false;
   const local=R.capture(storage),saved=!hasContent(local.snapshot)||!!link.mark&&essence(local.snapshot)===link.mark;
   if(link.guest===undefined){commit({[LINK]:linkText({...link,open:false})});return false;}
   let list=readAside(storage);const home=list.find(e=>e.id===link.guest);list=list.filter(e=>e!==home);
   if(!saved)list=keep(list,{uid,schoolRaw:local.schoolRaw,gameRaw:local.gameRaw,base:sureBase(link),pending:link.pending||[]},link.guest);
   await writeDevice(local,home||{schoolRaw:null,gameRaw:null},{...record(home?.link?{...home.link,open:false}:null,home?.base||null),[ASIDE]:asideText(list)},true);
   return{back:!!home,saved};
  });
 }
 return {sync,claim,release,changed:()=>raws()!==synced,getState:()=>state,stop(){stopped=true;}};
}
/* 확인한 토큰 하나에 묶인 통로입니다. 도중에 계정이 바뀌어도 앞사람의 기록을 뒷사람 계정에 보내지 않습니다. */
function cloudFor({auth,accepted,transportFor,patience=()=>8000}){
 let verified=null;
 // 답이 오지 않는 요청 하나가 로그아웃까지 붙잡지 않게 합니다.
 const timed=work=>{let t;return Promise.race([work,new Promise((done,failed)=>{t=setTimeout(()=>failed(Error('AUTH_UNAVAILABLE')),patience());})]).finally(()=>clearTimeout(t));};
 return async()=>{
  const {data,error}=await timed(auth.getSession()),session=data?.session;if(error)throw Error('AUTH_UNAVAILABLE');
  if(!session?.access_token||!session.user?.id||!await accepted(session))return null;
  if(verified?.token!==session.access_token){
   const checked=await timed(auth.getUser(session.access_token));if(checked.error||checked.data?.user?.id!==session.user.id)throw Error('AUTH_UNAVAILABLE');
   verified={token:session.access_token,uid:session.user.id,api:transportFor(session.access_token)};
  }
  const {uid,api}=verified,rows=columns=>api.from('dokdo_private_records').select(columns).eq('user_id',uid).maybeSingle();
  return {uid,
   async revision(){const r=await rows('revision');if(r.error)throw Error('CLOUD_UNAVAILABLE');return r.data?.revision??null;},
   async read(){const r=await rows('revision,snapshot,updated_at');if(r.error)throw Error('CLOUD_UNAVAILABLE');return r.data;},
   async save(expected,snapshot){const r=await api.rpc('dokdo_save_private_record',{p_expected:expected,p_snapshot:snapshot});if(r.error)throw Error(['40001','23505'].includes(r.error.code)?'CLOUD_CONFLICT':'CLOUD_UNAVAILABLE');return Array.isArray(r.data)?r.data[0]:r.data;}};
 };
}
return {LINK,BASE,ASIDE,DEVICE,ANSWER,BUSY,ASIDE_LIMIT,digest,essence,hasContent,reconcile,settle,readLink,readAside,createSync,cloudFor};
});
