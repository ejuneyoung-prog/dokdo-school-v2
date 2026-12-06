'use strict';
// 위탁 3호 ③: 배 없이 시작, 해안 통발(차오름·빠져나감), 첫 뗏목. 계산만 본다(화면은 tests/camp-healing.py의 shore).
const test = require('node:test');
const a = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const S = require('../camp/shore.js'), T = require('../camp/trap.js');
const MIN = 60000, HOUR = 3600000;
const fresh = () => S.tidy({ c: 100, t: 100, nb: 1 });

test('old records keep their boat: no nb field means not boatless, and tidy never invents it', () => {
  for (const st of [{}, { c: 5, t: 5, tpN: 3 }, { nb: 0 }, { nb: 'x' }, { nb: 2 }]) { S.tidy(st); a.equal(S.boatless(st), false); a.equal(S.next(st, 1, 0, T, 10), ''); }
  a.equal(S.boatless(fresh()), true);
});

test('the first trap fills in FIRST_TRAP_MINUTES, later ones in TRAP_MINUTES, one catch at a time', () => {
  const st = fresh(); a.equal(S.look(st, 0, T).set, false);
  a.equal(S.drop(st, 1000), true); a.equal(S.drop(st, 2000), false);
  const total = T.FIRST_TRAP_MINUTES * MIN, step = total / S.CAP;
  a.equal(S.fillMs(st, T), total);
  for (let i = 0; i <= S.CAP; i++) { const q = S.look(st, 1000 + i * step, T); a.equal(q.n, i); a.equal(q.full, i === S.CAP); }
  a.equal(S.look(st, 1000 + step - 1, T).n, 0); a.equal(S.look(st, 1000 + step - 1, T).next, 1);
  a.equal(S.look(st, 1000 + total * 50, T).n, S.CAP);
  st.sN = 1; a.equal(S.fillMs(st, T), T.TRAP_MINUTES * MIN);
  st.sN = 0; st.tpN = 1; a.equal(S.fillMs(st, T), T.TRAP_MINUTES * MIN);
});

test('a full trap left for a day loses some once, never more, and a clock set back never goes negative', () => {
  const st = fresh(), B = 1000; S.drop(st, B); const total = B + S.fillMs(st, T), day = S.ESCAPE_HOURS * HOUR;
  a.deepEqual([S.look(st, total + day - 1, T).n, S.look(st, total + day - 1, T).escaped], [S.CAP, 0]);
  a.deepEqual([S.look(st, total + day, T).n, S.look(st, total + day, T).escaped], [S.CAP - S.ESCAPE, S.ESCAPE]);
  a.equal(S.look(st, total + day * 30, T).n, S.CAP - S.ESCAPE);
  st.sT = 5000; a.equal(S.look(st, 10, T).n, 0);
});

test('pulling pays the trap table, counts the pull, and drops the trap again; an empty trap pays nothing', () => {
  const st = fresh(), B = 1000; a.equal(S.pull(st, B, T), null); S.drop(st, B);
  a.equal(S.pull(st, B + 1, T), null); a.equal(st.c, 100);
  const full = B + S.fillMs(st, T); let k = 0; const seq = [0, .5, .8, .95, .99];
  const r = S.pull(st, full, T, () => seq[k++]);
  a.deepEqual(r.items.map(i => i.id), ['mullung', 'gasibae', 'octopus', 'dohwa', 'dohwa']);
  a.equal(r.coin, 2 + 2 + 3 + 9 + 9); a.equal(st.c, 125); a.equal(st.t, 125); a.equal(st.sN, 1); a.equal(st.sT, full);
  a.equal(S.tell(r.items), '물렁가시붉은새우 1마리, 가시배새우 1마리, 문어 1마리, 도화새우 2마리');
  a.equal(S.look(st, full, T).n, 0); a.equal(S.fillMs(st, T), T.TRAP_MINUTES * MIN);
  const late = S.pull(st, full + T.TRAP_MINUTES * MIN + S.ESCAPE_HOURS * HOUR, T, () => 0);
  a.equal(late.items.length, S.CAP - S.ESCAPE); a.equal(late.escaped, S.ESCAPE);
});

test('the raft needs the coins (and the level, when one is set), costs coins only (total earned stays), and gives the boat', () => {
  const st = fresh(); st.c = S.RAFT.coin; st.t = 300;
  a.equal(S.canRaft(st, S.RAFT.lv - 1), false); a.equal(S.build(st, S.RAFT.lv - 1), false);
  st.c = S.RAFT.coin - 1; a.equal(S.canRaft(st, 9), false);
  st.c = S.RAFT.coin + 7; S.drop(st, 1000); a.equal(S.build(st, S.RAFT.lv), true);
  a.deepEqual([st.c, st.t, st.nb, st.sh, st.sT], [7, 300, 0, S.RAFT.stage, 0]);
  a.equal(S.build(st, 9), false); a.ok(st.c >= 0);
  a.deepEqual([S.RAFT.lv, S.RAFT.stage], [1, 3]); // 12/06 결정: 첫 뗏목은 레벨 조건 없이 대황만
});

test('one thing at a time: drop, then fish while it fills, pull when full, raft as soon as possible', () => {
  const st = fresh(); const B = 1000; a.equal(S.next(st, 1, B, T, 10), 'drop'); S.drop(st, B); const one = B + S.fillMs(st, T) / S.CAP, full = B + S.fillMs(st, T);
  a.equal(S.next(st, 1, B + 1, T, 10), 'fish'); a.equal(S.next(st, 1, B + 1, T, 0), 'wait');
  a.equal(S.next(st, 1, one, T, 0), 'pull'); a.equal(S.next(st, 1, one, T, 3), 'fish');
  a.equal(S.next(st, 1, full, T, 10), 'pull');
  st.c = S.RAFT.coin - 1; a.equal(S.next(st, S.RAFT.lv, full, T, 10), 'pull'); st.c = S.RAFT.coin; a.equal(S.next(st, S.RAFT.lv, full, T, 10), 'raft'); a.equal(S.next(st, S.RAFT.lv - 1, full, T, 10), 'pull');
});

test('the camp page loads shore.js before healing.js and shore-ui.js before the guide, and sends nothing', () => {
  const html = fs.readFileSync(path.join(__dirname, '../camp/index.html'), 'utf8');
  const at = n => html.indexOf('<script src="./' + n + '"></script>');
  a.ok(at('shore.js') > 0 && at('shore.js') < at('healing.js') && at('healing.js') < at('shore-ui.js') && at('shore-ui.js') < at('guide.js'));
  for (const f of ['shore.js', 'shore-ui.js']) a.doesNotMatch(fs.readFileSync(path.join(__dirname, '../camp', f), 'utf8'), /fetch\(|XMLHttpRequest|sendBeacon|WebSocket|localStorage/);
});
