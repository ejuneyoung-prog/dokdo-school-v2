"""독도 노래 타자연습: 조합 신호 없는 한글 자판, 엉터리 완주 막기, 새 방식 네 절을 실제 브라우저로 확인합니다.
usage: python tests/typing-browser.py [chromium|webkit|firefox]"""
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
failed = []


def check(name, cond, extra=''):
    print(('ok   ' if cond else 'FAIL ') + name, extra, flush=True)
    if not cond:
        failed.append(name)


def unconfigured():
    return re.sub(r"(apiUrl|gaId):'[^']*'", r"\1:''", (ROOT / 'assets/site-config.js').read_text(encoding='utf-8'))


# 조합 신호 없이 글자를 지우고 다시 넣는 자판 흉내: ㅅ → (지움) → 사 → (지움) → 삼
PHONE = """line=>{const inp=document.getElementById('typing'),CHO='ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ';
 const fire=(type,data)=>inp.dispatchEvent(new InputEvent('input',{bubbles:true,inputType:type,data,isComposing:false}));
 const start=document.getElementById('s-prog').textContent;let typed='';
 for(const ch of line){const c=ch.codePointAt(0)-0xAC00,list=c<0||c>11171?[ch]:[CHO[Math.floor(c/588)],String.fromCodePoint(0xAC00+c-c%28),...(c%28?[ch]:[])];
  list.forEach((x,i)=>{if(document.getElementById('s-prog').textContent!==start)return;if(i){inp.value=typed;fire('deleteContentBackward',null);}inp.value=typed+x;fire('insertText',x);});typed+=ch;}}"""

with sync_playwright() as pw:
    exe = os.environ.get('CHROMIUM_EXECUTABLE') if engine == 'chromium' else None
    b = getattr(pw, engine).launch(**({'executable_path': exe} if exe else {}))
    strays, errs = [], []

    def guard(route):
        url = route.request.url
        if url.startswith(base + '/') or url.startswith(('data:', 'blob:')):
            route.continue_()
        else:
            strays.append(url)
            route.abort()

    def fresh(w, h):
        c = b.new_context(viewport={'width': w, 'height': h}, has_touch=True, **({'is_mobile': True} if engine != 'firefox' else {}))
        c.route('**/*', guard)
        c.route('**/assets/site-config.js', lambda r: r.fulfill(body=unconfigured(), content_type='text/javascript'))
        p = c.new_page()
        p.on('pageerror', lambda e: errs.append(str(e)))
        p.goto(base + '/typing.html')
        p.wait_for_selector('.song')
        return c, p

    def shot(p, name):
        if os.environ.get('SHOT_DIR'):
            p.screenshot(path=os.path.join(os.environ['SHOT_DIR'], name + '.png'))

    text = lambda p, i: p.evaluate("i=>document.getElementById(i).textContent", i)
    wipe = lambda p: p.evaluate("()=>{const i=document.getElementById('typing');i.value='';i.dispatchEvent(new InputEvent('input',{bubbles:true,inputType:'deleteContentBackward'}))}")

    # 1. 지금의 보고 치기
    c, p = fresh(390, 844)
    check('the new way is chosen first', p.evaluate("document.querySelector('[data-way=story]').getAttribute('aria-pressed')") == 'true')
    p.evaluate("localStorage.setItem('dk-type-hall',JSON.stringify({korea:[{name:'이장',cpm:312,acc:97,date:'12/20'}]}))")
    p.reload()
    p.wait_for_selector('.song')
    check('the old hall of fame row is still there', '이장' in text(p, 'hall-list') and '312' in text(p, 'hall-list'))
    p.click('[data-way=copy]')
    lines = p.evaluate("DokdoTyping.SONGS[0].lines.map(l=>l[0])")
    check('copy typing keeps all 35 lines', text(p, 's-prog') == '0/35' and not p.is_visible('#part'))
    p.fill('#typing', 'a')
    p.press('#typing', 'Enter')
    check('junk plus Enter stays on the line', text(p, 's-prog') == '0/35' and '빠진 글자' in text(p, 'say'), text(p, 'say'))
    p.click('#restart')
    p.evaluate(PHONE, lines[0])
    check('a line typed without composition signals moves on', text(p, 's-prog') == '1/35', text(p, 's-prog'))
    check('and it is 100% accurate', text(p, 's-acc') == '100%', text(p, 's-acc'))
    for line in lines[1:]:
        p.evaluate(PHONE, line)
    check('the whole song without composition signals is 100%', text(p, 's-acc') == '100%' and p.is_visible('#save-form'), text(p, 's-acc') + ' ' + text(p, 's-prog'))
    p.fill('#nick', '섬')
    p.click('#save-btn')
    hall = p.evaluate("JSON.parse(localStorage.getItem('dk-type-hall')).korea.map(r=>r.name).sort()")
    check('the copy run enters the hall next to the old row', hall == ['섬', '이장'], str(hall))

    # 2. 새 방식 네 절
    p.click('[data-way=story]')
    p.click('.song')
    p.wait_for_timeout(200)
    shot(p, 'part1')
    check('part 1: copy', '1 보고 치기' in text(p, 'part-name'))
    seen = []
    target = lambda: p.evaluate("[...document.querySelectorAll('#target .c,#target .y,#target .n,#target .h,#target .cur')].map(e=>e.textContent).join('')")
    sheet = p.evaluate("[...new Set(DokdoTyping.SONGS[0].lines.map(l=>l[0]))]")
    hint = lambda s: p.evaluate("s=>[...s].map((c,i)=>DokdoTyping.hintOf(s,i)).join('')", s)
    hints = {hint(s): s for s in sheet}
    def answer():
        shown = target()
        if shown in sheet:
            return shown
        ok = [s for s in sheet if len(s) == len(shown) and all(a == b or a == h for a, b, h in zip(shown, s, hint(s)))]
        return ok[0]
    while '1 ' == text(p, 'part-name')[:2]:
        p.evaluate(PHONE, answer())
    check('part 2: blanks with first sounds', '2 빈칸' in text(p, 'part-name') and p.evaluate("document.querySelectorAll('#target .h').length") > 0, target())
    check('the next line is not given away', not p.is_visible('#next'))
    shot(p, 'part2')
    full = answer()
    at = p.evaluate("[...document.querySelectorAll('#target span')].findIndex(e=>e.className.startsWith('h'))")
    p.evaluate(PHONE, full[:at] + '뷁뷁')
    check('a wrong blank shows the word again', p.evaluate("document.querySelectorAll('#target .h').length") == 0 and '이 낱말' in text(p, 'say'), text(p, 'say'))
    wipe(p)
    p.evaluate(PHONE, full)
    p.click('#peek')
    check('the peek button shows the word', p.evaluate("document.querySelectorAll('#target .h').length") == 0 and not p.is_visible('#peek'))
    while '2 ' == text(p, 'part-name')[:2]:
        p.evaluate(PHONE, answer())
    check('part 3: three lines to pick from', p.evaluate("document.querySelectorAll('#picks button').length") == 3 and '3 이어질' in text(p, 'part-name'))
    shot(p, 'part3')
    first = True
    n = 0
    while '3 ' == text(p, 'part-name')[:2] and n < 12:
        n += 1
        prev = p.evaluate("document.querySelector('.t-prev').textContent")
        opts = p.evaluate("[...document.querySelectorAll('#picks button')].map(b=>b.lastChild.textContent)")
        right = next(s for i, s in enumerate(lines) if i and lines[i - 1] == prev and s in opts)
        i = opts.index(right)
        if first:
            p.locator('#picks button').nth((i + 1) % 3).click()
            check('a wrong pick still shows the right line', '이 줄이 이어져요' in text(p, 'say') and target() == right, text(p, 'say'))
            first = False
        elif n == 2:
            p.press('#typing', str(i + 1))
            check('number keys pick too', target() == right, target())
        else:
            p.locator('#picks button').nth(i).click()
        p.evaluate(PHONE, right)
    check('part 4: the tide bar', '4 흘러' in text(p, 'part-name') and p.is_visible('#drift'))
    p.evaluate(PHONE, answer())
    p.wait_for_timeout(1200)
    width = p.evaluate("parseFloat(document.getElementById('drift').firstElementChild.style.width)")
    check('the tide goes out while I wait', width < 99, str(width))
    shot(p, 'part4')
    for _ in range(300):
        if '흘러갔어요' in text(p, 'say'):
            break
        p.wait_for_timeout(100)
    check('a late line can still be finished', '흘러갔어요' in text(p, 'say'), text(p, 'say'))
    while p.is_visible('#part'):
        p.evaluate(PHONE, answer())
    check('the end shows four parts', p.evaluate("document.querySelectorAll('#r-parts li').length") == 4 and not p.is_visible('#save-form'))
    shot(p, 'result')
    kept = p.evaluate("[JSON.parse(localStorage.getItem('dk-type-story-v1')),JSON.parse(localStorage.getItem('dk-type-hall')).korea.length]")
    check('the new way is kept apart from the hall', kept[0]['rec']['korea']['all'] == 22 and kept[0]['rec']['korea']['ok'] < 22 and kept[1] == 2, json.dumps(kept, ensure_ascii=False))
    c.close()

    # 3. 작은 화면, 자판이 뜬 높이
    c, p = fresh(320, 568)
    p.click('.song')
    p.wait_for_timeout(400)
    p.set_viewport_size({'width': 320, 'height': 330})
    p.evaluate("document.querySelector('.t-lines').scrollIntoView({block:'start'})")
    p.wait_for_timeout(200)
    box = p.evaluate("['target','mini','typing'].map(i=>{const r=document.getElementById(i).getBoundingClientRect();return r.top>=0&&r.bottom<=innerHeight})")
    check('with the keyboard up: line, my speed and the input are all visible', box == [True, True, True], str(box))
    shot(p, 'keyboard')
    check('nothing is wider than the phone', p.evaluate("document.documentElement.scrollWidth<=innerWidth"))
    small = p.evaluate("[...document.querySelectorAll('main button')].filter(e=>e.offsetParent&&e.getBoundingClientRect().height<43.5).map(e=>e.textContent)")
    check('buttons are at least 44px tall', small == [], str(small))
    p.click('[data-language-toggle]')
    check('English names the parts', '1 Copy' in text(p, 'part-name'), text(p, 'part-name'))
    c.close()
    check('no page errors', not errs, str(errs[:3]))
    check('nothing is asked from outside', not strays, str(strays[:3]))
    b.close()

server.shutdown()
if failed:
    print('FAILED:', failed)
    sys.exit(1)
print('ok typing: keyboards without composition, junk blocked, four new parts, records kept apart')
