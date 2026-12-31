// 독도 코리아 월드에서 서로의 배를 보는 연결(12/27 교수님: 여러 사람이 같이 올 수 있는 독도 코리아 월드).
// 보내는 것은 배의 자리와 모양, 정해진 인사의 번호뿐이다. 닉네임은 보내지 않고, 모두 바다 생물 이름으로 보인다.
(function(root){
'use strict';
const SAY=['','안녕하세요!','독도는 한국 땅!','풍경이 참 좋아요','같이 쉬어요','또 만나요'],WAVE=2;
// 앱 문항과 도감에 나오는 독도의 생물 이름
const NAMES=['괭이갈매기','자리돔','감태','대황','미역','해국','섬기린초','독도새우','강치','삽살개'];
const MOODS=['신나는','씩씩한','반가운','웃는','용감한','느긋한','다정한','반짝이는'];
const CODE=/^[a-hjkmnp-z2-9]{5}$/;
const seed=id=>[...String(id)].reduce((a,c)=>(a*31+c.charCodeAt(0))>>>0,7);
const alias=id=>{const s=seed(id);return MOODS[s%MOODS.length]+' '+NAMES[Math.floor(s/MOODS.length)%NAMES.length]};
const number=say=>Math.max(0,SAY.indexOf(String(say||'')));
/** 화면이 준 상태에서 보낼 것만 고른다. 이름(n)과 정해지지 않은 문장은 여기서 빠진다. */
const pack=o=>({x:o.x,z:o.z,r:o.r,h:o.h,k:o.k,...(o.b?{b:o.b}:{}),v:o.v||'',s:number(o.say)});
/** 받은 것을 화면이 쓰는 모양으로 바꾼다. */
const peer=(id,p)=>({peer:id,isMe:false,presence:{...p,n:alias(id),say:SAY[p.s]||''}});
const wanted=search=>{const c=new URLSearchParams(search||'').get('with')||'';return CODE.test(c)?c:''};

function join({url,code,WS=root.WebSocket,onPeers,onState,later=(f,ms)=>setTimeout(f,ms)}){
 const people=new Map();let ws=null,room=code||'',id='',tries=0,stop=false,beat=0,held=null,timer=0,last=0;
 const show=()=>onPeers([...people].map(([k,p])=>peer(k,p)));
 const state=s=>onState&&onState(s,{id,room,name:id?alias(id):''});
 function flush(){timer=0;if(!held||!ws||ws.readyState!==1)return;ws.send(JSON.stringify(held));held=null;last=Date.now()}
 function open(){if(stop)return;
  ws=new WS(url+'/ws'+(room?'?with='+room:''));const mine=ws;
  ws.onmessage=e=>{if(mine!==ws||e.data==='pong')return;let m;try{m=JSON.parse(e.data)}catch{return}
   if(m.t==='hi'){id=m.id;room=m.room;tries=0;people.clear();(m.peers||[]).forEach(x=>people.set(x.id,x.p));state('on');show();flush()}
   else if(m.t==='p'){people.set(m.id,m.p);show()}
   else if(m.t==='bye'&&people.delete(m.id))show()};
  ws.onclose=()=>{if(mine!==ws)return;clearInterval(beat);people.clear();id='';state('off');show();if(!stop)later(open,Math.min(60000,2000*2**tries++)+Math.random()*1000)};
  ws.onerror=()=>{};
  clearInterval(beat);beat=setInterval(()=>{if(ws&&ws.readyState===1)ws.send('ping')},25000);
 }
 open();
 return{
  // 화면은 1초에 네 번까지 부른다. 0.5초에 한 번만, 늘 마지막 자리를 보낸다.
  presence(o){held=pack(o);if(!timer)timer=setTimeout(flush,Math.max(0,500-(Date.now()-last)));return Promise.resolve()},
  room:()=>room,name:()=>id?alias(id):'',
  leave(){stop=true;clearInterval(beat);clearTimeout(timer);const w=ws;ws=null;people.clear();if(w)w.close(1000,'bye');id='';state('off');show()}
 };
}
const api={SAY,WAVE,NAMES,MOODS,alias,seed,number,pack,peer,wanted,join};
if(typeof module==='object'&&module.exports)module.exports=api;else root.DokdoRoom=api;
})(typeof globalThis!=='undefined'?globalThis:this);
