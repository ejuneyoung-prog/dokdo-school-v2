// 선착장 극장(camp/cinema.js): 교수님 채널의 영상만 틀고, 열기 전에는 유튜브에 가지 않으며, 사용자 정보를 붙이지 않는다.
const { test } = require('node:test'), a = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const C = require('../camp/cinema.js'), read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const ok = { id: 'Yt59g3GKH58', title: '독도', published: '2026-12-30T00:00:00Z' };
test('재생 주소는 개인정보 보호 재생창이고, 라이브는 교수님 채널로 고정', () => {
  a.equal(C.CHANNEL, require('../../api/channel.js').CHANNEL_ID);
  a.match(C.player('live'), /^https:\/\/www\.youtube-nocookie\.com\/embed\/live_stream\?channel=UCVfBrS1H2crOZHjf2I1mv0A&autoplay=1/);
  a.match(C.player(ok.id), /^https:\/\/www\.youtube-nocookie\.com\/embed\/Yt59g3GKH58\?autoplay=1/);
  a.equal(C.watch('live'), 'https://www.youtube.com/@독도코리아/live');
});
test('다른 채널이나 깨진 목록은 쓰지 않는다', () => {
  a.equal(C.tidy({ state: 'ok', channelId: C.CHANNEL, items: [ok, { ...ok, id: '../x' }, { ...ok, title: ' ' }, null, { ...ok, published: 'x' }] }).length, 1);
  a.deepEqual(C.tidy({ state: 'ok', channelId: 'UCother', items: [ok] }), []); for (const d of [null, {}, { state: 'unavailable' }]) a.deepEqual(C.tidy(d), []);
});
test('허용한 곳에만 접속하고 기록·이름을 다루지 않는다', () => {
  const h = read('camp/index.html'), s = read('camp/cinema.js');
  a.match(h, /frame-src https:\/\/www\.youtube-nocookie\.com"/); a.match(h, /img-src 'self' data: blob: https:\/\/i\.ytimg\.com;/);
  a.doesNotMatch(s, /localStorage|nickname|nick/); a.match(s, /credentials:'omit'/); a.match(read('privacy.html'), /선착장 극장도 열었을 때만/);
});
