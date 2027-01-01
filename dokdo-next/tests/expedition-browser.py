"""독도 탐험을 실제 브라우저로 확인합니다: 첫 선택, 갈림길, 돌아가기, 도구, 지침과 문제, 뗏목, 조끼, 바위섬, 이어 하기.
usage: python tests/expedition-browser.py [chromium|webkit|firefox]"""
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


T = 'DokdoExpedition.test'
S = T + '.save'
FIT = "[...document.querySelectorAll('#choices button,#rocks button')].filter(b=>b.offsetParent).every(b=>{const r=b.getBoundingClientRect();return r.top>=0&&r.bottom<=innerHeight+1&&r.left>=0&&r.right<=innerWidth+1&&r.height>=44})"


def setup(pg, js):
    """저장을 원하는 상태로 바꾸고 첫 화면에서 이어 간다. js는 s를 고치는 문장"""
    pg.evaluate(f"(()=>{{const s={S};{js};{T}.save=s}})()")
    tap(pg, '#start')


def settled(pg):
    until(pg, f'!{T}.busy')
    pg.wait_for_timeout(380)


def step(pg, i=0):
    tap(pg, '.x-way', i)
    settled(pg)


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

    pg = context(viewport={'width': 390, 'height': 844}, has_touch=True, device_scale_factor=2 if shots else 1).new_page()
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto(base + '/expedition.html')
    check('the title fits the phone', until(pg, "!document.getElementById('title').hidden") and pg.evaluate('document.documentElement.scrollWidth<=innerWidth'))
    box = pg.evaluate("(()=>{const r=document.getElementById('start').getBoundingClientRect();return [r.top,r.bottom,innerHeight]})()")
    check('the start button is on the first screen', box[0] > 0 and box[1] <= box[2], str(box))
    check('it says on the first screen that the story is made up', pg.evaluate("document.querySelector('#title .x-note').getBoundingClientRect().bottom<innerHeight"))
    check('just looking saves nothing', pg.evaluate("localStorage.getItem('dokdo-expedition-v1')") is None)
    shot(pg, 'x01-title')
    tap(pg, '#start')
    check('the first choice is asked', pg.evaluate("document.querySelectorAll('#p-list button').length") == 2)
    shot(pg, 'x02-pick')
    tap(pg, '[data-pick=food]')
    check('the camp shows what the raft needs', pg.evaluate("document.querySelectorAll('#c-bars .x-bar').length") == 3 and not pg.is_visible('#c-build'))
    shot(pg, 'x03-camp')
    tap(pg, '#c-go')
    check('two foggy ways, and no going back before the first step', pg.evaluate("document.querySelectorAll('.x-way').length") == 2 and not pg.locator('.back').count())
    check('the signs do not give the answer away', pg.evaluate("[...document.querySelectorAll('.x-way small')].every(x=>x.textContent==='처음 봐요')"))
    shot(pg, 'x04-fork')
    step(pg)
    check('one step later there is a result and a way home', pg.evaluate(f"{S}.run.step===1&&!!document.querySelector('.x-line')") and pg.evaluate("!!document.querySelector('.back')||document.querySelectorAll('#choices button').length>0"))
    check('every choice fits the phone', pg.evaluate(FIT))
    # 두 번 눌러도 두 걸음을 가지 않는다
    at = pg.evaluate(f'{S}.run.step')
    pg.wait_for_timeout(460)
    r = pg.evaluate("(()=>{const r=document.querySelector('.x-way').getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]})()")
    pg.mouse.click(*r)
    pg.wait_for_timeout(70)
    pg.mouse.click(*r)
    settled(pg)
    check('a double tap is one step', pg.evaluate(f'{S}.run.step') == at + 1)
    # 새로 고쳐도 같은 자리
    before = pg.evaluate("localStorage.getItem('dokdo-expedition-v1')")
    pg.reload()
    until(pg, "!document.getElementById('title').hidden")
    check('a reload cannot undo a step', pg.evaluate(f"JSON.stringify({S}.run.trail)") == json.dumps(json.loads(before)['run']['trail'], separators=(',', ':')) and '이어서' in pg.inner_text('#start'))
    # 수첩
    setup(pg, "const r=s.run;Object.assign(r,{step:4,hp:6,met:1,phase:'fork',opts:['bird','glint'],got:{wood:4,rope:2,buoy:1,cloth:0,clue:0},trail:[['wave','find',2,0],['wind','quiet',2,1],['pebble','hit',2,1],['glint','big',2,0]]});s.notes={1:{bird:{find:3,big:1,rest:0,quiet:1,nest:0,hit:0},glint:{find:0,big:1,rest:0,quiet:0,nest:0,hit:3},wave:{find:2,big:0,rest:0,quiet:1,nest:0,hit:1},wind:{find:0,big:0,rest:0,quiet:3,nest:1,hit:0}}}")
    check('a known sign shows how often I went', pg.evaluate("document.querySelector('.x-way small').textContent") == '5번 가 봤어요')
    shot(pg, 'x05-deep')
    tap(pg, '#h-book')
    check('the notebook marks the signs in front of me', pg.evaluate("document.getElementById('book').open&&document.querySelectorAll('.x-notes .here').length===2"))
    shot(pg, 'x06-book')
    tap(pg, '#close-book')
    tap(pg, '.back')
    check('turning back keeps everything', pg.evaluate(f"!{S}.run&&{S}.bag.wood===4&&{S}.falls===0") and '무사히' in pg.inner_text('#r-title'))
    shot(pg, 'x07-home')
    tap(pg, '#r-next')
    # 지침: 틀리면 절반을 잃고, 맞히면 일어난다
    for right in (False, True):
        setup(pg, "s.bag={wood:0,rope:0,buoy:0,cloth:0,clue:0};s.run=null;DokdoExpedition.depart(s,5);Object.assign(s.run,{phase:'quiz',hp:0,step:4,met:1,got:{wood:6,rope:2,buoy:2,cloth:0,clue:0}})")
        until(pg, "document.querySelectorAll('#a-list button').length>=2||document.querySelector('#a-list .lime')")
        if pg.evaluate("!document.querySelector('.x-choice')"):  # 문항 파일을 아직 받는 중이었다면 다시 연다
            pg.evaluate(f'{T}.forward()')
        q = pg.inner_text('#a-q')
        i = pg.evaluate("q=>{const o=DokdoCourseData.questions.find(x=>x.ko.q===q&&[...document.querySelectorAll('.x-choice')].every(b=>x.ko.choices.includes(b.textContent)));return [...document.querySelectorAll('.x-choice')].findIndex(b=>b.textContent===o.ko.choices[o.answer])}", q)
        if right:
            shot(pg, 'x08-ask')
        tap(pg, '.x-choice', i if right else (i + 1) % 3)
        check(f'the answer ({right}) is explained with its source', pg.evaluate("!document.getElementById('a-after').hidden&&!!document.querySelector('#a-src a[href^=https]')"))
        tap(pg, '#a-next')
        if right:
            check('a right answer stands up again with everything', pg.evaluate(f"{S}.run.hp===2&&{S}.run.got.wood===6&&!document.getElementById('play').hidden"))
            tap(pg, '.back')
        else:
            check('a wrong answer loses half', pg.evaluate(f"!{S}.run&&{S}.bag.wood===3&&{S}.falls===1") and pg.is_visible('#r-lost'))
            shot(pg, 'x09-fallen')
        tap(pg, '#r-next')
    # 도구, 뗏목
    setup(pg, "s.bag={wood:14,rope:9,buoy:4,cloth:0,clue:0}")
    tap(pg, '[data-tool=staff]')
    check('a tool is made once and paid for', pg.evaluate(f"{S}.tools.join()==='staff'&&{S}.bag.wood===11&&document.querySelector('[data-tool=staff]').disabled"))
    shot(pg, 'x10-ready')
    tap(pg, '#c-build')
    check('the raft opens stage two', pg.evaluate(f"{S}.stage===2&&{S}.boat==='raft'"))
    shot(pg, 'x11-raft')
    tap(pg, '#m-next')
    tap(pg, '[data-pick=load]')
    tap(pg, '#c-go')
    check('stage two tells its one new rule first', '밀물과 썰물' in pg.inner_text('#story') and '⇄' in pg.inner_text('#h-rule'))
    shot(pg, 'x12-sea')
    step(pg)
    # 썰물: 표시가 붙은 두 낌새의 뜻이 바뀌고, 수첩도 그 자리에 적는다
    setup(pg, "s.run=null;s.notes={};s.bag.cloth=0;DokdoExpedition.depart(s,5);Object.assign(s.run,{step:3,hp:7,met:1,turn:0,phase:'fork',opts:DokdoExpedition.swaps(s)})")
    check('low tide is shown on the two signs', '썰물' in pg.inner_text('#h-rule') and pg.evaluate("document.querySelectorAll('.x-way em').length") == 2 and pg.evaluate(FIT))
    shot(pg, 'x12b-tide')
    pair = pg.evaluate(f'DokdoExpedition.swaps({S})')
    step(pg)
    check('the result goes to the traded place in the notebook', pg.evaluate("([a,b])=>{const n=DokdoExpedition.test.save.notes[2];return !!n[b]&&!n[a]}", pair))
    setup(pg, "s.run.step=3;s.run.phase='fork';s.run.hp=5;s.run.opts=DokdoExpedition.swaps(s)")
    tap(pg, '#h-book')
    check('the notebook names the two signs', pg.evaluate("[...document.querySelectorAll('.x-notes b')].filter(x=>x.textContent.includes('⇄')).length") == 2)
    shot(pg, 'x12c-tide-book')
    tap(pg, '#close-book')
    # 구명조끼, 안개 속 물길
    setup(pg, "s.run=null;s.tools=['staff','line','flag'];s.bag={wood:3,rope:9,buoy:9,cloth:9,clue:0}")
    tap(pg, '#c-build')
    tap(pg, '#m-next')
    check('the vest opens stage three', pg.evaluate(f"{S}.stage===3&&{S}.suit==='vest'"))
    shot(pg, 'x13-stage3')
    tap(pg, '#c-go')
    check('the flag shows a third way', pg.evaluate("document.querySelectorAll('.x-way').length") == 3)
    setup(pg, "Object.assign(s.run,{step:7,hp:5,met:1,phase:'fork',push:0});s.run.got.clue=3;s.run.trail=['echo','dark','warm','swirl','light','smell','echo'].map((x,i)=>[x,'find',3,i%3])")
    check('the fog shows what the way home costs', '3칸' in pg.inner_text('#h-rule') and '힘 3' in pg.inner_text('.back') and pg.evaluate(FIT))
    shot(pg, 'x13b-fog')
    setup(pg, 's.run.hp=2')
    tap(pg, '.back')
    check('too tired for the covered way: a question comes first', pg.is_visible('#ask') and pg.evaluate(f"{S}.run.phase==='quiz'&&{S}.run.back===1"))
    setup(pg, "s.run=null;s.bag.clue=0;DokdoExpedition.depart(s,3)")
    for i in range(3):
        setup(pg, "const r=s.run;Object.assign(r,{phase:'rock',hp:6,step:3,seen:0,met:1});r.got.clue=DokdoExpedition.target(s).need;r.rocks=['dongnip','samhyeong',s.rocks.length===1?'chotdae':'sutdol']")
        name = pg.evaluate(f'DokdoExpedition.target({S}).id')
        check(f'{name}: three shadows and its description', pg.evaluate("document.querySelectorAll('.x-rock').length===3&&!!document.querySelector('.x-hint')") and pg.evaluate(FIT))
        if i == 0:
            shot(pg, 'x14-rocks')
        tap(pg, f'[data-rock={name}]')
        check(f'{name}: found, with a sourced fact', pg.evaluate(f"{S}.rocks.includes('{name}')&&!!document.querySelector('.x-fact a[href^=https]')"))
        if i == 0:
            shot(pg, 'x15-found')
        check(f'{name}: the fact is read whole before going on', pg.evaluate("document.querySelector('.x-fact').getBoundingClientRect().bottom<=document.getElementById('choices').getBoundingClientRect().top+1"))
        tap(pg, '#choices .lime')
    tap(pg, '#choices .lime')
    saved = pg.evaluate("JSON.parse(localStorage.getItem('dokdo-expedition-v1'))")
    check('the world can read the boat, the load and the vest', [saved[k] for k in ('v', 'stage', 'boat', 'style', 'suit')] == [1, 4, 'raft', 'load', 'vest'], json.dumps(saved, ensure_ascii=False)[:120])
    tap(pg, '#r-next')
    check('stage four opens and the finish mark stays', '1~3단계 완료' in pg.inner_text('#c-step') and '바람' in pg.inner_text('#c-rule'))
    shot(pg, 'x15b-stage4')
    tap(pg, '#c-go')
    setup(pg, "Object.assign(s.run,{step:0,turn:1,phase:'fork'})")
    check('the wind is marked on the ways', pg.evaluate("[document.querySelectorAll('.x-way .against').length,document.querySelectorAll('.x-way .with').length].join()") == '1,1' and pg.evaluate(FIT))
    shot(pg, 'x15c-wind')
    hp = pg.evaluate(f'{S}.run.hp')
    tap(pg, '.x-way:has(.against)')
    settled(pg)
    check('going against the wind costs two or more', pg.evaluate(f"{S}.run.hp<={hp}-2||['rest'].includes({S}.run.trail[0][1])"))
    setup(pg, "s.run=null;Object.assign(s.bag,DokdoExpedition.STAGES[4].need)")
    tap(pg, '#c-build')
    check('the sail is up', pg.evaluate(f"{S}.stage===5&&{S}.boat==='small'"))
    shot(pg, 'x15d-sail')
    tap(pg, '#m-next')
    check('after the last stage the camp is calm', '1~4단계 완료' in pg.inner_text('#c-step') and not pg.is_visible('#c-build'))
    tap(pg, '#camp summary')
    check('later stages are only announced', pg.evaluate("document.querySelectorAll('#c-ladder .lock').length") == 6)
    pg.locator('#c-ladder').scroll_into_view_if_needed()
    shot(pg, 'x16-ladder')
    pg.goto(base + '/games.html')
    check('the playground card shows my record', until(pg, "!!document.getElementById('expedition-growth')&&!document.getElementById('expedition-growth').hidden") and '4단계 완료' in pg.evaluate("document.getElementById('expedition-growth-text').textContent"))
    if shots:
        pg.locator('#expedition-card-link').scroll_into_view_if_needed()
        shot(pg, 'x17-card')
    # 처음부터 새로: 두 번 눌러야 지운다
    pg.goto(base + '/expedition.html')
    until(pg, "!document.getElementById('title').hidden")
    tap(pg, '#reset')
    check('one tap does not erase', pg.evaluate("!!localStorage.getItem('dokdo-expedition-v1')"))
    tap(pg, '#reset', wait=800)
    check('the second tap starts over', pg.evaluate("localStorage.getItem('dokdo-expedition-v1')") is None)
    # 예전에 3단계까지 마친 기록: 완주 표시와 재료가 그대로다
    old = {'v': 1, 'stage': 4, 'boat': 'raft', 'style': 'light', 'suit': 'vest', 'first': 'water', 'seed': 7, 'bag': {'wood': 23, 'rope': 9, 'buoy': 4, 'cloth': 6, 'clue': 1}, 'tools': ['staff'], 'notes': {}, 'rocks': ['sutdol', 'chotdae', 'samhyeong'], 'trips': 12, 'falls': 1, 'best': 10, 'asked': [], 'lastEvent': '', 'sound': True, 'run': None}
    pg.evaluate("o=>localStorage.setItem('dokdo-expedition-v1',JSON.stringify(o))", old)
    pg.reload()
    until(pg, "!document.getElementById('title').hidden")
    check('an old finisher is still a finisher', '3단계까지 해냈어요' in pg.inner_text('#t-now'))
    tap(pg, '#start')
    check('old things are still there, and do not fill the new stage', '나무 23' in pg.inner_text('#c-spare').replace('  ', ' ') and not pg.is_visible('#c-build') and pg.evaluate("document.querySelectorAll('#c-rocks .on').length") == 3, pg.inner_text('#c-spare'))
    shot(pg, 'x17b-old')
    for name, w, h in (('wide', 1280, 720), ('low', 844, 390), ('small', 320, 568)):
        w1 = context(viewport={'width': w, 'height': h}).new_page()
        w1.on('pageerror', lambda e, n=name: errs.append(n + ': ' + str(e)))
        w1.goto(base + '/expedition.html')
        until(w1, "!document.getElementById('title').hidden")
        setup(w1, "s.first='food';s.style='load';s.boat='raft';s.suit='vest';s.stage=3;s.tools=['staff','line','flag'];DokdoExpedition.depart(s,3);Object.assign(s.run,{step:4,hp:4,met:1,got:{wood:2,rope:3,buoy:0,cloth:0,clue:5}})")
        check(f'{name}: every choice can be pressed', w1.evaluate(FIT) and w1.evaluate("document.getElementById('story').clientHeight>24"), str(w1.evaluate("document.getElementById('story').clientHeight")))
        check(f'{name}: nothing runs off the side', w1.evaluate("[...document.querySelectorAll('.x-hud>*')].every(b=>{const r=b.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth})"))
        shot(w1, 'x18-' + name)
        for st, more in ((2, "s.suit='';s.run.turn=0;s.run.step=3;s.run.phase='fork';s.run.opts=[...DokdoExpedition.swaps(s),DokdoExpedition.STAGES[2].signs.find(x=>!DokdoExpedition.swaps(s).includes(x[0]))[0]]"), (4, "s.rocks=['sutdol','chotdae','samhyeong'];s.run.turn=1;s.run.step=4;s.run.hp=5")):
            setup(w1, f"s.run=null;s.stage={st};DokdoExpedition.depart(s,3);s.run.met=1;{more}")
            check(f'{name}: stage {st} fits with three ways', w1.evaluate(FIT) and w1.evaluate("document.getElementById('story').clientHeight>24"), str(w1.evaluate("document.getElementById('story').clientHeight")))
            shot(w1, f'x18-{name}-{st}')
    check('no page errors', not errs, str(errs[:3]))
    check('nothing is asked from outside', not strays, str(strays[:3]))
    b.close()

server.shutdown()
if failed:
    print('FAILED:', failed)
    sys.exit(1)
print('ok expedition: choices, forks, notebook, home, fall, question, tools, raft, vest, rocks, card')
