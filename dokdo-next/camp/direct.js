// 바로 들어가기 — 12/10 교수님: 입구는 홈 한 곳이면 되고, 힐링캠프 안의 입구 화면은 없앤다.
// - 홈에서 '섬 생활하러 가기'를 누르면 곧장 동도 선착장에 선다(예전 입구의 큰 단추를 누른 것과 같은 자리).
// - 다른 시작 장소(바다·서도·동도 정상)는 메뉴의 '쉼터'에 그대로 있다. 가상 체험 안내와 날씨 출처, 로그인은 메뉴의 '더 보기' 안에 둔다.
// - 소리는 사용자가 화면을 처음 누르거나 글쇠를 누른 뒤에 켠다(누르기 전에는 내지 않는다).
// - 3D를 켜지 못한 기기(window.DokdoHeal 없음)에서는 아무것도 하지 않는다. 기록은 건드리지 않고, 아무것도 보내지 않는다.
(function(){
'use strict';
const H=window.DokdoHeal,$=q=>document.querySelector(q);if(!H||!H.enter||!H.startAudio)return;
// 손님(로그인 안 함)에게는 메뉴 안에 로그인 길을 보여 준다. 누구인지는 healing.js가 정한 것을 그대로 따른다.
// 메뉴가 화면을 덮지 않도록(375×667에서 55% 이하) '더 보기' 안, 안내 글 옆에 둔다.
const cta=$('#login-cta'),mLogin=$('#m-login'),extra=$('#m-extra');if(mLogin&&extra)extra.append(mLogin);
if(cta&&mLogin&&!cta.hidden)mLogin.hidden=false;
H.enter('dock');
const KINDS=['touchend','mouseup','click','keydown'];
function first(){KINDS.forEach(k=>removeEventListener(k,first,true));try{H.startAudio()}catch(e){}}
KINDS.forEach(k=>addEventListener(k,first,true));
})();
