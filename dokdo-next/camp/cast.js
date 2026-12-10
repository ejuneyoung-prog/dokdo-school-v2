// 낚시 띠와 찌(위탁 3호, 12/10 교수님: "낚시하는 동안 시야가 다 가려지는 게 아쉽다", "찌 부분만 밑으로", "실제 낚싯줄을 던질 수 있으면").
// 낚싯줄을 던지면 대황 판이 화면 아래의 낮은 띠로 접히고, 바다에 찌가 날아가 뜬다. 입질이 오면 찌가 잠기며 위에 !가 뜬다.
// 낚시 규칙·숫자·기록은 healing.js 그대로다. 이 파일은 모습만 바꾸고 아무것도 저장하거나 보내지 않는다.
(function(){
'use strict';
const H=window.DokdoHeal,$=q=>document.querySelector(q),deck=$('#deck'),body=$('#d-body');if(!H||!deck||!body)return;
const SAY=['','찌를 보고 있어요 · !가 뜨면 누르세요','물었어요! 지금 누르세요','공이 라임 칸에 올 때 누르세요'];
let s=0,slim=false;
// ── 띠 ──
const row=document.createElement('div');row.id='cast-row';
const wide=document.createElement('button');wide.id='cast-wide';wide.type='button';wide.textContent='판 펼치기';
const stop=document.createElement('button');stop.id='cast-stop';stop.type='button';stop.textContent='낚시 그만하기';
row.append(wide,stop);deck.append(row);
function paint(){deck.classList.toggle('fishing',slim);deck.classList.toggle('fight',slim&&s===3);document.body.classList.toggle('casting',slim&&!deck.hidden);
 const old=$('#cast-say');if(old)old.remove();
 if(slim&&!s){const c=body.querySelector('.cast');if(!c||c.disabled){slim=false;deck.classList.remove('fishing');document.body.classList.remove('casting')}}// 오늘 몫을 다 낚았으면 넓은 판으로
 if(slim){const p=document.createElement('p');p.id='cast-say';p.setAttribute('role','status');p.textContent=s?SAY[s]:'한 번 더 던져 보세요';body.prepend(p)}}
// 펼치기: 겨루는 중이 아니면 넓은 판으로 돌아간다(낚시는 이어진다).
wide.onclick=()=>{slim=false;paint();const c=body.querySelector('.cast');if(c)c.focus()};
stop.onclick=()=>{slim=false;paint();$('#d-close').click()};
addEventListener('dokdo-heal-fish',e=>{const was=s;s=e.detail.s|0;if(s>0&&was===0)slim=true;// 던지는 순간 접는다
 if(!H.fishing||!H.fishing())slim=false;paint();bob(was)});
new MutationObserver(()=>{if(deck.hidden){s=0;slim=false;paint();bob(0)}}).observe(deck,{attributes:true,attributeFilter:['hidden']});
window.DokdoCast={state:()=>({s,slim}),float:()=>F?{on:F.g.visible,x:F.g.position.x,y:F.g.position.y,z:F.g.position.z,mark:F.mark.visible,land:!!H.hit(F.g.position.x,F.g.position.z)}:null};
// ── 찌(3D) ──
let F=null,raf=0,castAt=0,from=null,to=null,off=null;
function make(){if(F||!H.three)return;const X=H.three(),T=X.T;if(!T)return;
 const g=new T.Group(),red=new T.MeshStandardMaterial({color:0xFF5A4E,roughness:.5}),wh=new T.MeshStandardMaterial({color:0xFFFFFF,roughness:.5});
 const top=new T.Mesh(new T.SphereGeometry(.6,12,8,0,Math.PI*2,0,Math.PI/2),red),low=new T.Mesh(new T.SphereGeometry(.6,12,8,0,Math.PI*2,Math.PI/2,Math.PI/2),wh),pin=new T.Mesh(new T.CylinderGeometry(.07,.07,1.1,5),red);pin.position.y=.9;g.add(top,low,pin);
 const cv=document.createElement('canvas');cv.width=cv.height=96;const c=cv.getContext('2d');c.fillStyle='#B6D80C';c.beginPath();c.arc(48,48,44,0,Math.PI*2);c.fill();c.fillStyle='#232528';c.font='700 68px sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText('!',48,52);
 const tx=new T.CanvasTexture(cv);if(T.SRGBColorSpace)tx.colorSpace=T.SRGBColorSpace;const mark=new T.Sprite(new T.SpriteMaterial({map:tx,depthTest:false}));mark.scale.set(3.2,3.2,1);mark.position.y=3.6;mark.visible=false;g.add(mark);
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.BufferAttribute(new Float32Array(6),3));const line=new T.Line(geo,new T.LineBasicMaterial({color:0xFFFFFF,transparent:true,opacity:.7}));line.frustumCulled=false;
 g.visible=line.visible=false;X.scene.add(g,line);F={g,mark,line,geo,who:X.boat.userData.who,v:new T.Vector3()}}
// 찌 자리: 지금 화면에 보이는 바다 가운데 선장에게서 너무 멀지 않은 곳. 못 찾으면 선장 둘레에서 바다 쪽을 찾는다.
function spot(px,pz){const cam=H.cam&&H.cam(),T=H.three().T,lim=H.seated&&H.seated()?150:34;
 if(cam){const ray=new T.Raycaster(),pl=new T.Plane(new T.Vector3(0,1,0),0),v=new T.Vector3(),n=new T.Vector2();
  const free=Math.min(1,Math.max(.3,deck.getBoundingClientRect().top/innerHeight));// 띠 위쪽, 가려지지 않은 화면에서 찾는다
  for(const fy of[.66,.54,.78,.42,.9])for(const a of[.72,.28,.6,.4,.5,.85,.15]){const b=free*fy;n.set(a*2-1,-b*2+1);ray.setFromCamera(n,cam);
   if(ray.ray.intersectPlane(pl,v)){const d=Math.hypot(v.x-px,v.z-pz);if(d>7&&d<lim&&!H.hit(v.x,v.z))return[v.x,v.z]}}}
 const c=H.map?H.map().ctr:[px-1,pz],base=Math.atan2(pz-c[1],px-c[0]);
 for(const r of[12,15,9,18,24,32,44])for(const d of[0,.4,-.4,.8,-.8,1.2,-1.2,1.7,-1.7,2.3,-2.3,3.1]){const x=px+Math.cos(base+d)*r,z=pz+Math.sin(base+d)*r;if(!H.hit(x,z))return[x,z]}return null}
function hand(){F.who.getWorldPosition(F.v);return[F.v.x,F.v.y+4.2,F.v.z]}
function bob(was){make();if(!F)return;const on=s>0&&H.fishing&&H.fishing();
 if(!on){F.g.visible=F.line.visible=F.mark.visible=false;to=null;return}
 if(!to||was===0){const h=hand(),p=spot(h[0],h[2]);if(!p){F.g.visible=F.line.visible=false;return}from=h;off=[p[0]-h[0],p[1]-h[2]];to=p;castAt=performance.now();F.g.scale.setScalar(Math.max(1,Math.min(7,Math.hypot(off[0],off[1])/16)))}// 멀리 뜬 찌는 크게 그려 휴대폰에서도 보이게
 F.g.visible=F.line.visible=true;F.mark.visible=s===2;if(!raf)raf=requestAnimationFrame(frame)}
function frame(n){raf=0;if(!F||!F.g.visible||!to)return;const calm=H.calm&&H.calm(),h=hand(),k=calm?1:Math.min(1,(n-castAt)/650);
 to=[h[0]+off[0],h[2]+off[1]];// 배가 움직이면 찌도 따라온다
 let x=to[0],y=.15,z=to[1];
 if(k<1){x=h[0]+(to[0]-h[0])*k;z=h[2]+(to[1]-h[2])*k;y=h[1]*(1-k)+.15*k+Math.sin(k*Math.PI)*5}// 포물선으로 날아간다
 else if(!calm)y+=s===2?-.45+Math.sin(n*.03)*.12:s===3?-.3+Math.sin(n*.02)*.25:Math.sin(n*.004)*.12;// 입질·겨루기에는 잠기며 떤다
 else if(s>=2)y-=.4;
 F.g.position.set(x,y,z);const a=F.geo.attributes.position.array;a[0]=h[0];a[1]=h[1];a[2]=h[2];a[3]=x;a[4]=y+.6;a[5]=z;F.geo.attributes.position.needsUpdate=true;
 raf=requestAnimationFrame(frame)}
})();
