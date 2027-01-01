"""돌아온 강치: 스테이지, 힘 고르기, 강치 질주, 위협 셋(범고래·상어·강치잡이 배), 독도새우, 최고 스테이지 기록을 실제 브라우저로 확인합니다.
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
    g("window.__game.setSeed(7); window.__game.setPick('none')")  # 재는 동안은 힘을 고르지 않는다
    pg.click('[data-testid="start"]')
    check('stage banner shows at the start', until(pg, "!document.querySelector('#stagebn').hidden", 3000))
    check('stage banner names stage 1', g("document.querySelector('#stn').textContent") == '스테이지 1')
    check('HUD names the stage and time of day', g("document.querySelector('#secname').textContent") == '스테이지 1 · 아침', g("document.querySelector('#secname').textContent"))
    box = g("(()=>{const r=document.querySelector('#stagebn').getBoundingClientRect();return [r.top,r.bottom,r.left,r.right]})()")
    surf = g("(()=>{const c=document.querySelector('#stage').getBoundingClientRect(),k=Math.min(c.width/360,c.height/640);return c.height-640*k+240*k})()")
    check('banner sits in the sky, above the water line', box[1] < surf, 'bottom=%d surface=%d' % (box[1], surf))
    check('banner fits the phone width', box[2] >= 0 and box[3] <= 390, str(box))
    check('banner goes away by itself', until(pg, "document.querySelector('#stagebn').hidden", 6000))

    # 2) 위협은 씨앗과 스테이지로 정해진다: 상어는 3스테이지의 깊은 길에서, 범고래는 4, 배는 5스테이지에서 처음 만난다.
    plans = [g("window.__game.plan(%d)" % k) for k in range(24)]
    check('stages 1 to 3 have no timed threat', plans[0] == plans[1] == plans[2] == [])
    check('stages 4 and 5 introduce orca and boat', [p[0]['type'] for p in plans[3:5]] == ['범고래', '그물'], str([p[0]['type'] for p in plans[3:5]]))
    laps = [sum(len(p) for p in plans[i:i + 8]) for i in (0, 8, 16)]
    check('threats grow with every lap', laps[0] < laps[1] < laps[2], str(laps))
    check('three boats close stage 8', [q['type'] for q in plans[7]][-3:] == ['그물'] * 3, str([q['type'] for q in plans[7]]))
    check('every threat is announced before it arrives', all(q['warn'] >= 0.9 for p in plans for q in p), str(min([q['warn'] for p in plans for q in p])))

    # 3) 바닥에 붙어 있으면 2스테이지의 그물에는 걸리고, 물 위에 가만히 떠 있으면 깊은 상어는 지나간다.
    p = plans[4][1]
    check('the second threat of stage 5 is a shark', p['type'] == '상어')
    travel(pg, plans[4][0]['t'] - 0.2)
    b0 = plans[4][0]
    g(TO, b0['end'] - 0.6)
    e0 = g("window.__game.energy")
    hit = g(UNTIL_HIT, [b0['end'] + 0.8, 2])
    check('staying up under the boat costs about 30 energy', hit is not None and 29 <= e0 - hit[1] <= 35, 'before=%s hit=%s' % (e0, hit))
    travel(pg, p['t'] - 0.2)
    s0 = g("window.__game.stats")
    g(TO, p['end'] + 0.6)
    st = g("window.__game.stats")
    check('floating at the surface, the deep shark passes below', st['spawn'][1] == s0['spawn'][1] + 1 and st['hit'][1] == s0['hit'][1], json.dumps(st))

    # 4) 범고래는 깊이를 따라온다: 움직이지 않으면 크게 깎이지만 그것만으로 끝나지는 않는다.
    g("window.__game.end()")
    g("window.__game.startAt(4)")
    p = g("window.__game.plan(3)")[0]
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
    pg.wait_for_timeout(500)  # 결과 화면이 막 뜬 직후의 누름은 무시된다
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

    # 8) 스테이지를 넘기면 힘 셋 중 하나를 고른다. 누르고 있던 손가락이 잘못 고르지 않는다.
    G = pg2.evaluate
    G("window.__game.setSeed(5); window.__game.startAt(1); window.__game.setInvincible(true); window.__game.setTimeScale(20)")
    until(pg2, "window.__game.state === 'pick'", 30000)
    check('a power screen opens after stage 1', G("window.__game.state") == 'pick' and G("window.__game.time") < 24.2, str(G("window.__game.time")))
    G("window.__game.setTimeScale(1)")
    check('three powers to choose from', G("document.querySelectorAll('.pow').length") == 3 and len(set(G("window.__game.options"))) == 3)
    check('the next rule is told here', '구멍' in G("document.querySelector('[data-testid=\"next-rule\"]').textContent"))
    pg2.mouse.click(195, 420)
    check('a tap right after the screen opens is ignored', G("window.__game.state") == 'pick')
    pg2.wait_for_timeout(500)
    first = G("window.__game.options[0]")
    pg2.click('[data-testid="pick-0"]')
    check('the chosen power is mine and the game goes on', G("window.__game.state") == 'play' and G("window.__game.powers")[first] == 1, str(G("window.__game.powers")))

    # 9) 꾹 누르면 잠수하고 떼면 솟는다(실제 누름).
    y0 = G("window.__game.y")
    pg2.mouse.move(195, 600); pg2.mouse.down(); pg2.wait_for_timeout(500)
    y1 = G("window.__game.y")
    pg2.mouse.up(); pg2.wait_for_timeout(600)
    check('press dives, release turns it upward', y1 > y0 + 20 and until(pg2, "window.__game.vy < -50", 3000), '%s %s' % (y0, y1))

    # 10) 쉬는 화면과 결과, 첫 화면에 어드벤처로 가는 단추가 있다.
    ADV = "(()=>{const a=document.querySelector('[data-testid=\"adventure\"]');return a&&a.getAttribute('href')==='./games.html'&&a.getBoundingClientRect().height>=44})()"
    pg2.click('[data-testid="pause"]')
    check('pause has the adventure button', G(ADV))
    pg2.click('[data-testid="home"]')
    check('title has the adventure button', G(ADV))

    # 11) 강치 질주: 90초, 기록은 새 칸에만, 두 번째 판에는 지난 내가 함께 달린다.
    before = G("localStorage.getItem('dokdo106.v1')")
    pg2.click('[data-testid="dash"]')
    check('dash shows time and distance', G("document.querySelector('#enl').textContent") == '남은 시간' and '거리' in G("document.querySelector('#scl').textContent"))
    G("window.__game.autoplay(true); window.__game.simulate(91)")
    check('dash ends after 90 seconds', G("window.__game.state") == 'result' and 89.9 < G("window.__game.time") < 90.1, str(G("window.__game.time")))
    d = G("JSON.parse(localStorage.getItem('dokdo106.dash.v1'))")
    check('dash record is kept in its own slot', d['best'] > 1000 and len(d['ghost']) >= 890 and G("localStorage.getItem('dokdo106.v1')") == before, str(d['best']))
    check('dash result has the adventure button', G(ADV))
    pg2.wait_for_timeout(500)
    pg2.click('[data-testid="retry"]')
    G("window.__game.simulate(5)")
    check('my last best swims along', G("window.__game.dash.ghost") >= 890 and '지난 기록' in G("document.querySelector('#cmb').textContent"), G("document.querySelector('#cmb').textContent"))
    pg2.click('[data-testid="pause"]'); pg2.click('[data-testid="home"]')
    check('leaving a dash keeps the old records untouched', G("localStorage.getItem('dokdo106.v1')") and G("window.__game.save.best") == 100000)

    # 12) 작은 화면(320x568)에서도 넘치지 않고 글자 14px, 누르는 곳 44px 이상.
    pg2.set_viewport_size({'width': 320, 'height': 568})
    pg2.wait_for_timeout(300)
    SMALL = """()=>{const bad=[],W=innerWidth;for(const e of document.querySelectorAll('#hud:not([hidden]) *,#screen *')){const r=e.getBoundingClientRect();if(!r.width||e.closest('svg')&&e.tagName!=='svg')continue;
      if(r.right>W+1||r.left<-1)bad.push('넘침 '+e.className+' '+Math.round(r.right));if(e.matches('button,a')&&r.height<44)bad.push('낮음 '+e.textContent);
      if(e.scrollWidth>e.clientWidth+2&&e.matches('button,a'))bad.push('글자 넘침 '+e.textContent);
      if([...e.childNodes].some(n=>n.nodeType===3&&n.data.trim())&&parseFloat(getComputedStyle(e).fontSize)<14)bad.push('작음 '+e.textContent)}return bad}"""
    bad = G(SMALL)
    G("window.__game.setSeed(5); window.__game.startAt(7)"); bad += G(SMALL)
    pg2.click('[data-testid="pause"]'); bad += G(SMALL); pg2.click('[data-testid="home"]')
    G("window.__game.startAt(1); window.__game.setInvincible(true); window.__game.autoplay(false); window.__game.setTimeScale(20)")
    until(pg2, "window.__game.state === 'pick'", 30000); bad += G(SMALL)
    pk = G("(()=>{const r=document.querySelector('.panel').getBoundingClientRect();return [r.top,r.bottom]})()")
    check('the power screen fits a small phone', pk[0] >= 0 and pk[1] <= 568, str(pk))
    check('small phone: nothing overflows or is too small', not bad, str(bad[:5]))
    check('no errors in the second visit', G("window.__game.errors") == 0)
    check('nothing but the font is asked from outside', not strays, str(strays[:3]))
    b.close()

server.shutdown()
if failed:
    print('FAILED:', failed)
    sys.exit(1)
print('ok gangchi stages: banner, rules and threats by stage, powers, Dokdo shrimp, dash, old records kept')
