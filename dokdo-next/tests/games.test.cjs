'use strict';
const{test}=require('node:test'),a=require('node:assert/strict');
const G=require('../assets/games-core.js');
// 달리기 연습 세 판을 이미 마친 기록. 도전권을 세는 시험은 이 상태에서 본다.
const practiced=s=>{s.started=3;return s;};
const NOW=Date.parse('2026-10-18T12:00:00Z');
// Later collections require completed flower/grass meadows and the tree/shrimp/gull progression.
function collectionReady(s){s.growth.quizFlowers=100;s.growth.runnerScore=2000;s.xp=3000;s.equipped=G.unlocked(s).map(g=>g.id);return s;}
test('two games share exactly three daily starts; a saved run costs nothing to inspect',()=>{const s=practiced(G.fresh(NOW));for(let i=0;i<3;i++){const r=G.begin(s,i%2?'runner':'blocks',NOW);a.equal(r.ok,true);a.equal(G.begin(s,'blocks',NOW).reason,'active');G.finish(s,r.active.id,r.active.game);}a.equal(G.tickets(s),0);a.equal(G.begin(s,'runner',NOW).reason,'tickets');});
test('Korean midnight renews tickets without erasing decoration or saved play',()=>{const before=Date.parse('2026-10-18T14:59:59Z'),after=before+1000,s=G.fresh(before);G.begin(s,'blocks',before);s.xp=80;s.equipped.push('flower','gull');delete s.growth.gardenVersion;delete s.growth.gardenLegacy;G.roll(s,after);a.equal(s.day,'2026-10-19');a.equal(G.tickets(s),3);a.equal(s.xp,80);a.equal(s.active.kind,'blocks');a.deepEqual(s.equipped,['flag','flower','gull']);});
test('turning clock backward cannot refill tickets',()=>{const s=practiced(G.fresh(NOW));G.begin(s,'runner',NOW);G.roll(s,NOW-86400000);a.equal(s.used,1);a.equal(s.day,'2026-10-18');});
test('question credit is one first attempt per concept per day, including a wrong answer',()=>{const s=G.fresh(NOW);a.equal(G.earnTicket(s,'dk-a',false,NOW),false);a.equal(G.earnTicket(s,'dk-a',true,NOW),false);a.equal(G.earnTicket(s,'dk-b',true,NOW),true);a.equal(G.earnTicket(s,'dk-b',true,NOW),false);a.equal(s.bonus,1);G.roll(s,NOW+86400000);a.equal(G.earnTicket(s,'dk-a',true,NOW+86400000),true);});
test('an overlapping or outside block placement leaves the game unchanged',()=>{const g=G.newBlocks(),before=JSON.stringify(g);a.equal(G.place(g,0,0,7).ok,false);a.equal(G.place(g,0,7,0).ok,false);a.equal(G.place(g,0,-1,0).ok,false);a.equal(JSON.stringify(g),before);});
test('the opening square starts a multi-placement puzzle instead of clearing the mission at once',()=>{const g=G.newBlocks(),r=G.place(g,0,2,6);a.equal(r.ok,true);a.equal(r.lines,0);a.equal(r.cells.length,0);a.equal(g.board[6][2],1);a.equal(g.board[7][3],1);a.equal(g.pieces[0],null);a.equal(g.lines,0);a.equal(g.phase,'playing');a.equal(g.score,12);});
test('a crossed row and column clear together and credit the intersection only once',()=>{const g=G.newBlocks();g.board=Array.from({length:8},()=>Array(8).fill(0));for(let k=0;k<8;k++){g.board[4][k]=1;g.board[k][3]=1;}g.board[4][3]=0;g.pieces=[0,null,null];const r=G.place(g,0,3,4,()=>0);a.equal(r.lines,2);a.equal(r.cells.length,15);a.equal(g.cleared,15);});
test('using three pieces draws a new tray; a full board with unplaceable pieces ends',()=>{const g=G.newBlocks();g.board=Array.from({length:8},()=>Array(8).fill(0));g.pieces=[0,null,null];G.place(g,0,0,0,()=>.1);a.equal(g.pieces.length,3);a.ok(g.pieces.every(Number.isInteger));const h=G.newBlocks();h.board=Array.from({length:8},(_,y)=>Array.from({length:8},(_,x)=>(x+y)%2?1:0));h.pieces=[0,5,5];const r=G.place(h,0,0,0);a.equal(r.ok,true);a.equal(h.over,true);});
test('hint always describes a legal placement',()=>{const g=G.newBlocks(),h=G.hint(g);a.ok(h);a.equal(G.fits(g,h.i,h.x,h.y),true);});
test('repeated checkpoints and finish cannot duplicate XP',()=>{const s=G.fresh(NOW),r=G.begin(s,'blocks',NOW),g=r.active.game;g.score=350;G.checkpoint(s,r.active.id,g);a.equal(s.xp,35);a.equal(s.equipped.includes('flower'),false,'Block XP does not create quiz flowers');G.checkpoint(s,r.active.id,g);a.equal(s.xp,35);const id=r.active.id;G.finish(s,id,g);a.equal(s.xp,35);a.equal(G.finish(s,id,g).ok,false);a.equal(s.xp,35);});
test('an old run cannot write into a later run or unlock a locked decoration',()=>{const s=G.fresh(NOW),first=G.begin(s,'blocks',NOW);G.finish(s,first.active.id,first.active.game);const newer=G.begin(s,'runner',NOW);a.equal(G.checkpoint(s,first.active.id,first.active.game).ok,false);a.equal(s.active.id,newer.active.id);a.equal(G.equip(s,'seal'),false);});
test('runner allows one grounded jump and lands again',()=>{const g=G.newRunner();a.equal(G.jump(g),true);G.runnerStep(g,1/60);a.equal(G.jump(g),false);for(let i=0;i<60;i++)G.runnerStep(g,1/60);a.equal(g.y,0);a.equal(G.jump(g),true);});
test('runner collision ends without erasing points',()=>{const g=G.newRunner();g.easy=0;g.distance=440;g.objects=[{kind:'guard',id:'pile',x:130,w:36,h:68,passed:false}];G.runnerStep(g,1/60);a.equal(g.over,true);a.equal(g.won,false);a.ok(g.score>=20);});
test('runner clears every jumpable kind and has twenty progressively faster rounds beyond score 500',()=>{for(const spec of G.OBSTACLES.filter(o=>o.id!=='branch')){const g=G.newRunner();g.y=120;g.vy=0;g.objects=[{...spec,x:126,passed:false}];G.runnerStep(g,.01);a.equal(g.over,false,spec.kind);}const g=G.newRunner();g.distance=11000;G.runnerStep(g,.01);a.equal(g.over,false);a.equal(g.phase,'running');for(let n=2;n<=20;n++)a.ok(G.roundPlan(n).speed>G.roundPlan(n-1).speed);a.equal(G.roundPlan(1).theme,'chronicle');a.equal(G.roundPlan(2).theme,'voyage');a.equal(G.roundPlan(3).theme,'today');a.ok(G.roundPlan(21).number===21);g.round=20;G.runnerStep(g,.01);a.ok(g.speed>550);});
test('a cleared round waits for input, keeps the same run and ticket, then dissolves into the next',()=>{const s=practiced(G.fresh(NOW)),r=G.begin(s,'runner',NOW),g=r.active.game;g.roundElapsed=G.roundPlan(1).duration;g.spawn=99;a.ok(G.runnerStep(g,.01).includes('round'));a.equal(g.phase,'round-clear');const distance=g.distance;G.runnerStep(g,1);a.equal(g.distance,distance);G.checkpoint(s,r.active.id,g);a.equal(s.best.rounds,1);const speed=g.speed;a.equal(G.nextRound(g),true);a.ok(g.speed>speed);a.equal(g.round,2);a.equal(G.tickets(s),2);a.equal(g.transition.from,'chronicle');g.spawn=99;for(let i=0;i<30;i++)G.runnerStep(g,.05);a.equal(g.transition,null);a.equal(g.over,false);});
test('a short press yields a lower jump than holding, and obstacle order is a shuffled bag',()=>{const short=G.newRunner(),high=G.newRunner();G.jump(short);G.releaseJump(short);G.jump(high);let lowPeak=0,highPeak=0;for(let i=0;i<60;i++){G.runnerStep(short,1/60);G.runnerStep(high,1/60);lowPeak=Math.max(lowPeak,short.y);highPeak=Math.max(highPeak,high.y);}a.ok(highPeak>lowPeak*2);const g=G.newRunner();g.round=3;let seed=12;const rng=()=>((seed=(seed*1664525+1013904223)>>>0)/4294967296),order=[];for(let i=0;i<10;i++){g.objects=[];g.stars=[];G.spawnRunner(g,rng);order.push(g.lastKind);}a.equal(new Set(order.slice(0,5)).size,5);a.notEqual(order[4],order[5]);a.notDeepEqual(order.slice(0,5),['flower','shrimp','gull','branch','pile']);});
test('one or two stars vary in height and damaged old records are rejected',()=>{const one=G.newRunner(),two=G.newRunner();G.spawnRunner(one,()=>.8);G.spawnRunner(two,()=>.1);a.equal(one.stars.length,1);a.equal(two.stars.length,2);a.notEqual(one.stars[0].y,two.stars[0].y);const s=G.fresh(NOW),r=G.begin(s,'runner',NOW);delete r.active.game.round;G.validate(s);a.equal(r.active.game.round,1);r.active.game.round=0;a.throws(()=>G.validate(s));});
test('sea litter types keep their identity for a tray and old boards migrate without losing cells',()=>{const g=G.newBlocks();g.pieces=[0,0,0];g.board[0][0]=6;const before=g.board.map(r=>r.slice());delete g.pieceTrash;G.validateBlocks(g);a.deepEqual(g.board,before);a.deepEqual(g.pieceTrash,[1,2,4]);G.place(g,0,1,0);a.equal(g.board[0][1],1);a.equal(g.pieceTrash[1],2);a.equal(G.TRASH.length,6);});
test('a five-minute run keeps its remaining time through six opening placements and later missions',()=>{const g=G.newBlocks();G.blockTick(g,10000);const remaining=g.remainingMs,route=[[0,2,6],[1,4,6],[2,6,6],[0,7,6],[1,4,7],[2,7,7]];for(let i=0;i<route.length;i++){a.equal(G.place(g,...route[i],()=>0).ok,true);a.equal(g.remainingMs,remaining);a.equal(g.phase,i===5?'mission-clear':'playing');}const score=g.score;G.blockTick(g,900000);a.equal(g.remainingMs,remaining);a.equal(g.over,false);a.equal(G.place(g,1,0,0).ok,false);a.equal(G.nextMission(g),true);a.equal(g.mission,2);a.equal(g.score,score);a.equal(g.remainingMs,remaining);G.blockTick(g,remaining);a.equal(g.over,true);a.equal(g.endReason,'time');a.equal(g.score,252);});
test('unplaceable saved tray ends without a hammer; original boards migrate without losing score or cells',()=>{const g=G.newBlocks();delete g.missionVersion;delete g.remainingMs;g.score=250;const board=structuredClone(g.board);G.validateBlocks(g);a.equal(g.remainingMs,300000);a.equal(g.score,250);a.deepEqual(g.board,board);g.board=Array.from({length:8},(_,y)=>Array.from({length:8},(_,x)=>(x+y)%2?1:0));g.pieces=[5,5,5];G.blockTick(g,0);a.equal(g.over,true);a.equal(g.endReason,'no-space');});
test('school and playground share one daily concept reward without modifying lesson scores',()=>{const s=G.fresh(NOW);a.equal(G.rewardLearning(s,'concept-a',NOW),true);a.equal(G.earnTicket(s,'concept-a',true,NOW),false);a.equal(s.bonus,1);a.equal(s.xp,5);G.earnTicket(s,'concept-b',false,NOW);a.equal(G.rewardLearning(s,'concept-b',NOW),true);a.equal(G.rewardLearning(s,'concept-b',NOW),false);a.equal(s.xp,10);a.equal(s.bonus,2);G.validate(s);});
test('corrupt records are rejected instead of silently replacing them',()=>{a.throws(()=>G.validate({}));const s=G.fresh(NOW);s.equipped.push('seal');a.throws(()=>G.validate(s));const g=G.newBlocks();g.board[0][0]=NaN;a.throws(()=>G.validateBlocks(g));});
test('a serialized active game resumes with its prior XP, gifts and ticket balance',()=>{const s=G.fresh(NOW),r=G.begin(s,'blocks',NOW);r.active.game.score=350;G.checkpoint(s,r.active.id,r.active.game);const restored=G.validate(JSON.parse(JSON.stringify(s)));a.equal(restored.xp,35);a.equal(G.tickets(restored),2);a.equal(restored.equipped.includes('flower'),false,'A block run keeps its XP without inventing quiz flowers');a.equal(restored.active.game.score,350);G.finish(restored,restored.active.id,restored.active.game);a.equal(restored.xp,35);});

// Exercise the actual UI handlers with small DOM/event adapters. These regressions
// concern elapsed browser time, native key defaults and asynchronous quiz rendering.
const gameUiSource=require('node:fs').readFileSync(require('node:path').join(__dirname,'../assets/games.js'),'utf8');
const vm=require('node:vm');
function uiFragment(start,end){const from=gameUiSource.indexOf(start),to=gameUiSource.indexOf(end,from);a.ok(from>=0&&to>from,'UI handler boundaries exist');return gameUiSource.slice(from,to);}
function uiContext(bindings,source){const context=vm.createContext(bindings);vm.runInContext(source,context);return context;}
const blockFrameSource=uiFragment('function blockFrame(now)',"$('block-resume').onclick");
test('visible block UI counts the whole delayed frame and paused time does not count',()=>{
 let ended=0;const c=uiContext({G,paused:false,active:{id:'test'},kind:'blocks',game:G.newBlocks(),lastFrame:1000,lastSaved:0,dirtyRunner:false,frame:0,updateClock(){},endRun(){ended++;return Promise.resolve();},fail(e){throw e;},saveRun:async()=>{},requestAnimationFrame:()=>1},blockFrameSource);
 c.blockFrame(301000);a.equal(c.game.over,true);a.equal(c.game.endReason,'time');a.equal(ended,1);
 c.game=G.newBlocks();c.paused=true;c.lastFrame=1000;c.blockFrame(90000);a.equal(c.game.remainingMs,300000);
 c.paused=false;c.lastFrame=0;c.blockFrame(100000);a.equal(c.game.remainingMs,300000);c.blockFrame(101000);a.equal(c.game.remainingMs,299000);
});
const jumpKeySource=uiFragment('function jumpKeyTarget(target)',"$('runner-resume').onclick")+uiFragment("document.addEventListener('keydown',e=>{if(!$('player-dialog').open",'let ending=null;');
test('runner Space preserves native pause, back, music and resume controls while paused and jump retains hold input',()=>{
 const handlers={},nodes={'player-dialog':{open:true},'play-content':{hidden:false}};let hops=0,releases=0;
 const c=uiContext({document:{addEventListener:(type,fn)=>handlers[type]=fn},$:id=>nodes[id],kind:'runner',active:{id:'run'},paused:true,game:{over:false,phase:'running'},jumpHeld:false,releaseHop(){releases++;c.jumpHeld=false;},hop(){hops++;}},jumpKeySource);
 const event=(id,key=' ',repeat=false)=>({key,repeat,target:{id,closest(){return id==='background'?null:this;}},preventDefault(){this.prevented=true;}});
 for(const id of ['runner-pause','player-back','game-sound','music-next','runner-resume']){const down=event(id);handlers.keydown(down);a.equal(down.prevented,undefined,id);c.jumpHeld=true;const up=event(id);handlers.keyup(up);a.equal(up.prevented,undefined,id+' keyup');}a.equal(hops,0);
 const jump=event('runner-jump');handlers.keydown(jump);a.equal(jump.prevented,true);a.equal(hops,1);handlers.keydown(event('runner-jump',' ',true));a.equal(hops,1);
 c.jumpHeld=true;const up=event('runner-jump');handlers.keyup(up);a.equal(up.prevented,true);a.equal(releases,6);
 const background=event('background','ArrowUp');handlers.keydown(background);a.equal(background.prevented,true);a.equal(hops,2);
});
test('while the dog runs, Space and ArrowUp always jump even after a click left focus on music or sound controls',()=>{
 const handlers={},nodes={'player-dialog':{open:true},'play-content':{hidden:false}};let hops=0;
 const c=uiContext({document:{addEventListener:(type,fn)=>handlers[type]=fn},$:id=>nodes[id],kind:'runner',active:{id:'run'},paused:false,game:{over:false,phase:'running'},jumpHeld:false,releaseHop(){c.jumpHeld=false;},hop(){hops++;}},jumpKeySource);
 const event=(id,key=' ',repeat=false,tag='button')=>({key,repeat,target:{id,closest(sel){return sel.includes(tag)?this:null;}},preventDefault(){this.prevented=true;}});
 for(const id of ['game-sound','music-next','game-effects','runner-pause','runner-jump']){const down=event(id);handlers.keydown(down);a.equal(down.prevented,true,id);const up=event(id);handlers.keyup(up);a.equal(up.prevented,true,id+' keyup stops the button click');}
 a.equal(hops,5);
 handlers.keydown(event('music-next',' ',true));a.equal(hops,5,'held key does not repeat jumps');
 const typing=event('nick',' ',false,'input');handlers.keydown(typing);a.equal(typing.prevented,undefined);a.equal(hops,5,'text fields keep Space');
 c.game.phase='round-clear';const between=event('runner-resume');handlers.keydown(between);a.equal(between.prevented,undefined,'between rounds the resume button works natively');
});
function quizUi(pending=false){
 const nodes={};function element(){return{children:[],hidden:false,disabled:false,textContent:'',classList:{values:new Set(),add(x){this.values.add(x);}},replaceChildren(){this.children=[];},append(b){this.children.push(b);}};}const $=id=>nodes[id]||(nodes[id]=element());
 const raw={id:1,difficulty:1,familyId:'test-concept',q:'Question',choices:['A','B','C'],answer:1,wrong:['wrong-A','unused-correct','wrong-C'],explain:'correct-explanation',fact:'fact',source:{url:'https://example.test/source',title:'source'}};
 const record=G.fresh(NOW),calls=[];let resolve;
 const c=uiContext({G,C:{getQuestion:()=>structuredClone(raw),shuffled:arr=>require('../assets/starter-course.js').shuffled(arr,()=>0)},window:{DokdoCourseData:{questions:[raw]}},document:{createElement:()=>element()},$,text:(id,value)=>$(id).textContent=value,record,question:null,questionOrder:[],questionBusy:false,blocked:false,tx(change){calls.push(change);if(pending)return new Promise(done=>{resolve=()=>done(change(record));});return Promise.resolve(change(record));},drawHub(){},tone(){},fail(e){throw e;}},uiFragment('function nextQuestion()',"$('earn-open').onclick"));
 return{c,$,raw,record,calls,resolve:()=>resolve()};
}
test('ticket quiz shuffles display choices and maps correctness and wrong-answer explanations to authored indices',async()=>{
 const correct=quizUi();correct.c.nextQuestion();a.deepEqual(correct.$('ticket-choices').children.map(b=>b.textContent),['B','C','A']);await correct.$('ticket-choices').children[0].onclick();a.equal(correct.record.bonus,1);a.match(correct.$('ticket-feedback').textContent,/정답: B\ncorrect-explanation/);a.ok(correct.$('ticket-choices').children[0].classList.values.has('correct'));a.deepEqual(correct.raw.choices,['A','B','C']);
 const wrong=quizUi();wrong.c.nextQuestion();await wrong.$('ticket-choices').children[1].onclick();a.equal(wrong.record.bonus,0);a.match(wrong.$('ticket-feedback').textContent,/정답: B\nwrong-C/);a.ok(wrong.$('ticket-choices').children[0].classList.values.has('correct'));a.ok(wrong.$('ticket-choices').children[1].classList.values.has('wrong'));
});
test('pending ticket answer disables immediately and cannot paint or submit a replacement question',async()=>{
 const q=quizUi(true);q.c.nextQuestion();const oldButtons=q.$('ticket-choices').children.slice(),answer=oldButtons[0].onclick();a.ok(oldButtons.every(b=>b.disabled));oldButtons[1].onclick();a.equal(q.calls.length,1);
 q.c.nextQuestion();const newButtons=q.$('ticket-choices').children.slice();q.resolve();await answer;a.ok(newButtons.every(b=>!b.disabled&&b.classList.values.size===0));a.equal(q.$('ticket-feedback').hidden,true);a.equal(q.record.bonus,1);
 await oldButtons[0].onclick();a.equal(q.calls.length,1,'detached old buttons cannot answer the new question');
});

test('opening missions require two then three lines; ten and twenty retain their larger challenges',()=>{a.equal(G.missionPlan(1).target,16);a.equal(G.missionPlan(2).target,24);a.equal(G.missionPlan(1).rescue,0);for(let n=2;n<=20;n++)a.ok(G.missionPlan(n).target>G.missionPlan(n-1).target);a.ok(G.missionPlan(10).target>G.missionPlan(9).target*1.4);a.equal(G.missionPlan(10).combo,2);a.equal(G.missionPlan(20).combo,3);a.ok(G.missionPlan(20).target>G.missionPlan(10).target);a.equal(G.missionPlan(20).rescue,1);});
test('rescuing a netted Gangchi gives one hammer; a chance removes one occupied cell',()=>{const g=G.newBlocks(Math.random,3);const r=G.place(g,0,6,7);a.equal(r.rescued,true);a.equal(g.net,null);a.equal(g.rescued,1);a.equal(g.hammers,1);a.equal(G.hammer(g,0,0),false);g.board[0][0]=5;const score=g.score;a.equal(G.hammer(g,0,0),true);a.equal(g.board[0][0],0);a.equal(g.hammers,0);a.equal(g.score,score+10);a.equal(G.hammer(g,1,0),false);});
test('a blocked board leaves hammer chances available and timer still expires',()=>{const g=G.newBlocks();g.board=Array.from({length:8},(_,y)=>Array.from({length:8},(_,x)=>(x+y)%2?1:0));g.pieces=[5,5,5];g.hammers=2;G.blockTick(g,1000);a.equal(g.over,false);a.equal(g.remainingMs,299000);G.blockTick(g,299000);a.equal(g.endReason,'time');a.equal(g.hammers,2);});
test('after both meadows and ten gulls, a stage-ten win earns one Gangchi that stale saves cannot duplicate',()=>{const s=collectionReady(G.fresh(NOW)),r=G.begin(s,'blocks',NOW),id=r.active.id,g=G.clone(r.active.game);g.clears=[9];G.checkpoint(s,id,g);a.equal(s.growth.seals,0);const old=G.clone(g);g.clears.push(10);G.checkpoint(s,id,g);a.equal(s.growth.seals,1);a.ok(s.equipped.includes('seal'));G.checkpoint(s,id,old);G.checkpoint(s,id,g);a.equal(s.growth.seals,1);g.over=true;g.endReason='time';G.finish(s,id,g);a.equal(s.growth.seals,1);a.equal(s.growth.cleared,10);a.equal(G.begin(s,'blocks',NOW).active.game.mission,11);});
test('after the prerequisite collections, twenty stages and ten Gangchi complete the island while scores keep growing',()=>{const s=collectionReady(G.fresh(NOW)),r=G.begin(s,'blocks',NOW),g=r.active.game;g.clears=Array.from({length:20},(_,i)=>i+1);g.score=2500;G.checkpoint(s,r.active.id,g);a.equal(G.islandLevel(s),20);a.equal(s.growth.seals,10);a.ok(G.unlocked(s).some(g=>g.id==='star'));a.equal(G.population(s,'flower'),100);for(const id of ['gull','shrimp','tree','seal'])a.equal(G.population(s,id),10,id);for(const id of ['dog','guard','flag','star'])a.equal(G.population(s,id),1,id);g.clears.push(20);g.score=3000;G.checkpoint(s,r.active.id,g);a.equal(G.islandLevel(s),20);a.equal(s.growth.seals,10);a.equal(s.best.blocks,3000);a.equal(G.population(s,'unknown'),0);});
test('all earned legacy gifts remain selectable, even when previously unequipped, without granting the final star',()=>{const old=G.fresh(NOW);delete old.growth;old.xp=880;old.equipped=['flag'];G.validate(old);a.equal(old.growth.seals,1);a.equal(G.giftOpen(old,G.GIFTS.find(g=>g.id==='lights')),true);a.equal(G.equip(old,'lights'),true);a.equal(G.equip(old,'seal'),true);a.equal(G.giftOpen(old,G.GIFTS.find(g=>g.id==='star')),false);a.equal(G.islandLevel(old),8);G.validate(JSON.parse(JSON.stringify(old)));});
test('after the prerequisite collections, runner rounds earn Gangchi only once per completed round',()=>{const s=collectionReady(G.fresh(NOW)),r=G.begin(s,'runner',NOW),g=r.active.game;g.roundCleared=10;g.round=10;G.checkpoint(s,r.active.id,g);a.equal(s.growth.cleared,10);a.equal(s.growth.seals,1);G.checkpoint(s,r.active.id,g);a.equal(s.growth.seals,1);g.roundCleared=20;g.round=20;G.checkpoint(s,r.active.id,g);a.equal(s.growth.seals,10);a.equal(s.growth.cleared,20);g.roundCleared=21;g.round=21;G.checkpoint(s,r.active.id,g);a.equal(s.growth.seals,10);a.ok(G.giftOpen(s,G.GIFTS.find(g=>g.id==='star')));});
test('an older clock snapshot never refunds time, and malformed growth is preserved as an error',()=>{const s=G.fresh(NOW),r=G.begin(s,'blocks',NOW),old=G.clone(r.active.game),g=G.clone(old);G.blockTick(g,50000);G.checkpoint(s,r.active.id,g);G.checkpoint(s,r.active.id,old);a.equal(s.active.game.remainingMs,250000);s.growth.seals=11;a.throws(()=>G.validate(s));});

test('launch hover cannot displace the four-cell opening-square hint',()=>{const nodes=Array.from({length:64},()=>({classList:{values:new Set(),remove(...names){for(const n of names)this.values.delete(n);},add(name){this.values.add(name);}}}));const game=G.newBlocks(),c=uiContext({G,game,selected:0,highlight:G.hint(game,0),ghost:{x:1,y:2},cells:()=>nodes},uiFragment('function showGhost()','async function drop('));c.showGhost();for(const index of [50,51,58,59])a.ok(nodes[index].classList.values.has('hint'));a.equal(nodes[17].classList.values.size,0);c.highlight=null;c.showGhost();a.ok(nodes[17].classList.values.has('ghost'));});
test('island motion respects the in-app setting and resumes with one shared animation loop',()=>{let reduced=false,watch,frames=0,canceled=0;const ctx=new Proxy({createLinearGradient:()=>({addColorStop(){}})},{get:(o,key)=>key in o?o[key]:()=>{}}),canvas={width:1120,height:430,isConnected:true,getContext:()=>ctx,getBoundingClientRect:()=>({top:0,bottom:430,width:1120})};const body={classList:{contains:()=>reduced}},context=uiContext({window:{DokdoGames:G,matchMedia:()=>({matches:false,addEventListener(){}})},document:{body,hidden:false,addEventListener(){}},MutationObserver:class{constructor(fn){watch=fn;}observe(){}},Path2D:class{},performance:{now:()=>1000},requestAnimationFrame:()=>++frames,cancelAnimationFrame:()=>canceled++,innerHeight:800},require('node:fs').readFileSync(require('node:path').join(__dirname,'../assets/games-art.js'),'utf8'));const art=context.window.DokdoGameArt;art.animateIsland(canvas,()=>G.fresh(NOW));a.equal(frames,1);reduced=true;watch();a.equal(canceled,1);a.equal(frames,1);reduced=false;watch();a.equal(frames,2);art.animateIsland(canvas,()=>G.fresh(NOW));a.equal(frames,2);});

test('red team: a stale finish cannot discard a newer saved block or runner game',()=>{
 for(const kind of ['blocks','runner']){const s=G.fresh(NOW),started=G.begin(s,kind,NOW),id=started.active.id,old=G.clone(started.active.game),next=G.clone(old);if(kind==='blocks'){const h=G.hint(next,0);G.place(next,h.i,h.x,h.y);}else{next.elapsed=1;next.score=20;}G.checkpoint(s,id,next,0);const before=JSON.stringify(s),out=G.finish(s,id,old);a.equal(out.ok,false);a.equal(out.stale,true);a.equal(JSON.stringify(s),before);}
});
test('red team: equal-score competing boards or runner states require their original save revision',()=>{
 for(const kind of ['blocks','runner']){const s=G.fresh(NOW),started=G.begin(s,kind,NOW),id=started.active.id,first=G.clone(started.active.game),other=G.clone(first);if(kind==='blocks'){G.place(first,0,2,6);G.place(other,0,4,6);}else{first.elapsed=other.elapsed=1;first.score=other.score=20;first.y=10;other.y=20;}const accepted=G.checkpoint(s,id,first,0);a.equal(accepted.revision,1);const before=JSON.stringify(s),out=G.checkpoint(s,id,other,0);a.equal(out.ok,false);a.equal(out.conflict,true);a.equal(JSON.stringify(s),before);a.equal(G.finish(s,id,other,0).ok,false);a.equal(JSON.stringify(s),before);}
});
test('red team: old active saves acquire revision zero without changing progress or ticket counts',()=>{
 for(const kind of ['blocks','runner']){const s=G.fresh(NOW),run=G.begin(s,kind,NOW);delete s.active.revision;const game=JSON.stringify(s.active.game),xp=s.xp,used=s.used;G.validate(s);a.equal(s.active.revision,0);a.equal(JSON.stringify(s.active.game),game);a.equal(s.xp,xp);a.equal(s.used,used);const out=G.checkpoint(s,run.active.id,G.clone(s.active.game),0);a.equal(out.ok,true);a.equal(out.revision,1);a.equal(G.validate(G.clone(s)).active.revision,1);}
 for(const invalid of [null,-1,.5,'0',NaN,Infinity,Number.MAX_SAFE_INTEGER]){const s=G.fresh(NOW);G.begin(s,'blocks',NOW);s.active.revision=invalid;a.throws(()=>G.validate(s));}
});
test('red team: queued UI saves use the preceding successful local revision, not an abandoned captured value',async()=>{
 const s=G.fresh(NOW),run=G.begin(s,'blocks',NOW),current=G.clone(run.active),seen=[];let queue=Promise.resolve();const c=uiContext({G,active:current,game:G.clone(current.game),dirtyRunner:true,record:s,kind:'blocks',paused:false,$:()=>({open:true}),drawHub(){},toast(){},tx(change){const job=queue.then(()=>{seen.push(current.revision);return change(s);});queue=job.catch(()=>{});return job;}},uiFragment('async function saveRun(','async function launch('));
 let h=G.hint(c.game,0);G.place(c.game,h.i,h.x,h.y);const first=c.saveRun();h=G.hint(c.game,1);G.place(c.game,h.i,h.x,h.y);const second=c.saveRun();await Promise.all([first,second]);a.deepEqual(seen,[0,1]);a.equal(s.active.revision,2);a.equal(current.revision,2);a.equal(s.active.game.moves,2);a.equal(s.xp,2);
});
test('red team: hide-time saves advance the local revision and never write through a revision conflict',()=>{
 const s=G.fresh(NOW),run=G.begin(s,'blocks',NOW),active=G.clone(run.active),game=G.clone(active.game);let raw=JSON.stringify(s),writes=0;const h=G.hint(game,0);G.place(game,h.i,h.x,h.y);const c=uiContext({G,active,game,dirtyRunner:true,blocked:false,storageRaw:raw,record:s,saveRun(){},localStorage:{getItem:()=>raw,setItem:(_,value)=>{raw=value;writes++;}},fail(e){throw e;}},uiFragment('function saveBeforeHide()',"document.addEventListener('visibilitychange'"));c.saveBeforeHide();a.equal(writes,1);a.equal(active.revision,1);a.equal(JSON.parse(raw).active.revision,1);active.revision=0;c.dirtyRunner=true;c.saveBeforeHide();a.equal(writes,1);a.equal(active.revision,0);a.equal(JSON.parse(raw).active.game.moves,1);
});
test('red team: a hide-time flush invalidates an older queued snapshot even when elapsed and score are identical',async()=>{
 const s=G.fresh(NOW);G.begin(s,'runner',NOW);let raw=JSON.stringify(s),release;const c=uiContext({G,active:G.clone(s.active),game:G.clone(s.active.game),dirtyRunner:true,blocked:false,paused:false,kind:'runner',record:G.clone(s),storageRaw:raw,localStorage:{getItem:()=>raw,setItem:(_,value)=>raw=value},$:()=>({open:true}),drawHub(){},toast(){},fail(error){throw error;},tx:change=>new Promise(resolve=>release=()=>{const latest=G.validate(JSON.parse(raw)),out=change(latest);G.validate(latest);raw=JSON.stringify(latest);resolve(out);})},uiFragment('async function saveRun(','async function launch(')+uiFragment('function saveBeforeHide()',"document.addEventListener('visibilitychange'"));
 const pending=c.saveRun();a.equal(G.jump(c.game),true);c.saveBeforeHide();const saved=raw;a.equal(JSON.parse(saved).active.game.vy,640);release();a.equal(await pending,true);a.equal(raw,saved);a.equal(c.active.revision,1);a.equal(c.paused,false);
});
test('red team: an identical final snapshot may finish after a hide flush without a false conflict',async()=>{
 const s=G.fresh(NOW);G.begin(s,'runner',NOW);let raw=JSON.stringify(s),release;const c=uiContext({G,active:G.clone(s.active),game:G.clone(s.active.game),dirtyRunner:true,blocked:false,paused:false,kind:'runner',record:G.clone(s),storageRaw:raw,localStorage:{getItem:()=>raw,setItem:(_,value)=>raw=value},$:()=>({open:true}),drawHub(){},toast(){},fail(error){throw error;},tx:change=>new Promise(resolve=>release=()=>{const latest=G.validate(JSON.parse(raw)),out=change(latest);G.validate(latest);raw=JSON.stringify(latest);resolve(out);})},uiFragment('async function saveRun(','async function launch(')+uiFragment('function saveBeforeHide()',"document.addEventListener('visibilitychange'"));
 c.game.over=true;c.game.hitKind='flower';const pending=c.saveRun(true);c.saveBeforeHide();a.equal(JSON.parse(raw).active.game.over,true);release();a.equal(await pending,true);a.equal(JSON.parse(raw).active,null);a.equal(c.active.revision,2);
});
test('red team: a live mutation while an old snapshot awaits its lock stays dirty and is saved on blur',async()=>{
 const s=G.fresh(NOW);G.begin(s,'runner',NOW);let raw=JSON.stringify(s),release;const c=uiContext({G,active:G.clone(s.active),game:G.clone(s.active.game),dirtyRunner:true,blocked:false,paused:false,kind:'runner',record:G.clone(s),storageRaw:raw,localStorage:{getItem:()=>raw,setItem:(_,value)=>raw=value},$:()=>({open:true}),drawHub(){},toast(){},fail(error){throw error;},tx:change=>new Promise(resolve=>release=()=>{const latest=G.validate(JSON.parse(raw)),out=change(latest);G.validate(latest);raw=JSON.stringify(latest);c.record=latest;c.storageRaw=raw;resolve(out);})},uiFragment('async function saveRun(','async function launch(')+uiFragment('function saveBeforeHide()',"document.addEventListener('visibilitychange'"));
 const pending=c.saveRun();G.jump(c.game);release();await pending;a.equal(c.dirtyRunner,true);a.equal(JSON.parse(raw).active.game.vy,0);c.saveBeforeHide();a.equal(JSON.parse(raw).active.game.vy,640);a.equal(c.dirtyRunner,false);a.equal(c.active.revision,2);
});
test('red team: jump and early release mark saved gameplay dirty before the next animation frame',()=>{
 const s=G.fresh(NOW);G.begin(s,'runner',NOW);let raw=JSON.stringify(s);const c=uiContext({G,active:G.clone(s.active),game:G.clone(s.active.game),dirtyRunner:false,blocked:false,paused:false,kind:'runner',record:s,storageRaw:raw,localStorage:{getItem:()=>raw,setItem:(_,value)=>raw=value},tone(){},text(){},saveRun(){},fail(error){throw error;}},uiFragment('let jumpHeld=false;','function jumpKeyTarget(')+uiFragment('function saveBeforeHide()',"document.addEventListener('visibilitychange'"));
 c.hop();a.equal(c.dirtyRunner,true);c.saveBeforeHide();a.equal(JSON.parse(raw).active.game.vy,640);a.equal(c.dirtyRunner,false);c.releaseHop();a.equal(c.dirtyRunner,true);c.saveBeforeHide();a.equal(JSON.parse(raw).active.game.vy,300);a.equal(c.dirtyRunner,false);
});
test('playground cards show each game\'s own saved record, and nothing when there is none',()=>{
  const none=G.playGrowth(()=>null);
  a.deepEqual(none,{rhythm:null,fishing:null,gangchi:null,tycoon:null,jari:null,night:null,expedition:null,survival:null});
  // 방금 연 타이쿤(지은 것도 주운 것도 없음)은 기록으로 치지 않는다.
  a.equal(G.playGrowth(k=>k==='dokdo.paw.island.1'?{lv:[0,0,1,0,0,0,1],bag:[0,0,0,0,0],quiz:0,best:0}:null).tycoon,null);
  const saved={
    'dk-rhythm-best-v2':{letsmove:{easy:{score:900,acc:95},extreme:{score:1512,acc:80}},history:{normal:{score:700,acc:70}}},
    'dk-fish-dex':{a:3,b:1,c:0},
    'dk-jaridom-v1':{best:82,sea:3,wins:0},
    'dk-night-v1':{ends:['dawn','shut','dawn'],pieces:['an','gangchi']},
    'dokdo-expedition-v1':{v:1,stage:3,trips:9,best:7},
    'dokdo-survival-v2':{v:2,plays:4,wins:1,best:10,fast:8,stars:2},
    'dokdo106.v1':{best:12300,cards:['lighthouse','gull','gull'],counts:{bestStage:4}},
    'dokdo.paw.island.1':{lv:[1,2,3,0,0,0,1],bag:[10,10,10,2,2],quiz:2,best:754},
  };
  const g=G.playGrowth(k=>saved[k]||null);
  a.deepEqual(g.rhythm,{text:'나의 기록 · 9개 중 3개 달성 · 극한 최고 1,512점',value:3,max:9});
  a.deepEqual(g.fishing,{text:'나의 기록 · 도감 2/17종',value:2,max:17});
  a.deepEqual(g.gangchi,{text:'나의 기록 · 최고 4스테이지 · 12,300점 · 도감 2/20장',value:2,max:20});
  a.deepEqual(g.tycoon,{text:'나의 기록 · 시설 5/19단계 · 쓰레기 34/100개 · 편지 2/5통 · 정화 완료 12:34',value:5,max:19});
  a.equal(G.playGrowth(k=>k==='dokdo.paw.island.1'?{...saved[k],v:{rank:5,told:5}}:null).tycoon.text,'나의 기록 · 독도 이장 · 시설 5/19단계 · 쓰레기 34/100개 · 편지 2/5통 · 정화 완료 12:34');
  a.deepEqual(g.jari,{text:'나의 기록 · 최고 82마리 · 바다 3/5',value:82,max:300});
  a.deepEqual(g.night,{text:'나의 기록 · 결말 2/5 · 기억 조각 2/8',value:4,max:13});
  a.deepEqual(g.expedition,{text:'나의 기록 · 2단계 완료 · 탐험 9번 · 가장 멀리 7걸음',value:2,max:3});
  a.deepEqual(g.survival,{text:'나의 기록 · 탈출 1번 · 가장 빨리 8일 · 별 2/3',value:2,max:3});
  // 극한 기록이 없으면 쉬움·보통의 최고 점수를 보여 준다.
  a.equal(G.playGrowth(k=>k==='dk-rhythm-best-v2'?{letsmove:{easy:{score:640,acc:60}}}:null).rhythm.text,'나의 기록 · 9개 중 1개 달성 · 최고 640점');
  // 손댄 저장값은 숫자 범위 안으로 자르고, 글자를 그대로 화면에 내지 않는다.
  const bad=G.playGrowth(k=>({'dk-rhythm-best-v2':{x:{easy:{score:'<b>9</b>'}}},'dk-fish-dex':{a:'<img>'},'dokdo106.v1':{best:'<i>',cards:'x',counts:{bestStage:-3}},'dokdo.paw.island.1':{lv:[9,9,9,9,9,9,9],bag:[1e9],quiz:99,best:'x'}})[k]);
  a.equal(bad.rhythm,null);a.equal(bad.fishing,null);a.equal(bad.gangchi,null);
  a.equal(bad.tycoon.text,'나의 기록 · 시설 19/19단계 · 쓰레기 100/100개 · 편지 5/5통');
});

// ---- 단계마다 새로 나오는 규칙
const stage=n=>G.newBlocks(()=>.5,n),filled=g=>g.board.flat().filter(Boolean).length;
const R=require('../assets/personal-records.js');
test('each group of four cleanup stages brings one new rule, and the last group mixes two',()=>{
 const names=n=>Object.entries(G.missionRules(n)).filter(([,on])=>on).map(([k])=>k).join('+');
 a.deepEqual(Array.from({length:20},(_,i)=>names(i+1)),['','','','','tide','tide','tide','tide','tangle','tangle','tangle','tangle','tire','tire','tire','tire','tangle+tire','tide+tangle','tide+tire','tide+tire']);
 for(let n=1;n<=20;n++){const g=stage(n);G.validateBlocks(G.clone(g));a.ok(G.hint(g),'stage '+n+' starts with a legal move');a.equal(g.spawn!==undefined,G.missionRules(n).tide);a.equal(!!g.from,G.missionRules(n).tangle);a.equal(!!g.objects?.length,G.missionRules(n).tire);for(const row of g.board)a.ok(!row.every(Boolean));}
 a.deepEqual(G.missionRules(18,1),{tide:false,tangle:false,tire:false},'the oldest saves keep their original rules');
});
test('the tide shows its next row, rises on the fifth move and carries the net up with it',()=>{
 const g=stage(5),next=g.bag.slice(),bottom=g.board[7].slice();a.equal(g.spawn,5);g.pieces=[0,0,0];
 const spots=[[0,0,1],[1,2,1],[2,4,1],[0,0,3],[1,2,3]];let out;for(const m of spots){if(g.pieces.every(p=>p===null))g.pieces=[0,0,0];out=G.place(g,...m,()=>0);a.equal(out.ok,true);if(m===spots[2])g.pieces=[0,0,0];}
 a.equal(out.tide,true);a.deepEqual(g.board[7],next);a.deepEqual(g.board[6],bottom);a.deepEqual(g.net,[4,6]);a.equal(g.spawn,5);G.validateBlocks(g);
 // 맨 윗줄이 차 있으면 올라오지 않고 시간을 잃는다.
 const flood=stage(5);flood.spawn=1;flood.board[0][0]=1;flood.pieces=[0,0,0];const time=flood.remainingMs,hit=G.place(flood,0,3,3,()=>0);a.equal(hit.flood,true);a.equal(hit.tide,false);a.equal(flood.remainingMs,time-G.FLOOD_MS);a.equal(flood.over,false);a.equal(flood.board[0][0],1);
 const last=stage(5);last.spawn=1;last.board[0][0]=1;last.remainingMs=5000;last.pieces=[0,0,0];G.place(last,0,3,3,()=>0);a.equal(last.over,true);a.equal(last.endReason,'time');
});
test('a tangled net opens only after both tied tiles are cleared, in either order',()=>{
 for(const first of['net','from']){const g=stage(9);g.hammers=2;const spot=g[first].slice(),other=(first==='net'?g.from:g.net).slice();
  a.equal(G.hammer(g,...spot),true);a.equal(g.rescued,0);a.deepEqual(g.net,other);a.equal(g.from,null);G.validateBlocks(g);a.equal(G.hammer(g,...other),true);a.equal(g.rescued,1);a.equal(g.net,null);}
 const g=stage(9);g.board[7]=[1,1,1,1,1,1,1,0];g.pieces=[0,0,0];const out=G.place(g,0,7,7,()=>0);a.equal(out.rescued,false);a.deepEqual(g.net,[4,6]);
 const both=stage(9);both.board=both.board.map((r,y)=>y<6?r:[1,1,1,1,1,1,1,0]);both.pieces=[2,0,0];a.equal(G.place(both,0,7,6,()=>0).rescued,true);
});
test('a heavy tire survives the first clear and goes on the second; tire blocks bring new ones',()=>{
 const g=stage(13);g.board[7]=[1,5,1,1,1,1,1,0];g.objects=[[1,7]];g.pieces=[0,0,0];const out=G.place(g,0,7,7,()=>0);a.equal(out.loosened,1);a.equal(out.cells.length,7);a.equal(g.board[7][1],5);a.equal(g.objects.length,0);a.equal(g.missionCleared,7);
 g.board[7]=[1,5,1,1,1,1,1,0];g.net=null;g.from=null;a.equal(G.place(g,1,7,7,()=>0).cells.length,8);a.equal(filled({board:[g.board[7]]}),0);
 g.hammers=0;g.pieceTrash[2]=5;g.pieces[2]=3;G.place(g,2,0,2,()=>0);a.deepEqual(g.objects,[[0,2]]);a.equal(G.hammer(g,0,2),false);g.hammers=1;a.equal(G.hammer(g,0,2),true);a.equal(g.objects.length,0);a.equal(g.board[2][0],0);
});
test('a cleanup run saved before the new rules keeps its board, its goal and its old rules until the next stage',()=>{
 const s=G.fresh(NOW);s.growth.cleanup=13;const r=G.begin(s,'blocks',NOW),g=r.active.game;for(const k of['spawn','bag','from','objects'])delete g[k];g.missionCleared=150;const raw=JSON.stringify(s),back=G.validate(JSON.parse(raw));a.equal(JSON.stringify(back),raw);
 const old=back.active.game;a.equal(G.place(old,0,0,0,()=>.9).ok,true);a.equal(old.objects,undefined,'no new rule appears in the middle of a stage');
 const done=G.fresh(NOW);done.growth.cleanup=20;done.growth.cleared=20;a.equal(JSON.stringify(G.validate(JSON.parse(JSON.stringify(done)))),JSON.stringify(done));a.equal(G.begin(done,'blocks',NOW).active.game.mission,20);a.equal(done.growth.cleanup,20);
});
test('new cleanup and runner fields survive the account record and broken ones are refused',()=>{
 for(const n of[5,9,13,18]){const s=G.fresh(NOW);s.growth.cleanup=n-1;G.begin(s,'blocks',NOW);a.deepEqual(R.validate({version:1,school:null,game:G.clone(s)}).game,s,'stage '+n);}
 const s=G.fresh(NOW),g=G.begin(s,'runner',NOW).active.game;g.round=12;let i=0;while(g.objects.length<12&&i++<9)G.spawnRunner(g,()=>.3);g.stars=g.stars.slice(0,9);a.ok(g.objects.some(o=>o.id));a.deepEqual(R.validate({version:1,school:null,game:G.clone(s)}).game,s);
 const bad=(n,change)=>{const b=stage(n);change(b);a.throws(()=>G.validateBlocks(b));};
 bad(5,g=>{g.spawn=0;});bad(5,g=>{g.spawn=99;});bad(5,g=>{delete g.bag;});bad(5,g=>{g.bag[0]=7;});bad(9,g=>{g.from=[0,0];});bad(9,g=>{g.net=null;});bad(13,g=>{g.objects=[[0,0]];});bad(13,g=>{g.objects=[['x',1]];});
 for(const change of[g=>{g.objects=[{kind:'flower',id:'<b>',x:1,w:1,h:1}];},g=>{g.objects=[{kind:'whale',x:1,w:1,h:1}];},g=>{g.objects=[{kind:'flower',x:1,w:1,h:1,y:'2'}];},g=>{g.easy=9;}]){const b=G.newRunner();change(b);a.throws(()=>G.validateRunner(b));}
});
// ---- 달리기
const press=(g,hold,steps=70)=>{G.jump(g);let peak=0;for(let i=0;i<steps&&!g.over;i++){if(i>=hold)G.releaseJump(g);G.runnerStep(g,1/60,()=>.5);peak=Math.max(peak,g.y);}return peak;};
const quiet=(round,objects)=>{const g=G.newRunner();g.round=round;g.easy=0;g.spawn=99;g.speed=G.roundPlan(round).speed;g.objects=objects;return g;};
test('under a low branch a tap passes and a full hold touches it',()=>{
 const make=()=>quiet(2,[{kind:'flower',x:200,w:34,h:34,passed:false},{kind:'gull',id:'branch',x:157,w:120,h:0,y:156,passed:false}]);
 const tap=make();press(tap,5);a.equal(tap.over,false);const hold=make();press(hold,99);a.equal(hold.over,true);a.equal(hold.hitKind,'branch');
 const under=quiet(2,[{kind:'gull',id:'branch',x:157,w:120,h:0,y:156,passed:false}]);for(let i=0;i<60;i++)G.runnerStep(under,1/60);a.equal(under.over,false,'running below it needs no jump');
 const pile=()=>quiet(3,[{kind:'guard',id:'pile',x:215,w:36,h:68,passed:false}]);const low=pile();press(low,5);a.equal(low.hitKind,'pile');const high=pile();press(high,99);a.equal(high.over,false);
});
test('Gangchi and the guard never stop the dog, even in a run saved while they were obstacles',()=>{
 a.ok(!G.OBSTACLES.some(o=>G.friend(o)));const s=G.fresh(NOW),g=G.begin(s,'runner',NOW).active.game;delete g.easy;g.spawn=99;g.objects=[{kind:'seal',x:140,w:54,h:43,passed:false},{kind:'guard',x:240,w:34,h:70,passed:false}];
 const back=G.validate(JSON.parse(JSON.stringify(s))).active.game,events=[];for(let i=0;i<90;i++)events.push(...G.runnerStep(back,1/60));a.equal(back.over,false);a.ok(events.includes('cheer'));
});
test('a headwind shortens the same jump and a tailwind stretches it; the wind follows the clock only',()=>{
 const reach=(round,t)=>{const g=quiet(round,[]);g.roundElapsed=t;const from=g.distance;G.jump(g);do G.runnerStep(g,1/60);while(g.y>0);return g.distance-from;};
 const at=w=>{for(let t=.2;t<30;t+=.1)if(G.windAt(4,t)===w&&G.windAt(4,t+1)===w)return t;};const calm=reach(4,at(0)),head=reach(4,at(-1)),tail=reach(4,at(1));a.ok(head<calm*.85);a.ok(tail>calm*1.15);a.equal(G.windAt(3,5),0);a.equal(G.windAt(7,5),0);
});
test('over the sea only a raft holds the dog, and it can jump again from there',()=>{
 const sea={kind:'seal',id:'gap',x:150,w:420,h:0,y:0,passed:false};const fall=quiet(7,[{...sea}]);for(let i=0;i<60&&!fall.over;i++)G.runnerStep(fall,1/60);a.equal(fall.over,true);a.equal(fall.hitKind,'water');
 const ride=quiet(7,[{...sea},{kind:'seal',id:'raft',x:100,w:420,h:0,y:4.7,passed:true}]);for(let i=0;i<30;i++)G.runnerStep(ride,1/60);a.equal(ride.over,false);a.ok(Math.abs(ride.y-G.deck(ride,ride.objects.find(o=>o.id==='raft')))<1);a.equal(G.jump(ride),true);
});
test('at a fork a hold climbs to the star path and a tap stays on the low road',()=>{
 const make=()=>quiet(10,[{kind:'seal',id:'ledge',x:130,w:900,h:0,y:100,passed:true}]);const up=make();press(up,99,50);a.equal(up.y,100);const low=make();press(low,4,50);a.equal(low.y,0);
 const g=quiet(10,[]);g.nextKind=1;G.spawnRunner(g,()=>.5);a.ok(g.stars.filter(s=>s.y<G.FLOOR-90).length>=5);a.ok(g.stars.filter(s=>s.y>G.FLOOR-90).length<=1);
});
test('runner rounds add one rule at a time and then mix two',()=>{
 a.deepEqual([1,3,4,6,7,9,10,12].map(n=>G.roundRules(n).join()),['','','wind','wind','raft','raft','fork','fork']);for(let n=13;n<40;n++)a.equal(new Set(G.roundRules(n)).size,2);
});
test('the first round forgives two bumps, later rounds do not',()=>{
 const g=G.newRunner(),block=()=>({kind:'flower',x:130,w:34,h:34,passed:false});g.spawn=99;for(let i=0;i<2;i++){g.objects=[block()];a.ok(G.runnerStep(g,1/60).includes('bump'));a.equal(g.over,false);}g.objects=[block()];a.ok(G.runnerStep(g,1/60).includes('hit'));a.equal(g.over,true);
 const next=G.newRunner();next.phase='round-clear';G.nextRound(next);a.equal(next.easy,0);
});
test('the first three runs are practice and cost no ticket; earlier runners are past practice',()=>{
 const s=G.fresh(NOW);a.equal(G.practiceLeft(s),3);for(let i=0;i<3;i++){const r=G.begin(s,'runner',NOW);a.equal(r.practice,true);const g=G.clone(r.active.game);g.elapsed=3;g.score=40;G.finish(s,r.active.id,g);}a.equal(G.tickets(s),3);a.equal(s.growth.runnerScore,120,'practice still grows grass');a.equal(G.practiceLeft(s),0);a.equal(G.begin(s,'runner',NOW).practice,false);a.equal(G.tickets(s),2);G.validate(G.clone(s));
 const empty=G.fresh(NOW);empty.used=3;a.equal(G.begin(empty,'blocks',NOW).reason,'tickets');a.equal(G.begin(empty,'runner',NOW).ok,true);
 const old=G.fresh(NOW);old.best.runner=300;a.equal(G.practiceLeft(old),0);a.equal(old.started,undefined);const bad=G.fresh(NOW);bad.started=-1;a.throws(()=>G.validate(bad));
});
test('every game gets its day, and keep-playing lists a saved run first and only games with a record',()=>{
 a.equal(new Set(Array.from({length:11},(_,i)=>G.todayGame(NOW+i*86400000))).size,11);a.equal(G.todayGame(Date.parse('2026-10-18T15:00:00Z')),G.todayGame(Date.parse('2026-10-19T14:59:00Z')));
 const none=G.playGrowth(()=>null),s=G.fresh(NOW);a.deepEqual(G.resumeGames(none,s),[]);
 const some={...none,jari:{text:'나의 기록 · 최고 82마리 · 바다 3/5',value:82,max:300},rhythm:{text:'나의 기록 · x',value:9,max:9}};s.best.rounds=5;G.begin(s,'blocks',NOW);a.deepEqual(G.resumeGames(some,s).map(x=>[x.id,x.saved]),[['blocks',true],['jari',false],['runner',false]]);
});
