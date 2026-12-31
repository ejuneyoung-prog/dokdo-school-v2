const test=require('node:test'),assert=require('node:assert/strict'),R=require('../camp/room.js');
test('닉네임과 정해지지 않은 문장은 보낼 것에 들어가지 않는다',()=>{
 const o=R.pack({x:1,z:2,r:3,h:.4,k:5,v:'dock',n:'홍길동',say:'010-1234-5678'});
 assert.deepEqual(o,{x:1,z:2,r:3,h:.4,k:5,v:'dock',s:0});assert.equal(R.pack({x:1,z:2,b:2}).b,2);assert.equal(R.pack({say:'독도는 한국 땅!'}).s,R.WAVE);
});
test('다른 사람은 늘 같은 바다 생물 이름으로 보인다',()=>{assert.equal(R.alias('abc'),R.alias('abc'));assert.match(R.alias('abc'),/^\S+ \S+$/);assert.ok(R.alias('abc').length<=12);for(const m of R.MOODS)for(const n of R.NAMES)assert.ok((m+' '+n).length<=12,m+n)});
test('첫 소식, 움직임, 떠남을 사람 목록으로 바꾸고, 끊기면 다시 잇는다',()=>{
 const made=[],lists=[],waits=[];class WS{constructor(u){this.url=u;this.readyState=1;this.sent=[];made.push(this)}send(x){this.sent.push(x)}close(){this.readyState=3}}
 const c=R.join({url:'wss://x',code:'abcde',WS,onPeers:l=>lists.push(l),onState(){},later:f=>waits.push(f)});
 assert.equal(made[0].url,'wss://x/ws?with=abcde');const say=m=>made.at(-1).onmessage({data:typeof m==='string'?m:JSON.stringify(m)});
 say({t:'hi',id:'me',room:'abcde',peers:[{id:'a',p:{x:1,z:1,s:0}}]});assert.equal(lists.at(-1).length,1);
 say({t:'p',id:'b',p:{x:2,z:2,s:1}});assert.equal(lists.at(-1)[1].presence.say,'안녕하세요!');say('pong');say('{깨진 글');
 say({t:'bye',id:'a'});assert.deepEqual(lists.at(-1).map(p=>p.peer),['b']);
 made[0].onclose();assert.equal(lists.at(-1).length,0);waits[0]();assert.equal(made.length,2);c.leave();made[1].onclose();assert.equal(waits.length,1);
});
