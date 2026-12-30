"""독도 코리아 월드 함께 보기: 서로 보이기, 인사, 걷기, 친구 부르기, 끄기, 그리고 서버 주소가 없을 때는 아무것도 하지 않기.
중계 서버는 이 파일이 흉내 낸다(실제 서버의 규칙은 room-server/test).
usage: python tests/room-browser.py [chromium|webkit]"""
import functools, http.server, json, os, re, sys, threading, time
from pathlib import Path
from playwright.sync_api import sync_playwright

# playwright 1.57은 이유 없이 닫힌 연결(창 닫기)에서 KeyError 'code'로 멈춘다. 빈칸만 채워 넘긴다.
try:
    from playwright._impl._network import WebSocketRoute as _Route
    _closed = _Route._channel_close_page
    _Route._channel_close_page = lambda self, event: _closed(self, {'code': None, 'reason': None, **event})
except (ImportError, AttributeError):
    pass  # 다른 판에는 이 결함이 없다

ROOT = Path(__file__).resolve().parent.parent
engine = sys.argv[1] if len(sys.argv) > 1 else 'chromium'
three = os.environ.get('THREE_MIN_JS')
HOST = 'wss://room.test'


class Files(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass


class Roomy(http.server.ThreadingHTTPServer):
    request_queue_size = 256


server = Roomy(('127.0.0.1', 0), functools.partial(Files, directory=str(ROOT)))
threading.Thread(target=server.serve_forever, daemon=True).start()
base = f'http://127.0.0.1:{server.server_port}/'
seats, heard, asked, strays = {}, [], [], []


def tell(but, message):
    for key, (ws, _) in list(seats.items()):
        if key != but:
            ws.send(json.dumps(message))


def relay(ws):
    asked.append(ws.url)
    me = 'guest%05d' % len(asked)

    def got(text):
        if text == 'ping':
            return ws.send('pong')
        heard.append(text)
        p = json.loads(text)
        seats[me] = (ws, p)
        tell(me, {'t': 'p', 'id': me, 'p': p})

    def gone(*_):
        seats.pop(me, None)
        tell(me, {'t': 'bye', 'id': me})

    ws.on_message(got)
    ws.on_close(gone)
    peers = [{'id': k, 'p': p} for k, (_, p) in seats.items() if p]
    seats[me] = (ws, None)
    ws.send(json.dumps({'t': 'hi', 'id': me, 'room': 'abcde', 'peers': peers}))


def visit(browser, query='', on=True):
    ctx = browser.new_context(viewport={'width': 390, 'height': 664}, reduced_motion='reduce')

    def route(r):
        url = r.request.url
        name = url.split('?')[0]
        if name.endswith('site-config.js'):
            return r.fulfill(body=re.sub(r"(apiUrl|gaId):'[^']*'", r"\1:''", (ROOT / 'assets/site-config.js').read_text(encoding='utf-8')), content_type='text/javascript')
        if on and name.endswith('room-config.js'):
            return r.fulfill(body="window.DOKDO_ROOM={url:'%s'}" % HOST, content_type='text/javascript')
        if on and name == base + 'camp/':
            return r.fulfill(body=(ROOT / 'camp/index.html').read_text(encoding='utf-8').replace("connect-src 'self'", "connect-src 'self' " + HOST, 1), content_type='text/html; charset=utf-8')
        if name.endswith('/three.min.js'):
            return r.fulfill(path=three, content_type='text/javascript', headers={'access-control-allow-origin': '*'}) if three else r.continue_()
        if url.startswith((base, 'data:', 'blob:')):
            return r.continue_()
        strays.append(url)
        r.abort()
    ctx.route('**/*', route)
    ctx.route_web_socket(re.compile('.*'), relay)
    pg = ctx.new_page()
    pg.errors = []
    pg.on('pageerror', lambda e: pg.errors.append(str(e)))
    pg.goto(base + 'camp/' + query)
    return ctx, pg


def until(pg, js, seconds=20):
    end = time.time() + seconds
    while time.time() < end:
        if pg.evaluate(js):
            return True
        pg.wait_for_timeout(150)
    return False


bad = []


def check(name, ok, note=''):
    print(('ok   ' if ok else 'FAIL ') + name, note if not ok else '')
    if not ok:
        bad.append(name)


TEXT = "(document.getElementById('together')||{textContent:''}).textContent"
with sync_playwright() as p:
    browser = getattr(p, engine).launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE') if engine == 'chromium' else None,
                                        args=['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] if engine == 'chromium' else [])
    # 1. 라이브의 기본값: 서버 주소가 없으면 연결도 단추도 없다
    ctx, pg = visit(browser, on=False)
    check('the page opens without a server', until(pg, "!!window.DokdoHeal&&!!DokdoHeal.meet&&!!window.DokdoRoom"))
    pg.wait_for_timeout(600)
    check('without a server nothing connects and no buttons appear', not asked and pg.locator('#invite, #meet, #together').count() == 0)
    check('it still says you are alone', '혼자' in pg.locator('#count').text_content())
    check('no page errors alone', not pg.errors, pg.errors)
    ctx.close()

    # 2. 두 사람
    actx, a = visit(browser)
    check('the first visitor joins', until(a, "/보여요/.test((document.getElementById('meet-name')||{}).textContent||'')"))
    a.evaluate("window.__share=[];Object.defineProperty(navigator,'share',{configurable:true,value:async d=>{window.__share.push(d.url)}});document.getElementById('invite').click()")
    check('the invitation carries only the sea code', until(a, "window.__share.length===1") and a.evaluate('window.__share[0]') == base + 'camp/?with=abcde', a.evaluate('window.__share'))
    bctx, b = visit(browser, '?with=abcde')
    check('the friend asks for the same sea', until(b, TEXT + ".includes('2명')") and asked[-1].endswith('/ws?with=abcde'), asked)
    check('the first visitor hears about it', until(a, TEXT + "!==''"))
    check('and then sees two people', until(a, TEXT + ".includes('2명이 함께')"))
    seen = "[...document.querySelectorAll('.tag:not(.me) .name')].map(e=>e.textContent)"
    names = a.evaluate('DokdoRoom.MOODS.flatMap(m=>DokdoRoom.NAMES.map(n=>m+" "+n))')
    check('others appear under a sea-life name', any(n in names for n in a.evaluate(seen)), a.evaluate(seen))
    b.evaluate("document.getElementById('nick').value='홍길동';document.getElementById('nick').dispatchEvent(new Event('input',{bubbles:true}));document.getElementById('flagwave').click()")
    check('a flag wave reaches the other person', until(a, "[...document.querySelectorAll('.tag:not(.me) .bubble')].some(e=>!e.hidden&&e.textContent==='독도는 한국 땅!')"))
    a.evaluate("document.getElementById('flagwave').click()")
    check('waving together is celebrated', until(a, TEXT + ".includes('2명이 함께 태극기')"), a.evaluate(TEXT))
    allowed = {'x', 'z', 'r', 'h', 'k', 'v', 's'}
    check('no nickname or free text ever leaves the page', heard and all(set(json.loads(t)) <= allowed and '홍길동' not in t for t in heard), heard[-1:])
    first = json.loads(heard[-1])
    n = len(heard)
    b.keyboard.down('w'); b.wait_for_timeout(1500); b.keyboard.up('w'); b.wait_for_timeout(700)
    moved = [json.loads(t) for t in heard[n:]]
    check('walking on the pier is shared', len({(m['x'], m['z']) for m in moved}) > 1, moved[:3])
    check('but at most about twice a second', len(moved) <= 7, len(moved))
    # 3. 끄기와 떠나기
    b.evaluate("document.getElementById('meet').click()")
    check('turning it off leaves the sea', until(b, "document.getElementById('meet').textContent==='함께 보기 켜기'&&document.getElementById('together').hidden") and until(a, "document.getElementById('together').hidden"))
    count = len(asked)
    b.reload()
    check('and it stays off next time', until(b, "!!document.getElementById('meet')") and b.wait_for_timeout(800) is None and len(asked) == count)
    b.evaluate("document.getElementById('meet').click()")
    check('it can be turned on again', until(a, TEXT + ".includes('2명')"))
    check('no page errors together', not a.errors and not b.errors, a.errors + b.errors)
    outside = [u for u in strays if 'open-meteo' not in u]
    check('nothing else left the page', not outside, outside)
    for pg in (a, b):
        pg.evaluate("document.getElementById('meet').click()")
        pg.wait_for_timeout(200)
    actx.close(); bctx.close(); browser.close()
print('all room checks passed' if not bad else 'FAILED: ' + ', '.join(bad))
sys.exit(1 if bad else 0)
