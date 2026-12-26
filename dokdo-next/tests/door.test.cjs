'use strict';
// 대문: 오늘의 한 문제, 연속일 표시, 놀이 바로 가기.
const test = require('node:test'), a = require('node:assert/strict'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const door = require('../assets/door.js'), course = require('../assets/course-data.js');
const at = iso => Date.parse(iso);

test('the door asks only the easiest question of each concept, never one that needs a displayed material', () => {
  const list = door.pool(course.questions);
  a.equal(list.length, 60);
  a.equal(new Set(list.map(q => q.conceptId)).size, 60);
  for (const q of list) {
    a.equal(q.difficulty, 1); a.equal(q.requiresMaterial, false);
    a.ok(q.ko.choices.length >= 3 && q.en.choices.length === q.ko.choices.length && q.ko.explain && q.en.explain, String(q.id));
    a.ok(course.sources[q.sourceIds[0]], 'every door question names a source: ' + q.id);
  }
});

test('everyone gets the same question on the same Korean day, and it changes at Korean midnight', () => {
  const before = door.dayNumber(at('2026-12-24T14:59:59Z')), after = door.dayNumber(at('2026-12-24T15:00:00Z'));
  a.equal(after, before + 1);
  a.equal(door.dayNumber(at('2026-12-25T02:00:00Z')), after);
  a.equal(door.pick(course.questions, after).id, door.pick(course.questions, after).id);
  a.notEqual(door.pick(course.questions, before).id, door.pick(course.questions, after).id);
  a.equal(door.dayKey(at('2026-12-24T15:00:00Z')), '2026-12-25');
});

test('sixty days bring sixty different questions, and neighbouring days rarely share a unit', () => {
  const start = door.dayNumber(at('2026-12-25T02:00:00Z')), picks = Array.from({ length: 60 }, (_, i) => door.pick(course.questions, start + i));
  a.equal(new Set(picks.map(q => q.id)).size, 60);
  const sameUnit = picks.filter((q, i) => i && q.unit === picks[i - 1].unit).length;
  a.ok(sameUnit <= 12, 'the source order would repeat a unit five days running; got ' + sameUnit);
  a.equal(door.pick([], start), null);
});

test('the choices are shuffled by the day, the same way for everyone', () => {
  for (const size of [3, 4]) for (let day = 20800; day < 20830; day++) {
    const order = door.order(day, size);
    a.deepEqual([...order].sort(), Array.from({ length: size }, (_, i) => i));
    a.deepEqual(door.order(day, size), order);
  }
  const first = new Set(Array.from({ length: 60 }, (_, i) => door.order(20800 + i, 3)[0]));
  a.equal(first.size, 3, 'the right answer must not sit in one fixed place');
});

test('a streak is shown only to someone who learned today or yesterday', () => {
  const now = at('2026-12-25T02:00:00Z');
  a.equal(door.streakNow({ streak: 5, lastDay: '2026-12-25' }, now), 5);
  a.equal(door.streakNow({ streak: 5, lastDay: '2026-12-24' }, now), 5);
  a.equal(door.streakNow({ streak: 5, lastDay: '2026-12-23' }, now), 0);
  a.equal(door.streakNow({ streak: 0, lastDay: '2026-12-25' }, now), 0);
  a.equal(door.streakNow({}, now), 0);
  a.equal(door.streakNow(null, now), 0);
});

test('the door keeps the start button first, loads after the school script, and every game tile leads to a real page', () => {
  const page = read('index.html');
  const order = ['id="door-island"', 'id="door-ways"', 'id="v3-first-class"', 'id="guest-limit"', 'id="door-quiz"', 'id="door-games"', 'class="v3-choice-grid"'].map(k => page.indexOf(k));
  a.ok(order.every((n, i) => n > 0 && (!i || n > order[i - 1])), String(order));
  a.ok(page.indexOf('assets/door.js') > page.indexOf('assets/school-v3.js'));
  a.match(page, /<details id="guest-limit" class="guest-limit" hidden><summary><strong id="guest-limit-title">/);
  a.equal(door.GAMES.length, 7);
  for (const [id] of door.GAMES) {
    a.ok(page.includes('id="door-game-' + id + '" class="door-game door-game-' + id + '" href="./' + id + '.html"'), id);
    a.ok(fs.existsSync(path.join(ROOT, id + '.html')), id + '.html');
    a.match(read('assets/analytics-ui.js'), new RegExp("'door-game-" + id + "':\\['" + id + "','door'\\]"));
  }
});

test('the warm-up question keeps nothing: no storage, no network, no analytics event', () => {
  const source = read('assets/door.js');
  a.doesNotMatch(source, /localStorage|sessionStorage|setItem|indexedDB|fetch\s*\(|XMLHttpRequest|sendBeacon|DokdoAnalytics/);
  a.match(source, /\$\('door-quiz-go'\)\.onclick=\(\)=>\$\('v3-first-class'\)\.click\(\)/, 'the lesson itself still starts through the existing button');
});

test('the portable preview opens the door games on the operating site', () => {
  const tool = read('tools/build_preview.py');
  a.match(tool, /for game in \['tycoon','gangchi','jaridom','night','rhythm'\]/);
  for (const id of ['fishing', 'typing']) a.ok(tool.includes('href="./' + id + '.html'), id);
});
