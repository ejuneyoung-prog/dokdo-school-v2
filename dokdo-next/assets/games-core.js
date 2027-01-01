/* Original browser-local game logic. No school scores, ranks or server writes. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.DokdoGames=api;})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
const KEY='dokdo-island-play-v1',SIZE=8;
const SHAPES=[[[0,0]],[[0,0],[1,0]],[[0,0],[0,1]],[[0,0],[1,0],[2,0]],[[0,0],[0,1],[0,2]],[[0,0],[1,0],[0,1],[1,1]],[[0,0],[0,1],[1,1]],[[0,0],[1,0],[1,1]],[[0,0],[1,0],[2,0],[1,1]],[[0,0],[1,0],[2,0],[3,0]],[[0,0],[0,1],[0,2],[1,2]],[[0,0],[1,0],[1,1],[2,1]]];
const GIFTS=[{id:'flag',level:1,name:'첫 깃발'},{id:'flower',level:2,name:'해국 꽃밭'},{id:'gull',level:3,name:'괭이갈매기'},{id:'shrimp',level:4,name:'도화새우 캐릭터'},{id:'tree',level:8,name:'사철나무'},{id:'seal',level:10,name:'강치 캐릭터'},{id:'dog',level:6,name:'삽살개 캐릭터'},{id:'guard',level:7,name:'경비대 캐릭터'},{id:'lights',level:8,name:'섬의 작은 불빛'},{id:'star',level:20,name:'완성의 별'}];
const THRESHOLDS=[0,30,80,160,270,420,620,880];
const TRASH=['생수병','비닐봉지','빨대','찌그러진 커피컵','폐타이어','버려진 그물'];
const clone=x=>JSON.parse(JSON.stringify(x));
const day=(now=Date.now())=>new Date(now+9*3600000).toISOString().slice(0,10);
const level=xp=>{let n=1;while(n<THRESHOLDS.length&&xp>=THRESHOLDS[n])n++;return n;};
function fresh(now=Date.now()){return{version:1,day:day(now),used:0,bonus:0,answered:[],credited:[],xp:0,best:{blocks:0,runner:0,rounds:0},equipped:['flag'],growth:{cleared:0,cleanup:0,seals:0,legacy:[],quizFlowers:0,runnerScore:0,gardenVersion:2,gardenLegacy:[]},active:null,sequence:0};}
// XP remains intact. Stages 9–20 require cleared missions or completed runner rounds.
const islandLevel=s=>Math.min(20,Math.max(level(s.xp),s.growth?.cleared||0));
const LEGACY_LEVELS={flag:1,flower:2,gull:3,shrimp:4,seal:5,dog:6,guard:7,lights:8};
// Keep the pre-garden entitlement rule only for migrating already earned gifts.
function oldGiftOpen(s,g){return (s.growth?.legacy||[]).includes(g.id)||(g.id==='seal'?(s.growth?.seals||0)>0:g.id==='star'?(s.growth?.cleared||0)>=20&&(s.growth?.seals||0)>=10:g.level<=islandLevel(s));}
function preservedGift(s,id){return(s.growth?.gardenLegacy||[]).includes(id)||(s.growth?.legacy||[]).includes(id);}
function gardenPlan(s,learned=0){
 const bounded=(n,max)=>Number.isSafeInteger(n)&&n>0?Math.min(max,n):0;
 const growth=s.growth||{},legacyFlowers=preservedGift(s,'flower')?Math.min(10,1+Math.floor(Math.max(0,islandLevel(s)-2)*9/18)):0,flowers=Math.max(legacyFlowers,bounded(learned,100),bounded(growth.quizFlowers,100));
 const grass=Math.min(100,Math.floor(bounded(growth.runnerScore??s.best?.runner,1e9)/20));
 const full=flowers===100&&grass===100,xp=bounded(s.xp,1e9);
 const trees=full?Math.min(10,Math.floor(xp/100)):0;
 const shrimp=trees===10?Math.min(10,Math.floor(Math.max(0,xp-1000)/100)):0;
 const gulls=shrimp===10?Math.min(10,Math.floor(Math.max(0,xp-2000)/100)):0;
 const seals=gulls===10&&bounded(growth.cleared,20)>=10?bounded(growth.seals,10):0;
 const complete=seals===10&&bounded(growth.cleared,20)>=20;
 const next=flowers<100||grass<100?'meadow':trees<10?'tree':shrimp<10?'shrimp':gulls<10?'gull':seals<10?'seal':complete?'star':'challenge';
 return{flowers,grass,trees,shrimp,gulls,seals,complete,next};
}
function islandComplete(s,learned=0){return preservedGift(s,'star')||gardenPlan(s,learned).complete;}
function giftOpen(s,g,learned=0){
 if(preservedGift(s,g.id))return true;const p=gardenPlan(s,learned);
 if(g.id==='flower')return p.flowers>0;if(g.id==='tree')return p.trees>0;if(g.id==='shrimp')return p.shrimp>0;if(g.id==='gull')return p.gulls>0;if(g.id==='seal')return p.seals>0;if(g.id==='star')return p.complete;if(g.id==='lights')return false;return g.level<=islandLevel(s);
}
function population(s,id,learned=0){
 if(!s.equipped.includes(id))return 0;if(id==='seal')return Math.min(10,s.growth?.seals||1);if(['flag','guard','dog','lights','star'].includes(id))return 1;
 const gift=GIFTS.find(g=>g.id===id);if(!gift)return 0;
 const p=gardenPlan(s,learned),grown=({flower:p.flowers,tree:p.trees,shrimp:p.shrimp,gull:p.gulls})[id]||0;
 if(preservedGift(s,id))return Math.max(grown,Math.min(10,1+Math.floor(Math.max(0,islandLevel(s)-gift.level)*9/(20-gift.level))));
 return grown;
}
function validInt(n,max=1e9){return Number.isSafeInteger(n)&&n>=0&&n<=max;}
function validate(s){
 if(!s||s.version!==1||!/^\d{4}-\d{2}-\d{2}$/.test(s.day)||!validInt(s.used,10000)||!validInt(s.bonus,60)||!validInt(s.xp)||!validInt(s.sequence))throw Error('게임 기록을 읽을 수 없습니다. 원본 기록은 그대로 보관됩니다.');
 if(!Array.isArray(s.answered)||s.answered.length>60||new Set(s.answered).size!==s.answered.length||s.answered.some(x=>typeof x!=='string'||x.length>80))throw Error('도전권 기록을 확인해 주세요.');
 if(s.credited===undefined)s.credited=s.answered.slice();if(!Array.isArray(s.credited)||s.credited.length>60||new Set(s.credited).size!==s.credited.length||s.credited.some(x=>typeof x!=='string'||x.length>80))throw Error('Invalid game learning credits.');
 if(s.growth===undefined){s.growth={cleared:0,cleanup:0,seals:level(s.xp)>=5?1:0,legacy:Object.keys(LEGACY_LEVELS).filter(id=>LEGACY_LEVELS[id]<=level(s.xp))};}
 if(!s.growth||!validInt(s.growth.cleared,20)||!validInt(s.growth.cleanup,20)||!validInt(s.growth.seals,10)||!Array.isArray(s.growth.legacy)||new Set(s.growth.legacy).size!==s.growth.legacy.length||s.growth.legacy.some(id=>!LEGACY_LEVELS[id]||LEGACY_LEVELS[id]>level(s.xp)))throw Error('섬 성장 기록을 확인해 주세요.');
 if(s.growth.quizFlowers===undefined)s.growth.quizFlowers=0;if(s.growth.runnerScore===undefined)s.growth.runnerScore=s.best?.runner??0;if(!validInt(s.growth.quizFlowers,100)||!validInt(s.growth.runnerScore))throw Error('놀이별 성장 기록을 확인해 주세요.');
 const garden=s.growth;if(garden.gardenLegacy!==undefined&&(!Array.isArray(garden.gardenLegacy)||new Set(garden.gardenLegacy).size!==garden.gardenLegacy.length||garden.gardenLegacy.some(id=>!GIFTS.some(g=>g.id===id))))throw Error('기존 정원 선물 기록을 확인해 주세요.');
 if(garden.gardenVersion===undefined){garden.gardenLegacy=GIFTS.filter(g=>oldGiftOpen(s,g)).map(g=>g.id);garden.gardenVersion=2;}
 if(garden.gardenVersion!==2||!Array.isArray(garden.gardenLegacy))throw Error('정원 진행 기록을 확인해 주세요.');
 if(s.best&&s.best.rounds===undefined)s.best.rounds=0;if(s.best&&!validInt(s.best.rounds))throw Error('라운드 기록을 확인해 주세요.');
 if(!s.best||!validInt(s.best.blocks)||!validInt(s.best.runner)||!Array.isArray(s.equipped)||new Set(s.equipped).size!==s.equipped.length||s.equipped.some(id=>!GIFTS.some(g=>g.id===id&&giftOpen(s,g))))throw Error('꾸미기 기록을 확인해 주세요.');
 if(s.started!==undefined&&!validInt(s.started,1000000))throw Error('연습 기록을 확인해 주세요.');
 if(s.active){const a=s.active;if(!['blocks','runner'].includes(a.kind)||typeof a.id!=='string'||!validInt(a.awarded)||!a.game)throw Error('진행 중인 게임을 확인해 주세요.');if(a.revision===undefined)a.revision=0;if(!validInt(a.revision,Number.MAX_SAFE_INTEGER-1))throw Error('게임 저장 순서를 확인해 주세요.');if(a.creditedClears===undefined)a.creditedClears=0;if(!validInt(a.creditedClears,10000000))throw Error('완료 보상 기록을 확인해 주세요.');if(a.kind==='blocks')validateBlocks(a.game);else validateRunner(a.game);}
 return s;
}
function roll(s,now=Date.now()){validate(s);const d=day(now);if(d>s.day){s.day=d;s.used=0;s.bonus=0;s.answered=[];s.credited=[];}return s;}
const tickets=s=>Math.max(0,3+s.bonus-s.used);
function unlocked(s){return GIFTS.filter(g=>giftOpen(s,g));}
function award(s,n){const before=unlocked(s).map(g=>g.id);s.xp=Math.min(1e9,s.xp+Math.max(0,Math.floor(n)));return openGifts(s,before);}
function openGifts(s,before){const opened=unlocked(s).filter(g=>!before.includes(g.id));for(const g of opened)if(!s.equipped.includes(g.id))s.equipped.push(g.id);return opened;}
function creditClear(s,n){s.growth.cleared=Math.min(20,Math.max(s.growth.cleared,n));if(n>=10&&gardenPlan(s).gulls===10)s.growth.seals=Math.min(10,s.growth.seals+1);}
function equip(s,id){const g=unlocked(s).find(g=>g.id===id);if(!g)return false;const i=s.equipped.indexOf(id);if(i>=0)s.equipped.splice(i,1);else s.equipped.push(id);return true;}
function adoptLearning(s,n){if(!Number.isSafeInteger(n)||n<0)return[];const before=unlocked(s).map(g=>g.id);s.growth.quizFlowers=Math.max(s.growth.quizFlowers,Math.min(100,n));return openGifts(s,before);}
function rewardLearning(s,family,now=Date.now()){roll(s,now);if(typeof family!=='string'||!family||s.credited.includes(family)||s.credited.length>=60||(!s.answered.includes(family)&&s.answered.length>=60))return false;const before=unlocked(s).map(g=>g.id);s.credited.push(family);if(!s.answered.includes(family))s.answered.push(family);s.bonus++;s.growth.quizFlowers=Math.min(100,s.growth.quizFlowers+1);award(s,5);openGifts(s,before);return true;}
function earnTicket(s,family,correct,now=Date.now()){roll(s,now);if(typeof family!=='string'||!family||s.answered.includes(family)||s.answered.length>=60)return false;s.answered.push(family);return correct?rewardLearning(s,family,now):false;}
function choosePieces(rng=Math.random){return Array.from({length:3},()=>Math.min(SHAPES.length-1,Math.max(0,Math.floor(rng()*SHAPES.length))));}
const BLOCK_TIME=300000;
const LEGACY_MISSION_TARGETS=[8,16,24,32,40,48,56,64,80,120,128,136,144,152,160,176,192,208,224,240];
// 11단계부터는 칸 수 대신 새 규칙으로 어려워집니다.
const MISSION_TARGETS=[16,24,32,40,48,56,64,72,80,120,124,128,132,136,140,144,148,152,156,160];
function missionPlan(n,version=2){const number=Math.min(20,Math.max(1,Math.floor(n)));return{number,target:(version===1?LEGACY_MISSION_TARGETS:MISSION_TARGETS)[number-1],combo:number===20?3:number>=10?2:1,rescue:number>=(version===1?10:9)?1:0,hard:number===10||number===20};}
// 네 단계마다 새 규칙 하나, 17단계부터는 둘씩 섞습니다. 옛 저장(1판)은 처음 규칙 그대로입니다.
function missionRules(n,version=2){const r=version===1||n<5?'':n<9?'tide':n<13?'tangle':n<17?'tire':n===17?'tangle tire':n===18?'tide tangle':'tide tire';return{tide:r.includes('tide'),tangle:r.includes('tangle'),tire:r.includes('tire')};}
const tideEvery=n=>n<17?5:8,FLOOD_MS=20000;
// 빈칸은 늘 이어져 있어 블록으로 메울 수 있습니다.
function tideRow(n,rng){const pick=k=>Math.min(k-1,Math.max(0,Math.floor(rng()*k))),holes=n<=5?5:n<=7?4:n<17?3:5,at=pick(9-holes),row=[];for(let x=0;x<SIZE;x++)row.push(x>=at&&x<at+holes?0:1+pick(6));return row;}
function seeded(n){let a=n*7919+13;return()=>((a=(a*1664525+1013904223)>>>0)/4294967296);}
function opening(g){return g.missionVersion===2&&g.mission<=2;}
function seedMission(g,n){
 g.mission=n;g.phase='playing';g.missionCleared=0;g.missionCombo=0;g.missionRescued=0;g.board=Array.from({length:SIZE},()=>Array(SIZE).fill(0));
 if(opening(g)){const rows=n+1,filled=n+1;for(let y=SIZE-rows;y<SIZE;y++)for(let x=0;x<filled;x++)g.board[y][x]=1+(x+y)%6;g.pieces=[5,1,2];}
 else{for(let x=0;x<6;x++)g.board[7][x]=1+x%3;g.pieces=[1,5,6];}
 g.pieceTrash=[1,2,4];g.net=n>=3?[4,7]:null;
 // 새 규칙의 칸. 없으면 그 규칙은 쉽니다. 이름은 계정 기록이 받아들이는 것만 씁니다(personal-records.js).
 // spawn 밀물까지 남은 수, bag 다음에 밀려올 줄, from 강치와 함께 엉킨 칸, objects 무거운 타이어 자리
 delete g.spawn;delete g.bag;delete g.from;delete g.objects;
 const rule=missionRules(n,g.missionVersion);if(g.missionVersion===1||n<4)return;
 const rng=seeded(n),rows=n<9||n>17?1:n<17?2:3;
 for(let i=1;i<rows;i++){const at=Math.floor(rng()*3);for(let x=0;x<SIZE;x++)g.board[7-i][x]=x>=(at+5)%7&&x<(at+5)%7+2?0:1+(x+i)%4;}
 g.pieces=[[1,3,5],[2,5,1],[3,1,7],[5,2,3]][n%4].slice();
 if(rule.tide){g.spawn=tideEvery(n);g.bag=tideRow(n,rng);}
 if(rule.tangle){g.board[6][4]=g.board[6][4]||6;g.from=[4,6];}
 if(rule.tire){g.objects=[[1,7],[3,6],[2,7],[5,6]].slice(0,n===13?1:n<17?2:n===17?1:3).filter(([x,y])=>!(x===4)&&(g.board[y][x]=5));}
}
function newBlocks(rng=Math.random,n=1){const g={score:0,lines:0,moves:0,combo:0,cleared:0,remainingMs:BLOCK_TIME,endReason:null,over:false,seeded:true,missionVersion:2,hammers:0,rescued:0,clears:[]};seedMission(g,missionPlan(n).number);return g;}
function validateBlocks(g){
 if(g&&g.pieceTrash===undefined)g.pieceTrash=[1,2,4];
 if(g&&g.missionVersion===undefined){g.missionVersion=1;g.mission=1;g.phase='playing';g.missionCleared=0;g.missionCombo=0;g.missionRescued=0;g.net=null;g.hammers=0;g.rescued=0;g.clears=[];g.remainingMs=BLOCK_TIME;}
 if(!g||![1,2].includes(g.missionVersion)||!Array.isArray(g.pieceTrash)||g.pieceTrash.length!==3||g.pieceTrash.some(x=>!Number.isInteger(x)||x<1||x>6)||!Number.isFinite(g.remainingMs)||g.remainingMs<0||g.remainingMs>BLOCK_TIME||!validInt(g.mission,20)||g.mission<1||!['playing','mission-clear'].includes(g.phase)||!['hammers','rescued','missionCleared','missionCombo','missionRescued'].every(k=>validInt(g[k]))||g.hammers>3||!Array.isArray(g.clears)||g.clears.length>128||g.clears.some(n=>!validInt(n,20)||n<1))throw Error('청소 미션 기록을 확인해 주세요.');
 if(!Array.isArray(g.board)||g.board.length!==8||g.board.some(r=>!Array.isArray(r)||r.length!==8||r.some(x=>!validInt(x,6)))||!Array.isArray(g.pieces)||g.pieces.length!==3||g.pieces.some(x=>x!==null&&(!validInt(x,SHAPES.length-1)))||!['score','lines','moves','combo','cleared'].every(k=>validInt(g[k]))||typeof g.over!=='boolean')throw Error('블록 게임 기록을 확인해 주세요.');
 if(g.net!==null&&(!Array.isArray(g.net)||g.net.length!==2||g.net.some(x=>!validInt(x,7))||!g.board[g.net[1]][g.net[0]]))throw Error('강치 구조 위치를 확인해 주세요.');
 const spot=p=>Array.isArray(p)&&p.length===2&&p.every(x=>validInt(x,7))&&!!g.board[p[1]][p[0]];
 if(g.spawn!==undefined&&(!validInt(g.spawn,8)||g.spawn<1||!Array.isArray(g.bag)||g.bag.length!==SIZE||g.bag.some(x=>!validInt(x,6))))throw Error('밀물 기록을 확인해 주세요.');
 if(g.from!==undefined&&g.from!==null&&(!g.net||!spot(g.from)))throw Error('엉킨 그물 기록을 확인해 주세요.');
 if(g.objects!==undefined&&(!Array.isArray(g.objects)||g.objects.length>64||!g.objects.every(spot)))throw Error('무거운 타이어 기록을 확인해 주세요.');
 return g;
}
function fits(g,index,x,y){const id=g.pieces[index];if(!Number.isInteger(x)||!Number.isInteger(y)||id==null||!SHAPES[id])return false;return SHAPES[id].every(([dx,dy])=>x+dx>=0&&y+dy>=0&&x+dx<SIZE&&y+dy<SIZE&&!g.board[y+dy][x+dx]);}
function hint(g,index=null){
 let best=null,value=-1;const row=g.board.map(r=>r.filter(Boolean).length),col=Array.from({length:SIZE},(_,x)=>g.board.filter(r=>r[x]).length);
 for(let i=0;i<3;i++){if(index!==null&&i!==index)continue;for(let y=0;y<SIZE;y++)for(let x=0;x<SIZE;x++)if(fits(g,i,x,y)){
  // Show a useful continuation of the litter rows, rather than the first empty sea cell.
  const addRow=Array(SIZE).fill(0),addCol=Array(SIZE).fill(0);for(const[dx,dy]of SHAPES[g.pieces[i]]){addRow[y+dy]++;addCol[x+dx]++;}
  let score=0;for(let k=0;k<SIZE;k++){const r=row[k]+addRow[k],c=col[k]+addCol[k];score+=(r===SIZE?10000:0)+(c===SIZE?10000:0)+4*(r*r-row[k]*row[k])+c*c-col[k]*col[k];}
  if(score>value){best={i,x,y};value=score;}
 }}return best;
}
function openingTray(g){
 const pieces=g.mission===1?[0,1,0]:[5,1,0],trial={...g,board:g.board.map(r=>r.slice()),pieces:pieces.slice()};
 // Deal a complete playable tray. A badly crowded opening gets three singles, never a random dead draw.
 for(let i=0;i<3;i++){const h=hint(trial,i);if(!h)return[0,0,0];for(const[dx,dy]of SHAPES[pieces[i]])trial.board[h.y+dy][h.x+dx]=1;trial.pieces[i]=null;
  const rows=[],cols=[];for(let k=0;k<SIZE;k++){if(trial.board[k].every(Boolean))rows.push(k);if(trial.board.every(r=>r[k]))cols.push(k);}for(let y=0;y<SIZE;y++)for(let x=0;x<SIZE;x++)if(rows.includes(y)||cols.includes(x))trial.board[y][x]=0;
 }return pieces;
}
function checkMission(g){const p=missionPlan(g.mission,g.missionVersion);if(g.missionCleared>=p.target&&g.missionCombo>=p.combo&&g.missionRescued>=p.rescue&&g.clears.length<128){g.phase='mission-clear';g.clears.push(g.mission);g.over=false;g.endReason=null;return true;}return false;}
function rescue(g,cells){
 const freed=p=>!!p&&cells.some(([x,y])=>x===p[0]&&y===p[1]);if(!g.net)return false;
 if(g.from){const here=freed(g.net),beside=freed(g.from);if(!here&&!beside)return false;if(here&&!beside)g.net=g.from;g.from=null;if(!(here&&beside))return false;}
 else if(!freed(g.net))return false;
 g.net=null;g.rescued++;g.missionRescued++;g.hammers=Math.min(3,g.hammers+1);return true;
}
const heavyAt=(g,x,y)=>(g.objects||[]).findIndex(p=>p[0]===x&&p[1]===y);
function sweep(g){
 const rows=[],cols=[];for(let k=0;k<SIZE;k++){if(g.board[k].every(Boolean))rows.push(k);if(g.board.every(r=>r[k]))cols.push(k);}
 const cells=[];let loosened=0;
 for(let r=0;r<SIZE;r++)for(let c=0;c<SIZE;c++)if(rows.includes(r)||cols.includes(c)){const i=heavyAt(g,c,r);if(i>=0){g.objects.splice(i,1);loosened++;}else cells.push([c,r]);}
 const saved=rescue(g,cells);for(const[c,r]of cells)g.board[r][c]=0;
 g.cleared+=cells.length;g.missionCleared+=cells.length;return{cells,lines:rows.length+cols.length,rescued:saved,loosened};
}
// 밀물: 판 전체가 한 줄 올라가고 맨 아래에 예고한 줄이 들어옵니다. 맨 윗줄에 쓰레기가 있으면 넘쳐서 시간을 잃습니다.
function rise(g,rng){
 if(g.board[0].some(Boolean)){g.spawn=tideEvery(g.mission);g.remainingMs=Math.max(0,g.remainingMs-FLOOD_MS);if(!g.remainingMs){g.over=true;g.endReason='time';}return null;}
 g.board.shift();g.board.push(g.bag.slice());const up=p=>p&&[p[0],p[1]-1];g.net=up(g.net);if(g.from)g.from=up(g.from);if(g.objects)g.objects=g.objects.map(up);
 g.spawn=tideEvery(g.mission);g.bag=tideRow(g.mission,rng);return sweep(g);
}
function checkSpace(g){if(g.phase==='playing'&&!hint(g)&&!g.hammers){g.over=true;g.endReason='no-space';}}
function place(g,index,x,y,rng=Math.random){
 if(g.over||g.phase!=='playing'||!fits(g,index,x,y))return{ok:false,cells:[],lines:0,xp:0};
 const shape=SHAPES[g.pieces[index]];for(const[dx,dy]of shape)g.board[y+dy][x+dx]=g.pieceTrash[index];
 if(g.objects&&g.pieceTrash[index]===5)g.objects.push([x+shape[0][0],y+shape[0][1]]);g.pieces[index]=null;g.moves++;
 const {cells,lines,rescued:saved,loosened}=sweep(g);
 g.lines+=lines;g.combo=lines?g.combo+1:0;g.missionCombo=Math.max(g.missionCombo,g.combo);g.score+=SHAPES.length+lines*80+(lines>1?(lines-1)*60:0)+(lines?g.combo*10:0);
 if(g.pieces.every(p=>p===null)){const pool=g.mission<=2?[0,1,2,3,4,5]:g.mission<=5?[0,1,2,3,4,5,6,7]:null;g.pieces=opening(g)?openingTray(g):pool?Array.from({length:3},()=>pool[Math.min(pool.length-1,Math.max(0,Math.floor(rng()*pool.length)))]):choosePieces(rng);g.pieceTrash=Array.from({length:3},()=>1+Math.min(5,Math.max(0,Math.floor(rng()*6))));}
 let completed=checkMission(g),tide=null,flood=false;
 if(!completed&&g.spawn!==undefined&&--g.spawn<1){tide=rise(g,rng);flood=!tide;if(tide){g.lines+=tide.lines;g.score+=tide.lines*80;completed=checkMission(g);}}
 if(!completed&&!g.over)checkSpace(g);return{ok:true,cells,lines,rescued:saved||!!tide?.rescued,loosened,tide:!!tide,flood,completed,xp:Math.floor(g.score/10)};
}
function hammer(g,x,y){if(g.over||g.phase!=='playing'||!g.hammers||!validInt(x,7)||!validInt(y,7)||!g.board[y][x])return false;g.hammers--;const heavy=heavyAt(g,x,y);if(heavy>=0)g.objects.splice(heavy,1);rescue(g,[[x,y]]);g.board[y][x]=0;g.cleared++;g.missionCleared++;g.score+=10;checkMission(g);checkSpace(g);return true;}
function nextMission(g){if(g.over||g.phase!=='mission-clear'||g.remainingMs<=0)return false;seedMission(g,Math.min(20,g.mission+1));g.combo=0;return true;}
function blockTick(g,ms){if(g.over||g.phase!=='playing')return;checkSpace(g);if(g.over||!Number.isFinite(ms)||ms<=0)return;g.remainingMs=Math.max(0,g.remainingMs-ms);if(!g.remainingMs){g.over=true;g.endReason='time';}}
const RUN_WIDTH=900,RUN_HEIGHT=360,FLOOR=288,DOG_X=126;
// id가 있으면 id가 생김새이고, kind는 옛 저장 검사도 지나가는 이름입니다. 강치와 경비대는 장애물이 아니라 응원하는 친구입니다.
const BRANCH_Y=156,LEDGE_Y=100;
const OBSTACLES=[{kind:'flower',w:34,h:34},{kind:'shrimp',w:44,h:30},{kind:'gull',w:42,h:44},{kind:'gull',id:'branch',w:110,h:0,y:BRANCH_Y},{kind:'guard',id:'pile',w:36,h:68}];
const look=o=>o.id||o.kind,friend=o=>!o.id&&(o.kind==='seal'||o.kind==='guard');
const RUN_STAGES=[{name:'삼국사기 속 우산국 기록',theme:'chronicle'},{name:'안용복의 항해',theme:'voyage'},{name:'오늘의 독도',theme:'today'},{name:'노을빛 독도',theme:'sunset'},{name:'별빛 독도',theme:'night'}];
function runnerStage(score){const index=Math.floor(score/500),themeIndex=index<2?index:2+(index-2)%3;return{...RUN_STAGES[themeIndex],index,number:index+1,toward:score%500};}
// 세 라운드마다 몸 쓰는 법이 하나씩 늘고, 13라운드부터는 둘씩 섞입니다.
function roundRules(n){const mix=[['wind','raft'],['wind','fork'],['raft','fork']];return n<4?[]:n<7?['wind']:n<10?['raft']:n<13?['fork']:mix[(n-13)%3].slice();}
function roundPlan(round){const n=Math.max(1,Math.floor(round)),i=n-1;return{number:n,theme:runnerStage(i*500).theme,name:runnerStage(i*500).name,speed:Math.min(600,245+i*17),duration:n===1?14:n===2?17:20+Math.min(6,Math.floor(i/3)),gap:n===1?2.1:n<4?1.9:Math.max(.95,n<7?1.95-i*.06:1.9-i*.085),pairs:i>=3,kinds:n===1?[0,1]:n===2?[0,1,2,3]:roundRules(n).includes('wind')?[0,1,2,4]:[0,1,2,3,4],rules:roundRules(n)};}
// 바람은 라운드와 지난 시간만으로 정해져 따로 저장하지 않습니다. -1 앞바람, 1 뒷바람.
function windAt(round,t){if(!roundRules(round).includes('wind'))return 0;const at=Math.floor(Math.max(0,t)/4.5);return at%2?(Math.floor(at/2)+round)%2?1:-1:0;}
const windForce=w=>w<0?.72:w>0?1.3:1;
function newRunner(){return{round:1,roundElapsed:0,phase:'running',roundStartScore:0,roundStartStars:0,roundCleared:0,transition:null,bag:[],lastKind:null,hitKind:null,elapsed:0,distance:0,y:0,vy:0,speed:245,spawn:1.5,objects:[],stars:[],collected:0,passed:0,score:0,over:false,won:false,nextKind:0,easy:2};}
function validateRunner(g){
 if(g&&g.round===undefined){g.round=1;g.roundElapsed=0;g.phase='running';g.roundStartScore=g.score;g.roundStartStars=g.collected;g.roundCleared=g.round-1;g.transition=null;g.bag=[];g.lastKind=null;}
 if(!g||!['elapsed','distance','y','vy','speed','spawn','collected','passed','score','nextKind','roundElapsed','roundStartScore','roundStartStars','roundCleared'].every(k=>Number.isFinite(g[k])&&Math.abs(g[k])<1e9)||!validInt(g.round,1e7)||g.round<1||!['running','round-clear'].includes(g.phase)||!Array.isArray(g.bag)||g.bag.length>5||g.bag.some(i=>!validInt(i,4))||!Array.isArray(g.objects)||g.objects.length>20||!Array.isArray(g.stars)||g.stars.length>30||typeof g.over!=='boolean'||typeof g.won!=='boolean')throw Error('달리기 기록을 확인해 주세요.');
 if(g.transition&&(!['chronicle','voyage','today','sunset','night'].includes(g.transition.from)||!Number.isFinite(g.transition.progress)||g.transition.progress<0||g.transition.progress>1))throw Error('배경 전환을 확인해 주세요.');
 for(const o of g.objects)if(!o||!['flower','shrimp','gull','seal','guard'].includes(o.kind)||![o.x,o.w,o.h,o.y??0].every(Number.isFinite)||(o.id!==undefined&&!['branch','pile','gap','raft','ledge'].includes(o.id)))throw Error('달리기 캐릭터 기록을 확인해 주세요.');if(g.easy!==undefined&&!validInt(g.easy,2))throw Error('달리기 기록을 확인해 주세요.');for(const o of g.stars)if(![o.x,o.y].every(Number.isFinite))throw Error('달리기 별 기록을 확인해 주세요.');return g;
}
// 발밑 높이. 발판은 물결을 타고 오르내리고, 바다 위에는 디딜 곳이 없습니다(null).
function footing(g,reach=g.y){
 let best=g.objects.some(o=>o.id==='gap'&&DOG_X-16>o.x&&DOG_X+16<o.x+o.w)||reach<-12?null:0;
 for(const o of g.objects)if((o.id==='raft'||o.id==='ledge')&&DOG_X+16>o.x&&DOG_X-16<o.x+o.w){const top=deck(g,o);if(top<=reach+(o.id==='raft'?12:4)&&(best===null||top>best))best=top;}
 return best;
}
const deck=(g,o)=>o.id==='raft'?20+20*Math.sin(g.elapsed*2.4+(o.y||0)):o.y;
function grounded(g){const at=footing(g);return g.vy<=0&&at!==null&&Math.abs(g.y-at)<=6;}
function jump(g){if(g.over||g.phase!=='running'||!grounded(g))return false;g.vy=640;return true;}
function releaseJump(g){if(g.vy>300)g.vy=300;}
function nextRound(g){if(g.over||g.phase!=='round-clear')return false;const from=roundPlan(g.round).theme;g.round++;g.roundElapsed=0;g.roundStartScore=g.score;g.roundStartStars=g.collected;g.phase='running';g.speed=Math.min(620,Math.max(g.speed+8,roundPlan(g.round).speed));g.y=0;g.vy=0;g.spawn=1.5;g.objects=[];g.stars=[];g.bag=[];g.easy=0;g.transition={from,progress:0};return true;}
function spawnRunner(g,rng){
 const plan=roundPlan(g.round),v=Math.max(g.speed,plan.speed),x=RUN_WIDTH+30,add=(i,at,y=0)=>g.objects.push({...OBSTACLES[i],x:at,passed:false,...(y?{y}:{})}),
  star=(at,up)=>{if(g.stars.length<28)g.stars.push({x:at,y:FLOOR-up,got:false});},board=(id,at,w,y)=>g.objects.push({kind:'seal',id,x:at,w,h:0,y,passed:id!=='gap'});
 const branch=(at,w,lift=0)=>g.objects.push({...OBSTACLES[3],x:at-w/2,w,y:BRANCH_Y+lift,passed:false});
 const wind=windAt(g.round,g.roundElapsed+(x-DOG_X)/v),special=plan.rules.filter(r=>r!=='wind');let width=60;
 if(wind<0){const span=Math.max(78,v*(.34+Math.min(.04,g.round*.003))-32);add(0,x);add(0,x+span-34);star(x+span/2,125);width=span;g.lastKind='flower';}
 else if(wind>0){const span=Math.max(62,v*(.22+Math.min(.06,g.round*.005))-32);add(0,x);add(0,x+span-34);branch(x+span/2,Math.max(150,v*.5),8);star(x+span/2,72);width=span;g.lastKind='flower';}
 else if(special.length&&g.nextKind%2){
  if(special[(g.nextKind>>1)%special.length]==='raft'){const hop=v*Math.min(.48,.42+g.round*.004),w=v*Math.max(.3,.5-g.round*.013);board('gap',x,hop*2+w,0);board('raft',x+hop,w,Math.round(rng()*63)/10);star(x+hop+w/2,92);width=hop*2+w;}
  // 위쪽 벼랑길은 별이 많은 대신 끊긴 곳과 걸리는 것이 있고, 아래쪽 바닷길은 짧은 뜀으로 지나갑니다.
  else{const w=v*.95,gap=v*Math.min(.42,.26+g.round*.008),next=x+w+gap;board('ledge',x,w,LEDGE_Y);board('ledge',next,w,LEDGE_Y);for(const k of[.25,.5,.75])star(x+w*k,LEDGE_Y+30);add(0,next+w*.5,LEDGE_Y);star(next+w*.25,LEDGE_Y+30);star(next+w*.5+17,LEDGE_Y+78);star(next+w*.85,LEDGE_Y+30);add(0,x+w*.72);add(0,next+w+v*.5);star(next+w*.6,30);width=w*2+gap+v*.5;}
 }else{
  if(!g.bag.length){g.bag=plan.kinds.slice();for(let i=g.bag.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[g.bag[i],g.bag[j]]=[g.bag[j],g.bag[i]];}if(look(OBSTACLES[g.bag[0]])===g.lastKind&&g.bag.length>1)[g.bag[0],g.bag[1]]=[g.bag[1],g.bag[0]];}
  const spec=OBSTACLES[g.bag.shift()];g.lastKind=look(spec);
  if(spec.id==='branch'){branch(x+17,Math.max(120,v*.46));if(g.round>2||rng()<.7)add(0,x);star(x+17,72);}
  else{
   add(OBSTACLES.indexOf(spec),x);const pair=plan.pairs&&spec.h<=44&&rng()<Math.min(.4,.12+g.round*.012);if(pair){add(OBSTACLES.indexOf(spec),x+spec.w+27);width+=spec.w+27;}
   const stars=rng()<.45?2:1,high=spec.h>=60||rng()<.48;for(let i=0;i<stars;i++)star(x+spec.w/2+i*48,high?125:72);
  }
 }
 // 길가의 강치와 경비대가 응원하며 별을 하나 줍니다. 경비대는 오늘의 독도(3라운드)부터 나옵니다.
 if(g.nextKind%5===2){const at=x+width+v*.3;g.objects.push({kind:g.nextKind%2&&g.round>2?'guard':'seal',x:at,w:54,h:0,passed:true});star(at+27,34);}
 g.spawn=plan.gap+rng()*.5+(width-60)/v;g.nextKind++;
}
function runnerStep(g,dt,rng=Math.random){
 if(g.over||g.phase!=='running'||!Number.isFinite(dt)||dt<=0)return[];dt=Math.min(.05,dt);const events=[],plan=roundPlan(g.round);g.elapsed+=dt;g.roundElapsed+=dt;g.speed=Math.min(620,Math.max(g.speed,plan.speed+g.roundElapsed*1.3));
 const before=g.y,held=grounded(g),move=g.speed*dt*(held&&g.vy<=0?1:windForce(windAt(g.round,g.roundElapsed)));g.distance+=move;g.y+=g.vy*dt;g.vy-=1580*dt;
 if(g.transition){g.transition.progress=Math.min(1,g.transition.progress+dt/1.2);if(g.transition.progress===1)g.transition=null;}
 g.spawn-=dt;if(g.spawn<=0&&g.roundElapsed<plan.duration-3.4)spawnRunner(g,rng);
 for(const o of g.objects)o.x-=move;
 const floor=footing(g,Math.max(before,g.y));if(floor!==null&&g.vy<=0&&(g.y<=floor||held&&g.y-floor<12)){g.y=floor;g.vy=0;}
 if(g.y<-34){g.over=true;g.hitKind='water';events.push('hit');}
 const dog={x:DOG_X-23,y:FLOOR-g.y-46,w:46,h:40};
 for(const o of g.objects){if(!o.passed&&o.x+o.w<DOG_X-30){o.passed=true;g.passed++;events.push('pass');}if(g.over||friend(o)||['gap','raft','ledge'].includes(o.id)||!(dog.x+dog.w>o.x+7&&dog.x<o.x+o.w-7))continue;
  const base=FLOOR-(o.y||0);if(o.id==='branch'?dog.y<base:dog.y+dog.h>base-o.h+9&&dog.y<base-4){if(g.easy>0){g.easy--;o.got=true;events.push('bump');continue;}g.over=true;g.hitKind=look(o);events.push('hit');}}
 for(const s of g.stars){s.x-=move;if(!s.got&&Math.abs(s.x-DOG_X)<31&&Math.abs(s.y-(FLOOR-g.y-24))<30){s.got=true;g.collected++;events.push('star');}}
 for(const o of g.objects)if(friend(o)&&o.x<DOG_X+40&&o.x+move>=DOG_X+40)events.push('cheer');
 g.objects=g.objects.filter(o=>o.x+o.w>-30&&!o.got);g.stars=g.stars.filter(s=>s.x>-30&&!s.got);g.score=Math.floor(g.distance/22)+g.collected*20+g.passed*15;
 if(!g.over&&g.roundElapsed>=plan.duration&&g.objects.every(o=>o.passed)){g.phase='round-clear';g.roundCleared=g.round;events.push('round');}
 return events;
}
// 달리기 처음 세 판은 연습입니다. 도전권을 쓰지 않습니다. 이미 달려 본 기록이 있으면 연습은 끝난 것으로 봅니다.
const PRACTICE=3;
function practiceLeft(s){return Math.max(0,PRACTICE-(s.started??(s.best.runner>0||s.best.rounds>0?PRACTICE:0)));}
function begin(s,kind,now=Date.now(),rng=Math.random){roll(s,now);if(!['blocks','runner'].includes(kind))throw Error('게임 종류를 확인해 주세요.');if(s.active)return{ok:false,reason:'active',active:s.active};const practice=kind==='runner'&&practiceLeft(s)>0;if(!practice&&!tickets(s))return{ok:false,reason:'tickets'};if(practice)s.started=PRACTICE-practiceLeft(s)+1;else s.used++;s.sequence++;s.active={id:s.day+'-'+s.sequence,kind,awarded:0,creditedClears:0,revision:0,game:kind==='blocks'?newBlocks(rng,Math.min(20,s.growth.cleanup+1)):newRunner()};return{ok:true,active:s.active,practice};}
function checkpoint(s,id,game,expectedRevision){if(!s.active||s.active.id!==id)return{ok:false,opened:[]};const a=s.active;if(a.revision===undefined)a.revision=0;if(expectedRevision!==undefined&&expectedRevision!==a.revision)return{ok:false,opened:[],conflict:true,revision:a.revision};if(!validInt(a.revision,Number.MAX_SAFE_INTEGER-2))throw Error('게임 저장 순서를 확인해 주세요.');if(a.kind==='blocks')validateBlocks(game);else validateRunner(game);if((a.kind==='blocks'&&(game.moves<a.game.moves||game.clears.length<a.creditedClears||game.score<a.game.score))||(a.kind==='runner'&&(game.elapsed<a.game.elapsed||game.score<a.game.score)))return{ok:true,opened:[],stale:true,revision:a.revision};if(a.kind==='blocks')game.remainingMs=Math.min(game.remainingMs,a.game.remainingMs);const before=unlocked(s).map(g=>g.id);if(a.kind==='blocks'){for(const n of game.clears.slice(a.creditedClears)){creditClear(s,n);s.growth.cleanup=Math.max(s.growth.cleanup,n);}a.creditedClears=Math.max(a.creditedClears,game.clears.length);}else{if(game.roundCleared-a.creditedClears>1000)throw Error('라운드 완료 기록을 확인해 주세요.');s.growth.runnerScore=Math.min(1e9,s.growth.runnerScore+Math.max(0,game.score-a.game.score));for(let n=a.creditedClears+1;n<=game.roundCleared;n++)creditClear(s,n);a.creditedClears=Math.max(a.creditedClears,game.roundCleared);}const milestones=openGifts(s,before);a.game=clone(game);const earned=Math.floor(game.score/10);const opened=award(s,Math.max(0,earned-a.awarded));a.awarded=Math.max(a.awarded,earned);s.best[a.kind]=Math.max(s.best[a.kind],game.score);if(a.kind==='runner')s.best.rounds=Math.max(s.best.rounds,game.round);a.revision++;return{ok:true,opened:[...milestones,...opened],revision:a.revision};}
function finish(s,id,game,expectedRevision){if(!s.active||s.active.id!==id)return{ok:false,opened:[]};const result=checkpoint(s,id,game,expectedRevision);if(!result.ok||result.stale)return{...result,ok:false};s.active=null;return result;}
function nextGift(s){const order=['flag','flower','dog','guard','tree','shrimp','gull','seal','star'];return order.map(id=>GIFTS.find(g=>g.id===id)).find(g=>!giftOpen(s,g))||null;}
// 어드벤처 카드의 "나의 기록" 줄. 각 놀이가 이 기기에 남긴 기록을 읽기만 한다.
// read(key)는 저장된 값을 돌려주거나 없으면 null. 기록이 없으면 그 놀이는 null(줄을 숨긴다).
function playGrowth(read){
 const int=(v,max)=>typeof v==='number'&&isFinite(v)&&v>=1?Math.min(Math.floor(v),max):0,num=n=>String(n).replace(/\B(?=(\d{3})+(?!\d))/g,','),obj=v=>v&&typeof v==='object'&&!Array.isArray(v)?v:null;
 const out={rhythm:null,fishing:null,gangchi:null,tycoon:null,jari:null,night:null,expedition:null,survival:null};let v;
 if((v=obj(read('dk-rhythm-best-v2')))){let done=0,top=0,ext=0;for(const song of Object.values(v)){if(!obj(song))continue;for(const lv of ['easy','normal','extreme']){const r=obj(song[lv]);if(!r||!int(r.score,2000))continue;done++;if(lv==='extreme')ext=Math.max(ext,int(r.score,2000));else top=Math.max(top,int(r.score,1000));}}
  done=Math.min(done,9);if(done)out.rhythm={text:'나의 기록 · 9개 중 '+done+'개 달성 · '+(ext?'극한 최고 '+num(ext)+'점':'최고 '+num(top)+'점'),value:done,max:9};}
 if((v=obj(read('dk-fish-dex')))){const kinds=Math.min(Object.values(v).filter(n=>int(n,1e6)).length,17);if(kinds)out.fishing={text:'나의 기록 · 도감 '+kinds+'/17종',value:kinds,max:17};}
 if((v=obj(read('dokdo106.v1')))){const best=int(v.best,1e9),stage=int(obj(v.counts)&&v.counts.bestStage,9999),cards=Array.isArray(v.cards)?Math.min(new Set(v.cards.filter(c=>typeof c==='string')).size,20):0;
  if(best||stage||cards)out.gangchi={text:'나의 기록 · '+(stage?'최고 '+stage+'스테이지 · ':'')+num(best)+'점 · 도감 '+cards+'/20장',value:cards,max:20};}
 if((v=obj(read('dokdo.paw.island.1')))){const lv=Array.isArray(v.lv)&&v.lv.length===7?v.lv:[],bag=Array.isArray(v.bag)?v.bag:[];
  const steps=Math.max(0,Math.min(19,lv.reduce((a,n)=>a+int(n,3),0)-2)),trash=Math.min(100,bag.reduce((a,n)=>a+int(n,1e6),0)),mail=int(v.quiz,5),best=int(v.best,1e7);
  const job=obj(v.v)&&(int(v.v.rank,5)||v.v.told>=0)?['새내기 대원','분리배출 반장','바다 반장','쉼터 반장','마을 청년','독도 이장'][int(v.v.rank,5)]+' · ':'';
  if(steps||trash||mail||best)out.tycoon={text:'나의 기록 · '+job+'시설 '+steps+'/19단계 · 쓰레기 '+trash+'/100개 · 편지 '+mail+'/5통'+(best?' · 정화 완료 '+Math.floor(best/60)+':'+String(best%60).padStart(2,'0'):''),value:steps,max:19};}
 if((v=obj(read('dk-jaridom-v1')))){const best=int(v.best,300),sea=int(v.sea,5),wins=int(v.wins,9999);if(best)out.jari={text:'나의 기록 · 최고 '+best+'마리 · 바다 '+Math.max(1,sea)+'/5'+(wins?' · 완주 '+wins+'번':''),value:best,max:300};}
 if((v=obj(read('dk-night-v1')))){const ends=Array.isArray(v.ends)?Math.min(5,new Set(v.ends).size):0,bits=Array.isArray(v.pieces)?Math.min(8,new Set(v.pieces).size):0;if(ends)out.night={text:'나의 기록 · 결말 '+ends+'/5 · 기억 조각 '+bits+'/8',value:ends+bits,max:13};}
 if((v=obj(read('dokdo-expedition-v1')))){const stage=int(v.stage,10),done=Math.min(4,stage-1),trips=int(v.trips,99999),best=int(v.best,10);if(stage&&trips)out.expedition={text:'나의 기록 · '+(done?done+'단계 완료':'1단계 도전 중')+' · 탐험 '+num(trips)+'번 · 가장 멀리 '+best+'걸음',value:done,max:Math.max(3,done)};}
 if((v=obj(read('dokdo-survival-v2')))){const plays=int(v.plays,99999),wins=int(v.wins,99999),best=int(v.best,10),fast=int(v.fast,10),stars=int(v.stars,3);if(plays)out.survival={text:'나의 기록 · '+(wins?'탈출 '+wins+'번 · 가장 빨리 '+fast+'일 · 별 '+stars+'/3':'도전 '+plays+'번 · 가장 오래 '+best+'일'),value:stars,max:3};}
 return out;
}
const DAILY_ORDER=['survival','blocks','fishing','expedition','runner','tycoon','jari','typing','night','gangchi','rhythm'];
const todayGame=(now=Date.now())=>DAILY_ORDER[Math.floor((now+9*3600000)/86400000)%DAILY_ORDER.length];
// 이어 하기: 보관한 판 → 아직 다 채우지 않은 기록 → 다 채운 기록. 셋까지.
function resumeGames(growth,s){
 const list=[];if(s?.active)list.push({id:s.active.kind,saved:true,text:''});
 const rest=Object.entries(growth).filter(([,g])=>g).map(([id,g])=>({id,text:g.text.replace('나의 기록 · ',''),part:g.value/g.max}));
 if(s?.best.blocks&&s.growth.cleanup)rest.push({id:'blocks',n:s.growth.cleanup,text:s.growth.cleanup+'단계까지 깼어요',part:s.growth.cleanup/20});
 if(s?.best.rounds)rest.push({id:'runner',n:s.best.rounds,text:s.best.rounds+'라운드까지 달렸어요',part:Math.min(1,s.best.rounds/20)});
 rest.sort((a,b)=>(a.part>=1)-(b.part>=1)||b.part-a.part);
 for(const r of rest)if(list.length<3&&!list.some(x=>x.id===r.id))list.push({id:r.id,saved:false,text:r.text,n:r.n});return list;
}
return{playGrowth,todayGame,resumeGames,DAILY_ORDER,KEY,SIZE,TRASH,SHAPES,GIFTS,THRESHOLDS,day,level,islandLevel,islandComplete,gardenPlan,population,giftOpen,BLOCK_TIME,missionPlan,missionRules,tideEvery,FLOOD_MS,practiceLeft,heavyAt,roundRules,windAt,footing,deck,look,friend,hammer,nextMission,fresh,validate,roll,tickets,unlocked,equip,earnTicket,rewardLearning,adoptLearning,begin,checkpoint,finish,nextGift,clone,newBlocks,validateBlocks,fits,hint,place,blockTick,newRunner,validateRunner,jump,releaseJump,nextRound,roundPlan,spawnRunner,runnerStep,RUN_WIDTH,RUN_HEIGHT,FLOOR,DOG_X,OBSTACLES,RUN_STAGES,runnerStage};
});
