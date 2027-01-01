"""게임장 첫 화면, 바다 청소의 새 규칙, 삽살개 달리기를 실제 누름으로 확인한다. 바깥 주소는 모두 막는다."""
import functools, http.server, json, os, re, sys, threading
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
SHOTS = os.environ.get('SHOTS')


class Handler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args): pass

    def do_GET(self):
        if self.path.split('?')[0].endswith('/assets/site-config.js'):
            body = re.sub(r"(apiUrl|gaId):'[^']*'", r"\1:''", (ROOT / 'assets/site-config.js').read_text(encoding='utf-8')).encode()
            self.send_response(200)
            self.send_header('Content-Type', 'application/javascript')
            self.send_header('Content-Length', str(len(body)))
            self.end_headers()
            self.wfile.write(body)
        else:
            super().do_GET()


server = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Handler, directory=str(ROOT)))
threading.Thread(target=server.serve_forever, daemon=True).start()
base = f'http://127.0.0.1:{server.server_port}'
passed, errs = [], []


def check(name, ok, detail=''):
    assert ok, f'{name} {detail}'
    passed.append(name)
    print('PASS', name, flush=True)


def until(pg, expression, ms=8000):
    for _ in range(ms // 50):
        if pg.evaluate(expression):
            return True
        pg.wait_for_timeout(50)
    return False


SAVE = "JSON.parse(localStorage.getItem(DokdoGames.KEY))"
GAME = SAVE + '.active.game'
FITS = "document.documentElement.scrollWidth<=innerWidth&&(()=>{const d=document.getElementById('player-dialog');return !d.open||d.scrollWidth<=d.clientWidth+1})()"

with sync_playwright() as pw:
    engine = sys.argv[1] if len(sys.argv) > 1 else 'chromium'
    exe = os.environ.get('CHROMIUM_EXECUTABLE') if engine == 'chromium' else None
    b = getattr(pw, engine).launch(**({'executable_path': exe} if exe else {}))

    def page(w=390, h=844):
        ctx = b.new_context(viewport={'width': w, 'height': h}, has_touch=True)
        ctx.route('**/*', lambda r: r.continue_() if r.request.url.startswith(base + '/') else r.abort())
        pg = ctx.new_page()
        pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.goto(base + '/games.html')
        pg.wait_for_selector('#gift-list .gift')
        return pg

    def setup(pg, script):
        pg.evaluate("()=>{const G=DokdoGames,s=G.fresh();" + script + ";localStorage.setItem(G.KEY,JSON.stringify(s))}")
        pg.reload()
        pg.wait_for_selector('#gift-list .gift')

    def shot(pg, name):
        if SHOTS:
            Path(SHOTS).mkdir(parents=True, exist_ok=True)
            pg.screenshot(path=f'{SHOTS}/{name}.png')

    def drop(pg, piece, x, y):
        moves = pg.evaluate(GAME + '.moves')
        pg.locator(f'[data-piece="{piece}"]').tap()
        pg.locator(f'.cell[data-x="{x}"][data-y="{y}"]').tap()
        assert until(pg, f'{GAME}.moves==={moves + 1}'), 'move not saved'

    # 첫 화면
    pg = page()
    check('a first visit has one game for today and nothing to resume', pg.locator('.today-card').is_visible() and pg.locator('#resume').is_hidden())
    check('today is a game from the list with a picture', pg.evaluate("DokdoGames.todayGame()===document.querySelector('.today-card').dataset.today&&!!document.querySelector('#today-art').firstElementChild"))
    check('eleven shortcuts stand in three groups', pg.evaluate("[...document.querySelectorAll('.quick-group')].map(g=>g.querySelectorAll('.quick').length).join()") == '4,4,3')
    check('shortcuts are large enough and letters are readable', pg.evaluate("[...document.querySelectorAll('.quick,.today-card')].every(e=>e.getBoundingClientRect().height>=44)&&[...document.querySelectorAll('main *')].filter(e=>!e.closest('svg')&&e.getClientRects().length&&[...e.childNodes].some(n=>n.nodeType===3&&n.nodeValue.trim())).every(e=>parseFloat(getComputedStyle(e).fontSize)>=14)"))
    check('the groups come before the island and the cards', pg.evaluate("(()=>{const y=s=>document.querySelector(s).getBoundingClientRect().top;return y('.today-card')<y('.quick-play')&&y('.quick-play')<y('#island')&&y('#island')<y('#games')})()"))
    pg.evaluate("localStorage.setItem('dk-jaridom-v1',JSON.stringify({best:82,sea:3,wins:0}))")
    setup(pg, "G.begin(s,'blocks')")
    check('a saved run and a game with a record can be resumed', pg.evaluate("[...document.querySelectorAll('.resume-item b')].map(e=>e.textContent).join()") == '독도 바다 청소,자리돔 대행진')
    pg.locator('[data-language-toggle]').tap()
    check('no Korean is left on the English first screen', until(pg, "document.querySelector('.today-card small').textContent==='Today’s pick'") and pg.evaluate("(()=>{const w=document.createTreeWalker(document.querySelector('main'),4),o=[];let n;while(n=w.nextNode())if(/[가-힣]/.test(n.nodeValue)&&n.parentElement.getClientRects().length)o.push(n.nodeValue.trim());return o.join('|')})()") == '')
    pg.locator('[data-language-toggle]').tap()
    pg.locator('.resume-item').first.tap()
    check('resuming opens the saved run without a ticket', until(pg, "document.getElementById('player-dialog').open") and pg.evaluate(SAVE + '.used') == 1)
    check('everything fits at 390', pg.evaluate(FITS))

    # 밀물
    pg = page()
    setup(pg, "s.growth.cleanup=4;const g=G.begin(s,'blocks').active.game;g.pieces=[0,0,0];g.spawn=2")
    pg.locator('.q-blocks').tap()
    check('the tide shows how soon it comes and its next row', until(pg, "document.getElementById('tide-count').textContent==='밀물까지 2번'") and pg.locator('#tide-cells i.full').count() == 3)
    check('a new rule is told once in one line', '한 줄이 밀려와요' in pg.inner_text('#blocks-hint'))
    row = pg.evaluate(GAME + '.bag')
    drop(pg, 0, 0, 2)
    drop(pg, 1, 2, 2)
    check('on the last count the announced row comes in from below', pg.evaluate(GAME + '.board[7]') == row and pg.evaluate(GAME + '.net') == [4, 6], str(pg.evaluate(GAME + '.board')))
    shot(pg, 'tide')
    setup(pg, "s.growth.cleanup=4;const g=G.begin(s,'blocks').active.game;g.pieces=[0,0,0];g.spawn=1;g.board[0][0]=1")
    pg.locator('.q-blocks').tap()
    until(pg, "document.getElementById('player-dialog').open")
    check('a filled top row is warned about', '맨 윗줄' in pg.inner_text('#blocks-hint'))
    drop(pg, 0, 3, 3)
    check('an overflow takes time, not the run', pg.evaluate(GAME + '.remainingMs') < 281000 and pg.evaluate(GAME + '.over') is False and '20초' in pg.inner_text('#game-toast') and pg.evaluate("document.getElementById('game-toast').closest('dialog')!==null"))

    # 엉킨 그물, 무거운 타이어
    setup(pg, "s.growth.cleanup=8;const g=G.begin(s,'blocks').active.game;g.board[7]=[1,1,1,1,1,1,1,0];g.board[6]=[0,1,1,1,1,1,1,1];g.pieces=[0,0,0]")
    pg.locator('.q-blocks').tap()
    until(pg, "document.getElementById('player-dialog').open")
    drop(pg, 0, 7, 7)
    check('half a tangled net still holds Gangchi', pg.evaluate(GAME + '.rescued') == 0 and pg.evaluate(GAME + '.net') == [4, 6] and '풀렸어요' in pg.inner_text('#game-toast'))
    drop(pg, 1, 0, 6)
    check('clearing the other half sets it free', pg.evaluate(GAME + '.rescued') == 1)
    setup(pg, "s.growth.cleanup=12;const g=G.begin(s,'blocks').active.game;g.board[7]=[1,5,1,1,1,1,1,0];g.objects=[[1,7]];g.pieces=[0,0,0]")
    pg.locator('.q-blocks').tap()
    until(pg, "document.getElementById('player-dialog').open")
    check('a heavy tire is marked with a two', pg.inner_text('.cell.heavy .heavy-mark') == '2')
    shot(pg, 'tire')
    drop(pg, 0, 7, 7)
    check('the first clear leaves the tire in place, now light', pg.evaluate(GAME + '.board[7].filter(Boolean).length') == 1 and pg.locator('.cell.heavy').count() == 0)

    # 옛 저장: 새 칸이 없는 9단계 판과, 강치·경비대가 장애물이던 달리기
    setup(pg, "s.growth.cleanup=8;const g=G.begin(s,'blocks').active.game;delete g.from")
    pg.locator('.q-blocks').tap()
    check('a run saved before the new rules opens as it was', until(pg, "document.getElementById('player-dialog').open") and pg.locator('#mission-rule').is_hidden())
    setup(pg, "s.best.runner=99;const g=G.begin(s,'runner').active.game;delete g.easy;g.spawn=99;g.objects=[{kind:'guard',x:260,w:34,h:70,passed:false}]")
    pg.locator('.q-runner').tap()
    until(pg, "document.getElementById('player-dialog').open")
    pg.locator('#runner-resume').tap()
    check('the guard in an old run cheers instead of stopping the dog', until(pg, "[...document.querySelectorAll('.feedback-label')].some(e=>e.textContent.includes('응원'))", 3000))
    pg.wait_for_timeout(2600)
    pg.locator('#runner-pause').tap()
    check('and the run goes on', until(pg, GAME + '.elapsed>1') and pg.evaluate(GAME + '.over') is False)

    # 연습과 첫 라운드
    pg = page()
    pg.locator('.q-runner').tap()
    check('the first run is practice and uses no ticket', until(pg, "document.getElementById('player-dialog').open") and pg.evaluate(SAVE + '.used') == 0 and '연습 1/3' in pg.inner_text('#game-toast'))
    pg.locator('#runner-resume').tap()
    pg.wait_for_timeout(5500)
    check('a child who only watches is still running after five seconds', pg.evaluate("document.getElementById('game-result').hidden"))
    check('standing still does end the run', until(pg, "!document.getElementById('game-result').hidden", 70000))
    check('two practice runs are left', '연습 2판' in pg.inner_text('#result-again') and pg.evaluate("DokdoGames.tickets(" + SAVE + ")") == 3)

    # 톡과 꾹: 같은 나뭇가지를 두 번
    HOLD = "new PointerEvent('pointerdown',{bubbles:true,cancelable:true})"
    for name, hold, over in (('a tap passes under the branch', 70, False), ('a hold touches it', 600, True)):
        setup(pg, "s.best.runner=99;const g=G.begin(s,'runner').active.game;g.round=2;g.easy=0;g.spawn=99;g.objects=[{kind:'flower',x:330,w:34,h:34,passed:false},{kind:'gull',id:'branch',x:287,w:120,h:0,y:156,passed:false}]")
        pg.locator('.q-runner').tap()
        until(pg, "document.getElementById('player-dialog').open")
        pg.locator('#runner-resume').tap()
        pg.evaluate("([hold])=>new Promise(done=>{const b=document.getElementById('runner-jump');setTimeout(()=>{b.dispatchEvent(" + HOLD + ");setTimeout(()=>{document.dispatchEvent(new PointerEvent('pointerup',{bubbles:true}));done()},hold)},520)})", [hold])
        # 부딪히는 쪽은 느린 기계에서도 결과가 뜰 때까지 기다리고, 지나가는 쪽은 끝나지 않는지 지켜본다
        if over:
            until(pg, "!document.getElementById('game-result').hidden")
        else:
            pg.wait_for_timeout(1500)
        ended = not pg.evaluate("document.getElementById('game-result').hidden")
        check(name, ended == over, pg.inner_text('#result-title') if ended else '')
    check('the result names what was touched', pg.inner_text('#result-title') == '낮은 나뭇가지에 닿았어요')

    # 작은 휴대폰과 컴퓨터
    for w, h in ((320, 568), (390, 844), (1280, 800)):
        pg = page(w, h)
        check(f'the first screen fits at {w}', pg.evaluate(FITS))
        for kind, script in (('blocks', "s.growth.cleanup=17;G.begin(s,'blocks')"), ('runner', "s.best.runner=9;const g=G.begin(s,'runner').active.game;g.round=10")):
            setup(pg, script)
            pg.locator('.q-' + kind).click()
            until(pg, "document.getElementById('player-dialog').open")
            check(f'{kind} fits at {w}', pg.evaluate(FITS))
    check('no browser errors', not errs, str(errs))
    b.close()
server.shutdown()
print(json.dumps({'passed': len(passed)}))
