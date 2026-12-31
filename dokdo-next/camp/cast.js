// 낚시 띠와 찌(위탁 3호, 12/10 교수님: "낚시하는 동안 시야가 다 가려지는 게 아쉽다", "찌 부분만 밑으로", "실제 낚싯줄을 던질 수 있으면").
// 낚싯줄을 던지면 대황 판이 화면 아래의 낮은 띠로 접히고, 바다에 찌가 날아가 뜬다. 입질이 오면 찌가 잠기며 위에 !가 뜬다.
// 낚시 규칙·숫자·기록은 healing.js 그대로다. 이 파일은 모습만 바꾸고 아무것도 저장하거나 보내지 않는다.
(function(){
'use strict';
const H=window.DokdoHeal,$=q=>document.querySelector(q),deck=$('#deck'),body=$('#d-body');if(!H||!deck||!body)return;
const SAY=['','찌를 보고 있어요 · !가 뜨면 누르세요','물었어요! 지금 누르세요','공이 라임 칸에 올 때 누르세요'];
let s=0,slim=false,fixing=false,big=0;
// ── 띠 ──
const row=document.createElement('div');row.id='cast-row';
const wide=document.createElement('button');wide.id='cast-wide';wide.type='button';wide.textContent='판 펼치기';
const stop=document.createElement('button');stop.id='cast-stop';stop.type='button';stop.textContent='낚시 그만하기';
row.append(wide,stop);deck.append(row);
function paint(){deck.classList.toggle('fishing',slim);deck.classList.toggle('fight',slim&&s===3);document.body.classList.toggle('casting',slim&&!deck.hidden);
 const old=$('#cast-say');if(old)old.remove();
 if(slim&&!s){const c=body.querySelector('.cast');if(!c||c.disabled){slim=false;deck.classList.remove('fishing');document.body.classList.remove('casting')}}// 오늘 몫을 다 낚았으면 넓은 판으로
 if(slim){const p=document.createElement('p');p.id='cast-say';p.setAttribute('role','status');p.textContent=s===3&&big?'대물이다! 별 '+big+'개 · 공이 라임 칸에 올 때 누르세요':s?SAY[s]:'바다를 톡 치면 그 자리로 던져요';if(s===3&&big)p.className='big';body.prepend(p)}
 if(!slim)unshoulder()}
// 펼치기: 겨루는 중이 아니면 넓은 판으로 돌아간다(낚시는 이어진다).
wide.onclick=()=>{slim=false;paint();const c=body.querySelector('.cast');if(c)c.focus()};
stop.onclick=()=>{slim=false;paint();$('#d-close').click()};
addEventListener('dokdo-heal-fish',e=>{const was=s,wasFix=fixing;s=e.detail.s|0;fixing=!!e.detail.fix;big=e.detail.big|0;if(s>0&&was===0)slim=true;// 던지는 순간 접는다
 if(fixing)slim=false;else if(wasFix)slim=true;// 줄 고치기 문제(12/21)는 넓은 판에서 풀고, 끝나면 다시 띠로 돌아온다
 if(!H.fishing||!H.fishing())slim=false;paint();bob(was)});
new MutationObserver(()=>{if(deck.hidden){s=0;slim=false;fixing=false;paint();bob(0)}}).observe(deck,{attributes:true,attributeFilter:['hidden']});
window.DokdoCast={state:()=>({s,slim,shoulder:!!shot}),float:()=>F?{on:F.g.visible,x:F.g.position.x,y:F.g.position.y,z:F.g.position.z,mark:F.mark.visible,land:!H.wet(F.g.position.x,F.g.position.z)}:null};
// ── 찌(3D) ──
let F=null,raf=0,castAt=0,from=null,to=null,off=null,aim=null;
function make(){if(F||!H.three)return;const X=H.three(),T=X.T;if(!T)return;
 const g=new T.Group(),red=new T.MeshStandardMaterial({color:0xFF5A4E,roughness:.5}),wh=new T.MeshStandardMaterial({color:0xFFFFFF,roughness:.5});
 const top=new T.Mesh(new T.SphereGeometry(.6,12,8,0,Math.PI*2,0,Math.PI/2),red),low=new T.Mesh(new T.SphereGeometry(.6,12,8,0,Math.PI*2,Math.PI/2,Math.PI/2),wh),pin=new T.Mesh(new T.CylinderGeometry(.07,.07,1.1,5),red);pin.position.y=.9;g.add(top,low,pin);
 const cv=document.createElement('canvas');cv.width=cv.height=96;const c=cv.getContext('2d');c.fillStyle='#B6D80C';c.beginPath();c.arc(48,48,44,0,Math.PI*2);c.fill();c.fillStyle='#232528';c.font='700 68px sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText('!',48,52);
 const tx=new T.CanvasTexture(cv);if(T.SRGBColorSpace)tx.colorSpace=T.SRGBColorSpace;const mark=new T.Sprite(new T.SpriteMaterial({map:tx,depthTest:false}));mark.scale.set(3.2,3.2,1);mark.position.y=3.6;mark.visible=false;g.add(mark);
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.BufferAttribute(new Float32Array(6),3));const line=new T.Line(geo,new T.LineBasicMaterial({color:0xFFFFFF,transparent:true,opacity:.7}));line.frustumCulled=false;
 g.visible=line.visible=false;X.scene.add(g,line);F={g,mark,line,geo,who:X.boat.userData.who,v:new T.Vector3()}}
// 찌 자리: 지금 화면에 보이는 바다 가운데 선장에게서 너무 멀지 않은 곳. 못 찾으면 선장 둘레에서 바다 쪽을 찾는다.
function spot(px,pz){const cam=H.cam&&H.cam(),T=H.three().T,seat=H.seated&&H.seated(),lim=34;
 // 땅에서: 보고 있는 쪽 바다로, 선착장 끝에 가려지지 않을 만큼 멀리 던진다.
 if(seat){const y=H.view().yaw;for(const r of[46,52,40,58,64,34,28,22])for(const d of[0,.3,-.3,.6,-.6,1,-1,1.5,-1.5,2.1,-2.1,2.7,-2.7,3.1]){const x=px-Math.sin(y+d)*r,z=pz-Math.cos(y+d)*r;if(H.wet(x,z))return[x,z]}return null}
 if(cam){const ray=new T.Raycaster(),pl=new T.Plane(new T.Vector3(0,1,0),0),v=new T.Vector3(),n=new T.Vector2();
  const free=Math.min(1,Math.max(.3,deck.getBoundingClientRect().top/innerHeight));// 띠 위쪽, 가려지지 않은 화면에서 찾는다
  for(const fy of[.66,.54,.78,.42,.9])for(const a of[.72,.28,.6,.4,.5,.85,.15]){const b=free*fy;n.set(a*2-1,-b*2+1);ray.setFromCamera(n,cam);
   if(ray.ray.intersectPlane(pl,v)){const d=Math.hypot(v.x-px,v.z-pz);if(d>7&&d<lim&&H.wet(v.x,v.z))return[v.x,v.z]}}}
 const c=H.map?H.map().ctr:[px-1,pz],base=Math.atan2(pz-c[1],px-c[0]);
 for(const r of[12,15,9,18,24,32,44])for(const d of[0,.4,-.4,.8,-.8,1.2,-1.2,1.7,-1.7,2.3,-2.3,3.1]){const x=px+Math.cos(base+d)*r,z=pz+Math.sin(base+d)*r;if(H.wet(x,z))return[x,z]}return null}
function hand(){F.who.getWorldPosition(F.v);return[F.v.x,F.v.y+.85,F.v.z]}
function bob(was){make();if(!F)return;const on=s>0&&H.fishing&&H.fishing();
 if(!on){F.g.visible=F.line.visible=F.mark.visible=false;to=null;return}
 if(!to||was===0||aim){const h=hand(),p=aim||spot(h[0],h[2]);aim=null;if(!p){F.g.visible=F.line.visible=false;return}from=h;off=[p[0]-h[0],p[1]-h[2]];to=p;castAt=performance.now();F.g.scale.setScalar(Math.max(.45,Math.min(4,Math.hypot(off[0],off[1])/22)));shoulder()}// 멀리 뜬 찌는 크게 그려 휴대폰에서도 보이게
 F.g.visible=F.line.visible=true;F.mark.visible=s===2;if(!raf)raf=requestAnimationFrame(frame)}
function frame(n){raf=0;if(!F||!F.g.visible||!to)return;const calm=H.calm&&H.calm(),h=hand(),k=calm?1:Math.min(1,(n-castAt)/650);
 to=[h[0]+off[0],h[2]+off[1]];// 배가 움직이면 찌도 따라온다
 let x=to[0],y=.15,z=to[1];
 if(k<1){x=h[0]+(to[0]-h[0])*k;z=h[2]+(to[1]-h[2])*k;y=h[1]*(1-k)+.15*k+Math.sin(k*Math.PI)*5}// 포물선으로 날아간다
 else if(!calm)y+=s===2?-.45+Math.sin(n*.03)*.12:s===3?-.3+Math.sin(n*.02)*.25:Math.sin(n*.004)*.12;// 입질·겨루기에는 잠기며 떤다
 else if(s>=2)y-=.4;
 F.g.position.set(x,y,z);const a=F.geo.attributes.position.array;a[0]=h[0];a[1]=h[1];a[2]=h[2];a[3]=x;a[4]=y+.6;a[5]=z;F.geo.attributes.position.needsUpdate=true;
 raf=requestAnimationFrame(frame)}
// ── 던질 자리 고르기와 낚시 시점(12/10 교수님: "포인트를 잡고", "1인칭이 된다든지") ──
// 띠가 떠 있는 동안 바다를 톡 치면 그 자리로 던진다(기다리는 중이면 찌를 옮긴다). healing.js가 톡 친 자리를 물어본다. true면 배를 보내지 않는다.
const LIM=()=>H.seated&&H.seated()?80:60;
function tap(cx,cy){if(!slim||deck.hidden)return false;if(s>=2)return true;make();if(!F||!H.cam)return true;
 const T=H.three().T,ray=new T.Raycaster(),v=new T.Vector3();ray.setFromCamera(new T.Vector2(cx/innerWidth*2-1,-cy/innerHeight*2+1),H.cam());
 if(!ray.ray.intersectPlane(new T.Plane(new T.Vector3(0,1,0),0),v)||!H.wet(v.x,v.z))return true;
 const h=hand(),d=Math.hypot(v.x-h[0],v.z-h[2]);if(d<5)return true;if(d>LIM()){H.toast('조금 더 가까운 바다를 눌러 주세요');return true}
 aim=[v.x,v.z];if(s===1){bob(1);return true}
 const c=body.querySelector('.cast');if(c&&!c.disabled)c.click();else aim=null;return true}
window.DokdoCast.tap=tap;
// 낚시 시점: 선장 어깨 너머로 찌를 본다. 끝나면 보던 각도로 돌아간다. 끌어서 돌리는 것은 그대로 된다.
let shot=null,vraf=0,home=null;
function glide(to,done){if(!H.view)return;const a=H.view(),t0=performance.now(),calm=H.calm&&H.calm();let dy=to.yaw-a.yaw;dy=Math.atan2(Math.sin(dy),Math.cos(dy));
 cancelAnimationFrame(vraf);const step=n=>{const k=calm?1:Math.min(1,(n-t0)/700),e=k*k*(3-2*k);H.view({yaw:a.yaw+dy*e,pitch:a.pitch+(to.pitch-a.pitch)*e,dist:a.dist+(to.dist-a.dist)*e});if(k<1)vraf=requestAnimationFrame(step);else if(done)done()};vraf=requestAnimationFrame(step)}
// 각도 후보 가운데 찌가 화면 안, 띠 위쪽에 보이는 첫 후보를 고른다(healing.js의 카메라 식과 같은 계산).
function shoulder(){if(!H.view||!to||!F)return;const h=hand();if(!shot)shot={v:home||H.view(),m:H.mode?H.mode():null};// 돌아가는 중에 다시 던지면 돌아가려던 각도를 기억한다
 const X=H.three(),T=X.T,c=H.cam&&H.cam(),seat=H.seated&&H.seated(),b=H.boat?H.boat():{x:h[0],z:h[2]},base=seat?X.quay.y:0,L=H.lens(),d=Math.hypot(to[0]-h[0],to[1]-h[2]);
 const half=c?Math.atan(Math.tan(c.fov*Math.PI/360)*c.aspect):.3,back=Math.atan2(h[0]-to[0],h[2]-to[1]),d0=seat?Math.max(7,Math.min(24,d*.25+2)):Math.max(13,Math.min(40,d*.4+5));
 const top=Math.min(.9,Math.max(.3,(deck.getBoundingClientRect().top-64)/innerHeight));let best={yaw:back+Math.min(.4,half*.5),pitch:.2,dist:d0};
 if(c){const k=c.clone(),v=new T.Vector3(),aim=new T.Vector3();
  find:for(const dist of[d0,d0*1.4,d0*1.9])for(const pitch of[.2,.12,.3,.06,.42,.55,.72,.9])for(const sd of[.5,-.5,.25,-.25,0]){const yaw=back+sd*Math.min(.8,half),rd=Math.cos(pitch)*dist;
   k.position.set(b.x+Math.sin(yaw)*rd,Math.max(base+L.low,Math.sin(pitch)*dist+L.up+base),b.z+Math.cos(yaw)*rd);aim.set(b.x,base+L.aim+Math.max(0,.04-pitch)*dist*2.4,b.z);k.lookAt(aim);k.updateMatrixWorld();
   v.set(to[0],0,to[1]).project(k);const sx=(v.x+1)/2,sy=(1-v.y)/2;if(v.z<1&&sx>.1&&sx<.9&&sy>.16&&sy<top){best={yaw,pitch,dist};break find}}}
 glide(best)}
function unshoulder(){if(!shot)return;const b=shot;shot=null;if(H.mode&&H.mode()!==b.m)return;home=b.v;glide(b.v,()=>{home=null})}
})();
