// 동도 시작·해안 통발·첫 뗏목 화면(위탁 3호 ③). 계산은 shore.js, 통발 값은 trap.js.
// 배가 없는 동안 아래 라임 단추 하나가 지금 할 일을 맡는다: 통발 내려놓기 → (차는 동안) 낚시하기 → 통발 건지기 → 뗏목 만들기.
// 뗏목을 만들면 원래 흐름('배 타고 바다로')으로 넘어간다. 아무것도 보내지 않는다.
(function(){
'use strict';
const H=window.DokdoHeal,S=window.DokdoHealShore,TC=window.DokdoHealTrap;if(!H||!S||!TC||!H.heal||!window.DokdoHealReady)return;
const $=q=>document.querySelector(q),body=document.body,st=()=>S.tidy(H.state()),nb=()=>S.boatless(st())&&!H.creator();
const LABEL={raft:'뗏목 만들기',drop:'통발 내려놓기',pull:'통발 건지기',fish:'낚시하기',wait:'통발 차는 중'};
const SAY={raft:'대황이 모였어요. 뗏목을 만들어 바다로 나가요',drop:'먼저 바닷가에 통발을 내려놓아요',pull:'통발이 찼어요. 건져서 대황을 받아요',fish:'통발이 차는 동안 낚시를 해요',wait:'통발에 새우가 들어오고 있어요'};
const now=()=>Date.now(),L=()=>H.level().L,what=()=>S.next(st(),L(),now(),TC,H.today().left);
const mmss=ms=>{const t=Math.ceil(ms/1000);return Math.floor(t/60)+':'+String(t%60).padStart(2,'0')};
// 통발 부표: 선착장에서 가장 가까운 물 위.
const X=H.three(),T=X.T,buoy=new T.Group();
{const f=new T.Mesh(new T.SphereGeometry(1.3,12,10),new T.MeshStandardMaterial({color:0xff7a1a}));f.position.y=.6;buoy.add(f);const po=new T.Mesh(new T.CylinderGeometry(.1,.1,3.4,6),new T.MeshStandardMaterial({color:0xeeeeee}));po.position.y=2.2;buoy.add(po);const fl=new T.Mesh(new T.BoxGeometry(1.5,.9,.08),new T.MeshStandardMaterial({color:0xb6d80c}));fl.position.set(.75,3.5,0);buoy.add(fl)}
{const d=H.dock();let at=null;for(let r=8;r<=200&&!at;r+=4)for(let k=0;k<36;k++){const a=k/36*Math.PI*2,x=d[0]+Math.sin(a)*r,z=d[1]+Math.cos(a)*r;if(!H.hit(x,z)){at=[x,z];break}}if(at)buoy.position.set(at[0],0,at[1])}
buoy.visible=false;X.scene.add(buoy);
// 통나무 뗏목 모습(사다리 3단계): 선체와 갑판 대신 통나무 다섯 개와 가로대 둘. 돛대·돛·선장은 그대로.
let rafted=false;
function raftLook(){if(rafted||st().sh!==S.RAFT.stage)return;rafted=true;const u=X.boat.userData,log=new T.MeshStandardMaterial({color:0x8a5a36,flatShading:true}),g=new T.Group();
 for(let i=-2;i<=2;i++){const m=new T.Mesh(new T.CylinderGeometry(.82,.82,15+(i%2?0:1.2),8),log);m.rotation.x=Math.PI/2;m.position.set(i*1.62,2.03,.6);g.add(m)}
 for(const z of[-4.6,5.4]){const m=new T.Mesh(new T.CylinderGeometry(.34,.34,9,6),log);m.rotation.z=Math.PI/2;m.position.set(0,2.95,z);g.add(m)}
 u.parts[0].scale.setScalar(.0001);u.parts[1].scale.setScalar(.0001);g.visible=u.parts[2].visible;X.boat.add(g);u.parts.push(g)}
// 아래 판의 한 줄 안내: 통발이 얼마나 찼는지, 뗏목까지 무엇이 남았는지.
const note=document.createElement('p');note.id='shore-note';note.setAttribute('role','status');note.hidden=true;const quick=$('#quick');if(quick)quick.before(note);
function paint(){const on=nb();body.classList.toggle('noboat',on);raftLook();
 if(!on){if(!note.hidden){note.hidden=true;H.pad()}buoy.visible=false;return}
 const s=st(),q=S.look(s,now(),TC),lv=L(),R=S.RAFT;buoy.visible=q.set;
 const trap=!q.set?'통발을 내려놓으면 새우와 문어가 들어와요':q.full?'통발 '+q.n+'/'+S.CAP+(q.escaped?' · '+q.escaped+'마리가 빠져나갔어요':' · 꽉 찼어요'):'통발 '+q.n+'/'+S.CAP+' · 다음 '+mmss(q.next);
 const need=[];if(lv<R.lv)need.push('Lv'+R.lv+'(지금 '+lv+')');if(s.c<R.coin)need.push('대황 '+R.coin+'(지금 '+s.c+')');
 const x=trap+(need.length?' · 뗏목까지 '+need.join(', ')+(lv<R.lv?' · 낚시하면 레벨이 올라요':''):' · 뗏목을 만들 수 있어요');
 if(note.textContent!==x)note.textContent=x;if(note.hidden){note.hidden=false;H.pad()}}
function gather(){const r=S.pull(st(),now(),TC);if(!r)return 0;H.keep();H.chime();H.toast((r.escaped?r.escaped+'마리는 빠져나갔어요 · ':'')+'통발에서 '+S.tell(r.items)+' · 대황 +'+r.coin);return r.coin}
window.DokdoShoreUI={
 // healing.js의 라임 단추가 묻는다: 배가 없는 동안의 단추 글자(없으면 '').
 label(){if(!nb())return'';return H.mode()==='dock'?LABEL[what()]:'동도 선착장으로'},
 // 눌렀을 때. 처리했으면 true.
 act(){if(!nb())return false;if(H.mode()!=='dock'){H.heal('dock');return true}const k=what(),s=st();
  if(k==='drop'){S.drop(s,now());H.keep();H.chime();H.toast('통발을 내려놓았어요 · 한 마리씩 차올라요')}
  else if(k==='pull')gather();
  else if(k==='fish')H.openDeck('f');
  else if(k==='wait')H.toast('조금만 기다려요 · 통발에 새우가 들어오는 중');
  else if(k==='raft'){gather();if(S.build(s,L())){H.keep();H.chime();H.toast(S.RAFT.name+'을 만들었어요 · 이제 바다로 나갈 수 있어요')}}
  paint();return true},
 say(){return nb()&&H.mode()==='dock'?SAY[what()]:''}};
paint();H.actUI();setInterval(()=>{paint();H.actUI()},1000);
})();
