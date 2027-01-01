'use strict';
// 독도 노래 타자연습: 타수·정확도, 고친 오타, 입력 차단, 저장 복구, 가사 꼬리표·후렴 규칙. 화면 없이 순수 함수만 시험한다.
const{test}=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const T=require('../assets/typing.js');
const ROOT=path.resolve(__dirname,'..');
const song=id=>T.SONGS.find(s=>s.id===id).lines.map(l=>l[0]);

test('strokes count Korean jamo keystrokes (double vowels and double finals = 2) and 1 for other characters',()=>{
 a.equal(T.strokes('가'),2);a.equal(T.strokes('한'),3);a.equal(T.strokes('과'),3);a.equal(T.strokes('닭'),4);a.equal(T.strokes('A'),1);a.equal(T.strokes('~'),1);
 a.deepEqual(T.lineScore('독도','독도'),{gs:5,gc:2});a.deepEqual(T.lineScore('독도','독두'),{gs:3,gc:1});
 a.equal(T.cpmOf(300,60),300);a.equal(T.cpmOf(150,30),300);a.equal(T.cpmOf(500,1),0);a.equal(T.norm('Korea’s “isle”'),'Korea\'s "isle"');
});

test('accuracy: 100% before typing; a fixed typo still counts once; missing characters count as errors',()=>{
 a.equal(T.accOf(0,0),100);a.equal(T.accOf(10,1),90);a.equal(T.accOf(3,9),0);
 const line='독도는',t=T.newTally();
 T.tally(t,line,'독',false);T.tally(t,line,'독두',false); // typo at index 1
 a.deepEqual([t.typedCount,t.errCount],[2,1]);
 T.tally(t,line,'독',false);T.tally(t,line,'독도',false);T.tally(t,line,'독도는',false); // fixed and finished
 a.deepEqual([t.typedCount,t.errCount],[4,1]);a.equal(T.accOf(t.typedCount,t.errCount),75);
 // Fixing the same spot twice is still one error.
 T.tally(t,line,'독',false);T.tally(t,line,'독두',false);a.equal(t.errCount,1);
 // The syllable still being composed is not counted until it is finished.
 const c=T.newTally();T.tally(c,line,'독ㄷ',true);a.equal(c.typedCount,1);
 // Moving on with 1 of 3 characters typed adds 2 errors.
 const m=T.newTally();T.tally(m,line,'독',false);T.commitTally(m,line,'독');a.deepEqual([m.typedCount,m.errCount,m.prevLen],[3,2,0]);
});

test('paste, drop, autocomplete and multi-character input are blocked; normal typing and IME composition are not',()=>{
 for(const t of ['insertFromPaste','insertFromDrop','insertReplacementText','insertFromYank'])a.equal(T.blockInput(t,false,'x'),true,t);
 a.equal(T.blockInput('insertText',false,'독도는'),true);a.equal(T.blockInput('insertText',false,'abc'),true);
 a.equal(T.blockInput('insertText',false,'a'),false);a.equal(T.blockInput('insertText',false,'ab'),false);a.equal(T.blockInput('insertText',true,'독도는'),false);
 a.equal(T.blockInput('deleteContentBackward',false,null),false);a.equal(T.blockInput('insertCompositionText',true,'도'),false);
});

function memory(init={}){const m=new Map(Object.entries(init)),log=[];return{log,getItem:k=>{log.push(k);return m.has(k)?m.get(k):null;},setItem:(k,v)=>{log.push(k);m.set(k,String(v));}};}
test('hall of fame recovers from broken saves and keeps only dk-type-* keys',()=>{
 const S=T.createStore(memory({'dk-type-hall':'{oops','dk-type-sound':'"loud"'}));
 a.deepEqual(T.cleanHall(S.get(T.KEYS.hall,{})),{});a.equal(T.cleanSound(S.get(T.KEYS.sound,'click')),'click');
 for(const bad of [null,5,'x',[],{korea:'x'},{korea:[null,{name:1},{name:'a',cpm:'9',acc:90}]}])a.deepEqual(Object.values(T.cleanHall(bad)).flat(),[]);
 const ok=T.cleanHall({korea:[{name:'가나다라마바사아자차카타파하',cpm:300,acc:98,date:'11/4'}],unknown:[{name:'x',cpm:1,acc:1}]});
 a.equal(ok.korea[0].name.length,12);a.equal(ok.unknown,undefined);
 const blocked=T.createStore({getItem(){throw Error('SecurityError');},setItem(){throw Error('QuotaExceededError');}});a.deepEqual(blocked.get(T.KEYS.hall,{}),{});a.equal(blocked.set(T.KEYS.hall,{}),false);
 let all={};for(let i=0;i<12;i++)all=T.addHall(all,'arirang',{name:'p'+i,cpm:100+i,acc:i%2?95:99,date:'11/4'});a.equal(all.arirang.length,10);a.equal(all.arirang[0].cpm,111);
 all=T.addHall(all,'arirang',{name:'tie',cpm:111,acc:100,date:'11/4'});a.equal(all.arirang[0].name,'tie');
 a.deepEqual(Object.values(T.KEYS).sort(),['dk-type-hall','dk-type-nick','dk-type-sound','dk-type-story-v1']);
});

test('section tags are not typed and the chorus is typed once, in order Chorus → Verse 1 → 2 → 3 → Outro',()=>{
 const raw='[Chorus]\nA\nB\n\n[Verse 1]\nC\n\n[Chorus]\nA\nB\n\n[Outro]\nA\nB\nD';
 a.deepEqual(T.buildLines(raw,[]),['A','B','C','D']);
 for(const s of T.SONGS)for(const l of s.lines)a.doesNotMatch(l[0],/^\[.*\]$/);
 const history=song('history');a.equal(history.length,29);a.deepEqual(history.slice(0,4),['삼국사기 우산국','세종실록 지리지','일본기록 태정관','독도는 대한민국']);
 a.equal(history[4],'고려, 삼국사기 기록');a.equal(history.at(-1),'에헤라 디야~ 헤이! 헤이!');a.equal(history.filter(l=>l==='삼국사기 우산국').length,1);
});

test('독도는 대한민국 uses the sheet with the three dictation fixes the professor confirmed on 2026-11-04',()=>{
 const korea=song('korea');a.equal(korea.length,35);
 for(const l of ['고종황제 칙칙령','심흥붓을 들어','삼국사기 우산국사기 우산국'])a.ok(!korea.includes(l),l);
 a.ok(korea.includes('고종황제 칙령'));a.ok(korea.includes('심흥택 붓을 들어'));a.equal(T.EXCLUDE.korea.length,0);
 a.deepEqual(korea.slice(-3),['연합국 각서 육칠칠','독도는 대한민국','에헤라 디야~ 헤이! 헤이!']);
 a.deepEqual(korea.slice(4,6),['오백십이 년 신라','이사부 나무사자']);a.equal(korea.filter(l=>l==='삼국사기 우산국').length,1);
 // Every typed line exists word for word in the sheet text.
 for(const id of ['korea','history'])for(const l of song(id))a.ok(T.SHEET[id].split('\n').includes(l),l);
 a.equal(song('arirang').length,20);
});

test('typing page is separate from playground saves and loads analytics before the game',()=>{
 const src=fs.readFileSync(path.join(ROOT,'assets/typing.js'),'utf8').replace(/\/\*[\s\S]*?\*\//g,'').replace(/^\s*\/\/.*$/gm,''),page=fs.readFileSync(path.join(ROOT,'typing.html'),'utf8');
 a.doesNotMatch(src,/DokdoGames|G\.KEY|ticket|earnTicket/);a.doesNotMatch(page,/games-core\.js|garden-progress\.js|games\.js"/);
 a.doesNotMatch(page,/<script>|\son[a-z]+=/i);a.match(page,/name="dokdo-mode" content="live"/);a.doesNotMatch(page+src,/__GMARKET__|fonts\.googleapis/);
 a.ok(page.indexOf('assets/site-config.js')<page.indexOf('assets/analytics.js')&&page.indexOf('assets/analytics.js')<page.indexOf('assets/typing.js'));
 a.match(src,/if\(!run\)track\('type_start',\{song:song\.id\}\)/);a.match(src,/if\(run\)\{finishStory\(r\);return;\}const ok=r\.acc>=90;/,'the new way leaves before the hall and type_complete');a.match(src,/track\('type_complete',\{song:song\.id,cpm:r\.cpm,acc:r\.acc\}\)/);
 const games=fs.readFileSync(path.join(ROOT,'assets/games.js'),'utf8'),home=fs.readFileSync(path.join(ROOT,'index.html'),'utf8');
 a.match(games,/<a class="primary" href="\.\/typing\.html" id="typing-card-link">/);a.doesNotMatch(games,/game-card-soon|data-launch="typing"/);a.match(home,/<a href="\.\/typing\.html" id="play-entry-typing">독도 노래 타자연습/);
});

// ── 조합 신호 없는 자판, 엉터리 완주, 새 방식 (2027-01-01) ──
// 한 글자를 ㅅ→사→삼 차례로 나눈다.
const CHO='ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ';
function steps(ch){const c=ch.codePointAt(0)-0xAC00;if(c<0||c>11171)return[ch];const open=String.fromCodePoint(0xAC00+c-c%28);return c%28?[CHO[Math.floor(c/588)],open,ch]:[CHO[Math.floor(c/588)],ch];}
// 글자를 지우고(deleteContentBackward) 다시 넣는(insertText) 자판: composing은 한 번도 참이 아니다.
function phone(t,line){let typed='';for(const ch of line){steps(ch).forEach((x,i)=>{if(i){T.settle(t,line,typed,false);}T.settle(t,line,typed+x,false);});typed+=ch;}T.tally(t,line,typed,false);T.commitTally(t,line,typed);}

test('Korean typed without composition signals (ㅅ→사→삼) is not counted as typos',()=>{
 for(const id of ['korea','history']){const t=T.newTally();let chars=0;for(const l of song(id)){phone(t,l);chars+=l.length;}a.equal(t.errCount,0,id);a.equal(t.typedCount,chars,'each letter is counted once');a.equal(T.accOf(t.typedCount,t.errCount),100);}
 // 예전 셈으로는 같은 입력이 오타가 된다.
 const old=T.newTally();T.tally(old,'삼국','ㅅ',false);T.tally(old,'삼국','사',false);T.tally(old,'삼국','삼',false);a.equal(old.errCount,1);
 // 진짜 오타는 다음 글자로 넘어갈 때 센다.
 const t=T.newTally();T.settle(t,'독도는','독',false);T.settle(t,'독도는','독두',false);a.equal(t.errCount,0);T.settle(t,'독도는','독두는',false);a.deepEqual([t.typedCount,t.errCount],[2,1]);
 // 영어는 곧바로 센다.
 const e=T.newTally();T.settle(e,'isle','ix',false);a.deepEqual([e.typedCount,e.errCount],[2,1]);
});

test('junk plus Enter cannot pass a line; a line with a small slip still can',()=>{
 for(const s of T.SONGS)for(const l of s.lines){const line=T.norm(l[0]);for(const junk of ['a','ㅋㅋㅋ','x'.repeat(line.length),line.slice(0,2)])a.equal(T.passLine(line,junk),false,line+' / '+junk);a.equal(T.passLine(line,line),true);a.equal(T.passLine(line,line.slice(0,-1)+'x'),true,line);}
});

function rng(seed){let s=seed*7919+1;return()=>{s=(s*48271)%2147483647;return s/2147483647;};}
test('new way: four parts, lyrics word for word, something different to do in each',()=>{
 for(const s of T.SONGS)for(let k=0;k<20;k++){const run=T.createStory(s,rng(k)),words=s.lines.map(l=>T.norm(l[0]));
  a.deepEqual([...new Set(run.lines.map(l=>l.part))],[0,1,2,3]);a.ok(run.lines.length>=16&&run.lines.length<=24,s.id+' '+run.lines.length);
  for(const l of run.lines){a.ok(words.includes(l.text),l.text);a.equal(l.hide.size>0,l.part===1);a.equal(!!l.options,l.part===2);
   if(l.options){a.equal(new Set(l.options).size,3);a.ok(l.options.includes(l.text)&&!l.options.includes(l.prev));a.equal(words.some((w,i)=>w===l.prev&&words[i+1]===l.text),true,'the previous line really comes before it');}
   for(const i of l.hide){a.notEqual(l.text[i],' ');a.notEqual(T.hintOf(l.text,i),undefined);}}}
 a.equal(T.hintOf('안용복 노를 저어',0)+T.hintOf('안용복 노를 저어',1)+T.hintOf('안용복 노를 저어',2),'ㅇㅇㅂ');a.equal(T.hintOf('your name',5)+T.hintOf('your name',6),'n·');
 a.deepEqual([...T.hideSpots('안용복 노를 저어',1)],[0,1,2]);a.deepEqual([...T.hideSpots('우리 땅이 아니오',1)],[0,1,3]);
 const first=k=>T.createStory(T.SONGS[0],rng(k)).lines.map(l=>l.text).join();a.ok(new Set([1,2,3,4,5,6].map(first)).size>1,'another run brings other lines');
});

test('new way: a wrong blank shows the word again, a wrong pick still teaches the line, the tide follows my own speed',()=>{
 const run=T.createStory(T.SONGS[0],rng(3));
 while(run.line.part===0)run.commit(0,10);
 const hidden=Math.min(...run.line.hide),text=run.line.text,wrong=text.slice(0,hidden)+'x';a.equal(run.slip(wrong,hidden),false,'not before the letter is finished');a.equal(run.slip(wrong,hidden+1),true);a.equal(run.line.hide.size,0);a.equal(run.line.clean,false);
 while(run.line.part===1)run.commit(0,10);
 const l=run.line;a.equal(run.commit(0,5),false,'pick first');a.equal(run.pick(l.options.find(o=>o!==l.text)),false);a.equal(run.picking,false);a.equal(l.clean,false);run.commit(0,10);a.equal(run.pick(run.line.text),true);
 a.equal(run.starred(1),true);a.ok(T.driftSec('독도는 대한민국',60,0,7)>T.driftSec('독도는 대한민국',60,6,7),'the tide speeds up');a.ok(T.driftSec('독도는 대한민국',60,0,7)>T.driftSec('독도는 대한민국',200,0,7));
});

test('new way difficulty: a beginner clears the first part, later parts ask more, junk earns nothing',()=>{
 // 사람 흉내(정해 둔 값): cpm 타수, vary 줄마다 빠르기가 흔들리는 폭, slip 글자마다 틀릴 확률, recall 빈칸을 떠올릴 확률, guess 이어질 줄을 맞힐 확률
 const WHO={good:{cpm:250,vary:.35,slip:.005,recall:.92,guess:.95},weak:{cpm:70,vary:.9,slip:.03,recall:.55,guess:.5}};
 const play=(who,seed,s)=>{const w=WHO[who],r=rng(seed+1),run=T.createStory(s,r);while(!run.over){const l=run.line,keys=[...l.text].reduce((x,c)=>x+T.strokes(c),0);let sec=keys/w.cpm*60*(1.1+(r()-.5)*w.vary);
  if(l.part===1&&[1,2].slice(0,l.hide.size>4?2:1).some(()=>r()>w.recall))run.reveal();if(l.part===2){const ok=r()<w.guess;run.pick(ok?l.text:l.options.find(o=>o!==l.text));}
  let errs=0;for(const c of l.text)if(r()<w.slip)errs++;sec+=errs*2;if(l.part===3&&sec>run.limit())run.late();run.commit(errs,sec);}return[0,1,2,3].map(p=>{const x=run.tally(p);return x.ok/x.all;});};
 for(const who of ['good','weak']){const all=[];for(const s of T.SONGS)for(let k=0;k<60;k++)all.push(play(who,k,s));const m=[0,1,2,3].map(p=>all.reduce((x,v)=>x+v[p],0)/all.length);if(process.env.SHOW)console.log(who,m.map(x=>Math.round(100*x)+'%').join(' '));
  if(who==='weak'){a.ok(m[0]>.85,m.join());a.ok(m[1]<m[0]-.2&&m[2]<m[0]-.2&&m[3]<m[0]-.2&&m[3]<=m[2]+.03,m.join());}else a.ok(m.every(x=>x>.7),m.join());}
 const junk=T.createStory(T.SONGS[2],rng(1));a.equal(T.passLine(junk.line.text,'a'),false);a.equal([0,1,2,3].filter(p=>junk.starred(p)).length,0);
});

test('new way records live in their own key and never lower; old hall rows stay as they are',()=>{
 const hall={korea:[{name:'이장',cpm:312,acc:97,date:'12/20'}]};a.deepEqual(T.cleanHall(JSON.parse(JSON.stringify(hall))),hall);
 for(const bad of [null,5,[],{rec:5},{rec:{korea:{ok:9,all:3}}}])a.deepEqual(T.cleanStory(bad),{way:'story',rec:{}});
 a.equal(T.cleanStory({way:'copy'}).way,'copy');
 const one=T.keepStory(undefined,{ok:18,all:22,stars:3,cpm:100});a.ok(one.better);const two=T.keepStory(one.rec,{ok:10,all:22,stars:4,cpm:300});a.equal(two.better,false);a.deepEqual(two.rec,{ok:18,all:22,stars:4,cpm:100});
});
