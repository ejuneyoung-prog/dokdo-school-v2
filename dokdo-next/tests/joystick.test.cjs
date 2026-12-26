const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const J=require('../assets/joystick.js'),read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
test('조이스틱: 살짝 스친 것은 움직임으로 보지 않는다',()=>{
 for(const[x,y]of[[0,0],[5,0],[-4,5]])assert.deepEqual(J.vector(x,y,50),{x:0,y:0,on:false});
});
test('조이스틱: 민 쪽으로, 많이 밀수록 세게, 아무리 밀어도 1을 넘지 않는다',()=>{
 const right=J.vector(30,0,50),more=J.vector(45,0,50),far=J.vector(300,-300,50);
 assert.ok(right.on&&right.x>0&&right.y===0&&more.x>right.x);
 assert.ok(Math.abs(Math.hypot(far.x,far.y)-1)<1e-9&&far.x>0&&far.y<0);
});
test('조이스틱: 화면 파일보다 먼저 불러오고, 아무것도 저장하거나 보내지 않는다',()=>{
 for(const[page,user]of[['camp/index.html','./healing.js'],['jaridom.html','./assets/jaridom.js']]){const t=read(page),a=t.indexOf('assets/joystick.js'),b=t.indexOf('src="'+user+'"');assert.ok(a>0&&b>a,page);assert.ok(t.includes('assets/joystick.css'),page)}
 assert.doesNotMatch(read('assets/joystick.js'),/localStorage|sessionStorage|fetch\(|sendBeacon|XMLHttpRequest|WebSocket/);
});
