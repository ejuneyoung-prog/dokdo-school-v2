/* 잘못 눌림 방지: 화면이 바뀌기 전에 시작된 누름, 바뀐 직후의 두 번 누름, 누르고 있는 키의 반복은 새 단추를 누르지 못한다.
   화면을 바꾼 쪽이 DokdoTapGuard.mark(ms)를 부른다. */
(function(root){
'use strict';
let ready=0,press=null;
const now=()=>performance.now(),stop=e=>{e.preventDefault();e.stopImmediatePropagation();};
document.addEventListener('pointerdown',()=>{press=now();},true);
document.addEventListener('keydown',e=>{
 if(e.code!=='Enter'&&e.code!=='Space')return;
 if(!e.repeat){press=now();return;}
 if(e.target instanceof Element&&e.target.closest('button,a,summary'))e.preventDefault();
},true);
// 화면 읽기 프로그램처럼 누름 없이 오는 클릭은 지금 누른 것으로 본다.
document.addEventListener('click',e=>{const t=press==null?now():press;press=null;if(t<ready)stop(e);},true);
root.DokdoTapGuard={mark(ms){ready=now()+(ms||350);}};
})(window);
