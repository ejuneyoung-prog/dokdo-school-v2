// 해와 달(camp/heaven.js), 새 월드의 파도와 모형 파일(camp/world3d.js, world.bin, fleet.bin)을 확인합니다.
// 기준값은 천문 계산 도구 ephem으로 따로 구한 독도의 값이다(2026-12-31).
const { test } = require('node:test'), a = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const H = require('../camp/heaven.js'), W = require('../camp/world3d.js'), dir = path.join(__dirname, '../camp');
const kst = s => Date.parse(s + '+09:00'), near = (t, s, min) => a.ok(Math.abs(t - kst(s)) < min * 6e4, new Date(t).toISOString() + ' ≠ ' + s);
test('독도의 일출과 일몰 시각', () => {
  const n = kst('2026-12-31T12:00:00'); near(H.sunrise(n), '2026-12-31T07:26:00', 2); near(H.sunset(n), '2026-12-31T17:04:00', 2);
  // 하루 중 언제 물어도 그날의 값
  near(H.sunrise(kst('2026-12-31T00:20:00')), '2026-12-31T07:26:00', 2); near(H.sunset(kst('2026-12-31T23:40:00')), '2026-12-31T17:04:00', 2);
  const s = H.sun(H.sunrise(n)), e = H.sun(H.sunset(n)); a.ok(H.dir(s)[0] > .7, '동쪽에서 뜬다'); a.ok(H.dir(e)[0] < -.7, '서쪽으로 진다');
});
test('달의 모양과 크기는 날짜를 따른다', () => {
  const m = H.moon(kst('2026-12-31T12:00:00')); a.equal(H.phase(m.age), '하현달'); a.ok(m.lit > .4 && m.lit < .55, m.lit);
  const seen = new Set(); let lo = 9, hi = 0;
  for (let i = 0; i < 60; i++) { const q = H.moon(kst('2026-12-01T12:00:00') + i * 432e5); seen.add(H.phase(q.age)); a.ok(q.lit >= 0 && q.lit <= 1 && q.km > 355000 && q.km < 408000, JSON.stringify(q)); const z = H.size(q.km); lo = Math.min(lo, z); hi = Math.max(hi, z); }
  for (const p of ['초승달', '상현달', '보름달', '하현달']) a.ok(seen.has(p), p); a.ok(hi - lo > .06 && hi < 1.1 && lo > .9, lo + '~' + hi);
});
test('파도는 선착장 위로 넘치지 않고, 배는 파도를 따라 조금만 기운다', () => {
  let top = 0, tip = 0;
  for (let i = 0; i < 6000; i++) { const x = (i * 37) % 900 - 450, z = (i * 53) % 700 - 350, t = i * .37; top = Math.max(top, Math.abs(W.waveAt(x, z, t, 1))); const q = W.tilt(x, z, i, t, 1); tip = Math.max(tip, Math.abs(q.pitch), Math.abs(q.roll)); }
  a.ok(top > .8 && top < 2.6, top); a.ok(tip < .35, tip);
});
test('블렌더 모형 파일: 섬과 배 네 척, 휴대폰에 맞는 무게', () => {
  let all = 0;
  for (const [f, names] of [['world.bin', ['island', 'raft_hull', 'raft_sail', 'small_hull', 'small_sail']], ['fleet.bin', ['mid_hull', 'mid_sail', 'big_hull', 'big_sail']]]) {
    const b = fs.readFileSync(path.join(dir, f)), m = W.parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)); a.deepEqual(Object.keys(m).sort(), names.sort()); a.ok(b.length < 1024 * 1024, f + ' ' + b.length); all += b.length;
    for (const k in m) { const e = m[k]; a.equal(e.pos.length, e.n * 4); a.equal(e.idx.length, e.i); a.ok(e.idx.every(i => i < e.n), k); if (/hull/.test(k)) a.ok(e.deck[0] > 0 && e.mast[1] > e.deck[0], k); }
    if (m.island) { a.ok(m.island.i / 3 <= 60000); a.ok(m.island.lo[1] + m.island.size[1] > 150, '대한봉 높이'); }
  }
  a.ok(all < 1.5 * 1024 * 1024);
});
test('날씨 탭: 예보값이라고 밝히고, 위치·이름을 보내지 않으며, 실패해도 멈추지 않는다', () => {
  const s = fs.readFileSync(path.join(dir, 'sky-ui.js'), 'utf8'), h = fs.readFileSync(path.join(dir, 'index.html'), 'utf8');
  a.match(s, /예보값\(관측값이 아니에요\)/); a.doesNotMatch(s, /geolocation|nickname/); a.match(s, /credentials:'omit',referrerPolicy:'no-referrer'/); a.match(s, /\.catch\(\(\)=>null\)/);
  a.match(h, /connect-src 'self' https:\/\/api\.open-meteo\.com https:\/\/marine-api\.open-meteo\.com;/);
  const o = f => h.indexOf('src="./' + f); a.ok(o('heaven.js') < o('world3d.js') && o('world3d.js') < o('healing.js') && o('healing.js') < o('sky-ui.js'));
});
