# 돌아온 강치 · 독도 타이쿤 — 넣은 방식과 고치는 법

두 게임은 다른 세션에서 만들어 단일 HTML 파일로 받은 것을, 이 저장소 규칙에 맞게
나누어 넣은 것입니다.

## 파일이 어디에 있나

| 게임 | 화면 | 코드 |
|---|---|---|
| 돌아온 강치 | `gangchi.html` | `assets/gangchi.js` |
| 독도 타이쿤 | `tycoon.html` | `assets/tycoon.js` |

놀이터(`games.html`) 연결은 `assets/games.js`의 `gangchiCard`·`tycoonCard`와
빠른 바로가기(`q-gangchi`·`q-tycoon`), 색은 `assets/games.css`에 있습니다.

## 왜 나누었나

받은 파일은 한 덩어리였고 게임 코드가 `<script>` 안에 들어 있었습니다. 이 저장소의
게임 쪽 Content-Security-Policy는 `script-src 'self'`라서 인라인 스크립트가 실행되지
않습니다. 그래서 코드만 `assets/`로 빼고 화면만 남겼습니다. 다른 게임
(`rhythm.html`, `typing.html`)과 같은 모양입니다.

## 사실과 출처

**출처 없는 사실은 쓰지 않습니다.**

- **강치**: 도감 20장의 문장과 출처는 `gangchi.html` 안
  `<script type="application/json" id="facts">`에 있습니다. 20장 중 14장은 독도 코리아
  스쿨 240문항이 쓰는 정부·공공기관 자료(외교부·해양수산부·국가유산청·한국해양과학
  기술원·한국관광공사)로 맞췄습니다. 나머지 6장(한반도바위·촛대바위·삼형제굴바위·
  코끼리바위·오징어·독도새우)은 아직 1차 자료를 찾지 못해 백과사전 출처를 그대로
  두었습니다. 1차 자료를 찾으면 그 카드의 `source_name`과 `source_url`만 바꾸면 됩니다.
- **타이쿤**: 퀴즈 5문항의 근거는 `assets/tycoon.js`의 `notes`와 `SRC` 표에 함께 있습니다.
  도감 화면의 `출처 보기`를 누르면 실제 링크가 열립니다. 문항을 고칠 때는 두 표를 같이
  고쳐 주세요.

## 글꼴 한 가지

`tycoon.html`은 Noto Sans CJK KR Bold 부분집합을 base64로 품고 있습니다(OFL,
`licenses/noto-sans-cjk-OFL.txt`). 이 게임의 그림 일부라 뺄 수 없어서, 그 쪽에서만
`font-src 'self' data:`를 허용합니다. 다른 쪽은 그대로입니다.

## 언어 전환을 넣지 않은 이유

두 게임은 `ui-language.js`를 싣지 않습니다. 다른 놀이터 쪽(`fishing.html`,
`typing.html`, `rhythm.html`)은 싣습니다. 두 게임의 글자가 전부 한국어로 그려져
있어 전환할 대상이 없기 때문입니다(`<html translate="no">`). 영어판을 만들 때는
게임 안 문자열부터 갈라내야 하므로, 그때 함께 넣어 주세요. 빠뜨린 것이 아닙니다.

## 고칠 때

- 두 게임 모두 외부 라이브러리가 없고 네트워크로 아무것도 보내지 않습니다. 기록은
  각자의 `localStorage` 열쇠에만 남습니다(`dokdo106.v1`, `dokdo.paw.island.1`).
- 본 앱의 정답수·XP·레벨·도전권과는 이어져 있지 않습니다. 별개 놀이입니다.
- 타이쿤의 모듈별 원본(world/sprites/buildings/music/ui/game)과 `build.py`는 저장소에
  두지 않았습니다. `assets/tycoon.js`가 그 여섯을 이어 붙인 결과이며, 여기서 바로
  고치면 됩니다.
