const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const root=path.join(__dirname,'..');
test('독도 코리아 월드 주소를 카톡에 보내면 제목·설명·그림이 보인다',()=>{
  // 이 페이지는 앞부분에 큰 글꼴이 있어, 미리보기 정보가 맨 앞에 있어야 읽힌다.
  const head=fs.readFileSync(path.join(root,'camp/index.html')).subarray(0,4096).toString('utf8');
  for(const k of ['og:title','og:description','og:image','og:url'])assert.match(head,new RegExp('property="'+k+'" content="[^"]+"'),k);
  const url=head.match(/property="og:image" content="https:\/\/dokdo-school-v2\.vercel\.app\/dokdo-next\/([^"]+)"/);
  assert.ok(url);const size=fs.statSync(path.join(root,url[1])).size;assert.ok(size>20000&&size<500000,'그림 크기 '+size);
});
