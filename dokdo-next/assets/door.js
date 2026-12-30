/* 대문: 학교 입구(교문·스쿨·어드벤처·독도 코리아 월드)와 그 뒤의 내 독도, 오늘의 한 문제, 놀이 바로 가기.
   맛보기 문제는 기록과 저장소를 건드리지 않습니다. 수업은 '문제 풀러 가기' 단추(v3-first-class)가 그대로 맡습니다. */
(function(){
 'use strict';
 const DAY=86400000,KST=9*3600000;
 // 한국 날짜가 바뀌면 문제가 바뀝니다. 같은 날에는 누구에게나 같은 문제입니다.
 function dayNumber(now){return Math.floor((now+KST)/DAY);}
 function dayKey(now){return new Date(now+KST).toISOString().slice(0,10);}
 // 개념마다 가장 쉬운 문제 하나씩만 냅니다. 자료를 봐야 풀 수 있는 문제는 대문에 내지 않습니다.
 function pool(questions){return (questions||[]).filter(q=>q&&q.difficulty===1&&!q.requiresMaterial&&q.ko&&Array.isArray(q.ko.choices)&&q.ko.choices.length>=3);}
 // 원본은 단원 순서라 며칠씩 같은 단원이 이어집니다. 고정된 순서로 한 번 섞어 날마다 다른 단원이 나오게 합니다.
 function pick(questions,day){const list=pool(questions);if(!list.length)return null;const turn=order(7,list.length);return list[turn[((day%list.length)+list.length)%list.length]];}
 // 원본은 정답이 늘 같은 자리에 있을 수 있어, 날짜로 정해지는 순서로 섞습니다.
 function order(day,size){
  let seed=(day*2654435761)>>>0;const next=()=>{seed=(seed+0x6D2B79F5)>>>0;let t=seed;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return ((t^(t>>>14))>>>0)/4294967296;};
  const list=Array.from({length:size},(_,i)=>i);for(let i=size-1;i>0;i--){const j=Math.floor(next()*(i+1));[list[i],list[j]]=[list[j],list[i]];}return list;
 }
 // 어제나 오늘 배운 사람만 '연속'입니다. 며칠 쉰 사람에게 지난 숫자를 보여 주지 않습니다.
 function streakNow(state,now){
  const n=state&&state.streak||0,last=state&&state.lastDay;if(!n||!last)return 0;
  return last===dayKey(now)||last===dayKey(now-DAY)?n:0;
 }
 const GAMES=[
  ['tycoon','🏝️','독도\n타이쿤','Dokdo\nTycoon'],['gangchi','🦭','돌아온\n강치','Gangchi\nReturns'],
  ['jaridom','🐟','자리돔\n대행진','Damselfish\nParade'],['night','🌙','한밤의\n노크','Midnight\nKnock'],
  ['fishing','🎣','바다\n낚시','Sea\nFishing'],['rhythm','🎵','리듬\n놀이','Rhythm\nPlay'],['typing','⌨️','노래\n타자','Song\nTyping']
 ];
 if(typeof module==='object'&&module.exports){module.exports={dayNumber,dayKey,pool,pick,order,streakNow,GAMES};return;}

 const App=window.DokdoApp,A=window.DokdoGameArt,D=window.DokdoCourseData,C=window.DokdoStarter,$=id=>document.getElementById(id);
 if(!App||!$('door-quiz'))return;
 const en=()=>document.documentElement.lang==='en',copy=(ko,e)=>en()?e:ko;
 const put=(id,ko,e)=>{const el=$(id);if(el)el.textContent=copy(ko,e);};
 const lines=(el,text)=>el.replaceChildren(...text.split('\n').map(t=>{const s=document.createElement('span');s.textContent=t;return s;}));
 let answered=null;// {day,chosen}: 이 화면에 있는 동안만 기억합니다.

 function island(){
  const canvas=$('door-island'),game=window.DokdoSchoolV3?.gameRecord();if(!canvas||!A||!game)return;
  canvas.setAttribute('aria-label',copy('배운 만큼 자라는 내 독도 · 상상 풍경','My Dokdo grows as I learn · an imagined scene'));
  A.animateIsland(canvas,()=>game);
 }
 // 학교 입구 표지판. 갈 곳은 아래 큰 칸과 같습니다.
 const WAYS=[['class','스쿨','문제 풀러 가기','School','Answer questions'],['play','어드벤처','게임하러 가기','Adventure','Play games'],['world','월드','섬 생활하러 가기','World','Live island life']];
 function ways(){
  $('door-ways').setAttribute('aria-label',copy('학교 안내','Around the school'));
  for(const [id,ko,what,e,eWhat] of WAYS){const el=$('door-way-'+id);el.querySelector('span').textContent=copy(ko,e);el.querySelector('small').textContent=copy(what,eWhat);}
  const camp=$('camp-entry');if(camp)$('door-way-world').href=camp.getAttribute('href');
 }
 function now(){
  const box=$('door-now'),s=App.state;if(!box)return;
  const begun=!!s&&Object.values(s.m||{}).some(r=>r&&(r.att>0||r.cor>0||r.courseLearned));
  if(!begun){box.hidden=true;box.replaceChildren();return;}
  const streak=streakNow(s,Date.now()),p=s.learningProfile,done=p&&C?C.courseEvidence(p,s.m).completed:0,lights=window.DokdoAppModel.summary(s).lights;
  const chips=[];
  if(streak>0)chips.push(['🔥',copy('연속 '+streak+'일','Day '+streak+' in a row')]);
  chips.push(['📖',copy(done+' / 12 이야기',done+' / 12 stories')]);
  chips.push(['💡',copy('배움 '+lights+'개',lights+' learned')]);
  box.replaceChildren(...chips.map(([mark,text])=>{const li=document.createElement('li'),b=document.createElement('b'),t=document.createElement('span');b.setAttribute('aria-hidden','true');b.textContent=mark;t.textContent=text;li.append(b,t);return li;}));
  box.hidden=false;
 }
 function quiz(){
  const day=dayNumber(Date.now()),q=pick(D&&D.questions,day),box=$('door-quiz');
  if(!q){box.hidden=true;return;}
  if(answered&&answered.day!==day)answered=null;
  const text=en()&&q.en?q.en:q.ko,slots=order(day,text.choices.length);
  put('door-quiz-tag','오늘의 독도 한 문제','Today’s Dokdo question');
  $('door-quiz-title').textContent=text.q;
  const done=!!answered;
  $('door-quiz-choices').replaceChildren(...slots.map((choice,i)=>{
   const b=document.createElement('button'),key=document.createElement('span'),word=document.createElement('span');
   b.type='button';b.className='door-choice';key.className='door-key';key.setAttribute('aria-hidden','true');key.textContent=String(i+1);word.textContent=text.choices[choice];b.append(key,word);
   // 색만으로 알리지 않도록 맞음·틀림 표시를 글자로도 둡니다.
   if(done){b.disabled=true;if(choice===q.answer){b.classList.add('is-right');key.textContent='✓';}else if(choice===answered.chosen){b.classList.add('is-wrong');key.textContent='✕';}}
   else b.onclick=()=>{answered={day,chosen:choice};quiz();$('door-quiz-go').focus({preventScroll:true});};
   return b;
  }));
  const result=$('door-quiz-result');result.hidden=!done;box.classList.toggle('is-done',done);
  if(!done)return;
  const right=answered.chosen===q.answer,source=D.sources&&D.sources[q.sourceIds&&q.sourceIds[0]];
  const verdict=$('door-quiz-verdict');verdict.textContent=right?copy('정답이에요! 🎉','Correct! 🎉'):copy('아쉬워요. 정답은 「'+text.choices[q.answer]+'」예요.','Not quite. The answer is “'+text.choices[q.answer]+'”.');verdict.className=right?'is-right':'is-wrong';
  $('door-quiz-explain').textContent=text.explain||'';
  const src=$('door-quiz-source');src.textContent=source?copy('출처 · '+source.title,'Source · '+(source.titleEn||source.title)):'';src.hidden=!source;
  const s=App.state,begun=!!s&&Object.values(s.m||{}).some(r=>r&&(r.att>0||r.cor>0||r.courseLearned));
  put('door-quiz-go',begun?'이어서 배우기 →':'이어서 문제 풀기 →',begun?'Keep learning →':'More questions →');
  put('door-quiz-note','맛보기 문제라 기록에는 남지 않아요.','A warm-up question. It is not added to your record.');
 }
 function games(){
  put('door-games-title','독도 코리아 어드벤처','Dokdo Korea Adventure');put('door-games-all','전체 보기 →','See all →');
  const note=$('door-games-note');note.hidden=!en();note.textContent=en()?'Games are in Korean.':'';
  for(const [id,,ko,e] of GAMES){const el=$('door-game-'+id);if(el)lines(el.querySelector('.door-game-name'),copy(ko,e));}
 }
 function limit(){put('guest-limit-more','자세히','Details');}
 function refresh(){island();ways();now();quiz();games();limit();}
 $('door-quiz-go').onclick=()=>$('v3-first-class').click();
 // 스쿨 표지판과 큰 단추는 같은 일을 합니다: 중간 화면 없이 바로 문제로.
 $('door-way-class').onclick=()=>$('v3-first-class').click();
 for(const name of ['dokdo:language','dokdo:present','dokdo:view'])document.addEventListener(name,refresh);
 window.addEventListener('pageshow',refresh);
 refresh();
})();
