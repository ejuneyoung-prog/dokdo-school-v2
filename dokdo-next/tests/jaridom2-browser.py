"""자리돔 2(커지는 바다)를 실제 브라우저로 확인합니다: 조작 세 가지와 쌩!, 아이템, 다 자라면 넓어지는 바다, 기운 셋, 문제로 이어 가기, 기록, 작은 화면과 컴퓨터.
usage: python tests/jaridom2-browser.py [chromium|webkit|firefox]"""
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


G = 'DokdoJari2.test.game()'
T = 'DokdoJari2.test'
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
    pg.goto(base + '/jaridom2.html')
    check('the title shows and fits the phone', until(pg, "!document.getElementById('title').hidden") and pg.evaluate("document.documentElement.scrollWidth<=innerWidth"))
    check('the question bank is not fetched on the first screen', not any('course-data' in u for u in asked))
    r = pg.evaluate("(()=>{const b=document.getElementById('start').getBoundingClientRect();return [b.top,b.bottom,innerHeight]})()")
    check('the start button is on the first screen', r[0] > 0 and r[1] <= r[2], str(r))
    check('three ways to steer are offered, pushing first', pg.evaluate("document.querySelectorAll('#title [data-mode]').length===3&&document.querySelector('#title [data-mode=drag]').getAttribute('aria-pressed')==='true'&&document.getElementById('t-pick').hidden&&document.getElementById('resume-sea').hidden"))
    shot(pg, '1-title')
    tap(pg, '#start')
    check('the first time, a sleeping whale opens the story', until(pg, "!document.getElementById('dream').hidden&&document.getElementById('d-pic').width===640") and pg.evaluate("document.getElementById('dream').textContent.includes('새끼 고래가 잠이 들었어요')&&document.getElementById('d-go').getBoundingClientRect().bottom<=innerHeight"))
    shot(pg, '1b-dream')
    tap(pg, '#d-go')
    check('it starts as a tiny young fish', until(pg, f"{T}.game()&&{G}.state==='play'") and pg.evaluate("document.getElementById('h-count').textContent").startswith('0.') and pg.evaluate("document.getElementById('h-goal').textContent==='자리돔 · 목표 1.5cm'"))
    check('hearts and the dash button show; the stick stays away', pg.evaluate("document.getElementById('hearts').textContent.includes('❤️❤️❤️')&&!document.getElementById('boost').hidden&&getComputedStyle(document.querySelector('.joystick')).display==='none'"))
    # 조용한 바다: 물고기는 멀리, 쓰레기와 사건은 오지 않게
    QUIET = f"(()=>{{const g={G},m=g.me;g.fish.forEach(f=>{{f.x=f.tx=m.x+700;f.y=f.ty=m.y+700;f.think=1e9;f.m=m.m}});g.bad.forEach(b=>{{b.x=m.x-600;b.y=m.y+600}});g.items=[];g.kelp=[];g.itemT=g.rushT=g.sweepT=1e9;g.inv=0}})()"
    TOUCH = """(a)=>{const c=document.getElementById('sea');for(const[t,id,x,y]of a)c.dispatchEvent(new PointerEvent(t,{bubbles:true,cancelable:true,pointerId:id,pointerType:'touch',clientX:x,clientY:y}))}"""
    A = f"{T}.steer().a"
    pg.evaluate(QUIET)
    # 밀기: 화면 아래쪽 아무 데나 누르고 살짝 민다
    pg.evaluate(TOUCH, [['pointerdown', 11, 90, 700], ['pointermove', 11, 130, 700]])
    check('pushing right from anywhere swims right', abs(pg.evaluate(A)) < .01)
    shot(pg, '2-push')
    x0 = pg.evaluate(f'{G}.me.x')
    pg.wait_for_timeout(700)
    check('and it really moves', pg.evaluate(f'{G}.me.x') > x0 + 60)
    pg.evaluate(TOUCH, [['pointermove', 11, 70, 700]])
    check('a short pull back turns it round', abs(abs(pg.evaluate(A)) - 3.1416) < .01)
    pg.evaluate(TOUCH, [['pointerdown', 12, 300, 300]])
    check('a second finger anywhere is the dash', until(pg, f'{G}.boosting', 2000))
    pg.evaluate(TOUCH, [['pointerup', 12, 300, 300]])
    check('lifting it ends the dash', until(pg, f'!{G}.boosting', 2000))
    pg.evaluate(TOUCH, [['pointerup', 11, 70, 700]])
    pg.evaluate(QUIET)
    xa, ya = pg.evaluate(f'[{G}.me.x,{G}.me.y]')
    pg.wait_for_timeout(600)
    xb, yb = pg.evaluate(f'[{G}.me.x,{G}.me.y]')
    check('letting go does not stop it', ((xb - xa) ** 2 + (yb - ya) ** 2) ** .5 > 40)
    pg.evaluate(TOUCH, [['pointerdown', 13, 100, 600], ['pointerup', 13, 100, 600], ['pointerdown', 14, 100, 600]])
    check('tap-tap and hold is the dash too', until(pg, f'{G}.boosting', 2000))
    pg.evaluate(TOUCH, [['pointerup', 14, 100, 600]])
    # 아이템
    pg.evaluate(QUIET)
    pg.evaluate(f"{G}.items.push({{k:'shield',x:{G}.me.x,y:{G}.me.y,ph:0,life:20}})")
    check('an item shows its name and its time', until(pg, "!!document.querySelector('#fx [data-fx=shield]')&&document.getElementById('banner-big').textContent.includes('물방울 방패')", 3000))
    BUMP = f"(()=>{{const g={G},m=g.me;g.inv=0;g.fish[0]={{id:1,x:m.x,y:m.y,a:0,m:Math.max(90,m.m*1.5),kind:4,think:1e9,tx:m.x,ty:m.y}}}})()"
    pg.evaluate(BUMP)
    check('the shield takes one bump', until(pg, f"!({G}.fx.shield>0)&&{G}.hearts===3", 3000))
    # 강치 부르기, 두 배 커지기, 반짝 무적
    pg.evaluate(QUIET)
    pg.evaluate(f"(()=>{{const g={G},m=g.me;for(let i=0;i<3;i++)Object.assign(g.fish[i],{{x:m.x+170-i*150,y:m.y+190,tx:m.x+170-i*150,ty:m.y+190,m:60,kind:i+1}});for(const k of ['call','giant','star'])g.items.push({{k,x:m.x,y:m.y,ph:0,life:20}})}})()")
    check('calling brings the sea lion, and doubling makes it big', until(pg, f"!!{G}.ally&&{G}.me.giant>1.7", 3000))
    shot(pg, '2a-help')
    check('it drives the big fish away', until(pg, f"{G}.ally&&{G}.ally.n>=1", 5000))
    pg.evaluate(f"(()=>{{const g={G};g.fx={{}};g.ally=null;g.me.giant=1;g.wasGiant=false}})()")
    # 다 자라면 바다가 넓어지고 나는 다시 작아 보인다
    pg.evaluate(QUIET)
    pg.evaluate(f"(()=>{{const g={G};g.me.m=99.95;g.inv=3;g.food.push({{k:'shrimp',x:g.me.x,y:g.me.y,ph:0}})}})()")
    check('full-grown, the way to the next sea opens and the goal says so', until(pg, f"!!{G}.gate&&{G}.stage===0&&document.getElementById('h-goal').textContent.includes('물길')&&document.getElementById('banner-big').textContent==='이 바다에서는 다 컸어요!'", 3000))
    pg.wait_for_timeout(500)
    shot(pg, '2b-gate')
    pg.evaluate(f"(()=>{{const g={G};g.me.x=g.gate.x;g.me.y=g.gate.y}})()")
    check('going in, the next and wider sea opens', until(pg, f"{G}.stage===1&&{G}.me.m<40&&document.getElementById('h-sea').textContent.includes('바닷말 숲')", 3000))
    k0 = pg.evaluate(f'{T}.cam().k')
    shot(pg, '3-zoom')
    pg.wait_for_timeout(1500)
    check('the view draws back as the sea widens', pg.evaluate(f'{T}.cam().k') < k0 * .8, f"{k0:.2f} -> {pg.evaluate(f'{T}.cam().k'):.2f}")
    check('the length goes on from where it was', float(pg.evaluate("document.getElementById('h-count').textContent")) >= 1.5)
    # 멈춤과 조작 바꾸기
    tap(pg, '#pause')
    t0 = pg.evaluate(f'{G}.t')
    pg.wait_for_timeout(300)
    check('pause stops time', pg.evaluate("!document.getElementById('pause-panel').hidden") and pg.evaluate(f'{G}.t') == t0)
    tap(pg, '#pause-panel [data-mode=stick]')
    tap(pg, '#resume')
    check('the circle can be chosen while paused', until(pg, "getComputedStyle(document.querySelector('.joystick')).display!=='none'", 2000))
    shot(pg, '4-stick')
    tap(pg, '#pause')
    tap(pg, '#pause-panel [data-mode=follow]')
    tap(pg, '#resume')
    pg.evaluate(QUIET)
    pg.evaluate(TOUCH, [['pointerdown', 15, 340, 480]])
    check('follow: it comes toward the finger', abs(pg.evaluate(A)) < .25, str(pg.evaluate(A)))
    pg.evaluate(TOUCH, [['pointerup', 15, 340, 480]])
    check('the question bank has arrived', until(pg, f'{T}.ready()', 15000))
    # 부딪힘 셋이면 문제
    for n in (2, 1, 0):
        pg.evaluate(QUIET)
        pg.evaluate(BUMP)
        check(f'a bump leaves {n} hearts', until(pg, f'{G}.hearts==={n}', 3000))
    check('the third bump asks a question', until(pg, "!document.getElementById('ask').hidden", 4000) and '돌돔과' in pg.evaluate("document.getElementById('ask-why').textContent"))
    shot(pg, '5-question')
    right = pg.evaluate("""(()=>{const q=DokdoCourseData.questions.find(q=>q.ko.q===document.getElementById('ask-q').textContent);const t=q.ko.choices[q.answer];return [...document.querySelectorAll('.j-choice')].findIndex(b=>b.textContent===t)})()""")
    tap(pg, '.j-choice', right)
    check('the answer shows its reason and source', pg.evaluate("document.getElementById('ask-explain').textContent.length>5&&!!document.querySelector('#ask-src a')"))
    tap(pg, '#ask-next')
    check('a right answer goes on in the same sea', until(pg, f"{G}.state==='play'&&{G}.stage===1&&{G}.hearts===2", 2000))
    for n in (1, 0):
        pg.evaluate(QUIET)
        pg.evaluate(BUMP)
        until(pg, f'{G}.hearts==={n}', 3000)
    check('then the result, with the length reached', until(pg, "!document.getElementById('result').hidden", 4000) and pg.evaluate("/^\\d+\\.\\dcm$/.test(document.getElementById('r-count').textContent)"))
    shot(pg, '6-result')
    sv = json.loads(pg.evaluate("localStorage.getItem('dk-jaridom2-v1')"))
    check('the record stays on this device', sv['far'] >= 100 and sv['sea'] == 1 and sv['plays'] == 1 and sv['mode'] == 'follow', json.dumps(sv))
    tap(pg, '#again')
    check('again starts from the sea it reached', until(pg, f"{T}.game()&&{G}.state==='play'&&{G}.stage===1"))
    # 다섯 바다를 지나 자리돔이 다 자라면 다음 물고기가 된다
    pg.evaluate(f"{T}.start(5,4)")
    pg.evaluate(f"(()=>{{const g={G};g.inv=9;g.me.m=100;g.gate={{x:g.me.x,y:g.me.y}}}})()")
    check('a grown damselfish meets its next fish, and time waits', until(pg, "!document.getElementById('meet').hidden&&document.getElementById('m-name').textContent==='망상어'&&document.getElementById('m-was').textContent.startsWith('자리돔이')&&document.getElementById('m-fact').textContent.length>9", 4000))
    t1 = pg.evaluate(f'{G}.t')
    pg.wait_for_timeout(900)
    check('the card waits for me', pg.evaluate(f'{G}.t') == t1)
    shot(pg, '6b-meet')
    tap(pg, '#m-go')
    check('then it swims as the new fish, small again', until(pg, f"{G}.stage===5&&{G}.t>{t1}&&document.getElementById('h-goal').textContent.startsWith('망상어')&&document.getElementById('h-sea').textContent.startsWith('6/24')", 3000))
    # 밍크고래까지는 꿈, 참고래가 될 때 잠에서 깬다
    for st, want in ((19, '꿈속에서 드디어'), (21, '잠에서 깼어요')):
        pg.evaluate(f"{T}.start(5,{st})")
        pg.evaluate(f"(()=>{{const g={G};g.inv=9;g.me.m=100;g.gate={{x:g.me.x,y:g.me.y}}}})()")
        check(f'sea {st + 2}: {want}', until(pg, f"!document.getElementById('meet').hidden&&document.getElementById('m-was').textContent.includes('{want}')", 4000))
    shot(pg, '6b-wake')
    # 스무 바다가 모두 그려진다
    for s in range(24):
        pg.evaluate(f"{T}.start({s + 3},{s})")
        # 대장, 물길, 큰 그물, 떼도 내 곁에 두고 그려 본다
        pg.evaluate(f"(()=>{{const g={G},m=g.me,S=DokdoJari2.STAGES[{s}];g.inv=9;g.gate={{x:m.x+150,y:m.y+260}};if(S.boss)Object.assign(g.fish[0],{{x:m.x+60,y:m.y-190,tx:m.x+60,ty:m.y-190,m:230,boss:true}});if(S.net)g.sweep={{x:m.x+140,dir:1,y:m.y,hole:150,half:430}};if(S.dash)g.rushT=0}})()")
        pg.wait_for_timeout(260)
        if s in (15, 20, 21, 22, 23):
            shot(pg, f'6c-{s + 1}')
    check('all twenty-four seas draw without an error', not errs and pg.evaluate(f"{G}.stage===23&&{G}.t>0"), str(errs[:2]))
    # 고래: 숨이 줄고, 빛기둥에서 찬다
    pg.evaluate(f"{T}.start(5,20)")
    pg.evaluate(f"{G}.inv=99;{G}.air=40")
    check('the whale sea counts in metres and shows the air', until(pg, "document.getElementById('h-unit').textContent==='m'&&!!document.querySelector('#fx [data-fx=air]')", 2000))
    check('low air is said out loud', until(pg, "document.getElementById('banner-big').textContent.includes('숨이 모자라요')", 4000))
    shot(pg, '6d-air')
    pg.evaluate(f"(()=>{{const g={G},v=g.vents[0];g.me.x=v.x;g.me.y=v.y}})()")
    check('a shaft of light fills it', until(pg, f"{G}.air>80", 4000))
    pg.evaluate(f"{T}.start(5,23)")
    pg.evaluate(f"(()=>{{const g={G};g.me.m=99.99;g.food.push({{k:'shrimp',x:g.me.x,y:g.me.y,ph:0}})}})()")
    check('full-grown in the last sea, the dream comes true', until(pg, "!document.getElementById('result').hidden&&document.getElementById('r-title').textContent.includes('고래의 꿈을 이뤘어요')&&!document.getElementById('r-pic').hidden", 4000) and pg.evaluate("document.getElementById('r-count').textContent") == '23.0m')
    shot(pg, '6e-dream')
    pg.set_viewport_size({'width': 360, 'height': 640})
    pg.evaluate(f"{T}.start(5,23)")
    pg.evaluate(f"(()=>{{const g={G};g.me.m=99.99;g.food.push({{k:'shrimp',x:g.me.x,y:g.me.y,ph:0}})}})()")
    check('on a small phone the last picture is seen first', until(pg, "!document.getElementById('result').hidden", 4000) and pg.evaluate("document.getElementById('r-title').getBoundingClientRect().top>document.getElementById('result').getBoundingClientRect().top&&document.getElementById('r-pic').getBoundingClientRect().bottom<innerHeight"))
    pg.set_viewport_size({'width': 390, 'height': 844})
    tap(pg, '#again')
    until(pg, f"{T}.game()&&{G}.state==='play'")
    tap(pg, '#pause')
    tap(pg, '#quit')
    check('the whale picture is only for the dream', until(pg, "!document.getElementById('result').hidden", 3000) and pg.evaluate("document.getElementById('r-pic').hidden&&document.getElementById('r-story').hidden"))
    tap(pg, '#home')
    check('the first scene can be seen again, and is not forced twice', pg.evaluate("!document.getElementById('again-dream').hidden&&DokdoJari2.test.save.dream===true"))
    check('the first screen shows my record and the seas I reached', '참고래' in pg.evaluate("document.getElementById('t-best').textContent") and pg.evaluate("document.querySelectorAll('#t-seas button:not(:disabled)').length===24&&!document.getElementById('resume-sea').hidden"))
    shot(pg, '7-home')
    pg.goto(base + '/games.html')
    check('the games page links to it with my record', until(pg, "!!document.getElementById('jari2-card-link')&&document.getElementById('jari2-card-link').textContent.includes('24/24')"))
    pg.evaluate("localStorage.setItem('dk-jaridom2-v1',JSON.stringify({sea:19,far:2000,mm:170,plays:3,wins:1}))")
    pg.reload()
    check('one who finished the twenty seas finds the whales open', until(pg, "!!document.getElementById('jari2-card-link')&&document.getElementById('jari2-card-link').textContent.includes('21/24')"))
    pg.evaluate("localStorage.setItem('dk-jaridom2-v1','{\"best\":\"<img src=x>\",\"mm\":\"x\",\"used\":7}')")
    pg.goto(base + '/jaridom2.html')
    check('a damaged save opens cleanly', until(pg, "!document.getElementById('title').hidden") and pg.evaluate("document.getElementById('t-best').textContent===''"))
    # 컴퓨터: 마우스를 따라오고 누르면 쌩
    c3 = b.new_context(viewport={'width': 1100, 'height': 720})
    c3.route('**/*', guard)
    w = c3.new_page()
    w.on('pageerror', lambda e: errs.append(str(e)))
    w.goto(base + '/jaridom2.html')
    tap(w, '#start')
    tap(w, '#d-go')
    w.mouse.move(900, 360)
    check('the mouse leads without pressing', until(w, f"Math.abs({T}.steer().a)<.1", 2000))
    w.mouse.down()
    check('pressing the mouse is the dash', until(w, f'{G}.boosting', 2000))
    w.mouse.up()
    w.keyboard.down('ArrowUp')
    check('the arrow keys work too', until(w, f"Math.abs({T}.steer().a+Math.PI/2)<.01", 2000))
    w.keyboard.up('ArrowUp')
    check('on a computer the touch choices are not shown', w.evaluate("document.querySelector('#title .j2-modes').hidden&&document.querySelector('#title .j2-how').textContent.includes('마우스')"))
    shot(w, '8-desktop')
    c3.close()
    for name, vw, vh in (('small', 320, 568), ('wide', 844, 390)):
        c2 = b.new_context(viewport={'width': vw, 'height': vh}, has_touch=True)
        c2.route('**/*', guard)
        w = c2.new_page()
        w.on('pageerror', lambda e: errs.append(str(e)))
        w.goto(base + '/jaridom2.html')
        until(w, "!document.getElementById('title').hidden")
        r = w.evaluate("(()=>{const b=document.getElementById('start');b.scrollIntoView({block:'center'});const q=b.getBoundingClientRect();return [q.top,q.bottom,innerHeight,document.documentElement.scrollWidth<=innerWidth]})()")
        check(f'{name}: the start button can be reached and nothing spills sideways', r[0] >= 0 and r[1] <= r[2] and r[3], str(r))
        tap(w, '#title [data-mode=stick]')
        tap(w, '#start')
        until(w, "!document.getElementById('dream').hidden")
        r = w.evaluate("(()=>{const b=document.getElementById('d-go');const z=b.getBoundingClientRect();return [z.bottom,innerHeight]})()")
        check(f'{name}: the first scene shows its button', r[0] <= r[1], str(r))
        shot(w, '9-dream-' + name)
        tap(w, '#d-go')
        until(w, f"{T}.game()&&{G}.state==='play'")
        w.evaluate(f"{T}.start(5,19)")
        w.evaluate(f"(()=>{{const g={G};g.inv=9;g.me.m=100;g.gate={{x:g.me.x,y:g.me.y}}}})()")
        until(w, "!document.getElementById('meet').hidden")
        r = w.evaluate("(()=>{const b=document.getElementById('m-go');const q=b.getBoundingClientRect();if(q.bottom>innerHeight)b.scrollIntoView({block:'end'});const z=b.getBoundingClientRect();return [q.bottom,z.bottom,innerHeight]})()")
        check(f'{name}: the new fish card shows its button', r[1] <= r[2] and (name == 'wide' or r[0] <= r[2]), str(r))
        shot(w, '9-meet-' + name)
        tap(w, '#m-go')
        w.evaluate(f"{T}.start(5,0)")
        until(w, f"{T}.game()&&{G}.state==='play'")
        w.evaluate(f"(()=>{{const g={G};g.inv=1e9;for(const k of ['boost','magnet','twice'])g.fx[k]=9}})()")
        w.wait_for_timeout(600)
        fit = w.evaluate("""(()=>{const box=s=>document.querySelector(s).getBoundingClientRect(),hit=(a,b)=>a.left<b.right&&b.left<a.right&&a.top<b.bottom&&b.top<a.bottom;
          const hud=box('#hud .j-goal'),life=box('#life'),boost=box('#boost'),joy=box('.joystick'),pause=box('#pause'),ban=box('#banner');
          const inside=r=>r.left>=0&&r.top>=0&&r.right<=innerWidth+.5&&r.bottom<=innerHeight+.5;
          return {spill:document.documentElement.scrollWidth<=innerWidth,inside:[life,boost,joy,pause,ban].every(inside),apart:!hit(life,hud)&&!hit(life,pause)&&!hit(life,boost)&&!hit(life,joy)&&!hit(boost,joy)&&!hit(hud,boost)&&!hit(ban,hud),
            big:boost.width>=44&&pause.width>=44,font:[...document.querySelectorAll('#hud *,#life *,#boost *')].every(e=>![...e.childNodes].some(n=>n.nodeType===3&&n.textContent.trim())||parseFloat(getComputedStyle(e).fontSize)>=14)}})()""")
        check(f'{name}: the play screen fits, buttons do not overlap, and text is 14px or more', all(fit.values()), json.dumps(fit))
        shot(w, '9-' + name)
        c2.close()
    check('no page errors', not errs, str(errs[:3]))
    check('nothing is asked from outside', not strays, str(strays[:3]))
    b.close()

server.shutdown()
if failed:
    print('FAILED:', failed)
    sys.exit(1)
print('ok jaridom2: three controls, dash, items, widening seas, hearts, question, record, card, small screens, desktop')
