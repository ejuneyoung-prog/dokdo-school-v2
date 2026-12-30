// 함께 보기의 화면: 몇 명이 있는지, 누가 왔는지, 친구 부르기, 켜고 끄기. 서버 주소가 없으면 아무것도 만들지 않는다.
(()=>{'use strict';
const R=window.DokdoRoom,H=window.DokdoHeal,url=window.DOKDO_ROOM&&DOKDO_ROOM.url;
if(!R||!H||!H.meet||!url||!window.WebSocket)return;
const OFF='dk-room-off',talk=document.getElementById('p-talk'),mk=(id,tag='button')=>{const e=document.createElement(tag);e.id=id;if(tag==='button')e.type='button';return e};
const read=()=>{try{return localStorage.getItem(OFF)==='1'}catch{return false}},keep=v=>{try{v?localStorage.setItem(OFF,'1'):localStorage.removeItem(OFF)}catch{}};
const chip=mk('together','div'),invite=mk('invite'),toggle=mk('meet'),who=mk('meet-name','p');
chip.setAttribute('role','status');chip.hidden=true;invite.textContent='친구 부르기';
document.body.append(chip);talk.append(invite,toggle,who);
let conn=null,news='',count=1,sea=R.wanted(location.search),seen=null,hold=0,flags=new Map(),cheered=0,most=1,idle=0;
// 칩 하나로 알린다: 평소에는 몇 명인지, 소식이 있으면 4초 동안 그 소식.
function paint(){chip.hidden=!news&&count<2;chip.classList.toggle('news',!!news);chip.textContent=news||'🚢 '+count+'명이 함께 있어요'}
function tell(x){news=x;paint();clearTimeout(hold);hold=setTimeout(()=>{news='';paint()},4000)}
// 10초 안에 함께 흔든 사람을 센다. 두 사람부터 알린다.
function together(id){const n=Date.now();flags.set(id,n);flags.forEach((t,k)=>{if(n-t>10000)flags.delete(k)});
 if(n-cheered>10000)most=1;if(flags.size>most){most=flags.size;cheered=n;tell('🇰🇷 지금 '+flags.size+'명이 함께 태극기를 흔들었어요!')}}
function peers(list){
 H.meet.peers(list);count=list.length+1;if(!seen&&list.length)H.meet.settle(list);paint();
 const ids=new Set(list.map(p=>p.peer));
 if(seen){const fresh=list.filter(p=>!seen.has(p.peer));if(fresh.length)tell(fresh.length>1?'친구 '+fresh.length+'명이 왔어요':fresh[0].presence.n+' 친구가 왔어요')}
 list.forEach(p=>{const w=p.presence.s===R.WAVE;if(w&&!waving.has(p.peer))together(p.peer);w?waving.add(p.peer):waving.delete(p.peer)});
 seen=ids}
const waving=new Set();
function label(){const on=!!conn;toggle.textContent=on?'함께 보기 끄기':'함께 보기 켜기';toggle.setAttribute('aria-pressed',on);invite.hidden=who.hidden=!on;
 who.textContent=conn&&conn.name()?'다른 사람에게는 ‘'+conn.name()+'’(으)로 보여요. 내 이름은 보내지 않아요.':'친구들이 있는 바다를 찾고 있어요.'}
function start(){if(conn)return;seen=null;conn=R.join({url,code:sea,onPeers:peers,onState:(s,me)=>{if(s==='off')seen=null;else{sea=me.room;H.meet.touch()}label()}});H.meet.room(conn);label()}
function end(){if(!conn)return;const c=conn;conn=null;H.meet.room(null);c.leave();label()}
toggle.onclick=()=>{if(conn){keep(true);end()}else{keep(false);start()}};
invite.onclick=async()=>{const code=conn&&conn.room();if(!code)return;const link=location.origin+location.pathname+'?with='+code,data={title:'독도 코리아 월드',text:'지금 독도 앞바다에 있어요. 같이 배 타요!',url:link};
 try{if(navigator.share){await navigator.share(data);return}}catch(e){if(e&&e.name==='AbortError')return}
 try{await navigator.clipboard.writeText(link);tell('주소를 복사했어요. 친구에게 보내 주세요.')}catch{tell(link)}};
addEventListener('dokdo-flagwave',()=>{if(conn)together('me')});
// 화면을 1분 넘게 보지 않으면 자리를 비운다. 돌아오면 다시 들어간다.
document.addEventListener('visibilitychange',()=>{clearTimeout(idle);if(document.hidden)idle=setTimeout(end,60000);else if(!read())start()});
read()?label():start();
})();
