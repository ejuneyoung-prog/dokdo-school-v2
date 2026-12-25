/* 계정 저장을 화면에 잇습니다. 언제 맞출지 정하고, 이 기기 기록이 누구 것인지 한 번 묻습니다. */
(function(root){'use strict';
const EVERY=30000,NOTE='dokdo-sync-note';
const WORDS={
 starting:['계정 기록을 확인하고 있어요.','Checking your account record.'],
 saved:['저절로 저장되고 있어요. 다른 기기에서 로그인하면 이어서 할 수 있어요.','Saving by itself. Sign in on another device to continue.'],
 ask:['이 기기에 있던 기록이 본인 것인지 먼저 알려 주세요.','First, tell us whether the record on this device is yours.'],
 waiting:['지금 하던 것을 마치면 계정 기록과 이어져요.','Your account record will join when you finish what you are doing.'],
 child:['만 14세 미만으로 고른 기기에서는 기록이 이 기기에만 남아요.','On a device set to under 14, the record stays on this device only.'],
 conflict:['두 기기의 기록이 서로 맞지 않아 멈췄어요. 어느 기록도 지우지 않았어요.','The two records did not fit together, so we stopped. Nothing was deleted.'],
 error:['지금은 계정에 저장하지 못했어요. 이 기기 기록은 그대로 있어요.','We could not save to your account just now. The record on this device is unchanged.'],
 unsupported:['이 브라우저에서는 계정 저장을 쓸 수 없어요. 최신 브라우저에서 열어 주세요.','This browser cannot save to an account. Please use a current browser.'],
 'signed-out':['','']
};
const en=()=>root.document.documentElement.lang==='en',say=pair=>pair[en()?1:0];
function make(tag,text,cls){const n=root.document.createElement(tag);if(text)n.textContent=text;if(cls)n.className=cls;return n;}
function style(){const d=root.document;if(d.querySelector('link[data-record-sync]'))return;const l=make('link');l.rel='stylesheet';l.href='./assets/record-sync.css';l.dataset.recordSync='';d.head.append(l);}
function note(text){style();const n=make('div',text,'record-sync-note');n.setAttribute('role','status');root.document.body.append(n);setTimeout(()=>n.remove(),5000);}
/* 이 기기의 기록이 본인 것인지 묻습니다. 닫으면 아무것도 바꾸지 않고 다음에 다시 묻습니다. */
function ask(summary,claim=false){
 return new Promise(done=>{
  style();const d=make('dialog','','record-sync-ask'),name=summary.name?say(['닉네임 ','Nickname '])+summary.name+' · ':'';d.dataset.noTranslate='';d.setAttribute('aria-labelledby','record-sync-title');
  const title=make('h2',say(claim?['저장하지 못하고 남은 기록이 있어요. 본인 것인가요?','A record was left here unsaved. Is it yours?']:['이 기기에 있던 기록, 본인 것인가요?','Is the record on this device yours?']));title.id='record-sync-title';
  const facts=make('p',name+say(['배운 문제 '+summary.questions+'개 · 섬 '+summary.island+'단계',summary.questions+' questions explored · Island stage '+summary.island]),'record-sync-facts');
  const yes=make('button',say(['네, 제 기록이에요','Yes, it is mine'])),no=make('button',say(['아니요, 다른 사람 기록이에요','No, it is someone else’s'])),later=make('button',say(['나중에 정할게요','Decide later']),'record-sync-later');
  const help=make('p',say(claim?['“네”를 누르면 내 계정 기록에 합쳐요. “아니요”를 누르면 내 계정에 넣지 않고 이 기기에 그대로 따로 두어요.','“Yes” adds it to your account record. “No” leaves it set aside on this device, outside your account.']:['“네”를 누르면 내 계정에 저장해서 다른 기기에서도 이어 해요. “아니요”를 누르면 그 기록은 따로 두었다가, 내가 로그아웃할 때 이 기기에 되돌려 놓아요.','“Yes” saves it to your account so you can continue on other devices. “No” sets it aside and puts it back on this device when you sign out.']),'record-sync-help');
  let answer='';const finish=value=>{answer=value;d.close();};
  yes.onclick=()=>finish('mine');no.onclick=()=>finish('other');later.onclick=()=>finish('');d.addEventListener('close',()=>{d.remove();done(answer);});
  for(const b of [yes,no,later])b.type='button';d.append(title,facts,yes,no,help,later);root.document.body.append(d);d.showModal();
 });
}
function start({client,onState=()=>{},onDevice=()=>{},idle=()=>true,delay=0}){
 const S=root.DokdoRecordSync,config=root.DOKDO_AUTH_CONFIG,P=root.DokdoPrivacy;let sync=null,asking=false,declined=false,timer=0,again=0,last=0,deadline=0,told=false;
 // 평소에는 요청마다 8초, 로그아웃할 때는 모두 합쳐 6초까지만 기다립니다.
 const boot=root.DokdoRecordSyncBoot,patience=()=>deadline?Math.max(1,deadline-Date.now()):8000;
 const cleanup=root.DokdoAccount.sessionCleanup(root.localStorage,root.navigator.locks);
 const transportFor=token=>root.supabase.createClient(config.supabaseUrl,config.publishableKey,{global:{headers:{Authorization:'Bearer '+token},fetch:(url,o)=>root.fetch(url,{...o,signal:AbortSignal.timeout(patience())})},auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}});
 sync=S.createSync({storage:root.localStorage,locks:root.navigator.locks,idle:()=>idle()&&!asking,isChild:()=>!!P&&P.isChildBand(P.deviceAge()),onState,
  cloud:S.cloudFor({auth:client.auth,accepted:session=>cleanup.authorize(session,false,()=>true),transportFor,patience})});
 async function run(answer){
  if(asking)return;last=Date.now();await boot?.settle();const r=await sync.sync(answer);
  if(r.wrote){onDevice();return;}
  clearTimeout(again);if(r.status==='waiting'){
   again=setTimeout(go,4000);
   if(boot&&idle()&&!told){told=true;note(say(['다른 창에서 하던 수업이나 놀이를 닫으면 내 기록으로 이어져요.','Close the lesson or game in the other window to continue with your record.']));}
  }
  const question=r.status==='ask'?r.summary:r.claim;if(!question||declined||!idle())return;
  asking=true;const said=await ask(question,r.status!=='ask');asking=false;
  if(!said){declined=true;return;}
  if(r.status==='ask')await run(said);else{await sync.claim(said);await run();}
 }
 const go=()=>run().catch(()=>onState({status:'error'}));
 const tick=()=>{if(!root.document.hidden&&(sync.changed()||Date.now()-last>10*EVERY))go();};
 const seen=()=>{if(root.document.hidden){if(sync.changed())go();}else if(Date.now()-last>EVERY)go();};
 onState({status:'starting'});const first=setTimeout(go,delay);timer=setInterval(tick,EVERY);
 root.document.addEventListener('visibilitychange',seen);root.addEventListener('online',go);
 return {go(){declined=false;return go();},
  async release(uid){deadline=Date.now()+6000;clearTimeout(first);clearTimeout(again);clearInterval(timer);if(sync.changed())await sync.sync();return sync.release(uid);},
  stop(){sync.stop();clearTimeout(first);clearTimeout(again);clearInterval(timer);root.document.removeEventListener('visibilitychange',seen);root.removeEventListener('online',go);}};
}
/* 배움터와 놀이터에서 씁니다. 수업이나 놀이 창이 열려 있는 동안에는 이 기기의 기록을 바꾸지 않습니다. */
function mountPage(){
 const config=root.DOKDO_AUTH_CONFIG,d=root.document,cleanup=root.DokdoAccount.sessionCleanup(root.localStorage,root.navigator.locks);cleanup.prepare();
 const client=root.supabase.createClient(config.supabaseUrl,config.publishableKey,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:false,flowType:'pkce',storageKey:'dokdo-account-session-v2',lock:cleanup.lock}});
 try{if(root.sessionStorage.getItem(NOTE)){root.sessionStorage.removeItem(NOTE);note(say(['내 계정 기록으로 이어졌어요.','Continued from your account record.']));}}catch(e){}
 api.saved=false;return start({client,idle:root.DokdoRecordSyncBoot.idle,onDevice:()=>root.DokdoRecordSyncBoot.reload(true),onState:s=>{api.saved=s.status==='saved';const line=d.getElementById('v3-home-note');if(line)line.textContent=api.saved?say(api.HOME):say(['기록은 이 브라우저에 저장돼요.','Your record is saved in this browser.']);}});
}
const api={WORDS,HOME:['기록은 내 계정에 저장돼요.','Your record is saved to your account.'],saved:false,say,ask,start,mountPage};
root.DokdoRecordSyncUI=api;
})(globalThis);
