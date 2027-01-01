"""독도 바다 낚시를 실제 브라우저로 확인합니다: 도구 고르기, 바다마다 다른 노는 법, 놓친 뒤의 단추, 판 끝 이름 칸, 옛 기록.
usage: python tests/fishing-browser.py [chromium|webkit|firefox]"""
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
failed, strays, errs = [], [], []
S = 'DokdoFishing.test.s'


def check(name, cond, extra=''):
    print(('ok   ' if cond else 'FAIL ') + name, extra, flush=True)
    if not cond:
        failed.append(name)


def until(pg, js, timeout=10000):
    for _ in range(timeout // 50):
        if pg.evaluate(js):
            return True
        pg.wait_for_timeout(50)
    return False


def shot(pg, name):
    if shots:
        pg.screenshot(path=os.path.join(shots, name + '.png'))


def guard(route):
    url = route.request.url
    if url.startswith(base + '/') or url.startswith(('data:', 'blob:')):
        route.continue_()
    else:
        strays.append(url)
        route.abort()


def hold(pg, sel):
    r = pg.locator(sel).bounding_box()
    pg.mouse.move(r['x'] + r['width'] / 2, r['y'] + r['height'] / 2)
    pg.mouse.down()


def label(pg):
    return pg.evaluate("document.querySelector('#b-main span').textContent")


OLD = {'dk-fish-dex': {'jari': 7, 'jeonbok': 2, 'hokdom': 1}, 'dk-fish-hall': [{'name': '가람', 'score': 649, 'kinds': 5, 'date': '12/1'}],
       'dk-fish-prog': {'xp': 2600, 'unlocked': ['A', 'B', 'C', 'D'], 'badges': {'first': '2026-11-1'}, 'mission': {}, 'coachDone': True}}
FIT = "document.documentElement.scrollWidth<=innerWidth"
with sync_playwright() as pw:
    exe = os.environ.get('CHROMIUM_EXECUTABLE') if engine == 'chromium' else None
    b = getattr(pw, engine).launch(**({'executable_path': exe} if exe else {}))
    blank = re.sub(r"(apiUrl|gaId):'[^']*'", r"\1:''", (ROOT / 'assets/site-config.js').read_text(encoding='utf-8'))

    def page(w, h, old):
        ctx = b.new_context(viewport={'width': w, 'height': h}, has_touch=True)
        ctx.route('**/*', guard)
        ctx.route('**/assets/site-config.js', lambda r: r.fulfill(body=blank, content_type='text/javascript'))
        if old:
            ctx.add_init_script('if(!localStorage.getItem("dk-fish-dex"))for(const [k,v] of Object.entries(' + json.dumps(OLD) + '))localStorage.setItem(k,JSON.stringify(v))')
        pg = ctx.new_page()
        pg.on('pageerror', lambda e: (errs.append(str(e)), print('ERR', e)))
        pg.goto(base + '/fishing.html')
        pg.wait_for_selector('#go')
        return ctx, pg

    # 처음 하는 아이: 얕은 바다만 열려 있다
    ctx, pg = page(390, 844, False)
    check('the start button is on the first screen', pg.evaluate("document.getElementById('go').getBoundingClientRect().bottom<=innerHeight"))
    check('three tools and four seas are made, only the first sea is open', pg.locator('#tools .f-tool').count() == 3 and pg.locator('#seas .f-sea').count() == 4 and pg.locator('#seas .locked').count() == 3)
    shot(pg, '0-start-new')
    pg.locator('#go').click()
    pg.wait_for_timeout(900)
    check('the first round starts in the shallow sea', until(pg, f"{S}.st==='play'&&{S}.target==='A'"))
    pg.locator('#seas .f-sea').nth(3).click()
    check('a locked sea stays locked', pg.evaluate(f"{S}.target") == 'A')
    hold(pg, '#b-main')
    check('holding lowers the line', until(pg, f"{S}.hookY>60"))
    pg.mouse.up()
    pg.wait_for_timeout(300)
    shot(pg, '1-shallow')
    # 놓친 뒤: 바늘이 배로 올라오면 단추가 '내리기'로 돌아온다
    pg.evaluate("DokdoFishing.test.bite('jari')")
    pg.locator('#b-main').click()
    check('the strike opens the green-bar game', until(pg, f"{S}.st==='fight'"))
    for _ in range(80):
        if pg.evaluate(f"{S}.st") != 'fight':
            break
        pg.evaluate("document.getElementById('b-main').dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}))")
        pg.wait_for_timeout(40)
    check('three misses lose it', pg.evaluate(f"{S}.st") == 'play')
    check('the button shows the line coming up', label(pg) == '줄 감는 중', label(pg))
    check('and goes back to Drop by itself', until(pg, f"{S}.hookY===0&&!{S}.autoUp", 4000) and until(pg, "document.querySelector('#b-main span').textContent==='내리기'", 1000), label(pg))
    # 사진 생물은 바늘에 걸지 않는다
    bait = pg.evaluate("JSON.parse(localStorage.getItem('dk-fish-prog'))?.bait?.used||0")
    pg.evaluate("DokdoFishing.test.bite('doldom')")
    check('a young fish is a photo', label(pg) == '사진기!', label(pg))
    check('and costs no bait', pg.evaluate("JSON.parse(localStorage.getItem('dk-fish-prog'))?.bait?.used||0") == bait)
    ctx.close()

    for w, h in ((390, 844), (320, 568)):
        ctx, pg = page(w, h, True)
        check(f'the page fits ({w})', pg.evaluate(FIT))
        big = pg.evaluate("[...document.querySelectorAll('#tools button,#go')].every(b=>b.getBoundingClientRect().height>=44&&b.scrollWidth<=b.clientWidth+1)")
        check(f'every choice is big enough and not cut ({w})', big)
        shot(pg, f'2-start-{w}')
        pg.locator('#tools .f-tool').nth(2).click()
        check(f'the lamp is chosen and kept ({w})', pg.evaluate("JSON.parse(localStorage.getItem('dk-fish-prog')).tool") == 'lamp')
        pg.locator('#go').click()
        until(pg, f"{S}.st==='play'")
        pg.wait_for_timeout(900)  # 화면이 낚시판으로 부드럽게 내려가는 동안
        check(f'the sea choices fit in one row and the whole board is on the screen ({w})', pg.evaluate("[...document.querySelectorAll('#seas button')].every(b=>{const r=b.getBoundingClientRect();return r.height>=44&&b.scrollWidth<=b.clientWidth+1})&&document.getElementById('b-main').getBoundingClientRect().bottom<=innerHeight"), pg.evaluate("document.getElementById('box').clientHeight"))
        # 대황 숲
        pg.locator('#seas .f-sea').nth(1).click()
        hold(pg, '#b-main')
        check(f'holding reaches the kelp forest ({w})', until(pg, f"{S}.st==='forest'", 5000))
        pg.mouse.up()
        check(f'two side buttons take the place of the big one ({w})', pg.evaluate("document.getElementById('b-main').hidden&&!document.getElementById('b-pair').hidden"))
        x0 = pg.evaluate(f'{S}.way.x')
        until(pg, f'{S}.way.wait<=0', 4000)
        hold(pg, '#b-r')
        pg.wait_for_timeout(250)
        pg.mouse.up()
        x1 = pg.evaluate(f'{S}.way.x')
        r = pg.locator('#sea').bounding_box()
        pg.mouse.move(r['x'] + 20, r['y'] + 60)
        pg.mouse.down()
        pg.wait_for_timeout(250)
        pg.mouse.up()
        x2 = pg.evaluate(f'{S}.way.x')
        check(f'the line steers right and left ({w})', x1 > x0 + .05 and x2 < x1 - .05, f'{x0:.2f} {x1:.2f} {x2:.2f}')
        shot(pg, f'3-forest-{w}')
        # 길을 곧게 펴 두고 끝까지 내려가기(비켜 가는 누름은 위에서 확인했다)
        pg.evaluate(f"(()=>{{const f={S}.way;f.rows.fill(f.x);for(const q of f.items){{q.x=f.x;q.gone=false}}}})()")
        check(f'the photos come back on one card ({w})', until(pg, "!document.getElementById('catch').hidden", 30000) and pg.evaluate(f'{S}.score') > 0, pg.evaluate("document.querySelector('#catch-card h2')?.textContent"))
        pg.wait_for_timeout(700)
        shot(pg, f'4-photos-{w}')
        check(f'the card button is in sight ({w})', w < 390 or pg.evaluate("document.querySelector('#catch-card .primary').getBoundingClientRect().bottom<=innerHeight"))
        pg.locator('#catch-card .primary').click()
        check(f'the card closes and the round goes on ({w})', until(pg, f"{S}.st==='play'&&document.getElementById('catch').hidden"))
        # 가지초: 힘 겨루기
        pg.locator('#seas .f-sea').nth(2).click()
        pg.evaluate("DokdoFishing.test.bite('bangeo')")
        pg.wait_for_timeout(600)
        pg.locator('#b-main').click()
        check(f'a Gajicho fish starts a tug ({w})', until(pg, f"{S}.st==='tug'", 2000))
        pg.evaluate(f'Object.assign({S}.way,{{run:false,t:9,ten:.1}})')
        d0 = pg.evaluate(f'{S}.way.dist')
        hold(pg, '#b-main')
        pg.wait_for_timeout(700)
        d1 = pg.evaluate(f'{S}.way.dist')
        pg.evaluate(f'Object.assign({S}.way,{{run:true,t:9}})')
        t0 = pg.evaluate(f'{S}.way.ten')
        pg.wait_for_timeout(250)
        t1 = pg.evaluate(f'{S}.way.ten')
        shot(pg, f'5-tug-{w}')
        pg.mouse.up()
        pg.wait_for_timeout(300)
        t2 = pg.evaluate(f'{S}.way.ten')
        check(f'pulling when tired brings it in, a run tightens the line, letting go loosens it ({w})', d1 < d0 - .05 and t1 > t0 and t2 < t1, f'{d0:.2f}>{d1:.2f} {t0:.2f} {t1:.2f} {t2:.2f}')
        pg.evaluate(f'Object.assign({S}.way,{{run:false,t:9,dist:.02,ten:.1}})')
        hold(pg, '#b-main')
        check(f'it is recorded and released ({w})', until(pg, "!document.getElementById('catch').hidden", 3000) and pg.evaluate("document.querySelector('#catch-card .primary').textContent") == '기록하고 놓아주기')
        pg.mouse.up()
        pg.wait_for_timeout(700)
        shot(pg, f'5b-release-{w}')
        pg.locator('#catch-card .primary').click()
        # 독도새우 바다
        pg.locator('#seas .f-sea').nth(3).click()
        pg.wait_for_timeout(600)
        until(pg, f'!{S}.autoUp', 4000)
        hold(pg, '#b-main')
        check(f'holding reaches the dark sea ({w})', until(pg, f"{S}.st==='dark'", 6000))
        pg.mouse.up()
        check(f'the trap waits for a light ({w})', pg.evaluate("document.getElementById('b-r').disabled"))
        pos = pg.evaluate(f"(()=>{{const f={S}.way,q=f.shrimp[0];f.shrimp.forEach(s=>s.vx=s.vy=0);const r=document.getElementById('sea').getBoundingClientRect();return [r.x+q.x*r.width,r.y+q.y*r.width]}})()")
        pg.mouse.click(*pos)
        pg.wait_for_timeout(700)
        pg.locator('#b-l').click()
        pg.wait_for_timeout(200)
        shot(pg, f'6-dark-{w}')
        # 불빛 안은 밝고 바깥은 어둡다
        px = pg.evaluate(f"(()=>{{const c=document.getElementById('sea'),f={S}.way,k=c.width,g=c.getContext('2d'),at=(x,y)=>{{const d=g.getImageData(Math.round(x*k),Math.round(y*k),1,1).data;return d[0]+d[1]+d[2]}},s=f.r*.6;return [Math.max(at(f.x,f.y-s),at(f.x,f.y+s)),at(f.x>.5?.03:.97,f.high*.5)]}})()")
        check(f'the light really shows the sea ({w})', px[0] > px[1] + 40, str(px))
        check(f'a light is spent ({w})', pg.evaluate(f'{S}.way.lights') == 3, pg.evaluate("document.querySelector('#b-l small').textContent"))
        pg.locator('#b-r').click()
        check(f'a trap on the shrimp finds it ({w})', until(pg, "!document.getElementById('catch').hidden", 2000))
        pg.wait_for_timeout(700)
        pg.locator('#catch-card .primary').click()
        # 판 끝
        pg.evaluate('DokdoFishing.test.end()')
        pg.wait_for_timeout(200)
        pg.locator('#end').scroll_into_view_if_needed()
        shot(pg, f'7-end-{w}')
        check(f'the name box is not cut ({w})', pg.evaluate("(()=>{const n=document.getElementById('nick'),c=document.createElement('canvas').getContext('2d'),s=getComputedStyle(n);c.font=s.font;return c.measureText(n.placeholder).width<=n.clientWidth-parseFloat(s.paddingLeft)*2})()"))
        pg.fill('#nick', '바다')
        pg.locator('#save-btn').click()
        hall = pg.evaluate("JSON.parse(localStorage.getItem('dk-fish-hall'))")
        dex = pg.evaluate("JSON.parse(localStorage.getItem('dk-fish-dex'))")
        check(f'old hall and guide records stay ({w})', any(x['name'] == '가람' and x['score'] == 649 for x in hall) and len(hall) == 2 and dex['jari'] == 7 and dex['jeonbok'] >= 2 and dex['hokdom'] == 1, json.dumps(hall, ensure_ascii=False))
        check(f'nothing spills over the side ({w})', pg.evaluate(FIT))
        # 미끼가 없어도 시작한 판은 끝까지
        if w == 390:
            pg.evaluate("(()=>{document.querySelector('#again').click()})()")
            until(pg, f"{S}.st==='play'")
            pg.evaluate("DokdoLanguage.set('en')")
            pg.wait_for_timeout(200)
            check('English covers the new choices', pg.evaluate("![...document.querySelectorAll('#seas button,#tools2 button,#b-main')].some(b=>/[가-힣]/.test(b.textContent))"))
            pg.evaluate('DokdoFishing.test.enterForest()')
            pg.wait_for_timeout(300)
            shot(pg, '8-forest-en')
            check('and the side buttons', pg.evaluate("!/[가-힣]/.test(document.getElementById('b-pair').textContent)"))
        ctx.close()
    # 미끼가 한 개 남은 판: 다 써도 판이 이어진다
    ctx, pg = page(1280, 800, True)
    pg.evaluate("(()=>{const p=JSON.parse(localStorage.getItem('dk-fish-prog'));p.bait={day:DokdoFishing.kstDay(Date.now()),used:9};localStorage.setItem('dk-fish-prog',JSON.stringify(p))})()")
    pg.reload()
    pg.wait_for_selector('#go')
    pg.locator('#go').click()
    until(pg, f"{S}.st==='play'")
    for _ in range(2):
        pg.evaluate('DokdoFishing.test.enterDark()')
        pg.wait_for_timeout(200)
    check('running out of bait does not end the round', pg.evaluate(f"{S}.st") == 'dark' and pg.evaluate("document.getElementById('nobait').hidden&&document.getElementById('end').hidden") and pg.evaluate("JSON.parse(localStorage.getItem('dk-fish-prog')).bait.used") == 10)
    shot(pg, '9-dark-wide')
    ctx.close()
    check('no page errors', not errs, str(errs[:3]))
    check('nothing is asked from outside', not strays, str(strays[:3]))
    b.close()

server.shutdown()
if failed:
    print('FAILED:', failed)
    sys.exit(1)
print('ok fishing: tools, four seas, photos, tug, lights and traps, old records')
