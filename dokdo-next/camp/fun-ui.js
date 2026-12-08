// 돈 버는 재미와 B급 웃음 화면(위탁 3호 ④). 표와 주사위는 fun.js. healing.js가 알리는 일('dokdo-heal-fun')을 듣고 연출만 한다.
// 소리는 사용자가 소리를 켠 뒤에만, 브라우저가 만드는 소리(파일 없음)로 낸다. 움직임 줄이기 설정이면 튀는 것 없이 글자만 보인다. 아무것도 보내지 않는다.
(function(){
'use strict';
const H=window.DokdoHeal,F=window.DokdoHealFun;if(!H||!F||!H.state||!window.DokdoHealReady)return;
const body=document.body,calm=()=>!!(H.calm&&H.calm()),quiet=()=>/\b(scenery|resting|v2d)\b/.test(body.className)||!document.querySelector('#enter').hidden;
const layer=document.createElement('div');layer.id='fun';layer.setAttribute('aria-hidden','true');body.append(layer);
const mk=(c,x)=>{const e=document.createElement('i');e.className=c;if(x)e.textContent=x;layer.append(e);return e},later=(e,ms)=>setTimeout(()=>e.remove(),ms);
// 소리: 동전 딸랑, 대박 네 음, 풍덩·철퍼덕은 낮은 소리 한 번.
function tone(list){let s;try{s=H.sound()}catch(e){return}if(!s||!s.AC||!s.on||s.AC.state!=='running')return;const t=s.AC.currentTime;
 list.forEach(([f,at,len,vol,type])=>{const o=s.AC.createOscillator(),g=s.AC.createGain();o.type=type||'sine';o.frequency.setValueAtTime(f,t+at);g.gain.setValueAtTime(0,t+at);g.gain.linearRampToValueAtTime(vol||.05,t+at+.015);g.gain.exponentialRampToValueAtTime(.001,t+at+len);o.connect(g);g.connect(s.mix);o.start(t+at);o.stop(t+at+len+.02)})}
const SND={coin:[[1568,0,.12,.04],[2093,.07,.16,.04]],jackpot:[[784,0,.14,.05],[988,.1,.14,.05],[1175,.2,.14,.05],[1568,.3,.4,.06],[2093,.34,.36,.03]],plop:[[160,0,.25,.07,'triangle'],[90,.06,.3,.06,'triangle']]};
// 동전 튀기: 누른 단추에서 위로 튀었다 떨어진다. 대박이면 더 많이, 가운데에 '대박!'.
function coins(at,big){tone(big?SND.jackpot:SND.coin);if(big){const b=mk('fun-big','대박!');later(b,1500)}if(calm())return;
 const r=at&&at.getBoundingClientRect?at.getBoundingClientRect():null,x=r&&r.width?r.left+r.width/2:innerWidth/2,y=r&&r.width?r.top:innerHeight*.6,n=big?12:5;
 for(let i=0;i<n;i++){const c=mk('fun-coin');c.style.left=x+'px';c.style.top=y+'px';c.style.setProperty('--dx',Math.round((Math.random()-.5)*(big?240:120))+'px');c.style.setProperty('--up',Math.round(60+Math.random()*(big?150:80))+'px');c.style.animationDelay=(i*35)+'ms';later(c,1400)}}
let lastQ='';
function quip(kind){if(Math.random()>=F.P.quip)return;const q=F.quip(kind,Math.random(),lastQ);if(q){lastQ=q;setTimeout(()=>H.cheer(q),700)}}
// 몸개그: 웃기기만 하고 대황·경험치·기록은 그대로다.
const GAG={
 gull(){tone(SND.plop);H.toast(F.SAY.gull);const s=mk('fun-splat');s.style.left=(18+Math.random()*64)+'%';s.style.top=(16+Math.random()*30)+'%';later(s,2600);quip('gull')},
 ink(){tone(SND.plop);H.toast(F.SAY.ink);later(mk('fun-ink'),1900);quip('ink')},
 dunk(){tone(SND.plop);H.toast(F.SAY.dunk);quip('dunk');if(calm())return;const w=H.three().boat.userData.who,y0=w.position.y,t0=performance.now();
  (function fall(){const k=Math.min(1,(performance.now()-t0)/1300);w.position.y=y0-Math.sin(k*Math.PI)*7;w.rotation.z=Math.sin(k*Math.PI)*.9;if(k<1)requestAnimationFrame(fall);else{w.position.y=y0;w.rotation.z=0}})()},
 boot(){H.toast(F.SAY.boot);quip('boot')}};
const play=k=>{if(GAG[k]&&!quiet())GAG[k]()};
const iga=w=>{const c=w.charCodeAt(w.length-1);return w+(c>=0xAC00&&c<=0xD7A3&&(c-0xAC00)%28?'이':'가')};
function got(x,how){F.keepOdd(H.state(),x);H.keep();if(how==='trap'){play('boot');return}H.toast(iga(x.name)+' 딸려 나왔어요 · 교환소에서 비싸게 팔려요');if(x.id==='boot')quip('boot')}
addEventListener('dokdo-heal-fun',e=>{const d=e.detail||{};
 if(d.k==='sell')coins(d.at,F.jackpot(d.coin,d.star,false));
 else if(d.k==='land'){const x=F.oddOnFish(Math.random(),Math.random());if(x)setTimeout(()=>got(x,'fish'),1500)}
 else if(d.k==='snap'){if(F.hit(F.P.dunk,Math.random()))setTimeout(()=>play('dunk'),600)}
 else if(d.k==='trap'){const x=F.bootOnTrap(Math.random());if(x)setTimeout(()=>got(x,'trap'),1500);else if(d.id==='octopus'&&F.hit(F.P.ink,Math.random()))setTimeout(()=>play('ink'),600)}});
// 갈매기 똥: 배를 타고 바다에 있을 때만, 드물게.
setInterval(()=>{if(H.mode()||quiet()||document.hidden||H.creator())return;if(F.hit(F.P.gull,Math.random()))play('gull')},F.GULL_EVERY_MS);
window.DokdoFunUI={
 // 교환소 아래에 황당한 것 줄을 그린다(healing.js df가 부른다).
 shelf(box,el){const list=F.have(H.state());if(!list.length)return;box.append(el('p','mute','황당한 것 · 바다에서 딸려 나온 물건입니다. 비싸게 팔려요.'));
  list.forEach(x=>{const r=el('div','item'),sp=el('span');sp.append(el('b','',x.name),el('small','',x.n+'개'));const b=el('button','','대황 '+x.coin);b.dataset.odd=x.id;
   b.onclick=()=>{const k=F.sellOdd(H.state(),x.id);if(!k)return;H.keep();H.toast(x.name+' 교환 · 대황 +'+k);coins(b,true);H.redeck()};const a=el('span','acts');a.append(b);r.append(sp,a);box.append(r)})},
 play};// play는 시험과 미리 보기용
})();
