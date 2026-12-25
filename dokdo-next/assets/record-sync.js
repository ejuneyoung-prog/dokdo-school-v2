/* 로그인한 사람의 배움·놀이터 섬 기록을 계정에 저절로 담고, 다른 기기에서 저절로 이어 줍니다.
 * privateRecordsEnabled가 true일 때만 record-sync-boot.js가 불러옵니다. 규칙은 docs/PERSONAL-RECORDS.ko.md 참고.
 *
 * 지키는 것
 * - 이 기기의 기록이 누구 것인지 모르면 계정에 담지 않고 한 번만 묻습니다(공용 기기에서 남의 기록이 섞이지 않게).
 * - 다른 사람의 기록이나 저장되지 않은 기록은 지우지 않고 따로 둡니다.
 * - 합친 기록이 어느 한쪽보다 줄어들면 아무것도 쓰지 않습니다. */
(function(root,factory){
 const node=typeof module==='object'&&module.exports;
 const api=factory(node?require('./app-model.js'):root.DokdoAppModel,node?require('./games-core.js'):root.DokdoGames,node?require('./personal-records.js'):root.DokdoRecords);
 if(node)module.exports=api;else root.DokdoRecordSync=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(M,G,R){
'use strict';
const LINK='dokdo-account-link-v1',ASIDE='dokdo-private-aside-v1',LOCK='dokdo-account-sync',ASIDE_LIMIT=5;
const EMPTY={version:1,school:null,game:null};
const clone=x=>JSON.parse(JSON.stringify(x)),union=(a,b)=>Array.from(new Set([...(a||[]),...(b||[])])),max=(a,b)=>Math.max(a||0,b||0);
/* 같은지 비교할 때만 쓰는 짧은 지문입니다. 암호가 아닙니다. */
function digest(snapshot){
 const text=R.encode(snapshot);let a=0xdeadbeef,b=0x41c6ce57,c=0x9e3779b9;
 for(let i=0;i<text.length;i++){const n=text.charCodeAt(i);a=Math.imul(a^n,2654435761);b=Math.imul(b^n,1597334677);c=Math.imul(c^n,2246822507)^(c>>>13);}
 return [a,b,c].map(x=>(x>>>0).toString(16).padStart(8,'0')).join('')+'-'+text.length;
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
const COUNTS=['cor','att','seen','earned','lightBest'],GROWS=['cleared','cleanup','seals','quizFlowers','runnerScore'],BESTS=['blocks','runner','rounds'];
const least=(a,b,keys)=>keys.every(k=>(a?.[k]||0)>=(b?.[k]||0)),holds=(a,b)=>(b||[]).every(x=>(a||[]).includes(x)),owns=(a,b)=>Object.keys(b||{}).every(k=>a?.[k]);
const journey=s=>(s.visual?.journey?.legacy||0)+(s.visual?.journey?.earned||0);
function coversSchool(a,b){
 const w=a.weekly,v=b.weekly;
 return least(a,b,['xp','best'])&&['passed','badgesEver'].every(k=>holds(a[k],b[k]))&&owns(a.visual.unlocks,b.visual.unlocks)&&journey(a)>=journey(b)
  &&owns(a.learningProfile?.completed,b.learningProfile?.completed)&&owns(a.learningProfile?.course?.completed,b.learningProfile?.course?.completed)&&(a.learningProfile?.stage||0)>=(b.learningProfile?.stage||0)
  &&w.key>=v.key&&(w.key>v.key||least(w,v,['correct','eligible'])&&owns(w.credits,v.credits))
  &&Object.entries(b.m).every(([id,r])=>{const n=a.m[id];return !!n&&least(n,r,COUNTS)&&(!r.courseLearned||!!n.courseLearned)&&holds(n.courseIndependentDays,r.courseIndependentDays)&&holds(n.pilotIndependentDays,r.pilotIndependentDays);});
}
function coversGame(first,second,now){
 const a=G.roll(clone(first),now),b=G.roll(clone(second),now);
 return a.xp>=b.xp&&least(a.best,b.best,BESTS)&&least(a.growth,b.growth,GROWS)&&holds(a.growth.legacy,b.growth.legacy)&&holds(a.growth.gardenLegacy,b.growth.gardenLegacy)
  &&a.day>=b.day&&least(a,b,['used','bonus'])&&holds(a.answered,b.answered)&&holds(a.credited,b.credited); // roll로 날짜를 맞춘 뒤라, 남는 차이는 시계가 앞선 기기뿐입니다. 도전권을 되돌려 주지 않습니다.
}
function mergeWeekly(a,b){
 const periods=new Map(),latest=[a.key,b.key].sort().pop();
 for(const w of [a,b])for(const p of [...(w.history||[]),w]){const old=periods.get(p.key);periods.set(p.key,{key:p.key,correct:max(old?.correct,p.correct),eligible:max(old?.eligible,p.eligible)});}
 const top=a.key===latest?a:b,other=top===a?b:a,now=periods.get(latest);periods.delete(latest);
 const kept=new Map([...(b.history||[]),...(a.history||[])].map(p=>[p.key,p]));
 return {...clone(top),...now,credits:{...(other.key===latest?other.credits:{}),...top.credits},history:[...periods.values()].map(p=>({...(kept.get(p.key)||{}),...p})).sort((x,y)=>x.key<y.key?-1:1)};
}
function mergeSchool(a,b,now){
 const out=M.mergeStates(a,M.backupText(b,b.visual.language,now),now);
 out.xp=Math.max(out.xp||0,a.xp||0,b.xp||0);out.weekly=mergeWeekly(a.weekly,b.weekly);
 const mine=out.learningProfile?.course,theirs=[a,b].map(s=>s.learningProfile?.course?.completed||{});if(mine)mine.completed=Object.assign({},...theirs,mine.completed);
 out.seenLevel=max(a.seenLevel,b.seenLevel);out.topReported=!!(a.topReported||b.topReported);
 if(!out.name)out.name=b.name||'';if(!out.school){out.school=b.school||'';out.schoolCat=b.schoolCat||'';}
 return out;
}
function mergeGame(first,second,now){
 const a=G.roll(clone(first),now),b=G.roll(clone(second),now),out=clone(a);
 out.day=a.day>=b.day?a.day:b.day;out.used=max(a.used,b.used);out.bonus=max(a.bonus,b.bonus);out.answered=union(a.answered,b.answered);out.credited=union(a.credited,b.credited);
 out.xp=max(a.xp,b.xp);out.sequence=max(a.sequence,b.sequence);
 for(const k of BESTS)out.best[k]=max(a.best[k],b.best[k]);
 for(const k of GROWS)out.growth[k]=max(a.growth[k],b.growth[k]);
 for(const k of ['legacy','gardenLegacy'])out.growth[k]=union(a.growth[k],b.growth[k]);
 out.active=clone(a.active||b.active);return out;
}
/* 앞쪽(first)의 설정을 살리면서 두 기록의 성취를 모두 담습니다. 담지 못하면 멈춥니다. */
function reconcile(first,second,now=Date.now()){
 const a=R.validate(first),b=R.validate(second);
 const join=(x,y,covers,merge)=>{if(!y||x&&covers(x,y,now))return x;if(!x||covers(y,x,now))return y;const out=merge(x,y,now);if(!covers(out,x,now)||!covers(out,y,now))throw Error('RECORD_CONFLICT');return out;};
 try{return R.validate({version:1,school:join(a.school,b.school,coversSchool,mergeSchool),game:join(a.game,b.game,coversGame,mergeGame)});}catch(e){throw Error('RECORD_CONFLICT');}
}
/* cloud()는 서버가 확인한 사용자에게 묶인 {uid, read(), revision(), save(expected,snapshot)}를 돌려줍니다.
 * uid가 달라지면 그 회차를 버립니다. */
function createSync({storage,locks,cloud,isChild=()=>false,idle=()=>true,now=()=>Date.now(),onState=()=>{}}){
 let state={status:'starting'},cache=null,synced=null,stopped=false;
 const set=next=>{state=next;if(!stopped)onState(next);return next;};
 const raws=()=>storage.getItem(M.KEY)+'\n'+storage.getItem(G.KEY);
 const exclusive=run=>locks.request(LOCK,run);
 function put(key,value){if(value===null)storage.removeItem(key);else storage.setItem(key,value);if(storage.getItem(key)!==value)throw Error('WRITE_FAILED');}
 function saveLink(link,wrote){const device=wrote?String(now())+Math.random().toString(36).slice(2,8):readLink(storage)?.device||'';put(LINK,JSON.stringify({version:1,at:new Date(now()).toISOString(),...link,device}));}
 /* 두 기록과 '누구 기록인지'를 한 번에 바꿉니다. 따로 쓰면 그 사이에 창이 꺼졌을 때 남의 기록으로 잘못 적힙니다.
  * 그사이 화면이 기록을 고쳤거나 하나라도 쓰지 못하면 원래대로 되돌립니다. */
 function writeDevice(before,{schoolRaw,gameRaw},own){
  return locks.request(M.KEY+'-write',()=>locks.request(G.KEY,()=>{
   const unchanged=()=>storage.getItem(M.KEY)===before.schoolRaw&&storage.getItem(G.KEY)===before.gameRaw;
   if(!unchanged()||!idle())throw Error('DEVICE_BUSY');
   put(R.BACKUP,JSON.stringify({version:1,at:new Date(now()).toISOString(),schoolRaw:before.schoolRaw,gameRaw:before.gameRaw}));
   const link=storage.getItem(LINK);
   try{put(M.KEY,schoolRaw);put(G.KEY,gameRaw);own();}catch(e){put(M.KEY,before.schoolRaw);put(G.KEY,before.gameRaw);put(LINK,link);throw e;}
  }));
 }
 function keepAside(uid,local){
  const list=readAside(storage);if(list.length>=ASIDE_LIMIT)throw Error('ASIDE_FULL');
  put(ASIDE,JSON.stringify([...list,{uid,at:new Date(now()).toISOString(),schoolRaw:local.schoolRaw,gameRaw:local.gameRaw}]));
 }
 const asideSnapshot=e=>R.validate({version:1,school:e.schoolRaw===null?null:JSON.parse(e.schoolRaw),game:e.gameRaw===null?null:JSON.parse(e.gameRaw)});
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
  return cache={uid:api.uid,revision:row.revision,snapshot:R.validate(row.snapshot),updatedAt:row.updated_at};
 }
 async function step(answer){
  if(isChild())return set({status:'child'});
  const api=await cloud();if(!api?.uid)return set({status:'signed-out'});
  const uid=api.uid,remote=await readCloud(api),seen=raws();let link=readLink(storage),local=R.capture(storage),wrote=false;
  if(link&&link.uid===uid&&link.revision>0&&!remote){storage.removeItem(LINK);link=null;} // 계정 기록이 지워졌습니다. 다시 올리기 전에 새로 묻습니다.
  const stored=!!link&&digest(local.snapshot)===link.hash; // 마지막으로 이어진 계정에 모두 저장된 상태
  const mine=!!link&&link.uid===uid&&(link.open||stored);
  if(!mine){
   const others=!!link&&link.uid!==uid,unsaved=others&&link.open&&!stored;
   const unknown=!stored&&!unsaved&&hasContent(local.snapshot);
   if(unknown&&answer!=='mine'&&answer!=='other')return set({status:'ask',summary:R.summary(local.snapshot)});
   if(unknown&&answer==='mine'||!hasContent(local.snapshot)&&!remote)link={uid,revision:remote?.revision||0,hash:'',shared:false};
   else{
    // 남의 기록이거나 빈 기기입니다. 저장되지 않은 것은 따로 두고 내 계정 기록으로 바꿉니다.
    if(!idle())return set({status:'waiting'});
    const target=remote?remote.snapshot:EMPTY,list=storage.getItem(ASIDE);
    link={uid,revision:remote?.revision||0,hash:digest(target),shared:unknown||!!(others&&link.shared),from:link};
    if(unsaved)keepAside(link.from.uid,local);else if(unknown)keepAside(null,local);
    delete link.from;
    try{await writeDevice(local,toRaw(target,null),()=>saveLink({...link,open:true},true));}catch(e){put(ASIDE,list);throw e;}
    wrote=true;
    local=R.capture(storage);
   }
  }
  const waiting=readAside(storage).filter(e=>e.uid===uid),changed=digest(local.snapshot)!==link.hash,ahead=!!remote&&remote.revision!==link.revision;
  let target=local.snapshot;
  if(remote&&(changed||ahead))target=changed?reconcile(target,remote.snapshot,now()):reconcile(remote.snapshot,target,now());
  for(const entry of waiting)target=reconcile(target,asideSnapshot(entry),now());
  const hash=digest(target),needsDevice=hash!==digest(local.snapshot),needsCloud=hasContent(target)&&(!remote||hash!==digest(remote.snapshot));
  if(needsDevice&&!idle())return set({status:'waiting'});
  let revision=remote?.revision||0,updatedAt=remote?.updatedAt||null;
  if(needsCloud){
   const row=await api.save(revision,target);
   if(!row||row.revision!==revision+1)throw Error('SAVE_UNCONFIRMED');
   revision=row.revision;updatedAt=row.updated_at;cache={uid,revision,snapshot:target,updatedAt};
  }
  const own=()=>saveLink({uid,revision,hash,shared:!!link.shared,open:true},needsDevice);
  if(needsDevice){await writeDevice(local,toRaw(target,local),own);wrote=true;}else own();
  if(waiting.length){const rest=readAside(storage).filter(e=>e.uid!==uid);put(ASIDE,rest.length?JSON.stringify(rest):null);}
  synced=wrote?null:seen;
  return set({status:'saved',wrote,updatedAt,summary:R.summary(target)});
 }
 const failure=e=>({status:e.message==='RECORD_CONFLICT'||e.message==='ASIDE_FULL'?'conflict':e.message==='DEVICE_BUSY'?'waiting':'error'});
 async function sync(answer){
  if(stopped)return state;if(!locks?.request)return set({status:'unsupported'});
  return exclusive(async()=>{
   for(let attempt=0;;attempt++)try{return await step(answer);}catch(e){
    cache=null;if(e.message==='CLOUD_CONFLICT'&&attempt<2)continue; // 다른 기기가 먼저 저장했습니다. 새로 읽고 다시 맞춥니다.
    return set(failure(e));
   }
  });
 }
 /* 로그아웃 직전에 부릅니다. 이 기기를 계정에서 떼고, 빌려 쓴 기기라면 원래 있던 기록을 돌려놓습니다. */
 async function release(uid){
  if(!locks?.request)return false;
  return exclusive(async()=>{
   const link=readLink(storage);if(!link||link.uid!==uid||!link.open)return false;
   const local=R.capture(storage),stored=digest(local.snapshot)===link.hash;
   if(!link.shared){saveLink({...link,open:false});return false;}
   const before=storage.getItem(ASIDE),list=readAside(storage),guest=list.findIndex(e=>e.uid===null),owner=list[guest]||{schoolRaw:null,gameRaw:null};
   const rest=list.filter((e,i)=>i!==guest);if(!stored)rest.push({uid,at:new Date(now()).toISOString(),schoolRaw:local.schoolRaw,gameRaw:local.gameRaw});
   put(ASIDE,rest.length?JSON.stringify(rest):null);
   try{await writeDevice(local,owner,()=>put(LINK,null));}catch(e){put(ASIDE,before);throw e;}
   return true;
  });
 }
 return {sync,release,changed:()=>raws()!==synced,getState:()=>state,stop(){stopped=true;}};
}
/* 확인한 토큰 하나에 묶인 통로입니다. 도중에 계정이 바뀌어도 앞사람의 기록을 뒷사람 계정에 보내지 않습니다. */
function cloudFor({auth,accepted,transportFor}){
 let verified=null;
 return async()=>{
  const {data,error}=await auth.getSession(),session=data?.session;if(error)throw Error('AUTH_UNAVAILABLE');
  if(!session?.access_token||!session.user?.id||!await accepted(session))return null;
  if(verified?.token!==session.access_token){
   const checked=await auth.getUser(session.access_token);if(checked.error||checked.data?.user?.id!==session.user.id)throw Error('AUTH_UNAVAILABLE');
   verified={token:session.access_token,uid:session.user.id,api:transportFor(session.access_token)};
  }
  const {uid,api}=verified,rows=columns=>api.from('dokdo_private_records').select(columns).eq('user_id',uid).maybeSingle();
  return {uid,
   async revision(){const r=await rows('revision');if(r.error)throw Error('CLOUD_UNAVAILABLE');return r.data?.revision??null;},
   async read(){const r=await rows('revision,snapshot,updated_at');if(r.error)throw Error('CLOUD_UNAVAILABLE');return r.data;},
   async save(expected,snapshot){const r=await api.rpc('dokdo_save_private_record',{p_expected:expected,p_snapshot:snapshot});if(r.error)throw Error(['40001','23505'].includes(r.error.code)?'CLOUD_CONFLICT':'CLOUD_UNAVAILABLE');return Array.isArray(r.data)?r.data[0]:r.data;}};
 };
}
return {LINK,ASIDE,ASIDE_LIMIT,digest,hasContent,reconcile,readLink,readAside,createSync,cloudFor};
});
