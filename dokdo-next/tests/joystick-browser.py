"""방향 조이스틱을 실제 브라우저로 확인합니다: 힐링 공간의 배와 선착장 걷기, 자리돔의 헤엄, 누르기·끌기와 함께 쓰기.
usage: python tests/joystick-browser.py [chromium|webkit|firefox]
THREE_MIN_JS를 주면 CDN 대신 그 파일을 씁니다."""
import json, math, os, re, sys, threading
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

ROOT = Path(__file__).resolve().parent.parent


class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


server = ThreadingHTTPServer(('127.0.0.1', 0), partial(Quiet, directory=str(ROOT)))
threading.Thread(target=server.serve_forever, daemon=True).start()
base = f'http://127.0.0.1:{server.server_port}'
engine = sys.argv[1] if len(sys.argv) > 1 else 'chromium'
three = os.environ.get('THREE_MIN_JS')
CDN = 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.min.js'
SITE = re.sub(r"(apiUrl|gaId):'[^']*'", r"\1:''", (ROOT / 'assets/site-config.js').read_text(encoding='utf-8'))


def route(r):
    """운영 저장소와 분석으로는 아무것도 나가지 않게 한다."""
    url = r.request.url
    if url.split('?')[0].endswith('/assets/site-config.js'):
        r.fulfill(body=SITE, content_type='text/javascript')
    elif url == CDN and three:
        r.fulfill(path=three, content_type='text/javascript', headers={'Access-Control-Allow-Origin': '*'})
    elif url.startswith((base + '/', 'data:', 'blob:', CDN)):
        r.continue_()
    else:
        r.abort()


def until(page, script, timeout=15000):
    for _ in range(timeout // 100):
        if page.evaluate(script):
            return
        page.wait_for_timeout(100)
    raise AssertionError(script)


def middle(page):
    box = page.locator('.joystick').bounding_box()
    return box['x'] + box['width'] / 2, box['y'] + box['height'] / 2, box['width'] / 2


def push(page, dx, dy, ms=900):
    """조이스틱을 (dx,dy) 쪽으로 끝까지 밀고 ms 동안 있다가 놓는다."""
    x, y, r = middle(page)
    page.mouse.move(x, y)
    page.mouse.down()
    page.mouse.move(x + dx * r, y + dy * r, steps=3)
    page.wait_for_timeout(ms)
    held = page.evaluate("document.querySelector('.joystick').classList.contains('held')")
    page.mouse.up()
    assert held


POS = "(()=>{const p=DokdoHeal.three().boat.position;return[p.x,p.z]})()"


def apart(a, b):
    return math.hypot(a[0] - b[0], a[1] - b[1])


def camp(browser, phone):
    context = browser.new_context(**phone)
    context.add_init_script("try{if(!localStorage.getItem('dokdo-heal'))localStorage.setItem('dokdo-heal','{\"gd\":9}')}catch(e){}")
    context.route('**/*', route)
    page = context.new_page()
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.goto(base + '/camp/index.html')
    until(page, "!!window.DokdoHeal&&document.querySelector('#enter').hidden&&DokdoHeal.mode()==='dock'")
    stick = page.locator('.joystick')
    expect(stick).to_be_visible()

    # 아래 판, 보기 단추와 겹치지 않고 화면 안에 있다.
    CLASH = ("""(()=>{const a=document.querySelector('.joystick').getBoundingClientRect(),out=[];
      for(const q of['#dock','#zoom','#hide-ui'])for(const e of document.querySelectorAll(q)){const b=e.getBoundingClientRect();if(b.width&&a.left<b.right&&b.left<a.right&&a.top<b.bottom&&b.top<a.bottom)out.push(q)}
      if(a.right>innerWidth||a.bottom>innerHeight)out.push('screen');if(a.left<innerWidth/2)out.push('left');return out})()""")
    size = page.viewport_size
    for w, h in ((size['width'], size['height']), (375, 553), (844, 390), (820, 1180)):
        page.set_viewport_size({'width': w, 'height': h})
        page.wait_for_timeout(300)
        clash = page.evaluate(CLASH)
        assert not clash, (w, h, clash)
    page.set_viewport_size(size)
    page.wait_for_timeout(300)

    # 선착장에서 걷는다. 손을 떼면 선다.
    a = page.evaluate(POS)
    push(page, 0, 1)
    b = page.evaluate(POS)
    if apart(a, b) < 1:  # 벽 쪽이면 반대로
        push(page, 0, -1)
        b = page.evaluate(POS)
    assert apart(a, b) >= 1, (a, b)
    page.wait_for_timeout(200)
    c = page.evaluate(POS)
    page.wait_for_timeout(400)
    assert apart(c, page.evaluate(POS)) < .2

    # 메뉴를 열면 치우고, 닫으면 돌아온다.
    page.locator('#more').click()
    expect(stick).to_be_hidden()
    page.locator('#t-rest').click() if page.locator('#t-rest').is_visible() else (page.locator('#b-more').click(), page.locator('#t-rest').click())
    page.locator('#v-sea').click()
    if page.locator('#menu').is_visible():
        page.locator('#more').click()
    until(page, "DokdoHeal.mode()!=='dock'")
    expect(stick).to_be_visible(timeout=60000)

    # 바다: 화면에서 미는 쪽으로 간다. 자동 항해는 꺼진다.
    def view():
        return page.evaluate("(()=>{const v=DokdoHeal.view();return v.yaw})()")
    for dx, dy in ((0, -1), (1, 0), (-1, 0)):
        push(page, dx, dy, 1500)  # 뱃머리를 그쪽으로 돌린다
        x, y, r = middle(page)
        page.mouse.move(x, y)
        page.mouse.down()
        page.mouse.move(x + dx * r, y + dy * r)
        page.wait_for_timeout(600)
        a, yaw = page.evaluate(POS), view()
        page.wait_for_timeout(700)
        b = page.evaluate(POS)
        page.mouse.up()
        far = apart(a, b)
        assert far > 4, (dx, dy, far)
        right = (math.cos(yaw), -math.sin(yaw))
        ahead = (-math.sin(yaw), -math.cos(yaw))
        goes = ((b[0] - a[0]) * right[0] + (b[1] - a[1]) * right[1], (b[0] - a[0]) * ahead[0] + (b[1] - a[1]) * ahead[1])
        assert (goes[0] * dx + goes[1] * -dy) / far > .7, (dx, dy, goes)
    assert page.locator('#auto').get_attribute('aria-pressed') != 'true'

    # 조이스틱을 민 채로 다른 손가락으로 끌면 둘러본다.
    look = page.evaluate("""(async()=>{const s=document.querySelector('.joystick'),r=s.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2,cv=document.querySelector('canvas'),
      ev=(t,k,id,X,Y)=>t.dispatchEvent(new PointerEvent(k,{pointerId:id,pointerType:'touch',clientX:X,clientY:Y,bubbles:true,cancelable:true}));
      const cap=cv.setPointerCapture;cv.setPointerCapture=()=>{};
      ev(s,'pointerdown',71,x,y);ev(s,'pointermove',71,x,y-50);await new Promise(r=>setTimeout(r,200));
      const yaw=DokdoHeal.view().yaw,p=DokdoHeal.three().boat.position.clone();
      ev(cv,'pointerdown',72,300,200);for(let i=1;i<=6;i++)ev(cv,'pointermove',72,300-i*15,200);
      await new Promise(r=>setTimeout(r,700));const q=DokdoHeal.three().boat.position,out={turn:Math.abs(DokdoHeal.view().yaw-yaw),go:Math.hypot(q.x-p.x,q.z-p.z),held:s.classList.contains('held')};
      ev(cv,'pointerup',72,210,200);ev(s,'pointerup',71,x,y-50);cv.setPointerCapture=cap;out.after=s.classList.contains('held');return out})()""")
    assert look['turn'] > .3 and look['go'] > 3 and look['held'] and not look['after'], look

    # 풍경만 보기에서는 사라진다.
    page.locator('#hide-ui').click()
    expect(stick).to_be_hidden()
    page.locator('#hide-ui').click()
    expect(stick).to_be_visible()
    assert not errors, errors
    context.close()
    print('ok camp: walks the pier, sails the way it is pushed, looks around with the other hand')


def jaridom(browser, phone):
    context = browser.new_context(**phone)
    context.route('**/*', route)
    page = context.new_page()
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.goto(base + '/jaridom.html')
    stick = page.locator('.joystick')
    expect(stick).to_be_hidden()
    page.locator('#start').click()
    expect(stick).to_be_visible()
    # 장애물에 우연히 부딪히면 방향을 잴 수 없으므로, 쓰레기는 구석에 모으고 다른 떼는 쉬게 한다(jaridom-browser.py와 같은 방법).
    calm = "(()=>{const g=DokdoJari.test.game;g.junk=Array.from({length:60},()=>({x:20,y:20,k:'bag',r:1,vx:0,vy:0,ph:0}));g.rivals.forEach(r=>r.wait=999)})()"
    page.evaluate(calm)
    x, y, r = middle(page)
    boost = page.locator('#boost').bounding_box()
    assert boost['x'] + boost['width'] < x - r and x > 195, 'stick on the right, boost on the left'
    page.mouse.move(x, y)
    page.mouse.down()
    for dx, dy in ((1, 0), (0, 1), (-1, 0)):
        page.mouse.move(x + dx * r, y + dy * r)
        page.wait_for_timeout(900)
        a = page.evaluate("[DokdoJari.test.game.me.x,DokdoJari.test.game.me.y]")
        page.wait_for_timeout(300)
        b = page.evaluate("[DokdoJari.test.game.me.x,DokdoJari.test.game.me.y]")
        d = apart(a, b)
        assert d > 5 and ((b[0] - a[0]) * dx + (b[1] - a[1]) * dy) / d > .8, (dx, dy, a, b)
    page.mouse.up()
    expect(page.locator('.joystick.held')).to_have_count(0)
    # 예전 방식(가고 싶은 쪽 누르기)도 그대로 된다.
    page.mouse.move(195, 150)
    page.mouse.down()
    page.wait_for_timeout(1100)
    a = page.evaluate("DokdoJari.test.game.me.y")
    page.wait_for_timeout(300)
    assert page.evaluate("DokdoJari.test.game.me.y") < a - 3
    page.mouse.up()
    # 멈추면 사라진다.
    page.locator('#pause').click()
    expect(stick).to_be_hidden()
    assert not errors, errors
    context.close()
    print('ok jaridom: swims the way it is pushed, tapping still works')


def desktop(browser):
    """터치가 없는 컴퓨터에는 나오지 않는다."""
    context = browser.new_context(viewport={'width': 1280, 'height': 800})
    context.route('**/*', route)
    page = context.new_page()
    page.goto(base + '/jaridom.html')
    page.locator('#start').click()
    page.wait_for_timeout(300)
    assert not page.evaluate("navigator.maxTouchPoints>0") and page.locator('.joystick').count() == 0
    context.close()
    print('ok desktop: no stick without touch')


with sync_playwright() as pw:
    options = {}
    if engine == 'chromium':
        options = {'args': ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist']}
        if os.environ.get('CHROMIUM_EXECUTABLE'):
            options['executable_path'] = os.environ['CHROMIUM_EXECUTABLE']
    browser = getattr(pw, engine).launch(**options)
    phone = {k: v for k, v in pw.devices['iPhone 13'].items() if k != 'default_browser_type'}
    phone['device_scale_factor'] = 1
    if engine == 'firefox':
        phone.pop('is_mobile', None)
    desktop(browser)
    jaridom(browser, phone)
    camp(browser, phone)
    browser.close()
print('joystick ok')
