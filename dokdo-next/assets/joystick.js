/* 방향 조이스틱(12/26 교수님: 방향 조이스틱과 지금 방식을 둘 다, 오른손잡이가 많으니 오른쪽 아래에).
 * 터치 화면에만 나온다. 누르기·끌기를 대신하지 않고 함께 쓴다: 한 손은 여기, 다른 손은 화면.
 * create()는 {el,x,y,on}을 준다. x는 오른쪽, y는 아래쪽이 +이고 길이는 0~1. 아무것도 저장하거나 보내지 않는다. */
(function(root){
'use strict';
const DEAD=.18;
// 가운데에서 dx,dy만큼 민 것을 0~1 세기의 방향으로. 살짝 스친 것(DEAD 안쪽)은 0으로 본다.
function vector(dx,dy,reach){const d=Math.hypot(dx,dy)/reach;if(!(d>DEAD))return{x:0,y:0,on:false};const m=Math.min(1,(d-DEAD)/(1-DEAD)),l=Math.hypot(dx,dy);return{x:dx/l*m,y:dy/l*m,on:true}}
const touchy=()=>(root.navigator&&root.navigator.maxTouchPoints>0)||(root.matchMedia&&root.matchMedia('(any-pointer:coarse)').matches);
function create(parent){
 const el=document.createElement('div'),knob=document.createElement('i'),s={el,x:0,y:0,on:false,release};let id=null;
 el.className='joystick';el.setAttribute('aria-hidden','true');el.append(knob);el.hidden=!touchy();parent.append(el);
 function release(){id=null;s.x=s.y=0;s.on=false;knob.style.transform='';el.classList.remove('held')}
 function set(e){const r=el.getBoundingClientRect(),R=r.width/2,dx=e.clientX-r.left-R,dy=e.clientY-r.top-R,v=vector(dx,dy,R*.8),l=Math.hypot(dx,dy)||1,k=Math.min(l,R*.62)/l;s.x=v.x;s.y=v.y;s.on=v.on;knob.style.transform='translate('+(dx*k).toFixed(1)+'px,'+(dy*k).toFixed(1)+'px)'}
 el.addEventListener('pointerdown',e=>{e.preventDefault();if(id!=null)return;id=e.pointerId;try{el.setPointerCapture(id)}catch(x){}el.classList.add('held');set(e)});
 el.addEventListener('pointermove',e=>{if(e.pointerId===id)set(e)});
 for(const k of['pointerup','pointercancel','lostpointercapture'])el.addEventListener(k,e=>{if(e.pointerId===id)release()});
 el.addEventListener('contextmenu',e=>e.preventDefault());
 root.addEventListener('blur',release);document.addEventListener('visibilitychange',()=>{if(document.hidden)release()});
 return s;
}
const api={vector,create,touchy,DEAD};
if(typeof module==='object'&&module.exports)module.exports=api;else root.DokdoJoystick=api;
})(typeof window!=='undefined'?window:globalThis);
