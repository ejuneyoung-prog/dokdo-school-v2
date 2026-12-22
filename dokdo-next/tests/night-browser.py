"""한밤의 노크를 실제 브라우저로 확인합니다: 노크, 말 걸기, 수첩, 문 열기, 다섯 시의 노크, 결말과 기록.
usage: python tests/night-browser.py [chromium|webkit|firefox]"""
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


T = 'DokdoNight.test'
STEP = f'DokdoNight.now({T}.game)'


def ready(pg):
    """글이 다 나오고 고를 것이 생길 때까지"""
    pg.evaluate(f'{T}.finishTyping()')
    return until(pg, "document.querySelectorAll('#choices button').length>0")


def right(pg):
    return pg.evaluate(f"(()=>{{const s={STEP};if(s.type==='event')return DokdoNight.EVENTS.find(e=>e.id===s.id).good==='a'?0:1;if(s.type==='last')return 'open';return s.shadow?'shut':'open'}})()")


def pick(pg, c):
    tap(pg, '#choices button', c) if isinstance(c, int) else tap(pg, f'#choices .{c}')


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

    pg = context(viewport={'width': 390, 'height': 844}, has_touch=True).new_page()
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto(base + '/night.html')
    check('the title fits the phone', until(pg, "!document.getElementById('title').hidden") and pg.evaluate('document.documentElement.scrollWidth<=innerWidth'))
    box = pg.evaluate("(()=>{const r=document.getElementById('start').getBoundingClientRect();return [r.top,r.bottom,innerHeight]})()")
    check('the start button is on the first screen', box[0] > 0 and box[1] <= box[2], str(box))
    check('it says on the first screen that the story is made up', pg.evaluate("document.querySelector('#title .n-note').getBoundingClientRect().bottom<innerHeight"))
    shot(pg, 'n1-title')
    tap(pg, '#start')
    check('someone knocks', until(pg, f"{T}.text.startsWith('똑. 똑. 똑.')"))
    check('the words appear little by little', pg.evaluate(f"document.getElementById('story').textContent.length<{T}.text.length"))
    tap(pg, '#skip')
    check('tapping shows the whole line and the choices', pg.evaluate("document.querySelectorAll('#choices button').length") == 3)
    tap(pg, '#choices .talk')
    tap(pg, '#choices .talk')
    check('the guest tells two things and then only the door is left', pg.evaluate("[document.querySelectorAll('#said p').length,document.querySelectorAll('#choices button').length].join()") == '2,2')
    shot(pg, 'n2-knock')
    hidden = pg.evaluate("[...document.querySelectorAll('#choices button')].every(b=>{const r=b.getBoundingClientRect();return r.bottom<=innerHeight&&r.right<=innerWidth&&r.height>=44})")
    check('both choices are fully on screen', hidden)
    tap(pg, '#open-book')
    check('the notebook marks who is outside', pg.evaluate(f"document.getElementById('book').open&&document.querySelector('.here').textContent===DokdoNight.GUESTS.find(p=>p.id==={STEP}.id).name"))
    shot(pg, 'n3-book')
    tap(pg, '#close-book')
    # 옳게 골라 새벽까지
    named = {}
    for i in range(8):
        ready(pg)
        kind = pg.evaluate(f'{STEP}.type')
        if kind == 'event' and 'event' not in named:
            named['event'] = 1
            shot(pg, 'n4-event')
        c = right(pg)
        if kind == 'last':
            shot(pg, 'n6-last')
            pick(pg, c)
            break
        pick(pg, c)
        ready(pg)
        if kind == 'knock':
            check(f'knock {i}: the fact and its source are shown', pg.evaluate("!document.getElementById('facts').hidden&&!!document.querySelector('#facts a[href^=https]')"))
            if c == 'open' and 'open' not in named:
                named['open'] = 1
                shot(pg, 'n5-welcome')
        tap(pg, '#choices .next')
    check('all five right ends in the best ending', until(pg, "!document.getElementById('ending').hidden") and pg.evaluate(f'{T}.game.end') == 'dawn')
    check('the ending tells the true part with its source', pg.evaluate("!!document.querySelector('#e-facts a[href*=\"mof.go.kr\"]')"))
    shot(pg, 'n7-dawn')
    saved = pg.evaluate("JSON.parse(localStorage.getItem('dk-night-v1'))")
    check('the ending and pieces are saved on this device', saved['ends'] == ['dawn'] and 'gangchi' in saved['pieces'], json.dumps(saved))
    # 모두 틀리게 골라 불이 꺼질 때까지
    tap(pg, '#again')
    fooled = False
    for i in range(8):
        ready(pg)
        kind = pg.evaluate(f'{STEP}.type')
        c = right(pg)
        pick(pg, 1 - c if isinstance(c, int) else 'shut' if c == 'open' else 'open')
        ready(pg)
        if kind == 'knock' and c == 'shut' and not fooled:
            fooled = True
            shot(pg, 'n8-fooled')
        tap(pg, '#choices .next')
        if pg.evaluate(f'!!{T}.game.end'):
            break
    check('when the lamps go out the night ends', pg.evaluate(f'{T}.game.end') == 'dark')
    shot(pg, 'n9-dark')
    tap(pg, '#home')
    check('found endings show on the title', pg.evaluate("document.querySelectorAll('#t-ends .on').length") == 2)
    # 덜 무섭게: 글이 한 번에 나온다
    tap(pg, '#start-soft')
    check('the gentle mode shows the words at once', pg.evaluate(f"document.getElementById('story').textContent==={T}.text"))
    check('the gentle mode is remembered', pg.evaluate("JSON.parse(localStorage.getItem('dk-night-v1')).soft"))
    # 두 번 누르기: '다음'을 두 번 눌러도 다음 손님의 문이 정해지지 않는다. Enter를 누르고 있어도 문이 열리지 않는다
    pg.focus('#choices .talk')
    pg.wait_for_timeout(460)
    for _ in range(12):
        pg.keyboard.down('Enter')
        pg.wait_for_timeout(45)
    pg.keyboard.up('Enter')
    check('holding Enter does not open the door', pg.evaluate(f'!{STEP}.done'))
    pick(pg, 'shut')
    pg.wait_for_timeout(460)
    r = pg.evaluate("(()=>{const r=document.querySelector('#choices .next').getBoundingClientRect();return [r.x+r.width*.7,r.y+r.height/2]})()")
    pg.mouse.click(*r)
    pg.wait_for_timeout(70)
    pg.mouse.click(*r)
    pg.wait_for_timeout(200)
    check('double-tapping next does not decide the next caller', pg.evaluate(f'{T}.game.i===1&&!{STEP}.done'))
    # 다섯 시에 고른 직후 나가도 오류가 없다
    pg.evaluate(f'{T}.game.i=7')
    tap(pg, '#leave')
    check('leaving goes back to the title', pg.evaluate("!document.getElementById('title').hidden&&!document.body.classList.contains('playing')"))
    pg.goto(base + '/games.html')
    check('the playground card shows my record', until(pg, "!!document.getElementById('night-growth')&&!document.getElementById('night-growth').hidden") and '결말 2/5' in pg.evaluate("document.getElementById('night-growth-text').textContent"))
    if shots:
        pg.locator('#night-card-link').scroll_into_view_if_needed()
        shot(pg, 'n10-card')
    for name, w, h in (('wide', 1280, 720), ('low', 844, 390), ('small', 320, 568)):
        w1 = context(viewport={'width': w, 'height': h}).new_page()
        w1.on('pageerror', lambda e, n=name: errs.append(n + ': ' + str(e)))
        w1.goto(base + '/night.html')
        tap(w1, '#start')
        ready(w1)
        tap(w1, '#choices .talk')
        check(f'{name}: every choice can be pressed', w1.evaluate("[...document.querySelectorAll('#choices button')].every(b=>{const r=b.getBoundingClientRect();return r.top>=0&&r.bottom<=innerHeight+1&&r.right<=innerWidth})&&document.querySelector('.n-scroll').clientHeight>60"), str(w1.evaluate("document.querySelector('.n-scroll').clientHeight")))
        check(f'{name}: the notebook tools fit', w1.evaluate("(()=>{document.getElementById('open-book').click();const ok=[...document.querySelectorAll('.n-bookhead button')].every(b=>b.getBoundingClientRect().right<=innerWidth);document.getElementById('book').close();return ok})()"))
        shot(w1, 'n11-' + name)
    check('no page errors', not errs, str(errs[:3]))
    check('nothing is asked from outside', not strays, str(strays[:3]))
    b.close()

server.shutdown()
if failed:
    print('FAILED:', failed)
    sys.exit(1)
print('ok night: knock, talk, notebook, choices, dawn, dark, record, card')
