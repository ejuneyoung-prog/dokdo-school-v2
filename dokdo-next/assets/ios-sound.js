/* 아이폰 옆면의 무음 스위치가 켜져 있어도 놀이 소리가 나게 한다(월드의 camp/healing.js와 같은 방법).
   소리를 켠 놀이에서 단추를 누른 순간에만 부른다. 소리 없는 짧은 파일을 되풀이해 틀어 '음악 듣기'로 알린다. 아무것도 보내지 않는다. */
(function(root){
'use strict';
let quiet=null;
root.DokdoLoud=function(){
 try{if(navigator.audioSession)navigator.audioSession.type='playback';}catch(e){}
 if(!/iP(hone|ad|od)/.test(navigator.userAgent)&&!(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1))return;
 try{if(!quiet){quiet=new Audio('./assets/music/quiet.wav');quiet.loop=true;quiet.setAttribute('playsinline','');document.addEventListener('visibilitychange',()=>{if(document.hidden)quiet.pause();});}
  if(quiet.paused)quiet.play().catch(()=>{});}catch(e){}
};
root.DokdoLoud.stop=()=>{if(quiet)quiet.pause();};
})(window);
