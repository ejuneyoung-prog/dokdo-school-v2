const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const root=path.join(__dirname,'..');
// 캠퍼스(메인)·스쿨·어드벤처·월드: 어느 주소를 카톡에 보내도 이름·설명·그림이 보인다.
for(const [file,name] of [['index.html','캠퍼스'],['school/index.html','스쿨'],['games.html','어드벤처'],['camp/index.html','월드']])
test('독도 코리아 '+name+' 주소를 카톡에 보내면 제목·설명·그림이 보인다',()=>{
  // 월드는 앞부분에 큰 글꼴이 있어, 미리보기 정보가 맨 앞에 있어야 읽힌다.
  const head=fs.readFileSync(path.join(root,file)).subarray(0,4096).toString('utf8');
  assert.match(head,new RegExp('property="og:title" content="독도 코리아 '+name+'"'));
  for(const k of ['og:description','og:image','og:url'])assert.match(head,new RegExp('property="'+k+'" content="[^"]+"'),k);
  const url=head.match(/property="og:image" content="https:\/\/dokdo-school-v2\.vercel\.app\/dokdo-next\/([^"]+)"/);
  assert.ok(url);const size=fs.statSync(path.join(root,url[1])).size;assert.ok(size>20000&&size<500000,'그림 크기 '+size);
});
