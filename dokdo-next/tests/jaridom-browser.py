"""자리돔 대행진을 실제 브라우저로 확인합니다: 시작, 누른 쪽으로 헤엄치기, 먹고 커지기, 부딪힌 뒤 문제로 이어 가기, 기록.
usage: python tests/jaridom-browser.py [chromium|webkit|firefox]"""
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
shots = os.environ.get('SHOT_DIR')
failed = []


def check(name, cond, extra=''):
    print(('ok   ' if cond else 'FAIL ') + name, extra, flush=True)
    if not cond:
        failed.append(name)


def until(pg, js, timeout=10000):
    for _ in range(timeout // 100):
        if pg.evaluate(js):
            return True
        pg.wait_for_timeout(100)
    return False


def shot(pg, name):
    if shots:
        pg.screenshot(path=os.path.join(shots, name + '.png'))


G = 'DokdoJari.test.game'
with sync_playwright() as pw:
    exe = os.environ.get('CHROMIUM_EXECUTABLE') if engine == 'chromium' else None
    b = getattr(pw, engine).launch(**({'executable_path': exe} if exe else {}))
    ctx = b.new_context(viewport={'width': 390, 'height': 844}, has_touch=True)
    strays, errs = [], []

    def guard(route):
        url = route.request.url
        if url.startswith(base + '/') or url.startswith(('data:', 'blob:')):
            route.continue_()
        else:
            strays.append(url)
            route.abort()
    ctx.route('**/*', guard)
    # 이 화면은 site-config를 읽지 않지만, 나중에 읽게 되어도 운영 저장소·분석으로 나가지 않게 주소를 비운다.
    blank = re.sub(r"(apiUrl|gaId):'[^']*'", r"\1:''", (ROOT / 'assets/site-config.js').read_text(encoding='utf-8'))
    ctx.route('**/assets/site-config.js', lambda r: r.fulfill(body=blank, content_type='text/javascript'))
    pg = ctx.new_page()
    pg.on('pageerror', lambda e: errs.append(str(e)))
    asked = []
    pg.on('request', lambda r: asked.append(r.url))
    pg.goto(base + '/jaridom.html')
    check('the title shows and fits the phone', until(pg, "!document.getElementById('title').hidden") and pg.evaluate("document.documentElement.scrollWidth<=innerWidth"))
    check('the question bank is not fetched on the first screen', not any('course-data' in u for u in asked))
    r = pg.evaluate("(()=>{const b=document.getElementById('start').getBoundingClientRect();return [b.top,b.bottom,innerHeight]})()")
    check('the start button is on the first screen', r[0] > 0 and r[1] <= r[2], str(r))
    shot(pg, '1-title')
    pg.click('#start')
    check('the game starts with one fish', until(pg, f"{G}&&{G}.state==='play'") and pg.evaluate(f'{G}.me.n') <= 3)
    # 다른 떼·쓰레기를 치우고, 누른 쪽으로 가는지만 본다
    pg.evaluate(f'{G}.junk.length=0;{G}.rivals.forEach(r=>r.wait=999)')
    x0 = pg.evaluate(f'{G}.me.x')
    pg.mouse.move(340, 420)
    pg.mouse.down()
    pg.wait_for_timeout(900)
    x1 = pg.evaluate(f'{G}.me.x')
    check('it swims toward the finger', x1 > x0 + 50, f'{x0:.0f} -> {x1:.0f}')
    pg.mouse.up()
    n0 = pg.evaluate(f'{G}.me.n')
    pg.evaluate(f"""(()=>{{const g={G},m=g.me;for(let i=0;i<12;i++)g.food.push({{x:m.x+Math.cos(m.a)*(30+i*12),y:m.y+Math.sin(m.a)*(30+i*12),ph:0,kind:1,big:false}})}})()""")
    check('eating plankton adds fish', until(pg, f'{G}.me.n>={n0}+8', 4000), str(pg.evaluate(f'{G}.me.n')))
    check('the counter matches', until(pg, f"Number(document.getElementById('h-count').textContent)==={G}.me.n", 2000))
    n0 = pg.evaluate(f'{G}.me.n')
    pg.evaluate(f"(()=>{{const g={G},m=g.me;g.shrimp[0]={{x:m.x,y:m.y,a:0,ph:0}}}})()")
    check('a Dokdo shrimp adds five', until(pg, f'{G}.me.n>={n0}+5', 2000))
    # 큰 떼 그림
    pg.evaluate(f"""(()=>{{const g={G};DokdoJari.grow(g,68);DokdoJari.test.events();for(let i=0;i<400;i++){{g.junk.length=0;g.rivals.forEach(r=>r.wait=999);g.me.inv=1;DokdoJari.step(g,1/60,{{want:Math.sin(i/45)*1.4}})}}g.me.inv=0;g.events.length=0}})()""")
    pg.wait_for_timeout(400)
    check('reaching the goal opens the next sea', pg.evaluate(f'{G}.sea') >= 1 and '바다' in pg.evaluate("document.getElementById('banner-big').textContent"))
    shot(pg, '2-shoal')
    n0 = pg.evaluate(f'{G}.me.n')
    pg.keyboard.down('Space')
    ok = until(pg, f'{G}.me.n<{n0}', 3000)
    pg.keyboard.up('Space')
    check('a sprint costs fish', ok)
    pg.evaluate("DokdoJari.test.pause(true)")
    check('pause shows its panel', pg.evaluate("!document.getElementById('pause-panel').hidden"))
    t0 = pg.evaluate(f'{G}.t')
    pg.wait_for_timeout(400)
    check('time stops while paused', pg.evaluate(f'{G}.t') == t0)
    pg.click('#resume')
    check('the question bank has arrived', until(pg, '!!DokdoJari.test.data', 15000))
    # 부딪힘 → 문제 → 정답이면 절반으로 이어 간다
    n0 = pg.evaluate(f'{G}.me.n')
    pg.evaluate(f"(()=>{{const g={G},m=g.me;m.inv=0;g.junk.push({{x:m.x,y:m.y,k:'net',r:30,vx:0,vy:0,ph:0}})}})()")
    check('a crash asks a question', until(pg, "!document.getElementById('ask').hidden", 4000))
    shot(pg, '3-question')
    n0 = pg.evaluate(f'{G}.me.n')
    q = pg.evaluate("document.getElementById('ask-q').textContent")
    right = pg.evaluate("""(()=>{const q=DokdoJari.test.data.questions.find(q=>q.ko.q===document.getElementById('ask-q').textContent);const t=q.ko.choices[q.answer];return [...document.querySelectorAll('.j-choice')].findIndex(b=>b.textContent===t)})()""")
    pg.locator('.j-choice').nth(right).click()
    check('the answer shows its reason and source', pg.evaluate("document.getElementById('ask-explain').textContent.length>5&&!!document.querySelector('#ask-src a')"), q)
    shot(pg, '4-answer')
    pg.click('#ask-next')
    check('a right answer keeps half', until(pg, f"{G}.state==='play'", 2000) and pg.evaluate(f'{G}.me.n') in range((n0 + 1) // 2, (n0 + 1) // 2 + 6), f"{n0} -> {pg.evaluate(f'{G}.me.n')}")
    # 틀리면 끝나고 기록이 남는다
    pg.evaluate(f"(()=>{{const g={G},m=g.me;m.inv=0;g.junk.push({{x:m.x,y:m.y,k:'bag',r:17,vx:0,vy:0,ph:0}})}})()")
    until(pg, "!document.getElementById('ask').hidden", 4000)
    q2 = pg.evaluate("document.getElementById('ask-q').textContent")
    check('the second question is a new one', q2 != q)
    wrong = pg.evaluate("""(()=>{const q=DokdoJari.test.data.questions.find(q=>q.ko.q===document.getElementById('ask-q').textContent);const t=q.ko.choices[q.answer];return [...document.querySelectorAll('.j-choice')].findIndex(b=>b.textContent!==t)})()""")
    pg.locator('.j-choice').nth(wrong).click()
    pg.click('#ask-next')
    check('a wrong answer ends the run', until(pg, "!document.getElementById('result').hidden", 2000))
    peak = pg.evaluate(f'{G}.peak')
    check('the result shows the biggest shoal', pg.evaluate("document.getElementById('r-count').textContent") == f'{peak}마리')
    shot(pg, '5-result')
    saved = pg.evaluate("JSON.parse(localStorage.getItem('dk-jaridom-v1'))")
    check('the record is saved on this device', saved['best'] == peak and saved['sea'] >= 2, json.dumps(saved))
    pg.click('#again')
    check('it starts again from one', until(pg, f"{G}.state==='play'&&{G}.me.n<=3", 3000))
    # 완주
    pg.evaluate(f"(()=>{{const g={G};g.junk.length=0;g.rivals.forEach(r=>r.wait=999);DokdoJari.grow(g,400);DokdoJari.test.events()}})()")
    check('three hundred fish finishes the parade', until(pg, "document.getElementById('r-title').textContent.includes('완성')", 3000))
    # 놀이터 카드
    pg.goto(base + '/games.html')
    check('the playground card shows my shoal', until(pg, "!!document.getElementById('jari-growth')&&!document.getElementById('jari-growth').hidden") and '최고 300마리' in pg.evaluate("document.getElementById('jari-growth-text').textContent"), pg.evaluate("document.getElementById('jari-growth-text').textContent"))
    if shots:
        pg.locator('#jari-card-link').scroll_into_view_if_needed()
        shot(pg, '6-card')
    # 컴퓨터 화면
    wide = b.new_context(viewport={'width': 1280, 'height': 720})
    wide.route('**/*', guard)
    w = wide.new_page()
    w.on('pageerror', lambda e: errs.append('wide: ' + str(e)))
    w.goto(base + '/jaridom.html')
    w.click('#start')
    until(w, f"{G}&&{G}.state==='play'")
    w.keyboard.down('ArrowLeft')
    w.wait_for_timeout(700)
    w.keyboard.up('ArrowLeft')
    check('arrow keys steer on a computer', w.evaluate(f'Math.abs(Math.abs({G}.me.a)-Math.PI)<.4'))
    shot(w, '7-wide')
    check('no page errors', not errs, str(errs[:3]))
    check('nothing is asked from outside', not strays, str(strays[:3]))
    b.close()

server.shutdown()
if failed:
    print('FAILED:', failed)
    sys.exit(1)
print('ok jaridom: swim, eat, shrimp, seas, sprint, pause, question rescue, record, card')
