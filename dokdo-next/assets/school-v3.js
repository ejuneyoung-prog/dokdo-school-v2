/* V3 presentation layer. Existing lesson, ranking and storage models remain authoritative. */
(function(){
'use strict';
const App=window.DokdoApp,G=window.DokdoGames,A=window.DokdoGameArt,C=window.DokdoStarter,$=id=>document.getElementById(id);
if(!App||!document.body.classList.contains('school-v3'))return;
const copy=(ko,en)=>document.documentElement.lang==='en'?en:ko;
const label=(id,ko,en)=>{const el=$(id);if(el)el.textContent=copy(ko,en);};
// 줄바꿈 문자로 끊으면 사파리 계열 시험에서 두 줄로 읽히지 않아, 줄마다 칸을 나눠 넣습니다.
const lines=(id,ko,en)=>{$(id)?.replaceChildren(...copy(ko,en).split('\n').map(t=>{const line=document.createElement('span');line.textContent=t;return line;}));};
// Area choice is presentation state only; lesson, backup and progress keys are unchanged.
const areaParams=new URLSearchParams(location.search);
let learningEntered=['learn','climb'].includes(areaParams.get('area'))||areaParams.get('play')==='learn';
const originalHome=$('brand-home').onclick,originalMap=$('nav-map').onclick;
function syncArea(){
 document.body.classList.toggle('v3-choosing',!learningEntered);
 const info=document.body.classList.contains('v3-exploring'),channel=!$('view-channel').hidden;
 const nav=$('v3-learn-nav'),active=learningEntered&&!$('view-home').hidden&&!info;
 nav.classList.toggle('active',active);if(active)nav.setAttribute('aria-current','page');else nav.removeAttribute('aria-current');
 const atGate=document.body.classList.contains('v3-choosing')&&!$('view-home').hidden&&!info;$('v3-way').hidden=atGate;
 // 정문(메인)은 캠퍼스, 그 안에 스쿨·어드벤처·월드가 있다(12/30 교수님).
 const campus=!learningEntered&&!info&&!channel,sub=document.querySelector('.brand-sub'),en=document.querySelector('.brand-names small');
 if(sub)sub.textContent=campus?copy('캠퍼스','Campus'):copy('스쿨','School');if(en)en.textContent=campus?copy('DOKDO KOREA CAMPUS','독도 코리아 캠퍼스'):copy('DOKDO KOREA SCHOOL','독도 코리아 스쿨');
 $('brand-home').setAttribute('aria-label',copy('독도 코리아 캠퍼스 처음 화면','Dokdo Korea Campus home'));
 document.title=channel?copy('독도 코리아 채널 · 독도 코리아 스쿨','Dokdo Korea Channel · Dokdo Korea School'):info?copy('독도 알아보기 · 독도 코리아 스쿨','Discover Dokdo · Dokdo Korea School'):learningEntered?copy('독도 코리아 스쿨','Dokdo Korea School'):copy('독도 코리아 캠퍼스','Dokdo Korea Campus');
 const here=channel||info||learningEntered?document.title.split(' · ')[0]:copy('독도 코리아 스쿨','Dokdo Korea School');label('v3-way-here',copy('지금 · ','Now · ')+here,copy('지금 · ','Now · ')+here);
}
function enterLearning(){
 const previous=learningEntered;learningEntered=true;
 const moved=originalHome?originalHome():App.view('home');
 if(moved===false)learningEntered=previous;
 syncArea();return moved!==false;
}
function enterMain(){
 // Preserve the original map-close and unfinished-lesson confirmation behavior.
 const moved=originalHome?originalHome():App.view('home');
 if(moved===false)return false;
 learningEntered=false;syncArea();return true;
}
function entryArt(){
 const canvas=$('v3-entry-dog');if(!canvas||!A)return;const c=canvas.getContext('2d');c.clearRect(0,0,600,320);
 c.fillStyle='#f8d6aa';c.beginPath();c.ellipse(300,165,126,112,0,0,Math.PI*2);c.fill();
 c.fillStyle='#e7bc86';c.beginPath();c.ellipse(302,277,151,13,0,0,Math.PI*2);c.fill();
 c.strokeStyle='#b77c49';c.lineWidth=3;c.beginPath();c.moveTo(113,241);c.quadraticCurveTo(143,231,171,241);c.moveTo(414,242);c.quadraticCurveTo(447,232,476,242);c.stroke();
 for(const [x,y,r]of[[126,92,13],[445,142,18],[399,52,9]]){c.beginPath();for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,d=i%2?r*.45:r;c.lineTo(x+Math.cos(a)*d,y+Math.sin(a)*d);}c.closePath();c.fillStyle='#d38b2d';c.fill();}
 A.sprite(c,'dog',298,260,3.25,.3);
}
function gameRecord(){try{const live=App.mode==='live',raw=live?localStorage.getItem(G.KEY):null;const game=raw?G.roll(G.validate(JSON.parse(raw))):G.fresh();G.adoptLearning(game,window.DokdoGarden?.learning()||0);return game;}catch(e){return null;}}
function garden(canvas,s,game){if(!canvas||!game)return;A.animateIsland(canvas,()=>game);}
// 대문(door.js)이 같은 섬 기록을 읽어 그립니다.
window.DokdoSchoolV3={gameRecord};
function refresh(){
 syncArea();
 label('v3-live-entry-label','실시간 독도 보러 가기 ↗','Watch Dokdo live ↗');label('v3-channel-live-label','실시간 독도 보러 가기 ↗','Watch Dokdo live ↗');label('v3-info-live','실시간 독도 보러 가기 ↗','Watch Dokdo live ↗');
 label('v3-info-menu-title','독도 알아보기','Discover Dokdo');label('v3-info-menu-copy','위치·역사·생명·독도 시간','Place, history, wildlife & Dokdo time');label('v3-channel-menu-title','독도코리아 채널','Dokdo Korea Channel');label('v3-channel-menu-copy','최근 영상·라이브·음악과 이야기','Recent videos, live & music');
 label('v3-info-title','독도 알아보기','Discover Dokdo');label('v3-info-copy','독도의 위치와 모습, 살아가는 생명과 독도 시간을 만나요.','Explore Dokdo’s location, landscape, wildlife and Dokdo time.');label('v3-weather-link','독도 시간','Dokdo time');label('v3-question-link','240문항과 출처','240 questions & sources');label('v3-info-sources','그림·자료 출처','Artwork & sources');
 for(const id of['v3-home-site','footer-home-site']){const a=$(id);if(a){a.textContent=copy('독도 코리아 홈페이지 ↗','Dokdo Korea website ↗');a.href=copy('https://dokdo-korea-home.vercel.app/','https://dokdo-korea-home.vercel.app/en');}}// 홈페이지로 돌아가는 링크(영어 화면은 /en)
 label('v3-about-by','유튜브 채널 독도코리아가 운영합니다.','Run by the Dokdo Korea YouTube channel.');label('v3-about-2017','유튜브 채널 시작','YouTube channel begins');label('v3-about-2025','첫 음원 「독도 : 혼문」 발매','First album, Dokdo : Honmun');label('v3-about-2026','독도 코리아 스쿨 시작','Dokdo Korea School begins');label('v3-channel-about','채널 소개·연혁 전체 보기 →','About the channel & full history →');label('channel-operator','독도 코리아 스쿨은 유튜브 채널 독도코리아가 직접 만들고 운영합니다.','Dokdo Korea School is made and run by the Dokdo Korea YouTube channel.');label('channel-history-title','걸어온 길','Our story so far');label('channel-history-1','유튜브 채널 독도코리아 시작','The Dokdo Korea YouTube channel begins');label('channel-history-2','구독자 1만 명','10,000 subscribers');label('channel-history-3','첫 음원 Vol.1 「독도 : 혼문」 발매','First album, Vol.1 Dokdo : Honmun');label('channel-history-4','독도 퀴즈 100문제 연재','100 Dokdo quiz questions, posted in series');label('channel-history-5','독도코리아레이블 사업자 등록','Dokdo Korea Label registered as a business');label('channel-history-6','독도 코리아 스쿨 시작 · 구독자 7만 명','Dokdo Korea School begins · 70,000 subscribers');
 label('v3-channel-title','독도코리아 채널','Dokdo Korea Channel');label('v3-channel-copy','음악과 영상으로 독도의 이야기를 전합니다.','Sharing Dokdo’s story through music and video.');label('v3-channel-home','← 메인으로 돌아가기','← Back to the main menu');label('v3-latest-title','최근 공개 영상','Recent public videos');label('youtube-channel-link','채널에서 전체 영상 보기 ↗','All videos on YouTube ↗');label('channel-feed-retry','다시 불러오기','Try again');label('v3-channel-feed-note','공식 공개 영상 목록은 최대 15분간 보관됩니다. 눌러서 YouTube에서 보며, 자동으로 재생하지 않습니다.','The official public feed is cached for up to 15 minutes. Open a video on YouTube to watch; nothing plays automatically.');
 label('v3-main-language','English','한국어');$('v3-main-language').setAttribute('aria-label',copy('Switch to English','한국어로 바꾸기'));
 label('v3-entry-title','독도 문제, 한번 풀어 볼까요?','Ready for a Dokdo question?');label('v3-entry-description','배우고, 놀며 독도와 가까워져요.','Learn, play, and get closer to Dokdo.');
 lines('v3-choice-learn-title','독도 코리아\n스쿨','Dokdo Korea School');label('v3-choice-learn-description','문제를 풀며 독도를 알아가요.','Discover Dokdo, one question at a time.');label('v3-choice-learn-action','스쿨 들어가기 →','Start learning →');
lines('camp-title','독도 코리아\n월드','Dokdo Korea World');label('together-desc','독도 앞바다에 내 배 띄우기','Your own boat by Dokdo (in Korean)');label('camp-desc','낚시하고 배도 키우며 천천히 지내요.','Fish, grow your boat and take it slow.');label('camp-action','섬 생활하러 가기 →','Live island life →');
 lines('v3-choice-play-title','독도 코리아\n어드벤처','Dokdo Korea Adventure');label('v3-choice-play-description','게임하며 나의 섬을 가꿔요.','Play games and grow your own island.');label('v3-choice-play-action','어드벤처 들어가기 →','Start playing →');
 {const home=$('v3-main-home'),mark=document.createElement('b'),word=document.createElement('span');mark.setAttribute('aria-hidden','true');mark.textContent='⌂';word.textContent=copy('홈','Home');home.replaceChildren(mark,word);}$('v3-main-home').setAttribute('aria-label',copy('홈 · 처음 화면으로','Home · first screen'));label('v3-back-learning','← 스쿨로 돌아가기','← Back to Dokdo Korea School');
 const s=App.state;if(!s)return;
 // 나이대만 고른 사람은 아직 이어갈 수업이 없습니다. 푼 문제가 있어야 '이어서'입니다.
 const begun=Object.values(s.m||{}).some(r=>r&&(r.att>0||r.cor>0||r.courseLearned));
 label('v3-first-class',begun?'이어서 시작하기':'문제 풀러 가기',begun?'Continue learning':'Answer questions');
 // 힐링 공간은 스쿨 저장소를 읽지 않습니다. 닉네임은 주소로만 건네고, 없으면 붙이지 않습니다.
 const campNick=window.DokdoPrivacy.mayShare()?(s.name||'').trim():'';if($('camp-entry'))$('camp-entry').href='./camp/'+(campNick?'?nick='+encodeURIComponent(campNick):'');
 // DOKDO TOGETHER도 같은 원칙: 어린이 보호 확인을 통과한 때만 닉네임과 나라(두 글자 코드)를 건넵니다. 주소 뒤 조각(#)이라 서버 접속 기록에 남지 않습니다.
 const tgCC=campNick&&/^[A-Z]{2}$/.test(s.flag||'')?s.flag:'';if($('together-entry'))$('together-entry').href='./together/'+(campNick?'#nick='+encodeURIComponent(campNick)+(tgCC?'&cc='+tgCC:''):'');
 const en=document.documentElement.lang==='en',p=s.learningProfile,unit=C.unitInfo(p?.course?.unit||1),game=gameRecord(),summary=window.DokdoAppModel.summary(s);
 label('v3-area-label','DOKDO KOREA SCHOOL','DOKDO KOREA SCHOOL · LEARNING');
 label('v3-greeting','오늘도, 한 걸음만.','One little step today.');label('v3-subtitle','알아갈수록 가까워지는 나의 독도.','A little learning brings Dokdo closer.');
 label('v3-today','오늘의 독도 이야기','TODAY’S DOKDO STORY');// 첫 단원은 나이대마다 다릅니다(course-meta의 startUnit). 나이대를 고르기 전에는 단원 이름을 미리 말하지 않습니다.
 if(p)label('v3-lesson-title',unit.ko,unit.en);else label('v3-lesson-title','나에게 맞는 첫 이야기','Your first story');
 label('v3-lesson-meta','짧은 이야기 · 5문제','A short story · 5 questions');
 label('v3-start-label',begun?'이어서 시작하기':'첫 이야기 시작하기',begun?'Continue learning':'Start my first story');
 const climb=C.climbState(p),again=climb.done;label('v3-climb-title','독도 도전','Dokdo challenge');label('v3-climb-copy',again?'네 단계를 모두 통과했어요 · 정답률 '+climb.rate+'%':'하 → 중 → 상 → 최상',again?'All four steps cleared · '+climb.rate+'% accuracy':'Easy → Medium → Hard → Expert');label('start-climb',again?'최상 문제 더 풀기':climb.name.ko+' 도전하기',again?'More Expert questions':'Take the '+climb.name.en+' step');
 label('v3-path-title','나의 배움길','My learning path');label('v3-all-units','전체 이야기 보기 →','All stories →');label('v3-island-title','배운 만큼 자라는 내 독도','My growing Dokdo');label('v3-island-link','내 독도 꾸미기 →','Decorate my Dokdo →');
 label('v3-snapshot-note','문제를 풀면 해국이, 달리면 잔디가 자라요.','Answer questions to grow flowers. Run to grow grass.');
 label('v3-review-title','배운 이야기, 기억나나요?','Remember this story?');label('v3-review-copy','전에 만난 문제로 가볍게 떠올려요.','Recall what you learned before.');
 label('v3-play-title','이제, 독도에서 놀까요?','Time to play on Dokdo?');label('v3-play-copy','삽살개와 달리고, 바다를 깨끗하게.','Run with Sapsal, or clean the sea.');label('v3-play-link','독도 코리아 어드벤처 가기 →','Visit Dokdo Korea Adventure →');
 label('v3-home-note',...(window.DokdoRecordSyncUI?.saved?window.DokdoRecordSyncUI.HOME:['기록은 이 브라우저에 저장돼요.','Your record is saved in this browser.']));label('v3-more-label','더보기','More');label('v3-optional-label','더 정하기 · 닉네임과 학교 (선택)','More choices · nickname & school (optional)');label('v3-profile-entry','닉네임·국가·학교 설정','Nickname, country & school');label('v3-profile-menu','닉네임·국가·학교','Nickname, country & school');
 label('v3-source-label','자료 출처 보기','Sources');label('v3-feedback-label','조금 더 알아보기','A little more detail');
 const lap=p?C.lapState(p):null,count=lap?.open?lap.count:p?C.courseEvidence(p,s.m).completed:0;label('v3-path-count',(lap?.open?'두 번째 바퀴 ':'')+count+' / 12 이야기',(lap?.open?'Second lap ':'')+count+' / 12 stories');
 const gardenPlan=game&&window.DokdoGarden?.plan(game,summary.lights);
 label('v3-lights',gardenPlan?'해국 '+gardenPlan.flowers+'/100 · 잔디 '+gardenPlan.grass+'/100':summary.lights+'개의 배움',gardenPlan?'Flowers '+gardenPlan.flowers+'/100 · Grass '+gardenPlan.grass+'/100':summary.lights+' learning lights');
 if(game){garden($('play-entry-island'),s,game);const lv=G.islandLevel(game),done=G.islandComplete(game);label('v3-island-level',done?'★ 별 · 완성':'섬 '+lv+'단계',done?'Star · Complete':'Island stage '+lv);$('v3-garden-progress').max=20;$('v3-garden-progress').value=game.growth.cleared;label('v3-next-gift','강치 '+game.growth.seals+'/10마리 · '+game.xp+' XP','Gangchi '+game.growth.seals+'/10 · '+game.xp+' XP');}
 else label('v3-next-gift','어드벤처 기록을 확인해 주세요.','Please check your Adventure record.');
 const list=$('v3-path');list.replaceChildren();const n=unit.id;
 if(!p){const empty=document.createElement('p');empty.className='fine';empty.textContent=copy('나이대를 고르면 첫 이야기와 배움길을 보여 드려요.','Choose your age band to see your first story and path.');list.append(empty);}
 else for(let i=0;i<3;i++){const id=(n-1+i)%12+1,u=C.unitInfo(id),done=!!p?.course?.[lap?.open?'lap2':'completed']?.[p.course.track+':'+id],row=document.createElement('div');row.className='v3-stop'+(i===0?' current':'')+(done?' done':'');const icon=document.createElement('span');icon.className='v3-stop-icon';icon.textContent=done?'✓':i===0?'★':String(id).padStart(2,'0');icon.setAttribute('aria-hidden','true');const text=document.createElement('div'),small=document.createElement('small'),name=document.createElement('b');small.textContent=copy(i===0?'지금 만날 이야기':'다음 이야기',i===0?'YOUR NEXT STEP':'UP NEXT');name.textContent=en?u.en:u.ko;text.append(small,name);row.append(icon,text);if(i===0){row.setAttribute('aria-current','step');const tag=document.createElement('span');tag.className='v3-now';tag.textContent=copy('여기부터','START HERE');row.append(tag);}list.append(row);}
 const mascot=$('v3-mascot');if(mascot){const c=mascot.getContext('2d');c.clearRect(0,0,mascot.width,mascot.height);A.sprite(c,'dog',97,132,1.9,.3);}
 if($('lesson-result')&&!$('lesson-result').hidden)decorateResult();
 if(!$('view-channel').hidden){renderChannel();loadChannel();}
}
const channelFeed={status:'idle',data:null,loading:false,expires:0};
function renderChannel(){
 const status=$('channel-feed-status'),time=$('channel-feed-time'),list=$('channel-latest-list');list.replaceChildren();time.hidden=true;
 $('channel-feed-retry').hidden=channelFeed.status!=='error';
 if(App.mode!=='live'){status.textContent=copy('미리보기에서는 최근 영상을 불러오지 않습니다. 공식 채널에서 확인해 주세요.','This preview does not fetch recent videos. Open the official channel to see them.');return;}
 if(channelFeed.status==='error'){status.textContent=copy('최근 영상을 불러오지 못했어요. 잠시 후 다시 시도하거나 채널에서 확인해 주세요.','Recent videos could not be loaded. Try again later or open the channel.');return;}
 if(channelFeed.status!=='ready'){status.textContent=copy('공식 YouTube 채널의 최근 영상을 불러오고 있어요.','Loading recent videos from the official YouTube channel.');return;}
 status.textContent=copy('YouTube 공식 공개 목록 · 공개일이 최근인 순서','Official YouTube public feed · newest publication first');
 const locale=document.documentElement.lang==='en'?'en-US':'ko-KR';
 time.textContent=copy('목록 확인: ','Feed checked: ')+new Date(channelFeed.data.checkedAt).toLocaleString(locale,{timeZone:'Asia/Seoul'})+copy(' (한국 시간)',' (Korea time)');time.hidden=false;
 for(const item of channelFeed.data.items){const a=document.createElement('a');a.className='v3-video';a.href='https://www.youtube.com/watch?v='+item.id;a.target='_blank';a.rel='noopener noreferrer';const img=document.createElement('img');img.src='https://i.ytimg.com/vi/'+item.id+'/hqdefault.jpg';img.alt='';img.loading='lazy';img.width=480;img.height=360;const name=document.createElement('strong');name.textContent=item.title;const date=document.createElement('small');date.textContent=copy('공개일 ','Published ')+new Date(item.published).toLocaleDateString(locale,{year:'numeric',month:'short',day:'numeric',timeZone:'Asia/Seoul'});a.append(img,name,date);list.append(a);}
}
async function loadChannel(force=false){
 if(App.mode!=='live'||channelFeed.loading||!force&&(channelFeed.status==='error'||channelFeed.status==='ready'&&Date.now()<channelFeed.expires))return;
 channelFeed.loading=true;channelFeed.status='loading';renderChannel();const ctrl=new AbortController(),timer=setTimeout(()=>ctrl.abort(),10000);
 try{const response=await fetch('/api/channel',{credentials:'omit',signal:ctrl.signal});if(!response.ok)throw Error('Channel feed unavailable.');const data=await response.json();if(data.state!=='ok'||data.channelId!=='UCVfBrS1H2crOZHjf2I1mv0A'||!Number.isFinite(Date.parse(data.checkedAt))||!Array.isArray(data.items)||!data.items.length||data.items.length>6||data.items.some(item=>!item||!/^[A-Za-z0-9_-]{11}$/.test(item.id)||typeof item.title!=='string'||!item.title.trim()||item.title.length>300||!Number.isFinite(Date.parse(item.published))))throw Error('Invalid channel feed.');channelFeed.data=data;channelFeed.expires=Date.parse(data.checkedAt)+15*60000;channelFeed.status='ready';}
 catch(e){channelFeed.data=null;channelFeed.status='error';}
 finally{clearTimeout(timer);channelFeed.loading=false;renderChannel();}
}
function decorateResult(){
 const box=$('lesson-result');if(box.querySelector('.v3-result-island'))return;
 const game=gameRecord();if(!game)return;const picture=document.createElement('canvas');picture.width=700;picture.height=265;picture.className='v3-result-island';picture.setAttribute('role','img');picture.setAttribute('aria-label',copy('이번 배움 뒤의 내 독도 상상 풍경','My imagined Dokdo after learning'));garden(picture,App.state,game);box.querySelector('.result-score')?.after(picture);
 const details=document.createElement('details'),head=document.createElement('summary');head.textContent=copy('배운 내용과 자세한 기록','What I learned & details');details.className='v3-result-details';details.append(head);for(const child of [...box.children])if(child.matches('p:not(.result-score):not(.result-grade):not(.result-again):not(.unit-open):not(.course-done),.lesson-takeaway,.share-row'))details.append(child);box.append(details);
 const row=box.querySelector('.button-row');if(row){const play=document.createElement('a'),live=App.mode==='live';play.href=live?'./games.html':'https://dokdo-school-v2.vercel.app/dokdo-next/games.html';if(!live){play.target='_blank';play.rel='noopener noreferrer';}play.className='v3-result-play';play.textContent=live?copy('받은 도전권으로 놀기 →','Play with my tickets →'):copy('운영 독도 코리아 어드벤처 열기 →','Open live Dokdo Korea Adventure →');row.append(play);
  // 힐링 2단계: 배운 경험치가 힐링 레벨에 들어가므로 결과 화면에서 바로 독도로 갈 수 있게 한 줄을 둔다.
  const sea=document.createElement('a');sea.href=live?'./camp/':'https://dokdo-school-v2.vercel.app/dokdo-next/camp/';if(!live){sea.target='_blank';sea.rel='noopener noreferrer';}sea.className='v3-result-sea';sea.textContent=copy('독도로 가기 · 배운 만큼 힐링 레벨이 올라요 →','Go to Dokdo · learning raises your healing level →');row.append(sea);}
}
// Reuse the same controls so their existing lesson handlers and keyboard semantics survive.
const start=$('start-lesson');start.replaceChildren();const startLabel=document.createElement('span');startLabel.id='v3-start-label';start.append(startLabel);$('v3-start-slot').append(start);
$('v3-review-slot').append($('start-review'));
$('v3-island-slot').append($('play-entry-island'));
$('v3-main-language').onclick=()=>$('language').click();$('v3-profile-entry').onclick=()=>App.editProfile();$('v3-profile-menu').onclick=()=>{$('v3-more').open=false;App.editProfile();};$('v3-home-site').addEventListener('click',()=>{$('v3-more').open=false;});$('v3-channel-about').onclick=()=>{$('v3-more').open=false;const d=$('channel-info-dialog');if(d&&!d.open)d.showModal();};$('v3-enter-learn').onclick=enterLearning;$('v3-first-class').onclick=()=>{if(enterLearning())$('start-lesson').click();};$('v3-learn-nav').onclick=enterLearning;
$('brand-home').onclick=enterMain;$('v3-main-home').onclick=enterMain;
$('v3-channel-home').onclick=enterMain;$('channel-feed-retry').onclick=()=>loadChannel(true);$('v3-info-sources').onclick=()=>$('open-sources').click();
$('nav-map').onclick=()=>{const previous=learningEntered;learningEntered=true;const moved=originalMap();if(moved===false)learningEntered=previous;syncArea();};
$('v3-all-units').onclick=()=>App.view('learn');
$('v3-explore').onclick=()=>{if(!enterLearning())return;document.body.classList.add('v3-exploring');refresh();$('v3-info-title').scrollIntoView({block:'start'});};
$('v3-back-learning').onclick=()=>{document.body.classList.remove('v3-exploring');App.view('home');};
const legacy=$('legacy-banner');if(legacy)$('view-home').prepend(legacy);
// Optional public profile fields are disclosed together, with their existing visibility notices intact.
const form=$('age-form'),optional=document.createElement('details'),optionalTitle=document.createElement('summary');optional.className='v3-optional-profile';optional.open=true;optionalTitle.id='v3-optional-label';optional.append(optionalTitle);
for(const id of ['nickname','flag-select','flag-other','school-cat','school-name']){const field=$(id)?.closest('label');if(field)optional.append(field);if(id==='nickname'&&$('nickname-privacy'))optional.append($('nickname-privacy'));}
for(const el of [...form.querySelectorAll('[data-i18n="nicknamePublic"],[data-i18n="schoolPublic"]')])optional.append(el);
const ageField=$('age-band').closest('label');form.insertBefore(optional,$('age-error'));form.insertBefore(ageField,$('age-recover-link'));if($('age-easy'))optional.append($('age-easy').closest('label'));
document.addEventListener('dokdo:present',refresh);
document.addEventListener('dokdo:view',()=>{if(App.lesson||!$('view-learn').hidden||!$('view-home').hidden)learningEntered=true;document.body.classList.remove('v3-exploring');$('v3-more').open=false;document.body.classList.toggle('v3-in-lesson',!!App.lesson);refresh();});
document.addEventListener('dokdo:question',()=>{document.body.classList.add('v3-in-lesson');const q=App.lesson;const scope=$('v3-question-scope');scope.textContent=q?.item?.scope||'';scope.hidden=!scope.textContent;label('v3-question-guide','답이라고 생각하는 보기를 눌러 보세요.','Tap the answer you think is right.');$('v3-question-guide').hidden=!$('teaching').hidden;if(q)$('lesson').setAttribute('aria-label',copy('독도 이야기 · '+(q.index+1)+'번째 문제','Dokdo story · Question '+(q.index+1)));});
document.addEventListener('dokdo:answered',()=>{$('v3-question-guide').hidden=true;});
document.addEventListener('dokdo:result',()=>{document.body.classList.remove('v3-in-lesson');decorateResult();});
window.addEventListener('storage',e=>{if(e.key===G.KEY)refresh();});window.addEventListener('pageshow',refresh);
entryArt();refresh();if(areaParams.get('profile')==='1')App.editProfile();
// 설명은 평소에 감추고 i를 누르면 보입니다.
function infoButton(host,box){
 if(!host||host.querySelector('.info-i'))return;const b=document.createElement('button');b.type='button';b.className='info-i';b.textContent='i';
 const paint=()=>{const on=box.classList.contains('show-info');b.setAttribute('aria-expanded',String(on));b.setAttribute('aria-label',on?copy('설명 접기','Hide details'):copy('설명 보기','Show details'));};
 b.onclick=()=>{box.classList.toggle('show-info');paint();};paint();host.append(b);
}
infoButton($('v3-climb-title').parentElement,document.querySelector('.v3-home'));
document.addEventListener('dokdo:question',()=>{const box=$('lesson');box.classList.toggle('compact',App.lesson?.mode==='climb');box.classList.remove('show-info');if(App.lesson?.mode==='climb')infoButton(document.querySelector('#lesson .lesson-context'),box);});
document.addEventListener('dokdo:result',()=>{const box=$('lesson-result');box.classList.remove('show-info');if(box.classList.contains('compact'))infoButton(box.querySelector('.result-score'),box);});
// 라이브나 게시글에서 ?area=climb로 들어오면 고를 것 없이 바로 도전을 엽니다.
if(areaParams.get('area')==='climb')setTimeout(()=>$('start-climb').click(),0);
})();
