# 독도 월드 중계 서버

독도 월드에서 서로의 배를 보게 해 주는 작은 서버입니다. Cloudflare Workers와 Durable Object로 돌아갑니다.

## 하는 일과 하지 않는 일

- 배의 자리, 방향, 색, 꾸미기, 정해진 인사의 번호를 같은 바다 사람들에게 전합니다.
- 닉네임과 자유 문장은 받지 않습니다. 와도 버립니다(`src/rules.js`의 `tidy`).
- 저장하지 않습니다. 창을 닫으면 사라지고, IP나 이용 기록을 남기지 않습니다. 접속 자체는 Cloudflare를 거칩니다.
- 한 바다에 24명(친구 주소로는 40명), 전체 400명까지 받습니다. 넘치면 혼자 보기로 남습니다.

## 켜는 순서

1. Cloudflare 계정에서 이 GitHub 저장소를 Worker로 연결합니다. 루트 디렉터리는 `room-server`, 배포 명령은 `npx wrangler deploy`입니다. 비밀 값은 넣지 않습니다.
2. 나온 주소(`https://dokdo-world.<계정>.workers.dev`)를 `wss://`로 바꿔 `dokdo-next/assets/room-config.js`의 `url`에 적습니다.
3. 같은 주소를 `dokdo-next/camp/index.html` 보안 정책의 `connect-src`에 더합니다.
4. 개인정보 처리방침 문구를 운영자가 확정합니다(아래 초안).
5. 휴대폰 두 대로 확인한 뒤 `main`에 합칩니다.

끄려면 `room-config.js`의 `url`을 다시 비웁니다.

## 방침 문구 초안 (확정 전)

> 독도 월드에서 ‘함께 보기’가 켜져 있으면 배의 위치와 색, 고른 인사말을 같은 바다에 있는 이용자에게 보여 주려고 중계 서버(Cloudflare)로 보냅니다. 닉네임과 나이대, 학습 기록은 보내지 않으며, 저희는 이 내용을 저장하지 않습니다. 접속하는 동안 Cloudflare가 IP 주소를 볼 수 있습니다. 인사 메뉴에서 언제든 끌 수 있습니다.

## 시험

- 규칙: `cd room-server && npm test`
- 화면: `cd dokdo-next && python tests/room-browser.py`
- 서버까지 함께: `npx wrangler dev --var ALLOW_LOCAL:1` (`ALLOW_LOCAL`은 로컬 시험에만 씁니다)
