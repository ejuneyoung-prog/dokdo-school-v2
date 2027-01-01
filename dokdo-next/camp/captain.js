// 선장 모습: 얼굴(눈·코·입), 팔과 손, 짧은 다리(11/20 교수님: "얼굴 랜덤하게 눈코입 있지? 팔다리도 있어야 한다").
// healing.js의 boat()가 만든 선장(몸통·머리·머리카락)에 덧붙인다. 그 파일에는 부르는 줄 하나만 있다(#49 상점 작업과 겹치지 않게).
// - 무작위지만 사람마다 늘 같다: 배 색(hue, 이 브라우저에 저장된 값, 다른 배는 그 사람의 값)을 씨앗으로 고른다. 들어올 때마다 바뀌지 않는다.
// - 얼굴은 카메라 쪽(배 뒤쪽, +z)을 본다. 배를 뒤에서 따라가는 화면에서도 얼굴이 보이도록.
// - 가볍게: 모양(geometry)과 재질(material)은 모든 선장이 함께 쓴다. 그래서 배를 지울 때 따로 버릴 것이 없다(함께 쓰는 것을 버리면 남의 선장이 깨짐).
// - 글자는 얼굴에 넣지 않는다. 피부·머리 색은 자연스러운 몇 가지에서 고른다.
(function(root){
'use strict';
// 씨앗 하나로 0~1 수를 차례로 낸다(mulberry32). 같은 씨앗이면 늘 같은 얼굴.
function rng(seed){let a=Math.floor((Number(seed)||0)*4294967296)>>>0;return()=>{a=a+0x6D2B79F5>>>0;let t=a;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296}}
const CUTS=['short','bob','tail'];
const EYES=['dot','smile','oval'],NOSE=['dot','tri','none'],MOUTH=['smile','open','line'];
const SKIN=[0xf2cfa8,0xe8b98f,0xd9a07a,0xb57e58,0xf6dcc4],HAIR=[0x3a2a22,0x2b2420,0x5a3a26,0x7a5532,0x4a3a30];
// 얼굴 고르기(순수 함수, 노드 시험).
function face(seed){const r=rng(seed),p=a=>a[Math.floor(r()*a.length)%a.length];return{eyes:p(EYES),nose:p(NOSE),mouth:p(MOUTH),cheeks:r()<.5,skin:p(SKIN),hair:p(HAIR),cut:p(CUTS)}}
const LIFT=.9;// 다리 자리만큼 몸을 올린다
let G=null;// 함께 쓰는 모양·재질(처음 부를 때 만든다)
function shared(T){if(G)return G;const ink=new T.MeshBasicMaterial({color:0x232528}),cheek=new T.MeshBasicMaterial({color:0xe9a2a0,transparent:true,opacity:.75});
 const arc=(r,a0)=>{const g=new T.TorusGeometry(r,.06,4,10,Math.PI);g.rotateZ(a0);return g};
 G={T,ink,cheek,skin:{},cloth:{},
  dot:new T.SphereGeometry(.17,8,6),oval:(()=>{const g=new T.SphereGeometry(.15,8,6);g.scale(1,1.6,.7);return g})(),
  eyeArc:arc(.2,0),// ∩ 웃는 눈
  noseDot:new T.SphereGeometry(.13,6,5),noseTri:(()=>{const g=new T.ConeGeometry(.15,.32,3);g.rotateX(Math.PI/2);return g})(),
  smile:arc(.38,Math.PI),// ∪
  open:(()=>{const g=new T.CircleGeometry(.36,10,Math.PI,Math.PI);return g})(),
  line:new T.BoxGeometry(.46,.08,.05),
  cheekG:new T.CircleGeometry(.24,10),
  arm:(()=>{const g=new T.CylinderGeometry(.44,.34,2.05,14);g.translate(0,-1.02,0);return g})(),
  hand:new T.SphereGeometry(.4,14,10),
  leg:(()=>{const g=new T.CylinderGeometry(.5,.42,1.25,14);g.translate(0,.78,0);return g})(),
  foot:(()=>{const g=new T.SphereGeometry(.5,14,10);g.scale(1,.72,1.45);return g})(),
  // 12/31 교수님 "몸도 너무 허접해": 달걀 몸통 대신 어깨·허리가 있는 점퍼, 깃, 소매 끝, 지퍼, 앞머리가 있는 머리
  coat:turn(T,[[.02,0],[1.2,0],[1.3,.2],[1.24,.75],[1.12,1.3],[1.16,1.85],[1.02,2.3],[.7,2.62],[.5,2.78],[.02,2.8]],1.62),
  hem:(()=>{const g=new T.TorusGeometry(1.24,.13,8,28);g.rotateX(Math.PI/2);return g})(),collar:(()=>{const g=new T.TorusGeometry(.66,.25,10,24);g.rotateX(Math.PI/2);return g})(),
  cuff:(()=>{const g=new T.TorusGeometry(.35,.1,8,16);g.rotateX(Math.PI/2);return g})(),zip:new T.BoxGeometry(.1,1.95,.06),pocket:new T.BoxGeometry(.62,.1,.08),
  // 1/1 새 몸
  eye:(()=>{const q=new T.SphereGeometry(.24,14,12);q.scale(1,1.32,.6);return q})(),brow:(()=>{const q=new T.CapsuleGeometry(.055,.36,3,8);q.rotateZ(Math.PI/2);return q})(),ear:(()=>{const q=new T.SphereGeometry(.34,12,10);q.scale(.5,1,.8);return q})(),neck:new T.CylinderGeometry(.42,.46,.5,14),
  patch:new T.CylinderGeometry(1.27,1.31,1.26,18,1,true,-.74,1.48),sleeve:(()=>{const q=new T.CylinderGeometry(.5,.56,1.05,16);q.translate(0,-.42,0);return q})(),hip:(()=>{const q=new T.SphereGeometry(1.0,18,12);q.scale(1,.5,.78);return q})(),
  shorts:(()=>{const q=new T.CylinderGeometry(.5,.58,1.1,16);q.translate(0,-.5,0);return q})(),shin:(()=>{const q=new T.CylinderGeometry(.34,.27,1.2,14);q.translate(0,-1.45,0);return q})(),sock:(()=>{const q=new T.CylinderGeometry(.31,.31,.42,14);q.translate(0,-1.88,0);return q})(),
  sole:(()=>{const q=new T.CylinderGeometry(.42,.42,.14,18);q.scale(1,1,1.5);return q})(),nape:(()=>{const q=new T.SphereGeometry(1.35,18,12);q.scale(1.12,.95,.75);return q})(),
  cap:(()=>{const g=new T.SphereGeometry(1.9,28,18,0,Math.PI*2,0,1.62);return g})(),lock:(()=>{const g=new T.SphereGeometry(.62,12,9);g.scale(1,.72,.6);return g})(),side:(()=>{const g=new T.SphereGeometry(.72,12,9);g.scale(.5,1.5,1);return g})(),tail:(()=>{const g=new T.SphereGeometry(.7,12,9);g.scale(.8,1.7,.8);g.translate(0,-.8,0);return g})(),
  shine:new T.MeshBasicMaterial({color:0xffffff}),spark:new T.SphereGeometry(.06,6,5),
  vest:turn(T,[[1.42,.28],[1.5,.45],[1.46,1.15],[1.42,1.75],[1.2,2.2],[.86,2.42]],1.62),band:(()=>{const g=new T.TorusGeometry(1.45,.09,8,28);g.rotateX(Math.PI/2);return g})(),gap:new T.BoxGeometry(.2,1.75,.12),clip:new T.BoxGeometry(.52,.22,.16),brim:(()=>{const g=new T.CylinderGeometry(1.15,1.15,.12,20,1,false,-1.2,2.4);g.translate(0,0,1.05);return g})()};return G}
function turn(T,p,down){const g=new T.LatheGeometry(p.map(q=>new T.Vector2(q[0],q[1])),28);g.translate(0,-down,0);return g}
const mat=(T,box,c)=>box[c]||(box[c]=new T.MeshStandardMaterial({color:c,roughness:.85}));
// 머리 겉면 위 점(머리 가운데 기준 x,y)에 붙인다. 얼굴은 +z 쪽.
function onHead(m,R,cy,x,y,lift){const z=Math.sqrt(Math.max(0,R*R-x*x-y*y))+(lift||.02);m.position.set(x,cy+y,z);m.lookAt(x*2,cy+y*2,z+5);return m}
// 1/1 교수님: "실제 키로 줄여", "기본 캐릭터에서 꾸미기가 옵션", "초반에는 독도 티셔츠, 태극기 티셔츠 정도".
// 세 등신에 가까운 어린이 몸으로 바꿨다. 머리는 예전 치수(반지름 1.75, 가운데 5.5)로 만들어 통째로 줄이고(HEAD), 몸통도 예전 치수로 만들어 줄인다(TORSO).
// 그래서 밀짚모자·탐험 옷처럼 예전 치수로 붙는 것도 그대로 맞는다. 전체 키는 7.3칸이고, healing.js가 1.4m로 줄여 세운다.
const HEAD={s:.7,y:5.98-5.5*.7},TORSO={x:.8,y:.84,z:.7,at:2.42-1.08*.84};
// 태극기 티셔츠의 가슴 그림(flag.js의 규정 비율 태극기)과 등의 '독도'. 처음 그릴 때 한 번 만들어 모두 함께 쓴다.
function prints(T,g){if(g.front)return g;const F=root.DokdoTaegeukgi,pic=(w,h,fn)=>{const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');const t=new T.CanvasTexture(c);if(T.SRGBColorSpace)t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;fn(x,c);t.needsUpdate=true;return new T.MeshStandardMaterial({map:t,transparent:true,roughness:.9,polygonOffset:true,polygonOffsetFactor:-2})};
 g.front=pic(384,256,(x)=>{const f=F&&F.canvas(384);if(f)x.drawImage(f,0,0,384,256);x.strokeStyle='#c9ccd0';x.lineWidth=5;x.strokeRect(2,2,380,252)});
 const back=x=>{x.clearRect(0,0,384,256);x.fillStyle='#232528';x.textAlign='center';x.textBaseline='middle';x.font='700 150px "Gmarket Sans",sans-serif';x.fillText('독도',192,136)};
 g.back=pic(384,256,back);if(document.fonts&&document.fonts.load)document.fonts.load('700 150px "Gmarket Sans"','독도').then(()=>{const c=g.back.map.image;back(c.getContext('2d'));g.back.map.needsUpdate=true}).catch(()=>{});return g}
// who: 선장 무리(Group). 몸통=0, 머리=1, 머리카락=2(healing.js boat 순서). seed: 배 색 hue. look: 고른 모습(없으면 기본 캐릭터).
function dress(who,seed,T){T=T||root.THREE;if(!who||!T||who.userData.dressed)return null;const g=shared(T),f=face(seed),[body,head,hair]=who.children,U=who.userData;
 U.dressed=true;U.face=f;U.seed=seed;
 const top=new T.Group(),trunk=new T.Group();top.scale.setScalar(HEAD.s);top.position.y=HEAD.y;trunk.scale.set(TORSO.x,TORSO.y,TORSO.z);trunk.position.y=TORSO.at;[top,trunk].forEach(o=>o.userData.lifted=true);
 const raw=who.add.bind(who);who.add=(...os)=>{os.forEach(o=>{if(!o)return;if(o.userData.lifted){raw(o);return}o.userData.lifted=true;o.position.y+=LIFT;(o.position.y>4.4?top:trunk).add(o)});return who};
 raw(top,trunk);U.top=top;U.trunk=trunk;
 body.geometry=g.coat;body.scale.set(TORSO.x,TORSO.y,TORSO.z);body.position.y=TORSO.at+(1.8+LIFT)*TORSO.y;body.userData.lifted=true;const cloth=U.cloth=body.material;cloth.color.setHex(0xf6f5f0);
 top.add(head,hair);head.position.y=5.5;hair.position.y=5.62;hair.geometry=g.cap;hair.rotation.x=-.3;
 const R=1.75,cy=5.5,m=(geo,mt)=>new T.Mesh(geo,mt),skin=U.skin=new T.MeshStandardMaterial({roughness:.75}),hm=U.hairM=hair.material;head.material=skin;hm.roughness=.7;
 // 눈: 흰자 없이 크고 또렷한 눈에 빛 두 점, 눈썹, 귀, 코, 입, 볼
 [-1,1].forEach(q=>{const e=m(g.eye,g.ink);onHead(e,R,cy,q*.62,-.02,.03);top.add(e);const k=m(g.spark,g.shine);k.scale.setScalar(1.7);onHead(k,R,cy,q*.62-.09,.14,.17);top.add(k);const k2=m(g.spark,g.shine);onHead(k2,R,cy,q*.62+.08,-.14,.17);top.add(k2);
  const br=m(g.brow,hm);onHead(br,R,cy,q*.64,.52,.03);br.rotateZ(q*.1);top.add(br);const ear=m(g.ear,skin);ear.position.set(q*1.72,cy-.12,0);top.add(ear);top.add(onHead(m(g.cheekG,g.cheek),R,cy,q*.98,-.5,.03))});
 U.nose=onHead(m(g.noseDot,skin),R,cy,0,-.32,.05);top.add(U.nose);top.add(onHead(m(f.mouth==='open'?g.open:g.smile,g.ink),R,cy,0,-.78,.04));
 U.locks=new T.Group();top.add(U.locks);const neck=m(g.neck,skin);neck.position.y=4.62;neck.userData.lifted=true;raw(neck);
 // 티셔츠: 밑단, 목둘레, 가슴의 태극기, 등의 '독도'
 prints(T,g);const tee=U.tee=new T.Group(),a1=m(g.patch,g.front),a2=m(g.patch,g.back);a1.position.y=a2.position.y=LIFT+1.72;a2.rotation.y=Math.PI;tee.add(a1,a2);trunk.add(tee);const co=m(g.collar,cloth);co.scale.set(1,.62,1);co.position.y=LIFT+2.74;const hem=m(g.hem,cloth);hem.scale.set(1,.6,1);hem.position.y=LIFT+.3;trunk.add(co,hem);
 // 팔: 어깨에서 내려온다. 반소매 아래는 맨팔. 오른팔(선장 기준, 얼굴이 +z이므로 -x 쪽)이 손깃발을 든다.
 const arm=x=>{const p=new T.Group();p.position.set(x*.98,4.32,0);p.rotation.z=x<0?-.24:.24;p.scale.setScalar(.8);p.userData.lifted=true;const a=m(g.arm,skin),s=m(g.sleeve,cloth),h=m(g.hand,skin);a.scale.set(.8,1,.8);h.position.y=-2.2;h.scale.setScalar(.88);p.add(a,s,h);raw(p);return p};
 U.armR=arm(-1);U.armL=arm(1);
 // 다리: 엉덩이에서 흔들린다. 반바지, 맨다리, 양말, 운동화
 const pant=mat(T,g.cloth,0x2f4a78),sock=mat(T,g.cloth,0xf4f4f0),shoe=mat(T,g.cloth,0xd8433b),sole=mat(T,g.cloth,0xfaf8f2);const hip=m(g.hip,pant);hip.position.y=2.52;hip.userData.lifted=true;raw(hip);
 U.legs=[-1,1].map(q=>{const p=new T.Group();p.position.set(q*.46,2.5,0);p.userData.lifted=true;const s=m(g.shorts,pant),l=m(g.shin,skin),k=m(g.sock,sock),b=m(g.foot,shoe),d=m(g.sole,sole);b.position.set(0,-2.2,.16);d.position.set(0,-2.42,.16);p.add(s,l,k,b,d);raw(p);return p});
 wear(who,null,T);return f}
// ── 꾸미기: 기본 캐릭터가 먼저이고, 바꾸는 것은 고르는 사람만 ── 값은 번호 하나씩이다(머리 모양·머리 색·살결·옷).
const LOOKS={cut:['짧은 머리','단발','묶은 머리'],hair:[0x2b2420,0x5a3a26,0x9a6a3c,0xb5483a,0x3b4a86],skin:[0xf6dcc4,0xf2cfa8,0xe0ab80,0xb57e58,0x8a5a3c],top:['태극기 티셔츠','독도 티셔츠','라임 티셔츠','남색 티셔츠']},BASE={cut:0,hair:0,skin:1,top:0};
/** 저장된 모습을 정해진 값으로만 읽는다. 모르는 값은 기본 캐릭터 값이 된다. */
function tidyLook(v){const o={};for(const k in BASE){const n=v&&v[k];o[k]=Number.isInteger(n)&&n>=0&&n<LOOKS[k].length?n:BASE[k]}return o}
/** 남의 모습: 배 색 번호로 머리 모양·머리 색·살결을 정한다(늘 같은 사람은 같은 모습). */
function guess(seed){const r=rng(((seed||0)+.137)%1),n=k=>Math.floor(r()*LOOKS[k].length);return{cut:n('cut'),hair:Math.min(2,n('hair')),skin:n('skin'),top:0}}
function wear(who,look,T){T=T||root.THREE;const U=who&&who.userData;if(!U||!U.dressed||!T)return;const g=shared(T),L=U.look=tidyLook(look),m=(geo,mt)=>new T.Mesh(geo,mt),hm=U.hairM,cut=CUTS[L.cut];
 U.skin.color.setHex(LOOKS.skin[L.skin]);hm.color.setHex(LOOKS.hair[L.hair]);U.locks.clear();
 [-1.05,-.55,0,.55,1.05].forEach((x,i)=>{const l=m(g.lock,hm);onHead(l,1.75,5.5,x,.98-Math.abs(x)*.16-(i%2)*.1,.02);l.rotation.z=x*-.45;U.locks.add(l)});
 [-1.62,1.62].forEach(x=>{const l=m(g.side,hm);l.position.set(x,cut==='bob'?5.0:5.45,-.2);l.scale.set(cut==='bob'?1.25:.9,cut==='bob'?1.35:.62,cut==='bob'?1.25:.9);U.locks.add(l)});
 if(cut==='bob'){const l=m(g.nape,hm);l.position.set(0,5.12,-.6);l.scale.set(1.08,1.05,1.2);U.locks.add(l)}if(cut==='tail'){const l=m(g.tail,hm);l.position.set(0,6.1,-1.75);l.rotation.x=.5;l.scale.setScalar(1.15);U.locks.add(l);const b=m(g.noseDot,mat(T,g.cloth,0xd8433b));b.scale.setScalar(2.4);b.position.set(0,6.15,-1.8);U.locks.add(b)}
 const flag=L.top===0,c=[0xf6f5f0,0xf6f5f0,0xb6d80c,0x24365c][L.top];U.coat0=new T.Color(c);U.cloth.color.setHex(c);U.tee.children[0].material=flag?g.front:g.back;U.tee.children[1].visible=L.top<3;U.tee.children[0].visible=L.top<3;const s=U.suit;if(s){U.suit='';suit(who,s,T)}else U.tee.visible=true}
/** 걷는 모습: k=1이면 팔다리를 번갈아 흔들고 0이면 선다. 손깃발을 든 팔은 건드리지 않는다. */
function stride(who,k,t){const U=who&&who.userData;if(!U||!U.legs)return;const a=Math.sin(t*.0125)*.62*k;U.legs[0].rotation.x=a;U.legs[1].rotation.x=-a;U.armL.rotation.x=a*.9;U.armR.rotation.x=-a*.9}
// 옷(탐험 게임에서 얻은 것을 보여 주기만 한다): vest 구명조끼, dry 방수복, guard 수호대 옷
const SUITS=['vest','dry','guard'];
function suit(who,kind,T){T=T||root.THREE;const u=who&&who.userData;if(!u||!u.dressed||!T)return;kind=SUITS.includes(kind)?kind:'';if(u.suit===kind)return;u.suit=kind;const g=shared(T);if(u.suitG)u.trunk.remove(u.suitG);u.suitG=null;
 if(u.suitH){u.top.remove(u.suitH);u.suitH=null}if(!u.coat0)u.coat0=u.cloth.color.clone();u.cloth.color.copy(u.coat0);u.tee.visible=!kind;if(!kind)return;
 const q=new T.Group(),m=(a,b)=>new T.Mesh(a,b),y=1.8+LIFT,o=mat(T,g.skin,kind==='vest'?0xf26a21:kind==='dry'?0xf2b01e:0x2e3135),l=mat(T,g.skin,kind==='guard'?0xb6d80c:0xf1f4ee);
 if(kind!=='vest')u.cloth.color.setHex(kind==='dry'?0xf2b01e:0x232528);
 if(kind!=='dry'){const v=m(g.vest,o);v.material.side=T.DoubleSide;v.position.y=y;q.add(v);const z=m(g.gap,mat(T,g.skin,0x232528));z.position.set(0,LIFT+1.35,1.42);q.add(z);[.95,1.75].forEach(h=>{const c=m(g.clip,l);c.position.set(0,LIFT+h,1.5);q.add(c)})}
 const b=m(g.band,l);b.position.y=LIFT+(kind==='dry'?.7:1.32);b.scale.setScalar(kind==='dry'?.9:1.02);q.add(b);
 if(kind==='guard'){const c=m(g.brim,o);c.position.set(0,6.52,.72);c.rotation.x=.12;u.suitH=c;u.top.add(c)}
 u.suitG=q;u.trunk.add(q)}
// 흔들기 자세: k=0 내림, 1 다 올림. t(ms)로 살짝 흔든다. calm이면 흔들지 않고 올리기만.
function pose(who,k,t,calm){const a=who&&who.userData.armR;if(!a)return;const up=-.35+(-2.55+.35)*k;a.rotation.z=up+(calm?0:Math.sin(t*.013)*.22*k)}
const api={rng,face,dress,wear,guess,stride,tidyLook,LOOKS,BASE,pose,suit,SUITS,CUTS,EYES,NOSE,MOUTH,SKIN,HAIR,LIFT};
if(typeof module==='object'&&module.exports)module.exports=api;else root.DokdoCaptain=api;
})(typeof window!=='undefined'?window:globalThis);
