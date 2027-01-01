"""독도에서 살아남기를 실제 브라우저로 확인합니다: 준비물, 건지기, 만들기, 본부 교신, 밤, 아침, 쓰러짐, 구조, 이어 하기.
usage: python tests/survival-browser.py [chromium|webkit|firefox]"""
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


def until(pg, js, timeout=8000):
    for _ in range(timeout // 100):
        if pg.evaluate(js):
            return True
        pg.wait_for_timeout(100)
    return False


def shot(pg, name):
    if shots:
        pg.wait_for_timeout(900)
        pg.screenshot(path=os.path.join(shots, name + '.png'))


def tap(where, sel=None, nth=None, wait=460):
    """화면이 바뀐 직후의 누름은 일부러 무시되므로(assets/tap-guard.js) 사람처럼 잠깐 뒤에 누른다"""
    where.wait_for_timeout(wait)
    loc = where.locator(sel)
    (loc if nth is None else loc.nth(nth)).click()


T = 'DokdoSurvival.test'
S = T + '.save'
FIT = "(()=>{const b=[...document.querySelectorAll('#choices button')];return b.length>0&&b.every(x=>{const r=x.getBoundingClientRect();return r.top>=0&&r.bottom<=innerHeight+1&&r.left>=0&&r.right<=innerWidth+1&&r.height>=43&&x.scrollWidth<=x.clientWidth+1})})()"

SEEN = "(()=>{const d=DokdoSurvival.test.deck(),c=document.querySelector('#scene').getBoundingClientRect(),q=document.querySelector('#play').getBoundingClientRect(),side=c.width<innerWidth-40;return side?q.left>=c.right-1&&d.top>=0&&d.bottom<=c.height:d.top>=d.hud-60&&d.bottom<=d.free+1})()"

def setup(pg, js):
    """도전을 원하는 상태로 바꾸고 첫 화면에서 이어 간다. js는 s와 g(지금 도전)를 고치는 문장"""
    pg.evaluate(f"(()=>{{const s={S},g=s.run;{js};{T}.save=s}})()")
    tap(pg, '#start')
    pg.evaluate(f'{T}.settle()')


with sync_playwright() as pw:
    exe = os.environ.get('CHROMIUM_EXECUTABLE') if engine == 'chromium' else None
    b = getattr(pw, engine).launch(**({'executable_path': exe} if exe else {}))
    strays, errs = [], []
    # 이 화면은 site-config를 읽지 않지만, 나중에 읽게 되어도 운영 저장소·분석으로 나가지 않게 주소를 비운다.
    blank = re.sub(r"(apiUrl|gaId):'[^']*'", r"\1:''", (ROOT / 'assets/site-config.js').read_text(encoding='utf-8'))

    def guard(route):
        url = route.request.url
        if url.startswith(base + '/') or url.startswith(('data:', 'blob:')):
            route.continue_()
        else:
            strays.append(url)
            route.abort()

    def context(**kw):
        ctx = b.new_context(**kw)
        ctx.route('**/*', guard)
        ctx.route('**/assets/site-config.js', lambda r: r.fulfill(body=blank, content_type='text/javascript'))
        return ctx

    pg = context(viewport={'width': 390, 'height': 844}, has_touch=True, device_scale_factor=2 if shots else 1).new_page()
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto(base + '/survival.html')
    check('the title fits the phone', until(pg, "!document.getElementById('title').hidden") and pg.evaluate('document.documentElement.scrollWidth<=innerWidth'))
    box = pg.evaluate("(()=>{const r=document.getElementById('start').getBoundingClientRect(),n=document.querySelector('#title .v-note').getBoundingClientRect();return [r.top,r.bottom,n.bottom,innerHeight]})()")
    check('the start button and the made-up note are on the first screen', box[0] > 0 and box[1] <= box[3] and box[2] <= box[3], str(box))
    check('just looking saves nothing', pg.evaluate("localStorage.getItem('dokdo-survival-v1')") is None)
    shot(pg, 's01-title')
    tap(pg, '#start')
    check('the first try starts at once, with the event of the day', pg.evaluate("document.getElementById('pick').hidden&&document.querySelectorAll('[data-ev]').length===2"))
    check('every uncertain choice shows its chance and its price', pg.evaluate("[...document.querySelectorAll('[data-ev]')].every(b=>/성공 \\d+%.*놓치면|꼭 돼요/.test(b.textContent.replace(/\\n/g,' ')))"), pg.evaluate("[...document.querySelectorAll('[data-ev]')].map(b=>b.textContent).join('|')"))
    check('the raft wears down separately from strength', pg.evaluate("document.querySelectorAll('#h-hp i.on').length===10&&document.querySelectorAll('#h-raft i.on').length===5"))
    check('the forecast names tonight in one line', '10번 중' in pg.inner_text('#h-sky'), pg.inner_text('#h-sky'))
    check('everything fits the phone', pg.evaluate(FIT))
    setup(pg, "g.ev='';g.rng=5;g.drift=['plank','part']")
    check('two things float by, each with its chance', pg.evaluate("document.querySelectorAll('.v-card .v-bar').length") == 2)
    shot(pg, 's03-day')
    r = pg.evaluate("(()=>{const r=document.querySelector('.v-card').getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]})()")
    pg.wait_for_timeout(460)
    pg.mouse.click(*r)
    pg.wait_for_timeout(70)
    pg.mouse.click(*r)
    pg.wait_for_timeout(200)
    check('a double tap is one action', pg.evaluate(f'{S}.run.acts') == 1)
    before = pg.evaluate(f'JSON.stringify([{S}.run.rng,{S}.run.drift])')
    pg.reload()
    until(pg, "!document.getElementById('title').hidden")
    check('a reload cannot change what comes', pg.evaluate(f'JSON.stringify([{S}.run.rng,{S}.run.drift])') == before and '이어서' in pg.inner_text('#start'))
    # 만들기: 할 일을 줄이지 않는다. 신호기 재료가 모이면 큰 단추 하나만 남는다
    for name in ('roof', 'barrel', 'anchor', 'raft'):
        setup(pg, 'g.acts=2;g.phase="day";g.ev="";g.raft=3;Object.assign(g.bag,{wood:9,rope:9,part:0})')
        tap(pg, '.v-btn.hot')
        if name == 'roof':
            shot(pg, 's04-craft')
        tap(pg, f'[data-craft={name}]')
        check(f'{name} is made without costing a turn', pg.evaluate(f"{S}.run.acts===2&&({S}.run.made.{name}>0||{S}.run.raft===5)&&!document.getElementById('sheet').open"))
    setup(pg, 'Object.assign(g.bag,{wood:9,part:3});g.ev=""')
    check('the signal gets its own big button', pg.evaluate("document.querySelectorAll('[data-signal]').length===1&&document.querySelectorAll('#choices .v-row button').length===1"))
    tap(pg, '[data-signal]')
    check('the signal is fixed', pg.evaluate(f'{S}.run.made.radio===1'))
    shot(pg, 's05-built')
    # 라디오 퀴즈: 틀림, 맞음
    for right in (False, True):
        setup(pg, 'g.quiz=1;g.phase="day";g.acts=2;g.ev="";Object.assign(g.bag,{food:5,water:1})')
        until(pg, '!!window.DokdoCourseData')
        w = pg.evaluate(f'{S}.run.bag.water')
        tap(pg, '#choices [data-radio]')
        until(pg, "document.querySelectorAll('.v-choice').length>=2")
        q = pg.inner_text('#a-q')
        i = pg.evaluate("q=>{const o=DokdoCourseData.questions.find(x=>x.ko.q===q&&[...document.querySelectorAll('.v-choice')].every(b=>x.ko.choices.includes(b.textContent)));return [...document.querySelectorAll('.v-choice')].findIndex(b=>b.textContent===o.ko.choices[o.answer])}", q)
        n = pg.evaluate("document.querySelectorAll('.v-choice').length")
        tap(pg, '.v-choice', i if right else (i + 1) % n)
        check(f'the answer ({right}) is explained with its source', pg.evaluate("!document.getElementById('a-after').hidden&&!!document.querySelector('#a-src a[href^=https]')"))
        if right:
            shot(pg, 's06-radio')
            tap(pg, '#a-next button')
        else:
            tap(pg, '#a-next button')
        check(f'supplies ({right}) come only for a right answer, without costing an action', pg.evaluate(f'{S}.run.bag.water') == w + (1 if right else 0) and pg.evaluate(f'{S}.run.acts') == 2)
    # 해 질 녘과 밤
    setup(pg, "g.phase='dusk';g.acts=0;g.day=2;g.hp=9;g.raft=5;g.threat='wind';g.made.anchor=0;Object.assign(g.bag,{food:5,water:5,rope:3})")
    check('dusk turns into night by itself, with two ways to hold on', pg.evaluate(f"{S}.run.phase==='night'&&document.querySelectorAll('#choices button').length===2") and pg.evaluate(FIT))
    pg.evaluate(f'{T}.settle()')
    pg.wait_for_timeout(1300)
    shot(pg, 's08-wind')
    tap(pg, '#choices button', 0)
    check('something else happens before dawn', pg.evaluate(f"{S}.run.step==='scene'&&{S}.run.bag.rope<=1"))
    tap(pg, '#choices button', 1)
    check('the night ends with the raft seen from far away and no buttons', until(pg, f"{T}.quiet()&&!document.getElementById('quiet').hidden&&getComputedStyle(document.getElementById('play')).visibility==='hidden'"))
    pg.wait_for_timeout(1500)
    shot(pg, 's08-quiet')
    check('morning comes by itself and breakfast is eaten', until(pg, f'!{T}.quiet()&&{S}.run.day===3&&{S}.run.phase==="day"&&getComputedStyle(document.getElementById("play")).visibility==="visible"'))
    shot(pg, 's09-morning')
    setup(pg, "g.phase='night';g.step='threat';g.threat='rain';g.made.roof=0;g.day=5;g.hp=1;g.rng=1;g.bag.part=1;g.made.radio=0;g.bag.wood=0")
    pg.wait_for_timeout(1300)
    shot(pg, 's10-rain')
    tap(pg, '#choices button >> nth=-1')
    check('at zero the try ends kindly', until(pg, "!document.getElementById('end').hidden") and '구해 줬어요' in pg.inner_text('#e-title') and '남았어요' in pg.inner_text('#e-text') or '됐는데' in pg.inner_text('#e-text'))
    shot(pg, 's11-down')
    pg.evaluate(f"(()=>{{const s={S};s.nights=9;{T}.save=s}})()")
    tap(pg, '#start')
    tap(pg, '#change')
    check('nights held open new starts', pg.evaluate("document.querySelectorAll('#p-list button:not(:disabled)').length") == 3)
    tap(pg, '[data-perk=rope]')
    setup(pg, "Object.assign(g,{day:5,phase:'night',step:'threat',threat:'calm',hp:7});Object.assign(g.bag,{food:4,water:4});g.made.radio=1;g.made.roof=1")
    shot(pg, 's12-last')
    tap(pg, '#choices .lime')
    check('the ship comes after the fifth night', until(pg, "!document.getElementById('end').hidden") and pg.inner_text('#e-stars') == '★★★')
    pg.wait_for_timeout(1500)
    shot(pg, 's13-saved')
    pg.goto(base + '/games.html')
    check('the playground card shows my record', until(pg, "!!document.getElementById('survival-growth')&&!document.getElementById('survival-growth').hidden") and '구조 1번' in pg.evaluate("document.getElementById('survival-growth-text').textContent"))
    if shots:
        pg.locator('#survival-growth').scroll_into_view_if_needed()
        shot(pg, 's14-card')
    for name, w, h in (('wide', 1280, 720), ('low', 844, 390), ('small', 320, 568), ('tablet', 820, 1180)):
        w1 = context(viewport={'width': w, 'height': h}).new_page()
        w1.on('pageerror', lambda e, n=name: errs.append(n + ': ' + str(e)))
        w1.goto(base + '/survival.html')
        until(w1, "!document.getElementById('title').hidden")
        tap(w1, '#start')
        setup(w1, "g.ev='';g.drift=['buoy2','logs'];g.bag.wood=9;g.bag.rope=9;g.made.roof=2")
        check(f'{name}: day fits', w1.evaluate(FIT), str(w1.evaluate("[...document.querySelectorAll('#choices button')].map(b=>{const r=b.getBoundingClientRect();return [r.left|0,r.top|0,r.right|0,r.bottom|0]})")))
        shot(w1, 's15-' + name)
        setup(w1, "g.phase='night';g.step='threat';g.threat='rain'")
        check(f'{name}: night fits', w1.evaluate(FIT))
        # 1/1 교수님: "다 가리는데". 뗏목(돛 끝부터 통나무 밑까지)이 상태 줄과 선택 창 사이에 온전히 보이고, 넓은 화면에서는 그림 위에 아무것도 없다.
        w1.wait_for_timeout(300)
        check(f'{name}: the raft is not covered', w1.evaluate(SEEN), w1.evaluate(f"JSON.stringify({T}.deck())"))
        check(f'{name}: the background music runs after the first press', until(w1, f"{T}.music()&&{T}.music().state==='running'&&{T}.music().notes>0"))
    check('no page errors', not errs, str(errs[:3]))
    check('nothing is asked from outside', not strays, str(strays[:3]))
    b.close()

server.shutdown()
if failed:
    print('FAILED:', failed)
    sys.exit(1)
print('ok survival: start, drift, craft, radio, dusk, night, morning, down, rescue, card')
