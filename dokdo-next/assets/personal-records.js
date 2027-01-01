/* Private progress only. Auth sessions and cloud ownership never enter school/game states. Saving and restoring live in record-sync.js. */
(function(r,f){const a=f(typeof module==='object'&&module.exports?require('./app-model.js'):r.DokdoAppModel,typeof module==='object'&&module.exports?require('./games-core.js'):r.DokdoGames);if(typeof module==='object'&&module.exports)module.exports=a;else r.DokdoRecords=a;})(typeof globalThis!=='undefined'?globalThis:this,function(M,G){
'use strict';
const BACKUP='dokdo-private-restore-backup-v1',LIMIT=2000000;
const scalar=x=>x===null||['string','number','boolean'].includes(typeof x);
const keys=new Set(('name nick flag school schoolCat introDay introOff grade xp streak gcHit gcSummons run best started passed badgesEver recent recentG lastDay schemaVersion seenLevel topReported shelter sheltered seaDensity m visual scene gangchiVisits weekly learningProfile '+
'lv att cor seen earned lightBest courseFirstDay courseIndependentDays courseLearned courseRewardDay due lastAdvancedDay lastAnsweredAt pilotIndependentDays '+
'version unlocks at species birdVisit remainingMs event birdsEnabled reduceMotion language geometry birdFlock journey legacy inviteRemainder importedFrom '+
'order beaconSlots timeSec id seat key correct eligible credits history since partial ageBand easy stage readingMax practiceStage completed placement answers total track min max streak used unitPlan skipped unit course lap2 climb step right asked doneAt sent '+
'revision day bonus answered credited equipped growth cleared cleanup seals quizFlowers runnerScore gardenVersion gardenLegacy active sequence blocks runner rounds kind awarded creditedClears game '+
'score lines moves combo endReason over seeded missionVersion hammers rescued clears mission phase missionCleared missionCombo missionRescued board pieces pieceTrash net '+
'round roundElapsed roundStartScore roundStartStars roundCleared transition bag lastKind hitKind elapsed distance y vy speed spawn objects stars collected showed passed won nextKind from progress x w h got').split(/\s+/));
const maps={lap2:/^(early|primary|upper):(1[0-2]|[1-9])$/,stars:/^(early|primary|upper):[1-4]$/,m:/^[1-9][0-9]*$/,beaconSlots:/^[1-9][0-9]*$/,credits:/^\d{4}-\d{2}-\d{2}:([1-9][0-9]*|dk-[a-z0-9-]{1,80})$/,unlocks:/^(stage-[1-4]|ecology-1)$/,completed:/^(1|2|3|4|(early|primary|upper|middle|high|adult):(1[0-2]|[1-9]))$/};
function project(value,parent='',depth=0){
 if(depth>30)throw Error('RECORD_INVALID');
 if(scalar(value)){if(typeof value==='number'&&!Number.isFinite(value))throw Error('RECORD_INVALID');return value;}
 if(Array.isArray(value))return value.map(x=>project(x,'',depth+1));
 if(!value||typeof value!=='object')throw Error('RECORD_INVALID');
 const out={};for(const[k,v]of Object.entries(value))if(k!=='__proto__'&&k!=='prototype'&&k!=='constructor'&&(maps[parent]?maps[parent].test(k):keys.has(k)))out[k]=project(v,k,depth+1);return out;
}
function canonical(value){if(Array.isArray(value))return value.map(canonical);if(value&&typeof value==='object')return Object.fromEntries(Object.keys(value).sort().map(k=>[k,canonical(value[k])]));return value;}
function encode(value){return JSON.stringify(canonical(value));}
function validate(snapshot){
 if(!snapshot||snapshot.version!==1||!('school'in snapshot)||!('game'in snapshot))throw Error('RECORD_INVALID');
 const clean={version:1,school:snapshot.school===null?null:project(snapshot.school),game:snapshot.game===null?null:project(snapshot.game)};
 if(clean.school){M.validate(clean.school);if(!clean.school.visual||!clean.school.weekly)throw Error('RECORD_INVALID');}
 if(clean.game)G.validate(clean.game);
 if(new TextEncoder().encode(encode(clean)).length>LIMIT)throw Error('RECORD_TOO_LARGE');return clean;
}
function capture(storage){const schoolRaw=storage.getItem(M.KEY),gameRaw=storage.getItem(G.KEY);return{schoolRaw,gameRaw,snapshot:validate({version:1,school:schoolRaw===null?null:JSON.parse(schoolRaw),game:gameRaw===null?null:JSON.parse(gameRaw)})};}
function summary(snapshot){const s=validate(snapshot),school=s.school||M.fresh(),game=s.game||G.fresh(),a=M.summary(school),next=G.nextGift(game);return{name:a.name,questions:a.questions,correct:a.correct,streak:a.streak,learningXP:a.xp,unit:school.learningProfile?.course?.unit||1,island:G.islandLevel(game),seals:game.growth.seals,blocks:game.best.blocks,runner:game.best.runner,rounds:game.best.rounds,nextGift:next?.name||'',complete:G.islandComplete(game)};}
return{BACKUP,LIMIT,project,encode,validate,capture,summary};
});
