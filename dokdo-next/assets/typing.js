/* 독도 노래 타자연습: 독도코리아 노래 가사를 한 줄씩 따라 치며 타수·정확도를 잰다.
 * 기록은 이 기기의 dk-type-* 키에만 저장한다. 어드벤처의 도전권·섬 경험치·저장과 연결하지 않는다.
 * 가사는 구글 시트 「독도코리아 발매곡 아카이브」 '가사' 탭의 칸을 그대로 옮긴 것이다. 고치거나 지어내지 않는다.
 * GA에는 고정된 사건 이름과 곡 id·타수·정확도만 보낸다(assets/analytics.js 허용 목록). */
(function(root,factory){const api=factory(root);if(typeof module==='object'&&module.exports)module.exports=api;else{root.DokdoTyping=api;const d=root.document;if(d&&d.getElementById('typing'))api.boot(d);}})(typeof globalThis!=='undefined'?globalThis:this,function(root){
'use strict';
// ── 가사 원문 (시트 칸 그대로) ──
const SHEET={
// 시트 L08 · 독도코리아 Vol.7 트랙 1 「독도는 대한민국」
korea:`[Chorus]
삼국사기 우산국
세종실록 지리지
일본기록 태정관
독도는 대한민국

[Verse 1]
오백십이 년 신라
이사부 나무사자
우산국 무릎 꿇던 날
울릉과 독도가 하나
울릉과 독도가 하나
세종실록 지리지
날 맑으면 보인다
동국여지승람에
두 섬은 나란히 있다

[Verse 2]
안용복 노를 저어
에도 바다 건너가니
돗토리번 답을 했지
우리 땅이 아니오
막부는 도해금지
넘어가지 말라 했지
일본 외무성 내탐서
송도는 조선의 섬

[Verse 3]
태정관 일본 최고기구
죽도 외 일도는
일본과 관계없다
제 손으로 적어놓고
제 발로 지우러 왔나
고종황제 칙령
울도군의 섬 석도
전쟁 틈에 빼앗고
거짓 종이 한 장에
심흥택 붓을 들어
본군 소속 독도라

[Outro]
삼국사기 우산국
세종실록 지리지
일본기록 태정관
독도는 대한민국
연합국 각서 육칠칠
독도는 대한민국
에헤라 디야~ 헤이! 헤이!`,
// 시트 L13 · 독도코리아 Vol.11 트랙 1 「독도의 역사」
history:`[Chorus]
삼국사기 우산국
세종실록 지리지
일본기록 태정관
독도는 대한민국

[Verse 1]
고려, 삼국사기 기록
신라, 우산국 복속
이사부, 장군 정벌
세종, 실록 지리지
신증, 동국여지승람
어부, 안용복 일본항의.
울릉, 수토제도 시행
독도, 수천년 역사 한국땅

[Verse 2]
에도, 돗토리번 회답
막부, 도해금지령 내림
조선, 장한상 수토
영조, 동국문헌비고
순조, 만기요람 기록
조선국, 교제시말 내탐서
송도, 죽도옆에 있는 섬
조선동해안도

[Verse 3]
태정관, 일본 최고기구
지령, 독도일본아님
고종, 칙령 사십일
러일, 침탈 전쟁
시마네현, 불법 고시
심흥택, 불법편입 보고
각서, 연합국최고사령관
샌프란시스코 조약

[Outro]
삼국사기 우산국
세종실록 지리지
일본기록 태정관
독도는 대한민국
에헤라 디야~ 헤이! 헤이!`
};
// 2026-11-04 교수님 확인: 시트 L08의 받아쓰기 오류 세 곳을 바로잡음 — '칙칙령'→'칙령', '심흥붓을 들어'→'심흥택 붓을 들어', Outro 첫 줄 '삼국사기 우산국사기 우산국'→'삼국사기 우산국'.
const EXCLUDE={korea:[]};
function parseSheet(raw){const out=[];let cur=null;for(const r of String(raw).split(/\r?\n/)){const l=r.trim();if(!l)continue;const m=l.match(/^\[(.+)\]$/);if(m){cur={tag:m[1].trim(),lines:[]};out.push(cur);continue;}if(!cur){cur={tag:'',lines:[]};out.push(cur);}cur.lines.push(l);}return out;}
// 꼬리표([Chorus] 등)는 치지 않는다. 후렴은 처음 나온 곳에서 한 번만 치고, Outro 앞머리의 후렴 반복도 건너뛴다.
function buildLines(raw,exclude){const skip=(tag,text)=>(exclude||[]).some(x=>x.tag===tag&&x.text===text);let chorus=null;const out=[];
 for(const sec of parseSheet(raw)){const lines=sec.lines.filter(l=>!skip(sec.tag,l));
  if(/^chorus$/i.test(sec.tag)){if(!chorus){chorus=lines.slice();out.push(...lines);}continue;}
  if(/^outro$/i.test(sec.tag)&&chorus&&lines.length){let k=chorus.indexOf(lines[0]);while(k>=0&&k<chorus.length&&lines.length&&lines[0]===chorus[k]){lines.shift();k++;}}
  out.push(...lines);}
 return out;}
const ko=lines=>lines.map(l=>[l,'']);
// 곡 데이터 — 독도 아리랑 가사는 레이블 가사 문서(작사 이준영) 그대로(시트 L07).
const SONGS=[
 {id:'korea',no:'01',title:'독도는 대한민국',en:'Dokdo Is Korea',sub:'한국어',subEn:'Korean',src:'독도코리아 Vol.7 · 1번 트랙 · 가사 시트 L08',srcEn:'Dokdo Korea Vol.7 · Track 1 · Lyrics sheet L08',lines:ko(buildLines(SHEET.korea,EXCLUDE.korea))},
 {id:'history',no:'02',title:'독도의 역사',en:'History of Dokdo',sub:'한국어',subEn:'Korean',src:'독도코리아 Vol.11 · 1번 트랙 · 가사 시트 L13',srcEn:'Dokdo Korea Vol.11 · Track 1 · Lyrics sheet L13',lines:ko(buildLines(SHEET.history,[]))},
 {id:'arirang',no:'03',title:'독도 아리랑',en:'Dokdo Arirang',sub:'English · 외국인용',subEn:'English · For international players',src:'독도코리아 Vol.6 · 가사 시트 L07',srcEn:'Dokdo Korea Vol.6 · Lyrics sheet L07',lines:[
  ['Arirang Arirang Arariyo','아리랑 아리랑 아라리요'],
  ['Through the ages shining, the waves still flow','세월을 넘어 빛나며, 파도는 여전히 흐르고'],
  ['Arirang Arirang, forever we know','아리랑 아리랑, 우리는 영원히 알아'],
  ["Dokdo is Korea's beautiful island",'독도는 한국의 아름다운 섬'],
  ['From ancient times, your name was sung','먼 옛날부터, 네 이름은 노래로 불렸고'],
  ['Stories of the sea where the bells were rung','종소리 울리던 바다의 이야기가 전해져'],
  ['Written in the scrolls, in the hearts of all','두루마리에 기록되고, 모두의 가슴속에 새겨진'],
  ["Dokdo is Korea's beautiful island",'독도는 한국의 아름다운 섬'],
  ['The sea lions sang beneath the waves','파도 아래서 강치들이 노래했어'],
  ['Guardians of Dokdo through ancient days','먼 옛날부터 독도를 지키던 존재들'],
  ["They're gone now, but their cry remains",'이제 그들은 사라졌지만, 그 울음소리는 남아있어'],
  ["Dokdo is Korea's beautiful island",'독도는 한국의 아름다운 섬'],
  ['Centuries pass, yet you remain','수백 년이 흘러도, 너는 여전히 그 자리에'],
  ['Glorious isle on the endless main','끝없는 바다 위의 찬란한 섬'],
  ['Forever bright, forever ours','영원히 빛나고, 영원히 우리의 것'],
  ["Dokdo is Korea's beautiful island",'독도는 한국의 아름다운 섬'],
  ['Arirang Arirang Arariyo','아리랑 아리랑 아라리요'],
  ['From the past to the future, the winds still blow','과거에서 미래로, 바람은 여전히 불어오고'],
  ['Arirang Arirang, forever we know','아리랑 아리랑, 우리는 영원히 알아'],
  ["Dokdo is Korea's beautiful island",'독도는 한국의 아름다운 섬']
 ]}
];
// 이 놀이의 저장 키는 이 넷뿐이다. 어드벤처(games-core.js)의 키를 읽거나 쓰지 않는다. 새 방식 기록은 잣대가 달라 명예의 전당과 따로 둔다.
const KEYS=Object.freeze({sound:'dk-type-sound',hall:'dk-type-hall',nick:'dk-type-nick',story:'dk-type-story-v1'});
const SOUNDS=['off','click','type','drop'];

// ── 순수 규칙 (화면 없이 시험할 수 있음) ──
function createStore(storage){return{get(k,d){try{const v=storage.getItem(k);return v?JSON.parse(v):d;}catch(e){return d;}},set(k,v){try{storage.setItem(k,JSON.stringify(v));return true;}catch(e){return false;}}};}
// 깨진 저장은 버리고 빈 기록으로 시작한다.
function cleanHall(v){const out={};if(!v||typeof v!=='object'||Array.isArray(v))return out;for(const s of SONGS){const rows=v[s.id];if(!Array.isArray(rows))continue;out[s.id]=rows.filter(r=>r&&typeof r==='object'&&typeof r.name==='string'&&Number.isFinite(r.cpm)&&Number.isFinite(r.acc)).map(r=>({name:r.name.slice(0,12),cpm:r.cpm,acc:r.acc,date:String(r.date||'')})).slice(0,10);}return out;}
function cleanSound(v){return SOUNDS.includes(v)?v:'click';}
function addHall(all,songId,row){const arr=(all[songId]||[]).slice();arr.push(row);arr.sort((a,b)=>b.cpm-a.cpm||b.acc-a.acc);all[songId]=arr.slice(0,10);return all;}
// 타수: 한글은 자모 타건 수(겹모음·겹받침 2타), 그 밖의 글자는 1타
const JUNG2=new Set([9,10,11,14,15,16,19]); // ㅘㅙㅚㅝㅞㅟㅢ
const JONG2=new Set([3,5,6,9,10,11,12,13,14,15,18]); // ㄳㄵㄶㄺㄻㄼㄽㄾㄿㅀㅄ
function strokes(ch){const c=ch.codePointAt(0);if(c>=0xAC00&&c<=0xD7A3){const s=c-0xAC00,jung=Math.floor(s%588/28),jong=s%28;return 1+(JUNG2.has(jung)?2:1)+(jong?(JONG2.has(jong)?2:1):0);}return 1;}
const norm=s=>s.replace(/[‘’ʼ]/g,"'").replace(/[“”]/g,'"');
function lineScore(line,typed){let gs=0,gc=0;for(let i=0;i<typed.length&&i<line.length;i++){if(typed[i]===line[i]){gs+=strokes(line[i]);gc++;}}return{gs,gc};}
function cpmOf(goodStrokes,sec){return sec>1?Math.round(goodStrokes/(sec/60)):0;}
function accOf(typedCount,errCount){return typedCount?Math.max(0,Math.round(100*(typedCount-errCount)/typedCount)):100;}
function newTally(){return{typedCount:0,errCount:0,prevLen:0,marked:new Set()};}
// 새로 친 글자마다 1번 센다. 틀린 자리는 고쳐도 오타로 남는다(같은 자리는 한 번만).
function tally(T,line,typed,composing){const upto=composing?typed.length-1:typed.length;
 if(upto>T.prevLen){for(let i=T.prevLen;i<upto;i++){T.typedCount++;if(typed[i]!==line[i]&&!T.marked.has(i)){T.errCount++;T.marked.add(i);}}}T.prevLen=Math.max(0,Math.min(T.prevLen,upto));if(upto>T.prevLen)T.prevLen=upto;return T;}
// 줄을 넘길 때 못 친 글자는 오타로 센다.
function commitTally(T,line,typed){const missing=Math.max(0,line.length-typed.length);T.typedCount+=missing;T.errCount+=missing;T.prevLen=0;T.marked=new Set();return T;}
// 치는 중인 마지막 한글 글자는 세지 않고, 다음 글자로 넘어가거나 줄을 넘길 때 센다. 조합 신호 없이 글자를 지우고 다시 넣는 자판(ㅅ→사→삼)에서도 같다.
// 이미 센 글자만 남은 때(지우고 다시 넣는 사이)에는 그대로 둔다.
function settle(T,line,typed,composing){const open=(composing||/[ㄱ-ㆎ가-힣]$/.test(typed))&&typed.length>T.prevLen;return tally(T,line,typed,open);}
// 줄을 넘기려면 글자의 70%는 제자리에 맞아야 한다(아무 글자나 치고 Enter로 완주하던 문제).
const PASS=0.7;
function passLine(line,typed){return !!line.length&&lineScore(line,typed).gc/line.length>=PASS;}

// ── 새 방식: 절마다 치는 법이 바뀐다 ──
const PARTS=[
 {ko:'보고 치기',en:'Copy',koTip:'가사를 보고 그대로 쳐요.',enTip:'Type the line as you see it.'},
 {ko:'빈칸 채우기',en:'Fill the blank',koTip:'첫소리만 남은 낱말을 떠올려 쳐요.',enTip:'Part of the line is hidden. Recall it and type.'},
 {ko:'이어질 줄 고르기',en:'Pick the next line',koTip:'세 줄 가운데 이어질 줄을 고른 다음 쳐요.',enTip:'Pick the line that comes next, then type it.'},
 {ko:'흘러가기 전에 치기',en:'Beat the tide',koTip:'물결 막대가 다 줄기 전에 쳐요. 점점 빨라져요.',enTip:'Finish before the tide bar runs out. It gets faster.'}];
const STAR_AT=0.7,PART_LINES=5;
// 빈칸으로 낼 낱말(가사에 있는 말 그대로). 없으면 그 줄에서 가장 긴 낱말을 쓴다.
const WORDS=['안용복','돗토리번','도해금지령','도해금지','외무성','내탐서','장한상','동국문헌비고','만기요람','교제시말','죽도','송도','우리 땅'];
function storyParts(s){if(!SHEET[s.id]){const L=s.lines;return[L.slice(0,4),L.slice(4,8),L.slice(8,16),L.slice(16)];}
 const sec=parseSheet(SHEET[s.id]),of=t=>ko(sec.find(x=>x.tag===t).lines);return[of('Verse 1'),of('Verse 2'),of('Verse 3'),of('Outro')];}
function hideSpots(line,count){const words=line.split(' ').map(w=>w.replace(/[^\p{L}']/gu,'')).filter(w=>w.length>1).sort((a,b)=>b.length-a.length),pick=[];
 for(const w of [...WORDS.filter(w=>line.includes(w)),...words])if(pick.length<count&&!pick.some(p=>p.includes(w)||w.includes(p)))pick.push(w);
 const out=new Set();for(const w of pick){const at=line.indexOf(w);for(let i=0;i<w.length;i++)if(w[i]!==' ')out.add(at+i);}return out;}
const CHO='ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ';
// 가린 글자 자리에 보이는 것: 한글은 첫소리, 로마자는 낱말의 첫 글자만
function hintOf(line,i){const c=line.codePointAt(i);if(c>=0xAC00&&c<=0xD7A3)return CHO[Math.floor((c-0xAC00)/588)];return i===0||line[i-1]===' '?line[i]:'·';}
function shuffle(a,rnd){a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(rnd()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
// 흘러가는 시간(초): 이 판에서 잰 내 빠르기에 맞추고, 뒤로 갈수록 여유가 준다.
function driftSec(line,pace,i,n){const all=[...line].reduce((x,c)=>x+strokes(c),0);return 1.5+all/(Math.max(40,Math.min(300,pace||60))/60)*(1.1-0.35*(n>1?i/(n-1):0));}
// 한 판의 상태. 화면 없이 시험할 수 있다. 줄마다 깔끔하게 쳤는지(clean)를 모아 절마다 별을 준다.
function createStory(s,rnd=Math.random){
 const parts=storyParts(s),all=[...new Set(s.lines.map(l=>norm(l[0])))],lines=[];
 parts.forEach((list,p)=>{const last=p===3,n=last?list.length:Math.min(PART_LINES,list.length-(p===2?1:0)),low=p===2?1:0,from=last?0:low+Math.floor(rnd()*(list.length-n-low+1));
  for(let i=0;i<n;i++){const[text,mean]=list[from+i],line=norm(text),prev=from+i>0?norm(list[from+i-1][0]):'';
   lines.push({part:p,i,n,text:line,mean,prev,hide:p===1?hideSpots(line,i===n-1?2:1):new Set(),options:p===2?shuffle([line,...shuffle(all.filter(x=>x!==line&&x!==prev),rnd).slice(0,2)],rnd):null,clean:true,done:false});}});
 let at=0,stroke=0,sec=0;
 return{lines,get at(){return at;},get line(){return lines[at]||null;},get over(){return at>=lines.length;},
  get pace(){return sec>3?stroke/(sec/60):60;},
  get picking(){const l=lines[at];return !!l&&!!l.options;},
  pick(text){const l=lines[at];if(!l||!l.options)return null;const ok=text===l.text;if(!ok)l.clean=false;l.options=null;return ok;},
  // 가린 낱말을 틀리게 쳤거나 글자 보기를 누르면 다시 보여 주고, 그 줄은 깔끔한 줄에서 뺀다.
  reveal(){const l=lines[at];if(!l||!l.hide.size)return false;l.hide=new Set();l.clean=false;return true;},
  slip(typed,upto){const l=lines[at];if(l)for(const i of l.hide)if(i<upto&&typed[i]!==l.text[i])return this.reveal();return false;},
  late(){const l=lines[at];if(l)l.clean=false;},
  limit(){const l=lines[at];return l&&l.part===3?driftSec(l.text,this.pace,l.i,l.n):0;},
  commit(errors,seconds){const l=lines[at];if(!l||l.options)return false;if(l.part===0&&errors>1)l.clean=false;l.done=true;if(l.part<3&&seconds>0){stroke+=[...l.text].reduce((x,c)=>x+strokes(c),0);sec+=seconds;}at++;return true;},
  tally(p){const L=lines.filter(l=>l.part===p);return{ok:L.filter(l=>l.done&&l.clean).length,all:L.length};},
  starred(p){const x=this.tally(p);return x.ok/x.all>=STAR_AT;}};}
function cleanStory(v){v=v&&typeof v==='object'&&!Array.isArray(v)?v:{};const out={way:v.way==='copy'?'copy':'story',rec:{}};for(const s of SONGS){const r=v.rec&&typeof v.rec==='object'?v.rec[s.id]:null;if(!r||!Number.isInteger(r.ok)||!Number.isInteger(r.all)||r.ok<0||r.all<1||r.ok>r.all||r.all>60)continue;out.rec[s.id]={ok:r.ok,all:r.all,stars:Number.isInteger(r.stars)?Math.max(0,Math.min(4,r.stars)):0,cpm:Number.isFinite(r.cpm)&&r.cpm>0?Math.round(r.cpm):0};}return out;}
// 별은 줄지 않는다. 깔끔한 줄이 더 많거나, 같은 줄 수에서 더 빠르면 새 기록이다.
function keepStory(old,now){const better=!old||now.ok/now.all>old.ok/old.all||(now.ok/now.all===old.ok/old.all&&now.cpm>old.cpm);return{better,rec:{...(better?now:old),stars:Math.max(now.stars,old?old.stars:0)}};}
// 붙여넣기·끌어 놓기·자동완성처럼 여러 글자를 한 번에 넣는 입력은 막는다.
function blockInput(inputType,isComposing,data){if(['insertReplacementText','insertFromPaste','insertFromDrop','insertFromYank'].includes(inputType))return true;return inputType==='insertText'&&!isComposing&&!!data&&data.length>2;}

// ── 화면 ──
function boot(doc){
const $=id=>doc.getElementById(id);
let ls=null;try{ls=root.localStorage;}catch(e){}
const store=createStore(ls);
const en=()=>root.DokdoLanguage?.lang==='en';
const tr=(k,e)=>en()?e:k;
const titleOf=s=>en()?s.en:s.title;
const track=(n,p)=>{try{root.DokdoAnalytics?.track(n,p);}catch(e){}};

let song=null,li=0,startAt=0,goodStrokes=0,goodChars=0,typedChars=0,timer=0,done=false,lastResult=null,composing=false,T=newTally();
let saved=cleanStory(store.get(KEYS.story,{})),run=null,lineAt=0,lineErr=0,driftAt=0,partShown=-1;
const isStory=()=>saved.way==='story';
const lines=()=>run?run.lines.map(l=>[l.text,l.mean]):song.lines;
let snd=cleanSound(store.get(KEYS.sound,'click')),hallSong=SONGS[0].id;
function hallData(){return cleanHall(store.get(KEYS.hall,{}));}

function renderSongs(){const box=$('songs');box.replaceChildren();for(const s of SONGS){const b=doc.createElement('button');b.type='button';b.className='song';b.disabled=!s.lines.length;b.setAttribute('aria-pressed',String(!!song&&song.id===s.id));
 const no=doc.createElement('span');no.className='no';no.textContent=s.no;const t=doc.createElement('b');t.textContent=titleOf(s);const sub=doc.createElement('span');sub.className='sub';sub.textContent=(en()?s.subEn:s.sub)+' · '+(isStory()?(saved.rec[s.id]?'★'+saved.rec[s.id].stars+' · '+saved.rec[s.id].ok+'/'+saved.rec[s.id].all+tr('줄',' lines'):tr('네 가지 치기','4 ways to type')):s.lines.length+tr('줄',' lines'));const src=doc.createElement('small');src.className='src';src.textContent=en()?s.srcEn:s.src;
 b.append(no,t,sub,src);b.onclick=()=>pick(s.id,true);box.append(b);}}
// 곡을 눌렀을 때만 가사와 입력칸을 화면으로 올립니다. 처음 들어올 때 고르는 기본 곡은 스크롤하지 않습니다.
function pick(id,reveal=false){song=SONGS.find(s=>s.id===id);hallSong=id;renderSongs();renderHall();reset(reveal);if(reveal)showBoard();}
function showBoard(){const lines=doc.querySelector('.t-lines'),top=lines.getBoundingClientRect().top,bottom=$('typing').getBoundingClientRect().bottom;if(top<0||bottom>Math.min(root.innerHeight,root.visualViewport?.height||1e9))lines.scrollIntoView({block:'start'});}
function renderWay(){doc.querySelectorAll('[data-way]').forEach(b=>b.setAttribute('aria-pressed',String((b.dataset.way==='story')===isStory())));$('way-hint').textContent=isStory()?tr('한 곡에서 치는 법이 네 번 바뀌어요.','The way you type changes four times in one song.'):tr('가사 전체를 그대로 치고 명예의 전당에 올려요.','Type the whole song and enter the hall of fame.');}
doc.querySelectorAll('[data-way]').forEach(b=>b.onclick=()=>{if((b.dataset.way==='story')===isStory())return;saved.way=b.dataset.way;store.set(KEYS.story,saved);renderWay();renderSongs();reset(false);});
function say(text,good){$('say').textContent=text||'';$('say').className='t-say'+(good?' good':'');}
function reset(focusInput=true){run=isStory()?createStory(song):null;lineAt=0;lineErr=0;driftAt=0;partShown=-1;say('');li=0;startAt=0;goodStrokes=0;goodChars=0;typedChars=0;T=newTally();done=false;clearInterval(timer);$('typing').value='';$('typing').disabled=false;$('result').hidden=true;$('save-msg').textContent='';draw();stats();if(focusInput)setTimeout(()=>$('typing').focus({preventScroll:true}),0);}
function drawStory(){const l=run&&!done?run.line:null,q=l&&PARTS[l.part],picking=!!l&&run.picking;$('part').hidden=!l;$('drift').hidden=!l||l.part!==3;$('peek').hidden=!l||!l.hide.size;$('picks').hidden=!picking;$('typing').placeholder=picking?tr('먼저 이어질 줄을 고르세요','Pick the next line first'):en()?$('typing').dataset.enPh:$('typing').dataset.koPh||$('typing').placeholder;
 if(!l)return false;if(partShown!==l.part+String(en())){partShown=l.part+String(en());$('part-name').textContent=(l.part+1)+' '+tr(q.ko,q.en);$('part-tip').textContent=tr(q.koTip,q.enTip);}
 if(!picking)return false;
 const t=$('target'),p=doc.createElement('span');p.className='t-prev';p.textContent=l.prev;t.replaceChildren(p,doc.createTextNode(tr('다음에 이어질 줄은?','Which line comes next?')));
 $('picks').replaceChildren(...l.options.map((o,i)=>{const b=doc.createElement('button'),n=doc.createElement('b');b.type='button';n.textContent=i+1;b.append(n,doc.createTextNode(o));b.onclick=()=>choose(o);return b;}));$('meaning').textContent='';$('next').hidden=true;return true;}
function choose(text){const ok=run.pick(text);if(ok===null)return;$('typing').value='';say(ok?tr('맞아요! 이제 쳐요.','Right! Now type it.'):tr('이 줄이 이어져요. 보고 쳐요.','This is the next line. Type it.'),ok);lineAt=root.performance.now();play('key',true);draw();stats();$('typing').focus({preventScroll:true});}
// 지금 치는 마지막 한글 글자는 아직 틀렸다고 하지 않는다.
const pending=typed=>composing||/[ㄱ-ㆎ가-힣]$/.test(typed);
function draw(){const asking=drawStory();if(done){$('target').textContent=tr('모든 줄을 쳤습니다.','All lines typed.');return;}if(asking)return;$('next').hidden=false;const LL=lines(),t=$('target'),line=norm(LL[li]?LL[li][0]:''),typed=norm($('typing').value),hide=run?run.line.hide:null;t.classList.toggle('late',!!run&&run.line.part===3&&!run.line.clean);t.replaceChildren();[...line].forEach((ch,i)=>{const sp=doc.createElement('span');sp.textContent=ch;if(hide&&hide.has(i)&&typed[i]!==ch){sp.textContent=hintOf(line,i);sp.className='h';}else if(i<typed.length){const last=i===typed.length-1&&pending(typed);sp.className=last?'y':(typed[i]===ch?'y':'n');}else sp.className='c';if(i===typed.length)sp.classList.add('cur');t.append(sp);});
 $('meaning').textContent=LL[li]?LL[li][1]:'';const nx=LL[li+1],next=$('next');if(run&&nx&&run.lines[li+1].part!==0){next.hidden=true;return;}// 다음 줄을 미리 보이면 빈칸·고르기의 답이 드러난다
next.replaceChildren();const em=doc.createElement('em');em.textContent=nx?'NEXT':'END';next.append(em,doc.createTextNode(nx?nx[0]:tr('마지막 줄입니다','Last line')));}
function elapsed(){return startAt?(root.performance.now()-startAt)/1000:0;}
function liveTyped(){if(run&&run.picking)return{gs:0,gc:0};const line=norm(lines()[li]?lines()[li][0]:''),typed=norm($('typing').value);return lineScore(line,typed);}
function stats(){const lt=done?{gs:0}:liveTyped(),sec=elapsed(),cpm=cpmOf(goodStrokes+lt.gs,sec),acc=accOf(T.typedCount,T.errCount);$('s-cpm').textContent=cpm;$('s-acc').textContent=acc+'%';const N=lines().length;$('s-prog').textContent=Math.min(li,N)+'/'+N;$('mini').textContent=tr('타수 '+cpm+' · 정확도 '+acc+'% · 남은 줄 '+(N-li),'Speed '+cpm+' · Accuracy '+acc+'% · '+(N-li)+' lines left');if(run&&!done)drift();const m=Math.floor(sec/60),s=Math.floor(sec%60);$('s-time').textContent=m+':'+String(s).padStart(2,'0');$('bar').style.width=(100*li/N)+'%';return{cpm,acc,sec};}
// 물결 막대: 마지막 절의 첫 줄은 첫 글자를 친 때부터, 그다음 줄은 보인 때부터 줄어든다.
function drift(){const l=run.line;if(!l||l.part!==3)return;const lim=run.limit(),left=driftAt?Math.max(0,1-(root.performance.now()-driftAt)/1000/lim):1;$('drift').firstElementChild.style.width=(left*100)+'%';$('drift').classList.toggle('hurry',left<0.35);if(!left&&l.clean){run.late();say(tr('줄이 흘러갔어요. 마저 치고 다음 줄을 잡아요.','The line drifted away. Finish it and catch the next one.'));$('target').classList.add('late');}}
function commitLine(){const line=norm(lines()[li][0]),typed=norm($('typing').value),sc=lineScore(line,typed);tally(T,line,typed,false);goodStrokes+=sc.gs;goodChars+=sc.gc;typedChars+=Math.max(typed.length,line.length);commitTally(T,line,typed);if(run){const now=root.performance.now(),late=run.line.part===3&&!run.line.clean;run.commit(T.errCount-lineErr,lineAt?(now-lineAt)/1000:0);lineAt=0;driftAt=run.line&&run.line.part===3&&run.line.i>0?now:0;if(!late)say('');}else say('');lineErr=T.errCount;li++;$('typing').value='';$('sr-progress').textContent=tr(li+'번째 줄 완료','Line '+li+' done');if(li>=lines().length){finish();$('result').scrollIntoView({block:'center'});}else{draw();stats();if(run&&run.picking)showBoard();}}
function detail(r){const rs=Math.round(r.sec);return tr('정확도 '+r.acc+'% · '+Math.floor(rs/60)+'분 '+(rs%60)+'초 · '+song.title,'Accuracy '+r.acc+'% · '+Math.floor(rs/60)+' min '+(rs%60)+' s · '+song.en);}
function lowMsg(){return tr('정확도가 90%보다 낮아 명예의 전당에는 올라가지 않습니다. 한 번 더 도전해 보세요.','Accuracy is below 90%, so this run does not enter the hall of fame. Try once more.');}
function finish(){done=true;clearInterval(timer);const r=stats();$('typing').disabled=true;draw();$('meaning').textContent='';$('next').textContent='';lastResult={song:song.id,cpm:r.cpm,acc:r.acc,sec:Math.round(r.sec)};$('save-form').hidden=!!run;$('r-stars').hidden=$('r-parts').hidden=!run;$('r-cpm').textContent=r.cpm;$('r-detail').textContent=detail(r);$('result').hidden=false;if(run){finishStory(r);return;}const ok=r.acc>=90;$('save-btn').disabled=!ok;$('nick').disabled=!ok;$('save-msg').textContent=ok?'':lowMsg();if(ok)$('nick').value=String(store.get(KEYS.nick,'')).slice(0,12);track('type_complete',{song:song.id,cpm:r.cpm,acc:r.acc});}

// 새 방식의 끝: 절마다 별을 보여 주고 이 기기에만 남긴다. 순위나 통계로 보내지 않는다.
function finishStory(r){const P=PARTS.map((_,p)=>run.tally(p)),stars=PARTS.filter((_,p)=>run.starred(p)).length,now={ok:P.reduce((x,p)=>x+p.ok,0),all:P.reduce((x,p)=>x+p.all,0),stars,cpm:r.cpm},had=!!saved.rec[song.id],k=keepStory(saved.rec[song.id],now);saved.rec[song.id]=k.rec;store.set(KEYS.story,saved);lastResult.better=k.better;lastResult.first=!had;drawEnd();renderSongs();}
function drawEnd(){const star=p=>{const i=doc.createElement('i');i.textContent='★';i.className=run.starred(p)?'':'off';return i;};$('r-stars').replaceChildren(...PARTS.map((_,p)=>star(p)));$('r-stars').setAttribute('aria-label',tr('별 ','Stars ')+PARTS.filter((_,p)=>run.starred(p)).length);
 $('r-parts').replaceChildren(...PARTS.map((q,p)=>{const li=doc.createElement('li'),a=doc.createElement('span'),b=doc.createElement('b'),x=run.tally(p);a.textContent=(p+1)+' '+tr(q.ko,q.en);b.append(x.ok+'/'+x.all+tr('줄',' lines')+' ',star(p));li.append(a,b);return li;}));
 $('save-msg').textContent=lastResult.first?tr('첫 기록을 남겼어요. 다음 판에는 다른 줄이 나와요.','First record saved. Different lines come up next time.'):lastResult.better?tr('새 최고 기록이에요!','New best!'):tr('다음 판에는 다른 줄이 나와요. 한 번 더 해 볼까요?','Different lines come up next time. Once more?');}

// 키보드 소리 (Web Audio로 직접 만든 소리)
let ac=null;function ctx(){if(!ac){try{ac=new (root.AudioContext||root.webkitAudioContext)();}catch(e){ac=null;}}if(snd!=='off'&&root.DokdoLoud)root.DokdoLoud();if(ac&&ac.state!=='running')ac.resume().catch(()=>{});return ac;}
function noise(a,dur,freq,type,gain){const len=Math.floor(a.sampleRate*dur),buf=a.createBuffer(1,len,a.sampleRate),d=buf.getChannelData(0);for(let i=0;i<len;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/len,3);const src=a.createBufferSource();src.buffer=buf;const f=a.createBiquadFilter();f.type=type;f.frequency.value=freq;const g=a.createGain();g.gain.value=gain;src.connect(f).connect(g).connect(a.destination);src.start();}
function tone(a,f1,f2,dur,gain,type){const o=a.createOscillator(),g=a.createGain(),t=a.currentTime;o.type=type||'sine';o.frequency.setValueAtTime(f1,t);o.frequency.exponentialRampToValueAtTime(f2,t+dur);g.gain.setValueAtTime(gain,t);g.gain.exponentialRampToValueAtTime(.0001,t+dur);o.connect(g).connect(a.destination);o.start(t);o.stop(t+dur+.02);}
function play(kind,enter){if(snd==='off')return;const a=ctx();if(!a)return;const v=.9+Math.random()*.2;
 if(snd==='click'){noise(a,.025,3200*v,'highpass',.5);tone(a,2400*v,1800,.018,.08,'square');if(enter)noise(a,.05,1400,'bandpass',.6);}
 else if(snd==='type'){noise(a,.05,900*v,'lowpass',.9);tone(a,190*v,120,.05,.25,'triangle');if(enter){tone(a,1760,1750,.6,.18,'sine');tone(a,2640,2630,.45,.06,'sine');}}
 else if(snd==='drop'){tone(a,900*v,380,.09,.22,'sine');if(enter)tone(a,620,1240,.22,.15,'sine');}}
function renderSounds(){doc.querySelectorAll('[data-snd]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.snd===snd)));}
doc.querySelectorAll('[data-snd]').forEach(b=>b.onclick=()=>{snd=cleanSound(b.dataset.snd);store.set(KEYS.sound,snd);renderSounds();play('key',false);$('typing').focus({preventScroll:true});});

// 입력
const inp=$('typing');
inp.addEventListener('paste',e=>{e.preventDefault();$('save-msg').textContent='';});
inp.addEventListener('drop',e=>e.preventDefault());
// 휴대폰 자판의 단어 추천·자동완성처럼 여러 글자를 한 번에 넣는 입력은 막습니다.
inp.addEventListener('beforeinput',e=>{if(run&&run.picking){e.preventDefault();return;}if(blockInput(e.inputType,e.isComposing,e.data))e.preventDefault();});
inp.addEventListener('compositionstart',()=>{composing=true;});
inp.addEventListener('compositionend',()=>{composing=false;if(done)return;if(run&&run.picking){inp.value='';return;}tallyErrors();draw();stats();autoNext();});
inp.addEventListener('keydown',e=>{if(done)return;if(run&&run.picking){const o=run.line.options[Number(e.key)-1];if(o&&!e.repeat){e.preventDefault();choose(o);}else if(e.key!=='Tab')e.preventDefault();return;}if(e.key==='Enter'){e.preventDefault();if(e.isComposing||composing){setTimeout(()=>{if(norm(inp.value).length)submitLine();},0);return;}submitLine();return;}
 if(e.key.length===1||e.key==='Backspace'||e.keyCode===229)play('key',false);});
function tallyErrors(){const line=norm(lines()[li]?lines()[li][0]:''),typed=norm(inp.value);settle(T,line,typed,composing);if(run&&run.slip(typed,T.prevLen))say(tr('이 낱말이에요. 보고 고쳐요.','Here is the word. Fix it and go on.'));}
inp.addEventListener('input',()=>{if(done)return;if(run&&run.picking){if(!composing)inp.value='';return;}const first=run&&run.line.part===3&&!driftAt;if(!run||run.line.clean)say('');tallyErrors();if(run&&inp.value.length){if(!lineAt)lineAt=root.performance.now();if(first)driftAt=root.performance.now();}if(!startAt&&inp.value.length){startAt=root.performance.now();timer=setInterval(stats,250);if(!run)track('type_start',{song:song.id});}draw();stats();if(!composing)autoNext();});
function submitLine(){if(!inp.value.length||(run&&run.picking))return;const line=norm(lines()[li][0]),typed=norm(inp.value),had=run&&run.line.hide.size>0;if(had&&[...run.line.hide].some(i=>typed[i]!==line[i]))run.reveal();if(!passLine(line,typed)||(had&&!run.line.hide.size)){tally(T,line,typed,false);say(tr('틀리거나 빠진 글자가 있어요. 고쳐서 다시 Enter를 눌러요.','Some letters are still off. Fix them or finish the line.'));draw();stats();return;}play('key',true);commitLine();}
function autoNext(){const line=norm(lines()[li]?lines()[li][0]:'');if(line&&norm(inp.value)===line){play('key',true);commitLine();}}
$('restart').onclick=()=>reset();
$('peek').onclick=()=>{if(run&&run.reveal()){draw();inp.focus({preventScroll:true});}};

// 명예의 전당 (이 기기 저장)
function renderHall(){const tabs=$('hall-tabs');tabs.replaceChildren();for(const s of SONGS){const b=doc.createElement('button');b.type='button';b.className='chip';b.textContent=titleOf(s);b.setAttribute('aria-pressed',String(s.id===hallSong));b.onclick=()=>{hallSong=s.id;renderHall();};tabs.append(b);}
 const list=$('hall-list');list.replaceChildren();const rows=(hallData()[hallSong]||[]).slice(0,10);if(!rows.length){const e=doc.createElement('li');e.className='empty';e.textContent=SONGS.find(s=>s.id===hallSong).lines.length?tr('아직 기록이 없습니다. 첫 번째 이름을 남겨 보세요.','No records yet. Be the first to leave your name.'):tr('가사가 들어오면 이 곡의 순위가 열립니다.','Rankings for this song open once the lyrics are added.');list.append(e);return;}
 rows.forEach((r,i)=>{const row=doc.createElement('li');row.innerHTML='<span class="rk"></span><span class="nm"><span></span><small></small></span><span class="sc"></span>';row.querySelector('.rk').textContent=i+1;row.querySelector('.nm span').textContent=r.name;row.querySelector('.nm small').textContent=tr('정확도 ','Accuracy ')+r.acc+'% · '+r.date;row.querySelector('.sc').textContent=r.cpm;list.append(row);});}
$('save-form').addEventListener('submit',e=>{e.preventDefault();if(!lastResult||lastResult.acc<90)return;const name=$('nick').value.trim().slice(0,12)||tr('익명','Anonymous');store.set(KEYS.nick,name);const d=new Date();const all=addHall(hallData(),lastResult.song,{name,cpm:lastResult.cpm,acc:lastResult.acc,date:(d.getMonth()+1)+'/'+d.getDate()});const ok=store.set(KEYS.hall,all);hallSong=lastResult.song;renderHall();$('save-btn').disabled=true;$('save-msg').textContent=ok?tr('명예의 전당에 올렸습니다.','Added to the hall of fame.'):tr('이 브라우저는 저장을 막고 있어 순위를 남기지 못했습니다.','This browser is blocking storage, so your score could not be saved.');});

// ── 고정 문구 (한국어/영어) ──
function applyStatic(){const E=en();for(const n of doc.querySelectorAll('[data-en]')){if(!n.dataset.ko)n.dataset.ko=n.textContent;n.textContent=E?n.dataset.en:n.dataset.ko;}
 for(const n of doc.querySelectorAll('[data-en-label]')){if(!n.dataset.koLabel)n.dataset.koLabel=n.getAttribute('aria-label');n.setAttribute('aria-label',E?n.dataset.enLabel:n.dataset.koLabel);}
 for(const n of doc.querySelectorAll('[data-en-ph]')){if(!n.dataset.koPh)n.dataset.koPh=n.getAttribute('placeholder');n.setAttribute('placeholder',E?n.dataset.enPh:n.dataset.koPh);}
 for(const b of doc.querySelectorAll('[data-language-toggle]')){b.textContent=E?'한국어':'English';b.setAttribute('aria-label',E?'한국어로 바꾸기':'Switch to English');}
 doc.title=E?'Dokdo Song Typing · Dokdo Korea School':'독도 노래 타자연습 · 독도 코리아 스쿨';}
function relabel(){applyStatic();renderWay();renderSongs();renderHall();if(song){draw();if(done){$('meaning').textContent='';$('next').textContent='';if(lastResult){$('r-detail').textContent=detail(lastResult);if(run)drawEnd();else if(lastResult.acc<90)$('save-msg').textContent=lowMsg();}}}}
for(const b of doc.querySelectorAll('[data-language-toggle]')){if(!root.DokdoLanguage){b.hidden=true;continue;}b.addEventListener('click',()=>root.DokdoLanguage.set(en()?'ko':'en'));}
doc.addEventListener('dokdo:language',relabel);

renderSounds();applyStatic();renderWay();pick(SONGS.find(s=>s.lines.length).id);
}

return{SHEET,EXCLUDE,SONGS,KEYS,SOUNDS,parseSheet,buildLines,createStore,cleanHall,cleanSound,addHall,strokes,norm,lineScore,cpmOf,accOf,newTally,tally,settle,passLine,commitTally,blockInput,PARTS,WORDS,storyParts,hideSpots,hintOf,driftSec,createStory,cleanStory,keepStory,boot};
});
