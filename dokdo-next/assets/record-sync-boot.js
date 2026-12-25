/* 로그인한 사람에게만, 계정 기록 보관이 켜져 있을 때만 저장 도구를 불러옵니다. 손님은 아무것도 더 받지 않습니다. */
(function(){
 'use strict';
 const LINK='dokdo-account-link-v1',FILES=[['vendor/supabase-2.118.0.js','sha384-TcHRA3zBbn+Lexh5n+Oil4guNPOS3rjNDpGRAN46u/s/mB2IZ50ceC6TYDU2yvgK'],['account.js'],['personal-records.js'],['record-sync.js'],['record-sync-ui.js']];
 if(globalThis.DOKDO_AUTH_CONFIG?.privateRecordsEnabled!==true||document.querySelector('meta[name="dokdo-mode"]')?.content!=='live')return;
 let member=false;try{member=!!JSON.parse(localStorage.getItem('dokdo-account-session-v2')||'null')?.user?.id;}catch(e){}
 if(!member){
  // 로그아웃 단추를 거치지 않고 계정이 풀렸으면, 그 뒤에 쌓인 기록을 앞사람 것으로 여기지 않게 표시합니다.
  try{const link=JSON.parse(localStorage.getItem(LINK)||'null');if(link?.open)localStorage.setItem(LINK,JSON.stringify({...link,open:false}));}catch(e){}
  return;
 }
 const load=([file,integrity])=>new Promise((done,failed)=>{const s=document.createElement('script');s.src='./assets/'+file;if(integrity){s.integrity=integrity;s.crossOrigin='anonymous';}s.onload=done;s.onerror=()=>failed(Error(file));document.head.append(s);});
 FILES.reduce((before,file)=>before.then(()=>load(file)),Promise.resolve()).then(()=>window.DokdoRecordSyncUI.mountPage()).catch(()=>{/* 저장 도구를 못 불러와도 배움과 놀이는 그대로 됩니다. */});
})();
