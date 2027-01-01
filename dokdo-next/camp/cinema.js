// 선착장 극장(12/31 교수님: "선착장에서 독도 라이브를 볼 수 없나?", "거기선 내 영상을 관람할 수 있도록").
// - 동도 선착장 한쪽에 큰 화면과 긴 의자를 둔다. 화면을 누르거나, 가까이 가서 '영상 보기'를 누르거나, 메뉴 › 쉼터에서 연다.
// - 교수님 채널의 24시간 라이브와 최근 영상(첫 화면과 같은 /api/channel 목록)을 유튜브 재생창 그대로 튼다. 3D 화면 속에 비추지 않고 덮어 가리지도 않는다.
// - 극장을 열기 전에는 유튜브에 접속하지 않는다. 열면 영상 그림을, 누르면 재생창을 불러온다. 이용자의 이름이나 기록은 보내지 않는다.
// - 여는 동안 파도 소리와 3D 그리기를 멈춘다(배터리). 닫으면 재생창을 없애고 있던 자리로 돌아온다.
(function(root){
'use strict';
const CHANNEL='UCVfBrS1H2crOZHjf2I1mv0A',HOME='https://www.youtube.com/@독도코리아',LIVE=HOME+'/live',ID=/^[A-Za-z0-9_-]{11}$/;
const player=id=>'https://www.youtube-nocookie.com/embed/'+(id==='live'?'live_stream?channel='+CHANNEL+'&':encodeURIComponent(id)+'?')+'autoplay=1&rel=0&playsinline=1';
const watch=id=>id==='live'?LIVE:'https://www.youtube.com/watch?v='+id;
/** 목록이 교수님 채널의 것인지, 모양이 맞는지 본다. 아니면 빈 목록. */
const tidy=d=>d&&d.state==='ok'&&d.channelId===CHANNEL&&Array.isArray(d.items)?d.items.filter(v=>v&&ID.test(v.id)&&typeof v.title==='string'&&v.title.trim()&&v.title.length<=300&&Number.isFinite(Date.parse(v.published))).slice(0,6):[];
if(typeof module==='object'&&module.exports){module.exports={player,watch,tidy,CHANNEL};return}
const H=root.DokdoHeal;if(!H||!H.pier||!H.three)return;const X=H.three(),T=X.T,P=H.pier();if(!P)return;
const mk=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e},btn=(c,x)=>{const b=mk('button',c,x);b.type='button';return b},hide=e=>{e.setAttribute('aria-hidden','true');return e};
// ── 화면과 의자 ── (선착장 판의 안쪽 좌표. 바다 쪽을 보고 선다)
const CX=-33,CZ=21.5,G=new T.Group();G.position.set(CX,P.top,CZ);P.group.add(G);
const m=(c,o)=>new T.MeshStandardMaterial({color:c,roughness:.8,...o}),box=(w,h,d,x,y,z,k)=>{const q=new T.Mesh(new T.BoxGeometry(w,h,d),k);q.position.set(x,y,z);G.add(q);return q},dark=m(0x232528),wood=m(0x7a5636);
box(28,16.4,1,0,12.6,0,dark);[-10,10].forEach(x=>box(1,5,1,x,2.2,0,dark));box(28,.5,1.1,0,4.2,0,new T.MeshBasicMaterial({color:0xb6d80c}));
const cv=document.createElement('canvas');cv.width=1024;cv.height=576;const tx=new T.CanvasTexture(cv);tx.colorSpace=T.SRGBColorSpace;tx.anisotropy=4;
function paint(){const c=cv.getContext('2d'),g=c.createLinearGradient(0,0,0,576),F='"Gmarket Sans",sans-serif';g.addColorStop(0,'#5f9ed8');g.addColorStop(.52,'#cfe3ee');g.addColorStop(.525,'#1b5f86');g.addColorStop(1,'#0c3149');c.fillStyle=g;c.fillRect(0,0,1024,576);
 c.fillStyle='#5d5548';c.beginPath();[[150,303],[232,190],[262,205],[300,118],[338,176],[366,166],[420,250],[486,303]].forEach((p,i)=>c[i?'lineTo':'moveTo'](...p));c.fill();c.beginPath();[[560,303],[606,226],[650,206],[742,198],[800,226],[868,303]].forEach((p,i)=>c[i?'lineTo':'moveTo'](...p));c.fill();c.fillStyle='#6d8a3c';c.beginPath();[[606,226],[650,206],[742,198],[800,226],[742,220],[656,226]].forEach((p,i)=>c[i?'lineTo':'moveTo'](...p));c.fill();
 c.fillStyle='rgba(24,27,30,.72)';c.fillRect(0,392,1024,184);c.fillStyle='#fff';c.font='700 62px '+F;c.fillText('독도 코리아 극장',44,474);c.font='500 34px '+F;c.fillText('독도 라이브와 최근 영상',44,534);
 c.fillStyle='#b6d80c';c.beginPath();c.arc(912,484,58,0,7);c.fill();c.fillStyle='#232528';c.beginPath();c.moveTo(894,454);c.lineTo(894,514);c.lineTo(944,484);c.fill();tx.needsUpdate=true}
paint();if(document.fonts&&document.fonts.ready)document.fonts.ready.then(paint);
const face=new T.Mesh(new T.PlaneGeometry(26.4,14.85),new T.MeshBasicMaterial({map:tx}));face.position.set(0,12.7,-.56);face.rotation.y=Math.PI;G.add(face);
const SEATS=[];[-13,-15.2,-17.4].forEach((z,i)=>[-7.5,-4.5,-1.5,1.5,4.5,7.5].forEach(x=>{if(i<2||Math.abs(x)<7)SEATS.push([x,z])}));SEATS.forEach(([x,z])=>{box(2.4,.08,.5,x,.45,z,wood);[-1,1].forEach(d=>box(.08,.42,.42,x+d,.21,z,wood))});
// 걸을 때 의자와 기둥을 비켜 간다
P.keepOut([...SEATS.map(([x,z])=>[CX+x,CZ+z,1.4,.5]),[CX-10,CZ,.8,.8],[CX+10,CZ,.8,.8]]);
// ── 여는 곳 ──
const go=btn('','');go.id='cine-go';go.hidden=true;go.append(hide(mk('i','','🎬')),mk('span','','영상 보기'));document.body.append(go);
const rest=document.getElementById('p-rest');if(rest){const b=btn('','극장에서 영상 보기');b.id='v-cine';rest.append(b);b.onclick=()=>open(b)}
const spot=new T.Vector3();function near(){if(H.mode()!=='dock')return false;const b=H.boat();spot.set(CX,0,CZ-14);P.group.localToWorld(spot);return Math.hypot(b.x-spot.x,b.z-spot.z)<19}
setInterval(()=>{go.hidden=!near()||dlg.open},400);go.onclick=()=>open(go);
/** 화면을 톡 쳤는가. healing.js가 바다나 바닥보다 먼저 묻는다. */
const at=new T.Vector3();function tap(ray){const h=ray.intersectObject(face,false)[0];if(!h||h.distance>170)return false;face.getWorldPosition(at);open(null);return true}
// ── 재생창 ──
const dlg=mk('dialog','');dlg.id='cine';dlg.setAttribute('aria-labelledby','cine-t');const top=mk('div','cine-top'),ti=mk('h2','','독도 코리아 극장'),shut=btn('','나가기'),stage=mk('div','cine-stage'),now=mk('p','cine-now'),out=mk('a','cine-out','유튜브에서 보기'),list=mk('div','cine-list');ti.id='cine-t';now.setAttribute('role','status');out.target='_blank';out.rel='noopener noreferrer';top.append(ti,shut);const line=mk('div','cine-line');line.append(now,out);dlg.append(top,stage,line,list);document.body.append(dlg);
let items=null,busy=false,failed=false,cur='',back=null,got=0;const DAY=new Intl.DateTimeFormat('ko-KR',{timeZone:'Asia/Seoul',year:'numeric',month:'long',day:'numeric'});
function play(id,title){cur=id;stage.textContent='';const f=mk('iframe');f.title=title;f.src=player(id);f.setAttribute('allow','autoplay; encrypted-media; picture-in-picture; fullscreen');f.setAttribute('referrerpolicy','strict-origin-when-cross-origin');f.allowFullscreen=true;stage.append(f);now.textContent=title;out.href=watch(id);draw();stage.scrollIntoView({block:'nearest'})}
function poster(){stage.textContent='';const b=btn('cine-poster','');b.append(hide(mk('i','','▶')),mk('b','','독도 라이브 보기'),mk('small','','독도 코리아 24시간 방송'));b.onclick=()=>play('live','독도 라이브');stage.append(b);now.textContent='보고 싶은 영상을 골라 보세요';out.href=HOME}
function draw(){list.textContent='';const row=(id,t,sub,img)=>{const b=btn('cine-item',''),w=mk('span','cine-pic');if(img){const i=mk('img');i.alt='';i.loading='lazy';i.referrerPolicy='no-referrer';i.src=img;i.onerror=()=>i.remove();w.append(i)}else w.append(hide(mk('i','','📡')));const x=mk('span','cine-txt');x.append(mk('b','',t),mk('small','',id===cur?'지금 보고 있어요':sub));b.append(w,x);if(id===cur)b.setAttribute('aria-current','true');b.onclick=()=>play(id,t);list.append(b)};
 row('live','독도 라이브','독도 코리아 24시간 방송');if(items&&items.length)items.forEach(v=>row(v.id,v.title,DAY.format(new Date(v.published)),'https://i.ytimg.com/vi/'+v.id+'/mqdefault.jpg'));else{const p=mk('p','cine-wait',busy?'최근 영상을 불러오는 중이에요':failed?'최근 영상을 불러오지 못했어요. 유튜브에서는 볼 수 있어요.':'');if(p.textContent)list.append(p)}}
async function pull(){if(busy||items&&items.length&&Date.now()-got<9e5)return;busy=true;failed=false;draw();const c=new AbortController(),t=setTimeout(()=>c.abort(),10000);try{const r=await fetch('/api/channel',{credentials:'omit',signal:c.signal});items=r.ok?tidy(await r.json()):[];got=Date.now()}catch(e){items=[]}clearTimeout(t);busy=false;failed=!items.length;if(dlg.open)draw()}
function open(from){if(dlg.open)return;back=from;cur='';poster();draw();go.hidden=true;H.startAudio();H.hush(true);H.rest3d(true);dlg.showModal();shut.focus();pull()}
function close(){if(dlg.open)dlg.close()}shut.onclick=close;
dlg.addEventListener('close',()=>{stage.textContent='';cur='';H.hush(false);H.rest3d(false);if(back&&!back.hidden)back.focus({preventScroll:true});back=null});
root.DokdoCinema={tap,open:()=>open(null),close,near,state:()=>({open:dlg.open,cur,n:items?items.length:0}),face};
})(typeof window!=='undefined'?window:globalThis);
