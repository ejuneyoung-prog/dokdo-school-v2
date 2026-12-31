"""선착장 극장(12/31)을 실제 브라우저로 확인합니다: 열기 전에는 유튜브에 가지 않는지, 화면·단추·메뉴로 열리는지,
고른 영상과 라이브가 트이는지, 닫으면 재생이 멈추고 자리로 돌아오는지, 목록을 받지 못해도 되는지, 의자를 비켜 걷는지.
유튜브는 가짜 응답으로 대신합니다. 실제 재생은 이 검사로 확인되지 않습니다.
usage: python tests/cinema-browser.py [chromium|webkit]"""
import functools, http.server, json, os, pathlib, re, sys, threading
from playwright.sync_api import sync_playwright
root = pathlib.Path(__file__).resolve().parents[1]
engine = sys.argv[1] if len(sys.argv) > 1 else 'chromium'
three, shots = os.environ.get('THREE_MIN_JS'), os.environ.get('SHOT_DIR')
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
server = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=str(root)))
threading.Thread(target=server.serve_forever, daemon=True).start()
base = f'http://127.0.0.1:{server.server_port}'
CORS = {'Access-Control-Allow-Origin': '*'}
FEED = {'state': 'ok', 'channelId': 'UCVfBrS1H2crOZHjf2I1mv0A', 'checkedAt': '2026-12-31T03:00:00Z',
        'items': [{'id': f'video{i:06d}', 'title': f'검사용 영상 {i} 제목이 조금 길어도 두 줄 안에서 끝나야 합니다 그래서 길게 씁니다', 'published': f'2026-12-{20 + i}T03:00:00Z'} for i in range(6)]}

def until(page, script, timeout=30000):
    for _ in range(timeout // 100):
        if page.evaluate(script): return
        page.wait_for_timeout(100)
    raise AssertionError(script)

def visit(browser, size=(390, 844), feed=True):
    context = browser.new_context(viewport={'width': size[0], 'height': size[1]}, timezone_id='Asia/Seoul')
    errors, tube = [], []
    def guard(r):
        u = r.request.url
        if u.endswith('/assets/site-config.js'):
            return r.fulfill(body=re.sub(r"(apiUrl|gaId):'[^']*'", r"\1:''", (root / 'assets/site-config.js').read_text(encoding='utf-8')), content_type='text/javascript')
        if u.endswith('/api/channel'): return r.fulfill(body=json.dumps(FEED), content_type='application/json') if feed else r.fulfill(status=503, body='{"state":"unavailable"}', content_type='application/json')
        if u.startswith(base): return r.continue_()
        if 'three.min.js' in u and three: return r.fulfill(path=three, content_type='text/javascript', headers=CORS)
        if 'three' in u: return r.continue_()
        if 'youtube' in u or 'ytimg' in u:
            tube.append(u)
            return r.fulfill(body='<!doctype html><title>player</title><body style="background:#345">', content_type='text/html') if 'embed' in u else r.abort()
        return r.abort()
    context.route('**/*', guard)
    context.add_init_script("localStorage.getItem('dokdo-heal')||localStorage.setItem('dokdo-heal',JSON.stringify({gift:1,gd:1,c:100,t:100}))")
    page = context.new_page(); page.on('pageerror', lambda e: errors.append(str(e)))
    page.clock.install(time='2026-12-31T12:00:00+09:00'); page.clock.resume()
    page.goto(f'{base}/camp/'); until(page, '!!window.DokdoCinema&&DokdoHeal.mode()==="dock"')
    return context, page, errors, tube

OPEN = 'DokdoCinema.state().open'
def shot(g, name):
    if shots: g.screenshot(path=f'{shots}/{name}.png')
try:
    with sync_playwright() as pw:
        browser = getattr(pw, engine).launch(args=['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] if engine == 'chromium' else [])
        # 1. 메뉴에서 열기 → 목록 → 영상 → 라이브 → 닫기
        c, g, errors, tube = visit(browser); g.wait_for_timeout(700)
        assert not tube, ('열기 전에는 유튜브에 가지 않는다', tube)
        g.locator('#more').click(); g.locator('#t-rest').click(); g.locator('#v-cine').click(); until(g, OPEN)
        until(g, 'DokdoCinema.state().n===6'); assert g.locator('.cine-item').count() == 7
        assert not [u for u in tube if 'embed' in u], '고르기 전에는 재생창을 부르지 않는다'
        shot(g, 'c1')
        g.locator('.cine-item').nth(2).click(); f = g.locator('.cine-stage iframe'); assert '/embed/video000001?autoplay=1' in f.get_attribute('src'), f.get_attribute('src')
        assert g.locator('.cine-out').get_attribute('href').endswith('watch?v=video000001')
        g.locator('.cine-item').first.click(); assert 'live_stream?channel=UCVfBrS1H2crOZHjf2I1mv0A' in f.get_attribute('src'); assert f.count() == 1, '한 번에 하나만 튼다'
        assert g.locator('.cine-item').first.get_attribute('aria-current') == 'true'
        shot(g, 'c2')
        small = g.evaluate("[...document.querySelectorAll('#cine button,#cine a')].filter(e=>{const r=e.getBoundingClientRect();return r.width&&(r.height<44||r.right>innerWidth+1)}).length"); assert small == 0, small
        assert g.evaluate("[...document.querySelectorAll('#cine *')].every(e=>!e.textContent||parseFloat(getComputedStyle(e).fontSize)>=14)")
        g.keyboard.press('Escape'); until(g, '!' + OPEN); until(g, "!document.querySelector('.cine-stage iframe')", 5000)  # 닫으면 재생창을 없앤다(닫힘 알림은 한 박자 늦게 온다)
        assert g.evaluate('DokdoHeal.mode()') == 'dock'
        # 2. 걸어가면 단추가 뜨고, 의자는 비켜 간다. 화면을 톡 쳐도 열린다.
        g.evaluate("document.querySelector('#menu').hidden||document.querySelector('#more').click()")
        aim = """()=>{const X=DokdoHeal.three(),T=X.T,f=DokdoCinema.face,w=f.getWorldPosition(new T.Vector3()),b=DokdoHeal.boat(),c=DokdoHeal.cam();c.updateMatrixWorld();const p=w.clone().project(c);return{d:Math.hypot(b.x-w.x,b.z-w.z),yaw:Math.atan2(b.x-w.x,b.z-w.z),x:(p.x+1)/2*innerWidth,y:(1-p.y)/2*innerHeight,z:p.z,near:DokdoCinema.near()}}"""
        a = g.evaluate(aim); g.evaluate('y=>DokdoHeal.view({yaw:y,pitch:.12,dist:26})', a['yaw']); g.wait_for_timeout(500); shot(g, 'c3')
        g.keyboard.down('w')
        for _ in range(60):
            g.wait_for_timeout(200)
            if g.evaluate('DokdoCinema.near()'): break
        g.keyboard.up('w'); until(g, "!document.querySelector('#cine-go').hidden"); g.wait_for_timeout(400); shot(g, 'c4')
        box = g.locator('#cine-go').bounding_box(); hits = g.evaluate("""()=>{const a=document.querySelector('#cine-go').getBoundingClientRect();return[...document.querySelectorAll('button,#goal,#wx,#toast')].filter(e=>e.id!=='cine-go'&&e.offsetParent!==null&&!e.closest('#cine')).filter(e=>{const r=e.getBoundingClientRect();return r.width&&r.left<a.right-1&&r.right>a.left+1&&r.top<a.bottom-1&&r.bottom>a.top+1&&getComputedStyle(e).visibility!=='hidden'}).map(e=>e.id||e.className)}"""); assert not hits and box['height'] >= 44, (hits, box)
        a = g.evaluate(aim); assert a['z'] < 1 and 0 < a['x'] < 390, a
        g.mouse.click(a['x'], a['y']); until(g, OPEN); g.locator('.cine-top button').click(); until(g, '!' + OPEN)
        until(g, "!document.querySelector('#cine-go').hidden"); g.locator('#cine-go').click(); until(g, OPEN)
        g.locator('.cine-top button').click(); g.wait_for_timeout(200); assert not errors, errors; c.close()
        print('ok pier cinema opens by menu, button and screen, plays one pick at a time, stops on close, touches YouTube only when opened')
        # 3. 목록을 받지 못해도 라이브와 유튜브 길은 있다. 눕힌 휴대폰과 PC.
        for size, name in [((844, 390), 'c5'), ((1280, 800), 'c6')]:
            c, g, errors, tube = visit(browser, size, feed=name == 'c6'); g.evaluate('DokdoCinema.open()'); until(g, OPEN)
            if name == 'c5': until(g, "document.querySelector('.cine-list').textContent.includes('불러오지 못했어요')")
            else: until(g, 'DokdoCinema.state().n===6')
            g.locator('.cine-poster').click(); assert 'live_stream' in g.locator('.cine-stage iframe').get_attribute('src')
            b = g.locator('.cine-stage').bounding_box(); assert b['y'] >= 0 and b['y'] + b['height'] <= size[1] and b['width'] > 300, (size, b)
            assert g.locator('.cine-line').bounding_box()['y'] >= b['y'] + b['height'], '글이 영상에 물리지 않는다'
            assert g.evaluate("document.querySelector('#cine').scrollWidth<=document.querySelector('#cine').clientWidth+1"); shot(g, name); assert not errors, errors; c.close()
        print('ok live and YouTube link stay when the list fails, player fits landscape and PC')
        # 4. 작은 휴대폰에서 메뉴와 쉼터를 다 펼쳐도 화면 안에 있고, 맨 위 단추까지 눌린다.
        for size in [(390, 664), (375, 553), (320, 568)]:
            c, g, errors, tube = visit(browser, size); g.locator('#more').click(); g.locator('#b-more').click(); g.locator('#t-rest').click()
            box = g.locator('#dock').bounding_box(); assert box['y'] >= 56 and box['y'] + box['height'] <= size[1], (size, box)
            for q in ['#v-cine', '#breath', '#t-deck']: b = g.locator(q).bounding_box(); assert b['y'] >= box['y'] and b['y'] + b['height'] <= size[1] and b['x'] + b['width'] <= size[0], (size, q, b)
            assert g.locator('#zoom').is_hidden() and g.locator('#wx').is_hidden(), '메뉴를 덮는 단추가 없다'
            shot(g, f'm{size[0]}'); g.locator('#b-more').click(timeout=5000); assert g.locator('#m-extra').is_hidden(); c.close()
        print('ok menu with the rest list stays on small phones')
        browser.close()
finally:
    server.shutdown()
