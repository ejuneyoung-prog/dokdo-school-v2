# 독도 탐험 (1~3단계 첫 판)

| 무엇 | 파일 |
|---|---|
| 화면 | `expedition.html`, `assets/expedition.css` |
| 규칙과 그림 | `assets/expedition.js` (위쪽은 규칙, `boot` 아래는 화면) |
| 게임 카드 | `assets/games.js`의 `expeditionCard`, 기록 줄은 `assets/games-core.js`의 `playGrowth` |
| 검사 | `tests/expedition.test.cjs`, `tests/expedition-browser.py` |
| 난이도 재기 | `node tools/expedition_sim.cjs 1500` |

## 월드와 맺은 약속

`localStorage`의 `dokdo-expedition-v1`에 저장합니다. 월드는 읽기만 합니다. 다음 칸의 이름과 값은 바꾸지 않습니다.

- `v`: 1 / `stage`: 1~10
- `boat`: `''`, `raft`, `small`, `mid`, `big`
- `style`: `''`, `load`, `light` / `suit`: `''`, `vest`, `dry`, `guard`

1단계를 마치면 `raft`, 2단계를 마치면 `vest`, 3단계를 마치면 `stage`가 4가 됩니다. 나머지 칸은 이 놀이만 씁니다.

## 규칙

- 낌새 여섯 가지에 성격 여섯 가지(`NATURE`)가 하나씩 붙습니다. 짝은 저장 기록마다, 단계마다 다르게 섞입니다. 친구의 답을 물어봐도 소용이 없고 자기 수첩을 봐야 합니다.
- 한 걸음마다 힘이 1칸 빠집니다. 1~3, 4~6, 7~10걸음으로 갈수록 얻는 것과 위험이 함께 커집니다. 부표와 돛천은 4걸음째부터 나옵니다.
- 스스로 돌아가면 모두 가져오고, 지치면 절반(안전줄이 있으면 4분의 1)을 잃습니다. 탐험마다 한 번, 독도 문제를 맞히면 다시 일어납니다.
- 걸음마다 바로 저장하므로 새로 고쳐도 결과가 바뀌지 않습니다.

## 사실과 상상

바위섬 설명은 이미 앱에 출처와 함께 있는 문장만 씁니다. 촛대바위와 삼형제굴바위는 `gangchi.html` 카드와 같은 문장, 같은 출처(한국민족문화대백과사전)이고 검사가 대조합니다. 길, 낌새, 만남, 순서와 거리는 상상이며 첫 화면에 밝혀 두었습니다.

## 되돌리는 법

카드만 숨기려면 `assets/games.js`에서 `+expeditionCard`를 지웁니다. 전부 되돌리려면 이 놀이를 넣은 커밋을 `git revert` 합니다. 다른 놀이와 학습 기록은 건드리지 않습니다.
