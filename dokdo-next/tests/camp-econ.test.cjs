'use strict';
// 힐링 2·3단계 계산: 레벨 곡선, 하루 상한, 장소 열림, 환영 선물, 낚시·교환·요리.
const test = require('node:test');
const assert = require('node:assert/strict');
const E = require('../camp/heal-econ.js');
const F = require('../assets/fishing.js');

const fresh = () => E.tidy({ c: 0, t: 0, own: 0, on: 0, pass: 0, seen: [] });
const D = '2026-11-08';

test('level curve is 60×(L-1)² as approved', () => {
  assert.deepEqual([2, 5, 10, 20, 50].map(E.xpFor), [60, 960, 4860, 21660, 144060]);
  assert.equal(E.levelOf(0), 1);
  assert.equal(E.levelOf(59), 1);
  assert.equal(E.levelOf(60), 2);
  for (let L = 1; L <= 120; L++) { assert.equal(E.levelOf(E.xpFor(L)), L); assert.equal(E.levelOf(E.xpFor(L) - 1), Math.max(1, L - 1)); }
});

test('past school XP counts toward the level and is only read', () => {
  const school = { xp: 970, m: {} }, raw = JSON.stringify(school);
  assert.equal(E.schoolXp(raw), 970);
  assert.equal(E.schoolXp(school), 970);
  assert.equal(raw, JSON.stringify(school), 'school record untouched');
  for (const bad of [null, '', '{', '{"xp":-5}', '{"xp":"9"}', { xp: NaN }]) assert.equal(E.schoolXp(bad), 0);
  const st = fresh();
  assert.equal(E.level(st, 970).L, 5);
});

test('daily caps: games 100, cleanup 50, reset on the next Korean day', () => {
  const st = fresh();
  let g = 0; for (let i = 0; i < 50; i++) g += E.earn(st, 'game', 7, D);
  assert.equal(g, 100);
  let c = 0; for (let i = 0; i < 30; i++) c += E.pickup(st, D);
  assert.equal(c, 50);
  assert.equal(st.hx, 150);
  assert.equal(E.earn(st, 'game', 10, '2026-11-09'), 10);
  assert.equal(E.pickup(st, '2026-11-09'), 5);
  assert.equal(E.kstDay(Date.parse('2026-11-08T15:30:00Z')), '2026-11-09', 'Korean midnight');
});

test('places open by level, and places already bought stay open', () => {
  // 11/20 교수님: 동도 선착장은 처음부터 열려 있고 체험이 여기서 시작한다(Lv5 → Lv1). 새 기록도 선착장에 갈 수 있다.
  assert.deepEqual(E.PLACES.map((p) => [p[0], p[1]]), [['sea', 1], ['dock', 1], ['stay', 10], ['camp', 20]]);
  assert.ok(E.open('sea', 1, 0));
  assert.ok(E.open('dock', 1, 0), 'a fresh save can go to the dock');
  assert.ok(E.open('dock', E.level(fresh(), 0).L, fresh().pass));
  assert.ok(!E.open('stay', 9, 0));
  assert.ok(E.open('stay', 1, 2), 'bought 서도 before stays open');
  assert.ok(E.open('camp', 1, 1), 'bought 동도 정상 before stays open');
  assert.ok(E.open('dock', 1, 2) && E.open('dock', 1, 1), 'anyone who bought a place in phase 1 also has the lower 선착장');
  assert.equal(E.nextPlace(1, 0)[0], 'stay');
  assert.equal(E.nextPlace(5, 0)[0], 'stay');
  assert.equal(E.nextPlace(5, 2)[0], 'camp');
  assert.equal(E.nextPlace(1, 2)[0], 'camp');
  assert.equal(E.nextPlace(20, 0), null);
});

test('welcome gift is 100 대황 once, and 대황 is separate from the level', () => {
  const st = fresh();
  assert.equal(E.welcome(st), 100);
  assert.equal(E.welcome(st), 0);
  assert.equal(st.c, 100);
  assert.equal(st.hx, 0, '대황 does not raise the level');
});

test('old phase-1 saves load without losing anything', () => {
  const old = { c: 37, t: 52, own: 3, on: 1, pass: 2, seen: ['선착장'], qD: '2026-11-07', qN: 2, rD: '', rN: 0 };
  const st = E.tidy({ ...old });
  for (const k of Object.keys(old)) assert.deepEqual(st[k], old[k], k);
  assert.deepEqual(st.fish, {});
  assert.equal(st.gd, 0, 'old saves have not seen the guide yet');
  assert.equal(E.tidy({ gd: 1 }).gd, 1, 'guide done stays done');
  assert.equal(E.tidy({ gd: 2 }).gd, 2, 'a brand-new save keeps its guide-pending mark');
  assert.equal(E.tidy({ gd: 'x' }).gd, 0);
  const bad = E.tidy({ fish: { jari: 2, '<img>': 3, sora: -1, malj: 1.5 }, hx: -9 });
  assert.deepEqual(bad.fish, { jari: 2 });
  assert.equal(bad.hx, 0);
});

test('fishing pool uses the checked fishing data: fish, shellfish and 대황·감태; no juveniles, deep shrimp, protected coral or unsourced 미역', () => {
  const list = E.pool(F.SP, F.starsOf);
  assert.equal(list.length, E.FISH_IDS.length);
  for (const f of list) {
    const s = F.SP.find((x) => x.id === f.id);
    assert.equal(f.name, s.name);
    assert.ok(['A', 'B', 'C'].includes(s.zone), f.id);
    assert.ok(!/어린/.test(s.name), f.id);
    assert.ok(['fish', 'shell', 'conch', 'weed'].includes(s.kind), f.id);
    assert.ok(s.src && s.src.length, f.id + ' has a source');
    assert.ok(f.star >= 1 && f.star <= 5);
  }
  assert.ok(list.some((f) => f.id === 'daehwang') && list.some((f) => f.id === 'gamtae') && list.some((f) => f.id === 'jeonbok'));
  assert.ok(!list.some((f) => /미역/.test(f.name)));
  // 드문 것일수록 덜 나온다
  const n = {}; for (let i = 0; i < 10000; i++) { const f = E.pick(list, i / 10000); n[f.star] = (n[f.star] || 0) + 1; }
  const stars = Object.keys(n).map(Number).sort();
  assert.ok(n[stars[0]] > n[stars[stars.length - 1]]);
});

test('ten catches a day, exchange and cooking', () => {
  const st = fresh(), list = E.pool(F.SP, F.starsOf), jari = list.find((f) => f.id === 'jari');
  let got = 0; for (let i = 0; i < 15; i++) if (E.land(st, jari, D)) got++;
  assert.equal(got, E.CATCH_DAY);
  assert.equal(E.catchesLeft(st, D), 0);
  assert.equal(E.catchesLeft(st, '2026-11-09'), E.CATCH_DAY);
  assert.equal(st.fish.jari, 10);
  assert.equal(E.sell(st, jari), E.SELL[jari.star]);
  assert.equal(st.fish.jari, 9);
  // 모닥불 없이는 구이만, 모닥불이 있으면 매운탕까지
  // 요리 자리: 동도 선착장과 동도 정상 캠핑(11/08 교수님 승인)
  assert.deepEqual(E.COOK_AT, ['dock', 'camp']);
  assert.deepEqual(E.menu(0).map((m) => m.id), ['grill']);
  assert.deepEqual(E.menu(1).map((m) => m.id), ['grill', 'stew']);
  const grill = E.MENU[0], stew = E.MENU[1];
  assert.equal(E.cook(st, jari, stew, 0, '2026-11-09'), null, 'no stew without the fire');
  const r = E.cook(st, jari, grill, 0, '2026-11-09');
  assert.equal(r.name, '자리돔 구이');
  assert.equal(st.fish.jari, 8);
  assert.equal(E.cook(st, jari, stew, 1, '2026-11-09').name, '자리돔 매운탕');
  assert.equal(st.fish.jari, 6);
  const empty = fresh();
  assert.equal(E.sell(empty, jari), 0);
  assert.equal(E.cook(empty, jari, grill, 0, D), null);
});

test('healing page loads the fishing data and the calculator before healing.js and uses them', () => {
  const fs = require('node:fs'), path = require('node:path');
  const page = fs.readFileSync(path.join(__dirname, '..', 'camp', 'index.html'), 'utf8');
  const js = fs.readFileSync(path.join(__dirname, '..', 'camp', 'healing.js'), 'utf8');
  const at = (f) => page.indexOf(f);
  assert.ok(at('../assets/fishing.js') > 0 && at('../assets/fishing.js') < at('./healing.js'));
  assert.ok(at('./heal-econ.js') > 0 && at('./heal-econ.js') < at('./healing.js'));
  assert.match(js, /const EC=window\.DokdoHealEcon,FD=window\.DokdoFishing;EC\.tidy\(st\)/);
  assert.match(js, /const opened=m=>creator\|\|!PASS\[m\]\|\|EC\.open\(m,LV\(\)\.L,st\.pass\)/);
  // 스쿨 기록은 읽기만 한다
  assert.doesNotMatch(js, /save\('dokdo-korea-school-cinematic-v1'/);
  assert.doesNotMatch(js, /localStorage\.setItem\('dokdo-korea-school-cinematic-v1'/);
  // 동도 선착장 자리와 메뉴
  for (const id of ['e-dock', 'v-dock']) assert.ok(page.includes('id="' + id + '"'), id);
  assert.ok(page.includes('<button data-d="f" aria-selected="false">낚시·교환소</button>'));
});

test('lesson result offers one line to go to Dokdo, separate from the playground action', () => {
  const fs = require('node:fs'), path = require('node:path');
  const v3 = fs.readFileSync(path.join(__dirname, '..', 'assets', 'school-v3.js'), 'utf8');
  assert.match(v3, /sea\.className='v3-result-sea'/);
  assert.match(v3, /sea\.href=live\?'\.\/camp\/':'https:\/\/dokdo-school-v2\.vercel\.app\/dokdo-next\/camp\/'/);
});

test('대황 becomes currency right away; 감태 goes to the exchange; seaweed is not cooked', () => {
  const st = fresh(), list = E.pool(F.SP, F.starsOf), dh = list.find((f) => f.id === 'daehwang'), gt = list.find((f) => f.id === 'gamtae');
  const r = E.land(st, dh, D);
  assert.equal(r.coin, 1);
  assert.equal(st.fish.daehwang, undefined, 'not stored');
  assert.equal(E.land(st, gt, D).coin, 0);
  assert.equal(st.fish.gamtae, 1);
  assert.equal(E.unit(gt), '묶음');
  assert.equal(E.cook(st, gt, E.MENU[0], 1, D), null);
  assert.equal(E.sell(st, gt), E.SELL[gt.star]);
});

test('the rod grows with school XP only a little: wider lime zone by tens of percent, one extra life only at the top', () => {
  assert.deepEqual([0, 99, 100, 299, 300, 599, 600, 99999].map(x => E.rod(x).n), [0, 0, 1, 1, 2, 2, 3, 3]);
  assert.deepEqual(E.RODS.map(r => r.wide), [1, 1.1, 1.2, 1.3]);
  assert.deepEqual(E.RODS.map(r => r.lives), [0, 0, 0, 1]);
  assert.equal(E.rod(0).next.xp, 100); assert.equal(E.rod(600).next, null);
  for (const bad of [undefined, null, NaN, -5, 'x', Infinity]) assert.equal(E.rod(bad).n, 0);
  // 가장 좋은 낚싯대여도 별 5개의 칸은 화면의 6분의 1이 안 된다(너무 쉽지 않게).
  assert.ok(F.BAR[5] * E.RODS[3].wide < 1 / 6);
});

test('each catch fights at its own star, not at five stars (12/21: 21 pupils could not land a single one)', () => {
  const list = E.pool(F.SP, F.starsOf);
  for (const f of list) {
    assert.equal(F.starsOf(f), f.star, f.id);
    const g = F.startFight(f, 100, false);
    assert.equal(g.need, F.NEED[f.star], f.id); assert.equal(g.zw, F.BAR[f.star], f.id); assert.equal(g.speed, F.SPEED[f.star], f.id);
  }
  assert.ok(list.some((f) => F.startFight(f, 100, false).need === 2), 'the easy ones need two hits');
});

test('rod improves by three right answers in a row, on top of what school XP gives (12/21)', () => {
  assert.equal(E.ROD_STREAK, 3);
  assert.deepEqual([0, 1, 2, 3, 9].map(u => E.rod(0, u).n), [0, 1, 2, 3, 3]);
  assert.deepEqual([E.rod(100, 1).n, E.rod(300, 5).n, E.rod(600, 0).n], [2, 3, 3]);
  assert.equal(E.rod(0, 1).base, 0);
  for (const bad of [undefined, null, NaN, -2, 'x']) assert.equal(E.rod(0, bad).n, 0);
  const st = fresh();
  assert.deepEqual(E.rodAnswer(st, true, 0), { up: false, streak: 1, max: false });
  assert.deepEqual(E.rodAnswer(st, true, 0), { up: false, streak: 2, max: false });
  // 틀리면 처음부터 다시 센다.
  assert.deepEqual(E.rodAnswer(st, false, 0), { up: false, streak: 0, max: false });
  assert.equal(st.ru, 0);
  E.rodAnswer(st, true, 0); E.rodAnswer(st, true, 0);
  assert.deepEqual(E.rodAnswer(st, true, 0), { up: true, streak: 0, max: false });
  assert.deepEqual([st.ru, st.rs, E.rod(0, st.ru).name], [1, 0, '튼튼한 낚싯대']);
  // 가장 좋은 낚싯대가 되면 더 오르지 않는다.
  for (let i = 0; i < 6; i++) E.rodAnswer(st, true, 0);
  assert.equal(st.ru, 3);
  assert.deepEqual(E.rodAnswer(st, true, 0), { up: false, streak: 0, max: true });
  assert.equal(st.ru, 3);
});

test('net: full at 30 minutes, one fewer every 6 minutes, empty from 60 (12/21)', () => {
  assert.deepEqual(E.NET, { READY: 30, FIRST: 3, FULL: 5, LEAK: 6 });
  assert.deepEqual([0, 29.9, 30, 35.9, 36, 40, 47.9, 48, 50, 54, 59.9, 60, 600].map(m => E.netCount(m, false)), [-1, -1, 5, 5, 4, 4, 3, 2, 2, 1, 1, 0, 0]);
  // 첫 그물만 3분이면 찬다.
  assert.deepEqual([2.9, 3, 9, 32.9, 33].map(m => E.netCount(m, true)), [-1, 5, 4, 1, 0]);
  for (const bad of [undefined, NaN, -1]) assert.equal(E.netCount(bad, false), -1);
  const list = E.pool(F.SP, F.starsOf), seed = 1766300000000;
  const full = E.netFish(list, seed, 30, false);
  assert.equal(full.length, 5);
  assert.ok(full.every(f => f.kind !== 'weed' && !E.DIRECT[f.id]));
  // 다시 열어도 같은 것이 들어 있다.
  assert.deepEqual(E.netFish(list, seed, 31, false).map(f => f.id), full.map(f => f.id));
  // 늦으면 좋은 것부터 빠져나간다.
  const late = E.netFish(list, seed, 50, false);
  assert.deepEqual(late.map(f => f.id), full.slice(0, 2).map(f => f.id));
  assert.ok(Math.max(...late.map(f => f.star)) <= Math.min(...full.slice(2).map(f => f.star)));
  assert.deepEqual(E.netFish(list, seed, 60, false), []);
  assert.deepEqual(E.netFish(list, seed, 10, false), []);
  // 고르게 뽑으므로 여러 번 던지면 별 4개 이상도 든다.
  let big = 0; for (let i = 1; i <= 200; i++) big += E.netFish(list, seed + i * 977, 30, false).filter(f => f.star >= E.BIG_STAR).length;
  assert.ok(big > 0);
  const st = fresh(); E.roll(st, D); st.ntAt = seed; st.fN = 10;
  const r = E.netHaul(st, full, D);
  assert.equal(r.n, 5);
  assert.equal(Object.values(st.fish).reduce((a, b) => a + b, 0), 5);
  // 하루 낚시 10마리와는 따로 센다. 던진 시각은 지우고 던진 횟수를 올린다.
  assert.deepEqual([st.fN, st.ntAt, st.ntN, st.fT], [10, 0, 1, 5]);
  assert.ok(st.xG <= E.CAP.game);
});

test('angler rank grows with the number landed (12/21)', () => {
  assert.deepEqual([0, 4, 5, 19, 20, 50, 100, 199, 200, 9999].map(n => E.rank(n).i), [0, 0, 1, 1, 2, 3, 4, 4, 5, 5]);
  assert.deepEqual([E.rank(0).name, E.rank(200).name], ['새내기 낚시꾼', '독도 낚시왕']);
  assert.deepEqual([E.rank(7).next, E.rank(7).nextName, E.rank(200).next], [20, '동네 낚시꾼', null]);
  for (const bad of [undefined, NaN, -3, 'x']) assert.equal(E.rank(bad).i, 0);
  const st = fresh(), f = E.pool(F.SP, F.starsOf)[0];
  E.land(st, f, D); E.land(st, f, D);
  assert.equal(st.fT, 2);
  // 옛 기록에는 칸이 없다: 0에서 시작하고 다른 값은 그대로다.
  const old = E.tidy({ c: 7, t: 7, fish: { jari: 3 }, seen: [] });
  assert.deepEqual([old.fT, old.ru, old.rs, old.ntAt, old.ntN, old.c, old.fish.jari], [0, 0, 0, 0, 0, 7, 3]);
});

test('world grades follow the level, open one boat and one T-shirt each, and never take a boat away', () => {
  assert.deepEqual(E.GRADES.map(g => g.lv), [1, 5, 10, 15, 20]);
  assert.deepEqual([1, 4, 5, 9, 10, 15, 20, 99].map(L => E.grade(L).i), [0, 0, 1, 1, 2, 3, 4, 4]);
  assert.equal(E.boatOf(1, 'raft'), 'raft'); assert.equal(E.boatOf(1, 'small'), 'small', 'someone who already sails keeps the sailing boat');
  assert.equal(E.boatOf(6, 'raft'), 'small'); assert.equal(E.boatOf(12, 'small'), 'mid'); assert.equal(E.boatOf(2, 'small', 'big'), 'big'); assert.equal(E.boatOf(15, 'small', 'ufo'), 'big');
  assert.deepEqual([0, 1, 2, 3].map(i => [1, 5, 10, 15].map(L => E.topOpen(i, L))), [[true, true, true, true], [false, true, true, true], [false, false, true, true], [false, false, false, true]]);
});
