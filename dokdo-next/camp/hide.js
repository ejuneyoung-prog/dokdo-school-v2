// 메뉴 숨기기(풍경만 보기) — 위탁 3호 ②(12/06 교수님: 어떤 화면에서든 메뉴·단추·글자를 한 번에 숨기고 독도 풍경만).
// - 숨기기 단추는 늘 같은 자리(위쪽 가운데)에 있다. 숨긴 동안에는 같은 자리에서 '보이기'가 된다.
// - 숨긴 동안에도 배·파도·소리는 그대로 움직인다(healing.js의 원래 '풍경만 보기' 상태를 그대로 쓴다).
// - 화면을 한 번 톡 치면 다시 나타난다(healing.js의 누름 처리에 표시한 한 줄). 끌어서 둘러보는 것은 그대로 된다.
// - 숨긴 상태는 이 브라우저에 따로 적어 둔다('dokdo-heal-hide'). 기록 'dokdo-heal'은 건드리지 않고, 아무것도 보내지 않는다.
(function(){
'use strict';
const H=window.DokdoHeal;if(!H||!H.setScenery||!window.DokdoHealReady)return;
const KEY='dokdo-heal-hide',$=q=>document.querySelector(q),body=document.body,enter=$('#enter');
const load=()=>{try{return localStorage.getItem(KEY)==='1'}catch(e){return false}},save=v=>{try{if(v)localStorage.setItem(KEY,'1');else localStorage.removeItem(KEY)}catch(e){}};
const b=document.createElement('button');b.id='hide-ui';b.type='button';b.setAttribute('aria-pressed','false');b.textContent='숨기기';
const tip=document.createElement('p');tip.id='hide-tip';tip.setAttribute('role','status');tip.hidden=true;
body.append(b,tip);
let tipT=0;
function paint(v){b.textContent=v?'보이기':'숨기기';b.setAttribute('aria-pressed',v?'true':'false');b.setAttribute('aria-label',v?'메뉴 다시 보이기':'메뉴 숨기고 풍경만 보기');
 clearTimeout(tipT);tip.hidden=!v;if(v){tip.textContent='화면을 톡 치면 다시 나와요';tipT=setTimeout(()=>{tip.hidden=true},3200)}}
b.onclick=()=>H.setScenery(!H.scenery());
// 메뉴 안의 '풍경만 보기', Esc, 화면 톡 치기처럼 다른 길로 바뀌어도 여기서 같이 적는다.
addEventListener('dokdo-scenery',e=>{const v=!!e.detail;paint(v);save(v);try{b.focus({preventScroll:true})}catch(x){}});
// 입구가 떠 있는 동안에는 단추를 내지 않는다. 장소를 고른 뒤, 지난번에 숨긴 채였다면 다시 숨긴다.
function ready(){if(enter&&!enter.hidden)return false;b.hidden=false;if(load()&&!H.scenery())H.setScenery(true);return true}
b.hidden=true;paint(false);
if(!ready()&&enter){const mo=new MutationObserver(()=>{if(ready())mo.disconnect()});mo.observe(enter,{attributes:true,attributeFilter:['hidden']})}
})();
