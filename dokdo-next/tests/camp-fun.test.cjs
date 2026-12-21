'use strict';
// 위탁 3호 ④: 황당한 것, 몸개그 확률, 말장난 문장. 표와 주사위만 본다(화면은 tests/camp-healing.py의 fun).
const test = require('node:test');
const a = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const F = require('../camp/fun.js'), E = require('../camp/heal-econ.js');
const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const lines = Object.values(F.QUIP).flat().concat(Object.values(F.SAY), F.ODD.map(x => x.name));

test('odd finds sell for more than any fish, and selling never goes below zero', () => {
  const top = Math.max(...Object.values(E.SELL));
  for (const x of F.ODD) a.ok(x.coin > top, x.name);
  const st = { c: 3, t: 3 }; a.equal(F.sellOdd(st, 'boot'), 0); a.equal(st.c, 3);
  a.equal(F.keepOdd(st, F.byId('boot')), 1); a.equal(F.keepOdd(st, F.byId('boot')), 2); a.equal(F.keepOdd(st, null), 0);
  a.deepEqual(F.have(st).map(x => [x.id, x.n]), [['boot', 2]]);
  a.equal(F.sellOdd(st, 'boot'), 10); a.equal(F.sellOdd(st, 'boot'), 10); a.equal(F.sellOdd(st, 'boot'), 0);
  a.deepEqual([st.c, st.t, st.odd], [23, 23, {}]); a.equal(F.sellOdd(st, 'nope'), 0);
});

test('saved odd counts are cleaned: unknown ids, negatives and junk are dropped, old records get an empty shelf', () => {
  a.deepEqual(F.tidy({}).odd, {}); a.deepEqual(F.tidy({ odd: 'x' }).odd, {});
  a.deepEqual(F.tidy({ odd: { boot: 2, umbrella: -1, oldcoin: 1.5, hack: 9, __proto__: 1 } }).odd, { boot: 2 });
  a.equal(F.tidy({ odd: { boot: 5000 } }).odd.boot, 99);
});

test('gags are rare, and the dice are plain thresholds', () => {
  for (const [k, p] of Object.entries(F.P)) a.ok(p > 0 && p <= .5, k);
  a.ok(F.P.oddFish <= .1 && F.P.bootTrap <= .1 && F.P.gull <= .05);
  a.equal(F.oddOnFish(F.P.oddFish, 0), null); a.equal(F.oddOnFish(0, 0).id, 'umbrella'); a.equal(F.oddOnFish(0, .999).id, 'oldcoin');
  a.equal(F.bootOnTrap(F.P.bootTrap), null); a.equal(F.bootOnTrap(0).id, 'boot');
  a.equal(F.jackpot(8, 5, false), true); a.equal(F.jackpot(3, 3, false), false); a.equal(F.jackpot(1, 1, true), true);
});

test('wordplay: fits the speech bubble, never repeats back to back, and every situation has a line', () => {
  for (const [k, l] of Object.entries(F.QUIP)) { a.ok(l.length >= 2, k); for (const x of l) a.ok(x.length <= 30, x); }
  for (const k of Object.keys(F.QUIP)) for (const last of F.QUIP[k]) for (const r of [0, .5, .999]) a.notEqual(F.quip(k, r, last), last);
  a.equal(F.quip('none', 0, ''), '');
});

test('wordplay stays clean: no real swear words, no drawn-out or bleeped openings, aimed at things only, no Japanese place names', () => {
  const BAD = new RegExp(read('camp/healing.js').match(/const BAD=\/(.+?)\/i;/)[1], 'i');
  const SWEAR = /년|옘병|염병|썅|쌍|놈|씨[발팔]|시[발팔]|새끼|지랄|병신|젠장|빌어먹|개[가-힣]?[자새]/;
  const PEOPLE = /너|니가|네가|엄마|아빠|애미|애비|선생|일본|중국|미국|한국인|외국|뚱|못생|바보|멍청|늙|장애|여자|남자/;
  for (const x of lines) { const q = x.replace(/[\s.,!?~_*^-]/g, ''); a.doesNotMatch(q, BAD, x); a.doesNotMatch(q, SWEAR, x); a.doesNotMatch(x, PEOPLE, x); a.doesNotMatch(x, /…|\.\.\.|삐|[ㄱ-ㅎ]/, x); }
  // 12/21 교수님: 소리가 욕과 비슷한 말장난도 넣지 않는다(초등학생이 낚시에 실패했을 때 욕처럼 들렸다).
  for (const x of lines) a.doesNotMatch(x, /시베리아|십장생|개나리|귤|신발끈|시베리안|수박|식빵|조카|에라이/, x);
});

test('the camp page loads fun.js before fun-ui.js after healing.js, and the fun files send nothing and store nothing themselves', () => {
  const html = read('camp/index.html'), at = n => html.indexOf('<script src="./' + n + '"></script>');
  a.ok(at('healing.js') > 0 && at('healing.js') < at('fun.js') && at('fun.js') < at('fun-ui.js'));
  for (const f of ['camp/fun.js', 'camp/fun-ui.js']) a.doesNotMatch(read(f), /fetch\(|XMLHttpRequest|sendBeacon|WebSocket|localStorage|new Audio|\.mp3/);
});
