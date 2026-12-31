import test from'node:test';import assert from'node:assert/strict';import{createRequire}from'node:module';
import{tidy,pickRoom,goodCode,newCode,goodOrigin,AUTO_CAP,LINK_CAP,ALL_CAP,PHRASES}from'../src/rules.js';
const app=createRequire(import.meta.url)('../../dokdo-next/camp/room.js');
test('이름과 자유 문장은 서버를 지나가지 못한다',()=>{
 const p=tidy(JSON.stringify({x:1.26,z:2,r:.5,h:.3,k:300,v:'dock',s:2,n:'홍길동',say:'연락처'}));
 assert.deepEqual(p,{x:1.3,z:2,r:.5,h:.3,k:44,v:'dock',s:2});
});
test('모양이 틀린 소식은 버린다',()=>{
 for(const bad of['','{','[]','null','{"x":"1","z":2}','{"x":1}','{"x":1,"z":2,"n":"'+'가'.repeat(300)+'"}'])assert.equal(tidy(bad),null,bad.slice(0,20));
 assert.deepEqual(tidy('{"x":99999,"z":-99999,"v":"school","s":99}'),{x:3000,z:-3000,r:0,h:.5,k:0,v:'',s:0});
});
test('북적이는 바다로 모으고, 친구 주소를 먼저 따른다',()=>{
 assert.equal(pickRoom(new Map([['aaaaa',3],['bbbbb',9],['ccccc',AUTO_CAP]])),'bbbbb');
 assert.equal(pickRoom(new Map([['ccccc',AUTO_CAP]]),'ccccc'),'ccccc');
 assert.notEqual(pickRoom(new Map([['ccccc',LINK_CAP]]),'ccccc'),'ccccc');
 assert.ok(goodCode(pickRoom(new Map())));assert.equal(pickRoom(new Map([['aaaaa',ALL_CAP]])),null);
 assert.ok(goodCode(newCode()));assert.ok(!goodCode('../ab'));
});
test('우리 주소에서 온 연결만 받는다',()=>{
 assert.ok(goodOrigin('https://dokdo-school-v2.vercel.app'));assert.ok(goodOrigin('https://dokdo-school-v2-abc123-dokdo-korea.vercel.app'));
 for(const o of[null,'','https://dokdo-school-v2.vercel.app.evil.com','https://evil-dokdo-korea.vercel.app','http://127.0.0.1:80'])assert.ok(!goodOrigin(o),String(o));
 assert.ok(goodOrigin('http://127.0.0.1:80',true));
});
test('앱과 서버의 인사 수, 주소 모양이 같다',()=>{assert.equal(app.SAY.length-1,PHRASES);const c=newCode();assert.equal(app.wanted('?with='+c),c);assert.equal(app.wanted('?with=<b>'),'')});

test('배 종류(b)는 정해진 1~3만 전하고, 없거나 엉뚱하면 뺀다', () => {
  const t = b => tidy(JSON.stringify({ x: 1, z: 2, b }));
  assert.equal(t(3).b, 3); for (const b of [0, 4, -1, 1.5, '2', null, undefined]) assert.ok(!('b' in t(b)), String(b));
});
