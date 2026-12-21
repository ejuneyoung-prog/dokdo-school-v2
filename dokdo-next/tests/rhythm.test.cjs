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
  a.deepEqual(R.cleanPrefs({ level: 'hard', speed: 'warp', offset: 999, song: 7 }), { level: 'easy', speed: 'mid', offset: 200, song: '', vibe: true });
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
