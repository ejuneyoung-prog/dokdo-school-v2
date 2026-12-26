"""대문을 실제 브라우저로 확인합니다: 살아 있는 내 독도, 오늘의 한 문제, 놀이 바로 가기, 제한 안내, 다시 온 사람의 연속일.
usage: python tests/door-browser.py [chromium|webkit|firefox]"""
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
blank = re.sub(r"(apiUrl|gaId):'[^']*'", r"\1:''", (ROOT / 'assets/site-config.js').read_text(encoding='utf-8'))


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
        pg.screenshot(path=os.path.join(shots, name + '.png'), full_page=True)


def open_door(browser, width, height, **extra):
    ctx = browser.new_context(viewport={'width': width, 'height': height}, locale='ko-KR', timezone_id='Asia/Seoul', **extra)

    def guard(route):
        url = route.request.url
        if url.startswith(base + '/') or url.startswith(('data:', 'blob:')):
            route.continue_()
        else:
            strays.append(url)
            route.abort()
    ctx.route('**/*', guard)
    # 운영 저장소와 분석으로는 아무것도 나가지 않게 주소를 비운다.
    ctx.route('**/assets/site-config.js', lambda r: r.fulfill(body=blank, content_type='text/javascript'))
    pg = ctx.new_page()
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto(base + '/')
    until(pg, "typeof window.DokdoApp==='object'&&!!document.querySelector('.door-choice')")
    return ctx, pg


BOX = "(s=>{const r=document.querySelector(s).getBoundingClientRect();return {top:r.top,bottom:r.bottom,left:r.left,right:r.right,width:r.width,height:r.height}})"
STORED = "JSON.stringify(Object.keys(localStorage).sort().map(k=>[k,localStorage.getItem(k)]))"
PAINTED = "(()=>{const c=document.getElementById('door-island'),d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;const seen=new Set();for(let i=0;i<d.length;i+=4*997)seen.add(d[i]+','+d[i+1]+','+d[i+2]);return seen.size})()"

with sync_playwright() as pw:
    exe = os.environ.get('CHROMIUM_EXECUTABLE') if engine == 'chromium' else None
    b = getattr(pw, engine).launch(**({'executable_path': exe} if exe else {}))

    # 1. 처음 온 사람, 휴대폰
    ctx, pg = open_door(b, 390, 844, has_touch=True)
    check('my Dokdo is drawn at the top of the door', until(pg, PAINTED + '>20') and pg.evaluate(BOX + "('#door-island').width") > 300)
    start, quiz, games, grid = [pg.evaluate(BOX + f"('{s}')") for s in ('#v3-first-class', '#door-quiz', '#door-games', '.v3-choice-grid')]
    check('the start button comes first and sits on the first screen', start['bottom'] < quiz['top'] and start['bottom'] < 844, json.dumps(start))
    ways = "[...document.querySelectorAll('.door-way')].map(e=>{const r=e.getBoundingClientRect();return[r.left,r.top,r.right,r.bottom]})"
    apart = "(()=>{const h=document.querySelector('.door-hero').getBoundingClientRect(),w=" + ways + ";const bad=[];w.forEach((a,i)=>{if(a[0]<h.left||a[2]>h.right||a[1]<h.top||a[3]>h.bottom||a[3]-a[1]<44)bad.push('box '+i);w.forEach((b,j)=>{if(j>i&&a[0]<b[2]&&b[0]<a[2]&&a[1]<b[3]&&b[1]<a[3])bad.push(i+' over '+j)})});return bad})()"
    check('the school gate shows three places to go', pg.locator('.door-way span').all_inner_texts() == ['교실', '운동장', '독도 월드'])
    check('the signs stay inside the picture and apart from each other', pg.evaluate(apart) == [], json.dumps(pg.evaluate(apart)))
    check('the school picture is loaded', until(pg, "(i=>i.complete&&i.naturalWidth>0)(document.querySelector('.door-campus'))"))
    check('the signs lead to the right places', pg.evaluate("['play','world'].map(k=>document.getElementById('door-way-'+k).getAttribute('href'))") == ['./games.html', './camp/'])
    check('today’s question begins on the first screen', quiz['top'] < 844 and quiz['bottom'] <= games['top'] and games['bottom'] <= grid['top'])
    check('a newcomer sees no streak chips', pg.locator('#door-now').is_hidden())
    title = pg.locator('#door-quiz-title').inner_text()
    count = pg.locator('.door-choice').count()
    check('the question and three or four choices are shown', len(title) > 5 and count in (3, 4), f'{title} / {count}')
    small = pg.evaluate("[...document.querySelectorAll('#v3-entry a,#v3-entry button,#v3-entry summary')].filter(e=>e.getClientRects().length).map(e=>{const r=e.getBoundingClientRect();return [e.id||e.className,Math.round(r.width),Math.round(r.height)]}).filter(x=>x[1]<44||x[2]<44)")
    check('every control on the door is at least 44px', not small, json.dumps(small, ensure_ascii=False))
    check('the phone door has no sideways scroll', pg.evaluate('document.documentElement.scrollWidth<=innerWidth+1'))
    shot(pg, 'door-1-phone')

    # 제한 안내: 한 줄은 늘 보이고, 누르면 펼쳐진다
    check('the limit line is visible and says there is a limit', pg.locator('#guest-limit-title').is_visible() and '제한이 있어요' in pg.locator('#guest-limit-title').inner_text())
    check('the details stay folded until asked', pg.locator('#guest-limit-list').is_hidden() and pg.locator('#guest-limit-go').is_hidden())
    pg.locator('#guest-limit summary').click()
    check('opening it lists what is limited and offers the nickname button', '명예의 전당에 이름이 오르지 않아요' in pg.locator('#guest-limit-list').inner_text() and pg.locator('#guest-limit-go').is_visible())
    pg.locator('#guest-limit summary').click()

    # 오늘의 한 문제: 답하면 풀이와 출처가 나오고, 아무것도 저장하지 않는다
    before = pg.evaluate(STORED)
    pg.locator('.door-choice').first.click()
    check('answering shows the verdict', until(pg, "!document.getElementById('door-quiz-result').hidden"))
    state = pg.evaluate("({right:document.querySelectorAll('.door-choice.is-right').length,wrong:document.querySelectorAll('.door-choice.is-wrong').length,off:[...document.querySelectorAll('.door-choice')].every(b=>b.disabled),verdict:document.getElementById('door-quiz-verdict').className,mark:document.querySelector('.door-choice.is-right .door-key').textContent})")
    check('exactly one choice is marked right, by a symbol as well as colour', state['right'] == 1 and state['wrong'] == (0 if state['verdict'] == 'is-right' else 1) and state['off'] and state['mark'] == '✓', json.dumps(state))
    check('the explanation and its source follow', len(pg.locator('#door-quiz-explain').inner_text()) > 8 and pg.locator('#door-quiz-source').inner_text().startswith('출처 · '))
    check('the warm-up question says it is not recorded', '기록에는 남지 않아요' in pg.locator('#door-quiz-note').inner_text())
    check('the warm-up question stores nothing', pg.evaluate(STORED) == before)
    shot(pg, 'door-2-answered')

    # 영어로 바꿔도 답한 상태가 남고, 글이 바뀐다
    pg.locator('#v3-main-language').click()
    check('English labels replace the Korean ones', until(pg, "document.getElementById('door-quiz-tag').textContent==='Today’s Dokdo question'") and pg.locator('#door-game-tycoon').inner_text().replace('\n', ' ').strip().endswith('Dokdo Tycoon') and pg.locator('#door-games-note').is_visible())
    check('the answered question stays answered in English', pg.locator('.door-choice.is-right').count() == 1 and pg.locator('#door-quiz-source').inner_text().startswith('Source · '))
    check('the English door has no sideways scroll', pg.evaluate('document.documentElement.scrollWidth<=innerWidth+1'))
    pg.locator('#v3-main-language').click()
    until(pg, "document.getElementById('door-quiz-tag').textContent==='오늘의 독도 한 문제'")

    # 놀이 바로 가기
    links = pg.evaluate("[...document.querySelectorAll('.door-game')].map(a=>a.getAttribute('href'))")
    check('seven games are one tap away', links == [f'./{g}.html' for g in ('tycoon', 'gangchi', 'jaridom', 'night', 'fishing', 'rhythm', 'typing')], str(links))
    check('every game page answers', all(pg.request.get(base + '/' + link[2:]).status == 200 for link in links))

    # 이어서 수업으로: '문제 풀러 가기'와 같은 길
    pg.locator('#door-quiz-go').click()
    check('the question leads into the first class', until(pg, "document.getElementById('age-dialog').open"))
    ctx.close()

    # 2. 다시 온 사람: 연속일과 진도
    ctx, pg = open_door(b, 390, 844, has_touch=True)
    pg.evaluate("DokdoApp.mutate(s=>{s.m[920001]={att:1,cor:1};s.streak=3;s.lastDay=DokdoCore.dayKey(Date.now());})")
    pg.evaluate("document.dispatchEvent(new Event('dokdo:present'))")
    check('a returning learner sees the streak and progress', until(pg, "!document.getElementById('door-now').hidden") and '연속 3일' in pg.locator('#door-now').inner_text() and '/ 12 이야기' in pg.locator('#door-now').inner_text(), pg.locator('#door-now').inner_text().replace('\n', ' '))
    check('and is offered to continue', pg.locator('#v3-first-class').inner_text() == '이어서 시작하기')
    pg.evaluate("DokdoApp.mutate(s=>{s.lastDay=DokdoCore.addDays(DokdoCore.dayKey(Date.now()),-3);})")
    pg.evaluate("document.dispatchEvent(new Event('dokdo:present'))")
    check('a streak that has lapsed is not shown', until(pg, "!document.getElementById('door-now').textContent.includes('연속')") and '/ 12 이야기' in pg.locator('#door-now').inner_text())
    shot(pg, 'door-3-returning')
    ctx.close()

    # 교실 표지판은 배움 화면으로 들어간다
    ctx, pg = open_door(b, 390, 844, has_touch=True)
    pg.locator('#door-way-class').click()
    check('the classroom sign goes straight to the questions', until(pg, "document.getElementById('age-dialog').open"))
    check('only the age band is asked before the first question', pg.locator('#age-band').is_visible() and not pg.locator('#nickname').is_visible() and not pg.locator('#age-easy').is_visible())
    pg.locator('#age-band').select_option('14-16')
    pg.locator('#age-form [type=submit]').click()
    check('the first lesson opens right after it', until(pg, "!!(window.DokdoApp&&DokdoApp.lesson)"))
    pg.locator('#read-done').click()
    for _ in range(5):
        pg.locator('.answer-option[data-index="%s"]' % pg.evaluate('DokdoApp.lesson.answer')).click()
        pg.locator('#next-question').click()
    pg.wait_for_selector('#lesson-result', state='visible')
    check('the last screen gives a reason to come back tomorrow', '내일 오면 연속 2일' in pg.locator('#lesson-result .result-again').inner_text())
    ctx.close()

    # 3. 좁은 휴대폰과 움직임 줄이기
    ctx, pg = open_door(b, 320, 640, has_touch=True, reduced_motion='reduce')
    check('the 320px door has no sideways scroll', pg.evaluate('document.documentElement.scrollWidth<=innerWidth+1'))
    check('at 320px the signs still fit', pg.evaluate(apart) == [], json.dumps(pg.evaluate(apart)))
    pg.locator('#v3-main-language').click()
    check('the English signs fit at 320px too', until(pg, "document.querySelector('.door-way span').textContent==='Classroom'") and pg.evaluate(apart) == [], json.dumps(pg.evaluate(apart)))
    pg.locator('#v3-main-language').click()
    check('with reduced motion the island is still drawn', until(pg, PAINTED + '>20'))
    clipped = pg.evaluate("[...document.querySelectorAll('.door-game-name,.door-choice,#guest-limit-title')].filter(e=>e.scrollWidth>e.clientWidth+1).map(e=>e.textContent)")
    check('no door text is clipped at 320px', not clipped, json.dumps(clipped, ensure_ascii=False))
    ctx.close()

    # 4. 넓은 화면: 두 칸
    ctx, pg = open_door(b, 1280, 800)
    hero, welcome, quiz, games, start = [pg.evaluate(BOX + f"('{s}')") for s in ('.door-hero', '.v3-entry-welcome', '#door-quiz', '#door-games', '#v3-first-class')]
    check('on a wide screen the island sits beside the start button', hero['right'] <= welcome['left'] and start['bottom'] < 800)
    check('and the question sits beside the games', quiz['right'] <= games['left'] and quiz['top'] < 800 and games['top'] < 800)
    check('the wide door has no sideways scroll', pg.evaluate('document.documentElement.scrollWidth<=innerWidth+1'))
    shot(pg, 'door-4-wide')
    ctx.close()
    b.close()

server.shutdown()
check('no page errors', not errs, str(errs[:3]))
check('nothing left the page for another site', not strays, str(strays[:3]))
print('FAILED: ' + ', '.join(failed) if failed else 'all door checks passed')
sys.exit(1 if failed else 0)
