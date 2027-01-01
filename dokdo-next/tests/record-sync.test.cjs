/* 지어낸 계정과 메모리 저장소만 씁니다. 네트워크와 운영 서버에는 접속하지 않습니다. */
const test=require('node:test'),a=require('node:assert/strict');
const M=require('../assets/app-model.js'),G=require('../assets/games-core.js'),R=require('../assets/personal-records.js'),S=require('../assets/record-sync.js');
let NOW=Date.UTC(2026,11,25,3),SKEW=0;const DAY=86400000; // SKEW: 시계가 앞선 기기를 흉내 낼 때 서버 시각만 뒤로 둡니다.
const locks=()=>{const tails=new Map();const held=new Set();return{held,request(name,options,run){if(typeof options==='function')run=options;else if(options.ifAvailable&&held.has(name))return Promise.resolve().then(()=>run(null));const next=(tails.get(name)||Promise.resolve()).then(()=>run({name}));tails.set(name,next.catch(()=>{}));return next;}};};
function server(){const rows=new Map(),log=[];return{rows,log,as:(uid,hooks={})=>async()=>uid&&({uid,
 async revision(){log.push('revision');return rows.get(uid)?.revision??null;},
 async read(){log.push('read');if(hooks.read)await hooks.read();const r=rows.get(uid);return r?JSON.parse(JSON.stringify(r)):null;},
 async save(expected,snapshot){log.push('save');if(hooks.save)await hooks.save();const r=rows.get(uid);if((r?.revision||0)!==expected)throw Error('CLOUD_CONFLICT');const row={revision:expected+1,updated_at:new Date(NOW-SKEW).toISOString(),snapshot:JSON.parse(JSON.stringify(snapshot))};rows.set(uid,row);return row;}})};}
function device(o={}){const storage=o.storage||new M.MemoryStorage(),lock=locks(),d={storage,lock,idle:true,child:false};
 d.login=(cloud)=>S.createSync({storage,locks:o.noLocks?null:lock,cloud,now:()=>NOW,idle:()=>d.idle,isChild:()=>d.child});
 d.school=()=>JSON.parse(storage.getItem(M.KEY)||'null');d.game=()=>JSON.parse(storage.getItem(G.KEY)||'null');
 d.learn=(id,correct=true)=>{const raw=storage.getItem(M.KEY),s=raw?M.ensure(JSON.parse(raw),NOW):M.fresh(NOW);if(!s.learningProfile)M.selectProfile(s,'20+',false,NOW);M.answer(s,M.Course.getQuestion(id),correct,{now:NOW});storage.setItem(M.KEY,JSON.stringify(s));};
 d.play=(xp,change=()=>{})=>{const raw=storage.getItem(G.KEY),g=raw?G.roll(G.validate(JSON.parse(raw)),NOW):G.fresh(NOW);g.xp+=xp;change(g);storage.setItem(G.KEY,JSON.stringify(g));};
 d.name=n=>{const s=d.school()||M.fresh(NOW);s.name=n;storage.setItem(M.KEY,JSON.stringify(s));};
 d.view=()=>R.capture(storage).snapshot;return d;}
const aside=d=>S.readAside(d.storage);

test('A new device receives the account record by itself, without a question',async()=>{
 const sv=server(),one=device(),two=device();one.name('가람');one.learn(920001);one.play(40);
 a.equal((await one.login(sv.as('A')).sync()).status,'ask');a.equal(sv.rows.size,0);
 a.equal((await one.login(sv.as('A')).sync('mine')).status,'saved');
 const r=await two.login(sv.as('A')).sync();a.equal(r.status,'saved');a.equal(r.wrote,true);a.deepEqual(two.view(),one.view());a.equal(aside(two).length,0);
});
test('Once linked, later progress travels both ways without any button',async()=>{
 const sv=server(),one=device(),two=device();one.learn(920001);const s1=one.login(sv.as('A')),s2=two.login(sv.as('A'));await s1.sync('mine');await s2.sync();
 two.learn(920005);two.play(30);a.equal(s2.changed(),true);await s2.sync();const r=await s1.sync();a.equal(r.wrote,true);a.equal(one.school().m['920005'].cor,1);a.equal(one.game().xp,30);
 const saves=sv.log.filter(x=>x==='save').length;await s1.sync();await s2.sync();a.equal(sv.log.filter(x=>x==='save').length,saves,'변한 것이 없으면 저장하지 않는다');
});
test('Progress made on two devices at once is combined and neither side shrinks',async()=>{
 const sv=server(),one=device(),two=device();one.learn(920001);const s1=one.login(sv.as('A')),s2=two.login(sv.as('A'));await s1.sync('mine');await s2.sync();
 one.learn(920005);one.learn(920009);one.play(50,g=>{g.best.runner=9;});two.learn(920013);two.play(20,g=>{g.best.blocks=7;});await s1.sync();await s2.sync();await s1.sync();
 a.deepEqual(one.view(),two.view());a.deepEqual(Object.keys(one.school().m).filter(k=>one.school().m[k].cor).sort(),['920001','920005','920009','920013']);
 a.equal(one.game().xp,50);a.equal(one.game().best.runner,9);a.equal(one.game().best.blocks,7);
});
test('A record of unknown owner is never put into the account until its owner says so',async()=>{
 const sv=server(),pc=device();pc.name('누군가');pc.learn(920001);const s=pc.login(sv.as('A')),before=pc.storage.getItem(M.KEY);
 for(let i=0;i<3;i++)a.equal((await s.sync()).status,'ask');a.equal(sv.rows.size,0);a.equal(pc.storage.getItem(M.KEY),before);a.equal(S.readLink(pc.storage),null);
});
test('Answering "not mine" keeps the other record aside, and signing out puts it back untouched',async()=>{
 const sv=server(),home=device(),pc=device();home.name('가람');home.learn(920001);await home.login(sv.as('A')).sync('mine');
 pc.name('누군가');pc.learn(920005);pc.play(70);const school=pc.storage.getItem(M.KEY),game=pc.storage.getItem(G.KEY),s=pc.login(sv.as('A'));
 a.equal((await s.sync('other')).status,'saved');a.equal(pc.school().name,'가람');a.equal(pc.school().m['920005'],undefined);a.equal(aside(pc)[0].schoolRaw,school);
 pc.learn(920009);await s.sync();a.deepEqual(await s.release('A'),{back:true,saved:true});
 a.equal(pc.storage.getItem(M.KEY),school);a.equal(pc.storage.getItem(G.KEY),game);a.equal(S.readLink(pc.storage),null);a.equal(aside(pc).length,0);
 a.deepEqual(Object.keys(sv.rows.get('A').snapshot.school.m).filter(k=>sv.rows.get('A').snapshot.school.m[k].cor).sort(),['920001','920009']);
});
test('Unsaved progress on a borrowed device is kept for its owner when they sign out offline',async()=>{
 const sv=server(),pc=device();pc.learn(920001);const s=pc.login(sv.as('A'));await s.sync('other');pc.learn(920005);
 a.deepEqual(await s.release('A'),{back:true,saved:false});a.deepEqual(aside(pc).map(e=>e.uid),['A']);a.ok(pc.school().m['920001'].cor);
 a.equal((await pc.login(sv.as('A')).sync('other')).status,'saved');a.equal(sv.rows.get('A').snapshot.school.m['920005'].cor,1);a.equal(sv.rows.get('A').snapshot.school.m['920001'],undefined);a.deepEqual(aside(pc).map(e=>e.uid),[null]);
});
test('The next student on the same computer gets only their own record',async()=>{
 const sv=server(),pc=device(),b=device();b.name('나래');b.learn(920005);await b.login(sv.as('B')).sync('mine');
 pc.name('가람');pc.learn(920001);const s=pc.login(sv.as('A'));await s.sync('mine');await s.release('A');
 const r=await pc.login(sv.as('B')).sync();a.equal(r.status,'saved');a.equal(pc.school().name,'나래');a.equal(pc.school().m['920001'],undefined);
 a.equal(sv.rows.get('B').snapshot.school.m['920001'],undefined);a.equal(sv.rows.get('A').snapshot.school.m['920005'],undefined);
});
test('If an account changes without signing out, unsaved progress waits for its owner',async()=>{
 const sv=server(),pc=device();pc.learn(920001);await pc.login(sv.as('A')).sync('mine');pc.learn(920005);
 a.equal((await pc.login(sv.as('B')).sync()).status,'saved');a.equal(pc.school(),null);a.equal(sv.rows.has('B'),false);a.deepEqual(aside(pc).map(e=>e.link.uid),['A']);
 await pc.login(sv.as('A')).sync();a.equal(pc.school().m['920005'].cor,1);a.equal(sv.rows.get('A').snapshot.school.m['920005'].cor,1);a.equal(aside(pc).length,0);
});
test('Play by someone else after signing out is not claimed by the next sign-in',async()=>{
 const sv=server(),pc=device();pc.learn(920001);const s=pc.login(sv.as('A'));await s.sync('mine');await s.release('A');
 a.equal((await pc.login(sv.as('A')).sync()).status,'saved','바뀐 것이 없으면 묻지 않고 이어진다');await pc.login(sv.as('A')).release('A');
 pc.learn(920005);a.equal((await pc.login(sv.as('A')).sync()).status,'ask');a.equal(sv.rows.get('A').snapshot.school.m['920005'],undefined);
});
test('A device set to under 14 never sends or receives a record',async()=>{const sv=server(),pc=device();pc.child=true;pc.learn(920001);a.equal((await pc.login(sv.as('A')).sync('mine')).status,'child');a.deepEqual(sv.log,[]);});
test('Signed-out visitors and browsers without locks send nothing',async()=>{const sv=server(),pc=device();pc.learn(920001);a.equal((await pc.login(sv.as(null)).sync()).status,'signed-out');const old=device({noLocks:true});a.equal((await old.login(sv.as('A')).sync('mine')).status,'unsupported');a.deepEqual(sv.log,[]);});
test('During a lesson the device record is not replaced; it follows when the learner is free',async()=>{
 const sv=server(),one=device(),two=device();one.learn(920001);const s1=one.login(sv.as('A')),s2=two.login(sv.as('A'));await s1.sync('mine');await s2.sync();one.learn(920005);await s1.sync();
 two.idle=false;const raw=two.storage.getItem(M.KEY);a.equal((await s2.sync()).status,'waiting');a.equal(two.storage.getItem(M.KEY),raw);two.idle=true;a.equal((await s2.sync()).status,'saved');a.equal(two.school().m['920005'].cor,1);
});
test('Answers given while a save is on its way are not lost',async()=>{
 const sv=server(),pc=device();pc.learn(920001);let hook=()=>pc.learn(920005);const s=pc.login(sv.as('A',{save:async()=>{const h=hook;hook=()=>{};h();}}));await s.sync('mine');
 a.equal(pc.school().m['920005'].cor,1);a.equal(s.changed(),true);await s.sync();a.equal(sv.rows.get('A').snapshot.school.m['920005'].cor,1);
});
test('Two devices saving at the same moment both end up in the account',async()=>{
 const sv=server(),one=device(),two=device();one.learn(920001);const s1=one.login(sv.as('A'));await s1.sync('mine');let raced=false;
 const s2=two.login(sv.as('A',{save:async()=>{if(!raced){raced=true;one.learn(920005);await s1.sync();}}}));await s2.sync();two.learn(920009);a.equal((await s2.sync()).status,'saved');a.equal(raced,true);
 const m=sv.rows.get('A').snapshot.school.m;for(const id of ['920001','920005','920009'])a.equal(m[id].cor,1);
});
test('A failed connection changes nothing and reports it',async()=>{
 const sv=server(),pc=device();pc.learn(920001);const raw=pc.storage.getItem(M.KEY);for(const hooks of [{read:async()=>{throw Error('PRIVATE_TOKEN');}},{save:async()=>{throw Error('PRIVATE_TOKEN');}}]){const r=await pc.login(sv.as('A',hooks)).sync('mine');a.deepEqual(r,{status:'error'});a.equal(pc.storage.getItem(M.KEY),raw);a.equal(sv.rows.size,0);}
});
test('If the device cannot be written, both originals come back',async()=>{
 const sv=server(),one=device();one.learn(920001);one.play(30);await one.login(sv.as('A')).sync('mine');
 const storage=new M.MemoryStorage(),set=storage.setItem.bind(storage);let fail=true;storage.setItem=(k,v)=>{if(fail&&k===G.KEY)throw Error('quota');set(k,v);};const two=device({storage});
 a.equal((await two.login(sv.as('A')).sync()).status,'error');a.equal(two.school(),null);a.equal(two.game(),null);a.equal(S.readLink(storage),null);fail=false;a.equal((await two.login(sv.as('A')).sync()).status,'saved');a.equal(two.game().xp,30);
});
test('A window closed in the middle of a swap never labels one person’s record as another’s',async()=>{
 const sv=server(),b=device();b.name('나래');b.learn(920005);await b.login(sv.as('B')).sync('mine');
 for(const key of [M.KEY,G.KEY,S.LINK]){
  const storage=new M.MemoryStorage(),pc=device({storage});pc.name('가람');pc.learn(920001);await pc.login(sv.as('A'+key)).sync('mine');pc.learn(920009);const before=[M.KEY,G.KEY,S.LINK].map(k=>storage.getItem(k));
  const set=storage.setItem.bind(storage);let broken=true;storage.setItem=(k,v)=>{if(broken&&k===key&&JSON.parse(v).uid!=='A'+key){broken=false;throw Error('stopped');}set(k,v);};
  const r=await pc.login(sv.as('B')).sync();if(r.status==='error')a.deepEqual([M.KEY,G.KEY,S.LINK].map(k=>storage.getItem(k)),before,key);
  await pc.login(sv.as('B')).sync();a.equal(sv.rows.get('B').snapshot.school.m['920001'],undefined);a.equal(pc.school().name,'나래');
  await pc.login(sv.as('A'+key)).sync();a.equal(pc.school().name,'가람');a.equal(pc.school().m['920009'].cor,1);a.equal(sv.rows.get('A'+key).snapshot.school.m['920005'],undefined);
 }
});
test('A deleted account record is not uploaded again without asking',async()=>{const sv=server(),pc=device();pc.learn(920001);const s=pc.login(sv.as('A'));await s.sync('mine');sv.rows.delete('A');a.equal((await s.sync()).status,'ask');a.equal(sv.rows.size,0);});
test('Legacy gifts, today’s spent tickets and the device recovery number survive',async()=>{
 const sv=server(),one=device(),two=device();one.play(1000,g=>{g.growth.legacy=['seal'];g.used=2;});await one.login(sv.as('A')).sync('mine');const s2=two.login(sv.as('A'));await s2.sync();a.deepEqual(two.game().growth.legacy,['seal']);a.equal(two.game().used,2);
 two.learn(920001);const s=two.school();s.recoveryCode='4321';two.storage.setItem(M.KEY,JSON.stringify(s));await s2.sync();one.learn(920005);const s1=one.login(sv.as('A'));await s1.sync();await s2.sync();a.equal(two.school().recoveryCode,'4321');a.doesNotMatch(JSON.stringify(sv.rows.get('A').snapshot),/4321|recoveryCode/);
});
test('Spending an invitation is not refunded by the account copy',async()=>{const sv=server(),one=device(),two=device();one.learn(920001);const set=n=>{const s=one.school();s.gcHit=n;one.storage.setItem(M.KEY,JSON.stringify(s));};set(12);const s1=one.login(sv.as('A')),s2=two.login(sv.as('A'));await s1.sync('mine');await s2.sync();set(2);await s1.sync();a.equal(one.school().gcHit,2);await s2.sync();a.equal(two.school().gcHit,2);});
test('Combining never refunds today’s tickets, quiz memory or a gift, whichever copy comes first',()=>{
 const base=()=>({version:1,school:null,game:G.fresh(NOW)});
 for(const day of [-86400000,0,86400000])for(const [k,v] of [['used',3],['bonus',1],['answered',['dk-x']],['credited',['dk-x']]]){const now=base(),old=base();old.game=G.fresh(NOW+day);now.game[k]=v;for(const pair of [[old,now],[now,old]])a.deepEqual(S.reconcile(...pair,NOW).game[k],v,k+' '+day);}
 const yesterday=base();yesterday.game=G.fresh(NOW-86400000);yesterday.game.used=3;a.equal(S.reconcile(base(),yesterday,NOW).game.used,0,'어제 쓴 도전권은 오늘까지 따라오지 않는다');
 const gift=base(),plain=base();gift.game.xp=plain.game.xp=1000;gift.game.growth.legacy=['seal'];a.deepEqual(S.reconcile(plain,gift,NOW).game.growth.legacy,['seal']);
});
test('Renaming on one device follows to the other',async()=>{const sv=server(),one=device(),two=device();one.name('가람');one.learn(920001);const s1=one.login(sv.as('A')),s2=two.login(sv.as('A'));await s1.sync('mine');await s2.sync();one.name('새이름');await s1.sync();await s2.sync();a.equal(two.school().name,'새이름');});
test('Random play over many days never loses an answer, a best score or a gift',async()=>{
 let seed=7;const rnd=n=>{seed=(seed*1103515245+12345)%2147483648;return seed%n;},ids=M.Course.questions?.map(q=>q.id)||[920001,920005,920009,920013,920017,920021,920025];const start=NOW;
 for(let round=0;round<12;round++){
  NOW=start;const sv=server(),ds=[device(),device(),device()],ss=ds.map(d=>d.login(sv.as('A'))),truth={cor:{},runner:0,cleared:0,quiz:0};
  await ss[0].sync();
  for(let i=0;i<60;i++){
   const k=rnd(3),d=ds[k],act=rnd(6);NOW+=rnd(5)*3600000;
   if(act<2){const id=ids[rnd(ids.length)];if(S.readLink(d.storage)){d.learn(id,rnd(3)>0);const c=d.school().m[id].cor;truth.cor[id]=Math.max(truth.cor[id]||0,c);}}
   else if(act===2&&S.readLink(d.storage)){d.play(rnd(30),g=>{g.best.runner=Math.max(g.best.runner,rnd(500));g.growth.cleared=Math.max(g.growth.cleared,rnd(20));truth.runner=Math.max(truth.runner,g.best.runner);truth.cleared=Math.max(truth.cleared,g.growth.cleared);if(!g.active&&rnd(2)&&G.tickets(g))G.begin(g,rnd(2)?'blocks':'runner',NOW);});}
   else{const r=await ss[k].sync();a.equal(r.status,'saved','회차 '+round+' 단계 '+i);}
  }
  for(let i=0;i<2;i++)for(const s of ss)a.equal((await s.sync()).status,'saved');
  a.deepEqual(ds[0].view(),ds[1].view());a.deepEqual(ds[1].view(),ds[2].view());
  const v=ds[0].view();for(const[id,c]of Object.entries(truth.cor))a.ok((v.school.m[id]?.cor||0)>=c);a.ok((v.game?.best.runner||0)>=truth.runner);a.ok((v.game?.growth.cleared||0)>=truth.cleared);
 }
 NOW=start;
});
test('A token that stops matching its account cannot write',async()=>{
 let id='A';const sent=[],auth={async getSession(){return{data:{session:{access_token:'t-'+id,user:{id}}}};},async getUser(token){return{data:{user:{id:'B'}}};}};
 await a.rejects(S.cloudFor({auth,accepted:async()=>true,transportFor:t=>sent.push(t)})(),/AUTH_UNAVAILABLE/);a.deepEqual(sent,[]);
 a.equal(await S.cloudFor({auth,accepted:async()=>false,transportFor:t=>sent.push(t)})(),null);
});
test('Reads are limited to the signed-in user’s own row and saves carry no user id',async()=>{
 const calls=[],transport=()=>({from:t=>({select:c=>({eq:(k,v)=>({maybeSingle:async()=>{calls.push([t,c,k,v]);return{data:null};}})})}),rpc:async(n,p)=>{calls.push([n,Object.keys(p)]);return{data:[{revision:1,updated_at:'x'}]};}});
 const auth={async getSession(){return{data:{session:{access_token:'t',user:{id:'A'}}}};},async getUser(){return{data:{user:{id:'A'}}};}};const api=await S.cloudFor({auth,accepted:async()=>true,transportFor:transport})();await api.read();await api.save(0,{});
 a.deepEqual(calls,[['dokdo_private_records','revision,snapshot,updated_at','user_id','A'],['dokdo_save_private_record',['p_expected','p_snapshot']]]);
});
test('The loader pins the same SDK hash as the account page and the feature ships switched off',()=>{
 const fs=require('node:fs'),path=require('node:path'),read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8'),sri=/sha384-[A-Za-z0-9+/=]+/;
 a.equal(read('assets/record-sync-boot.js').match(sri)[0],read('account.html').match(sri)[0]);a.match(read('assets/account-config.js'),/privateRecordsEnabled:false/);
 for(const page of ['index.html','games.html'])a.ok(read(page).indexOf('journey.js')<read(page).indexOf('app-model.js')&&read(page).indexOf('account-config.js')<read(page).indexOf('record-sync-boot.js'),page);
});
/* 아래는 독립 검수(2026-12-25)에서 찾은 문제들입니다. */
const page=(d,f)=>{const s=M.ensure(d.school()||M.fresh(NOW),NOW);f(s);M.validate(s);d.storage.setItem(M.KEY,JSON.stringify(s));};
const linked=async(n=2)=>{const sv=server(),ds=Array.from({length:n},()=>device());ds[0].name('가람');ds[0].learn(920001);const ss=ds.map(d=>d.login(sv.as('A')));await ss[0].sync('mine');for(const s of ss.slice(1))await s.sync();return{sv,ds,ss};};
const invite=(d,n)=>page(d,s=>{s.gangchiVisits=[];M.Core.invite(s,NOW,n);});
const run=(d,score)=>d.play(0,g=>{const r=JSON.parse(JSON.stringify(g.active.game));r.elapsed=score/10;r.score=score;a.equal(G.finish(g,g.active.id,r).ok,true);});
test('A device left behind never undoes spent invitations, a new name or a removed decoration',async()=>{
 const {sv,ds:[pc,ph],ss:[one,two]}=await linked();page(pc,s=>{s.gcHit=12;});pc.play(1000,g=>{g.equipped=['flag','dog'];});await one.sync();await two.sync();
 invite(ph,2);page(ph,s=>{s.name='새이름';});ph.play(0,g=>{g.equipped=['flag'];});await two.sync();
 for(const act of [()=>pc.learn(920005),()=>page(pc,s=>{s.scene.timeSec=99;}),()=>{NOW+=7*DAY;page(pc,()=>{});}]){act();await one.sync();await two.sync();for(const v of [sv.rows.get('A').snapshot,pc.view(),ph.view()]){a.equal(v.school.gcHit,2);a.equal(v.school.gcSummons,2);a.equal(v.school.name,'새이름');a.deepEqual(v.game.equipped,['flag']);}}
 a.equal(ph.school().m['920005'].cor,1);NOW-=7*DAY;
});
test('Invitations spent and earned on two devices add up exactly',async()=>{
 const {ds:[pc,ph],ss:[one,two]}=await linked();page(pc,s=>{s.gcHit=50;});await one.sync();await two.sync();const ids=[920005,920009,920013,920017,920021];
 for(let i=0;i<4;i++){invite(ph,2);ph.learn(ids[i]);pc.learn(ids[i+1]);page(pc,s=>{s.gcHit+=1;});await two.sync();await one.sync();await two.sync();}
 for(const d of [pc,ph]){a.equal(d.school().gcSummons,8);a.equal(d.school().gcHit,50-40+4);}
});
test('A save that arrived without its answer is not counted twice',async()=>{
 const {sv,ds:[pc],ss:[one]}=await linked();page(pc,s=>{s.gcHit=20;});await one.sync();invite(pc,2);
 const cut=pc.login(async()=>{const api=await sv.as('A')();return{...api,async save(...x){await api.save(...x);throw Error('CLOUD_UNAVAILABLE');}};});
 a.equal((await cut.sync()).status,'error');page(pc,s=>{s.gcHit+=1;});a.equal((await pc.login(sv.as('A')).sync()).status,'saved');
 a.equal(pc.school().gcHit,11);a.equal(pc.school().gcSummons,2);a.equal(sv.rows.get('A').snapshot.school.gcHit,11);
});
test('A game finished on one device does not come back to life on another',async()=>{
 const {ds:[pc,ph],ss:[one,two]}=await linked();pc.play(0,g=>{g.started=3;G.begin(g,'runner',NOW);});await one.sync();await two.sync();
 run(ph,1200);await two.sync();const xp=ph.game().xp;pc.play(0,g=>G.earnTicket(g,'dk-q',true,NOW));await one.sync();
 a.equal(pc.game().active,null);a.ok(pc.game().xp>=xp);a.equal(pc.game().used,1);
 for(const pair of [[ph.view(),{...pc.view(),game:G.fresh(NOW)}]])a.equal(S.reconcile(...pair,NOW).game.active,null);
 pc.play(0,g=>{g.started=3;G.begin(g,'runner',NOW);});ph.learn(920005);await one.sync();await two.sync();a.equal(ph.game().active.id,pc.game().active.id,'새로 시작한 놀이는 이어진다');a.equal(ph.game().used,2);
});
test('Tickets used on two devices on the same day are both counted',async()=>{
 const {ds:[pc,ph],ss:[one,two]}=await linked();pc.play(1);await one.sync();await two.sync();for(const d of [pc,ph])d.play(0,g=>{g.started=3;G.begin(g,'runner',NOW);g.active=null;});
 await one.sync();await two.sync();a.equal(ph.game().used,2);
});
test('More than sixty quiz families in one day still combine',async()=>{
 const {ds:[pc,ph],ss:[one,two]}=await linked();for(const [d,n] of [[pc,'a'],[ph,'b']])d.play(0,g=>{for(let i=0;i<40;i++)G.earnTicket(g,'dk-'+n+i,true,NOW);});
 a.equal((await one.sync()).status,'saved');a.equal((await two.sync()).status,'saved');a.equal(ph.game().bonus,60);
});
test('A streak keeps its last day, joins touching days and is not revived once broken',async()=>{
 const start=NOW,{ds:[pc,ph],ss:[one,two]}=await linked(),ids=[920005,920009,920013,920017,920021,920025];NOW+=DAY;pc.learn(ids[5]);
 for(let i=0;i<5;i++){if(i)NOW+=DAY;ph.learn(ids[i]);await two.sync();}a.equal(ph.school().streak,6);
 NOW+=DAY;await one.sync();await two.sync();ph.learn(920001);a.equal(ph.school().streak,7);await two.sync();
 NOW+=10*DAY;ph.learn(920005);await two.sync();pc.learn(920009);await one.sync();a.equal(pc.school().streak,1);NOW=start;
 const {ds:[x,y],ss:[p,q]}=await linked();NOW+=DAY;x.learn(ids[0]);NOW+=DAY;y.learn(ids[1]);a.equal(y.school().streak,1);await p.sync();await q.sync();a.equal(y.school().streak,3,'하루씩 번갈아 써도 이어진다');NOW=start;
});
test('One device with a wrong clock does not freeze the others',async()=>{
 const start=NOW,{ds:[pc,ph],ss:[one,two]}=await linked();ph.play(1,g=>{g.used=3;});await two.sync();
 SKEW=30*DAY;NOW+=SKEW;pc.learn(920005);pc.play(0,g=>{g.used=3;});a.equal((await one.sync()).status,'saved');NOW-=SKEW;SKEW=0;
 a.equal((await two.sync()).status,'saved');a.equal(ph.school().m['920005'].cor,1);
 for(let i=0;i<3;i++){NOW+=DAY;ph.play(0);ph.learn(920009+4*i);a.equal((await two.sync()).status,'saved');}
 a.equal(ph.game().day,M.Core.dayKey(NOW));a.equal(G.tickets(ph.game()),3);a.equal(ph.school().lastDay,M.Core.dayKey(NOW));a.equal(ph.school().streak,4);a.equal(ph.school().weekly.key,M.Core.weekKey(NOW));NOW=start;
});
test('Opening the page after someone signed out does not make the next student answer for it',async()=>{
 const start=NOW,sv=server(),pc=device(),b=device();b.name('나래');b.learn(920005);await b.login(sv.as('B')).sync('mine');
 pc.name('가람');pc.learn(920001);const s=pc.login(sv.as('A'));await s.sync('mine');await s.release('A');
 NOW+=8*DAY;page(pc,s=>{s.scene.timeSec=40;s.visual.language='en';});
 a.equal((await pc.login(sv.as('B')).sync()).status,'saved');a.equal(pc.school().name,'나래');await pc.login(sv.as('B')).release('B');a.equal(pc.school().name,'가람');
 a.equal((await pc.login(sv.as('A')).sync()).status,'saved','본인이 돌아오면 묻지 않는다');NOW=start;
});
test('Each sign-out returns the record that was really there, however the last person left',async()=>{
 const sv=server(),home=device(),pc=device();home.name('가람');home.learn(920005);await home.login(sv.as('A')).sync('mine');
 const lost=()=>pc.storage.setItem(S.LINK,JSON.stringify({...S.readLink(pc.storage),open:false}));
 pc.name('손님');pc.learn(920001);await pc.login(sv.as('A')).sync('other');lost();page(pc,s=>{s.scene.timeSec=9;});
 const b=pc.login(sv.as('B'));a.equal((await b.sync()).status,'saved');await b.release('B');a.equal(pc.school().name,'손님');a.equal(aside(pc).length,0);
 pc.learn(920009);const c=pc.login(sv.as('C'));await c.sync('other');await c.release('C');a.equal(pc.school().name,'손님');a.equal(pc.school().m['920009'].cor,1);a.equal(aside(pc).length,0);
});
test('Progress left behind by a lost sign-in is offered to its owner, never added on its own',async()=>{
 for(const answer of ['mine','other']){
  const sv=server(),pc=device();pc.name('손님');pc.learn(920001);await pc.login(sv.as('A')).sync('other');pc.learn(920005);
  pc.storage.setItem(S.LINK,JSON.stringify({...S.readLink(pc.storage),open:false}));const b=pc.login(sv.as('B'));a.equal((await b.sync()).status,'ask');await b.sync('other');await b.release('B');a.equal(pc.school().name,'손님');
  const s=pc.login(sv.as('A')),r=await s.sync('other');a.equal(r.claim.questions,1);a.equal(sv.rows.has('A'),false);await s.claim(answer);const next=await s.sync();a.equal(next.claim,undefined);
  a.equal(sv.rows.get('A')?.snapshot.school.m['920005']?.cor,answer==='mine'?1:undefined);await s.release('A');a.equal(pc.school().name,'손님');
 }
});
test('A record that came from an account leaves with it',async()=>{
 const {sv}=await linked(),pc=device(),s=pc.login(sv.as('A'));await s.sync();a.equal(pc.school().name,'가람');a.deepEqual(await s.release('A'),{back:false,saved:true});a.equal(pc.school(),null);a.equal(aside(pc).length,0);
 await pc.login(sv.as('A')).sync();a.equal(pc.school().name,'가람');pc.learn(920005);a.deepEqual(await pc.login(sv.as('A')).release('A'),{back:false,saved:false});a.equal(pc.school(),null);
 await pc.login(sv.as('A')).sync();a.equal(pc.school().m['920005'].cor,1);a.equal(aside(pc).length,0);
});
test('A lesson in another window holds the record still; signing out does not wait for it',async()=>{
 const {sv,ds:[one,two],ss:[s1,s2]}=await linked();one.learn(920005);await s1.sync();two.lock.held.add(S.BUSY);const raw=two.storage.getItem(M.KEY);
 a.equal((await s2.sync()).status,'waiting');a.equal(two.storage.getItem(M.KEY),raw);two.lock.held.delete(S.BUSY);a.equal((await s2.sync()).status,'saved');a.equal(two.school().m['920005'].cor,1);a.equal(JSON.parse(two.storage.getItem(S.DEVICE)).force,false);
 two.lock.held.add(S.BUSY);a.equal((await two.login(sv.as('A')).release('A')).saved,true);a.equal(two.school(),null);a.equal(JSON.parse(two.storage.getItem(S.DEVICE)).force,true);
});
test('If the swap silently does not happen, nothing of the last person is uploaded',async()=>{
 const sv=server(),pc=device();pc.name('가람');pc.learn(920001);await pc.login(sv.as('A')).sync('mine');await pc.login(sv.as('A')).release('A');
 const real=pc.lock.request;pc.lock.request=(name,options,run)=>name===S.BUSY?Promise.resolve():real(name,options,run);
 a.equal((await pc.login(sv.as('B')).sync()).status,'waiting');a.equal(sv.rows.has('B'),false);pc.lock.request=real;a.equal((await pc.login(sv.as('B')).sync()).status,'saved');a.equal(sv.rows.has('B'),false);a.equal(pc.school(),null);
});
test('A sign-in check that never answers gives up',async()=>{
 const auth={async getSession(){return{data:{session:{access_token:'t',user:{id:'A'}}}};},getUser:()=>new Promise(()=>{})};
 await a.rejects(S.cloudFor({auth,accepted:async()=>true,transportFor:()=>({}),patience:()=>20})(),/AUTH_UNAVAILABLE/);
});
test('Random spending on three devices neither refunds nor loses an invitation, and no run pays twice',async()=>{
 let seed=11;const rnd=n=>{seed=(seed*1103515245+12345)%2147483648;return Math.floor(seed/65536)%n;},start=NOW,ids=[920001,920005,920009,920013,920017,920021];
 for(let round=0;round<15;round++){
  NOW=start;const {ds,ss}=await linked(3);page(ds[0],s=>{s.gcHit=500;});for(const s of ss)await s.sync();let total=ds[0].school().gcHit,called=0;const paid=new Set();let xp=0;
  for(let i=0;i<70;i++){
   const k=rnd(3),d=ds[k],act=rnd(7);NOW+=rnd(4)*3600000;
   if(act===0){const before=d.school();d.learn(ids[rnd(6)],rnd(3)>0);total+=d.school().gcHit-before.gcHit;}
   else if(act===1){page(d,s=>{s.gcHit+=5;});total+=5;}
   else if(act===2){const n=d.school().gcSummons;invite(d,1);called+=d.school().gcSummons-n;}
   else if(act===3)d.play(0,g=>{if(!g.active&&G.tickets(g))G.begin(g,'runner',NOW);});
   else if(act===4&&d.game()?.active){const id=d.game().active.id,x=d.game().xp;run(d,300);if(!paid.has(id)){paid.add(id);xp+=d.game().xp-x;}}
   else a.equal((await ss[k].sync()).status,'saved');
  }
  for(let i=0;i<2;i++)for(const s of ss)a.equal((await s.sync()).status,'saved');
  a.deepEqual(ds[0].view(),ds[1].view());a.deepEqual(ds[1].view(),ds[2].view());const s=ds[0].school();
  a.equal(s.gcSummons,called,'부른 횟수 '+round);a.equal(s.gcHit+5*called,total,'남은 초대권 '+round);
  a.ok((ds[0].game()?.xp||0)<=xp,'두 번 받은 점수 '+round);
 }
 NOW=start;
});
/* 재검수(2026-12-25)에서 찾은 문제들입니다. */
const failing=(sv,uid,code='CLOUD_UNAVAILABLE',times=99)=>{let n=0;return sv.as(uid,{save:async()=>{if(n++<times)throw Error(code);}});};
test('A device that was reset or rolled back never overwrites the account with less',async()=>{
 for(const empty of [()=>JSON.stringify(M.fresh(NOW)),null]){
  const {sv,ds:[pc],ss:[one]}=await linked(1);for(const id of [920005,920009])pc.learn(id);page(pc,s=>{s.gcHit=12;});pc.play(80);await one.sync();const rev=sv.rows.get('A').revision;
  if(empty)pc.storage.setItem(M.KEY,empty());else pc.storage.removeItem(M.KEY);pc.storage.removeItem(G.KEY);if(empty)pc.learn(920013);
  const r=await pc.login(sv.as('A')).sync();a.equal(r.status,'saved');a.equal(r.wrote,true);const v=sv.rows.get('A').snapshot;for(const id of ['920001','920005','920009'])a.equal(v.school.m[id].cor,1);
  a.equal(v.game.xp,80);a.equal(v.school.name,'가람');a.equal(v.school.gcHit,12);if(empty){a.equal(v.school.m['920013'].cor,1);a.ok(sv.rows.get('A').revision>rev);}a.deepEqual(pc.view(),v);
 }
});
test('The page is told to read again even when the save after a merge fails',async()=>{
 for(const [code,times,status] of [['CLOUD_UNAVAILABLE',99,'error'],['CLOUD_CONFLICT',1,'saved']]){
  const {sv,ds:[pc,ph],ss:[one,two]}=await linked();ph.learn(920005);await two.sync();pc.learn(920009);const s=pc.login(failing(sv,'A',code,times)),r=await s.sync();
  a.equal(r.status,status);a.equal(r.wrote,true);a.equal(pc.school().m['920005'].cor,1);a.ok(!(await s.sync()).wrote,'한 번만 알린다');
 }
});
test('A child’s record on a shared device comes back at the next sign-in without being sent',async()=>{
 for(const guest of [false,true]){
  const sv=server(),pc=device();if(guest){pc.name('손님');pc.learn(920013);}const s=pc.login(sv.as('K'));await s.sync('other');pc.child=true;page(pc,x=>{x.name='어린이';});pc.learn(920001);pc.learn(920005);await s.sync();
  a.deepEqual(await s.release('K'),{back:guest,saved:false});a.equal(pc.school()?.name,guest?'손님':undefined);sv.log.length=0;
  const again=pc.login(sv.as('K')),r=await again.sync();a.equal(r.status,'child');a.equal(r.wrote,true);a.equal(pc.school().name,'어린이');a.equal(pc.school().m['920005'].cor,1);a.equal(pc.school().m['920013'],undefined);a.ok(!(await again.sync()).wrote);
  await again.release('K');a.equal(pc.school()?.name,guest?'손님':undefined);a.deepEqual(sv.log,[]);a.equal(sv.rows.size,0);
 }
});
test('An answer given while another window is busy is remembered until it can be carried out',async()=>{
 const {sv}=await linked(1),pc=device();pc.name('손님');pc.learn(920005);pc.lock.held.add(S.BUSY);
 a.equal((await pc.login(sv.as('A')).sync('other')).status,'waiting');a.equal((await pc.login(sv.as('A')).sync()).status,'waiting','다시 묻지 않는다');
 pc.learn(920009);a.equal((await pc.login(sv.as('A')).sync()).status,'ask','그사이 바뀌었으면 다시 묻는다');a.equal((await pc.login(sv.as('B')).sync()).status,'ask','다른 사람의 답을 쓰지 않는다');
 pc.lock.held.delete(S.BUSY);a.equal((await pc.login(sv.as('A')).sync('other')).status,'saved');a.equal(pc.school().name,'가람');a.equal(pc.storage.getItem(S.ANSWER),null);
});
test('A full shelf never locks the computer and never drops the guest’s own record',async()=>{
 const sv=server(),pc=device();pc.name('손님');pc.learn(920001);
 for(let i=0;i<S.ASIDE_LIMIT+5;i++){const u='S'+i,s=pc.login(failing(sv,u));a.notEqual((await s.sync('other')).status,'conflict');pc.learn(920005);await s.sync();a.equal((await s.release(u)).back,true);a.equal(pc.school().name,'손님');}
 a.equal(aside(pc).length,S.ASIDE_LIMIT);a.equal(aside(pc).at(-1).uid,'S'+(S.ASIDE_LIMIT+4));
});
test('A save that lands late, just before the retry, is not counted twice',async()=>{
 const {sv,ds:[pc],ss:[one]}=await linked(1);page(pc,s=>{s.gcHit=10;});await one.sync();invite(pc,1);page(pc,s=>{s.gcHit+=20;});let late=null,n=0;
 const s=pc.login(async()=>{const api=await sv.as('A')();return{...api,async save(...x){n++;if(n===1){const copy=JSON.parse(JSON.stringify(x));late=()=>api.save(...copy);throw Error('CLOUD_UNAVAILABLE');}if(n===2)await late();return api.save(...x);}};});
 a.equal((await s.sync()).status,'error');a.equal((await s.sync()).status,'saved');a.equal(pc.school().gcHit,25);a.equal(pc.school().gcSummons,1);a.equal(sv.rows.get('A').snapshot.school.gcHit,25);
});
test('A reset after a save whose answer was lost does not shrink the account',async()=>{
 const {sv,ds:[pc],ss:[one]}=await linked(1);for(const id of [920005,920009])pc.learn(id);
 const cut=pc.login(async()=>{const api=await sv.as('A')();return{...api,async save(...x){await api.save(...x);throw Error('CLOUD_UNAVAILABLE');}};});a.equal((await cut.sync()).status,'error');
 pc.storage.setItem(M.KEY,JSON.stringify(M.fresh(NOW)));pc.learn(920013);a.equal((await pc.login(sv.as('A')).sync()).status,'saved');
 for(const id of ['920001','920005','920009','920013']){a.equal(sv.rows.get('A').snapshot.school.m[id].cor,1);a.equal(pc.school().m[id].cor,1);}
});
test('Making room on the shelf never drops the person who is signing in',async()=>{
 const sv=server(),pc=device();for(let i=0;i<S.ASIDE_LIMIT;i++){const u='S'+i,s=pc.login(failing(sv,u));await s.sync();pc.learn(920005);await s.sync();await s.release(u);}
 a.equal(aside(pc).length,S.ASIDE_LIMIT);pc.name('손님');pc.learn(920001);a.equal((await pc.login(sv.as('S0')).sync('other')).status,'saved');a.equal(sv.rows.get('S0').snapshot.school.m['920005'].cor,1);await pc.login(sv.as('S0')).release('S0');a.equal(pc.school().name,'손님');
});
test('A save that lands after signing out is not counted twice at the next sign-in',async()=>{
 const {sv}=await linked(1),pc=device();const s=pc.login(sv.as('A'));await s.sync();page(pc,x=>{x.gcHit=10;});await s.sync();invite(pc,1);page(pc,x=>{x.gcHit+=20;});
 let late=null;const cut=pc.login(async()=>{const api=await sv.as('A')();return{...api,async save(...x){const copy=JSON.parse(JSON.stringify(x));late=()=>api.save(...copy);throw Error('CLOUD_UNAVAILABLE');}};});
 await cut.sync();a.equal((await cut.release('A')).saved,false);let first=true;const back=pc.login(sv.as('A',{save:async()=>{if(first){first=false;await late();}}}));
 a.equal((await back.sync()).status,'saved');a.equal(pc.school().gcHit,25);a.equal(pc.school().gcSummons,1);a.equal(sv.rows.get('A').snapshot.school.gcHit,25);
});

test('두 기기에서 따로 돈 두 번째 바퀴는 합쳐지고 어느 쪽도 줄지 않는다',async()=>{
 const sv=server(),one=device(),two=device(),C=M.Course;
 const start=M.fresh(NOW);M.selectProfile(start,'10-11',false,NOW);for(let u=1;u<=12;u++)start.learningProfile.course.completed['primary:'+u]=new Date(NOW).toISOString();
 one.storage.setItem(M.KEY,JSON.stringify(start));one.learn(920001);const s1=one.login(sv.as('A')),s2=two.login(sv.as('A'));await s1.sync('mine');await s2.sync();
 const lap=(d,unit)=>{const s=d.school(),p=s.learningProfile;p.course.unit=unit;const items=C.lapQuestions(p,unit);items.forEach(q=>M.answer(s,q,true,{now:NOW}));a.equal(M.finish(s,NOW,items).lap.lapped,true);p.course.stars={'primary:1':new Date(NOW).toISOString()};d.storage.setItem(M.KEY,JSON.stringify(s));};
 lap(one,3);lap(two,7);await s1.sync();await s2.sync();await s1.sync();
 for(const d of [one,two])a.deepEqual(Object.keys(d.school().learningProfile.course.lap2).sort(),['primary:3','primary:7']);
 for(const d of [one,two])a.deepEqual(Object.keys(d.school().learningProfile.course.stars),['primary:1']);
});

test('두 기기의 독도 도전은 더 높이 오른 쪽으로 모이고 섞어 더하지 않는다',async()=>{
 const sv=server(),one=device(),two=device();one.learn(920001);const s1=one.login(sv.as('A')),s2=two.login(sv.as('A'));await s1.sync('mine');await s2.sync();
 const put=(d,climb)=>{const s=d.school();s.learningProfile.course.climb=climb;d.storage.setItem(M.KEY,JSON.stringify(s));};
 put(one,{step:1,right:18,asked:30});put(two,{step:2,right:17,asked:20});await s1.sync();await s2.sync();await s1.sync();
 for(const d of [one,two])a.deepEqual(d.school().learningProfile.course.climb,{step:2,right:17,asked:20});
});
