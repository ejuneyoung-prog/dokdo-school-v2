"""세 번째 문 '독도 코리아 월드'의 입구와 복귀 길을 실제 브라우저로 확인합니다.
THREE_MIN_JS를 주면 CDN 대신 그 파일을 씁니다(외부 접속이 막힌 환경에서 쓰는 값)."""
import json, os, re, sys, threading
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import quote
from playwright.sync_api import sync_playwright, expect

ROOT = Path(__file__).resolve().parent.parent
class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
class Roomy(ThreadingHTTPServer):
    # 기본 대기열(5)이면 스크립트를 한꺼번에 받을 때 연결이 끊겨 화면이 반쯤만 켜진다(학교 화면 닉네임 창 실패의 한 원인).
    request_queue_size = 256
server = Roomy(('127.0.0.1', 0), partial(Quiet, directory=str(ROOT)))
threading.Thread(target=server.serve_forever, daemon=True).start()
base = f'http://127.0.0.1:{server.server_port}'
engine = sys.argv[1] if len(sys.argv) > 1 else 'chromium'
part = sys.argv[2] if len(sys.argv) > 2 else ''
three = os.environ.get('THREE_MIN_JS')
NICK = '독코 #1'
CDN = '**/npm/three@0.160.0/build/three.min.js'

# 줄 고치기 문제의 정답 자리(healing.js의 QZ에서 읽는다).
_qz = (ROOT / 'camp/healing.js').read_text(encoding='utf-8')
FIX_ANSWER = {q: int(i) for q, i in re.findall(r"\['([^']+)',\[[^\]]+\],(\d),'", _qz[_qz.index('const QZ=['):])}
assert len(FIX_ANSWER) >= 10, len(FIX_ANSWER)

def unconfigured():
    """운영 주소를 비운 site-config. 요청을 끊는 것만으로는 부족합니다. 끊긴 시도도 나가기 때문입니다."""
    return re.sub(r"(apiUrl|gaId):'[^']*'", r"\1:''", (ROOT / 'assets/site-config.js').read_text(encoding='utf-8'))

ALLOWED = (base + '/', 'data:', 'blob:', 'https://cdn.jsdelivr.net/npm/three@0.160.0/')
strays = []

def guard(route):
    url = route.request.url
    if url.startswith(ALLOWED):
        route.continue_()
    else:
        strays.append(url)
        route.abort()

def seal(browser):
    """이 브라우저로 여는 모든 창에서 운영 저장소와 분석으로 가는 길을 막습니다. 나중에 건 경로가 먼저 처리됩니다."""
    opened = browser.new_context
    def new_context(**options):
        newcomer = options.pop('newcomer', False)
        context = opened(**options)
        if not newcomer:
            context.add_init_script(BOAT)
        context.route('**/*', guard)
        context.route('**/assets/site-config.js', lambda r: r.fulfill(body=unconfigured(), content_type='text/javascript'))
        sealed.append(context)
        return context
    browser.new_context = new_context

sealed = []
# 3호 ③부터 이 브라우저에서 처음 만든 기록은 배 없이 시작한다. 아래 기존 검사들은 배가 있는 흐름을 보므로,
# 기록이 없을 때 '배가 있고 사용 설명서가 대기 중인 기록'(③ 이전의 새 기록과 같은 상태)을 넣어 둔다.
# 진짜 처음 온 사람의 흐름은 shore()가 newcomer=True로 본다.
BOAT = "try{if(!localStorage.getItem('dokdo-heal'))localStorage.setItem('dokdo-heal','{\"gd\":2}')}catch(e){}"

def use_three(context):
    if three:
        context.route(CDN, lambda r: r.fulfill(path=three, content_type='text/javascript', headers={'Access-Control-Allow-Origin': '*'}))

def weather(context, code):
    body = json.dumps({'current': {'weather_code': code, 'temperature_2m': 11.5}})
    context.route('**/api.open-meteo.com/**', lambda r: r.fulfill(body=body, content_type='application/json', headers={'Access-Control-Allow-Origin': '*'}))

def until(page, script, timeout=30000):
    """힐링존 CSP가 문자열 실행을 막아 wait_for_function을 쓸 수 없습니다. evaluate로 살핍니다."""
    for _ in range(timeout // 100):
        if page.evaluate(script):
            return
        page.wait_for_timeout(100)
    raise AssertionError(script)

def heal_state(page):
    return json.loads(page.evaluate("localStorage.getItem('dokdo-heal')||'{}'"))

def arrive(page, where='dock'):
    """12/10 바로 들어가기: 입구 화면 없이 곧장 동도 선착장에 선다. 다른 곳(바다·서도)은 메뉴의 쉼터에서 고른다.
    예전에는 입구 단추를 누르며 소리가 켜졌으므로, 검사에서는 들어온 뒤 소리를 켜 둔다(실제로는 첫 누름에 켜진다)."""
    until(page, "!!window.DokdoHeal&&document.querySelector('#enter').hidden&&DokdoHeal.mode()==='dock'", timeout=15000)
    page.evaluate("DokdoHeal.startAudio()")
    if where != 'dock':
        menu(page)
        if page.locator('#m-extra').is_hidden():
            page.locator('#b-more').click()
        page.locator('#t-rest').click()
        page.locator('#v-' + where).click()
        menu(page, False)

def into3d(page):
    page.locator('#v-3d').click()
    expect(page.locator('#view')).to_be_hidden()

def menu(page, want=True):
    """11/20: 아래 판 기본은 라임 단추 하나와 '메뉴'. 나머지는 메뉴 안에 있다."""
    if page.locator('#menu').is_visible() != want:
        page.locator('#more').click()
    expect(page.locator('#more')).to_have_attribute('aria-expanded', 'true' if want else 'false')

def ringed(page, sel):
    """사용 설명서의 라임 고리가 그 단추를 둘러싸는지."""
    until(page, """(()=>{const r=document.querySelector('#g-ring'),t=document.querySelector('%s');if(!r||r.hidden||!t)return false;const a=r.getBoundingClientRect(),b=t.getBoundingClientRect();return a.left<=b.left&&a.top<=b.top&&a.right>=b.right&&a.bottom>=b.bottom})()""" % sel, timeout=5000)

def tap_sea(page):
    """바다 한 점을 짧게 누른다. 자리는 healing.js가 섬이 아닌 곳으로 골라 준다.
    배가 섬 가까이에서 움직이면 고른 자리가 누르는 순간 섬 쪽으로 바뀔 수 있어, 자동 항해가 꺼질 때까지 몇 번 다시 누른다."""
    for _ in range(40):
        spot = page.evaluate('DokdoHeal.spot()')
        if spot:
            page.mouse.click(spot['x'], spot['y'])
            page.wait_for_timeout(300)
            if page.evaluate("document.querySelector('#auto').getAttribute('aria-pressed')") != 'true':
                return spot
        page.wait_for_timeout(250)
    raise AssertionError('no sea spot on screen')

def view2d(page):
    # 11/20: 2D 그림(독도 바라보기)은 첫 화면에서 빠지고 메뉴 › 쉼터에서 연다. 1분에 대황 1개는 그대로.
    expect(page.locator('#view')).to_be_visible()
    expect(page.locator('#v-go')).to_have_text('바라보기 시작')
    expect(page.locator('#v-3d')).to_have_text('3D 바다로 돌아가기')
    expect(page.locator('#v-reward')).to_be_visible()
    expect(page.locator('#view a.back')).to_have_attribute('href', '../')
    assert page.evaluate("document.body.classList.contains('v2d')"), '3D drawing pauses while the picture is shown'
    assert page.evaluate("document.documentElement.scrollWidth<=innerWidth"), 'no sideways scroll'
    page.locator('#v-go').click()
    expect(page.locator('#v-breath')).to_be_visible()
    expect(page.locator('#v-card')).to_be_hidden()
    expect(page.locator('#v-stop')).to_be_visible()
    before = heal_state(page).get('c', 0)
    page.evaluate("dispatchEvent(new CustomEvent('dokdo-view-minute'))")
    assert heal_state(page)['c'] == before + 1, 'one 대황 per minute of looking'
    expect(page.locator('#toast')).to_be_visible()
    assert page.evaluate("(()=>{const a=document.querySelector('#toast').getBoundingClientRect(),b=document.querySelector('#v-min').getBoundingClientRect();return a.bottom<=b.top||b.bottom<=a.top||a.right<=b.left||b.right<=a.left})()"), 'toast does not cover the minute line'
    page.locator('#v-stop').click()
    expect(page.locator('#v-card')).to_be_visible()
    expect(page.locator('#v-breath')).to_be_hidden()
    page.locator('#v-go').click()
    page.keyboard.press('Escape')
    expect(page.locator('#v-card')).to_be_visible()
    # 그림 뒤의 3D 화면은 Tab으로 잡히지 않는다
    assert page.evaluate("document.querySelector('#dock').inert && document.querySelector('#top').inert")
    assert page.evaluate("(()=>{const ids=[...document.querySelectorAll('[id]')].map(e=>e.id);return ids.length===new Set(ids).size})()"), 'ids are unique'
    assert page.evaluate("document.querySelector('#v-sea').tagName") == 'BUTTON'
    # 세로 화면은 두 섬이 폭에 맞게(가로 1000) 들어온다
    if page.viewport_size['width'] < page.viewport_size['height']:
        assert page.get_attribute('#v-art', 'viewBox').split()[2] == '1000'
    page.locator('#v-go').click()
    page.locator('#v-3d2').click()
    expect(page.locator('#view')).to_be_hidden()
    expect(page.locator('#v-look')).to_be_focused()
    assert not page.evaluate("document.querySelector('#dock').inert or document.body.classList.contains('v2d')".replace(' or ', '||'))
    for scene, name in [('dawn', '새벽의 독도'), ('night', '밤의 독도')]:
        page.goto(page.url.split('?')[0] + '?scene=' + scene)
        expect(page.locator('#view')).to_be_hidden()
        assert page.evaluate("document.querySelector('#v-time').textContent") == name
        assert page.get_attribute('#view', 'data-scene') == scene

def walk(context, label):
    page = context.new_page()
    errors, sounds, external = [], [], []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('console', lambda m: errors.append(m.text) if 'Content Security Policy' in m.text else None)
    page.on('response', lambda r: sounds.append((r.url.rsplit('/', 1)[-1], r.status)) if r.url.endswith('.mp3') else None)
    page.on('request', lambda r: external.append(r.url) if '127.0.0.1' not in r.url and not r.url.startswith(('data:', 'blob:')) else None)

    page.goto(f'{base}/camp/?nick={quote(NICK)}')
    # 12/10: 입구 화면 없이 곧장 3D의 동도 선착장에 선다(홈에서 한 번만 누르면 된다). 2D 그림은 첫 화면이 아니다.
    arrive(page)
    expect(page.locator('#toast')).to_contain_text('처음 오신 것을 환영합니다')
    expect(page.locator('#enter')).to_be_hidden()
    expect(page.locator('#view')).to_be_hidden()
    assert not page.evaluate("document.body.classList.contains('v2d')")
    expect(page.locator('#top a.back')).to_have_attribute('href', '../')
    expect(page.locator('#dock')).to_be_visible()
    # 입구에 있던 것은 메뉴 안에: 가상 체험 안내와 날씨 출처, 손님에게는 로그인 길(주소는 그대로), 다른 시작 장소는 쉼터.
    expect(page.locator('#m-login')).to_be_hidden()
    menu(page)
    expect(page.locator('#m-login')).to_be_hidden()  # 메뉴가 길어지지 않게 '더 보기' 안에 있다
    page.locator('#b-more').click()
    expect(page.locator('#m-login')).to_be_visible()
    expect(page.locator('#m-top .mnote')).to_be_visible()
    expect(page.locator('#m-login')).to_have_attribute('href', '../account.html?next=camp%2F')
    assert page.evaluate("parseFloat(getComputedStyle(document.querySelector('#m-login')).fontSize)") >= 14
    assert '가상 체험' in page.evaluate("document.querySelector('#m-top .mnote').textContent")
    assert page.evaluate("document.querySelector('#m-top .mnote a').href") == 'https://open-meteo.com/'
    page.locator('#t-rest').click()
    expect(page.locator('#v-sea')).to_have_text('바다에서 보기')
    page.locator('#b-more').click()
    expect(page.locator('#m-extra')).to_be_hidden()
    menu(page, False)
    # 동도 선착장은 처음부터 열림(Lv1). 서도 Lv10, 동도 정상 Lv20은 그대로.
    assert page.evaluate("['#v-dock','#v-stay','#v-camp'].map(q=>document.querySelector(q).textContent)") == ['동도 선착장', '서도 주민숙소 · Lv10', '동도 정상 캠핑 · Lv20']
    expect(page.locator('#g-text')).to_contain_text('Lv1 · 서도까지 4,860')
    assert heal_state(page)['gift'] == 1 and heal_state(page)['c'] == 100, 'welcome gift 100 대황 once'
    assert page.locator('#meet').count() == 0, 'old visitor room is gone'
    assert '사람에게도 보입니다' not in page.content(), 'solo mode does not promise shared decorations'
    # 위쪽 줄은 ⌂ 홈과 소리 단추 둘만(날씨 탭은 그 아래 따로, 12/31). 게이지·소리 크기·시각·인원·안내는 메뉴 안으로.
    assert page.evaluate("[...document.querySelectorAll('#top a,#top button,#top input')].filter(e=>e.offsetParent).map(e=>e.id||e.className)") == ['back', 'snd']
    for sel in ['#goal', '#sub', '.vol']:
        assert page.locator('#m-top ' + sel).count() == 1, sel

    assert not page.evaluate("document.body.classList.contains('v2d')")
    expect(page.locator('#v-dock')).to_have_attribute('aria-pressed', 'true')
    # 아래 판 기본: 라임 단추 하나 + 메뉴. 메뉴 줄과 판은 닫혀 있다.
    expect(page.locator('#act')).to_have_text('배 타고 바다로')
    expect(page.locator('#more')).to_be_visible()
    expect(page.locator('#menu')).to_be_hidden()
    expect(page.locator('#m-top')).to_be_hidden()
    # 11/20 3단계: 라임 단추 옆에 작은 태극기 흔들기 단추가 붙는다.
    assert page.evaluate("[...document.querySelectorAll('#dock button')].filter(e=>e.offsetParent).map(e=>e.id)") == ['act', 'flagwave', 'more']
    assert page.evaluate("getComputedStyle(document.querySelector('#act')).backgroundColor") == 'rgb(182, 216, 12)'
    # 사용 설명서 1단계: 배에 올라 바다로. 라임 고리가 그 단추를 짚는다.
    expect(page.locator('#guide')).to_be_visible()
    expect(page.locator('#g-say')).to_have_text('배에 올라 바다로 나가요')
    expect(page.locator('#g-say')).to_have_attribute('role', 'status')
    expect(page.locator('#g-skip')).to_have_text('건너뛰기')
    ringed(page, '#act')
    look = page.evaluate("""()=>{const g=getComputedStyle(document.querySelector('#guide')),s=getComputedStyle(document.querySelector('#g-say')),b=document.querySelector('#guide').getBoundingClientRect(),a=document.querySelector('#act').getBoundingClientRect();
      return {bg:g.backgroundColor,line:g.borderTopColor,width:g.borderTopWidth,text:s.color,size:parseFloat(s.fontSize),above:b.bottom<=a.top,inside:b.left>=0&&b.right<=innerWidth}}""")
    assert look == {'bg': 'rgb(46, 49, 53)', 'line': 'rgb(182, 216, 12)', 'width': '2px', 'text': 'rgb(255, 255, 255)', 'size': look['size'], 'above': True, 'inside': True} and look['size'] >= 14, look
    assert page.evaluate("getComputedStyle(document.querySelector('.rock')).backgroundColor") == 'rgba(0, 0, 0, 0)'
    assert page.evaluate("parseFloat(getComputedStyle(document.querySelector('.rock')).fontSize)") >= 16
    expect(page.locator('#count')).to_contain_text('혼자 쉬는 중')
    assert page.evaluate("document.querySelector('#top').getBoundingClientRect().height") < 70
    assert page.evaluate("document.querySelector('#dock').getBoundingClientRect().height") < 80
    # 1 → 2: 배 타고 바다로 누르면 배에 오르고 자동 항해가 켜진다. 두 번 눌러도 낚시 판까지 열리지 않는다.
    page.locator('#act').dblclick()
    expect(page.locator('#v-dock')).to_have_attribute('aria-pressed', 'false')
    expect(page.locator('#auto')).to_have_attribute('aria-pressed', 'true')
    expect(page.locator('#bow')).to_have_attribute('aria-pressed', 'false')
    expect(page.locator('#act')).to_have_text('낚시하기')
    # 배는 선착장 바로 옆 바다에서 떠난다(먼 바다로 순간 이동하지 않음).
    gap = page.evaluate("(()=>{const p=DokdoHeal.pos(),d=DokdoHeal.dock();return Math.hypot(p[0]-d[0],p[1]-d[1])})()")
    assert gap < 120, ('boat starts beside the dock', gap)
    page.wait_for_timeout(900)  # 글자가 바뀐 뒤 0.8초 동안의 누름은 무시된다(두 번 눌림 방지)
    expect(page.locator('#deck')).to_be_hidden()
    assert page.evaluate("getComputedStyle(document.querySelector('#act')).touchAction") == 'manipulation'
    expect(page.locator('#g-say')).to_contain_text('배가 저절로 독도를 돌아요')
    # 2 → 3: 바다를 누르면 자동 항해가 꺼지고 그쪽으로 간다.
    tap_sea(page)
    expect(page.locator('#auto')).to_have_attribute('aria-pressed', 'false')
    expect(page.locator('#toast')).to_contain_text('잠시 뒤 다시 저절로 돌아요')
    # 알림은 위쪽 ⌂ 홈·소리 단추를 가리지 않는다
    assert page.evaluate("""(()=>{const t=document.querySelector('#toast').getBoundingClientRect();return ['#top .back','#snd'].every(s=>{const b=document.querySelector(s).getBoundingClientRect();return t.bottom<=b.top||b.bottom<=t.top||t.right<=b.left||b.right<=t.left})})()""")
    expect(page.locator('#g-say')).to_contain_text('낚시하기')
    ringed(page, '#act')
    # 3 → 4: 낚시하기를 누르면 낚시 판이 열리고, 고리가 실제 '낚싯줄 던지기' 단추로 옮겨 간다.
    page.locator('#act').click()
    expect(page.locator('#deck')).to_be_visible()
    expect(page.locator('#deck [data-d="f"]')).to_have_attribute('aria-selected', 'true')
    expect(page.locator('#d-body .cast')).to_have_text('낚싯줄 던지기')
    expect(page.locator('#g-say')).to_contain_text('낚싯줄 던지기')
    expect(page.locator('#g-num')).to_have_text('4 / 4')
    ringed(page, '#d-body .cast')
    # 4 → 끝: 처음 던지면 설명서가 끝나고, 다시 나오지 않도록 기록에 남는다. 끝에 엉뚱한 알림은 없다.
    page.locator('#d-body .cast').click()
    expect(page.locator('#guide')).to_have_count(0)
    expect(page.locator('#g-ring')).to_have_count(0)
    assert heal_state(page)['gd'] == 1
    assert '선착장으로 돌아올' not in (page.locator('#toast').text_content() or '')
    # 12/10 낚시 띠: 던지면 판이 아래 띠로 접힌다. 띠의 '낚시 그만하기'로 닫는다.
    expect(page.locator('#deck')).to_have_class(re.compile(r'\bfishing\b'))
    page.locator('#cast-stop').click()
    expect(page.locator('#deck')).to_be_hidden()

    # 메뉴를 누르면 목표 게이지·소리 크기·시각·날씨·가상 체험 안내와 원래 메뉴 줄이 열린다.
    menu(page)
    expect(page.locator('#m-top')).to_be_visible()
    # 11/20 레드팀: 소리 크기·시각·날씨·인원·가상 체험 안내는 내 배 판의 '더 보기' 안(처음에는 닫힘).
    expect(page.locator('#m-extra')).to_be_hidden()
    expect(page.locator('#b-more')).to_have_attribute('aria-expanded', 'false')
    page.locator('#b-more').click()
    expect(page.locator('#m-extra')).to_be_visible()
    expect(page.locator('#m-top .mnote')).to_contain_text('화면 속 가상 체험입니다')
    expect(page.locator('#m-top .vol')).to_be_visible()
    expect(page.locator('#goal')).to_be_visible()
    expect(page.locator('#count')).to_be_visible()
    expect(page.locator('#p-rest')).to_be_hidden()
    expect(page.locator('#say')).to_be_hidden()
    page.locator('#t-sail').click()
    expect(page.locator('#p-sail')).to_be_visible()
    expect(page.locator('#t-sail')).to_have_attribute('aria-expanded', 'true')
    page.locator('#t-sail').click()
    expect(page.locator('#p-sail')).to_be_hidden()
    page.locator('#t-talk').click()
    expect(page.locator('#say')).to_be_visible()
    expect(page.locator('#nick')).to_be_visible()
    # 메뉴를 닫으면 열린 판도 함께 닫힌다.
    menu(page, False)
    expect(page.locator('#say')).to_be_hidden()
    expect(page.locator('#m-top')).to_be_hidden()
    menu(page)
    # 풍경만 보기: 판이 모두 사라지고, 늘 같은 자리의 단추(3호 ②)로 돌아온다.
    page.locator('#scenery').click()
    expect(page.locator('#dock')).to_be_hidden()
    expect(page.locator('#top')).to_be_hidden()
    expect(page.locator('#unscene')).to_be_hidden()
    expect(page.locator('#hide-ui')).to_have_text('보이기')
    page.locator('#hide-ui').click()
    expect(page.locator('#dock')).to_be_visible()
    expect(page.locator('#hide-ui')).to_have_text('숨기기')
    # 11/20: 자동 항해 중에 바다를 누르면 자동 항해를 끄고 그쪽으로 간다. 배가 닿고 15초 동안 아무것도 안 하면 다시 저절로 돈다.
    page.locator('#t-sail').click()
    if not page.locator('#auto').get_attribute('aria-pressed') == 'true':
        page.locator('#auto').click()
    expect(page.locator('#auto')).to_have_attribute('aria-pressed', 'true')
    # 메뉴(내 배 판 포함)를 닫고 바다를 누른다. 사람도 메뉴를 닫고 바다를 본다.
    menu(page, False)
    tap_sea(page)
    expect(page.locator('#auto')).to_have_attribute('aria-pressed', 'false')
    menu(page)
    page.locator('#t-sail').click()
    expect(page.locator('#p-sail')).to_be_visible()
    if label == 'pc':
        until(page, "document.querySelector('#auto').getAttribute('aria-pressed')==='true'", timeout=45000)
        # 항해 메뉴에서 직접 끈 것은 그대로 둔다.
        page.locator('#auto').click()
        expect(page.locator('#auto')).to_have_attribute('aria-pressed', 'false')
        page.wait_for_timeout(17000)
        expect(page.locator('#auto')).to_have_attribute('aria-pressed', 'false')
    page.locator('#t-sail').click()
    expect(page.locator('#tags .tag:not(.me) .name')).to_have_count(0)
    expect(page.locator('#tags .tag:not(.me) .bubble:visible')).to_have_count(0)
    assert 'nick' not in page.url, 'nickname leaves the address after it is read'
    assert page.input_value('#nick') == NICK[:8]
    until(page, "performance.getEntriesByType('resource').some(e=>e.name.endsWith('rain.mp3'))", timeout=15000)
    assert ('waves.mp3', 200) in sounds and ('rain.mp3', 200) in sounds, sounds

    page.locator('#t-deck').click()
    page.locator('#deck [data-d="q"]').click()
    choice = page.locator('#d-body button.opt').first
    before = heal_state(page)['c']  # 바위를 보면 대황이 1개씩 붙으므로 문제 앞뒤로 센다
    choice.click()
    won = 'right' in (choice.get_attribute('class') or '')
    state = heal_state(page)
    assert state['qN'] == 1 and state['c'] == before + (2 if won else 0), state
    page.locator('#deck [data-d="f"]').click()
    expect(page.locator('#d-body .lvl')).to_contain_text('Lv 1')
    expect(page.locator('#d-body .cast')).to_have_text('낚싯줄 던지기')
    page.locator('#d-close').click()
    page.locator('#t-rest').click()
    page.locator('#v-stay').click()
    expect(page.locator('#toast')).to_contain_text('서도 주민숙소는 Lv10에 열립니다')
    page.locator('#d-close').click()
    # 쉼터 › 바다에서 보기도 자동 항해로 시작한다(뱃머리 시점 아님).
    page.locator('#v-sea').click()
    expect(page.locator('#auto')).to_have_attribute('aria-pressed', 'true')
    expect(page.locator('#bow')).to_have_attribute('aria-pressed', 'false')
    # 쉼터에서 여는 2D 독도 바라보기(1분 대황 그대로)
    page.locator('#v-look').click()
    view2d(page)

    # 이전부터 기록이 있던 사람(gd 칸 없음)에게는 설명서를 띄우지 않는다.
    page.evaluate("localStorage.setItem('dokdo-heal',JSON.stringify({c:20}))")
    page.reload()
    arrive(page)
    page.wait_for_timeout(600)
    expect(page.locator('#guide')).to_have_count(0)
    # 기록이 없던 브라우저(새 기록)에는 나온다. 건너뛰면 새로고침해도 다시 나오지 않는다.
    # 들어온 지 1.2초 뒤 태극기를 올리며 기록을 저장한다(wave.js). 그 저장이 기록을 지운 뒤에 끼어들면
    # 옛 기록이 되살아나 설명서가 뜨지 않으므로(GitHub에서 가끔 실패하던 원인), 올린 것을 본 뒤에 지운다.
    until(page, "!!JSON.parse(localStorage.getItem('dokdo-heal')||'{}').kD", timeout=10000)
    page.evaluate("localStorage.removeItem('dokdo-heal')")
    page.reload()
    arrive(page)
    expect(page.locator('#g-say')).to_have_text('배에 올라 바다로 나가요')
    expect(page.locator('#g-num')).to_have_text('1 / 4')
    page.emulate_media(reduced_motion='reduce')
    assert page.evaluate("getComputedStyle(document.querySelector('#g-ring')).animationName") == 'none', 'no pulse with reduced motion'
    page.emulate_media(reduced_motion='no-preference')
    assert page.evaluate("getComputedStyle(document.querySelector('#g-ring')).animationName") == 'gpulse'
    page.locator('#g-skip').click()
    expect(page.locator('#guide')).to_have_count(0)
    assert heal_state(page)['gd'] == 1 and heal_state(page)['c'] >= 100, 'skip is saved, 대황 untouched'
    expect(page.locator('#act')).to_have_text('배 타고 바다로')
    menu(page)
    page.locator('#t-deck').click()
    page.locator('#deck [data-d="i"]').click()
    page.locator('#d-body .item', has_text='돛대 깃발').locator('button').click()
    assert heal_state(page)['own'] & 1, 'bought item stays in the browser'
    page.reload()
    assert heal_state(page)['own'] & 1 and page.input_value('#nick') == NICK[:8]
    expect(page.locator('#guide')).to_have_count(0)
    # 쉼터의 '바다에서 보기'도 자동 항해로 시작한다.
    arrive(page, 'sea')
    expect(page.locator('#act')).to_have_text('낚시하기')
    expect(page.locator('#auto')).to_have_attribute('aria-pressed', 'true')
    expect(page.locator('#bow')).to_have_attribute('aria-pressed', 'false')
    page.wait_for_timeout(600)
    expect(page.locator('#guide')).to_have_count(0)
    page.reload()

    assert all('cdn.jsdelivr.net' in u or 'api.open-meteo.com' in u for u in external), external
    assert all('nick' not in u for u in external), 'nickname stays out of outside requests'
    page.locator('#top a.back').click()
    page.wait_for_function("location.pathname.endsWith('/') && !location.pathname.includes('/camp')")
    expect(page.locator('#v3-entry')).to_be_visible()
    assert not errors, errors
    page.close()
    print('ok', label)

def open_profile(page):
    # webkit 휴대폰 화면에서 가끔 닉네임 창이 열리지 않아 30초를 기다리다 실패했다(11/14 main 2회).
    # 추정 원인: 앞 시험(walk)의 학교 화면이 닫히며 남긴 저장이 새 화면에 늦게 도착해 두 탭 충돌 보호가 켜진다.
    # 안 열리면 그때의 보호 상태와 안내 문구를 기록에 남기고, 사람이 하듯 새로고침한 뒤 한 번 더 연다.
    dialog = page.locator('#age-dialog')
    for attempt in range(2):
        page.wait_for_function('window.DokdoApp && DokdoApp.state')
        page.evaluate('DokdoApp.editProfile()')
        try:
            expect(dialog).to_be_visible(timeout=5000)
            return
        except AssertionError:
            why = page.evaluate('({blocked:DokdoApp.store.blocked,error:DokdoApp.store.error})')
            print('profile dialog did not open', attempt, why, page.locator('#toast').all_inner_texts())
            page.reload()
    expect(dialog).to_be_visible()


def card(context, label):
    page = context.new_page()
    # 닉네임을 힐링존 주소로 건네는 것은 만 14세 이상이 확인된 기기뿐입니다.
    page.add_init_script("localStorage.setItem('dokdo-device-age-v1','20+')")
    page.goto(f'{base}/')
    entry = page.locator('#camp-entry')
    expect(entry).to_be_visible()
    assert entry.get_attribute('href') == './camp/'
    assert page.locator('#v3-entry .v3-choice-grid > *').count() == 3
    assert page.locator('#together-entry').count() == 0  # 11/20 교수님: 첫 화면 DOKDO TOGETHER 띠 삭제
    assert page.locator('#v3-entry-title').inner_text() == '독도 문제, 한번 풀어 볼까요?'
    biggest = page.evaluate("""()=>{const r=e=>{const b=document.querySelector(e).getBoundingClientRect();return b.width*b.height};return {start:r('#v3-first-class'),login:r('#account-link'),live:r('#v3-live-entry'),lang:r('#v3-main-language')}}""")
    assert biggest['start'] == max(biggest.values()), biggest
    assert entry.locator('.v3-choice-name > span').all_inner_texts() == ['독도 코리아', '월드']
    # 힐링 칸은 두 칸 위 가로 전체 그림 칸(11/20 맨 위로): 제목은 한 줄, 다른 칸보다 넓고 실제 장면 그림이 보인다
    rows = page.evaluate("""()=>{const box=e=>document.querySelector(e).getBoundingClientRect();
      const lines=[...document.querySelectorAll('#camp-title > span')].map(e=>e.getBoundingClientRect());
      const c=box('#camp-entry'),l=box('#v3-enter-learn'),p=box('#v3-enter-play'),art=box('#camp-entry .camp-art'),act=box('#camp-action');
      const s=box('#v3-first-class');
      return {oneLine:Math.abs(lines[0].top-lines[1].top)<2,above:c.bottom<=Math.min(l.top,p.top)+1,startFirst:s.bottom<=Math.min(l.top,p.top,c.top),
              wide:c.width>=l.width+p.width,art:art.height>=120&&!!document.querySelector('#camp-entry .camp-art img'),action:act.height>0&&act.bottom<=c.bottom}}""")
    assert all(rows.values()), rows
    open_profile(page)
    page.fill('#nickname', NICK)
    page.locator('#age-form button[type=submit]').click()
    expect(page.locator('#age-dialog')).to_be_hidden()
    expect(entry).to_have_attribute('href', './camp/?nick=' + quote(NICK, safe=''))
    page.reload()
    expect(entry).to_have_attribute('href', './camp/?nick=' + quote(NICK, safe=''))
    expect(page.locator('#guest-limit')).to_be_hidden()  # 닉네임과 나이대가 있으면 제한 안내가 없다
    assert '캠핑장' not in page.locator('#v3-entry').inner_text()
    page.close()
    fresh = context.browser.new_context(viewport=context.pages[0].viewport_size if context.pages else {'width': 1280, 'height': 800})
    first = fresh.new_page()
    first.goto(f'{base}/')
    expect(first.locator('#v3-first-class')).to_have_text('문제 풀러 가기')
    # 12/25 교수님: 들어올 때부터 제한을 알린다. 나이대를 모르는 손님에게는 나이대와 닉네임을 함께 묻는다.
    # 12/25 대문 손질: 제한이 있다는 한 줄은 늘 보이고, 누르면 무엇이 안 되는지와 단추가 펼쳐진다.
    expect(first.locator('#guest-limit')).to_be_visible()
    expect(first.locator('#guest-limit-title')).to_contain_text('제한이 있어요')
    expect(first.locator('#guest-limit-go')).to_be_hidden()
    first.locator('#guest-limit summary').click()
    expect(first.locator('#guest-limit-list')).to_contain_text('명예의 전당에 이름이 오르지 않아요')
    first.locator('#guest-limit-go').click()
    expect(first.locator('#age-band')).to_be_visible()
    expect(first.locator('#nickname')).to_be_visible()
    first.locator('#age-dialog [data-close="age-dialog"]').click()
    first.locator('#v3-first-class').click()
    expect(first.locator('#age-dialog')).to_be_visible()
    first.select_option('#age-band', '14-16')
    first.locator('#age-form button[type=submit]').click()
    first.locator('#read-done').click()
    for _ in range(80):
        if first.locator('#lesson-result .result-again').count():
            break
        first.evaluate("""()=>{const seen=e=>e&&e.offsetParent&&!e.disabled;
          const next=[document.querySelector('#read-done'),document.querySelector('#next-question')].find(seen);
          if(next){next.click();return}
          const option=[...document.querySelectorAll('.answer-option')].find(seen);if(option)option.click()}""")
        first.wait_for_timeout(250)
    # 2027-01-01 교수님: 학년으로 부르는 등급은 고학년 아이가 자괴감을 느껴 화면에서 뺐다.
    expect(first.locator('#lesson-result .result-again')).to_be_visible()
    assert '학력' not in first.locator('#lesson-result').inner_text()
    first.screenshot(path=os.environ.get('RESULT_SHOT') or '/dev/null') if os.environ.get('RESULT_SHOT') else None
    fresh.close()
    print('ok card', label)

def fun(browser):
    """3호 ④ 돈 버는 재미와 B급 웃음: 팔면 동전이 튀고, 황당한 것은 '대박!', 몸개그는 웃기기만 하고 기록은 그대로."""
    # 이 검사는 제 기록을 직접 심으므로(배가 있는 옛 기록) 기본 기록 심기를 끈다.
    context = browser.new_context(viewport={'width': 390, 'height': 844}, has_touch=True, is_mobile=True, newcomer=True)
    use_three(context)
    weather(context, 0)
    context.add_init_script("if(!localStorage.getItem('dokdo-heal'))localStorage.setItem('dokdo-heal',JSON.stringify({c:50,t:50,gift:1,fish:{jari:2,hokdom:1},odd:{boot:1,hack:3}}))")
    page = context.new_page()
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.goto(base + '/camp/')
    arrive(page)
    page.wait_for_timeout(900)
    page.locator('#act').click()
    expect(page.locator('#act')).to_have_text('낚시하기')
    page.wait_for_timeout(900)
    page.locator('#act').click()
    expect(page.locator('#deck')).to_be_visible()
    coins = lambda: page.evaluate("JSON.parse(localStorage.getItem('dokdo-heal')).c")
    # 물고기를 팔면 동전이 튄다. 별이 낮으면 '대박!'은 없다.
    start = coins()
    page.locator('#d-body .item', has_text='자리돔').locator('button', has_text='대황').click()
    until(page, "document.querySelectorAll('#fun .fun-coin').length>=3", timeout=3000)
    assert page.locator('#fun .fun-big').count() == 0
    assert coins() == start + 2, (start, coins())
    # 별 다섯 물고기는 '대박!'.
    page.locator('#d-body .item', has_text='혹돔').locator('button', has_text='대황').click()
    expect(page.locator('#fun .fun-big')).to_have_text('대박!')
    assert coins() == start + 2 + 8
    # 황당한 것: 저장된 것 가운데 아는 물건만 보이고, 물고기보다 비싸게 팔리며 '대박!'.
    expect(page.locator('#d-body')).to_contain_text('황당한 것')
    assert page.locator('#d-body button[data-odd]').count() == 1
    page.wait_for_timeout(1600)
    page.locator('#d-body button[data-odd="boot"]').click()
    expect(page.locator('#fun .fun-big')).to_have_text('대박!')
    assert coins() == start + 2 + 8 + 10
    assert page.locator('#d-body button[data-odd]').count() == 0
    assert page.evaluate("JSON.parse(localStorage.getItem('dokdo-heal')).odd") == {}
    # 연출은 누를 수 없고 화면 읽기에서 빠진다. 글자는 14px 이상.
    look = page.evaluate("(()=>{const f=document.querySelector('#fun'),b=document.querySelector('#fun .fun-big');return{pe:getComputedStyle(f).pointerEvents,hid:f.getAttribute('aria-hidden'),size:b?parseFloat(getComputedStyle(b).fontSize):99}})()")
    assert look == {'pe': 'none', 'hid': 'true', 'size': look['size']} and look['size'] >= 14, look
    page.locator('#d-close').click()
    # 몸개그: 웃기기만 한다. 대황·경험치·기록은 그대로.
    kept = heal_state(page)
    quips = page.evaluate("Object.values(DokdoHealFun.QUIP).flat()")
    # 배가 도는 동안 바위 발견·쓰레기 줍기·게양 알림이 곧바로 덮어쓸 수 있어, 뜬 알림을 모두 적어 두고 본다.
    page.evaluate("(()=>{const t=document.querySelector('#toast');window.__toasts=[];new MutationObserver(()=>window.__toasts.push(t.textContent)).observe(t,{childList:true,characterData:true,subtree:true})})()")
    for kind, sel, say in [('gull', '.fun-splat', '갈매기 똥'), ('ink', '.fun-ink', '먹물'), ('dunk', None, '풍덩'), ('boot', None, '장화')]:
        page.evaluate("DokdoFunUI.play('%s')" % kind)
        until(page, "window.__toasts.some(t=>t.includes('%s'))" % say, timeout=5000)
        if sel:
            expect(page.locator('#fun ' + sel)).to_have_count(1)
    page.wait_for_timeout(1600)
    said = page.evaluate("document.querySelector('#tags .tag.me .bubble').textContent")
    assert said == '' or said in quips, said
    now = heal_state(page)
    # 배가 저절로 돌며 만나는 바위마다 대황 1개를 받으므로(원래 있던 규칙) 그만큼은 빼고 본다.
    found = len(now['seen']) - len(kept['seen'])
    assert now['c'] == kept['c'] + found and now['t'] == kept['t'] + found, (kept, now)
    assert all(now.get(k) == kept.get(k) for k in ('xG', 'fN', 'fish', 'odd')), (kept, now)  # 쓰레기 줍기 경험치(xC·hx)는 배가 돌며 따로 오를 수 있다
    # 풍경만 보기 중에는 몸개그도 나오지 않는다.
    page.wait_for_timeout(2700)
    menu(page)
    page.locator('#scenery').click()
    page.evaluate("DokdoFunUI.play('gull')")
    page.wait_for_timeout(300)
    assert page.locator('#fun .fun-splat').count() == 0
    assert not errors, errors
    context.close()
    # 움직임 줄이기 설정: 동전은 튀지 않고 '대박!' 글자만.
    context = browser.new_context(viewport={'width': 390, 'height': 844}, reduced_motion='reduce', newcomer=True)
    use_three(context)
    weather(context, 0)
    context.add_init_script("if(!localStorage.getItem('dokdo-heal'))localStorage.setItem('dokdo-heal',JSON.stringify({c:50,t:50,gift:1,odd:{oldcoin:1}}))")
    page = context.new_page()
    page.goto(base + '/camp/')
    arrive(page)
    menu(page)
    page.locator('#t-deck').click()
    page.locator('#deck .tabs button[data-d="f"]').click()
    page.locator('#d-body button[data-odd="oldcoin"]').click()
    expect(page.locator('#fun .fun-big')).to_have_text('대박!')
    assert page.locator('#fun .fun-coin').count() == 0
    context.close()
    print('ok fun: coins on sale, 대박 for big sales and odd finds, gags change nothing, quiet in scenery and reduced motion')

def rain(browser):
    results = {}
    for code, name in [(0, 'clear'), (63, 'rain')]:
        context = browser.new_context()
        use_three(context)
        weather(context, code)
        page = context.new_page()
        # 비 소리 음량은 1.2초에 걸쳐 바뀌는 값으로만 설정된다. 그 값을 모아 소리가 났는지 판단한다.
        page.add_init_script("window.__gain=[];const o=AudioParam.prototype.setTargetAtTime;AudioParam.prototype.setTargetAtTime=function(v,t,c){if(c===1.2)window.__gain.push(v);return o.call(this,v,t,c)}")
        page.goto(f'{base}/camp/')
        arrive(page, 'sea')
        expect(page.locator('#now')).to_contain_text('비' if name == 'rain' else '맑음', timeout=25000)
        until(page, 'window.__gain.length>20', timeout=25000)
        if name == 'rain':
            until(page, 'Math.max(...window.__gain)>.05', timeout=30000)
        results[name] = page.evaluate('Math.max(...window.__gain)')
        assert page.evaluate("JSON.parse(localStorage.getItem('dokdo-heal-weather')).code") == code
        context.close()
    assert results['clear'] == 0 and results['rain'] > .05, results
    print('ok rain follows the weather', results)

def member(browser):
    context = browser.new_context()
    use_three(context)
    weather(context, 0)
    context.add_init_script("localStorage.setItem('dokdo-account-session-v1',JSON.stringify({user:{id:'fixture'}}));localStorage.setItem('nick','독코')")
    page = context.new_page()
    page.goto(f'{base}/camp/')
    # 로그인한 사람도 곧장 선착장에 서고, 메뉴에 로그인 길은 나오지 않는다.
    arrive(page)
    menu(page)
    page.locator('#b-more').click()
    expect(page.locator('#m-top .mnote')).to_be_visible()
    expect(page.locator('#m-login')).to_be_hidden()
    assert page.evaluate("getComputedStyle(document.querySelector('#act')).backgroundColor") == 'rgb(182, 216, 12)', 'the one lime button is the action'
    page.goto(f'{base}/')
    expect(page.locator('#account-link')).to_have_text('내 기록')
    open_profile(page)
    page.fill('#nickname', '독코')
    page.locator('#age-form button[type=submit]').click()
    expect(page.locator('#account-link')).to_have_text('독코')
    page.goto(f'{base}/games.html')
    expect(page.locator('#game-account-link')).to_have_text('독코')
    context.close()
    print('ok signed-in header and camp entry')

def picture(browser, options):
    context = browser.new_context(**options)
    use_three(context)
    weather(context, 0)
    page = context.new_page()
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.goto(f'{base}/camp/')
    expect(page.locator('#view')).to_be_hidden()
    arrive(page)
    menu(page)
    page.locator('#t-rest').click()
    page.locator('#v-look').click()
    view2d(page)
    assert not errors, errors
    context.close()
    print('ok 3D first, 2D picture from 쉼터')

def sizes(browser):
    # 휴대폰 작은 화면(375×667)에서 들어오자마자 아래 판이 다 보이고, 가로(844×390)에서는 메뉴가 화면을 덮지 않는다.
    for w, h in [(375, 667), (844, 390)]:
        context = browser.new_context(viewport={'width': w, 'height': h})
        use_three(context)
        weather(context, 0)
        page = context.new_page()
        page.goto(f'{base}/camp/')
        arrive(page)
        if (w, h) == (375, 667):
            # 입구 화면이 없으므로, 들어오자마자 보이는 아래 판이 화면 안에 다 들어오는지 본다.
            fit = page.evaluate("(()=>{const d=document.querySelector('#dock').getBoundingClientRect();return {top:d.top>=0,bottom:d.bottom<=innerHeight,left:d.left>=0,right:d.right<=innerWidth}})()")
            assert fit == {'top': True, 'bottom': True, 'left': True, 'right': True}, fit
        menu(page)
        fits = "(()=>{const d=document.querySelector('#dock').getBoundingClientRect(),q=document.querySelector('#quick').getBoundingClientRect();return d.height<=innerHeight*.62+1&&q.bottom<=innerHeight&&q.top>=d.top})()"
        if h < 500:
            assert page.evaluate(fits), 'menu with the info lines fits in landscape'
        page.locator('#t-talk').click()
        expect(page.locator('#say')).to_be_visible()
        box = page.evaluate("(()=>{const d=document.querySelector('#dock').getBoundingClientRect(),q=document.querySelector('#quick').getBoundingClientRect();return {h:d.height,top:d.top,qb:q.bottom}})()")
        if h < 500:
            assert box['h'] <= h * .62 + 1 and box['qb'] <= h, box
            expect(page.locator('#m-top')).to_be_hidden()  # 판을 열면 정보 줄은 접힌다(가로)
            page.locator('#t-talk').click()
            expect(page.locator('#m-top')).to_be_visible()
        context.close()
    print('ok entry fits 375x667, menu leaves the view at 844x390')

def board(browser):
    """11/20 합치기 2단계: 메뉴를 열면 맨 위에 '내 배' 판. 지도(땅 모양·내 배·선착장), 레벨·대황, 오늘 할 일(실제 저장값만)."""
    for w, h in [(390, 844), (375, 667), (844, 390)]:
        context = browser.new_context(viewport={'width': w, 'height': h})
        use_three(context)
        weather(context, 0)
        page = context.new_page()
        errors = []
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.goto(f'{base}/camp/')
        # 오늘(한국 시각) 값이 든 기록을 넣고 다시 연다: 낚시 3번, 놀이 40, 줍기 15, 바라보기·쉬기 4, 대황 123
        page.evaluate("""(()=>{const d=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Seoul'}).format(new Date());
          localStorage.setItem('dokdo-heal',JSON.stringify({c:123,t:123,gift:1,xD:d,fN:3,xG:40,xC:15,hx:55,rD:d,rN:4}))})()""")
        page.reload()
        arrive(page)
        expect(page.locator('#board')).to_be_hidden()
        menu(page)
        expect(page.locator('#board')).to_be_visible()
        assert page.evaluate("document.querySelector('#m-top').firstElementChild.id") == 'board', 'the card comes first in the menu'
        page.wait_for_timeout(300)
        assert page.evaluate("Math.abs(parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--dk'))-document.querySelector('#dock').offsetHeight)<=1"), 'the 3D view knows the open menu height (--dk)'
        assert page.locator('#board #goal').count() == 1, 'the existing gauge lives in the card (not a copy)'
        assert page.locator('#goal').count() == 1
        expect(page.locator('#board h2')).to_have_text('내 배')
        texts = page.evaluate("Object.fromEntries([...document.querySelectorAll('#board li')].map(e=>[e.dataset.k,e.textContent]))")
        # 3단계: 오늘 할 일은 짧은 줄 넷 그대로. 놀이·줍기 경험치를 한 줄로 묶고 태극기 흔들기를 더한다.
        assert texts == {'fish': '낚시 7번 남음', 'wave': '흔들기 0/20', 'xp': '놀이 40/100·줍기 15/50', 'look': '바라보기 대황 4/10'}, texts
        assert page.locator('#board li').count() == 4, 'four short lines (통발은 나중)'
        lv = page.evaluate("DokdoHeal.level().L")
        grade = page.evaluate('l => DokdoHealEcon.grade(l).name', int(lv))
        expect(page.locator('#board .b-lv')).to_have_text(f'Lv {lv} {grade} · 대황 123')
        assert page.evaluate("document.querySelector('#g-text').textContent").startswith(f'Lv{lv} ·')
        # 지도: 지형 칸으로 그린 땅이 있고, 선착장 표시가 지도 안에 있다.
        drawn = page.evaluate("""(()=>{const c=document.querySelector('#board canvas'),x=c.getContext('2d').getImageData(0,0,c.width,c.height).data;let n=0,soft=0;for(let i=3;i<x.length;i+=4){if(x[i])n++;if(x[i]>0&&x[i]<255)soft++}return {n,soft,all:c.width*c.height}})()""")
        assert 0.03 * drawn['all'] < drawn['n'] < 0.6 * drawn['all'] and drawn['soft'] > 40, drawn  # 매끈한 경계(부드러운 가장자리 픽셀)
        # 섬 이름 서도·동도, 범례(내 배·선착장). 이름표는 지도 안.
        labs = page.evaluate("""(()=>{const m=document.querySelector('#board .b-map').getBoundingClientRect();return [...document.querySelectorAll('#board .b-lab')].map(e=>{const b=e.getBoundingClientRect();return [e.textContent,b.left>=m.left&&b.right<=m.right&&b.top>=m.top&&b.bottom<=m.bottom]})})()""")
        assert labs == [['서도', True], ['동도', True]], labs
        assert page.evaluate("[...document.querySelectorAll('#board .b-key span')].map(e=>e.textContent)") == ['내 배', '선착장']
        # '더 보기'는 처음에 닫혀 있다. 메뉴는 375×667에서 화면의 55% 이하.
        expect(page.locator('#m-extra')).to_be_hidden()
        if (w, h) == (375, 667):
            share = page.evaluate("document.querySelector('#dock').getBoundingClientRect().height/innerHeight")
            assert share <= 0.55, share
        inside = page.evaluate("""(()=>{const m=document.querySelector('#board .b-map').getBoundingClientRect();return ['.b-dock','.b-dot'].map(s=>{const b=document.querySelector('#board '+s).getBoundingClientRect(),x=b.left+b.width/2,y=b.top+b.height/2;return x>=m.left&&x<=m.right&&y>=m.top&&y<=m.bottom})})()""")
        assert inside == [True, True], inside
        # 선착장에 앉아 있으면 내 배 점은 선착장 표시 가까이에 있다.
        near = page.evaluate("""(()=>{const a=document.querySelector('#board .b-dot').getBoundingClientRect(),b=document.querySelector('#board .b-dock').getBoundingClientRect();return Math.hypot(a.left+a.width/2-b.left-b.width/2,a.top+a.height/2-b.top-b.height/2)})()""")
        assert near < 12, near
        # 바다로 나가면 점이 배를 따라 움직이고, 지도 좌표는 배의 실제 자리와 맞는다.
        menu(page, False)
        page.wait_for_timeout(900)  # 라임 단추 글자가 바뀐 뒤 0.8초 동안의 누름은 무시된다(두 번 눌림 방지)
        page.locator('#act').click()
        expect(page.locator('#act')).to_have_text('낚시하기')
        menu(page)
        # 배 타고 바다로는 먼 바다에서 출발한다. 지도 밖이면 점은 가장자리에 속이 빈 채로 붙어 있다가, 지도 안으로 들어오면 채워진다.
        until(page, "!document.querySelector('#board .b-dot').classList.contains('far')", timeout=45000)
        at0 = page.evaluate("document.querySelector('#board .b-dot').dataset.at")
        first = page.evaluate("document.querySelector('#board .b-dot').style.left+','+document.querySelector('#board .b-dot').style.top")
        page.wait_for_timeout(3500)
        later = page.evaluate("document.querySelector('#board .b-dot').style.left+','+document.querySelector('#board .b-dot').style.top")
        assert first != later, (first, later)
        assert page.evaluate("document.querySelector('#board .b-dot').dataset.at") != at0, 'the boat position is live'
        page.wait_for_timeout(300)
        match = page.evaluate("""(()=>{const d=document.querySelector('#board .b-dot'),[x,z]=d.dataset.at.split(',').map(Number),p=DokdoBoard.place(x,z);return Math.hypot(parseFloat(d.style.left)-p.x,parseFloat(d.style.top)-p.y)})()""")
        assert match < 1.5, match
        # 지도 밖의 배는 가장자리 안쪽에서 배 쪽을 가리키는 화살표가 된다.
        far = page.evaluate("""(()=>{const p=DokdoBoard.place(-40,1600),m=document.querySelector('#board .b-map').getBoundingClientRect();return {far:p.far,inside:p.x>0&&p.x<m.width&&p.y>0&&p.y<m.height,down:Math.abs(p.ang-Math.PI/2)<0.3}})()""")
        assert far == {'far': True, 'inside': True, 'down': True}, far
        # 브랜드: 판 안 글자 14px 이상, 라임은 점과 강조에만, 차콜 판.
        look = page.evaluate("""(()=>{const all=[...document.querySelectorAll('#board *')].filter(e=>e.offsetParent&&e.childNodes.length&&[...e.childNodes].some(n=>n.nodeType===3&&n.textContent.trim()));
          return {min:Math.min(...all.map(e=>parseFloat(getComputedStyle(e).fontSize))),bg:getComputedStyle(document.querySelector('#board')).backgroundColor,dot:getComputedStyle(document.querySelector('#board .b-dot')).backgroundColor,wide:document.querySelector('#board').scrollWidth<=document.querySelector('#board').clientWidth}})()""")
        assert look['min'] >= 14 and look['bg'] == 'rgb(35, 37, 40)' and look['wide'] and look['dot'] in ('rgb(182, 216, 12)', 'rgb(35, 37, 40)'), look
        assert page.evaluate("document.documentElement.scrollWidth<=innerWidth"), 'no sideways scroll'
        if h < 500:
            fits = page.evaluate("(()=>{const d=document.querySelector('#dock').getBoundingClientRect(),q=document.querySelector('#quick').getBoundingClientRect(),m=document.querySelector('#m-top');return {h:d.height<=innerHeight*.62+1,q:q.bottom<=innerHeight,scroll:getComputedStyle(m).overflowY,all:m.scrollHeight<=m.clientHeight+1}})()")
            assert fits == {'h': True, 'q': True, 'scroll': 'auto', 'all': True}, fits  # 닫힌 상태로는 넘기지 않아도 다 보인다
            # '더 보기'를 열어 넘치면 아래가 흐려져 더 있다는 것을 보여 주고, 끝까지 넘기면 사라진다.
            page.locator('#b-more').click()
            expect(page.locator('#m-extra')).to_be_visible()
            if page.evaluate("(()=>{const m=document.querySelector('#m-top');return m.scrollHeight>m.clientHeight+2})()"):
                until(page, "document.querySelector('#m-top').classList.contains('more-below')", timeout=3000)
                page.evaluate("(()=>{const m=document.querySelector('#m-top');m.scrollTop=m.scrollHeight})()")
                until(page, "!document.querySelector('#m-top').classList.contains('more-below')", timeout=3000)
            page.locator('#b-more').click()
        else:
            assert page.evaluate("document.querySelector('#dock').getBoundingClientRect().top") >= 0
        assert not errors, errors
        context.close()
    print('ok 내 배 card: map, dot follows the boat, numbers match the save')

SHIFT = """(()=>{const real=Date.now.bind(Date);Date.now=()=>real()+(+localStorage.getItem('__shift')||0);
  window.__voices=[];addEventListener('dokdo-shout-voice',e=>window.__voices.push(e.detail.file));
  try{navigator.vibrate=ms=>{(window.__vib=window.__vib||[]).push(ms);return true}}catch(e){}
  if(!localStorage.getItem('nick'))localStorage.setItem('nick','바다');
  if(!localStorage.getItem('dokdo-korea-school-cinematic-v1'))localStorage.setItem('dokdo-korea-school-cinematic-v1',JSON.stringify({xp:0,flag:'KR'}))})()"""
DAY = 86400000
KDAY = "(()=>new Date(Date.now()+9*3600000).toISOString().slice(0,10))()"

def skip_guide(page):
    """처음 온 사람의 사용 설명서가 뜨면 건너뛴다(설명서가 떠 있는 동안 외침판은 숨는다)."""
    until(page, "!document.querySelector('#guide')||!document.querySelector('#guide').hidden", timeout=5000)
    if page.locator('#guide').count():
        expect(page.locator('#shout')).to_be_hidden()
        page.locator('#g-skip').click()
        expect(page.locator('#guide')).to_have_count(0)

def flagday(browser):
    """11/20 합치기 3단계: 태극기 게양(하루 한 번, 알림만)·지킨 날(줄지 않음)·흔들기(20번까지 셈, 목소리는 계속)·외침판(내가 눌러도 안 열림, ×n)·말풍선(국기·닉네임)."""
    context = browser.new_context(viewport={'width': 375, 'height': 667}, has_touch=True, is_mobile=True, device_scale_factor=2)
    use_three(context)
    weather(context, 0)
    context.add_init_script(SHIFT)
    page = context.new_page()
    errors, mp3, outside = [], [], []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('request', lambda r: mp3.append(r.url.rsplit('/', 1)[-1]) if '/voice/' in r.url else None)
    page.on('request', lambda r: outside.append(r.url) if '127.0.0.1' not in r.url and not r.url.startswith(('data:', 'blob:', 'https://cdn.jsdelivr.net/npm/three@')) and 'api.open-meteo.com' not in r.url else None)
    page.goto(f'{base}/camp/')
    # 12/10 바로 들어가기: 입구 화면이 없으므로 들어오자마자(선착장에 서면) 올린다.
    arrive(page)
    skip_guide(page)
    until(page, "(JSON.parse(localStorage.getItem('dokdo-heal')||'{}').kN||0)===1", timeout=8000)
    assert heal_state(page)['kD'] == page.evaluate(KDAY)
    # 선착장에서는 선착장 깃대에 올라간다. 알림 한 번으로만 알리고 외침판에는 줄을 남기지 않는다.
    until(page, "(()=>{const f=DokdoWave.flags();return f.pole===f.top.pole})()", timeout=6000)
    expect(page.locator('#toast')).to_contain_text('독도를 지킨 날 1일째', timeout=8000)
    assert page.evaluate("DokdoWave.lines().length") == 0
    expect(page.locator('#shout')).to_be_hidden()
    # 같은 날 다시 와도 그대로 1일째.
    page.reload()
    arrive(page)
    page.wait_for_timeout(2500)
    assert heal_state(page)['kN'] == 1
    assert page.evaluate("DokdoWave.flags().pole") is not None, 'already raised today: the flag stays up'
    # 다음 날 2일째(바다에서 시작 → 돛대), 닷새 뒤 3일째(서도 숙소에 앉아 있으면 → 선착장 깃대), 시계를 되돌려도 줄지 않고 깃발은 올라가 있다.
    page.evaluate("(()=>{const s=JSON.parse(localStorage.getItem('dokdo-heal'));s.pass=(s.pass|0)|2;localStorage.setItem('dokdo-heal',JSON.stringify(s))})()")  # 서도 숙소를 연 기록(1단계 대황 열쇠)
    for shift, want, where in [(1, 2, 'sea'), (6, 3, 'stay'), (3, 3, 'dock')]:
        page.evaluate(f"localStorage.setItem('__shift',String({shift}*{DAY}))")
        page.reload()
        if where == 'sea':
            arrive(page, 'sea')
        elif where == 'stay':
            arrive(page, 'stay')
        else:
            arrive(page)
        page.wait_for_timeout(2600)
        assert heal_state(page)['kN'] == want, (shift, heal_state(page))
        if where == 'sea':
            until(page, "(()=>{const f=DokdoWave.flags();return f.mast===f.top.mast})()", timeout=6000)
        if where == 'stay':
            until(page, "(()=>{const f=DokdoWave.flags();return f.pole===f.top.pole})()", timeout=6000)
        if shift == 3:
            assert heal_state(page)['kD'] > page.evaluate(KDAY), 'stored day is ahead of the turned-back clock'
            assert page.evaluate("DokdoWave.flags().pole") is not None, 'clock turned back: still shown as raised'
    # 흔들기 단추: 라임 단추 바로 옆, 작은 태극기와 '흔들기' 글자. 375 폭에서 라임 단추 150px 이상.
    page.evaluate("localStorage.removeItem('__shift')")
    page.reload()
    arrive(page)
    expect(page.locator('#flagwave')).to_be_visible()
    row = page.evaluate("""(()=>{const r=s=>document.querySelector(s).getBoundingClientRect(),a=r('#act'),f=r('#flagwave'),m=r('#more'),c=getComputedStyle(document.querySelector('#flagwave')),t=document.querySelector('#flagwave .fw-txt');
      return {order:[...document.querySelectorAll('#quick button')].map(e=>e.id),line:Math.abs(a.top-f.top)<2&&Math.abs(f.top-m.top)<2,actW:a.width,bg:c.backgroundColor,label:document.querySelector('#flagwave').getAttribute('aria-label'),h:f.height,txt:t.textContent,size:parseFloat(getComputedStyle(t).fontSize),inside:t.getBoundingClientRect().bottom<=f.bottom&&document.querySelector('#flagwave canvas').getBoundingClientRect().bottom<=t.getBoundingClientRect().top+1}})()""")
    assert row['order'] == ['act', 'flagwave', 'more'] and row['line'] and row['actW'] >= 150 and row['bg'] == 'rgb(35, 37, 40)' and row['label'] == '태극기 흔들기' and row['h'] >= 44 and row['txt'] == '흔들기' and row['size'] >= 14 and row['inside'], row
    assert not mp3, 'voices are not loaded with the page'
    wave = page.locator('#flagwave')
    wave.click()
    # 오른팔을 머리 위로 들어 손깃발을 흔든다. 흔들기는 2초면 끝나므로(wave.js) 누른 바로 뒤에 본다.
    # 다른 확인을 먼저 하면 느린 실행기에서는 팔이 이미 내려가 있다(이슈 #101의 원인).
    until(page, "DokdoWave.waving()&&DokdoWave.arm()<-2&&DokdoWave.handTop().flag>DokdoWave.handTop().head", timeout=3000)
    # 말풍선: 첫 줄 [국기] 닉네임(3D 이름표와 같은 이름), 둘째 줄 독도는 한국 땅!
    bubble = page.locator('#tags .tag.me .bubble')
    expect(bubble).to_have_text('독도는 한국 땅!')
    expect(bubble).to_be_visible()
    assert page.get_attribute('#tags .tag.me .bubble', 'data-who') == '🇰🇷 바다'
    assert page.evaluate("document.querySelector('#tags .tag.me .name').textContent") == '바다'
    if page.evaluate("!!(window.DokdoHaptic&&DokdoHaptic.available)"):
        assert page.evaluate("(window.__vib||[]).slice(-1)[0]") == 22, 'a slightly stronger buzz (haptic.js cue)'
    until(page, "window.__voices.length===1", timeout=8000)
    assert sorted(set(mp3)) == ['shout-f1.mp3', 'shout-f2.mp3', 'shout-m1.mp3', 'shout-m2.mp3'], mp3
    # 외침판은 내가 눌러도 열리지 않는다. 작은 탭만, 줄은 'HH:MM [국기] 닉네임: 말'.
    expect(page.locator('#sh-tab')).to_be_visible()
    expect(page.locator('#sh-pane')).to_be_hidden()
    first = page.evaluate("DokdoWave.lines()[0]")
    assert first['who'] == '바다' and first['flag'] == '🇰🇷' and first['text'] == '독도는 한국 땅!' and first['n'] == 1, first
    page.wait_for_timeout(800)
    # 소리를 끄면 세기는 하지만 목소리는 내지 않는다.
    page.locator('#snd').click()
    wave.click()
    page.wait_for_timeout(400)
    assert page.evaluate("window.__voices.length") == 1 and heal_state(page)['wN'] == 2
    page.locator('#snd').click()
    for i in range(20):
        wave.click()
        page.wait_for_timeout(260)
        if i == 17:  # 20번째를 센 때 알림 한 번
            expect(page.locator('#toast')).to_contain_text('오늘 흔들기 20번 모두 셌어요', timeout=3000)
    until(page, "window.__voices.length>=21", timeout=8000)
    page.wait_for_timeout(800)
    voices = page.evaluate("window.__voices")
    st = heal_state(page)
    assert st['wN'] == 20 and st['wD'] == page.evaluate(KDAY), st
    assert len(voices) == 21, ('22 presses, one with the sound off; after 20 the voice keeps playing', len(voices))
    assert all(a != b for a, b in zip(voices, voices[1:])), voices
    assert len(set(voices)) >= 3, voices
    # 같은 말이 이어지면 한 줄에 ×n. 외침판은 여전히 닫혀 있다.
    lines = page.evaluate("DokdoWave.lines()")
    assert len(lines) == 1 and lines[0]['n'] == 22, lines
    expect(page.locator('#sh-pane')).to_be_hidden()
    page.locator('#sh-tab').click()
    expect(page.locator('#sh-pane')).to_be_visible()
    expect(page.locator('#sh-list li')).to_have_count(1)
    expect(page.locator('#sh-list li')).to_contain_text('🇰🇷 바다: 독도는 한국 땅!×22')
    assert page.get_attribute('#sh-list', 'aria-live') == 'polite'
    page.locator('#sh-tab').click()
    expect(page.locator('#sh-pane')).to_be_hidden()
    # 내 배 판: 지킨 날과 흔들기 20/20
    menu(page)
    expect(page.locator('#board .b-days')).to_have_text('지킨 날 3일째')
    expect(page.locator('#board .b-days')).to_have_attribute('aria-label', '독도를 지킨 날 3일째')
    assert page.evaluate("document.querySelector('#board .b-days').parentElement.className") == 'b-head', 'kept days sit in the title line'
    expect(page.locator('#board li[data-k="wave"]')).to_have_text('흔들기 20/20')
    # 인사: 정해진 말만(자유 입력 없음). '독도는 한국 땅!'은 흔들기 단추만 낸다.
    page.locator('#t-talk').click()
    assert page.locator('#text').count() == 0 and page.locator('#send').count() == 0 and page.locator('form#say').count() == 0
    assert page.locator('input[type=text],input:not([type]),textarea').count() == 1, 'only the existing name field'
    expect(page.locator('#nick')).to_be_visible()
    assert page.evaluate("[...document.querySelectorAll('#p-talk button')].map(b=>b.textContent)") == ['손 흔들기', '풍경이 참 좋아요', '같이 쉬어요', '또 만나요']
    page.locator('#p-talk .q', has_text='같이 쉬어요').click()
    expect(bubble).to_have_text('같이 쉬어요')
    assert page.get_attribute('#tags .tag.me .bubble', 'data-who') == '🇰🇷 바다'
    page.locator('#wave').click()
    texts = page.evaluate("DokdoWave.lines().map(l=>l.flag+' '+l.who+': '+l.text)")
    assert texts[-2:] == ['🇰🇷 바다: 같이 쉬어요', '🇰🇷 바다: 안녕하세요!'], texts
    # 새 줄만 덧붙는다(앞 줄은 같은 요소 그대로). 30줄까지.
    page.evaluate("window.__firstLi=document.querySelector('#sh-list li')")
    for i in range(16):
        page.locator('#p-talk .q', has_text='같이 쉬어요').click()
        page.locator('#p-talk .q', has_text='또 만나요').click()
    assert page.evaluate("DokdoWave.lines().length") == 30, 'at most 30 lines'
    expect(page.locator('#sh-tab b')).to_have_text('30')
    assert page.evaluate("document.querySelectorAll('#sh-list li').length") == 30
    assert page.evaluate("!document.body.contains(window.__firstLi)"), 'the oldest line leaves; others are not re-rendered'
    # 기기 나이대가 어린이여도 내 화면의 내 줄은 내 닉네임(기기 밖으로 나가지 않음). 다른 사람에게 보낼 이름은 mayShare로(단위 시험).
    page.evaluate("localStorage.setItem('dokdo-device-age-v1','10-11')")
    page.locator('#p-talk .q', has_text='같이 쉬어요').click()
    assert page.evaluate("DokdoWave.lines().slice(-1)[0].who") == '바다'
    menu(page, False)
    # 국기 기록이 없으면 나라를 짐작하지 않고 작은 태극기 그림.
    page.evaluate("localStorage.setItem('dokdo-korea-school-cinematic-v1',JSON.stringify({xp:0}))")
    wave.click()
    last = page.evaluate("DokdoWave.lines().slice(-1)[0]")
    assert last['flag'] == '' and last['who'] == '바다', last
    page.locator('#sh-tab').click()
    assert page.evaluate("document.querySelector('#sh-list li:last-child img.fl')!==null"), 'Taegeukgi icon instead of a guessed flag'
    assert page.get_attribute('#tags .tag.me .bubble', 'data-who') == '바다'
    assert 'tg' in (page.get_attribute('#tags .tag.me .bubble', 'class') or '')
    page.locator('#sh-tab').click()
    # 뱃머리 시점: 화면 아래 가운데에 깃발이 잠깐 흔들리고 2초 안에 사라진다. 흔드는 동안 돛대 태극기도 세게 펄럭인다.
    page.wait_for_timeout(900)
    page.locator('#act').click()
    expect(page.locator('#act')).to_have_text('낚시하기')
    menu(page)
    page.locator('#t-sail').click()
    page.locator('#bow').click()
    expect(page.locator('#bow')).to_have_attribute('aria-pressed', 'true')
    menu(page, False)
    wave.click()
    expect(page.locator('#fw-bow')).to_be_visible()
    until(page, "Math.abs(DokdoWave.mastSwing())>0.05", timeout=2000)
    expect(page.locator('#fw-bow')).to_be_hidden(timeout=2500)
    assert not errors, errors
    assert not outside, outside
    context.close()
    print('ok flag once a day (toast only), kept days never drop, 20 counted then voice goes on, board ×n, nickname+flag bubble')

def shore(browser):
    """3호 ③ 처음 온 사람: 배 없이 동도 선착장에서 시작 → 통발 내려놓기 → 차는 동안 낚시 → 건지기 → 뗏목 만들기 → 바다로."""
    for label, size in [('phone', {'width': 390, 'height': 844}), ('wide', {'width': 667, 'height': 375})]:
        context = browser.new_context(viewport=size, has_touch=True, is_mobile=True, device_scale_factor=2, newcomer=True)
        use_three(context)
        weather(context, 0)
        page = context.new_page()
        errors = []
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.goto(base + '/camp/')
        # 바다로 가는 길은 배가 생길 때까지 나오지 않는다(쉼터의 '바다에서 보기').
        arrive(page)
        menu(page); page.locator('#t-rest').click()
        expect(page.locator('#v-sea')).to_be_hidden()
        expect(page.locator('#v-stay')).to_be_visible()
        menu(page, False)
        act, note = page.locator('#act'), page.locator('#shore-note')
        expect(act).to_have_text('통발 내려놓기')
        expect(note).to_be_visible()
        expect(note).to_contain_text('뗏목까지')
        assert page.evaluate("parseFloat(getComputedStyle(document.querySelector('#shore-note')).fontSize)") >= 14
        assert page.evaluate("document.body.classList.contains('noboat')")
        assert heal_state(page).get('nb') == 1
        # 사용 설명서도 같은 일을 짚는다.
        until(page, "!!document.querySelector('#guide')&&!document.querySelector('#guide').hidden", timeout=5000)
        expect(page.locator('#g-say')).to_have_text('먼저 바닷가에 통발을 내려놓아요')
        # 아래 판이 화면을 다 덮지 않고, 라임 단추가 화면 안에 있다.
        fit = page.evaluate("(()=>{const d=document.querySelector('#dock').getBoundingClientRect(),a=document.querySelector('#act').getBoundingClientRect();return{dock:d.height/innerHeight,in:a.top>=0&&a.bottom<=innerHeight&&a.left>=0&&a.right<=innerWidth,over:document.documentElement.scrollWidth>innerWidth}})()")
        assert fit['dock'] < .5 and fit['in'] and not fit['over'], (label, fit)
        # 배가 없으면 바다로 나가는 길이 없다: 항해 메뉴·바다에서 보기가 숨고, 불러도 선착장에 머문다.
        menu(page)
        expect(page.locator('#t-sail')).to_be_hidden()
        page.locator('#t-rest').click()
        expect(page.locator('#v-sea')).to_be_hidden()
        expect(page.locator('#v-dock')).to_be_visible()
        menu(page, False)
        page.evaluate("DokdoHeal.heal('sea')")
        assert page.evaluate('DokdoHeal.mode()') == 'dock'
        # ① 통발 내려놓기 → 차는 동안에는 낚시하기.
        page.wait_for_timeout(900)
        act.click()
        expect(act).to_have_text('낚시하기')
        expect(note).to_contain_text('통발 0/5')
        assert heal_state(page).get('sT', 0) > 0
        expect(page.locator('#g-say')).to_have_text('통발이 차는 동안 낚시를 해요')
        # ② 선착장에서도 낚시가 된다.
        page.wait_for_timeout(900)
        act.click()
        expect(page.locator('#deck')).to_be_visible()
        expect(page.locator('#d-body .cast')).to_be_enabled()
        assert page.locator('#trap-btn').count() == 0
        page.locator('#d-close').click()
        # ③ 한 마리씩 차오른다(첫 통발은 3분). 시간을 당겨 본다.
        page.evaluate("DokdoHeal.state().sT-=40000")
        expect(note).to_contain_text('통발 1/5')
        page.evaluate("DokdoHeal.state().sT-=180000")
        expect(act).to_have_text('통발 건지기')
        expect(note).to_contain_text('통발 5/5')
        before = heal_state(page)
        page.wait_for_timeout(900)
        act.click()
        expect(page.locator('#toast')).to_contain_text('통발에서')
        after = heal_state(page)
        assert after['c'] - before.get('c', 0) >= 10 and after['sN'] == 1 and after['sT'] > 0 and after['nb'] == 1, (before, after)
        # 대황이 뗏목 값에 못 미치면 다시 낚시하기(통발 값이 운에 따라 달라 대황을 정해 놓고 본다).
        page.evaluate("(()=>{const s=DokdoHeal.state();s.c=100;DokdoHeal.keep()})()")
        expect(act).to_have_text('낚시하기')
        # ④ 대황이 모이면 뗏목 만들기(12/06 결정: 레벨 조건 없음). 값은 shore.js의 RAFT 하나.
        raft = page.evaluate('DokdoHealShore.RAFT')
        page.evaluate("(()=>{const s=DokdoHeal.state();s.c=%d;s.hx=%d;DokdoHeal.keep()})()" % (raft['coin'] + 3, 60 * (raft['lv'] - 1) ** 2))
        expect(act).to_have_text('뗏목 만들기')
        page.wait_for_timeout(900)
        act.click()
        expect(page.locator('#toast')).to_contain_text('통나무 뗏목')
        got = heal_state(page)
        assert got['nb'] == 0 and got['sh'] == raft['stage'] and got['c'] == 3 and got['sT'] == 0, got
        expect(note).to_be_hidden()
        assert not page.evaluate("document.body.classList.contains('noboat')")
        # ⑤ 이제 원래 흐름: 배 타고 바다로 → 자동 항해.
        expect(act).to_have_text('배 타고 바다로')
        expect(page.locator('#g-say')).to_have_text('배에 올라 바다로 나가요')
        page.wait_for_timeout(900)
        act.click()
        expect(act).to_have_text('낚시하기')
        assert page.evaluate('DokdoHeal.mode()') is None
        at = page.evaluate('DokdoHeal.boat()')
        until(page, "(()=>{const q=DokdoHeal.boat();return Math.hypot(q.x-(%f),q.z-(%f))>3})()" % (at['x'], at['z']), timeout=20000)
        # 다시 들어와도 뗏목은 그대로이고 바다에서 시작하는 길이 열린다.
        page.reload()
        arrive(page)
        menu(page); page.locator('#t-rest').click()
        expect(page.locator('#v-sea')).to_be_visible()
        menu(page, False)
        expect(act).to_have_text('배 타고 바다로')
        assert heal_state(page)['sh'] == raft['stage']
        assert not errors, errors
        context.close()
    # 이전부터 기록이 있던 사람은 배를 가진 그대로다(nb 칸이 생기지 않는다).
    context = browser.new_context(viewport={'width': 390, 'height': 844}, newcomer=True)
    use_three(context)
    weather(context, 0)
    context.add_init_script("if(!localStorage.getItem('dokdo-heal'))localStorage.setItem('dokdo-heal',JSON.stringify({c:7,t:7,gift:1,tpN:2}))")
    page = context.new_page()
    page.goto(base + '/camp/')
    arrive(page)
    expect(page.locator('#act')).to_have_text('배 타고 바다로')
    expect(page.locator('#shore-note')).to_be_hidden()
    page.wait_for_timeout(900)
    page.locator('#act').click()
    expect(page.locator('#act')).to_have_text('낚시하기')
    old = heal_state(page)
    assert 'nb' not in old or old['nb'] == 0, old
    assert old['c'] >= 7 and old['tpN'] == 2, old
    context.close()
    print('ok newcomer: no boat, shore trap fills, raft, then the sea; old records keep the boat')

def faces(browser):
    """선장 얼굴: 배 색(hue)을 씨앗으로 늘 같은 얼굴, 씨앗이 다르면 다른 얼굴. 팔다리. 움직임 줄이기면 껑충 뛰지 않는다."""
    seen = {}
    for hue in ['0.12', '0.47']:
        context = browser.new_context(viewport={'width': 390, 'height': 844})
        use_three(context)
        weather(context, 0)
        context.add_init_script(f"localStorage.setItem('hue','{hue}');if(!localStorage.getItem('dokdo-heal'))localStorage.setItem('dokdo-heal',JSON.stringify({{gift:1,c:100}}))")
        page = context.new_page()
        page.goto(f'{base}/camp/')
        face = page.evaluate("JSON.stringify(DokdoHeal.three().boat.userData.who.userData.face)")
        assert face == page.evaluate("JSON.stringify(DokdoCaptain.face(+localStorage.getItem('hue')))")
        parts = page.evaluate("(()=>{const w=DokdoHeal.three().boat.userData.who;return {arms:!!(w.userData.armR&&w.userData.armL),kids:w.children.length}})()")
        assert parts['arms'] and parts['kids'] >= 9, parts
        page.reload()
        assert page.evaluate("JSON.stringify(DokdoHeal.three().boat.userData.who.userData.face)") == face, 'same face after reload'
        seen[hue] = face
        context.close()
    assert seen['0.12'] != seen['0.47'], seen
    # 함께 쓰는 모양: 두 선장의 얼굴 부품은 같은 geometry를 쓴다(배를 지울 때 버릴 것이 없음).
    context = browser.new_context(viewport={'width': 390, 'height': 844}, reduced_motion='reduce')
    use_three(context)
    weather(context, 0)
    page = context.new_page()
    page.goto(f'{base}/camp/')
    shared = page.evaluate("""(()=>{const T=DokdoHeal.three().T,a=new T.Group(),b=new T.Group();[a,b].forEach(g=>{g.add(new T.Mesh(new T.SphereGeometry(1),new T.MeshStandardMaterial()),new T.Mesh(new T.SphereGeometry(1),new T.MeshStandardMaterial()),new T.Mesh(new T.SphereGeometry(1),new T.MeshStandardMaterial()))});
      DokdoCaptain.dress(a,.3,T);DokdoCaptain.dress(b,.7,T);return a.userData.armR.children[0].geometry===b.userData.armR.children[0].geometry})()""")
    assert shared, 'arm geometry is shared'
    arrive(page)
    skip_guide(page)
    page.wait_for_timeout(2000)  # 페이지를 연 뒤 처음 1.8초의 몸짓(healing.js 원래 동작)이 끝난 다음에 잰다
    base_y = page.evaluate("DokdoWave.hop()")
    page.locator('#flagwave').click()
    until(page, "DokdoWave.arm()<-2", timeout=2000)  # 팔은 그대로 든다(흔들지는 않음). 2초면 내리므로 누른 바로 뒤에 본다(이슈 #101).
    for _ in range(8):
        page.wait_for_timeout(120)
        assert page.evaluate("DokdoWave.hop()") == base_y, 'reduced motion: no hop on wave'
    context.close()
    print('ok seeded faces stay the same, differ across seeds, arms raise, shared geometry, no hop with reduced motion')

def shout_fit(browser):
    """외침판 탭은 오른쪽 위 작은 탭: 위 단추·아래 단추·바위 안내판·내 배를 가리지 않고, 알림과도 겹치지 않는다(375×667, 844×390, 390×844)."""
    for w, h in [(375, 667), (844, 390), (390, 844)]:
        context = browser.new_context(viewport={'width': w, 'height': h})
        use_three(context)
        weather(context, 0)
        context.add_init_script(SHIFT)
        page = context.new_page()
        page.goto(f'{base}/camp/')
        arrive(page)
        page.locator('#flagwave').click()
        skip_guide(page)
        for i in range(3):
            page.locator('#flagwave').click()
        expect(page.locator('#sh-tab')).to_be_visible()
        expect(page.locator('#sh-pane')).to_be_hidden()
        expect(page.locator('#toast')).to_contain_text('태극기를 올렸어요', timeout=8000)  # 게양 알림(느린 기기에서는 이미 사라졌을 수 있어 글자로 확인)
        clear = page.evaluate("""(()=>{const T=document.querySelector('#toast'),wasH=T.hidden;T.hidden=false;/* 알림이 이미 사라졌어도 그 자리를 잰다 */const r=e=>(typeof e==='string'?document.querySelector(e):e).getBoundingClientRect(),p=r('#sh-tab'),off=(a,b)=>a.bottom<=b.top||b.bottom<=a.top||a.right<=b.left||b.right<=a.left,seen=s=>{const e=document.querySelector(s);return e&&e.offsetParent&&!e.hidden};
          const boat=document.querySelector('#tags .tag.me').getBoundingClientRect();
          return {top:['#top .back','#snd'].every(s=>off(p,r(s))),bottom:[...document.querySelectorAll('#dock button')].filter(e=>e.offsetParent).every(e=>off(p,e.getBoundingClientRect())),
            info:!seen('#info')||off(p,r('#info')),toast:off(p,r('#toast')),boat:off(p,boat),inside:p.left>=0&&p.right<=innerWidth&&p.top>=0,_:(T.hidden=wasH)}})()""")
        clear.pop('_', None)
        assert clear == {'top': True, 'bottom': True, 'info': True, 'toast': True, 'boat': True, 'inside': True}, (w, h, clear)
        shot = os.environ.get('SHOT_DIR')
        page.locator('#sh-tab').click()
        expect(page.locator('#sh-pane')).to_be_visible()
        pane = page.evaluate("""(()=>{const p=document.querySelector('#shout').getBoundingClientRect(),off=(a,b)=>a.bottom<=b.top||b.bottom<=a.top||a.right<=b.left||b.right<=a.left;return ['#top .back','#snd','#quick'].every(s=>off(p,document.querySelector(s).getBoundingClientRect()))})()""")
        assert pane, (w, h, 'open board leaves the buttons free')
        if shot:
            page.wait_for_timeout(400)
            page.screenshot(path=f'{shot}/pr3-board-{w}x{h}.png')
        page.locator('#sh-tab').click()
        menu(page)
        if h < 500:
            expect(page.locator('#shout')).to_be_hidden()  # 가로에서 메뉴를 열면 외침판은 숨는다
        else:
            clear = page.evaluate("(()=>{const p=document.querySelector('#shout').getBoundingClientRect(),d=document.querySelector('#dock').getBoundingClientRect();return p.bottom<=d.top})()")
            assert clear, (w, h, 'tab clear of the open menu')
        if shot:
            page.wait_for_timeout(600)
            page.screenshot(path=f'{shot}/pr3-menu-{w}x{h}.png')
        context.close()
    print('ok shout tab leaves the top and bottom buttons, info card, boat and toast free')

def hide(browser):
    """3호 ② 메뉴 숨기기: 단추는 늘 같은 자리, 숨긴 동안에도 배와 소리는 계속, 화면을 톡 치면 다시 나타남, 다음에 들어와도 기억."""
    for label, size in [('phone', {'width': 390, 'height': 844}), ('wide', {'width': 667, 'height': 375})]:
        context = browser.new_context(viewport=size, has_touch=True, is_mobile=True, device_scale_factor=2)
        use_three(context)
        weather(context, 0)
        page = context.new_page()
        page.goto(base + '/camp/')
        arrive(page)
        expect(page.locator('#hide-ui')).to_be_visible()
        skip_guide(page)
        # 배를 타고 바다로 나간다(자동 항해).
        expect(page.locator('#act')).to_have_text('배 타고 바다로')
        page.wait_for_timeout(900)
        page.locator('#act').click()
        expect(page.locator('#act')).to_have_text('낚시하기')
        b = page.locator('#hide-ui')
        expect(b).to_be_visible()
        expect(b).to_have_text('숨기기')
        expect(b).to_have_attribute('aria-pressed', 'false')
        before = b.bounding_box()
        assert before['height'] >= 44 and before['width'] >= 44, before
        assert page.evaluate("parseFloat(getComputedStyle(document.querySelector('#hide-ui')).fontSize)") >= 14
        # 위쪽의 홈·소리 단추와 겹치지 않는다.
        for sel in ['#top .back', '#snd']:
            o = page.locator(sel).bounding_box()
            assert before['x'] >= o['x'] + o['width'] or o['x'] >= before['x'] + before['width'], (label, sel, before, o)
        # 숨기면 판·이름표·글자가 모두 사라지고 단추만 같은 자리에 남는다.
        b.click()
        for sel in ['#top', '#dock', '#sub', '#tags', '#zoom', '#shout', '#toast', '#unscene']:
            expect(page.locator(sel)).to_be_hidden()
        expect(b).to_have_text('보이기')
        expect(b).to_have_attribute('aria-pressed', 'true')
        assert b.bounding_box() == before, (label, b.bounding_box(), before)
        expect(page.locator('#hide-tip')).to_have_text('화면을 톡 치면 다시 나와요')
        assert page.evaluate("localStorage.getItem('dokdo-heal-hide')") == '1'
        # 숨긴 동안에도 배는 계속 간다(자동 항해).
        at = page.evaluate('DokdoHeal.boat()')
        until(page, "(()=>{const q=DokdoHeal.boat();return Math.hypot(q.x-(%f),q.z-(%f))>3})()" % (at['x'], at['z']), timeout=20000)
        # 끌어서 둘러보는 것은 숨긴 채로 된다.
        w, h = size['width'], size['height']
        page.mouse.move(w * .5, h * .6); page.mouse.down(); page.mouse.move(w * .5 + 80, h * .6, steps=4); page.mouse.up()
        expect(b).to_have_text('보이기')
        # 화면을 한 번 톡 치면 다시 나타난다. 이때 배는 그쪽으로 가지 않는다(자동 항해 그대로).
        page.touchscreen.tap(w * .5, h * .7)
        expect(page.locator('#dock')).to_be_visible()
        expect(page.locator('#top')).to_be_visible()
        expect(b).to_have_text('숨기기')
        assert b.bounding_box() == before
        assert page.evaluate("localStorage.getItem('dokdo-heal-hide')") is None
        menu(page); page.locator('#t-sail').click()
        expect(page.locator('#auto')).to_have_attribute('aria-pressed', 'true')
        menu(page, False)
        # Esc로도 돌아온다.
        b.click(); expect(page.locator('#dock')).to_be_hidden()
        page.keyboard.press('Escape'); expect(page.locator('#dock')).to_be_visible()
        # 다음에 들어와도 숨긴 상태를 기억한다. 기록(dokdo-heal)은 그대로다.
        b.click()
        kept = heal_state(page)
        page.reload()
        arrive(page)
        expect(page.locator('#dock')).to_be_hidden()
        expect(page.locator('#hide-ui')).to_have_text('보이기')
        assert page.locator('#hide-ui').bounding_box() == before
        now = heal_state(page)
        assert all(now.get(k) == v for k, v in kept.items() if k in ('c', 't', 'own', 'on', 'pass', 'hx', 'kN', 'gd')), (kept, now)
        page.touchscreen.tap(w * .5, h * .7)
        expect(page.locator('#dock')).to_be_visible()
        # 3분 쉬기 화면에서는 그 화면의 단추만 둔다.
        menu(page); page.locator('#t-rest').click(); page.locator('#breath').click()
        expect(page.locator('#hide-ui')).to_be_hidden()
        page.locator('#r-end').click()
        expect(page.locator('#hide-ui')).to_be_visible()
        context.close()
    print('ok hide menu: same place, tap to return, remembered')

def direct(browser):
    """12/10 바로 들어가기: 입구 화면 없이 곧장 동도 선착장. 소리는 처음 누른 뒤에만 켠다."""
    context = browser.new_context(viewport={'width': 390, 'height': 844}, has_touch=True, is_mobile=True)
    use_three(context)
    weather(context, 0)
    context.add_init_script("window.__ac=0;['AudioContext','webkitAudioContext'].forEach(k=>{const A=window[k];if(A)window[k]=function(...a){window.__ac++;return new A(...a)}})")
    page = context.new_page()
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.goto(base + '/camp/')
    until(page, "!!window.DokdoHeal&&DokdoHeal.mode()==='dock'", timeout=15000)
    expect(page.locator('#enter')).to_be_hidden()
    expect(page.locator('#e-go')).to_be_hidden()
    expect(page.locator('#dock')).to_be_visible()
    expect(page.locator('#act')).to_have_text('배 타고 바다로')
    expect(page.locator('#v-dock')).to_have_attribute('aria-pressed', 'true')
    # 누르기 전에는 소리를 켜지 않는다.
    page.wait_for_timeout(1500)
    assert page.evaluate('window.__ac') == 0, 'no sound before the first press'
    # 처음 누르면(어디를 누르든) 그때 켠다. 한 번만 만든다.
    page.locator('#z-in').tap()
    until(page, 'window.__ac===1', timeout=3000)
    page.locator('#z-out').tap()
    page.wait_for_timeout(300)
    assert page.evaluate('window.__ac') == 1
    # 새로고침해도 다시 곧장 선착장이다.
    page.reload()
    until(page, "!!window.DokdoHeal&&DokdoHeal.mode()==='dock'", timeout=15000)
    expect(page.locator('#enter')).to_be_hidden()
    assert not errors, errors
    context.close()
    print('ok direct entry: no gate, straight to the dock, sound only after the first press')

def blocked(browser):
    context = browser.new_context()
    context.route(CDN, lambda r: r.abort())
    page = context.new_page()
    page.goto(f'{base}/camp/')
    expect(page.locator('#err')).to_be_visible()
    # 3D를 못 켜도 그날 처음 열면 독도를 지킨 날을 하루 센다(같은 날 다시 열어도 그대로).
    until(page, "(JSON.parse(localStorage.getItem('dokdo-heal')||'{}').kN||0)===1", timeout=5000)
    page.reload()
    expect(page.locator('#err')).to_be_visible()
    page.wait_for_timeout(500)
    assert heal_state(page)['kN'] == 1
    # 3D를 못 켜도 2D 그림은 본다(예전처럼 바로 뜬다). 3D 단추를 누르면 안내와 홈 길이 나온다. 설명서는 없다.
    expect(page.locator('#view')).to_be_visible()
    page.wait_for_load_state('load')
    expect(page.locator('#v-reward')).to_be_hidden()
    expect(page.locator('#v-3d')).to_have_text('3D로 독도 여행하기')
    assert page.locator('#guide').count() == 0
    page.locator('#v-go').click()
    expect(page.locator('#v-breath')).to_be_visible()
    page.locator('#v-stop').click()
    into3d(page)
    expect(page.locator('#err a.back')).to_be_visible()
    expect(page.locator('#err a.back')).to_be_focused()
    page.locator('#err a.back').click()
    page.wait_for_function("!location.pathname.includes('/camp')")
    context.close()
    print('ok three.js blocked path')

# 찌에서 (dx,dz)만큼 떨어진 자리가 화면 어디인지, 그 자리가 땅인지, 그 화면 자리에 무엇이 있는지.
AIM = """(()=>{const f=DokdoCast.float(),X=DokdoHeal.three(),v=new X.T.Vector3(f.x+(%d),0,f.z+(%d)),x=v.x,z=v.z;v.project(DokdoHeal.cam());
 const sx=(v.x+1)/2*innerWidth,sy=(1-v.y)/2*innerHeight,e=document.elementFromPoint(sx,sy);
 return{x,z,sx,sy,in:v.z<1&&sx>8&&sx<innerWidth-8&&sy>8&&sy<innerHeight-8,tag:e?e.tagName:'',land:!DokdoHeal.wet(x,z)}})()"""

def cast(browser):
    """12/10 낚시 띠와 찌: 던지면 큰 판이 아래 띠로 접혀 바다가 보이고, 찌가 바다에 뜬다. 입질에 !가 뜨고, 겨루기 막대도 띠 안에 있다. 기록은 그대로."""
    for size, where in [({'width': 390, 'height': 844}, 'dock'), ({'width': 667, 'height': 375}, 'sea')]:
        context = browser.new_context(viewport=size, has_touch=True, is_mobile=True)
        use_three(context)
        weather(context, 0)
        page = context.new_page()
        errors = []
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.goto(f'{base}/camp/')
        arrive(page, where)
        page.wait_for_timeout(1500)
        before = page.evaluate('Object.keys(localStorage).sort()')
        page.evaluate("DokdoHeal.openDeck('f')")
        view0 = page.evaluate("DokdoHeal.view()")
        mode0 = page.evaluate("DokdoHeal.mode()")
        expect(page.locator('#deck .tabs')).to_be_visible()
        expect(page.locator('#cast-row')).to_be_hidden()
        assert page.evaluate("DokdoCast.float()") in (None, {'on': False, 'x': 0, 'y': 0, 'z': 0, 'mark': False, 'land': False})
        # 입질은 7~13초 사이에 온다. 느린 컴퓨터에서 자리를 옮기는 동안 먼저 물지 않게, 이 검사에서는 늘 13초에 물게 한다.
        page.evaluate("(()=>{const t=window.setTimeout.bind(window);window.setTimeout=(f,d,...a)=>t(f,d>=7000&&d<=13000?13000:d,...a)})()")
        page.locator('#d-body .cast').click()
        # 띠: 화면 아래에 붙고, 탭·레벨·교환소 글은 보이지 않는다. 띠 위로 바다(캔버스)가 보인다.
        expect(page.locator('#deck')).to_have_class(re.compile(r'\bfishing\b'))
        expect(page.locator('#deck .tabs')).to_be_hidden()
        expect(page.locator('#deck .dhead')).to_be_hidden()
        expect(page.locator('#d-body .lvl')).to_be_hidden()
        expect(page.locator('#cast-say')).to_contain_text('찌를 보고 있어요')
        expect(page.locator('#d-body .cast')).to_have_text('찌를 보는 중…')
        box = page.evaluate("(()=>{const r=document.querySelector('#deck').getBoundingClientRect();return{top:r.top,bottom:r.bottom,h:r.height,H:innerHeight,W:innerWidth,l:r.left,r:r.right}})()")
        assert box['bottom'] <= box['H'] and box['top'] >= box['H'] * (0.72 if size['height'] > 500 else 0.4), box
        assert box['l'] >= 0 and box['r'] <= box['W'], box
        assert page.evaluate("document.elementFromPoint(innerWidth/2,innerHeight*.3).tagName") == 'CANVAS'
        assert page.evaluate("['#cast-say','#cast-wide','#cast-stop'].every(q=>parseFloat(getComputedStyle(document.querySelector(q)).fontSize)>=14)")
        assert page.evaluate("['#cast-wide','#cast-stop','#d-body .cast'].every(q=>document.querySelector(q).getBoundingClientRect().height>=44)")
        # 찌: 바다 위(땅이 아닌 곳)에 뜨고 아직 !는 없다.
        until(page, "(()=>{const f=DokdoCast.float();return f&&f.on&&!f.land&&!f.mark&&f.y<1.5})()", timeout=5000)
        # 낚시 시점: 선장 어깨 너머로 찌 쪽을 본다(찌가 화면 안, 띠 위에 보인다).
        assert page.evaluate("DokdoCast.state().shoulder")
        page.wait_for_timeout(1000)
        seen = page.evaluate(AIM % (0, 0))
        assert seen['in'] and seen['tag'] == 'CANVAS', seen
        assert page.evaluate("DokdoHeal.mode()") == mode0
        # 던질 자리 고르기: 기다리는 동안 바다를 톡 치면 배는 그대로 있고 찌가 그 자리로 옮겨 간다.
        spot = next((q for q in (page.evaluate(AIM % (dx, dz)) for dx, dz in [(7, 0), (-7, 0), (0, 7), (0, -7), (5, 5), (-5, -5)]) if q['in'] and q['tag'] == 'CANVAS' and not q['land']), None)
        assert spot, 'a nearby patch of sea is on screen'
        boat0 = page.evaluate("DokdoHeal.boat()")
        OFF = "(()=>{const f=DokdoCast.float(),b=DokdoHeal.boat();return[f.x-b.x,f.z-b.z]})()"
        off0 = page.evaluate(OFF)
        page.touchscreen.tap(spot['sx'], spot['sy'])
        if where == 'dock':
            until(page, "(()=>{const f=DokdoCast.float();return Math.hypot(f.x-(%f),f.z-(%f))<3})()" % (spot['x'], spot['z']), timeout=4000)
        else:  # 바다에서는 배가 움직이고 찌가 따라가므로, 배에서 본 찌 자리가 바뀌었는지를 본다
            until(page, "(()=>{const o=%s;return Math.hypot(o[0]-(%f),o[1]-(%f))>4})()" % (OFF, off0[0], off0[1]), timeout=4000)
        assert page.evaluate("DokdoCast.state().s") == 1 and page.evaluate("DokdoHeal.mode()") == mode0
        if where == 'dock':
            assert page.evaluate("DokdoHeal.boat()") == boat0
        # 입질(7~13초): 찌 위에 !가 뜨고 단추가 라임으로 바뀐다. 바로 누르면 겨루기 막대가 띠 안에 나온다.
        until(page, "DokdoCast.state().s===2&&DokdoCast.float().mark", timeout=16000)
        # 어떤 것이 무는지는 주사위다. 여기서는 가장 어려운 것(별 5개 혹돔)이 물게 해, 아래에서 줄이 끊어지는 길을 본다.
        page.evaluate("(()=>{const r=Math.random;Math.random=()=>.6;try{document.querySelector('#d-body .cast').click()}finally{Math.random=r}})()")
        expect(page.locator('#d-body .fbar')).to_be_visible()
        # 대물(별 4개부터)은 대물이라고 알린다: 막대에 금빛 테두리, 띠의 안내 글도 바뀐다.
        expect(page.locator('#d-body .fbar')).to_have_class(re.compile(r'\bbig\b'))
        expect(page.locator('#cast-say')).to_contain_text('대물이다! 별 5개')
        # 12/21 초등학생 21명이 한 마리도 못 낚았다: 입질에 연달아 누른 손은 빗나감으로 세지 않는다(공이 잠깐 멈춰 있다).
        page.evaluate("(()=>{for(let i=1;i<=4;i++)setTimeout(()=>{const b=document.querySelector('#d-body .cast');b.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}));b.click()},i*80)})()")
        page.wait_for_timeout(420)
        expect(page.locator('#fb-info')).to_have_text('맞힘 0 / 5 · 빗나감 0 / 3')
        expect(page.locator('#fb-info')).to_be_visible()
        expect(page.locator('#deck')).to_have_class(re.compile(r'\bfight\b'))
        expect(page.locator('#cast-row')).to_be_hidden()
        assert not page.evaluate("DokdoCast.float().mark")
        fit = page.evaluate("(()=>{const d=document.querySelector('#deck'),r=d.getBoundingClientRect();return{fits:d.scrollHeight<=d.clientHeight+1,top:r.top,bottom:r.bottom,H:innerHeight}})()")
        assert fit['fits'] and fit['bottom'] <= fit['H'] and fit['top'] >= fit['H'] * 0.35, fit
        # 겨루기가 끝나면(잡든 놓치든) 띠는 그대로 남아 한 번 더 던질 수 있다.
        for _ in range(60):
            if page.evaluate("DokdoCast.state().s") == 0:
                break
            page.evaluate("document.querySelector('#d-body .cast').click()")
            page.wait_for_timeout(250)
        assert page.evaluate("DokdoCast.state().s") == 0
        # 줄이 끊어지면 넓은 판에서 문제 하나를 낸다. 맞히면 튼튼한 줄(다음 낚시 한 번은 한 번 더 버틴다)이 되고, 대황은 그대로다.
        expect(page.locator('#fix-skip')).to_be_visible()
        expect(page.locator('#deck')).not_to_have_class(re.compile(r'\bfishing\b'))
        asked = page.locator('#d-body > p').nth(2).text_content()
        expect(page.locator('#d-body .opt').nth(FIX_ANSWER[asked])).to_be_visible()
        # 누르기 직전과 직후의 기록을 한 번에 읽는다. 바다에서는 배가 흘러가다 '선착장 발견 · 대황 +1'을 받을 수 있어,
        # 따로 읽으면 그 사이에 대황이 바뀐다(12/21 main의 webkit 검사가 이 때문에 한 번 떨어졌다).
        was, now = page.evaluate("i=>{const g=()=>JSON.parse(localStorage.getItem('dokdo-heal')||'{}'),a=g();document.querySelectorAll('#d-body .opt')[i].click();return[a,g()]}", FIX_ANSWER[asked])
        assert now['ln'] == 1 and now.get('c', 0) == was.get('c', 0), (was.get('c'), now.get('c'), now.get('ln'), now.get('seen'))
        expect(page.locator('#fix-skip')).to_have_count(0)
        expect(page.locator('#d-body > p').last).to_contain_text('정답! 튼튼한 줄로 고쳤어요.')
        page.locator('#fix-next').click()
        expect(page.locator('#deck')).to_have_class(re.compile(r'\bfishing\b'))
        expect(page.locator('#d-body .cast')).to_have_text('낚싯줄 던지기')
        expect(page.locator('#cast-say')).to_have_text('바다를 톡 치면 그 자리로 던져요')
        assert not page.evaluate("DokdoCast.float().on")
        # 판 펼치기: 넓은 판(탭·교환소)으로 돌아간다. 다시 던지면 또 접힌다.
        page.locator('#cast-wide').click()
        expect(page.locator('#deck .tabs')).to_be_visible()
        expect(page.locator('#cast-say')).to_have_count(0)
        page.locator('#d-body .cast').click()
        expect(page.locator('#deck .tabs')).to_be_hidden()
        until(page, "DokdoCast.float().on", timeout=3000)
        # 낚시 그만하기: 판이 닫히고 찌도 사라진다.
        page.locator('#cast-stop').click()
        expect(page.locator('#deck')).to_be_hidden()
        assert not page.evaluate("DokdoCast.float().on")
        assert not page.evaluate("document.body.classList.contains('casting')")
        # 보던 각도와 거리로 돌아간다.
        until(page, "(()=>{const v=DokdoHeal.view();return Math.abs(v.dist-(%f))<.5&&Math.abs(v.pitch-(%f))<.02})()" % (view0['dist'], view0['pitch']), timeout=4000)
        assert not page.evaluate("DokdoCast.state().shoulder")
        # 이 파일은 따로 저장하는 것이 없다(낚은 것은 원래대로 dokdo-heal에만 적힌다).
        assert page.evaluate('Object.keys(localStorage).sort()') == before
        assert not errors, errors
        context.close()
    print('ok fishing strip: the panel folds to the bottom, float on the water, ! on a bite, bar inside the strip')

def net(browser):
    """12/21 그물·낚싯대 강화·낚시 등급: 그물은 30분 뒤 가득, 늦을수록 빠져나가고 1시간이면 빈다. 문제를 3번 연속 맞히면 낚싯대가 한 단계 좋아진다."""
    def start(preset):
        context = browser.new_context(viewport={'width': 390, 'height': 844}, has_touch=True, is_mobile=True)
        # 기록을 미리 넣는다(다시 읽어도 한 번만). 시각은 화면의 시계로 센다.
        context.add_init_script("try{if(!sessionStorage.getItem('t-net')){sessionStorage.setItem('t-net','1');const p=%s;if(p.ago){p.ntAt=Date.now()-p.ago*60000;delete p.ago}localStorage.setItem('dokdo-heal',JSON.stringify(p))}}catch(e){}" % json.dumps(preset))
        use_three(context)
        weather(context, 0)
        page = context.new_page()
        errors = []
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.goto(f'{base}/camp/')
        arrive(page)
        page.evaluate("DokdoHeal.openDeck('f')")
        return context, page, errors
    base_state = {'gd': 1, 'gift': 1, 'c': 100, 't': 100, 'seen': []}
    # ① 처음: 등급은 새내기, 첫 그물은 3분. 던지면 기다리는 동안 단추가 잠긴다.
    context, page, errors = start(base_state)
    expect(page.locator('#rank-line')).to_contain_text('새내기 낚시꾼 · 지금까지 0마리 · 견습 낚시꾼까지 5마리')
    expect(page.locator('#net-btn')).to_have_text('그물 던지기')
    page.evaluate("document.querySelector('#net-btn').click()")
    assert heal_state(page)['ntAt'] > 0
    expect(page.locator('#net-btn')).to_be_disabled()
    expect(page.locator('#net-btn')).to_contain_text('그물 기다리는 중 ')
    assert page.evaluate("(()=>{const r=document.querySelector('#net-btn').getBoundingClientRect();return r.height>=44&&r.left>=0&&r.right<=innerWidth})()")
    # ② 낚싯대 강화: 세 번 연속 맞히면 한 단계. 대황은 그대로다.
    expect(page.locator('#rod-line')).to_contain_text('대나무 낚싯대')
    coins = heal_state(page).get('c', 0)
    page.evaluate("document.querySelector('#rod-up').click()")
    def answer(right):
        asked = page.locator('#d-body > p').nth(2).text_content()
        page.evaluate("i=>document.querySelectorAll('#d-body .opt')[i].click()", FIX_ANSWER[asked] if right else (FIX_ANSWER[asked] + 1) % 4)
    for k in (1, 2):
        answer(True)
        expect(page.locator('#d-body > p').last).to_contain_text('정답! 연속 %d / 3' % k)
        page.evaluate("document.querySelector('#up-next').click()")
    answer(True)
    expect(page.locator('#d-body > p').last).to_contain_text('3번 연속 성공 · 튼튼한 낚싯대로 좋아졌어요')
    h = heal_state(page)
    assert (h['ru'], h['rs'], h.get('c', 0)) == (1, 0, coins), h
    # 틀리면 연속 기록이 처음으로 돌아간다.
    page.evaluate("document.querySelector('#up-next').click()")
    answer(True)
    assert heal_state(page)['rs'] == 1
    page.evaluate("document.querySelector('#up-next').click()")
    answer(False)
    expect(page.locator('#d-body > p').last).to_contain_text('연속 기록이 처음으로 돌아갔어요')
    h = heal_state(page)
    assert (h['ru'], h['rs']) == (1, 0), h
    page.evaluate("document.querySelector('#up-end').click()")
    expect(page.locator('#rod-line')).to_contain_text('튼튼한 낚싯대 · 라임 칸이 10% 넓어요')
    expect(page.locator('#rod-line')).to_contain_text('지금 연속 0번')
    assert not errors, errors
    context.close()
    # ③ 그물: 31분이면 5마리 가득, 50분이면 2마리, 61분이면 구멍으로 다 빠져나갔다.
    for ago, n, label in [(31, 5, '그물 건지기 · 5마리'), (50, 2, '그물 건지기 · 2마리'), (61, 0, '빈 그물 걷기')]:
        context, page, errors = start({**base_state, 'ago': ago, 'ntN': 1})
        expect(page.locator('#net-btn')).to_have_text(label)
        expect(page.locator('#net-btn')).to_be_enabled()
        page.evaluate("document.querySelector('#net-btn').click()")
        h = heal_state(page)
        assert (h['ntAt'], h['ntN'], sum(h.get('fish', {}).values()), h['fT']) == (0, 2, n, n), (ago, h)
        expect(page.locator('#net-btn')).to_have_text('그물 던지기')
        expect(page.locator('#toast')).to_contain_text('그물에서 %d마리' % n if n else '구멍이 나서 다 빠져나갔어요')
        # 다섯 마리면 등급이 하나 오른다(견습 낚시꾼).
        expect(page.locator('#rank-line')).to_contain_text('견습 낚시꾼' if n >= 5 else '새내기 낚시꾼')
        assert not errors, errors
        context.close()
    print('ok net, rod upgrade, angler rank: full at 30 min, leaking after, empty at 60; three in a row lifts the rod; rank shows')

try:
    with sync_playwright() as pw:
        browser = getattr(pw, engine).launch(args=['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] if engine == 'chromium' else [])
        seal(browser)
        def look(label, options):
            context = browser.new_context(**{k: v for k, v in options.items() if k != 'default_browser_type'})
            use_three(context)
            weather(context, 0)
            walk(context, label)
            card(context, label)
            context.close()
        pc, phone = {'viewport': {'width': 1280, 'height': 800}}, {k: v for k, v in pw.devices['iPhone 13'].items() if k != 'default_browser_type'}
        # 서로 기대지 않는 묶음 셋. 두 번째 인자(1~3)를 주면 그 묶음만 돌아, 나란히 돌릴 수 있다. 주지 않으면 전부.
        parts = [
            [lambda: look('pc', pc), lambda: look('phone', phone), lambda: picture(browser, pc), lambda: picture(browser, phone), lambda: rain(browser)],
            [lambda: fun(browser), lambda: sizes(browser), lambda: board(browser), lambda: shore(browser), lambda: flagday(browser)],
            [lambda: faces(browser), lambda: shout_fit(browser), lambda: direct(browser), lambda: cast(browser), lambda: net(browser), lambda: hide(browser), lambda: member(browser), lambda: blocked(browser)],
        ]
        for step in (parts[int(part) - 1] if part else sum(parts, [])):
            step()
        browser.close()
    assert len(sealed) >= (3 if part else 8) and not strays, (len(sealed), strays)
    print('ok nothing left this machine for the operating servers')
finally:
    server.shutdown()
