"""자리돔 2(커지는 바다)를 실제 브라우저로 확인합니다: 시작, 누른 쪽으로 헤엄치기, 먹으면 커지고 쓰레기는 작아지기,
작은 물고기를 이기고 남긴 먹이 먹기, 큰 물고기에게 들이받힌 뒤 문제로 이어 가기, 으뜸, 기록, 작은 화면.
usage: python tests/jaridom2-browser.py [chromium|webkit|firefox]"""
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


def tap(where, sel=None, nth=None, wait=750):
    """화면이 바뀐 직후의 누름은 일부러 무시되므로(assets/tap-guard.js) 사람처럼 잠깐 뒤에 누른다"""
    where.wait_for_timeout(wait)
    loc = where.locator(sel)
    (loc if nth is None else loc.nth(nth)).click()


G = 'DokdoJari2.test.game()'
T = 'DokdoJari2.test'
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
    pg.goto(base + '/jaridom2.html')
    check('the title shows and fits the phone', until(pg, "!document.getElementById('title').hidden") and pg.evaluate("document.documentElement.scrollWidth<=innerWidth"))
    check('the question bank is not fetched on the first screen', not any('course-data' in u for u in asked))
    r = pg.evaluate("(()=>{const b=document.getElementById('start').getBoundingClientRect();return [b.top,b.bottom,innerHeight]})()")
    check('the start button is on the first screen', r[0] > 0 and r[1] <= r[2], str(r))
    check('the stick and the dash button wait off screen', pg.evaluate("document.getElementById('boost').hidden&&document.getElementById('hud').hidden&&getComputedStyle(document.querySelector('.joystick')).display==='none'"))
    shot(pg, '1-title')
    tap(pg, '#start')
    check('the game starts as one small fish', until(pg, f"{T}.game()&&{G}.state==='play'") and pg.evaluate(f'{G}.me.m') < 12)
    check('the stick, the dash button and the size board appear', pg.evaluate("!document.getElementById('boost').hidden&&!document.getElementById('board').hidden&&getComputedStyle(document.querySelector('.joystick')).display!=='none'"))
    check('the board lists me', pg.evaluate("document.querySelectorAll('#board-list li.me').length===1"))
    shot(pg, '2-start')
    # 조용한 바다로 만들고 하나씩 본다: 다른 물고기는 치우고 새로 오지 않게, 쓰레기는 구석으로
    QUIET = f"(()=>{{const g={G};g.fish.length=0;g.spawn=-1e9;g.inv=0;g.bad.forEach(b=>{{b.x=2170;b.y=2170}});g.food=g.food.filter(f=>Math.hypot(f.x-g.me.x,f.y-g.me.y)>400)}})()"
    pg.evaluate(QUIET)
    x0 = pg.evaluate(f'{G}.me.x')
    pg.mouse.move(340, 440)
    pg.mouse.down()
    pg.wait_for_timeout(900)
    x1 = pg.evaluate(f'{G}.me.x')
    check('it swims toward the finger', x1 > x0 + 50, f'{x0:.0f} -> {x1:.0f}')
    pg.mouse.up()
    pg.wait_for_timeout(300)
    xa, ta = pg.evaluate(f'[{G}.me.x,{G}.t]')
    pg.wait_for_timeout(700)
    xb, tb = pg.evaluate(f'[{G}.me.x,{G}.t]')
    full = pg.evaluate(f'DokdoJari2.speedOf({G}.me.m)')
    check('letting go slows it to a drift', 0 < (xb - xa) / (tb - ta) < full * .3, f'{(xb - xa) / (tb - ta):.0f} of {full:.0f}')
    # 물고기 바로 옆을 누르면 천천히 간다
    pg.mouse.move(195 + 40, 422)
    pg.mouse.down()
    pg.wait_for_timeout(250)
    xa, ta = pg.evaluate(f'[{G}.me.x,{G}.t]')
    pg.wait_for_timeout(600)
    xb, tb = pg.evaluate(f'[{G}.me.x,{G}.t]')
    pg.mouse.up()
    check('a finger close to the fish moves it gently', full * .25 < (xb - xa) / (tb - ta) < full * .6, f'{(xb - xa) / (tb - ta):.0f} of {full:.0f}')
    check('the sea starts with little litter and one bigger fish', pg.evaluate(f"DokdoJari2.litterWant({G})===5&&DokdoJari2.bigWant({G})===1"))
    pg.evaluate(QUIET)
    m0 = pg.evaluate(f'{G}.me.m')
    pg.evaluate(f"(()=>{{const g={G},m=g.me;for(let i=0;i<5;i++)g.food.push({{k:'plankton',x:m.x,y:m.y,ph:0}})}})()")
    check('plankton makes it bigger, one each', until(pg, f'{G}.me.m>={m0}+5&&{G}.me.m<{m0}+9', 3000), str(pg.evaluate(f'{G}.me.m')))
    check('the counter matches', until(pg, f"Number(document.getElementById('h-count').textContent)===Math.floor({G}.me.m)", 2000))
    pg.evaluate(QUIET)
    m0 = pg.evaluate(f'{G}.me.m')
    pg.evaluate(f"(()=>{{const g={G},m=g.me;g.food.push({{k:'shrimp',x:m.x,y:m.y,ph:0}})}})()")
    check('a Dokdo shrimp adds eight', until(pg, f'{G}.me.m>={m0}+8&&{G}.me.m<{m0}+12', 3000), str(pg.evaluate(f'{G}.me.m')))
    pg.evaluate(QUIET)
    m0 = pg.evaluate(f'{G}.me.m')
    pg.evaluate(f"(()=>{{const g={G},m=g.me;g.bad.push({{k:'bottle',x:m.x,y:m.y,a:0,ph:0}})}})()")
    check('a plastic bottle makes it smaller by six', until(pg, f'{G}.me.m>={m0}-6&&{G}.me.m<{m0}-2&&{G}.hurt===1', 3000), str(pg.evaluate(f'{G}.me.m')))
    # 나보다 작은 물고기를 들이받으면 커지고, 남긴 먹이를 먹으면 또 커진다
    pg.evaluate(QUIET)
    m0 = pg.evaluate(f'{G}.me.m')
    pg.evaluate(f"(()=>{{const g={G},m=g.me;g.fish.push({{id:900,x:m.x+3,y:m.y,a:0,m:9,kind:1,think:99,tx:m.x,ty:m.y,care:true}})}})()")
    check('bumping a smaller fish wins it and grows me', until(pg, f'{G}.ate===1&&{G}.me.m>{m0}+2', 3000), str(pg.evaluate(f'{G}.me.m')))
    # 이기면 곧바로 몸집의 30%, 남긴 먹이(50%)를 다 먹으면 모두 80%가 내 것이 된다
    pg.evaluate(f"(()=>{{const g={G},m=g.me;for(const f of g.food)if(f.k==='bit'){{f.x=m.x;f.y=m.y}}}})()")
    check('eating the food it left grows me again', until(pg, f"{G}.me.m>{m0}+7.19&&{G}.me.m<{m0}+11&&!{G}.food.some(f=>f.k==='bit')", 3000), f"{m0} -> {pg.evaluate(f'{G}.me.m')}")
    pg.evaluate(f"(()=>{{const g={G},m=g.me;m.m=29.5;g.food.push({{k:'plankton',x:m.x,y:m.y,ph:0}})}})()")
    check('growing to 30 earns a new name', until(pg, "document.getElementById('h-sea').textContent==='날쌘 자리돔'&&!document.getElementById('banner').hidden&&document.getElementById('banner-big').textContent==='날쌘 자리돔'", 3000))
    shot(pg, '3-bigger')
    pg.evaluate(QUIET)
    m0 = pg.evaluate(f'{G}.me.m')
    pg.keyboard.down('Space')
    ok = until(pg, f'{G}.me.m<{m0}-1&&{G}.boosting', 3000)
    pg.keyboard.up('Space')
    check('a dash costs size', ok)
    tap(pg, '#pause')
    check('pause shows its panel', pg.evaluate("!document.getElementById('pause-panel').hidden"))
    t0 = pg.evaluate(f'{G}.t')
    pg.wait_for_timeout(400)
    check('time stops while paused', pg.evaluate(f'{G}.t') == t0)
    tap(pg, '#resume')
    check('the question bank has arrived', until(pg, f'{T}.ready()', 15000))
    # 큰 물고기에게 들이받힘 → 문제 → 정답이면 절반으로 이어 간다
    pg.evaluate(QUIET)
    pg.evaluate(f"(()=>{{const g={G},m=g.me;m.m=60;g.peak=60;g.fish.push({{id:901,x:m.x+3,y:m.y,a:0,m:200,kind:4,think:99,tx:m.x,ty:m.y,care:true}})}})()")
    check('a bigger fish asks a question', until(pg, "!document.getElementById('ask').hidden", 4000) and '방어' in pg.evaluate("document.getElementById('ask-why').textContent"))
    shot(pg, '4-question')
    q = pg.evaluate("document.getElementById('ask-q').textContent")
    right = pg.evaluate("""(()=>{const q=DokdoCourseData.questions.find(q=>q.ko.q===document.getElementById('ask-q').textContent);const t=q.ko.choices[q.answer];return [...document.querySelectorAll('.j-choice')].findIndex(b=>b.textContent===t)})()""")
    tap(pg, '.j-choice', right)
    check('the answer shows its reason and source', pg.evaluate("document.getElementById('ask-explain').textContent.length>5&&!!document.querySelector('#ask-src a')"), q)
    tap(pg, '#ask-next')
    check('a right answer keeps half', until(pg, f"{G}.state==='play'", 2000) and 30 <= pg.evaluate(f'{G}.me.m') < 34, str(pg.evaluate(f'{G}.me.m')))
    # 두 번째는 문제 없이 끝나고 기록이 남는다
    pg.evaluate(QUIET)
    pg.evaluate(f"(()=>{{const g={G},m=g.me;g.fish.push({{id:902,x:m.x+3,y:m.y,a:0,m:200,kind:0,think:99,tx:m.x,ty:m.y,care:true}})}})()")
    check('the second bump ends the swim', until(pg, "!document.getElementById('result').hidden", 4000))
    check('the result tells the biggest size and its name', pg.evaluate("document.getElementById('r-count').textContent==='60'&&document.getElementById('r-rank').textContent==='날쌘 자리돔'&&document.getElementById('r-title').textContent.includes('용치놀래기')"))
    sv = json.loads(pg.evaluate("localStorage.getItem('dk-jaridom2-v1')"))
    check('the record stays on this device', sv['best'] == 60 and sv['plays'] == 1 and sv['wins'] == 0 and sv['ate'] == 1, json.dumps(sv))
    shot(pg, '5-result')
    # 한 번 더: 300이 되면 으뜸
    tap(pg, '#again')
    check('again starts a new swim', until(pg, f"{T}.game()&&{G}.state==='play'&&{G}.me.m<14"))
    pg.evaluate(QUIET)
    pg.evaluate(f"(()=>{{const g={G},m=g.me;m.m=299.5;g.food.push({{k:'plankton',x:m.x,y:m.y,ph:0}})}})()")
    check('reaching 300 wins', until(pg, "!document.getElementById('result').hidden&&document.getElementById('r-title').textContent.includes('가장 커졌어요')", 4000) and pg.evaluate("document.getElementById('r-count').textContent") == '300')
    sv = json.loads(pg.evaluate("localStorage.getItem('dk-jaridom2-v1')"))
    check('the win is recorded', sv['best'] == 300 and sv['wins'] == 1 and sv['plays'] == 2, json.dumps(sv))
    shot(pg, '6-win')
    tap(pg, '#home')
    check('the first screen shows my record', '300' in pg.evaluate("document.getElementById('t-best').textContent"))
    # 어드벤처(놀이 모음)에서 들어가는 길과 기록
    pg.goto(base + '/games.html')
    check('the games page links to it with my record', until(pg, "!!document.getElementById('jari2-card-link')") and pg.evaluate("(()=>{const l=document.getElementById('jari2-card-link');return l.getAttribute('href')==='./jaridom2.html'&&l.textContent.includes('300')})()"))
    # 손상된 저장이 있어도 열린다
    pg.evaluate("localStorage.setItem('dk-jaridom2-v1','{\"best\":\"<img src=x>\",\"used\":7}')")
    pg.goto(base + '/jaridom2.html')
    check('a damaged save opens cleanly', until(pg, "!document.getElementById('title').hidden") and pg.evaluate("document.getElementById('t-best').textContent===''"))
    # 작은 휴대폰과 가로 화면
    for name, vw, vh in (('small', 320, 568), ('wide', 844, 390)):
        c2 = b.new_context(viewport={'width': vw, 'height': vh}, has_touch=True)
        c2.route('**/*', guard)
        w = c2.new_page()
        w.on('pageerror', lambda e: errs.append(str(e)))
        w.goto(base + '/jaridom2.html')
        until(w, "!document.getElementById('title').hidden")
        r = w.evaluate("(()=>{const b=document.getElementById('start');b.scrollIntoView({block:'center'});const q=b.getBoundingClientRect();return [q.top,q.bottom,innerHeight,document.documentElement.scrollWidth<=innerWidth]})()")
        check(f'{name}: the start button can be reached and nothing spills sideways', r[0] >= 0 and r[1] <= r[2] and r[3], str(r))
        tap(w, '#start')
        until(w, f"{T}.game()&&{G}.state==='play'")
        w.evaluate(f"{G}.inv=1e9")
        w.wait_for_timeout(2500)
        fit = w.evaluate("""(()=>{const box=s=>document.querySelector(s).getBoundingClientRect(),hit=(a,b)=>a.left<b.right&&b.left<a.right&&a.top<b.bottom&&b.top<a.bottom;
          const hud=box('#hud'),board=box('#board'),boost=box('#boost'),joy=box('.joystick'),pause=box('#pause');
          const inside=r=>r.left>=0&&r.top>=0&&r.right<=innerWidth+.5&&r.bottom<=innerHeight+.5;
          return {spill:document.documentElement.scrollWidth<=innerWidth,inside:[board,boost,joy,pause].every(inside),apart:!hit(board,pause)&&!hit(board,boost)&&!hit(board,joy)&&!hit(boost,joy)&&!hit(hud,boost)&&!hit(hud,joy),
            big:boost.width>=44&&pause.width>=44,font:[...document.querySelectorAll('#hud *,#board *,#boost *')].every(e=>!e.childNodes.length||[...e.childNodes].every(n=>n.nodeType!==3||!n.textContent.trim())||parseFloat(getComputedStyle(e).fontSize)>=14)}})()""")
        check(f'{name}: the play screen fits, buttons do not overlap, and text is 14px or more', all(fit.values()), json.dumps(fit))
        shot(w, '7-' + name)
        c2.close()
    check('no page errors', not errs, str(errs[:3]))
    check('nothing is asked from outside', not strays, str(strays[:3]))
    b.close()

server.shutdown()
if failed:
    print('FAILED:', failed)
    sys.exit(1)
print('ok jaridom2: swim, grow, shrink, win a fish, eat what it leaves, names, dash, pause, question rescue, goal, record, card, small screens')
