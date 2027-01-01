'use strict';
const{test}=require('node:test'),a=require('node:assert/strict');
const N=require('../assets/night.js'),D=require('../assets/course-data.js');
// 한 밤을 끝까지: pick(step)이 고른다
const play=(seed,pick,night,pals)=>{const g=N.create(seed,false,night,pals);for(let i=0;i<20&&!g.end;i++){const s=N.now(g);a.ok(N.choose(g,pick(s,g)));N.next(g);}a.ok(g.end,'the night never ended');return g;};
const good=s=>s.type==='event'?N.EVENTS.find(e=>e.id===s.id).good:s.type==='last'?'open':s.type==='pair'?['left','right'][s.real]:s.type==='gate'?'c'+s.claims.findIndex(c=>!c.ok):s.shadow?'shut':'open';
test('every fact and lie in the notebook is tied to a real course question and its source',()=>{
 for(const[k,[title,url]]of Object.entries(N.SRC)){a.equal(D.sources[k].title,title);a.equal(D.sources[k].url,url);}
 for(const p of N.GUESTS){a.ok(p.claims.length>=2);for(const c of p.claims){const q=D.questions.find(x=>x.id===c.q);a.ok(q,p.id+' '+c.q);a.ok(q.sourceIds.includes(c.src),c.q+' is not sourced from '+c.src);a.notEqual(c.say,c.lie);a.ok(c.fact.length>8);}}
 a.ok(D.questions.find(x=>x.id===N.LAST.q).sourceIds.includes(N.LAST.src));
});
test('a night is five guests, two events and the dawn knock, and it is never the same guest twice',()=>{
 for(let s=1;s<300;s++){const g=N.create(s),k=g.steps.filter(x=>x.type==='knock');a.equal(g.steps.length,8);a.equal(k.length,5);a.equal(new Set(k.map(x=>x.id)).size,5);a.equal(g.steps[7].type,'last');a.ok(k.some(x=>x.id==='an'));
  const bad=k.filter(x=>x.shadow).length;a.ok(bad===2||bad===3);a.ok(g.steps.every(x=>/^\d\d:\d\d$/.test(x.at)));}
});
test('a shadow gets exactly one thing wrong and a real guest gets nothing wrong',()=>{
 for(let s=1;s<300;s++)for(const x of N.create(s).steps)if(x.type==='knock'){
  const p=N.GUESTS.find(y=>y.id===x.id);a.equal(x.claims.length,2);a.equal(x.claims.filter(c=>!c.ok).length,x.shadow?1:0);
  for(const c of x.claims){const src=p.claims.find(y=>y.q===c.q);a.equal(c.text,c.ok?src.say:src.lie);}}
});
test('checking every guest always leads to the best ending, whatever the night',()=>{
 for(let s=1;s<300;s++){const g=play(s,good);a.equal(g.end,'dawn');a.equal(g.fooled+g.missed,0);a.ok(g.pieces.includes('gangchi'));}
});
test('all five endings can be reached, and only by the choices that mean them',()=>{
 a.equal(play(4,s=>s.type==='event'?good(s):'shut').end,'alone');
 a.equal(play(4,s=>s.type==='last'?'shut':good(s)).end,'shut');
 const seen=new Set();for(let s=1;s<60;s++){let cut=false;seen.add(play(s,x=>{if(x.type==='knock'&&!x.shadow&&!cut){cut=true;return'shut';}return good(x);}).end);}
 a.deepEqual([...seen],['pass']);
 a.equal(play(4,s=>s.type==='event'?(good(s)==='a'?'b':'a'):s.shadow?'open':'shut').end,'dark');
});
test('lamps stay between none and three, and one mistake never ends the night',()=>{
 for(let s=1;s<200;s++){let k=s;const g=N.create(s);while(!g.end){const x=N.now(g);k=(k*16807+7)%2147483647;N.choose(g,x.type==='event'?(k%2?'a':'b'):(k%2?'open':'shut'));a.ok(g.lamp>=0&&g.lamp<=3);N.next(g);}}
 const g=N.create(4),i=g.steps.findIndex(x=>x.type==='knock'&&x.shadow);while(g.i<i){N.choose(g,good(N.now(g)));N.next(g);}N.choose(g,'open');N.next(g);a.equal(g.end,null);
});
test('asking gives two lines and no more; answering twice or with a wrong word does nothing',()=>{
 const g=N.create(2);a.ok(N.ask(g));a.ok(N.ask(g));a.equal(N.ask(g),null);a.equal(N.choose(g,'a'),null);a.ok(N.choose(g,'shut'));a.equal(N.choose(g,'open'),null);a.equal(N.ask(g),null);
 N.next(g);const i=g.i;N.next(g);a.equal(g.i,i);
});
test('the record keeps endings and pieces and survives a damaged save',()=>{
 a.deepEqual(N.cleanSave(null),{ends:[],pieces:[],nights:0,sound:true,soft:false,level:1,friends:[]});
 a.deepEqual(N.cleanSave({ends:['dawn','<b>','dawn',3],pieces:'x',nights:'9',sound:false,soft:true}),{ends:['dawn'],pieces:[],nights:0,sound:false,soft:true,level:1,friends:[]});
 const g=play(8,good),r=N.record({},g);a.equal(r.fresh,true);a.equal(r.save.nights,1);a.equal(r.got.length,g.pieces.length);a.equal(N.record(r.save,g).fresh,false);
});
test('the words stay gentle: no swearing, weapons, blood or harm',()=>{
 const all=JSON.stringify([N.GUESTS,N.EVENTS,N.ENDINGS,N.RULES,N.NIGHTS,N.FEET]);a.doesNotMatch(all,/피투성이|시체|칼로|총을|죽여|살인|자살|쪽발|왜놈|젠장|제기랄|씨발|새끼야/);
});
test('the gentle mode changes the frightening lines but not the rules',()=>{
 for(let s=1;s<60;s++){const x=N.create(s),y=N.create(s,true);a.deepEqual(x.steps,y.steps);a.equal(y.soft,true);while(!x.end){const st=N.now(x),bad=st.type==='event'?(good(st)==='a'?'b':'a'):good(st);const r=N.choose(x,bad),q=N.choose(y,bad);a.equal(r.k,q.k);if(r.k==='safe')a.notEqual(r.text,q.text);N.next(x);N.next(y);}a.equal(x.end,y.end);}
});

const PALS=['an','shim','light','west','bird'],{table}=require('../tools/night_sim.cjs');
test('seven nights: each has its own rule, can be kept with no mistake, and opens the next one',()=>{
 a.equal(N.NIGHTS.length,7);a.equal(new Set(N.NIGHTS.map(n=>n.rule)).size,7);
 let save=N.cleanSave({});for(let n=1;n<=7;n++){a.equal(save.level,n);const g=play(n*11,good,n,save.friends);a.equal(g.end,'dawn');a.equal(N.clear(g),true);const r=N.record(save,g);a.ok(r.first);save=N.cleanSave(JSON.parse(JSON.stringify(r.save)));}
 a.equal(save.level,8);a.equal(save.friends.length,7);
 for(let s=1;s<150;s++)for(let n=1;n<=7;n++){const g=play(s,good,n,PALS);a.equal(g.end,'dawn','night '+n);a.ok(g.steps.length<=9);a.ok(g.steps.every(x=>/^\d\d:\d\d$/.test(x.at)));}
});
test('closing the door on everyone and opening only at dawn no longer wins, and real guests turned away cost lamps',()=>{
 for(let n=1;n<=7;n++)for(let s=1;s<80;s++){const g=play(s,x=>x.type==='knock'?'shut':x.type==='pair'?'none':good(x),n,PALS);a.ok(['alone','dark'].includes(g.end));a.equal(N.clear(g),false);a.ok(!N.record({},g).got.includes('gangchi'));}
 let g;for(let s=1;;s++){g=N.create(s);const k=g.steps.filter(x=>x.type==='knock').slice(0,2);if(k.every(x=>!x.shadow))break;}
 const seen=[g.lamp];for(let i=0;i<2;i++){N.choose(g,'shut');seen.push(g.lamp);N.next(g);}a.deepEqual(seen,[2,2,1],'the first is forgiven, the second costs a lamp');
});
test('night two: a shadow may say everything right, and then the footprints give it away',()=>{
 for(let s=1;s<200;s++){const k=N.create(s,false,2).steps.filter(x=>x.type==='knock');a.ok(k.every(x=>x.foot));a.ok(k.some(x=>x.shadow&&x.claims.every(c=>c.ok)));for(const x of k){a.equal(x.shadow,!x.foot.ok||x.claims.some(c=>!c.ok));a.ok(N.FEET[x.foot.ok?'good':'bad'].includes(x.foot.text));}}
 const g=N.create(3,false,2);a.equal(N.look(g),N.now(g).foot);a.equal(N.look(g),null);
});
test('night three: two pages are wet, and a real guest always comes first to write each one again',()=>{
 for(let s=1;s<200;s++){const g=N.create(s,false,3);a.equal(g.wet.length,2);while(!g.end){const x=N.now(g);if(x.type==='knock'&&g.wet.includes(x.id))a.ok(g.dried.includes(x.id),'page still wet');N.choose(g,good(x));N.next(g);}}
});
test('night four: two come together, one of them is a shadow, and only one may come in',()=>{
 for(let s=1;s<200;s++){const p=N.create(s,false,4).steps.filter(x=>x.type==='pair');a.equal(p.length,2);for(const x of p){a.equal(x.claims.filter(c=>!c.ok).length,1);a.equal(x.claims[x.real].ok,true);a.equal(x.claims[x.real].who,x.ids[x.real]);}}
 const g=N.create(4,false,4);while(N.now(g).type!=='pair'){N.choose(g,good(N.now(g)));N.next(g);}const x=N.now(g),l=g.lamp;a.equal(N.choose(g,'open'),null);a.ok(N.ask(g)&&N.ask(g)&&!N.ask(g));a.equal(N.choose(g,x.real?'left':'right').k,'fooled');a.equal(g.lamp,l-1);
});
test('night five: the first guest inside is right all night or wrong all night',()=>{
 const kinds=new Set();for(let s=1;s<200;s++){const g=N.create(s,false,5);let same=null,n=0;while(!g.end){const x=N.now(g),t=N.tip(g);if(t){n++;const ok=t.bad===x.shadow;if(same===null)same=ok;a.equal(ok,same);a.equal(t.who,g.inside[0]);}N.choose(g,good(x));N.next(g);}a.ok(n>=3);kinds.add(same);}a.equal(kinds.size,2);
});
test('night six: a second line costs a lamp, never the last one, and a caught shadow gives one back',()=>{
 const g=N.create(5,false,6);a.equal(g.lamp,3);a.ok(N.ask(g));a.equal(g.lamp,3);a.ok(N.ask(g));a.equal(g.lamp,2);
 const h=N.create(5,false,6);h.lamp=1;a.ok(N.ask(h));a.equal(N.canAsk(h),false);a.equal(N.ask(h),null);a.equal(h.lamp,1);
 for(let s=1;;s++){const q=N.create(s,false,6);if(!N.now(q).shadow)continue;q.lamp=2;N.choose(q,'shut');a.equal(q.lamp,3);break;}
});
test('night seven: guests from earlier nights help at the last door',()=>{
 for(let s=1;s<200;s++){const g=N.create(s,false,7,['west']),x=g.steps.find(y=>y.type==='gate');a.equal(x.claims.length,3);a.equal(x.claims.filter(c=>!c.ok).length,1);const k=x.claims.filter(c=>c.known);a.equal(k.length,1);a.equal(k[0].who,'west');a.equal(k[0].ok,true);}
 a.ok(!N.create(1,false,7).steps.find(y=>y.type==='gate').claims.some(c=>c.known));
});
test('a record from before the seven nights keeps every ending, piece and count',()=>{
 const old={ends:['dawn','pass','dark'],pieces:['an','bird','gangchi'],nights:23,sound:false,soft:true},s=N.cleanSave(old);for(const k in old)a.deepEqual(s[k],old[k]);a.equal(s.level,1);const g=play(3,good,1),r=N.record(old,g);a.ok(old.ends.every(x=>r.save.ends.includes(x))&&old.pieces.every(x=>r.save.pieces.includes(x)));a.equal(r.save.nights,24);
 a.equal(N.cleanSave({level:99,friends:['x','an']}).level,8);
});
test('difficulty: later nights are harder for a hasty child, and no trick beats that child',()=>{
 const t=Object.fromEntries(table(1200).map(r=>[r.who,r])),k=t.kid,show=JSON.stringify(t);a.ok(k.n1>75,show);for(let n=2;n<=7;n++){a.ok(k['n'+n]<k['n'+(n-1)]+4,'night '+n+show);a.ok(k['n'+n]<k.n1-10);a.ok(t.careful['n'+n]>75);for(const w of['random','open','one','shut','first'])a.ok(t[w]['n'+n]<k['n'+n],w+n);}
 for(const w of['random','open','one','shut','first'])a.ok(t[w].n1<k.n1,w);a.ok(k.n7<k.n2-4);
});
