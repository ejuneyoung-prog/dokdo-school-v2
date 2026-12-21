"""돌아온 강치: 스테이지, 위협 셋(범고래·상어·강치잡이 배), 독도새우, 최고 스테이지 기록을 실제 브라우저로 확인합니다.
usage: python tests/gangchi-stages.py [chromium|webkit|firefox]
엔진마다 소수 계산이 조금씩 달라도 결과가 같도록, 기하로 정해지는 것만 봅니다
(물 위에 가만히 뜬 강치는 깊은 상어에 안 맞고, 그물과 범고래에는 맞는다)."""
import json, os, re, sys, threading
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent


class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


server = ThreadingHTTPServer(('127.0.0.1', 0), partial(Quiet, directory=str(ROOT)))
threading.Thread(target=server.serve_forever, daemon=True).start()
base = f'http://127.0.0.1:{server.server_port}'
engine = sys.argv[1] if len(sys.argv) > 1 else 'chromium'
failed = []


def check(name, cond, extra=''):
    print(('ok   ' if cond else 'FAIL ') + name, extra, flush=True)
    if not cond:
        failed.append(name)


# 놀이 시간을 t까지 돌린다(화면 시간과 무관하게 같은 걸음으로).
TO = """(t) => { const g = window.__game; let n = 0;
  while (g.time < t && g.state === 'play' && n++ < 20000) g.simulate(Math.min(0.1, t - g.time + 0.001));
  return [g.time, g.state]; }"""
# 위협 j가 맞힐 때까지 조금씩 돌린다.
UNTIL_HIT = """([tEnd, j]) => { const g = window.__game;
  while (g.time < tEnd && g.state === 'play') { g.simulate(0.02); if (g.stats.hit[j]) return [g.time, g.energy, g.state]; }
  return null; }"""


def unconfigured():
    """운영 주소를 비운 site-config. 지금 이 화면은 site-config를 읽지 않지만, 나중에 읽게 되어도 검사가 운영 저장소와 분석으로 나가지 않게 한다."""
    return re.sub(r"(apiUrl|gaId):'[^']*'", r"\1:''", (ROOT / 'assets/site-config.js').read_text(encoding='utf-8'))


def until(pg, js, timeout=6000):
    """조건이 참이 될 때까지 기다린다. 이 화면은 문자열 실행을 막는 보안 정책(CSP)이 있어 wait_for_function 대신 쓴다."""
    for _ in range(timeout // 50):
        if pg.evaluate(js):
            return True
        pg.wait_for_timeout(50)
    return False


def travel(pg, t):
    """자동 조종으로 t까지 간다. 가는 길에 깎인 기운은 세지 않는다(재는 구간만 본다)."""
    pg.evaluate("window.__game.release(); window.__game.setInvincible(true); window.__game.autoplay(true)")
    pg.evaluate(TO, t)
    pg.evaluate("window.__game.autoplay(false); window.__game.setInvincible(false)")


with sync_playwright() as pw:
    exe = os.environ.get('CHROMIUM_EXECUTABLE') if engine == 'chromium' else None
    b = getattr(pw, engine).launch(**({'executable_path': exe} if exe else {}))
    ctx = b.new_context(viewport={'width': 390, 'height': 844}, has_touch=True)
    # 글꼴 말고는 밖으로 나가는 요청이 없어야 한다. 글꼴도 검사에서는 끊는다(없어도 놀이는 같다).
    strays = []
    def guard(route):
        url = route.request.url
        if url.startswith(base + '/') or url.startswith(('data:', 'blob:')):
            route.continue_()
        else:
            if 'fonts.g' not in url:
                strays.append(url)
            route.abort()
    ctx.route('**/*', guard)
    ctx.route('**/assets/site-config.js', lambda r: r.fulfill(body=unconfigured(), content_type='text/javascript'))
    pg = ctx.new_page()
    errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto(base + '/gangchi.html')
    check('the game is ready', until(pg, '!!window.__game'))
    g = pg.evaluate

    # 1) 시작하면 스테이지 알림이 하늘 쪽에 뜨고 스스로 사라진다.
    g("window.__game.setSeed(7)")
    pg.click('[data-testid="start"]')
    check('stage banner shows at the start', until(pg, "!document.querySelector('#stagebn').hidden", 3000))
    check('stage banner names stage 1', g("document.querySelector('#stn').textContent") == '스테이지 1')
    check('HUD names the stage and time of day', g("document.querySelector('#secname').textContent") == '스테이지 1 · 아침', g("document.querySelector('#secname').textContent"))
    box = g("(()=>{const r=document.querySelector('#stagebn').getBoundingClientRect();return [r.top,r.bottom,r.left,r.right]})()")
    surf = g("(()=>{const c=document.querySelector('#stage').getBoundingClientRect(),k=Math.min(c.width/360,c.height/640);return c.height-640*k+240*k})()")
    check('banner sits in the sky, above the water line', box[1] < surf, 'bottom=%d surface=%d' % (box[1], surf))
    check('banner fits the phone width', box[2] >= 0 and box[3] <= 390, str(box))
    check('banner goes away by itself', until(pg, "document.querySelector('#stagebn').hidden", 6000))

    # 2) 위협은 씨앗과 스테이지로 정해진다: 1스테이지에는 없고, 2·3·4스테이지에서 상어·배·범고래를 처음 만난다.
    plans = [g("window.__game.plan(%d)" % k) for k in range(16)]
    check('stage 1 has no threat', plans[0] == [])
    check('stages 2, 3, 4 introduce shark, boat, orca', [p[0]['type'] for p in plans[1:4]] == ['상어', '그물', '범고래'], str([p[0]['type'] for p in plans[1:4]]))
    counts = [len(p) for p in plans]
    check('threats grow with the stage and never shrink', counts == sorted(counts) and counts[1] == 1 and counts[4] == 2 and counts[7] == 3 and counts[15] == 4, str(counts))
    check('every threat is announced before it arrives', all(q['warn'] >= 0.9 for p in plans for q in p), str(min([q['warn'] for p in plans for q in p])))

    # 3) 물 위에 가만히 떠 있으면: 깊은 상어는 지나가고, 그물에는 걸린다.
    p = plans[1][0]
    travel(pg, p['t'] - 0.2)
    g(TO, p['end'] + 0.6)
    st = g("window.__game.stats")
    check('floating at the surface, the deep shark passes below', st['spawn'][1] == 1 and st['hit'][1] == 0, json.dumps(st))

    p = plans[2][0]
    travel(pg, p['t'] - 0.2)
    g(TO, p['end'] - 0.6)
    e0 = g("window.__game.energy")
    hit = g(UNTIL_HIT, [p['end'] + 0.8, 2])
    check('staying up under the boat costs about 30 energy', hit is not None and 29 <= e0 - hit[1] <= 34, 'before=%s hit=%s' % (e0, hit))

    # 4) 범고래는 깊이를 따라온다: 움직이지 않으면 크게 깎이지만 그것만으로 끝나지는 않는다.
    p = plans[3][0]
    travel(pg, p['t'] - 1.0)
    g("window.__game.press()")  # 바닥에 붙어 가만히 있는다
    g(TO, p['end'] - 0.6)
    e0 = g("window.__game.energy")
    hit = g(UNTIL_HIT, [p['end'] + 0.8, 0])
    check('not moving, the orca takes about 45 energy', hit is not None and 44 <= e0 - hit[1] <= 49, 'before=%s hit=%s' % (e0, hit))
    check('one orca hit does not end the run by itself', hit is not None and (hit[2] == 'play' or e0 < 46), str(hit))

    # 5) 독도새우: 물고기 떼에 섞여 나오고, 먹으면 기운이 크게 오른다.
    g("window.__game.release(); window.__game.setInvincible(true); window.__game.autoplay(true)")
    r = g("""() => { const g = window.__game, had = g.stats.shrimp; let n = 0, e = g.energy;
      while (g.state === 'play' && n++ < 40000) { g.setEnergy(40); e = g.energy; g.simulate(0.05); if (g.stats.shrimp > had) return [g.time, e, g.energy, g.stats.shrimpSeen]; } return null; }""")
    check('a big Dokdo shrimp turns up among the fish and gets eaten', r is not None, str(r))
    check('eating it restores about 25 energy', r is not None and r[2] - r[1] >= 24, str(r))

    # 6) 끝내면 지나온 스테이지가 결과에 나오고 이 기기에 남는다.
    stage = g("window.__game.stage")
    g("window.__game.end()")
    pg.wait_for_selector('[data-testid="result-stage"]', state='visible', timeout=3000)
    txt = g("document.querySelector('[data-testid=\"result-stage\"]').textContent")
    check('result names the stage reached', ('스테이지 %d까지' % stage) in txt, txt)
    saved = g("JSON.parse(localStorage.getItem('dokdo106.v1')).counts.bestStage")
    check('best stage is saved on this device', saved == stage, '%s vs %s' % (saved, stage))
    pg.click('[data-testid="home"]')
    check('title shows the best stage', until(pg, "document.querySelector('.best').textContent.includes('최고 스테이지 %d')" % stage, 3000), g("document.querySelector('.best').textContent"))
    check('no page errors', not errs and g("window.__game.errors") == 0, str(errs[:3]))

    # 7) 예전 기록(최고 스테이지가 없는 저장)은 점수와 카드를 그대로 지킨다.
    ctx2 = b.new_context(viewport={'width': 390, 'height': 844})
    ctx2.route('**/*', guard)
    ctx2.route('**/assets/site-config.js', lambda r: r.fulfill(body=unconfigured(), content_type='text/javascript'))
    ctx2.add_init_script("if(!localStorage.getItem('dokdo106.v1'))localStorage.setItem('dokdo106.v1', JSON.stringify({best: 100000, cards: ['life_seal'], counts: {fish: 900, laps: 3, bestLaps: 3}, sound: true, played: 40}))")
    pg2 = ctx2.new_page()
    pg2.goto(base + '/gangchi.html')
    until(pg2, '!!window.__game')
    sv = pg2.evaluate("window.__game.save")
    check('an old save keeps its best score and cards', sv['best'] == 100000 and sv['cards'] == ['life_seal'] and sv['counts']['fish'] == 900 and sv['counts']['bestStage'] == 0, json.dumps(sv, ensure_ascii=False))
    check('the title still shows the old best score', '100,000' in pg2.evaluate("document.querySelector('.best').textContent"))
    check('nothing but the font is asked from outside', not strays, str(strays[:3]))
    b.close()

server.shutdown()
if failed:
    print('FAILED:', failed)
    sys.exit(1)
print('ok gangchi stages: banner, threats by stage, shark/boat/orca hits, Dokdo shrimp, best stage kept')
