'use strict';
// 독도 리듬 놀이(시제품): 판정·점수 규칙, 노트 파일, 화면이 아무것도 보내지 않는지.
const test = require('node:test');
const a = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ROOT = path.join(__dirname, '..');
const read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');
const R = require('../assets/rhythm.js');
const CHARTS = require('../assets/rhythm-charts.js');

test('timing windows: perfect 45ms, great 90ms, good 135ms, otherwise no hit', () => {
  a.equal(R.judge(0), 'perfect'); a.equal(R.judge(-45), 'perfect'); a.equal(R.judge(46), 'great');
  a.equal(R.judge(-90), 'great'); a.equal(R.judge(120), 'good'); a.equal(R.judge(136), null); a.equal(R.judge(-500), null);
});

test('score is out of 1,000 and a hold counts head and tail', () => {
  const notes = [[1000, 0, 0], [2000, 1, 800]];
  a.equal(R.totalOf(notes), 3);
  a.equal(R.MAX, 1000);
  a.equal(R.scoreOf({ perfect: 3, great: 0, good: 0, miss: 0 }, 3), 1000);
  a.equal(R.scoreOf({ perfect: 1, great: 1, good: 1, miss: 1 }, 4), 500);
  a.equal(R.scoreOf({ perfect: 0, great: 0, good: 0, miss: 3 }, 3), 0);
  a.equal(R.accuracy({ perfect: 1, great: 1, good: 1, miss: 1 }, 4), 50);
  a.equal(R.gradeOf(100, { perfect: 3, great: 0, good: 0, miss: 0 }), 'S+');
  a.equal(R.gradeOf(96, { perfect: 2, great: 1, good: 0, miss: 0 }), 'S');
  a.equal(R.gradeOf(69, null), 'D');
});

test('a run judges presses by lane, misses late notes, and checks hold release', () => {
  const run = R.createRun([[1000, 0, 0], [1500, 1, 0], [2000, 2, 1000], [3500, 3, 600]]);
  a.equal(run.press(0, 1010), 'perfect');
  a.equal(run.press(0, 1020), null, 'same note is not hit twice');
  a.equal(run.press(3, 1500), null, 'wrong lane does nothing');
  run.tick(1700); a.equal(run.counts.miss, 1, 'lane 1 passed the line');
  a.equal(run.press(2, 2060), 'great');
  run.release(2, 2500); a.equal(run.counts.miss, 2, 'hold let go too early');
  a.equal(run.press(3, 3500), 'perfect'); run.tick(4100); a.equal(run.counts.perfect, 3, 'hold kept to the end');
  a.equal(run.maxCombo, 2);
  a.ok(!run.done(4100)); a.ok(run.done(4500));
});

test('every chart is sorted, in four lanes, inside the song and playable', () => {
  a.equal(CHARTS.length, 3);
  const songs = read('assets/site-config.js');
  for (const s of CHARTS) {
    a.match(s.id, /^[a-z]{2,20}$/);
    a.ok(fs.existsSync(path.join(ROOT, s.file)), s.file);
    a.ok(songs.includes("f:'" + s.file + "',t:'" + s.title.replace(/'/g, "\\'") + "'") || songs.includes('f:\'' + s.file + '\',t:"' + s.title + '"'), s.title + ' keeps the app title of the same file');
    for (const lv of ['easy', 'normal']) {
      const n = s[lv];
      a.ok(R.validChart(n, s.duration), s.id + ' ' + lv);
      const perSec = n.length / (s.duration / 1000);
      a.ok(perSec > 0.4 && perSec < 3, s.id + ' ' + lv + ' density ' + perSec.toFixed(2));
      for (let i = 1; i < n.length; i++) {
        if (n[i][1] !== n[i - 1][1]) continue;
        a.ok(n[i][0] >= n[i - 1][0] + n[i - 1][2] + 100, s.id + ' ' + lv + ' notes in one lane do not overlap at ' + n[i][0]);
      }
      a.ok(n[0][0] >= 1000, 'first note leaves time to get ready');
    }
    a.ok(s.easy.length < s.normal.length, 'easy has fewer notes');
    for (const lv of ['easy', 'normal']) {
      const n = s[lv], per = [0, 1, 2, 3].map((l) => n.filter((x) => x[1] === l).length / n.length);
      a.ok(per.every((p) => p >= 0.15), s.id + ' ' + lv + ' uses all four lanes ' + per.map((p) => p.toFixed(2)));
    }
    a.ok(s.easy.filter((x) => x[2] > 0).length / s.easy.length <= 0.2, s.id + ' easy keeps long notes rare');
  }
});

test('charts are generated, not hand edited', () => {
  const src = read('assets/rhythm-charts.js');
  a.match(src, /tools\/rhythm\/make_chart\.py 가 만든 생성물/);
  a.ok(fs.existsSync(path.join(ROOT, 'tools/rhythm/make_chart.py')));
});

test('rhythm page sends nothing: no analytics, no outside hosts, records only on this device', () => {
  const page = read('rhythm.html'), js = read('assets/rhythm.js');
  a.doesNotMatch(page, /analytics|googletagmanager|google-analytics|kakao/i);
  a.match(page, /connect-src 'self';/);
  a.match(page, /script-src 'self';/);
  a.match(page, /href="\.\/privacy\.html"/);
  a.ok(page.includes('src="./assets/ui-language.js"') && page.includes('data-language-toggle'));
  a.doesNotMatch(js, /https?:\/\//);
  a.doesNotMatch(js, /DokdoAnalytics|sendBeacon|XMLHttpRequest/);
  a.match(js, /dk-rhythm-best-v2/);
  a.doesNotMatch(js, /dokdo-korea-school-cinematic-v1/, 'does not touch the school record');
});

test('stored records and settings are cleaned before use', () => {
  a.deepEqual(R.cleanPrefs({ level: 'hard', speed: 'warp', offset: 999, song: 7 }), { way: 'story', level: 'easy', speed: 'mid', offset: 400, song: '', vibe: true });
  a.equal(R.cleanPrefs({ vibe: false }).vibe, false, 'vibration can be turned off and stays off');
  a.deepEqual(R.cleanBest({ letsmove: { easy: { score: 5, acc: 50, grade: 'D', combo: 3 }, normal: { score: 630000, acc: 63 } }, '<x>': {} }), { letsmove: { easy: { score: 5, acc: 50, grade: 'D', combo: 3 } } });
  const mem = {}, st = R.createStore({ getItem: (k) => mem[k] ?? null, setItem: (k, v) => { mem[k] = v; } });
  st.set('k', { a: 1 }); a.deepEqual(st.get('k', null), { a: 1 });
  const broken = R.createStore({ getItem: () => { throw Error('blocked'); }, setItem: () => { throw Error('blocked'); } });
  a.equal(broken.get('k', 'd'), 'd'); a.equal(broken.set('k', 1), false);
});

test('playground lists the rhythm game as a plain link', () => {
  const games = read('assets/games.js');
  a.match(games, /<a class="quick q-rhythm" href="\.\/rhythm\.html">/);
  a.match(games, /href="\.\/rhythm\.html" id="rhythm-card-link"/);
  const lang = read('assets/ui-language.js');
  for (const k of ['독도 리듬 놀이', '리듬 놀이 시작', '자유 놀이 · 시제품']) a.ok(lang.includes('"' + k + '"'), k);
});

test('during play the rest of the page is inert, pausing lets go of held lanes, Space cannot restart', () => {
  const js = read('assets/rhythm.js'), page = read('rhythm.html');
  a.match(page, /<canvas id="board" tabindex="-1"/);
  a.match(js, /function setInert\(on\)/);
  a.match(js, /function pause\(\)\{if\(!playing\|\|paused\)return;releaseAll\(\);/);
  a.match(js, /if\(loading\|\|playing\)return;/);
  a.match(page, /data-en="With Bluetooth earphones, if the lights reach the line before the sound, press \+/);
});

test('vibration is offered only where the browser has it, and can be switched off', () => {
  const js = read('assets/rhythm.js'), page = read('rhythm.html'), css = read('assets/rhythm.css');
  a.match(page, /id="vibe-group"[^>]*hidden/);
  a.match(css, /\.r-group\[hidden\]\{display:none\}/);
  a.match(js, /typeof nav\.vibrate==='function'/);
  a.match(js, /if\(!canVibe\|\|!prefs\.vibe\)return;/);
});

test('each song carries its beats, and the screen pulses on them (not when motion is reduced)', () => {
  for (const s of CHARTS) {
    const b = s.beats, step = 60000 / s.bpm;
    a.ok(Array.isArray(b) && b.length > 50, s.id + ' has beats');
    for (let i = 1; i < b.length; i++) a.ok(b[i] - b[i - 1] > step * 0.8 && b[i] - b[i - 1] < step * 1.2, s.id + ' beat gap near the tempo at ' + b[i]);
    a.ok(b[0] <= s.easy[0][0] && b[b.length - 1] >= s.normal[s.normal.length - 1][0] - step, s.id + ' beats cover the notes');
    const on = s.normal.filter((n) => b.some((t, i) => Math.abs(n[0] - t) <= 2 || (i + 1 < b.length && Math.abs(n[0] - (t + b[i + 1]) / 2) <= 2))).length;
    a.equal(on, s.normal.length, s.id + ' every note sits on a beat or half beat');
  }
  const js = read('assets/rhythm.js');
  a.match(js, /const B=song\.beats\|\|\[\];/);
  a.match(js, /pulse=reduce\?0:/);
});

test('extreme level: starts easy, ends very fast, scored out of 2,000 (12/21)', () => {
  a.deepEqual(R.LEVELS, ['easy', 'normal', 'extreme']);
  a.deepEqual(R.MAXOF, { easy: 1000, normal: 1000, extreme: 2000 });
  for (const s of CHARTS) {
    const n = s.extreme;
    a.ok(R.validChart(n, s.duration), s.id + ' extreme');
    a.ok(n.length > s.normal.length * 1.4, s.id + ' extreme has many more notes');
    a.ok(n[0][0] >= 1000, 'first note leaves time to get ready');
    // 구간은 보통 노트의 처음과 끝을 기준으로 나눈다(만드는 도구와 같은 기준).
    const t0 = s.normal[0][0], t1 = s.normal[s.normal.length - 1][0], rate = (f, g) => n.filter((x) => x[0] >= t0 + (t1 - t0) * f && x[0] < t0 + (t1 - t0) * g).length / ((t1 - t0) * (g - f) / 1000);
    // 처음 15%는 쉬움 노트 그대로, 그다음은 보통 노트 그대로다.
    a.deepEqual(n.filter((x) => x[0] < t0 + Math.floor((t1 - t0) * 0.15)).map((x) => x[0]), s.easy.filter((x) => x[0] < t0 + Math.floor((t1 - t0) * 0.15)).map((x) => x[0]));
    a.ok(rate(0, 0.15) < 1.2 && rate(0.15, 0.35) < 2.8, s.id + ' opens gently');
    // 뒤로 갈수록 빨라지고 마지막 구간은 초당 5개가 넘는다.
    const parts = [rate(0, 0.15), rate(0.15, 0.35), rate(0.35, 0.6), rate(0.6, 0.8), rate(0.8, 1.0001)];
    for (let i = 1; i < parts.length; i++) a.ok(parts[i] > parts[i - 1], s.id + ' gets denser ' + parts.map((p) => p.toFixed(2)));
    a.ok(parts[4] > 5 && parts[4] < 6.5, s.id + ' finale ' + parts[4].toFixed(2));
    // 같은 줄을 연달아 빠르게 치게 하지 않는다(판정 폭 135ms의 두 배보다 넓게).
    for (let l = 0; l < 4; l++) { const L = n.filter((x) => x[1] === l); for (let i = 1; i < L.length; i++) a.ok(L[i][0] - L[i - 1][0] - L[i - 1][2] >= 2 * R.WIN.good, s.id + ' lane ' + l + ' at ' + L[i][0]); }
    const per = [0, 1, 2, 3].map((l) => n.filter((x) => x[1] === l).length / n.length);
    a.ok(per.every((p) => p >= 0.18), s.id + ' extreme uses all four lanes ' + per.map((p) => p.toFixed(2)));
    // 한 번에 치는 것은 많아야 둘(두 손)이다.
    const at = {}; for (const x of n) at[x[0]] = (at[x[0]] || 0) + 1;
    a.ok(Math.max(...Object.values(at)) <= 2);
    // 모든 노트는 박이나 그 4분의 1 자리에 있다.
    const b = s.beats;
    a.ok(n.filter((x) => x[0] >= t0 + (t1 - t0) * 0.35).every((x) => b.some((t, i) => i + 1 < b.length && [0, 1, 2, 3].some((j) => Math.abs(x[0] - (t + Math.floor((b[i + 1] - t) * j / 4))) <= 1))), s.id + ' extreme sits on the beat grid');
  }
  const c = { perfect: 10, great: 0, good: 0, miss: 0 };
  a.equal(R.scoreOf(c, 10, 'extreme'), 2000);
  a.equal(R.scoreOf(c, 10, 'normal'), 1000);
  a.equal(R.scoreOf(c, 10), 1000);
  a.equal(R.scoreOf({ perfect: 5, great: 0, good: 0, miss: 5 }, 10, 'extreme'), 1000);
  a.equal(R.cleanPrefs({ level: 'extreme' }).level, 'extreme');
  a.equal(R.cleanPrefs({ level: 'hard' }).level, 'easy');
  // 극한 기록은 2,000점까지, 쉬움·보통 기록은 1,000점까지만 받아들인다.
  a.deepEqual(R.cleanBest({ letsmove: { extreme: { score: 1800, acc: 90, grade: 'A', combo: 40 }, normal: { score: 1800, acc: 90 }, easy: { score: 2001, acc: 90 } }, history: { extreme: { score: 2001, acc: 100 } } }), { letsmove: { extreme: { score: 1800, acc: 90, grade: 'A', combo: 40 } } });
  const page = read('rhythm.html');
  a.match(page, /data-level="extreme"[^>]*>극한</);
});

// ── 새 방식과 마구 두드리기 막기 (2027-01-01) ──
function rng(seed) { let s = seed * 7919 + 1; return () => { s = (s * 48271) % 2147483647; return s / 2147483647; }; }
// 두드림 목록 [시각, 'p'|'r', 줄]을 시간 차례로 넣는다.
function feed(run, events, end) {
  events.sort((x, y) => x[0] - y[0]);
  for (const [t, k, l] of events) { run.tick(t); if (k === 'p') run.press(l, t); else run.release(l, t); }
  for (let t = events.length ? events.at(-1)[0] : 0; t < end + 1500; t += 50) run.tick(t);
  return run;
}
const mash = (dur, gap, at = 0) => { const e = []; for (let t = at; t < dur; t += gap) for (let l = 0; l < 4; l++) e.push([t, 'p', l]); return e; };
const roll = (dur, gap) => { const e = []; for (let t = 0, i = 0; t < dur; t += gap, i++) e.push([t, 'p', i % 4]); return e; };
// 사람 흉내: err 어긋남(표준편차 ms), gap 손이 따라가는 가장 짧은 간격, lapse 깜빡할 확률, slip 새 동작에서 틀릴 확률
const WHO = { good: { err: 30, gap: 110, lapse: 0.01, slip: 0.04 }, weak: { err: 75, gap: 360, lapse: 0.1, slip: 0.25 } };
function person(notes, who, seed) {
  const r = rng(seed + 1), w = WHO[who], e = []; let last = -1e9;
  for (const n of notes) {
    const twin = n[0] === last, kind = n[3] || 0;
    if ((!twin && n[0] - last < w.gap) || r() < w.lapse || (twin && r() < w.slip) || (kind >= 3 && r() < w.slip * (kind === 4 ? 1.6 : 0.8))) continue;
    last = n[0];
    const t = n[0] + Math.sqrt(-2 * Math.log(r())) * Math.cos(2 * Math.PI * r()) * w.err * (kind === 4 ? 1.5 : kind === 3 ? 1.2 : 1), to = R.slideTo(n);
    e.push([t, 'p', n[1]]);
    if (to >= 0) { if (r() > w.slip) e.push([t + n[2] * 0.8, 'p', to]); } else if (n[2]) e.push([r() < w.slip ? t + n[2] / 2 : t + n[2] + 50, 'r', n[1]]);
  }
  return e;
}
const mean = (x) => x.reduce((p, q) => p + q, 0) / x.length, SEEDS = [0, 1, 2, 3, 4, 5];

test('mashing all four lanes used to beat an honest beginner on extreme; now it earns nothing (1,225 points replayed)', () => {
  const s = CHARTS.find((x) => x.id === 'history'), T = R.totalOf(s.extreme), score = (run) => R.scoreOf(run.counts, T, 'extreme');
  const beginner = mean(SEEDS.map((k) => score(feed(R.createRun(s.extreme), person(s.extreme, 'weak', k), s.duration))));
  const before = feed(R.createRun(s.extreme, { guard: false }), mash(s.duration, 120).flatMap(([t, k, l]) => [[t, k, l], [t + 60, 'r', l]]), s.duration);
  a.deepEqual([score(before), before.maxCombo], [1225, 376], 'the old rule');
  a.ok(score(before) > beginner);
  const now = feed(R.createRun(s.extreme), mash(s.duration, 120), s.duration);
  a.ok(score(now) < 50, 'now ' + score(now)); a.ok(now.maxCombo < 10);
});

test('no mashing pattern beats the beginner in any level or in the new way', () => {
  for (const s of CHARTS) {
    const ways = R.LEVELS.map((lv) => ({ name: lv, notes: s[lv], make: () => R.createRun(s[lv]), score: (r) => R.scoreOf(r.counts, R.totalOf(s[lv]), lv) }));
    ways.push({ name: 'story', notes: [...s.story.notes, ...s.story.calm].sort((x, y) => x[0] - y[0]), make: () => R.createStoryRun(s.story), score: (r) => r.score() });
    for (const w of ways) {
      const weak = mean(SEEDS.slice(0, 3).map((k) => w.score(feed(w.make(), person(w.notes, 'weak', k), s.duration))));
      for (const gap of [60, 120, 200, 300, 400, 520, 700]) for (const p of [mash, roll]) {
        const got = w.score(feed(w.make(), p(s.duration, gap), s.duration));
        a.ok(got < weak * 0.95, `${s.id} ${w.name} ${p.name} ${gap}ms: ${got} vs ${weak.toFixed()}`);
      }
    }
  }
});

test('one or two stray taps cost nothing; the third in a second breaks the combo and rests that lane only', () => {
  const run = R.createRun([[1000, 0, 0], [3000, 0, 0], [3000, 1, 0], [5000, 0, 0]]);
  run.press(0, 1000); run.press(2, 1300); run.press(2, 1500); a.equal(run.combo, 1);
  run.press(2, 1700); a.equal(run.combo, 0); a.ok(run.resting(2, 1800)); a.ok(!run.resting(0, 1800)); a.ok(!run.resting(2, 2500));
  a.equal(run.press(0, 3000), 'perfect'); a.equal(run.press(1, 3000), 'perfect');
});

test('new way charts: five parts, each with its own new thing, and every note can be reached', () => {
  for (const s of CHARTS) {
    const st = s.story; a.ok(R.validStory(st, s.duration), s.id);
    const P = [...st.parts, s.duration], inPart = (list, p) => list.filter((n) => n[0] >= P[p] && n[0] < P[p + 1]);
    a.ok(inPart(st.notes, 0).every((n) => n[2] === 0 && n[3] === 0), 'part 1 has short lights only');
    a.ok(inPart(st.notes, 1).some((n) => n[2] > 0 && n[3] === 0) && inPart(st.notes, 1).some((n) => n[3] === 1) && inPart(st.notes, 1).some((n) => n[3] === 2));
    a.equal(inPart(st.notes, 2).length, 0); a.ok(st.high.length > st.calm.length * 1.3);
    a.ok(st.fork[1] - st.fork[0] >= 5000, 'time to choose'); a.ok(Math.min(st.calm[0][0], st.high[0][0]) - st.fork[1] >= 2000, 'the chosen lights can be seen falling');
    a.ok(inPart(st.notes, 3).every((n) => n[3] >= 3) && !st.notes.some((n) => n[3] >= 3 && (n[0] < P[3] || n[0] >= P[4])));
    for (const [from, turn, end, seq] of st.calls) { const back = st.notes.filter((n) => n[0] >= turn && n[0] < end); a.deepEqual(back.map((n) => n[1]), seq.map((n) => n[1]), 'the answer repeats the call'); seq.forEach((n, i) => a.ok(Math.abs((n[0] - from) - (back[i][0] - turn)) < 60)); }
    const twins = inPart(st.notes, 4).filter((n, i, l) => i && l[i - 1][0] === n[0]).length; a.ok(twins >= 8, 'pairs ' + twins);
    a.ok(!inPart(st.notes, 0).concat(inPart(st.notes, 1)).some((n, i, l) => i && l[i - 1][0] === n[0]), 'no pairs before the last part');
    for (const path of ['calm', 'high']) {
      const all = [...st.notes, ...st[path]].sort((x, y) => x[0] - y[0]), busy = [[], [], [], []];
      for (const n of all) { busy[n[1]].push([n[0], n[0] + n[2]]); const to = R.slideTo(n); if (to >= 0) busy[to].push([n[0] + 1, n[0] + n[2]]); }
      for (const b of busy) { b.sort((x, y) => x[0] - y[0]); for (let i = 1; i < b.length; i++) a.ok(b[i][0] - b[i - 1][1] >= 2 * R.WIN.good, s.id + ' ' + path + ' at ' + b[i][0]); }
      const at = {}; for (const n of all) at[n[0]] = (at[n[0]] || 0) + 1; a.ok(Math.max(...Object.values(at)) <= 2);
    }
  }
});

test('new way: slides, choosing a way, calm keeps the combo, high waves pay more and cost more', () => {
  const st = { parts: [0, 1000, 5000, 20000, 30000], fork: [5000, 10000], notes: [[500, 0, 0, 0], [1500, 1, 600, 1], [3000, 3, 600, 2]], calm: [[13000, 0, 0, 0], [14000, 1, 0, 0]], high: [[13000, 0, 0, 0], [13300, 2, 0, 0], [14000, 1, 0, 0]], calls: [] };
  a.ok(R.validStory(st, 40000)); a.ok(!R.validStory({ ...st, notes: [[500, 3, 300, 1]] }, 40000), 'no slide off the board'); a.ok(!R.validStory(null, 1));
  const start = () => { const r = R.createStoryRun(st); r.press(0, 500); r.press(1, 1500); a.equal(r.slide(3, 1800), null); a.equal(r.slide(2, 1900), 'perfect'); r.press(3, 3000); a.equal(r.press(2, 3500), 'perfect', 'the next key works as a slide'); return r; };
  const calm = start(); a.equal(calm.press(3, 6000), 'pick'); a.equal(calm.press(0, 7000), 'pick', 'the last choice counts'); calm.tick(10001);
  a.equal(calm.path, 'calm'); calm.press(0, 13000); const before = calm.combo; calm.tick(14500); a.equal(calm.combo, before, 'a miss keeps the combo on the calm sea');
  const high = start(); high.press(3, 6000); high.tick(10001); a.equal(high.path, 'high');
  high.press(0, 13000); high.press(2, 13300); high.press(1, 14000); a.ok(high.score() > 1000);
  const lost = start(); lost.press(3, 6000); lost.tick(10001); const was = lost.score(); lost.tick(15000); a.ok(lost.score() < was && lost.score() >= 0);
  const full = start(); full.tick(10001); a.equal(full.path, 'calm', 'no choice means the calm sea'); full.press(0, 13000); full.press(1, 14000); a.equal(full.score(), 1000); a.equal(full.total, 7);
  const late = R.createStoryRun(st); late.press(1, 1500); late.tick(2300); a.equal(late.counts.miss, 2, 'a slide that never moved misses its tail (and the first light was missed)');
});

test('new way gets harder part by part for a beginner; high waves suit strong players and calm suits beginners', () => {
  for (const s of CHARTS) {
    const st = s.story, play = (who, path) => SEEDS.map((k) => { const r = R.createStoryRun(st), notes = [...st.notes, ...st[path]].sort((x, y) => x[0] - y[0] || x[1] - y[1]); return feed(r, [...person(notes, who, k), [st.fork[0] + 900, 'p', path === 'calm' ? 0 : 3]], s.duration); });
    const miss = (runs, p) => mean(runs.map((r) => 1 - r.parts[p].got / r.parts[p].all)), calm = play('weak', 'calm'), m = [0, 1, 2, 3, 4].map((p) => miss(calm, p));
    a.ok(m[0] < 0.3 && m[0] < m[2] && m[1] < m[3] && m[1] < m[4] && m[2] < m[4], s.id + ' ' + m.map((x) => x.toFixed(2)));
    const score = (runs) => mean(runs.map((r) => r.score()));
    a.ok(score(calm) > score(play('weak', 'high')), s.id + ' calm is better for a beginner');
    const strong = play('good', 'high'); a.ok(score(strong) > score(play('good', 'calm')) * 1.1); a.ok(mean(strong.map((r) => r.stars())) > 4.5);
  }
});

test('tapping along eight times measures the delay', () => {
  a.equal(R.syncOffset([80, 82, 78, 300, 81, 79, 80, -200]), 80, 'the two odd taps are left out');
  a.equal(R.syncOffset([0, 1, -1, 2, 0, 1, 0, -2]), 0); a.equal(R.syncOffset([10, 20]), null); a.equal(R.syncOffset([-300, 200, 0, 300, -100, 90, 250, -250]), null);
  a.equal(R.syncOffset(Array(8).fill(430)), 400);
  const run = R.createRun([[1000, 0, 0], [2000, 1, 0]]); run.press(0, 1080); run.press(1, 2060); a.equal(run.lean, 70);
});

test('new way records stay apart: old bests are untouched, stars and ways never go down', () => {
  a.equal(R.STORE.best, 'dk-rhythm-best-v2'); a.notEqual(R.STORE.story, R.STORE.best);
  const old = { letsmove: { easy: { score: 912, acc: 91.2, grade: 'A', combo: 80 }, extreme: { score: 1512, acc: 75.6, grade: 'C', combo: 40 } } };
  a.deepEqual(R.cleanBest(JSON.parse(JSON.stringify(old))), old);
  const one = R.keepStory(undefined, { score: 600, acc: 70, combo: 20, stars: 4, path: 'calm' }), two = R.keepStory(one, { score: 900, acc: 80, combo: 50, stars: 2, path: 'high' });
  a.deepEqual(two, { score: 900, acc: 80, combo: 50, stars: 4, calm: true, high: true });
  a.deepEqual(R.keepStory(two, { score: 10, acc: 1, combo: 1, stars: 0, path: 'calm' }), two);
  a.deepEqual(R.cleanStory({ letsmove: two, '<b>': two, history: { score: -1 }, gayageum: { score: 5, acc: 5, stars: 99 } }), { letsmove: two, gayageum: { score: 5, acc: 5, combo: 0, stars: 5, calm: false, high: false } });
  a.equal(R.cleanPrefs({ level: 'normal' }).way, 'story', 'the new way is the first suggestion'); a.equal(R.cleanPrefs({ way: 'classic', level: 'normal' }).level, 'normal');
  const page = read('rhythm.html'); a.match(page, /data-way="story"><span data-en="New way">새 방식<\/span> <i data-en="Try this first">추천</); a.ok(page.indexOf('data-way="story"') < page.indexOf('data-level="easy"'));
});
