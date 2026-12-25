/* 계정 기록 보관이 켜져 있을 때만 움직입니다. 저장 도구는 로그인한 사람에게만 불러옵니다.
 * 이 창에서 수업이나 놀이를 하는 동안에는 다른 창이 기록을 바꾸지 못하게 표시하고, 바뀐 뒤에는 이 창을 새로 읽습니다. */
(function(){
 'use strict';
 const d=document,LINK='dokdo-account-link-v1',DEVICE='dokdo-account-device-v1',BUSY='dokdo-page-busy',RELOADS='dokdo-sync-reloads',NOTE='dokdo-sync-note',FILES=[['vendor/supabase-2.118.0.js','sha384-TcHRA3zBbn+Lexh5n+Oil4guNPOS3rjNDpGRAN46u/s/mB2IZ50ceC6TYDU2yvgK'],['account.js'],['personal-records.js'],['record-sync.js'],['record-sync-ui.js']];
 if(globalThis.DOKDO_AUTH_CONFIG?.privateRecordsEnabled!==true||d.querySelector('meta[name="dokdo-mode"]')?.content!=='live')return;
 /* 두고 간 수업 창 하나가 다음 사람을 계속 막지 않게, 2분 넘게 가려진 창은 쉬는 것으로 봅니다. 답한 것은 이미 저장돼 있습니다. */
 let hiddenAt=d.hidden?Date.now():0;d.addEventListener('visibilitychange',()=>{hiddenAt=d.hidden?Date.now():0;settle();});
 const left=()=>hiddenAt>0&&Date.now()-hiddenAt>120000;
 const idle=()=>left()||!d.querySelector('dialog[open]:not(.record-sync-ask)')&&(d.getElementById('view-learn')?.hidden??true);
 let held=null,due=null;
 /* 새로 읽기가 거듭되지 않게 1분에 세 번까지만 합니다. 주소에 놀이가 적혀 있으면 지웁니다. 남겨 두면 새 판이 저절로 시작돼 도전권을 씁니다. */
 function reload(noted,force=false){
  if(navigator.onLine===false){due={noted,force};return;} // 끊긴 채 새로 읽으면 화면이 사라집니다. 이어지면 합니다.
  try{const old=JSON.parse(sessionStorage.getItem(RELOADS)||'null'),recent=old&&Date.now()-old.at<60000?old:{n:0,at:Date.now()};if(recent.n>=3){due={noted,force};return;}sessionStorage.setItem(RELOADS,JSON.stringify({n:recent.n+1,at:recent.at}));if(noted)sessionStorage.setItem(NOTE,'1');}catch(e){return;}
  try{const u=new URL(location.href);for(const k of ['game','play'])u.searchParams.delete(k);history.replaceState(null,'',u.pathname+u.search+u.hash);}catch(e){}
  location.reload();
 }
 function settle(){
  const free=idle();
  if(!free&&!held&&navigator.locks?.request){const mark={};mark.wait=new Promise(done=>{mark.free=done;});held=mark;mark.gone=navigator.locks.request(BUSY,{mode:'shared'},()=>mark.wait).catch(()=>{});}
  if(free&&held){const mark=held;held=null;mark.free();return mark.gone;}
  if(due&&(free||due.force)){const {noted,force}=due;due=null;reload(noted,force);} // 로그아웃한 사람의 화면은 수업 중이라도 남기지 않습니다.
  return Promise.resolve();
 }
 setInterval(settle,400);settle();
 addEventListener('storage',e=>{if(e.key!==DEVICE||!e.newValue)return;let force=false;try{force=JSON.parse(e.newValue).force===true;}catch(x){}if(force)reload(false,true);else{due={noted:false};settle();}});
 globalThis.DokdoRecordSyncBoot={idle,settle,reload};
 let member=false;try{member=!!JSON.parse(localStorage.getItem('dokdo-account-session-v2')||'null')?.user?.id;}catch(e){}
 if(!member){
  // 로그아웃 단추를 거치지 않고 계정이 풀렸으면, 그 뒤에 쌓인 기록을 앞사람 것으로 여기지 않게 표시합니다.
  try{const link=JSON.parse(localStorage.getItem(LINK)||'null');if(link?.open)localStorage.setItem(LINK,JSON.stringify({...link,open:false}));}catch(e){}
  return;
 }
 const load=([file,integrity])=>new Promise((done,failed)=>{const s=d.createElement('script');s.src='./assets/'+file;if(integrity){s.integrity=integrity;s.crossOrigin='anonymous';}s.onload=done;s.onerror=()=>failed(Error(file));d.head.append(s);});
 FILES.reduce((before,file)=>before.then(()=>load(file)),Promise.resolve()).then(()=>window.DokdoRecordSyncUI.mountPage()).catch(()=>{/* 저장 도구를 못 불러와도 배움과 놀이는 그대로 됩니다. */});
})();
