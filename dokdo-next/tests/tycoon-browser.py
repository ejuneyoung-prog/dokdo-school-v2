"""독도 타이쿤의 이장 이야기를 실제 브라우저로 확인합니다: 첫 화면, 여섯 직책, 이장의 하루, 예전 저장, 화면 크기.
usage: python tests/tycoon-browser.py [chromium|webkit|firefox]"""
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


T = 'DokdoTycoon'
FIT = "(()=>{const b=[...document.querySelectorAll('#vbox button')];return b.length>0&&b.every(x=>{const r=x.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth+1&&r.height>=41&&x.scrollWidth<=x.clientWidth+1})})()"
BAR = "(()=>{const b=[...document.querySelectorAll('#vbar>:not([hidden])')].map(x=>x.getBoundingClientRect());return b.length>0&&b.every(r=>r.left>=0&&r.right<=innerWidth+1&&r.top>=0&&r.bottom<=innerHeight)})()"


def go(pg, js):
    """놀이 안의 값(s: 섬, v: 이장 이야기)을 바꾼다"""
    return pg.evaluate(f"(()=>{{const T={T},s=T.s,v=T.v;{js}}})()")


def run(pg, seconds):
    go(pg, f"for(let i=0;i<{int(seconds * 10)};i++)T.step(.1)")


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

    def page(w, h, save=None):
        ctx = b.new_context(viewport={'width': w, 'height': h})
        ctx.set_default_timeout(6000)
        ctx.route('**/*', guard)
        ctx.route('**/assets/site-config.js', lambda r: r.fulfill(body=blank, content_type='text/javascript'))
        if save:
            ctx.add_init_script("if(!localStorage.getItem('dokdo.paw.island.1'))localStorage.setItem('dokdo.paw.island.1'," + json.dumps(json.dumps(save)) + ')')
        pg = ctx.new_page()
        pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.goto(base + '/tycoon.html')
        until(pg, f'!!window.{T}')
        return pg

    pg = page(390, 844)
    check('the first card says who I am', '내가 바로 독도 이장' in pg.inner_text('#vbox') and pg.evaluate(FIT))
    shot(pg, 't1')
    tap(pg, '.v-go')
    tap(pg, '#v-pick')
    run(pg, 6)
    check('the cat picks up litter', go(pg, 'return s.bag.reduce((a,b)=>a+b)') >= 1)
    go(pg, 's.bag=[3,3,2,1,0];s.quiz=1')
    check('the first promotion comes', until(pg, f"{T}.vm==='rank'") and '분리배출 반장' in pg.inner_text('#vbox'))
    tap(pg, '.v-go')
    # 나누기: 물 비우기, 틀림, 맞음
    go(pg, 'v.hold=[10,1]')
    tap(pg, '#v-sort')
    tap(pg, '.v-bin', 0)
    check('a wet bottle has to be emptied first', '먼저 비워요' in pg.inner_text('.v-msg'))
    tap(pg, '.pour')
    tap(pg, '.v-bin', 0)
    tap(pg, '.v-bin', 1)
    check('both are sorted, only the clean try counts', go(pg, 'return v.hold.length===0&&v.n===1') and until(pg, f"{T}.vm===''"))
    go(pg, 'v.n=12')
    until(pg, f"{T}.vm==='rank'")
    tap(pg, '.v-go')
    # 그물: 배를 보내 건지기, 놓치면 흩어짐
    run(pg, 4)
    check('a net drifts in', go(pg, 'return T.nets.length') >= 1)
    pg.wait_for_timeout(200)
    xy = go(pg, 'const[x,y]=T.netAt(T.nets[0]);return T.screen(x,y-5)')
    pg.mouse.click(*xy)
    check('the boat heads for it', go(pg, 'return !!T.boatTo'), str(xy))
    run(pg, 6)
    check('a tap sends the boat and saves the net', go(pg, 'return v.n') == 1)
    before = go(pg, 'T.nets.length=0;s.items.length=2;return s.items.length')
    run(pg, 19)
    check('a missed net becomes litter', go(pg, 'return s.items.filter(x=>x.i===3).length') >= 3)
    go(pg, 'v.n=5')
    until(pg, f"{T}.vm==='rank'")
    tap(pg, '.v-go')
    # 쉼터: 지나가는 길은 막히고, 돌아가는 길은 열린다
    run(pg, 4)
    check('a shelter opens', go(pg, 'return !!T.zone'))
    r = go(pg, "const z=T.zone.z;T.queue.length=0;T.cat[0]=z[0]-z[2]-8;T.cat[1]=z[1];T.order({wp:[z[0]+z[2]+8,z[1]]});const no=T.queue.length;T.order({wp:[z[0]-z[2]-8,z[1]+z[3]+5]});T.order({wp:[z[0]+z[2]+8,z[1]+z[3]+5]});return [no,T.queue.length]")
    idle = go(pg, "T.queue.length=0;const z=T.zone.z;T.cat[0]=z[0]-z[2]-8;T.cat[1]=z[1];s.items.splice(0,99,{k:T.spots.map((p,i)=>[i,Math.abs(p[0]-z[0]-z[2]-20)+Math.abs(p[1]-z[1])]).sort((a,b)=>a[1]-b[1])[0][0],i:0});T.near();return T.queue.length")
    check('the pick button does not find the way round', idle == 0)
    check('the straight way is refused and the way round is open', r == [0, 2], str(r))
    shot(pg, 't2')
    go(pg, 'v.n=3')
    until(pg, f"{T}.vm==='rank'")
    tap(pg, '.v-go')
    # 큰 파도
    run(pg, 8)
    check('a big wave asks where to stand', go(pg, 'return T.vm') == 'wave' and pg.evaluate(FIT))
    for i in range(3):
        home = go(pg, f'return T.wave.home[{i}]')
        tap(pg, f'[data-f="{i}{home}"]')
    shot(pg, 't3')
    tap(pg, '.v-go')
    check('the first wave is held by friends in their own places', go(pg, 'return v.n') == 1)
    tap(pg, '.v-go')
    tap(pg, '#v-job')
    tap(pg, '.v-opt', 1)
    check('one chore can be handed over', go(pg, 'return v.job') == 1)
    go(pg, 'v.n=3')
    until(pg, f"{T}.vm==='rank'")
    check('the last rank is the head of Dokdo', '독도 이장이 되었어요' in pg.inner_text('#vbox'))
    shot(pg, 't4')
    tap(pg, '.v-go')
    tap(pg, '.v-close') if until(pg, f"{T}.vm==='council'") else None
    check('the meeting can wait', until(pg, f"{T}.vm===''") and go(pg, 'return v.plan') == '')
    go(pg, 'T.council()')
    check('the morning meeting offers three', until(pg, f"{T}.vm==='council'") and pg.locator('[data-plan]').count() == 3 and pg.evaluate(FIT))
    shot(pg, 't5')
    tap(pg, '[data-plan]', 0)
    plan = go(pg, 'return v.plan')
    check('a choice starts the day', bool(plan), plan)
    go(pg, 'T.save()')
    pg.reload()
    until(pg, f'!!window.{T}')
    check('the day goes on after a reload', go(pg, 'return [v.rank,v.plan]') == [5, plan])
    for d in range(1, 8):
        until(pg, f"{T}.v.plan!==''||{T}.vm==='council'")
        if go(pg, 'return T.vm') == 'council':
            tap(pg, '[data-plan]', 0)
        go(pg, "v.got=99;if(v.plan==='wave'||v.plan==='ship'){v.plan='clean';v.left=5}")
        until(pg, f"{T}.vm==='day'")
        if d < 7:
            tap(pg, '.v-go')
    check('seven days end in a story', '우리 섬 이야기' in pg.inner_text('#vbox') and go(pg, 'return [v.term,v.best]') == [2, 7])
    shot(pg, 't6')
    # 예전 저장: 등대를 켠 섬. 코인·시설·기록은 그대로이고 이장으로 시작한다.
    old = {'lv': [3, 3, 3, 3, 3, 3, 3], 'tools': [1, 1, 1], 'bag': [30, 30, 30, 10, 5], 'coins': 77, 'shells': 4, 'sec': 800, 'best': 754, 'ended': 800, 'quiz': 5, 'items': [], 'sound': True, 'spawn': 0, 'pay': 0, 'gifts': 6, 'helper': 0}
    # 항의 방송: 일본 배가 나타나면 배를 타고 나가 근거를 잇는다
    k = page(390, 844, {**old, 'v': {'rank': 5, 'told': 5, 'day': 4, 'plan': 'ship', 'care': 90}})
    run(k, 2)
    check('a ship from Japan appears', go(k, 'return T.nets.some(q=>q.ship)'))
    k.wait_for_timeout(200)
    shot(k, 't9')
    k.mouse.click(*go(k, 'const[x,y]=T.netAt(T.nets.find(q=>q.ship));return T.screen(x,y-8)'))
    run(k, 9)
    check('the boat goes out and the broadcast opens', go(k, 'return T.vm') == 'cast' and k.evaluate(FIT))
    shot(k, 't10')
    n = go(k, 'return T.casting.lines.length')
    for i in range(n):
        at = go(k, 'const c=T.casting,l=c.lines[c.at];return l.order.indexOf(0)')
        if i == 0:
            tap(k, '.v-opt', (at + 1) % 3)
            check('a wrong ground is asked again', go(k, 'return T.casting.at') == 0)
        tap(k, '.v-opt', at)
    check('with every ground given the ship turns back, sources shown', go(k, 'return v.got') == 1 and k.locator('.v-proof a').count() == n)
    shot(k, 't11')
    tap(k, '.v-go')
    run(k, 90)
    check('ships left alone end the day without a star', until(k, f"{T}.vm==='day'") and go(k, 'return v.stars') == 0)
    o = page(390, 844, old)
    check('an old finished island opens as the head with everything kept', go(o, 'return [v.rank,s.coins,s.best,s.quiz,s.lv.join("")]') == [5, 77, 754, 5, '3333333'])
    tap(o, '.v-go')
    until(o, f"{T}.vm==='council'")
    tap(o, '[data-plan]', 0)
    o.wait_for_timeout(460)
    go(o, "v.plan='clean';v.left=50;const c=document.querySelector('.v-close');if(c)c.click()")
    run(o, 8)
    check('litter comes again after the lighthouse is lit', go(o, 'return s.items.length') >= 3)
    for name, w, h in (('small', 320, 568), ('wide', 1280, 720), ('low', 844, 390), ('tablet', 820, 1180)):
        p = page(w, h, {**old, 'v': {'rank': 4, 'told': 4, 'n': 1, 'waves': 2, 'hold': [1, 2], 'care': 90}})
        p.wait_for_timeout(300)
        check(f'{name}: the buttons fit', p.evaluate(BAR), str(p.evaluate("[...document.querySelectorAll('#vbar>:not([hidden])')].map(x=>{const r=x.getBoundingClientRect();return [r.left|0,r.top|0,r.right|0,r.bottom|0]})")))
        shot(p, 't7-' + name)
        run(p, 8)
        check(f'{name}: the wave card fits', go(p, 'return T.vm') == 'wave' and p.evaluate(FIT))
        shot(p, 't8-' + name)
    check('no page errors', not errs, str(errs[:3]))
    check('nothing is asked from outside', not strays, str(strays[:3]))
    b.close()

server.shutdown()
if failed:
    print('FAILED:', failed)
    sys.exit(1)
print('ok tycoon: six ranks, the days of the head, old saves, sizes')
