/* 독도에서 살아남기의 움직이는 배경(1/1 교수님: "월드 거 쓰자. 정지돼 있으니까 몰입이 잘 안 돼").
   독도 코리아 월드의 섬·바다·하늘(camp/world3d.js, camp/world.bin)을 그대로 쓰고, 동도 선착장 자리에 가족과 모닥불을 올린다.
   3D를 켤 수 없거나 버거운 기기에서는 아무것도 하지 않는다. 그때는 survival.js가 예전 그림을 그대로 그린다.
   섬은 모양을 본떠 만든 모형이고, 선착장의 모닥불과 천막, 발전기는 놀이 속 이야기다. 아무것도 보내지 않는다. */
(function(root){
'use strict';
const VIEW=262*Math.PI/180;/* 바라보는 쪽: 서쪽 바다와 서도 남쪽 끝. 하늘과 해넘이가 보인다 */
const CAMP=[5,2.9,137.5],HOUSE=[-83.5,-16.3],LIGHT=[253.2,221.9];/* 월드의 선착장, 서도 주민숙소, 동도 등대 자리 */
const mix=(a,b,t)=>a+(b-a)*t,n01=v=>Math.max(0,Math.min(1,v)),clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function start(cv,opt){
 const T=root.THREE,W=root.DokdoWorld3D;if(!T||!W||!cv)return null;opt=opt||{};let r;
 try{r=new T.WebGLRenderer({canvas:cv,antialias:true,powerPreference:'low-power'});}catch(e){return null;}
 let ratio=Math.min(root.devicePixelRatio||1,2);r.setPixelRatio(ratio);r.outputColorSpace=T.SRGBColorSpace;
 const s=new T.Scene(),cam=new T.PerspectiveCamera(46,1,.5,20000),V=(x,y,z)=>new T.Vector3(x,y,z);
 const skyU={d:{value:0},n:{value:0},g:{value:0},s:{value:V(0,1,0)},big:{value:0}},seaU={t:{value:0},f:{value:null},d:skyU.d,n:skyU.n,g:skyU.g,s:skyU.s,mo:{value:V(0,1,0)},ml:{value:0}};
 s.add(new T.Mesh(new T.SphereGeometry(15000,48,24),new T.ShaderMaterial({uniforms:skyU,side:T.BackSide,depthWrite:false,fog:false,...W.DOME})));
 const sea=W.sea(T,seaU);s.add(sea);
 /* 하늘(1/1 교수님: "하늘도 좀 보였으면"): 밤에는 낮은 달과 별이 뜬다 */
 const MO=W.moon?W.moon(T,skyU.s):null;if(MO){MO.mesh.scale.setScalar(300);MO.mesh.visible=false;s.add(MO.mesh);}
 const starM=new T.PointsMaterial({color:0xdfe8ff,size:2.1,sizeAttenuation:false,transparent:true,opacity:0,depthWrite:false,fog:false}),stars=(()=>{const p=[];let sd=5;const rn=()=>{sd=(sd*16807)%2147483647;return sd/2147483647;};for(let i=0;i<420;i++){const a=rn()*Math.PI*2,e=Math.asin(.04+rn()*.95),c=Math.cos(e);p.push(Math.sin(a)*c*11000,Math.sin(e)*11000,Math.cos(a)*c*11000);}const q=new T.BufferGeometry();q.setAttribute('position',new T.Float32BufferAttribute(p,3));const m=new T.Points(q,starM);m.frustumCulled=false;m.visible=false;return m;})();s.add(stars);
 const sun=new T.DirectionalLight(0xfff0dc,2.3),hemi=new T.HemisphereLight(0xdfeeff,0x8a7a6a,1.5);s.add(sun,hemi);s.fog=new T.Fog(new T.Color('#ccdde9'),1800,9000);
 /* 자리 잡기: 선착장 끝에서 서쪽 바다를 바라본다. F 앞, R 오른쪽. 동도는 등 뒤에 있다 */
 const C=V(...CAMP),F=V(Math.sin(VIEW),0,-Math.cos(VIEW)),R=V(-F.z,0,F.x),U=V(0,1,0),at=(r_,f,y)=>C.clone().addScaledVector(R,r_).addScaledVector(F,f).add(V(0,y||0,0));
 const std=(c,ro,extra)=>new T.MeshStandardMaterial({color:c,roughness:ro==null?.85:ro,...extra}),yaw=Math.atan2(F.x,F.z);
 const camp=new T.Group();s.add(camp);
 {const slab=new T.Mesh(new T.BoxGeometry(34,7,46),std(0x8f8f8a,.95));slab.position.copy(at(0,-11,-3.5));slab.rotation.y=yaw;camp.add(slab);const way=new T.Mesh(new T.BoxGeometry(14,7,120),std(0x86867f,.95));way.position.copy(at(0,-90,-3.6));way.rotation.y=yaw;camp.add(way);
  for(let i=-2;i<=2;i++){const b=new T.Mesh(new T.CylinderGeometry(.32,.38,.9,10),std(0x2c2f33,.6));b.position.copy(at(i*6.5,10.6,.45));camp.add(b);}}
 /* 식구: 나무 인형 모습. 누우면 옆으로 눕고, 나가면 보이지 않는다 */
 /* 앞(+z)이 어느 쪽을 보는지 각도로 바로 잰다. lookAt 뒤의 rotation.y만 쓰면 뒤쪽을 볼 때 값이 접혀 모두 한쪽만 보게 된다(1/1 교수님: "왜 다 한쪽 방향만 보고 있어?") */
 const facing=(from,to)=>Math.atan2(to.x-from.x,to.z-from.z);
 const crew={},CAP=root.DokdoCaptain;let tentG=null;
 function person(id,seed,look,h,r_,f){const g=new T.Group(),who=new T.Group(),k=h/6.9;
  const body=new T.Mesh(new T.SphereGeometry(1.7,14,10),std(0x4f7fb5,.85));body.scale.y=1.15;body.position.y=1.8;
  const head=new T.Mesh(new T.SphereGeometry(1.75,16,12),std(0xf2cfa8,.85));head.position.y=4.6;
  const hair=new T.Mesh(new T.SphereGeometry(1.86,16,12,0,Math.PI*2,0,1.45),std(0x3a2a22,.9));hair.position.y=4.72;hair.rotation.x=.18;who.add(body,head,hair);
  if(CAP){try{CAP.dress(who,seed,T);CAP.wear(who,look,T);}catch(e){}}who.scale.setScalar(k);g.add(who);
  g.position.copy(at(r_,f));const ry=facing(g.position,C);g.rotation.y=ry;g.userData={h,who,home:g.position.clone(),ry};camp.add(g);crew[id]=g;}
 person('dad',.13,{cut:0,hair:0,skin:2,top:3},2.3,-2.7,.9);person('mom',.55,{cut:2,hair:1,skin:1,top:1},2.15,-1.3,2.7);person('me',.81,{cut:1,hair:0,skin:1,top:0},1.7,2.7,.8);
 {const g=new T.Group(),fur=std(0xb89b6a,1),dk=std(0x8e744c,1),b=new T.Mesh(new T.SphereGeometry(.42,14,10),fur),hd=new T.Mesh(new T.SphereGeometry(.3,14,10),fur),mz=new T.Mesh(new T.SphereGeometry(.15,10,8),dk),tl=new T.Mesh(new T.SphereGeometry(.13,8,6),fur);
  b.scale.set(.85,.8,1.35);b.position.y=.5;hd.position.set(0,.86,.5);mz.position.set(0,.8,.78);tl.position.set(0,.78,-.62);g.add(b,hd,mz,tl);
  for(const x of[-1,1]){const e=new T.Mesh(new T.SphereGeometry(.13,8,6),dk);e.scale.set(.6,1.3,.8);e.position.set(x*.25,.86,.42);g.add(e);for(const z of[-.32,.36]){const l=new T.Mesh(new T.CylinderGeometry(.09,.09,.42,8),fur);l.position.set(x*.2,.2,z);g.add(l);}}
  g.position.copy(at(1.4,2.6));const ry=facing(g.position,C);g.rotation.y=ry;g.userData={h:.9,home:g.position.clone(),ry,tail:tl};camp.add(g);crew.dog=g;}
 /* 모닥불, 천막, 짐 */
 const fire=new T.Group();fire.position.copy(C);camp.add(fire);
 for(let i=0;i<5;i++){const l=new T.Mesh(new T.CylinderGeometry(.09,.11,1.15,7),std(0x3b2414,1));l.rotation.set(Math.PI/2-.35,i*1.257,0);l.position.y=.16;fire.add(l);}
 const fm=(c,o)=>new T.MeshBasicMaterial({color:c,transparent:true,opacity:o,fog:false,depthWrite:false,blending:T.AdditiveBlending}),cone=(r0,h)=>{const q=new T.ConeGeometry(r0,h,12,4,true);q.translate(0,h/2,0);return q;};
 const flame=new T.Mesh(cone(.42,1.25),fm(0xff7a1a,.8)),mid=new T.Mesh(cone(.3,.95),fm(0xffb347,.9)),core=new T.Mesh(cone(.17,.6),fm(0xfff1c0,1));flame.position.y=.12;mid.position.y=.14;core.position.y=.16;fire.add(flame,mid,core);
 const emb=[];for(let i=0;i<10;i++){const e=new T.Mesh(new T.SphereGeometry(.035,5,4),fm(0xffc36b,1));fire.add(e);emb.push(e);}
 const glowL=new T.PointLight(0xffa24a,0,36,1.5);glowL.position.set(0,1.2,0);fire.add(glowL);
 {const t=new T.Group(),cl=std(0xc9a348,.95,{side:T.DoubleSide,flatShading:true}),tent=new T.Mesh(new T.ConeGeometry(2.7,2.9,4,1,true),cl),door=new T.Mesh(new T.PlaneGeometry(1.1,1.7),std(0x3a2c18,1,{side:T.DoubleSide}));tent.position.y=1.45;tent.rotation.y=Math.PI/4;door.position.set(0,.85,1.32);door.rotation.x=-.58;t.add(tent,door);
  t.position.copy(at(-4.3,6.6));t.rotation.y=yaw+.35;camp.add(t);tentG=t;
  for(const[a,b,z,c] of[[4.1,5.6,.9,0x7a5a36],[5.2,6,.8,0x6a4c2c],[4.6,5.9,.7,0x8a6a40]]){const k=new T.Mesh(new T.BoxGeometry(z,z,z),std(c,1));k.position.copy(at(a,b,z/2+(c===0x8a6a40?.85:0)));k.rotation.y=yaw+a;camp.add(k);}}
 /* 등대(동도)와 서도의 불빛, 뗏목: 섬 모형을 받은 뒤에 놓는다 */
 const lampG=new T.Group(),beamM=new T.MeshBasicMaterial({color:0xfff2c0,transparent:true,opacity:0,depthWrite:false,fog:false,side:T.DoubleSide,blending:T.AdditiveBlending}),houseM=new T.MeshBasicMaterial({color:0xffc36b,transparent:true,opacity:0,fog:false});
 const seal=new T.Group();{const m=std(0x5a4a40,.22),hd=new T.Mesh(new T.SphereGeometry(.42,14,10),m),nz=new T.Mesh(new T.SphereGeometry(.2,10,8),m);hd.scale.set(1,.9,1.15);nz.position.set(0,-.02,.42);seal.add(hd,nz);for(const x of[-1,1]){const e=new T.Mesh(new T.SphereGeometry(.05,6,5),std(0x0a0a0a,.1));e.position.set(x*.17,.14,.36);seal.add(e);}seal.scale.setScalar(2.6);seal.visible=false;s.add(seal);}let sealK=0;
 const raft=new T.Group();raft.visible=false;s.add(raft,lampG);let sail=null,hull=null,lampY=90;
 const st={ready:false,dead:false,err:''};
 W.load(T,'world.bin',opt.base||'./camp/').then(m=>{
  const isl=new T.Mesh(m.island.geo,W.rock(T));s.add(isl);
  const p=m.island.geo.attributes.position;let y=0,hy=0;for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i);if(Math.abs(x-LIGHT[0])<14&&Math.abs(z-LIGHT[1])<14)y=Math.max(y,p.getY(i));if(Math.abs(x-HOUSE[0])<12&&Math.abs(z-HOUSE[1])<12)hy=Math.max(hy,p.getY(i));}lampY=y||90;
  const tw=new T.Mesh(new T.CylinderGeometry(1.5,2,9,12),std(0xf1f1ee,.6)),top=new T.Mesh(new T.SphereGeometry(1.5,12,10),new T.MeshBasicMaterial({color:0xfff2c0,fog:false}));tw.position.y=4.5;top.position.y=10;lampG.add(tw,top);lampG.userData.top=top;
  for(const k of[0,Math.PI]){const b=new T.Mesh(new T.ConeGeometry(16,260,16,1,true),beamM);b.geometry.translate(0,-130,0);b.rotation.set(0,k,Math.PI/2);b.position.y=10;lampG.add(b);}lampG.position.set(LIGHT[0],lampY,LIGHT[1]);
  const hs=new T.Mesh(new T.SphereGeometry(2.6,12,10),houseM);hs.position.set(HOUSE[0],(hy||14)+3,HOUSE[1]);s.add(hs);
  const wood=new T.MeshStandardMaterial({vertexColors:true,roughness:.9}),cloth=new T.MeshStandardMaterial({vertexColors:true,roughness:.95,side:T.DoubleSide});
  if(m.raft_hull){hull=new T.Mesh(m.raft_hull.geo,wood);raft.add(hull);}if(m.raft_sail){sail=new T.Mesh(m.raft_sail.geo,cloth);raft.add(sail);}
  raft.scale.setScalar(.62);raft.rotation.y=yaw+1.2;st.ready=true;
 }).catch(e=>{st.err=String(e&&e.message||e);st.dead=true;});
 if(W.pace)W.pace(r,ratio);
 /* 한 장면 그리기. o: t 시각(초), clock 0 낮 → 1 해 질 녘 → 2 밤, rough 바람, wet 비, tense 숨죽임, jolt 충격, home/down 식구, parts 재료, lamp 등대 걸음, beam SOS 번쩍, view 화면 */
 let w0=0,h0=0,slow=0,n0=0,lastT=0,look=0,far=0;const orb={y:0,p:0,z:1,held:false,idle:9},Fc=V(0,0,0),Rc=V(0,0,0);const K=[V(0,0,0),V(0,0,0),V(0,0,0)],sd=V(0,1,0),fogC=new T.Color(),greyC=new T.Color(),tmp=V(0,0,0),tgt=V(0,0,0);
 K[0].copy(F).multiplyScalar(-.45).addScaledVector(R,-.55).add(V(0,.85,0)).normalize();K[1].copy(F).applyAxisAngle(U,-.3).add(V(0,.07,0)).normalize();K[2].copy(F).applyAxisAngle(U,-.3).add(V(0,-.35,0)).normalize();
 let lastO=null;function frame(o){
  if(st.dead)return false;lastO=o;const w=Math.max(2,o.w|0),h=Math.max(2,o.h|0);if(w!==w0||h!==h0){w0=w;h0=h;r.setSize(w,h,false);cam.aspect=w/h;}
  const t=o.t,ck=clamp(o.clock,0,2),d=1-Math.abs(ck-1),n=clamp(ck-1,0,1),g=clamp(Math.max(o.rough*.85,o.wet*.6),0,1),dt=Math.min(.1,Math.max(0,t-lastT));lastT=t;
  skyU.d.value=clamp(d,0,1);skyU.n.value=n;skyU.g.value=g;seaU.t.value=o.calm?0:t;
  const a=ck<1?0:1,f=ck-a;sd.copy(K[a]).lerp(K[a+1]||K[2],a===1?f:f).normalize();skyU.s.value.copy(sd);seaU.mo.value.copy(F).applyAxisAngle(U,-.1).add(tmp.set(0,.062,0)).normalize();seaU.ml.value=.85*n;
  if(MO){MO.mesh.position.copy(seaU.mo.value).multiplyScalar(9000).add(cam.position);MO.u.o.value=n*(1-.9*g);MO.mesh.visible=MO.u.o.value>.02;}starM.opacity=n*n*(1-g);stars.visible=starM.opacity>.02;stars.position.copy(cam.position);
  sun.position.copy(ck<1.15?sd:seaU.mo.value).multiplyScalar(900).add(C);sun.color.setHex(n>.5?0x9fb4e6:d>.5?0xffc9a0:0xfff0dc);sun.intensity=(n>.5?.42:mix(2.3,1.15,clamp(d,0,1)))*(1-.5*g);hemi.intensity=mix(mix(1.5,.85,clamp(d,0,1)),.3,n)*(1-.35*g);
  fogC.setRGB(mix(mix(.80,.78,d),.05,n),mix(mix(.87,.66,d),.07,n),mix(mix(.91,.64,d),.14,n));greyC.setRGB(.5,.54,.58).multiplyScalar(1-.7*n);s.fog.color.copy(fogC).lerp(greyC,g*.8);s.fog.near=mix(1800,60,g);s.fog.far=mix(9000,1500,g);
  /* 모닥불 */
  const dark=clamp((ck-.4)/1.6,0,1),fl=1+Math.sin(t*9)*.09+Math.sin(t*21.3)*.07+o.rough*Math.sin(t*33)*.12;const lean=o.rough*(.3+.25*Math.sin(t*3.1));flame.scale.set(fl,fl*(1+Math.sin(t*13)*.14),fl);mid.scale.set(1,1+Math.sin(t*16+1)*.16,1);core.scale.setScalar(.9+.1*Math.sin(t*17));flame.rotation.z=mid.rotation.z=core.rotation.z=-lean;flame.rotation.y=t*2.3;mid.rotation.y=-t*3.1;
  emb.forEach((e,i)=>{const q=(t*(.28+i*.017)+i*.37)%1;e.position.set(Math.sin(t*1.3+i*2)*.18+lean*q*2.4,.5+q*2.6,Math.cos(t*1.1+i*1.7)*.18);e.material.opacity=1-q;e.visible=!o.calm;});glowL.intensity=(9+70*dark)*fl;
  /* 식구 */
  const sick=o.sick||[],seaP=at(0,60),wake=Object.keys(crew).filter(id=>o.home.includes(id)&&!o.down.includes(id)),beat=Math.floor(t/7),busy=o.tense>.2||o.rough>.5;
  let k0=0;for(const id in crew){const c=crew[id],u=c.userData,home=o.home.includes(id),down=o.down.includes(id),n=k0++;c.visible=home;if(!home){u.out=0;continue;}
   /* 보는 곳: 거의 늘 모닥불. 가끔 서로를 보거나 바다를 본다. 급한 밤에는 모두 바다를, 다투는 밤에는 서로를 본다 */
   const turn=(beat*7+n*3)%8,pal=crew[wake[(n+1+beat)%Math.max(1,wake.length)]],see=o.ev==='fight'&&pal&&pal!==c?pal.position:['horn','light','surge','crate','voice','barrel'].includes(o.ev)||o.rough>.7?seaP:!busy&&turn===0?seaP:!busy&&turn===3&&pal&&pal!==c?pal.position:C;
   /* 낮에는 한 사람씩 바다 쪽으로 몇 걸음 걸어가 살펴보고 돌아온다. 보리는 불 둘레를 어슬렁거린다 */
   const walk=!o.calm&&!down&&!busy&&!o.ev&&ck<1.2&&(id==='dog'?turn<4:id!=='me'&&turn===0)?1:0,old=u.out||0;u.out=old+(walk-old)*Math.min(1,dt*.7);
   tmp.copy(u.home);if(u.out>.01){if(id==='dog')tmp.lerp(at(Math.sin(t*.35)*3.1,1.6+Math.cos(t*.35)*2.2),u.out);else tmp.lerp(at(n*1.6-1.2,7.6),u.out);}
   const mx=tmp.x-c.position.x,mz=tmp.z-c.position.z,sp=dt>0?Math.hypot(mx,mz)/dt:0,moving=sp>.25&&sp<6;c.position.copy(tmp);if(u.who&&CAP&&CAP.stride)CAP.stride(u.who,moving&&!o.calm?Math.min(1,sp*.7):0,t*1000);
   const wantY=down?u.ry:moving?Math.atan2(mx,mz):facing(c.position,see);if(u.yaw==null)u.yaw=wantY;let dy=(wantY-u.yaw+Math.PI*3)%(Math.PI*2)-Math.PI;u.yaw+=dy*(o.calm?1:Math.min(1,dt*3.2));
   const shiver=sick.includes(id)&&!o.calm?Math.sin(t*38)*.014:0;
   /* 눕기: 불 쪽에 머리를 두고 등을 대고 눕는다. 아프면 떤다 */
   if(down){c.rotation.set(-Math.PI/2+.12,u.yaw+(id==='dog'?0:Math.PI*.5),shiver,'YXZ');c.position.y=u.home.y+(id==='dog'?.3:.3);if(id==='dog')c.rotation.set(0,u.yaw,Math.PI/2+shiver,'YXZ');else{c.position.x+=shiver;}}
   else c.rotation.set(Math.sin(t*1.1+u.h*7)*.025*(1+o.rough*3),u.yaw,Math.sin(t*.8+u.h*3)*.02*(1+o.rough*3),'YXZ');
   if(u.who&&CAP&&CAP.pose&&!down)CAP.pose(u.who,!busy&&!moving&&see===C&&n01(ck)>.3?.16:0,t*1000,true);
   if(u.tail)u.tail.position.x=Math.sin(t*9)*.09;}
  /* 뗏목: 재료가 생기면 선착장 옆 물 위에 뜬다 */
  const np=o.parts.length;raft.visible=st.ready&&np>0;if(raft.visible){const p=at(4.5,32),ty=W.waveAt?W.waveAt(p.x,p.z,t,g):0;raft.position.set(p.x,ty-.1,p.z);raft.rotation.x=Math.sin(t*.9)*.03*(1+g*2);raft.rotation.z=Math.sin(t*1.2+1)*.04*(1+g*2);if(sail)sail.visible=o.parts.includes('sail')||np>=3;}
  /* 수수께끼의 손님: 도움이 온 날, 물 위로 머리가 올라왔다 내려갔다 한다 */
  sealK+=((o.seal?1:0)-sealK)*Math.min(1,dt*.8);seal.visible=sealK>.03;if(seal.visible){const p=at(-3.5+Math.sin(t*.13)*2.5,35+Math.sin(t*.09)*3),/* 선착장 턱에 가리지 않게 서른 걸음 넘게 떨어진 물 위 */up=(Math.sin(t*.45)*.5+.5)*sealK;seal.position.set(p.x,(W.waveAt?W.waveAt(p.x,p.z,t,g):0)-1.1+up*1.75,p.z);seal.lookAt(C.x,seal.position.y+.4,C.z);}
  /* 등대와 서도 불빛 */
  const lit=o.lamp>=4;houseM.opacity=o.lamp>=2?(.35+.65*dark)*(.85+.15*Math.sin(t*6)):0;beamM.opacity=lit?(o.view==='sos'?clamp(o.beam,0,1)*.5+.08:.1+.2*dark):0;lampG.rotation.y=o.view==='sos'?yaw+Math.PI*.5:t*.55;if(lampG.userData.top)lampG.userData.top.material.color.setHex(lit?0xfff2c0:0x6f7377);
  /* 카메라: 천천히 떠다니고, 바람이 세면 흔들리고, 숨죽일 때는 다가간다. SOS를 보낼 때는 등대를 올려다본다 */
  look+=((o.view==='sos'?1:0)-look)*Math.min(1,dt*1.8);far+=((o.far||0)-far)*Math.min(1,dt*1.5+(lastT===t?1:0));const calm=o.calm?0:1,wide=w>h*1.15?.82:1;
  const tall=clamp(h/w,1,2.1),back=mix(mix(12.5,9.5,o.tense)*(.5+.5*tall),78,far)*wide,up=mix(3.1+1.0*tall,40,far);/* 손으로 돌려 보기(1/1 교수님: "살짝 돌려볼 수 있는 건 안 돼?", "줌인 줌아웃 손가락으로"): 모닥불을 가운데 두고 돈다. 손을 떼고 잠시 지나면 제자리로 천천히 돌아온다. 당겨 본 거리는 그대로 둔다. */
  if(!orb.held){orb.idle+=dt;if(orb.idle>(o.tense>.3||o.view==='sos'?.2:5)){const k=Math.min(1,dt*1.6);orb.y-=orb.y*k;orb.p-=orb.p*k;if(Math.abs(orb.y)<.002)orb.y=0;}}
  const cy=Math.cos(orb.y),sy=Math.sin(orb.y),bk=back*mix(orb.z,1,far),side=Math.sin(t*.11)*1.1*calm+mix(.6,-9,look),hi=Math.max(1.3,(up+Math.max(0,orb.p)*back)*mix(orb.z,1,far))+Math.sin(t*.17)*.25*calm;
  Fc.copy(F).multiplyScalar(cy).addScaledVector(R,sy);Rc.copy(R).multiplyScalar(cy).addScaledVector(F,-sy);
  cam.position.copy(C).addScaledVector(Rc,side).addScaledVector(Fc,-bk);cam.position.y+=hi;
  if(tentG){const ax=cam.position.x-C.x,az=cam.position.z-C.z,bx=tentG.position.x-C.x,bz=tentG.position.z-C.z;tentG.visible=(ax*bx+az*bz)/(Math.hypot(ax,az)*Math.hypot(bx,bz)+1e-6)<.72;}/* 천막이 식구를 가리는 쪽에서는 잠시 감춘다 */
  tgt.copy(C).addScaledVector(Rc,mix(.3,0,look)).addScaledVector(Fc,9);tgt.y+=2.5+Math.max(0,-orb.p)*26;/* 아래로 밀면 하늘을 올려다본다 */tgt.lerp(tmp.set(LIGHT[0],lampY+4,LIGHT[1]),look*.92);cam.lookAt(tgt);
  if(calm){const j=o.jolt*o.jolt;cam.rotation.z+=Math.sin(t*.31)*.004+o.rough*(Math.sin(t*1.6)*.016+Math.sin(t*4.4)*.006)+j*Math.sin(t*71)*.03;cam.rotation.x+=o.rough*Math.sin(t*5.3)*.004+j*Math.cos(t*83)*.02;}
  cam.fov=mix(46+8*(tall-1),40,o.tense)*(w>h*1.15?.8:1);const my=clamp(o.mid==null?h/2:o.mid,0,h);cam.setViewOffset(w,h,0,Math.round((h/2-my)*(1-look*.6)),w,h);cam.updateProjectionMatrix();
  if(sea.userData.follow)sea.userData.follow(cam);r.render(s,cam);
  /* 버거운 기기: 잠깐 재 보고 너무 느리면 그림으로 돌아간다 */
  if(st.ready&&!opt.force&&n0<90&&dt>0){slow+=dt;if(++n0===90&&slow/90>.07){st.dead=true;}}
  return true;
 }
 return{frame,turn(dy,dp){orb.y=(orb.y+dy+Math.PI*3)%(Math.PI*2)-Math.PI;orb.p=clamp(orb.p+dp,-.85,.9);orb.idle=0;},zoom(k){orb.z=clamp(orb.z*k,.5,1.9);orb.idle=0;},hold(v){orb.held=!!v;orb.idle=0;},orbit:()=>({yaw:orb.y,pitch:orb.p,zoom:orb.z,seal:+sealK.toFixed(2),sealY:+seal.position.y.toFixed(2)}),get ready(){return st.ready&&!st.dead;},get dead(){return st.dead;},get error(){return st.err;},pixel(){if(lastO)frame(lastO);const gl=r.getContext(),b=new Uint8Array(4);gl.readPixels(Math.floor(w0*ratio/2),Math.floor(h0*ratio*.6),1,1,gl.RGBA,gl.UNSIGNED_BYTE,b);return[...b];}};
}
root.DokdoSurvival3D={start};
})(window);
