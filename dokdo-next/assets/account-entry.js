/* 머리줄 계정 단추. SDK나 서버 호출 없이 이 브라우저의 로그인 표시와 닉네임만 읽습니다. */
(function(){
 'use strict';
 function keys(){
  const config=globalThis.DOKDO_AUTH_CONFIG;if(!config)return ['dokdo-account-session-v2','dokdo-account-session-v1'];
  return [config.googleEnabled===true||config.kakaoEnabled===true||config.privateRecordsEnabled===true?'dokdo-account-session-v2':'dokdo-account-session-v1'];
 }
 function signedIn(){
  for(const key of keys()){try{const value=JSON.parse(localStorage.getItem(key)||'null');if(value&&value.user&&value.user.id)return true;}catch(e){}}
  return false;
 }
 function nickname(){
  try{const live=window.DokdoApp&&window.DokdoApp.state&&window.DokdoApp.state.name;if(live)return String(live).trim();const saved=JSON.parse(localStorage.getItem('dokdo-korea-school-cinematic-v1')||'null');return String((saved&&saved.name)||'').trim();}catch(e){return '';}
 }
 /* 첫 화면에서 '이대로 하면 무엇이 안 되는지'를 먼저 알립니다. 지금 사실인 것만 적습니다.
  * 계정 기록 보관(privateRecordsEnabled)이 꺼져 있는 동안에는 로그인해도 기록이 이어지지 않으므로 닉네임을 기준으로 말하고,
  * 켜면 로그인을 기준으로 바뀝니다. 만 14세 미만에게는 가입이나 닉네임을 권하지 않고 보호자 동의를 안내합니다. */
 function limits(o){
  if(o.child)return {kind:'child',title:['기록이 이 기기에만 남아요','Your record stays on this device'],
   list:[['다른 기기에서 이어 할 수 없어요','You cannot continue on another device'],['명예의 전당에 이름이 오르지 않아요','Your name does not appear in the Hall of Fame']],
   go:['보호자와 함께 보기','Read with a guardian'],note:['만 14세 미만은 보호자가 동의하면 둘 다 할 수 있어요.','Under 14, a guardian’s consent unlocks both.']};
  if(o.accountRecords)return o.member?null:{kind:'login',title:['로그인하지 않으면 제한이 있어요','Without signing in, there are limits'],
   list:o.named&&o.age?[['게임과 섬 기록이 이 기기에만 남아요','Game and island records stay on this device']]:[['배움·게임·섬 기록이 이 기기에만 남아요','Learning, game and island records stay on this device'],['명예의 전당에 이름이 오르지 않아요','Your name does not appear in the Hall of Fame']],
   go:['로그인하고 기록 이어 가기','Sign in to keep my record'],note:['만 14세 미만은 로그인 대신 보호자 동의가 필요해요.','Under 14, a guardian’s consent is needed instead.']};
  // 닉네임이 있어도 이 기기에서 나이대를 고르기 전에는 기록을 보내지 않습니다(privacy-gate.js).
  if(o.named&&!o.age)return {kind:'age',title:['나이대를 고르지 않으면 제한이 있어요','Without an age band, there are limits'],
   list:[['배움 기록이 이 기기에만 남아요','Your learning record stays on this device'],['명예의 전당에 이름이 오르지 않아요','Your name does not appear in the Hall of Fame']],
   go:['나이대 고르고 기록 이어 가기','Choose an age band to keep my record'],note:['만 14세 미만은 보호자 동의가 필요해요.','Under 14, a guardian’s consent is needed.']};
  return o.named?null:{kind:'nickname',title:['닉네임 없이 하면 제한이 있어요','Without a nickname, there are limits'],
   list:[['배움 기록이 이 기기에만 남아요','Your learning record stays on this device'],['명예의 전당에 이름이 오르지 않아요','Your name does not appear in the Hall of Fame']],
   go:['닉네임 정하고 기록 이어 가기','Choose a nickname to keep my record'],note:['만 14세 미만은 보호자 동의가 필요해요.','Under 14, a guardian’s consent is needed.']};
 }
 function paintLimits(en,isolated){
  const box=document.getElementById('guest-limit');if(!box)return;
  const P=window.DokdoPrivacy,plan=isolated||!P?null:limits({child:P.knownChild(),named:!!nickname(),age:P.mayShare(),member:signedIn(),accountRecords:globalThis.DOKDO_AUTH_CONFIG?.privateRecordsEnabled===true});
  box.hidden=!plan;if(!plan)return;
  const say=pair=>pair[en?1:0],put=(id,text)=>{document.getElementById(id).textContent=text;};
  box.dataset.kind=plan.kind;put('guest-limit-title',say(plan.title));put('guest-limit-go',say(plan.go));put('guest-limit-note',say(plan.note));
  document.getElementById('guest-limit-list').replaceChildren(...plan.list.map(pair=>{const li=document.createElement('li');li.textContent=say(pair);return li;}));
  document.getElementById('guest-limit-go').onclick=()=>{if(plan.kind==='login')location.href=document.getElementById('account-link')?.href||'./account.html';else if(P.deviceAge())window.DokdoApp?.editProfile?.();else window.DokdoApp?.setupProfile?.();};
 }
 function refresh(){
  const en=document.documentElement.lang==='en';
  const mode=document.querySelector('meta[name="dokdo-mode"]')?.content,isolated=!!mode&&mode!=='live';
  for(const id of ['account-link','game-account-link']){
   const link=document.getElementById(id);if(!link)continue;
   link.href=(isolated?'https://dokdo-school-v2.vercel.app/dokdo-next/account.html':'./account.html')+'?next='+encodeURIComponent(id==='game-account-link'?'games.html':'./');
   if(isolated){link.target='_blank';link.rel='noopener noreferrer';}
   const member=!isolated&&signedIn(),name=member?nickname():'',label=member?(name||(en?'My records':'내 기록')):(en?'Sign in':'로그인');
   link.textContent=label;link.title=member?label:'';link.classList?.toggle('signed-in',member);
   link.setAttribute('aria-label',member?(en?`${label} · my account and records`:`${label} · 내 계정과 기록`):(en?'Sign in · my account':'로그인 · 내 계정'));
  }
  paintLimits(en,isolated);
 }
 if(typeof module==='object'&&module.exports){module.exports={limits};return;}
 document.addEventListener('dokdo:language',refresh);document.addEventListener('dokdo:present',refresh);document.addEventListener('dokdo:view',refresh);refresh();
})();
