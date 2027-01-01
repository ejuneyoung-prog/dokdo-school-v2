"""독도에서 살아남기를 실제 브라우저로 확인합니다: 시작하는 이야기, 나눠 주기, 내보내기, 크게 걸기, 밤, 돌아온 식구, 탈출, 등대와 SOS, 지도 조각, 끝, 이어 하기.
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

SEEN = "(()=>{const d=DokdoSurvival.test.deck(),c=document.querySelector('#scene').getBoundingClientRect(),q=document.querySelector('#play').getBoundingClientRect(),side=c.width<innerWidth-40;return side?q.left>=c.right-1&&d.top>=0&&d.bottom<=c.height:d.bottom<=d.free+2&&d.top+(d.bottom-d.top)*.45>=d.hud})()"


def setup(pg, js):
    """도전을 원하는 상태로 바꾸고 첫 화면에서 이어 간다. js는 s와 g(지금 도전)를 고치는 문장"""
    pg.evaluate(f"(()=>{{const s={S},g=s.run;{js};{T}.save=s}})()")
    tap(pg, '#start')
    pg.evaluate(f'{T}.settle()')


with sync_playwright() as pw:
    exe = os.environ.get('CHROMIUM_EXECUTABLE') if engine == 'chromium' else None
    b = getattr(pw, engine).launch(**({'executable_path': exe} if exe else {}), **({'args': ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist']} if engine == 'chromium' and os.environ.get('DOKDO_GL') else {}))
    strays, errs, asked = [], [], []
    # 이 화면은 site-config를 읽지 않지만, 나중에 읽게 되어도 운영 저장소·분석으로 나가지 않게 주소를 비운다.
    blank = re.sub(r"(apiUrl|gaId):'[^']*'", r"\1:''", (ROOT / 'assets/site-config.js').read_text(encoding='utf-8'))

    def guard(route):
        url = route.request.url
        if url.startswith(base + '/') or url.startswith(('data:', 'blob:')):
            asked.append(url)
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
    pg.goto(base + '/survival.html?3d=0')  # 규칙과 화면 흐름은 그림 배경으로 본다. 움직이는 3D 배경은 맨 아래에서 따로 본다.
    check('the title fits the phone', until(pg, "!document.getElementById('title').hidden") and pg.evaluate('document.documentElement.scrollWidth<=innerWidth'))
    check('the start button is on the first screen', pg.evaluate("(()=>{const r=document.getElementById('start').getBoundingClientRect();return r.top>0&&r.bottom<=innerHeight})()"))
    check('just looking saves nothing', pg.evaluate("localStorage.getItem('dokdo-survival-v2')") is None)
    shot(pg, 's01-title')
    # 시작하는 이야기
    tap(pg, '#start')
    check('the first try opens with the story, without a skip button', pg.evaluate("!document.getElementById('tale').hidden&&document.getElementById('tale-skip').hidden") and '배를 타고' in pg.inner_text('#tale-text'))
    for n in range(5):
        if n == 1:
            shot(pg, 's02-storm')
            check('the storm is heard and seen in the story', until(pg, f'{T}.feel().wetness>.6&&{T}.feel().storm>.6'))
        tap(pg, '#tale-next', wait=620)
    check('the story ends on the shore, and food is short', pg.evaluate(f"!document.getElementById('play').hidden&&{S}.run.day===1&&{S}.run.meal<8") and pg.evaluate(FIT))
    shot(pg, 's03-day')
    # 나눠 주기
    check('everyone is fed by default while food lasts', pg.evaluate("document.querySelectorAll('#choices .v-who.on').length===4") and '4개' in pg.inner_text('#c-night'))
    pg.wait_for_timeout(450)
    for k in ('dad', 'mom', 'dog'):
        pg.click('[data-who=%s]' % k)
        pg.wait_for_timeout(120)
    check('saving food is a quick tap on each face', pg.evaluate("document.querySelectorAll('#choices .v-who.on').length===1") and '1개' in pg.inner_text('#c-night'))
    tap(pg, '[data-who=dad]')
    tap(pg, '[data-who=dog]')
    # 내보내기
    tap(pg, '#c-send')
    check('a grown-up is already chosen and the cards show real odds', pg.evaluate("document.querySelectorAll('[data-place]:not(:disabled)').length>=2&&document.querySelectorAll('[data-go-who].on').length===1&&/빈손 \\d+%/.test(document.getElementById('sheet').textContent)"))
    shot(pg, 's04-send')
    # 둘이 함께(1/2)
    tap(pg, '[data-go-who=me]')
    check('Sol may come along with a grown-up, but only to the near shore', pg.evaluate("document.querySelectorAll('[data-go-who].on').length===2&&!document.querySelector('[data-place=shore]').disabled&&document.querySelector('[data-place=far]').disabled&&document.querySelector('[data-place=light]').disabled") and '아빠와 솔이' in pg.inner_text('#s-list'))
    tap(pg, '[data-go-who=mom]')
    check('pressing another face swaps the companion, and being left alone is warned about', pg.evaluate("document.querySelector('[data-go-who=mom]').classList.contains('on')&&!document.querySelector('[data-go-who=me]').classList.contains('on')") and '솔이뿐이라' in pg.inner_text('#s-list'))
    shot(pg, 's04b-pair')
    tap(pg, '[data-place=far]')
    check('two lunches are packed for the pair', pg.evaluate("document.querySelectorAll('#choices .v-who.on').length<=2&&/아빠와 엄마/.test(document.getElementById('c-send').textContent)") and pg.evaluate(FIT), pg.inner_text('#choices'))
    tap(pg, '#c-send')
    tap(pg, '[data-go-who=mom]')
    tap(pg, '[data-go-who=dad]')
    check('with nobody chosen no place can be picked', pg.evaluate("document.querySelectorAll('[data-place]:not(:disabled)').length===0"))
    tap(pg, '[data-go-who=dog]')
    tap(pg, '[data-place=far]')
    check('whoever leaves does not take our food', pg.evaluate("!document.getElementById('sheet').open&&document.querySelector('#choices [data-who=dog]').disabled&&!document.querySelector('#choices [data-who=dog]').classList.contains('on')&&/탐험 준비/.test(document.querySelector('#choices [data-who=dog]').textContent)"))
    # 탐험을 그만두면 빠졌던 도시락이 돌아온다(1/2)
    tap(pg, '#c-send')
    tap(pg, '#s-list >> text=탐험 보내지 않기')
    check('calling the trip off gives the lunch back', pg.evaluate("document.querySelector('[data-who=dog]').classList.contains('on')&&document.getElementById('c-send').textContent==='🔦 탐험 보내기'"))
    tap(pg, '#c-send')
    tap(pg, '[data-go-who=dad]')
    tap(pg, '[data-go-who=dog]')
    tap(pg, '[data-place=far]')
    tap(pg, '#c-night')
    check('night falls, the dog is out and no longer in the picture', pg.evaluate(f"{S}.run.phase==='night'&&{S}.run.out.who==='dog'&&!DokdoSurvival.homes({S}.run).includes('dog')"))
    check('the two choices show what they give and what they cost', pg.evaluate("document.querySelectorAll('[data-ev]').length===2&&/성공 \\d+%[\\s\\S]*실패하면/.test(document.querySelector('[data-ev=a]').textContent)") and pg.evaluate(FIT))
    shot(pg, 's05-night')
    # 숨죽이는 시간: 누른 뒤 결과가 바로 나오지 않는다
    t = pg.evaluate('performance.now()')
    tap(pg, '[data-ev=a]')
    check('the result does not come at once', pg.evaluate(f"{T}.rolling()&&document.querySelectorAll('.v-roll u').length===20&&document.querySelectorAll('#choices button').length===0"))
    shot(pg, 's06-hold')
    check('the light stops on the side that really happened', until(pg, "!!document.querySelector('.v-roll .end')", 9000) and pg.evaluate("document.querySelector('.v-roll .end').classList.contains('on')===(document.querySelector('.v-hold').textContent==='성공!')"))
    check('then the result is told', until(pg, f"!{T}.rolling()&&{S}.run.phase==='dawn'&&document.querySelectorAll('#choices button').length===1") and pg.evaluate('performance.now()') - t > 2500)
    pg.evaluate(f'{T}.fast(.15)')
    # 저장: 다시 열어도 결과를 바꿀 수 없다
    before = pg.evaluate(f'JSON.stringify({S}.run)')
    pg.reload()
    until(pg, "!document.getElementById('title').hidden")
    check('a reload changes nothing', pg.evaluate(f'JSON.stringify({S}.run)') == before and '이어서' in pg.inner_text('#start'))
    tap(pg, '#start')
    tap(pg, '#choices button')
    check('the night passes in silence', until(pg, f'{T}.quiet()'))
    check('morning comes by itself', until(pg, f"!{T}.quiet()&&{S}.run.day===2&&{S}.run.phase==='day'", 12000))
    # 비, 바람
    setup(pg, "g.phase='night';g.ev='surge';g.sky='storm';g.who='dad';g.out=null;g.parts=['log']")
    check('a stormy night shakes and rains', until(pg, f'{T}.feel().storm>.7&&{T}.feel().wetness>.7'))
    shot(pg, 's07-storm')
    setup(pg, "g.phase='night';g.sky='calm'")
    check('a calm night is still', until(pg, f'{T}.feel().storm<.15&&{T}.feel().wetness<.15'))
    # 돌아온 식구
    pg.evaluate(f'{T}.fast(.15)')
    setup(pg, "g.phase='dawn';g.day=3;g.hp={dad:3,mom:3,me:3,dog:3};g.out={who:'mom',place:'far',left:1,back:4,p:0}")
    tap(pg, '#choices button')
    check('the one who left comes home and says what happened', until(pg, f"!{T}.quiet()&&{S}.run.phase==='day'&&!{S}.run.out&&/엄마가/.test(document.getElementById('story').textContent)", 12000), pg.inner_text('#story'))
    # 병과 돌보기, 급한 밤(1/1 교수님: "긴장감도 없고 병도 없고")
    setup(pg, "g.phase='day';g.day=5;g.sick={mom:1};g.med=1;g.care=null;g.hp={dad:3,mom:2,me:3,dog:3};g.out=null;g.meal=6;g.ev=''")
    check('a sick one shows, and can be cared for', pg.evaluate("!!document.querySelector('[data-who=mom] .v-ill')&&!!document.querySelector('[data-care]')") and pg.evaluate(FIT))
    tap(pg, '[data-care]')
    check('medicine and nursing say what they do', '꼭 나아요' in pg.inner_text('#s-list') and '60%' in pg.inner_text('#s-list'))
    shot(pg, 's07b-care')
    tap(pg, '[data-cure=med]')
    check('the medicine is used once', pg.evaluate(f"{S}.run.med===0&&{S}.run.care.who==='mom'&&!document.querySelector('[data-care]')"))
    setup(pg, "g.phase='night';g.ev='crate';g.used=['crate'];g.sick={};g.care=null")
    check('the family stays in view: the choices take at most half of the phone', pg.evaluate("document.getElementById('panel').offsetHeight<=innerHeight*.5"), str(pg.evaluate("[document.getElementById('panel').offsetHeight,innerHeight]")))
    check('an urgent night runs down a bar', until(pg, "(()=>{const u=document.querySelector('.v-hurry u');return !!u&&parseFloat(u.style.width)<97})()"))
    check('hesitating lets it pass', until(pg, f"{S}.run.phase==='dawn'&&/지나가 버렸어요/.test(document.getElementById('story').textContent)", 26000))
    # 수수께끼의 도움(1/1): 뒤처진 아침에는 젖은 자국과 함께 재료가 놓여 있다.
    setup(pg, "g.phase='dawn';g.day=4;g.parts=[];g.lamp=0;g.gift=0;g.out=null;g.rest='';g.sick={};g.care=null")
    tap(pg, '#choices button')
    check('a morning with nothing ready: someone left a part and wet tracks', until(pg, f"!{T}.quiet()&&{S}.run.phase==='day'&&{S}.run.day===5&&{S}.run.parts.length===1&&{S}.run.gift===1&&/젖은 자국/.test(document.getElementById('story').textContent)", 15000), pg.inner_text('#story'))
    check('the gift morning fits the phone', pg.evaluate(FIT))
    shot(pg, 's08-helper')
    # 라디오 퀴즈
    for right in (False, True):
        setup(pg, "g.quiz=1;g.luck=0;g.phase='night';g.ev='horn';g.used=['horn'];g.who='dad'")
        until(pg, '!!window.DokdoCourseData')
        tap(pg, '#choices [data-radio]')
        until(pg, "document.querySelectorAll('.v-choice').length>=2")
        q = pg.inner_text('#a-q')
        i = pg.evaluate("q=>{const B=[...document.querySelectorAll('.v-choice')],o=DokdoCourseData.questions.find(x=>x.ko.q===q&&B.every(b=>x.ko.choices.includes(b.textContent)));return B.findIndex(b=>b.textContent===o.ko.choices[o.answer])}", q)
        n = pg.evaluate("document.querySelectorAll('.v-choice').length")
        tap(pg, '.v-choice', i if right else (i + 1) % n)
        check(f'the answer ({right}) is explained with its source', pg.evaluate("!document.getElementById('a-after').hidden&&!!document.querySelector('#a-src a[href^=https]')"))
        tap(pg, '#a-next button')
        check(f'the odds ({right}) rise only for a right answer', f'성공 {60 if right else 40}%' in pg.inner_text('[data-ev=a]'), pg.inner_text('[data-ev=a]'))
    # 뗏목으로 탈출
    setup(pg, "g.phase='day';g.day=4;g.out={who:'dog',place:'far',left:3,back:6,p:0};g.parts=['log','rope','sail'];g.meal=6")
    check('nobody is left behind', pg.evaluate("!document.querySelector('[data-go]')") and '없이는 떠날 수 없어요' in pg.inner_text('#story'))
    # 설명은 접혀 있다가 누르면 펼쳐진다(1/1)
    setup(pg, "g.phase='day';g.day=3;g.parts=[];g.sick={};g.care=null;g.hp={dad:4,mom:3,me:2,dog:2};g.meal=8;g.sky='calm';g.out={who:'dad',place:'far',left:1,back:4,p:0}")
    check('by day one line stays and the rest is folded', pg.evaluate("document.querySelectorAll('#story p').length>2&&[...document.querySelectorAll('#story p')].filter(x=>x.offsetHeight).length===1"), pg.inner_text('#story'))
    h0 = pg.evaluate("document.getElementById('panel').offsetHeight")
    check('the folded card leaves the phone to the family', h0 <= 844 * .36, str(h0))
    tap(pg, '#more')
    check('a press unfolds every line, another folds them', pg.evaluate("[...document.querySelectorAll('#story p')].every(x=>x.offsetHeight)&&document.getElementById('more').getAttribute('aria-expanded')==='true'"))
    shot(pg, 's08b-open')
    tap(pg, '#more')
    check('folded again', pg.evaluate("document.getElementById('panel').offsetHeight") == h0)
    setup(pg, "g.out=null;g.ready=60;g.parts=['log','rope','sail','oar','map'];g.hp={dad:3,mom:3,me:3,dog:3};g.rng=7")
    check('the escape button shows its chance and its price', '성공 95%' in pg.inner_text('[data-go]') and '실패하면' in pg.inner_text('[data-go]') and pg.evaluate(FIT))
    shot(pg, 's08-go')
    tap(pg, '[data-go]')
    check('the raft leaves the shore', until(pg, f'{T}.feel().sea>.8'))
    check('the sea decides', until(pg, f"!document.getElementById('end').hidden||{S}.run.phase==='dawn'", 20000))
    pg.evaluate(f"(()=>{{const s={S};if(s.run.end!=='saved'){{s.run=null;s.wins=1;s.fast=4;s.stars=3}}{T}.save=s}})()")
    # 등대 길과 SOS
    tap(pg, '#start')
    if pg.evaluate("!document.getElementById('end').hidden"):
        tap(pg, '#again')
    check('the story can be skipped the second time', pg.evaluate("!document.getElementById('tale-skip').hidden"))
    tap(pg, '#tale-skip')
    setup(pg, "g.parts=['log'];g.lamp=1;g.meal=6;g.day=3")
    tap(pg, '#c-send')
    tap(pg, '[data-go-who=mom]')
    check('after landing on Seodo, water from Mulgol replaces the near shore', pg.evaluate("!!document.querySelector('[data-place=spring]:not(:disabled)')&&!document.querySelector('[data-place=shore]')&&/발전기 고치기/.test(document.querySelector('[data-place=light]').textContent)"))
    shot(pg, 's09-road')
    tap(pg, '[data-place=light]')
    setup(pg, "g.lamp=4;g.out=null;g.phase='day'")
    tap(pg, '[data-sos]')
    check('the signal screen leaves the lighthouse in sight', pg.evaluate("!document.getElementById('sos').hidden&&document.getElementById('panel').hidden"))
    for x in 'sssL':
        pg.wait_for_timeout(420 if x == 's' and pg.evaluate("document.querySelectorAll('#o-dots .on').length") == 0 else 60)
        pg.click('#o-long' if x == 'L' else '#o-short')
    pg.click('#o-short')
    check('a slip repeats only that group', pg.evaluate("document.querySelectorAll('#o-dots .on').length") == 3 and '이 묶음만' in pg.inner_text('#o-text'))
    shot(pg, 's10-sos')
    for x in 'LLLsss':
        pg.click('#o-long' if x == 'L' else '#o-short')
    check('three short, three long, three short brings the ship', until(pg, "!document.getElementById('end').hidden", 12000) and '구조 성공' in pg.inner_text('#e-title') and '★' in pg.inner_text('#e-stars'))
    pg.wait_for_timeout(900)
    shot(pg, 's11-saved')
    # 지도
    check('an escape always brings a map piece', pg.evaluate(f'{S}.map.length>0&&{S}.run.found.length>0'))
    tap(pg, '#e-map')
    check('only found pieces are shown', pg.evaluate(f"document.querySelectorAll('#m-box div.on').length==={S}.map.length&&document.getElementById('m-go').hidden"))
    shot(pg, 's12-map')
    tap(pg, '#m-close')
    pg.evaluate(f"(()=>{{const s={S};s.map=[0,1,2,3,4,5];{T}.save=s}})()")
    tap(pg, '#t-map')
    check('six pieces finish the map, its names and the way to the World', pg.evaluate("document.querySelectorAll('#m-box div.on').length===6&&document.querySelectorAll('#m-box span').length>10&&!document.getElementById('m-go').hidden"))
    shot(pg, 's13-full')
    tap(pg, '#m-close')
    # 지지 않고 끝나는 끝
    tap(pg, '#start')
    tap(pg, '#again')
    tap(pg, '#tale-skip')
    setup(pg, "g.day=10;g.phase='dawn'")
    tap(pg, '#choices button')
    check('the typhoon ends the run, and everyone is found', until(pg, "!document.getElementById('end').hidden", 12000) and '모두 무사하지만' in pg.inner_text('#e-text'), pg.inner_text('#e-text'))
    shot(pg, 's14-typhoon')
    pg.goto(base + '/games.html')
    check('the playground card shows my record', until(pg, "!!document.getElementById('survival-growth')&&!document.getElementById('survival-growth').hidden") and '탈출' in pg.evaluate("document.getElementById('survival-growth-text').textContent"))
    for name, w, h in (('wide', 1280, 720), ('low', 844, 390), ('small', 320, 568), ('tablet', 820, 1180)):
        w1 = context(viewport={'width': w, 'height': h}).new_page()
        w1.on('pageerror', lambda e, n=name: errs.append(n + ': ' + str(e)))
        w1.goto(base + '/survival.html?3d=0')
        until(w1, "!document.getElementById('title').hidden")
        tap(w1, '#start')
        for _ in range(5):
            tap(w1, '#tale-next', wait=620)
        setup(w1, "g.parts=['log','rope','sail'];g.day=4;g.meal=3;g.hp={dad:3,mom:1,me:4,dog:2}")
        w1.wait_for_timeout(300)
        check(f'{name}: day fits', w1.evaluate(FIT), str(w1.evaluate("[...document.querySelectorAll('#choices button')].map(b=>{const r=b.getBoundingClientRect();return [r.left|0,r.top|0,r.right|0,r.bottom|0]})")))
        check(f'{name}: the camp is not covered by day', w1.evaluate(SEEN), w1.evaluate(f"JSON.stringify({T}.deck())"))
        setup(w1, "g.phase='night';g.ev='surge';g.used=['surge'];g.who='dad';g.sky='storm'")
        w1.wait_for_timeout(300)
        check(f'{name}: night fits', w1.evaluate(FIT))
        check(f'{name}: the camp is not covered at night', w1.evaluate(SEEN), w1.evaluate(f"JSON.stringify({T}.deck())"))
        check(f'{name}: the background music runs after the first press', until(w1, f"{T}.music()&&{T}.music().state==='running'&&{T}.music().notes>0"))
    # 움직이는 3D 배경(1/1): 켤 수 있는 브라우저에서는 월드의 선착장 장면이 보이고, 켤 수 없으면 그림 그대로다.
    check('with 3d off, the 3d files are not asked for', not [u for u in asked if 'three' in u or 'survival3d' in u or 'world' in u], str(asked[:3]))
    d3 = context(viewport={'width': 390, 'height': 844}).new_page()
    d3.on('pageerror', lambda e: errs.append('3d: ' + str(e)))
    d3.goto(base + '/survival.html?3d=1')
    check('3d: the page shows at once, before the 3d files arrive', until(d3, "!document.getElementById('title').hidden"))
    check('3d: loading finishes one way or the other', until(d3, f"{T}.three().tried", 30000))
    if d3.evaluate(f"{T}.three().on"):
        check('3d: the pier scene becomes ready', until(d3, f"{T}.three().ready", 30000), d3.evaluate(f"JSON.stringify({T}.three())"))
        check('3d: the moving canvas is shown', until(d3, "!document.getElementById('scene3d').hidden"))
        tap(d3, '#start')
        for _ in range(5):
            tap(d3, '#tale-next', wait=620)
        setup(d3, "g.parts=['log','rope','sail'];g.day=4;g.meal=3;g.lamp=4;g.hp={dad:3,mom:1,me:4,dog:2}")
        d3.wait_for_timeout(600)
        check('3d: the day screen fits', d3.evaluate(FIT))
        check('3d: the scene is drawn live', d3.evaluate(f"{T}.deck().live===1"), d3.evaluate(f"JSON.stringify({T}.deck())"))
        px = d3.evaluate(f"{T}.three().px")
        check('3d: the picture is not blank', bool(px) and sum(px[:3]) > 12, str(px))
        # 손으로 돌려 보고 당겨 보기: 장면 한가운데(단추가 없는 곳)를 끌고, 휠을 굴린다.
        box = d3.evaluate(f"(()=>{{const k={T}.deck();return [innerWidth/2,(k.top+k.bottom)/2]}})()")
        d3.mouse.move(box[0], box[1]); d3.mouse.down(); d3.mouse.move(box[0] - 90, box[1] + 10, steps=6)
        check('3d: dragging turns the view', abs(d3.evaluate(f"{T}.three().orbit.yaw")) > .3, str(d3.evaluate(f"{T}.three().orbit")))
        d3.mouse.up()
        d3.mouse.wheel(0, -240)
        check('3d: the wheel brings the camp closer', d3.evaluate(f"{T}.three().orbit.zoom") < .95, str(d3.evaluate(f"{T}.three().orbit")))
        check('3d: turning does not press anything or move the page', d3.evaluate(FIT) and d3.evaluate("scrollY===0&&!document.getElementById('play').hidden"))
        shot(d3, 's15-3d-turned')
        # 느린 기기에서는 장면 시간이 천천히 가므로 넉넉히 기다린다.
        check('3d: the view comes back by itself', until(d3, f"Math.abs({T}.three().orbit.yaw)<.05", 30000), str(d3.evaluate(f"{T}.three().orbit")))
        setup(d3, "g.phase='night';g.ev='surge';g.used=['surge'];g.who='dad';g.sky='storm'")
        d3.wait_for_timeout(600)
        check('3d: the night screen fits', d3.evaluate(FIT))
        shot(d3, 's15-3d-night')
        print('note: 3d background ran in this browser')
    else:
        check('3d: without WebGL the picture version is shown', d3.evaluate("document.getElementById('scene3d').hidden") and not d3.evaluate(f"{T}.three().ready"))
        print('note: this browser could not start WebGL, so only the picture fallback was checked')
    check('no page errors', not errs, str(errs[:3]))
    check('nothing is asked from outside', not strays, str(strays[:3]))
    b.close()

server.shutdown()
if failed:
    print('FAILED:', failed)
    sys.exit(1)
print('ok survival: story, rations, send, gamble, night, return, radio, raft, lighthouse, map, endings')
