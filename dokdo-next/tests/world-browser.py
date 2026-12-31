"""새 독도 코리아 월드(12/31)를 실제 브라우저로 확인합니다: 블렌더 섬·배로 바뀌는지, 받지 못해도 놀 수 있는지,
날씨 탭과 더보기, 일출·일몰 보기와 되돌아오기, 달, 탐험 게임이 남긴 배와 옷.
usage: python tests/world-browser.py [chromium|webkit]"""
import functools, http.server, json, os, pathlib, re, sys, threading
from playwright.sync_api import sync_playwright
root = pathlib.Path(__file__).resolve().parents[1]
engine = sys.argv[1] if len(sys.argv) > 1 else 'chromium'
three = os.environ.get('THREE_MIN_JS')
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
server = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=str(root)))
threading.Thread(target=server.serve_forever, daemon=True).start()
base = f'http://127.0.0.1:{server.server_port}'
CORS = {'Access-Control-Allow-Origin': '*'}
NOON = 1798686000  # 2026-12-31 12:00 KST
HOURS = [NOON // 3600 * 3600 + 3600 * i for i in range(-3, 40)]
AIR = {'current': {'temperature_2m': 3.4, 'apparent_temperature': -1.2, 'relative_humidity_2m': 61, 'cloud_cover': 22, 'weather_code': 1, 'wind_speed_10m': 7.6, 'wind_direction_10m': 315, 'wind_gusts_10m': 11.8},
       'hourly': {'time': HOURS, 'temperature_2m': [3] * 43, 'weather_code': [1] * 43, 'wind_speed_10m': [7] * 43, 'precipitation_probability': [10] * 43}}
SEA = {'hourly': {'time': HOURS, 'wave_height': [1.3] * 43, 'wave_direction': [320] * 43, 'wave_period': [5.8] * 43}}

def until(page, script, timeout=30000):
    for _ in range(timeout // 100):
        if page.evaluate(script): return
        page.wait_for_timeout(100)
    raise AssertionError(script)

def visit(browser, size=(390, 844), net=True, models=True, **store):
    context = browser.new_context(viewport={'width': size[0], 'height': size[1]}, timezone_id='Asia/Seoul')
    errors, outside = [], []
    def guard(r):
        u = r.request.url
        if u.endswith('/assets/site-config.js'):  # 운영 주소를 비운다. 끊는 것만으로는 시도가 나간다
            return r.fulfill(body=re.sub(r"(apiUrl|gaId):'[^']*'", r"\1:''", (root / 'assets/site-config.js').read_text(encoding='utf-8')), content_type='text/javascript')
        if u.startswith(base):
            return r.continue_() if models or not u.endswith('.bin') else r.abort()
        if 'three.min.js' in u and three:
            return r.fulfill(path=three, content_type='text/javascript', headers=CORS)
        if 'three' in u: return r.continue_()
        if 'open-meteo.com' in u:
            outside.append(u)
            return r.fulfill(body=json.dumps(SEA if 'marine' in u else AIR), content_type='application/json', headers=CORS) if net else r.abort()
        return r.abort()
    context.route('**/*', guard)
    store = {'dokdo-heal': {'gift': 1, 'gd': 1, 'c': 100, 't': 100}, **store}
    context.add_init_script(';'.join(f"localStorage.getItem('{k}')||localStorage.setItem('{k}',{json.dumps(json.dumps(v))})" for k, v in store.items()))
    page = context.new_page()
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.clock.install(time='2026-12-31T12:00:00+09:00'); page.clock.resume()
    page.goto(f'{base}/camp/')
    until(page, '!!(window.DokdoHeal&&DokdoHeal.sky&&window.DokdoSkyUI)')
    return context, page, errors, outside

KIND = 'DokdoHeal.three().boat.userData.kind'
try:
    with sync_playwright() as pw:
        browser = getattr(pw, engine).launch(args=['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] if engine == 'chromium' else [])
        # 1. 섬과 배가 새 모습으로 바뀐다. 날씨 탭과 더보기.
        c, g, errors, outside = visit(browser)
        until(g, 'DokdoHeal.sky.world()===1'); until(g, KIND + "==='small'")
        until(g, "document.querySelector('#wx').textContent.includes('대체로 맑음3℃')")
        assert not [u for u in outside if 'marine' in u], '자세한 값은 판을 열 때만 받는다'
        g.locator('#wx').click(); until(g, "document.querySelector('.wx-now').textContent.includes('1.3 m')")
        text = g.locator('#wx-card').inner_text()
        for w in ['7.6 m/s', '북서풍', '일출 보기', '오전 7:26', '일몰 보기', '오후 5:04', '더보기']: assert w in text, (w, text)
        assert '습도' not in text
        g.locator('.wx-more').click(); text = g.locator('#wx-card').inner_text()
        for w in ['체감 기온', '-1.2℃', '61%', '5.8초', '하현달', '예보값(관측값이 아니에요)', '오후 1시']: assert w in text, (w, text)
        n = len(outside); g.locator('#wx-card .wx-head button').click(); g.locator('#wx').click(); g.wait_for_timeout(300); assert len(outside) == n, '30분 동안 다시 받지 않는다'
        box = g.locator('#wx-card').bounding_box(); assert box['x'] >= 0 and box['x'] + box['width'] <= 390 and box['y'] + box['height'] <= 844, box
        for u in outside: assert '37.241' in u and '131.864' in u and 'name' not in u, u
        print('ok models swapped in, weather tab and 더보기 show forecast, sun and moon, no refetch')
        # 2. 일출과 일몰: 해가 뜨고 지며, 그만 보면 지금 시각과 원래 자리로 돌아온다.
        before = g.evaluate('JSON.stringify([DokdoHeal.seated(),DokdoHeal.sky.now().n,DokdoHeal.sky.now().e])')
        for button, up in [('#sun-rise', True), ('#sun-set', False)]:
            if g.locator('#wx-card').is_hidden(): g.locator('#wx').click()
            g.locator(button).click(); g.wait_for_timeout(400); a = g.evaluate('DokdoHeal.sky.now().e')
            assert g.locator('#dock').is_hidden() and g.locator('#sun-bar').is_visible()
            g.clock.fast_forward(30000); g.wait_for_timeout(600); z = g.evaluate('DokdoHeal.sky.now().e')
            assert (z > a + 2) if up else (z < a - 2), (button, a, z)
            g.clock.fast_forward(30000); until(g, "[...document.querySelectorAll('#sun-bar button')].some(e=>e.textContent==='다시 보기'&&!e.hidden)")
            g.locator('#sun-bar .lime').click(); g.wait_for_timeout(500); assert g.locator('#dock').is_visible() and g.locator('#sun-bar').is_hidden()
        after = g.evaluate('JSON.stringify([DokdoHeal.seated(),DokdoHeal.sky.now().n,DokdoHeal.sky.now().e])')
        b, f = json.loads(before), json.loads(after); assert b[0] == f[0] and abs(b[1] - f[1]) < .1 and abs(b[2] - f[2]) < 2, (before, after)
        g.locator('#wx').click(); g.locator('#sun-rise').click(); g.keyboard.press('Escape'); assert g.locator('#sun-bar').is_hidden(), 'Esc로도 그만 본다'
        assert not errors, errors; c.close()
        print('ok sunrise rises, sunset sets, everything comes back')
        # 3. 날씨와 모형을 하나도 받지 못해도 놀 수 있고, 해·달은 나온다.
        c, g, errors, _ = visit(browser, net=False, models=False)
        g.wait_for_timeout(1500); assert g.evaluate('DokdoHeal.sky.world()') == 0; g.locator('#wx').click(); until(g, "document.querySelector('.wx-now').textContent.includes('받지 못했어요')")
        assert '오전 7:26' in g.locator('#wx-card').inner_text(); g.keyboard.press('Escape'); g.locator('#act').click(); until(g, '!DokdoHeal.seated()'); assert not errors, errors; c.close()
        print('ok still playable with no weather and no models')
        # 4. 탐험 게임이 남긴 배와 옷을 입는다. 뗏목 단계는 뗏목. 엉뚱한 값은 무시한다.
        c, g, errors, _ = visit(browser, **{'dokdo-expedition-v1': {'v': 1, 'boat': 'mid', 'suit': 'vest'}})
        until(g, KIND + "==='mid'"); until(g, "DokdoHeal.three().boat.userData.who.userData.suit==='vest'")
        g.evaluate("localStorage.setItem('dokdo-expedition-v1','{\"boat\":\"ufo\",\"suit\":7}')"); until(g, KIND + "==='small'"); until(g, "DokdoHeal.three().boat.userData.who.userData.suit===''")
        g.evaluate("localStorage.setItem('dokdo-expedition-v1','{깨짐')"); g.wait_for_timeout(1700); assert not errors, errors; c.close()
        c, g, errors, _ = visit(browser, **{'dokdo-heal': {'gift': 1, 'gd': 1, 'c': 500, 't': 500, 'sh': 3}}); until(g, KIND + "==='raft'"); assert not errors, errors; c.close()
        print('ok boats and suits follow the expedition record, bad values ignored, raft stage shows the raft')
        # 5. PC와 눕힌 휴대폰에서도 탭과 판이 화면 안에 있고 다른 단추를 가리지 않는다.
        for size in [(1280, 800), (844, 390), (320, 568)]:
            c, g, errors, _ = visit(browser, size); r = g.evaluate("""(()=>{const b=q=>document.querySelector(q).getBoundingClientRect(),w=b('#wx');return ['.back','#snd','#hide-ui','#act'].filter(q=>{const o=b(q);return o.width&&w.left<o.right&&w.right>o.left&&w.top<o.bottom&&w.bottom>o.top})})()""")
            assert r == [], (size, r); g.locator('#wx').click(); g.locator('.wx-more').click(); x = g.locator('#wx-card').bounding_box(); assert x['x'] >= 0 and x['y'] >= 0 and x['x'] + x['width'] <= size[0] and x['y'] + x['height'] <= size[1], (size, x); assert not errors, errors; c.close()
        print('ok tab and card fit PC, landscape and small phones')
        browser.close()
finally:
    server.shutdown()
