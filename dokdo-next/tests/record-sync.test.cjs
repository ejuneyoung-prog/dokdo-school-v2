/* 지어낸 계정과 메모리 저장소만 씁니다. 네트워크와 운영 서버에는 접속하지 않습니다. */
const test=require('node:test'),a=require('node:assert/strict');
const M=require('../assets/app-model.js'),G=require('../assets/games-core.js'),R=require('../assets/personal-records.js'),S=require('../assets/record-sync.js');
let NOW=Date.UTC(2026,11,25,3);
const locks=()=>{const tails=new Map();return{request(name,run){const next=(tails.get(name)||Promise.resolve()).then(run);tails.set(name,next.catch(()=>{}));return next;}};};
function server(){const rows=new Map(),log=[];return{rows,log,as:(uid,hooks={})=>async()=>uid&&({uid,
 async revision(){log.push('revision');return rows.get(uid)?.revision??null;},
 async read(){log.push('read');if(hooks.read)await hooks.read();const r=rows.get(uid);return r?JSON.parse(JSON.stringify(r)):null;},
 async save(expected,snapshot){log.push('save');if(hooks.save)await hooks.save();const r=rows.get(uid);if((r?.revision||0)!==expected)throw Error('CLOUD_CONFLICT');const row={revision:expected+1,updated_at:'2026-12-25T00:00:00Z',snapshot:JSON.parse(JSON.stringify(snapshot))};rows.set(uid,row);return row;}})};}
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
 pc.learn(920009);await s.sync();a.equal(await s.release('A'),true);
 a.equal(pc.storage.getItem(M.KEY),school);a.equal(pc.storage.getItem(G.KEY),game);a.equal(S.readLink(pc.storage),null);a.equal(aside(pc).length,0);
 a.deepEqual(Object.keys(sv.rows.get('A').snapshot.school.m).filter(k=>sv.rows.get('A').snapshot.school.m[k].cor).sort(),['920001','920009']);
});
test('Unsaved progress on a borrowed device is kept for its owner when they sign out offline',async()=>{
 const sv=server(),pc=device();pc.learn(920001);const s=pc.login(sv.as('A'));await s.sync('other');pc.learn(920005);
 a.equal(await s.release('A'),true);a.deepEqual(aside(pc).map(e=>e.uid),['A']);a.ok(pc.school().m['920001'].cor);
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
 a.equal((await pc.login(sv.as('B')).sync()).status,'saved');a.equal(pc.school(),null);a.equal(sv.rows.has('B'),false);a.deepEqual(aside(pc).map(e=>e.uid),['A']);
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
 const sv=server(),pc=device();pc.learn(920001);const raw=pc.storage.getItem(M.KEY);for(const hooks of [{read:async()=>{throw Error('PRIVATE_TOKEN');}},{save:async()=>{throw Error('PRIVATE_TOKEN');}}]){const r=await pc.login(sv.as('A',hooks)).sync('mine');a.deepEqual(r,{status:'error'});a.equal(pc.storage.getItem(M.KEY),raw);a.equal(S.readLink(pc.storage),null);}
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
