"""독도 리듬 놀이: 난이도 셋(쉬움·보통·극한)을 실제 브라우저로 확인합니다.
usage: python tests/rhythm-browser.py [chromium|webkit|firefox]
곡을 풀어 실제로 시작하는 부분은 chromium에서만 봅니다(다른 엔진의 시험용 빌드는 mp3를 풀지 못할 수 있습니다)."""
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


def unconfigured():
    """운영 주소를 비운 site-config. 이 화면은 site-config를 읽지 않지만, 나중에 읽게 되어도 검사가 운영 저장소와 분석으로 나가지 않게 한다."""
    return re.sub(r"(apiUrl|gaId):'[^']*'", r"\1:''", (ROOT / 'assets/site-config.js').read_text(encoding='utf-8'))


def until(pg, js, timeout=10000):
    for _ in range(timeout // 100):
        if pg.evaluate(js):
            return True
        pg.wait_for_timeout(100)
    return False


with sync_playwright() as pw:
    exe = os.environ.get('CHROMIUM_EXECUTABLE') if engine == 'chromium' else None
    args = {'args': ['--autoplay-policy=no-user-gesture-required']} if engine == 'chromium' else {}
    b = getattr(pw, engine).launch(**args, **({'executable_path': exe} if exe else {}))
    ctx = b.new_context(viewport={'width': 390, 'height': 844}, has_touch=True)
    strays = []
    def guard(route):
        url = route.request.url
        if url.startswith(base + '/') or url.startswith(('data:', 'blob:')):
            route.continue_()
        else:
            strays.append(url)
            route.abort()
    ctx.route('**/*', guard)
    ctx.route('**/assets/site-config.js', lambda r: r.fulfill(body=unconfigured(), content_type='text/javascript'))
    pg = ctx.new_page()
    errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto(base + '/rhythm.html')
    check('the song list is drawn', until(pg, "document.querySelectorAll('.sub').length===3"))
    chips = pg.evaluate("[...document.querySelectorAll('[data-level]')].map(b=>[b.dataset.level,b.textContent,b.hidden,b.getBoundingClientRect().height])")
    check('three level chips: 쉬움, 보통, 극한', [c[:3] for c in chips] == [['easy', '쉬움', False], ['normal', '보통', False], ['extreme', '극한', False]], str(chips))
    check('chips are tall enough to tap', all(c[3] >= 40 for c in chips), str(chips))
    counts = {}
    for lv in ('easy', 'normal', 'extreme'):
        pg.click('[data-level="%s"]' % lv)
        check(lv + ' is selected', pg.evaluate("document.querySelector('[data-level=\"%s\"]').getAttribute('aria-pressed')" % lv) == 'true')
        counts[lv] = [int(re.search(r'(\d+)$', t).group(1)) for t in pg.evaluate("[...document.querySelectorAll('.sub')].map(e=>e.textContent)")]
    check('each level has more notes than the one before', all(e < n < x for e, n, x in zip(counts['easy'], counts['normal'], counts['extreme'])), json.dumps(counts))
    fit = pg.evaluate("(()=>{const g=document.querySelector('[data-level=\"extreme\"]').closest('.r-group').getBoundingClientRect();return [g.left,g.right,innerWidth,document.documentElement.scrollWidth]})()")
    check('the level row fits the phone width', fit[0] >= 0 and fit[1] <= fit[2] and fit[3] <= fit[2], str(fit))
    if engine == 'chromium':
        pg.click('#start')
        started = until(pg, "!document.getElementById('stage').hidden")
        check('the game starts on 극한', started, pg.evaluate("document.getElementById('status').textContent"))
        if started:
            hud = pg.evaluate("document.getElementById('hud-song').textContent")
            check('the HUD names the level', hud.endswith('· 극한'), hud)
            pg.wait_for_timeout(2300)
            for k in 'dfjk' * 2:
                pg.keyboard.press(k)
                pg.wait_for_timeout(60)
            pg.evaluate("DokdoRhythm.game.finish()")
            score = pg.evaluate("document.getElementById('r-score').textContent")
            check('the result is out of 2,000', score.endswith('/ 2,000'), score)
            best = pg.evaluate("JSON.parse(localStorage.getItem('dk-rhythm-best-v2')||'{}')")
            check('the record is kept under 극한 only', [list(v.keys()) for v in best.values()] == [['extreme']], json.dumps(best))
    pg.reload()
    check('the level is remembered', until(pg, "document.querySelector('[data-level=\"extreme\"]').getAttribute('aria-pressed')==='true'"))
    # 어드벤처 카드: 난이도 안내와 "나의 기록" 줄(강치·타이쿤·리듬·낚시)
    hub = ctx.new_page()
    hub.on('pageerror', lambda e: errs.append('hub: ' + str(e)))
    hub.goto(base + '/games.html')
    check('the playground card names all three levels', until(hub, "!!document.getElementById('rhythm-growth')") and '쉬움·보통·극한' in hub.evaluate("document.getElementById('rhythm-card-link').closest('.card-content').textContent"))
    hub.evaluate("""()=>{for(const k of ['dk-rhythm-best-v2','dk-fish-dex','dokdo106.v1','dokdo.paw.island.1'])localStorage.removeItem(k)}""")
    hub.reload()
    until(hub, "!!document.getElementById('tycoon-growth')")
    shown = hub.evaluate("['rhythm','fishing','gangchi','tycoon'].filter(k=>!document.getElementById(k+'-growth').hidden)")
    check('with no record the cards show no record line', shown == [], str(shown))
    hub.evaluate("""()=>{
      localStorage.setItem('dk-rhythm-best-v2',JSON.stringify({letsmove:{extreme:{score:1512,acc:80,grade:'A',combo:40}}}));
      localStorage.setItem('dk-fish-dex',JSON.stringify({a:2,b:1}));
      localStorage.setItem('dokdo106.v1',JSON.stringify({best:12300,cards:['c1','c2','c3'],counts:{bestStage:4}}));
      localStorage.setItem('dokdo.paw.island.1',JSON.stringify({lv:[1,2,3,0,0,0,1],bag:[10,10,10,2,2],quiz:2,best:0}));
    }""")
    hub.reload()
    until(hub, "!document.getElementById('tycoon-growth').hidden")
    lines = hub.evaluate("Object.fromEntries(['rhythm','fishing','gangchi','tycoon'].map(k=>[k,document.getElementById(k+'-growth-text').textContent]))")
    check('the rhythm card shows my record', lines['rhythm'] == '나의 기록 · 9개 중 1개 달성 · 극한 최고 1,512점', lines['rhythm'])
    check('the fishing card shows my record', lines['fishing'] == '나의 기록 · 도감 2/17종', lines['fishing'])
    check('the seal card shows my record', lines['gangchi'] == '나의 기록 · 최고 4스테이지 · 12,300점 · 도감 3/20장', lines['gangchi'])
    check('the tycoon card shows my record', lines['tycoon'] == '나의 기록 · 시설 5/19단계 · 쓰레기 34/100개 · 편지 2/5통', lines['tycoon'])
    bars = hub.evaluate("['rhythm','fishing','gangchi','tycoon'].map(k=>{const b=document.getElementById(k+'-growth-bar');return [b.value,b.max]})")
    check('each record line has a progress bar', bars == [[1, 9], [2, 17], [3, 20], [5, 19]], str(bars))
    check('the playground still fits the phone width', hub.evaluate("document.documentElement.scrollWidth<=innerWidth"))
    if os.environ.get('SHOT_DIR'):
        hub.locator('#tycoon-growth').scroll_into_view_if_needed()
        hub.screenshot(path=os.path.join(os.environ['SHOT_DIR'], 'hub-growth.png'))
        hub.locator('#rhythm-growth').scroll_into_view_if_needed()
        hub.screenshot(path=os.path.join(os.environ['SHOT_DIR'], 'hub-growth-rhythm.png'))
    hub.close()
    check('no page errors', not errs, str(errs[:3]))
    check('nothing is asked from outside', not strays, str(strays[:3]))
    b.close()

server.shutdown()
if failed:
    print('FAILED:', failed)
    sys.exit(1)
print('ok rhythm levels: easy, normal, extreme; extreme scored out of 2,000 and kept apart; playground cards show my records')
