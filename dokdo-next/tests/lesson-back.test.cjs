// #92 The lesson back-button guard must never change the address: shared links and QR targets stay as they are.
const test=require('node:test'),assert=require('node:assert'),fs=require('node:fs'),path=require('node:path');
const src=fs.readFileSync(path.join(__dirname,'..','assets','school-v3.js'),'utf8');

test('lesson back guard holds one same-address history entry',()=>{
 const calls=[...src.matchAll(/history\.pushState\(([^)]*)\)/g)].map(m=>m[1]);
 assert.equal(calls.length,1,'exactly one pushState call in the V3 layer');
 assert.equal(calls[0].replace(/\s/g,''),"{dokdoLesson:1},''",'pushState passes no URL argument');
 assert.ok(!/history\.replaceState\(/.test(src),'the V3 layer does not rewrite the address');
});

test('declining the leave question keeps the lesson and re-holds the entry',()=>{
 assert.match(src,/if\(App\.view\('home'\)===false\)holdLessonBack\(\);/);
});

test('leaving by a button drops only an entry this guard created',()=>{
 assert.match(src,/history\.state&&history\.state\.dokdoLesson\)\{lessonBackSkip=true;history\.back\(\);\}/);
});
