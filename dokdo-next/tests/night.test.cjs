'use strict';
const{test}=require('node:test'),a=require('node:assert/strict');
const N=require('../assets/night.js'),D=require('../assets/course-data.js');
// 한 밤을 끝까지: pick(step)이 고른다
const play=(seed,pick)=>{const g=N.create(seed);for(let i=0;i<20&&!g.end;i++){const s=N.now(g);a.ok(N.choose(g,pick(s,g)));N.next(g);}a.ok(g.end,'the night never ended');return g;};
const good=s=>s.type==='event'?N.EVENTS.find(e=>e.id===s.id).good:s.type==='last'?'open':s.shadow?'shut':'open';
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
 a.deepEqual(N.cleanSave(null),{ends:[],pieces:[],nights:0,sound:true,soft:false});
 a.deepEqual(N.cleanSave({ends:['dawn','<b>','dawn',3],pieces:'x',nights:'9',sound:false,soft:true}),{ends:['dawn'],pieces:[],nights:0,sound:false,soft:true});
 const g=play(8,good),r=N.record({},g);a.equal(r.fresh,true);a.equal(r.save.nights,1);a.equal(r.got.length,g.pieces.length);a.equal(N.record(r.save,g).fresh,false);
});
test('the words stay gentle: no swearing, weapons, blood or harm',()=>{
 const all=JSON.stringify([N.GUESTS,N.EVENTS,N.ENDINGS,N.RULES]);a.doesNotMatch(all,/피투성이|시체|칼로|총을|죽여|살인|자살|쪽발|왜놈|젠장|제기랄|씨발|새끼야/);
});
test('the gentle mode changes the frightening lines but not the rules',()=>{
 for(let s=1;s<60;s++){const x=N.create(s),y=N.create(s,true);a.deepEqual(x.steps,y.steps);a.equal(y.soft,true);while(!x.end){const st=N.now(x),bad=st.type==='event'?(good(st)==='a'?'b':'a'):good(st);const r=N.choose(x,bad),q=N.choose(y,bad);a.equal(r.k,q.k);if(r.k==='safe')a.notEqual(r.text,q.text);N.next(x);N.next(y);}a.equal(x.end,y.end);}
});
