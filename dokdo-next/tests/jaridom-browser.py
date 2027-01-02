"""자리돔 대행진을 실제 브라우저로 확인합니다: 시작, 누른 쪽으로 헤엄치기, 먹고 커지기, 부딪힌 뒤 문제로 이어 가기, 기록.
usage: python tests/jaridom-browser.py [chromium|webkit|firefox]"""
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


G = 'DokdoJari.test.game'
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
    pg.goto(base + '/jaridom.html')
    check('the title shows and fits the phone', until(pg, "!document.getElementById('title').hidden") and pg.evaluate("document.documentElement.scrollWidth<=innerWidth"))
    check('the question bank is not fetched on the first screen', not any('course-data' in u for u in asked))
    r = pg.evaluate("(()=>{const b=document.getElementById('start').getBoundingClientRect();return [b.top,b.bottom,innerHeight]})()")
    check('the start button is on the first screen', r[0] > 0 and r[1] <= r[2], str(r))
    shot(pg, '1-title')
    tap(pg, '#start')
    check('the game starts with one fish', until(pg, f"{G}&&{G}.state==='play'") and pg.evaluate(f'{G}.me.n') <= 3)
    # 다른 떼·쓰레기를 치우고, 누른 쪽으로 가는지만 본다
    pg.evaluate(f'{G}.junk.length=0;{G}.rivals.forEach(r=>r.wait=999)')
    x0 = pg.evaluate(f'{G}.me.x')
    pg.mouse.move(340, 420)
    pg.mouse.down()
    pg.wait_for_timeout(900)
    x1 = pg.evaluate(f'{G}.me.x')
    check('it swims toward the finger', x1 > x0 + 50, f'{x0:.0f} -> {x1:.0f}')
    pg.mouse.up()
    n0 = pg.evaluate(f'{G}.me.n')
    pg.evaluate(f"""(()=>{{const g={G},m=g.me;for(let i=0;i<12;i++)g.food.push({{x:m.x+Math.cos(m.a)*(30+i*12),y:m.y+Math.sin(m.a)*(30+i*12),ph:0,kind:1,big:false}})}})()""")
    check('eating plankton adds fish', until(pg, f'{G}.me.n>={n0}+8', 4000), str(pg.evaluate(f'{G}.me.n')))
    check('the counter matches', until(pg, f"Number(document.getElementById('h-count').textContent)==={G}.me.n", 2000))
    n0 = pg.evaluate(f'{G}.me.n')
    pg.evaluate(f"(()=>{{const g={G},m=g.me;g.shrimp[0]={{x:m.x,y:m.y,a:0,ph:0}}}})()")
    check('a Dokdo shrimp adds five', until(pg, f'{G}.me.n>={n0}+5', 2000))
    # 큰 떼 그림
    pg.evaluate(f"""(()=>{{const g={G};DokdoJari.grow(g,68);DokdoJari.test.events();for(let i=0;i<400;i++){{g.junk.length=0;g.rivals.forEach(r=>r.wait=999);g.me.inv=1;DokdoJari.step(g,1/60,{{want:Math.sin(i/45)*1.4}})}}g.me.inv=0;g.events.length=0}})()""")
    pg.wait_for_timeout(400)
    check('reaching the goal opens the next sea', pg.evaluate(f'{G}.sea') >= 1 and '바다' in pg.evaluate("document.getElementById('banner-big').textContent"))
    shot(pg, '2-shoal')
    n0 = pg.evaluate(f'{G}.me.n')
    pg.keyboard.down('Space')
    ok = until(pg, f'{G}.me.n<{n0}', 3000)
    pg.keyboard.up('Space')
    check('a sprint costs fish', ok)
    pg.evaluate("DokdoJari.test.pause(true)")
    check('pause shows its panel', pg.evaluate("!document.getElementById('pause-panel').hidden"))
    t0 = pg.evaluate(f'{G}.t')
    pg.wait_for_timeout(400)
    check('time stops while paused', pg.evaluate(f'{G}.t') == t0)
    tap(pg, '#resume')
    check('the question bank has arrived', until(pg, '!!DokdoJari.test.data', 15000))
    # 부딪힘 → 문제 → 정답이면 절반으로 이어 간다
    n0 = pg.evaluate(f'{G}.me.n')
    # 큰 물고기에게 물린 직후에는 잠깐 부딪히지 않으므로, 큰 물고기를 치우고 부딪힐 때까지 그물을 놓는다.
    # 게임은 굴 둘레의 쓰레기를 밖으로 밀어내므로(2027-01-02 CI에서 그물이 밀려나 실패) 굴도 치운다
    net = f"(()=>{{const g={G},m=g.me;if(g.state==='play'){{g.hunters.length=0;g.caves.length=0;m.inv=0;g.junk.push({{x:m.x,y:m.y,k:'net',r:30,vx:0,vy:0,ph:0}})}}return !document.getElementById('ask').hidden}})()"
    check('a crash asks a question', until(pg, net, 4000))
    shot(pg, '3-question')
    n0 = pg.evaluate(f'{G}.me.n')
    q = pg.evaluate("document.getElementById('ask-q').textContent")
    right = pg.evaluate("""(()=>{const q=DokdoJari.test.data.questions.find(q=>q.ko.q===document.getElementById('ask-q').textContent);const t=q.ko.choices[q.answer];return [...document.querySelectorAll('.j-choice')].findIndex(b=>b.textContent===t)})()""")
    tap(pg, '.j-choice', right)
    check('the answer shows its reason and source', pg.evaluate("document.getElementById('ask-explain').textContent.length>5&&!!document.querySelector('#ask-src a')"), q)
    shot(pg, '4-answer')
    tap(pg, '#ask-next')
    check('a right answer keeps half', until(pg, f"{G}.state==='play'", 2000) and pg.evaluate(f'{G}.me.n') in range(max(75, (n0 + 1) // 2), max(75, (n0 + 1) // 2) + 8), f"{n0} -> {pg.evaluate(f'{G}.me.n')}")
    # 틀리면 끝나고 기록이 남는다
    pg.evaluate(f"(()=>{{const g={G},m=g.me;m.inv=0;g.junk.push({{x:m.x,y:m.y,k:'bag',r:17,vx:0,vy:0,ph:0}})}})()")
    until(pg, "!document.getElementById('ask').hidden", 4000)
    q2 = pg.evaluate("document.getElementById('ask-q').textContent")
    check('the second question is a new one', q2 != q)
    wrong = pg.evaluate("""(()=>{const q=DokdoJari.test.data.questions.find(q=>q.ko.q===document.getElementById('ask-q').textContent);const t=q.ko.choices[q.answer];return [...document.querySelectorAll('.j-choice')].findIndex(b=>b.textContent!==t)})()""")
    tap(pg, '.j-choice', wrong)
    tap(pg, '#ask-next')
    check('a wrong answer ends the run', until(pg, "!document.getElementById('result').hidden", 2000))
    peak = pg.evaluate(f'{G}.peak')
    check('the result shows the biggest shoal', pg.evaluate("document.getElementById('r-count').textContent") == f'{peak}마리')
    shot(pg, '5-result')
    saved = pg.evaluate("JSON.parse(localStorage.getItem('dk-jaridom-v1'))")
    check('the record is saved on this device', saved['best'] == peak and saved['sea'] >= 2, json.dumps(saved))
    tap(pg, '#again')
    check('it starts again from one', until(pg, f"{G}.state==='play'&&{G}.me.n<=3", 3000))
    # 완주
    pg.evaluate(f"(()=>{{const g={G};g.junk.length=0;g.rivals.forEach(r=>r.wait=999);DokdoJari.grow(g,400);DokdoJari.test.events()}})()")
    check('three hundred fish finishes the parade', until(pg, "document.getElementById('r-title').textContent.includes('완성')", 3000))
    # 어드벤처 카드
    pg.goto(base + '/games.html')
    check('the playground card shows my shoal', until(pg, "!!document.getElementById('jari-growth')&&!document.getElementById('jari-growth').hidden") and '최고 300마리' in pg.evaluate("document.getElementById('jari-growth-text').textContent"), pg.evaluate("document.getElementById('jari-growth-text').textContent"))
    if shots:
        pg.locator('#jari-card-link').scroll_into_view_if_needed()
        shot(pg, '6-card')
    # 아이들 손동작: 누른 채 부딪힘, 연타, 두 번 누르기, 두 손가락, 문제 파일을 못 받음, 도중에 나가기
    kid = b.new_context(viewport={'width': 390, 'height': 844}, has_touch=True)
    kid.route('**/*', guard)
    k = kid.new_page()
    k.on('pageerror', lambda e: errs.append('kid: ' + str(e)))
    NET = f"(()=>{{const g={G},m=g.me;m.inv=0;g.junk.push({{x:m.x,y:m.y,k:'net',r:30,vx:0,vy:0,ph:0}})}})()"
    CALM = f"(()=>{{const g={G};g.junk=Array.from({{length:60}},()=>({{x:20,y:20,k:'bag',r:1,vx:0,vy:0,ph:0}}));g.rivals.forEach(r=>r.wait=999)}})()"
    ASKED = "!document.getElementById('ask').hidden"
    LEFT = "document.getElementById('ask-after').hidden"
    k.goto(base + '/jaridom.html')
    tap(k, '#start')
    until(k, '!!DokdoJari.test.data', 15000)
    k.evaluate(CALM)
    k.mouse.move(200, 470)
    k.mouse.down()
    k.wait_for_timeout(300)
    k.evaluate(NET)
    until(k, ASKED)
    k.wait_for_timeout(900)
    k.mouse.up()
    k.wait_for_timeout(150)
    check('lifting the steering finger does not answer', k.evaluate(LEFT))
    k.evaluate(f'DokdoJari.rescue({G},true)')
    tap(k, '.j-choice', 0)
    k.goto(base + '/jaridom.html')
    tap(k, '#start')
    until(k, '!!DokdoJari.test.data', 15000)
    k.evaluate(NET)
    until(k, ASKED)
    for _ in range(6):
        k.mouse.click(200, 470)
        k.wait_for_timeout(50)
    check('tapping on through the crash does not answer', k.evaluate(LEFT))
    k.wait_for_timeout(700)
    wrong = k.evaluate("""(()=>{const q=DokdoJari.test.data.questions.find(q=>q.ko.q===document.getElementById('ask-q').textContent);const t=q.ko.choices[q.answer];return [...document.querySelectorAll('.j-choice')].findIndex(b=>b.textContent!==t)})()""")
    tap(k, '.j-choice', wrong)
    k.wait_for_timeout(600)
    r = k.evaluate("(()=>{const r=document.getElementById('ask-next').getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]})()")
    k.mouse.click(*r)
    k.wait_for_timeout(60)
    k.mouse.click(*r)
    k.wait_for_timeout(300)
    check('double-tapping to the result stays on the result', k.url.endswith('jaridom.html') and k.evaluate("!document.getElementById('result').hidden"))
    tap(k, '#again')
    k.evaluate(CALM)
    k.evaluate("""(()=>{const c=document.getElementById('sea'),f=(t,id,x,y)=>c.dispatchEvent(new PointerEvent(t,{pointerId:id,pointerType:'touch',clientX:x,clientY:y,bubbles:true,buttons:1}));f('pointerdown',11,40,440);f('pointerdown',12,200,60);f('pointerup',12,200,60)})()""")
    k.wait_for_timeout(700)
    check('a second finger does not take over the steering', k.evaluate(f'Math.abs(Math.abs({G}.me.a)-Math.PI)<.6'), str(k.evaluate(f'{G}.me.a')))
    k.evaluate(f'DokdoJari.grow({G},60)')
    k.evaluate('DokdoJari.test.pause(true)')
    k.goto(base + '/games.html')
    check('leaving half way keeps the record', k.evaluate("JSON.parse(localStorage.getItem('dk-jaridom-v1')).best") >= 61 and k.evaluate("JSON.parse(localStorage.getItem('dk-jaridom-v1')).wins") == 0)
    kid.route('**/assets/course-data.js', lambda r: r.abort())
    k.goto(base + '/jaridom.html')
    tap(k, '#start')
    k.evaluate(CALM)
    k.evaluate(f'DokdoJari.grow({G},20)')
    k.evaluate(NET)
    until(k, ASKED)
    check('without the question bank the child is told and goes on', '불러오지 못했어요' in k.evaluate("document.getElementById('ask-q').textContent"))
    tap(k, '#ask-next')
    check('and keeps the shoal', until(k, f"{G}.state==='play'", 2000))
    # 바다마다 다른 규칙: 휴대폰 두 크기에서 실제로 눌러 본다
    for w_, h_ in ((390, 844), (320, 568)):
        rules = b.new_context(viewport={'width': w_, 'height': h_}, has_touch=True)
        rules.route('**/*', guard)
        p = rules.new_page()
        p.on('pageerror', lambda e: errs.append('rules: ' + str(e)))
        p.goto(base + '/jaridom.html')
        tap(p, '#start')
        SAFE = f"(()=>{{const g={G};g.junk.length=0;g.rivals.forEach(r=>r.wait=999);g.me.inv=3}})()"

        def sea(n):
            p.evaluate(f"(()=>{{const g={G};DokdoJari.grow(g,DokdoJari.SEAS[{n - 1}].goal-g.me.n);DokdoJari.test.events()}})()")
            p.evaluate(SAFE)
        sea(1)
        p.evaluate(f"(()=>{{const g={G},k=g.kelp[0];k.x=g.me.x;k.y=g.me.y-130;Object.assign(g.hunters[0],{{x:g.me.x+110,y:g.me.y+70,mode:'hunt',t:5}})}})()")
        p.wait_for_timeout(200)
        shot(p, f'8-kelp-{w_}')
        check(f'the second sea hides in the kelp ({w_})', until(p, f'DokdoJari.inKelp({G},{G}.me.x,{G}.me.y)', 4000))
        sea(2)
        p.evaluate(f"(()=>{{const g={G},k=g.caves[0],m=g.me;m.x=k.x+Math.cos(k.a)*(k.r+95);m.y=k.y+Math.sin(k.a)*(k.r+95)}})()")
        p.wait_for_timeout(700)
        shot(p, f'9-cave-{w_}')
        check(f'the three-digit counter stays on one line ({w_})', p.evaluate(f"(()=>{{const g={G};g.me.n=128;DokdoJari.test.hud();const e=document.getElementById('h-goal');return e.getBoundingClientRect().height<24&&e.scrollWidth<=e.clientWidth&&document.documentElement.scrollWidth<=innerWidth}})()"))
        sea(3)
        check(f'the fourth sea asks for a talent ({w_})', until(p, "!document.getElementById('pick').hidden") and p.locator('.j-talent').count() == 3 and p.evaluate("[...document.querySelectorAll('.j-talent')].every(b=>b.getBoundingClientRect().height>=44)"))
        shot(p, f'10-talent-{w_}')
        tap(p, '.j-talent', 2)
        check(f'the talent is chosen and the swim goes on ({w_})', until(p, f"{G}.talent==='hide'&&!{G}.pick&&document.getElementById('pick').hidden") and p.evaluate("document.getElementById('boost-text').textContent") == '숨기')
        t0 = p.evaluate(f'{G}.t')
        p.wait_for_timeout(300)
        check(f'time runs again after the choice ({w_})', p.evaluate(f'{G}.t') > t0)
        sea(4)
        p.evaluate(f"(()=>{{const g={G},m=g.me;m.x=1200+470;m.y=1200}})()")
        p.wait_for_timeout(700)
        shot(p, f'11-current-{w_}')
        check(f'the goal line fits in the last sea ({w_})', p.evaluate("(()=>{const e=document.getElementById('h-goal');return e.getBoundingClientRect().height<24&&e.scrollWidth<=e.clientWidth})()"), p.evaluate("document.getElementById('h-goal').textContent"))
        # 내 꼬리: 문제 없이 몇 마리만
        n0 = p.evaluate(f'{G}.me.n')
        p.evaluate(f"(()=>{{const g={G};g.hunters=[];g.me.inv=0;for(let i=0;i<900&&!g.tails;i++){{g.food.length=0;DokdoJari.step(g,1/60,{{want:g.t*2.6}})}}}})()")
        p.wait_for_timeout(250)
        check(f'my own tail does not ask a question ({w_})', p.evaluate(f"{G}.tails>0&&{G}.state==='play'&&document.getElementById('ask').hidden"))
        rules.close()
    # 컴퓨터 화면
    wide = b.new_context(viewport={'width': 1280, 'height': 720})
    wide.route('**/*', guard)
    w = wide.new_page()
    w.on('pageerror', lambda e: errs.append('wide: ' + str(e)))
    w.goto(base + '/jaridom.html')
    tap(w, '#start')
    until(w, f"{G}&&{G}.state==='play'")
    w.keyboard.down('ArrowLeft')
    w.wait_for_timeout(700)
    w.keyboard.up('ArrowLeft')
    check('arrow keys steer on a computer', w.evaluate(f'Math.abs(Math.abs({G}.me.a)-Math.PI)<.4'))
    shot(w, '7-wide')
    tap(w, '#pause')
    check('the guide bar spans the screen', w.evaluate("document.querySelector('.way').getBoundingClientRect().width===innerWidth"))
    check('no page errors', not errs, str(errs[:3]))
    check('nothing is asked from outside', not strays, str(strays[:3]))
    b.close()

server.shutdown()
if failed:
    print('FAILED:', failed)
    sys.exit(1)
print('ok jaridom: swim, eat, shrimp, seas, sprint, pause, question rescue, record, card')
