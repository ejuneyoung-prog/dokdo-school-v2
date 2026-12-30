#!/usr/bin/env python3
"""로그인하면 기록이 저절로 이어지는지, 남의 기록이 섞이지 않는지 실제 브라우저로 봅니다.

계정 서버는 이 시험 안에 만든 가짜입니다. 운영 서버로 가는 요청은 모두 가로채고,
site-config의 운영 주소는 비웁니다. usage: python tests/record-sync-browser.py [chromium|webkit]"""
import base64, functools, http.server, json, os, re, sys, threading, time
from pathlib import Path
from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
engine = sys.argv[1] if len(sys.argv) > 1 else 'chromium'
SHOTS = os.environ.get('SHOT_DIR')
HOST = 'https://cqlvhrodebmhxbrhlmzu.supabase.co'
SCHOOL, GAME = 'dokdo-korea-school-cinematic-v1', 'dokdo-island-play-v1'


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


server = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=str(ROOT)))
threading.Thread(target=server.serve_forever, daemon=True).start()
base = f'http://127.0.0.1:{server.server_port}'
rows, calls, asked = {}, [], []
ENABLED = True


def jwt(uid):
    part = lambda x: base64.urlsafe_b64encode(json.dumps(x).encode()).decode().rstrip('=')
    return '.'.join([part({'alg': 'HS256', 'typ': 'JWT'}), part({'sub': uid, 'exp': int(time.time()) + 3600}), 'c2ln'])


def user(uid):
    return {'id': uid, 'aud': 'authenticated', 'email': uid + '@example.com', 'app_metadata': {'provider': 'email'}, 'user_metadata': {}, 'created_at': '2026-01-01T00:00:00Z'}


def cloud(r):
    """가짜 계정 서버. 토큰의 주인에게 자기 행만 보여 주고, 차례가 어긋난 저장은 거절합니다."""
    req, url = r.request, r.request.url
    head = {'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*'}
    say = lambda body, status=200: r.fulfill(status=status, headers=head, body=json.dumps(body), content_type='application/json')
    if req.method == 'OPTIONS':
        return r.fulfill(status=204, headers={**head, 'access-control-allow-headers': req.headers.get('access-control-request-headers', '*')})
    path = url[len(HOST):]
    calls.append(req.method + ' ' + path.split('?')[0])
    if path.startswith('/auth/v1/token'):
        uid = json.loads(req.post_data)['email'].split('@')[0]
        return say({'access_token': jwt(uid), 'token_type': 'bearer', 'expires_in': 3600, 'expires_at': int(time.time()) + 3600, 'refresh_token': 'r-' + uid, 'user': user(uid)})
    token = req.headers.get('authorization', '').replace('Bearer ', '')
    try:
        uid = json.loads(base64.urlsafe_b64decode(token.split('.')[1] + '=='))['sub']
    except Exception:
        return say({'message': 'no token'}, 401)
    if path.startswith('/rest/'):
        asked.append(uid)
    if path.startswith('/auth/v1/user'):
        return say(user(uid))
    if path.startswith('/auth/v1/logout'):
        return r.fulfill(status=204, headers=head)
    if path.startswith('/rest/v1/dokdo_private_records'):
        assert f'user_id=eq.{uid}' in url, url
        return say([rows[uid]] if uid in rows else [])
    if path.startswith('/rest/v1/rpc/dokdo_save_private_record'):
        body = json.loads(req.post_data)
        if body['p_expected'] != rows.get(uid, {}).get('revision', 0):
            return say({'code': '40001', 'message': 'Record conflict'}, 409)
        rows[uid] = {'revision': body['p_expected'] + 1, 'updated_at': '2026-12-25T00:00:00Z', 'snapshot': body['p_snapshot']}
        return say([{'revision': rows[uid]['revision'], 'updated_at': rows[uid]['updated_at']}])
    return say({'message': 'unexpected'}, 404)


def device(browser, **options):
    context = browser.new_context(**options)
    outside = []

    def route(r):
        url = r.request.url
        if url.endswith('/assets/site-config.js'):
            text = (ROOT / 'assets/site-config.js').read_text(encoding='utf-8')
            text = re.sub(r"apiUrl:'[^']*'", "apiUrl:''", text)
            return r.fulfill(status=200, body=re.sub(r"gaId:'[^']*'", "gaId:''", text), content_type='text/javascript')
        if url.endswith('/assets/account-config.js'):
            text = (ROOT / 'assets/account-config.js').read_text(encoding='utf-8')
            text = text.replace('https://dokdo-school-v2.vercel.app/dokdo-next/account.html', base + '/account.html')
            if ENABLED:
                text = text.replace('privateRecordsEnabled:false', 'privateRecordsEnabled:true')
            return r.fulfill(status=200, body=text, content_type='text/javascript')
        if url.startswith((base, 'data:', 'blob:')):
            return r.continue_()
        if url.startswith(HOST):
            return cloud(r)
        outside.append(url)
        return r.abort()

    context.route('**/*', route)
    return window(context)


def window(context):
    page = context.new_page()
    page.errors = []
    page.cut = []   # 새로 읽기에 끊긴 요청을 webkit이 오류로 알린 것: (때, 글)
    page.moved = []  # 이 창이 새로 읽힌 때
    page.on('framenavigated', lambda f: page.moved.append(time.time()) if f == page.main_frame else None)

    def problem(e):
        text = str(e)
        # webkit은 창이 새로 읽히며 끊긴 요청을 'due to access control checks'라는 오류로 알립니다. 앱의 예외가 아닙니다.
        # 다만 진짜 차단과 글이 같으므로, 바로 뒤에 이 창이 새로 읽혔을 때만 넘어갑니다(아래 unexplained).
        if text.endswith('due to access control checks.'):
            page.cut.append((time.time(), text))
        else:
            page.errors.append(text)
    page.on('pageerror', problem)
    page.on('console', lambda m: page.errors.append(m.text) if 'Content Security Policy' in m.text else None)
    return page


def unexplained(page):
    """끊긴 요청 가운데, 그 무렵(1초 전부터 3초 뒤까지) 창이 새로 읽히지 않은 것. 이런 것은 진짜 차단이므로 오류로 셉니다."""
    return [text for at, text in page.cut if not any(-1 <= moved - at <= 3 for moved in page.moved)]


def wait(page, script, seconds=12):
    end = time.time() + seconds
    # 저장이 끝난 직후 창이 한 번 새로 읽힐 수 있습니다. 저장을 기다릴 때는 같은 창에서 잠깐 뒤에도 그대로인지까지 봅니다.
    steady = 'DokdoRecordSyncUI' in script
    while time.time() < end:
        try:
            if page.evaluate(script):
                if not steady:
                    return
                born = page.evaluate('performance.timeOrigin')
                page.wait_for_timeout(900)
                if page.evaluate('performance.timeOrigin') == born and page.evaluate(script):
                    return
                continue
        except Exception:
            pass  # 새로 읽는 중
        page.wait_for_timeout(120)
    raise AssertionError('timeout: ' + script)


def shot(page, name):
    if SHOTS:
        page.screenshot(path=f'{SHOTS}/{name}.png')


def pin(page, script, held, seconds=12):
    """창이 새로 읽히면 시험이 넣어 둔 상태가 사라집니다. 넣은 뒤 잠깐 지나도 남아 있을 때까지 다시 넣습니다."""
    end = time.time() + seconds
    while time.time() < end:
        try:
            page.evaluate(script)
            page.wait_for_timeout(700)
            if page.evaluate(held):
                return
        except Exception:
            pass  # 새로 읽는 중
    raise AssertionError('시험 상태가 자리 잡지 않았다: ' + held)


def study(page, name, count, start=0, age='20+'):
    """실제 화면의 저장 함수로 이름과 풀이를 남깁니다."""
    if not page.url.startswith(base + '/?') and page.url != base + '/':
        page.goto(base + '/')
    page.evaluate("""async ([name,count,start,age])=>{localStorage.setItem('dokdo-device-age-v1',age);const M=DokdoAppModel;
      await DokdoApp.mutate(s=>{if(name)s.name=name;if(!s.learningProfile)M.selectProfile(s,age,false);for(const q of DokdoCourseData.questions.slice(start,start+count))M.answer(s,M.Course.getQuestion(q.id),true);});}""", [name, count, start, age])


def login(page, uid):
    page.goto(base + '/account.html')
    expect(page.locator('#account-fields')).to_be_enabled()
    page.fill('#account-email', uid + '@example.com')
    page.fill('#account-password', 'fictional-password')
    page.click('#account-submit')
    page.wait_for_url(base + '/')


state = lambda page: page.evaluate(f"JSON.parse(localStorage.getItem('{SCHOOL}')||'null')")
solved = lambda s: sum(1 for r in (s or {}).get('m', {}).values() if r.get('cor'))
SAVED = 'window.DokdoRecordSyncUI?.saved===true'
RESUME = "window.dispatchEvent(new Event('online'))"
PHONE = {'viewport': {'width': 390, 'height': 844}, 'has_touch': True}

try:
    with sync_playwright() as pw:
        browser = getattr(pw, engine).launch(**({'executable_path': os.environ['CHROMIUM_EXECUTABLE']} if engine == 'chromium' and os.environ.get('CHROMIUM_EXECUTABLE') else {}))

        # 1. 집 컴퓨터: 쓰던 기록이 있으면 한 번만 묻고 계정에 담는다
        home = device(browser)
        study(home, '가람', 6)
        home.wait_for_timeout(600)
        assert not calls and not home.evaluate("!!document.querySelector('script[src*=supabase]')"), calls
        print('ok a guest loads and sends nothing extra')
        login(home, 'garam')
        expect(home.locator('.record-sync-ask')).to_be_visible()
        expect(home.locator('.record-sync-facts')).to_contain_text('가람')
        assert not rows
        shot(home, 'ask-pc')
        home.get_by_role('button', name='네, 제 기록이에요').click()
        wait(home, SAVED)
        assert rows['garam']['snapshot']['school']['name'] == '가람' and solved(rows['garam']['snapshot']['school']) == 6
        expect(home.locator('#v3-home-note')).to_have_text('기록은 내 계정에 저장돼요.')
        home.reload()
        wait(home, SAVED)
        assert home.locator('.record-sync-ask').count() == 0
        print('ok the owner is asked once and the record goes to the account')

        # 2. 휴대폰: 로그인만 하면 저절로 이어진다
        phone = device(browser, **PHONE)
        login(phone, 'garam')
        wait(phone, SAVED)
        assert state(phone)['name'] == '가람' and solved(state(phone)) == 6 and phone.evaluate('DokdoApp.state.name') == '가람'
        expect(phone.locator('.record-sync-note')).to_be_visible()
        assert phone.locator('.record-sync-ask').count() == 0
        shot(phone, 'continued-phone')
        print('ok a new device continues by itself after signing in')

        # 3. 두 기기에서 따로 공부해도 둘 다 남는다. 어드벤처에서도 같다
        study(phone, '', 3, 6)
        phone.evaluate(RESUME)
        wait(phone, SAVED)
        study(home, '', 2, 12)
        home.evaluate(RESUME)
        wait(home, f"Object.values(JSON.parse(localStorage.getItem('{SCHOOL}')).m).filter(r=>r.cor).length===11&&{SAVED}")
        assert home.evaluate('!DokdoApp.store.blocked')
        phone.goto(base + '/games.html')
        wait(phone, SAVED)
        assert solved(state(phone)) == 11, solved(state(phone))
        phone.evaluate(f"""()=>{{const G=DokdoGames,s=G.validate(JSON.parse(localStorage.getItem('{GAME}')||JSON.stringify(G.fresh())));s.xp+=40;localStorage.setItem('{GAME}',JSON.stringify(s));{RESUME}}}""")
        wait(phone, SAVED)
        for _ in range(50):
            if (rows['garam']['snapshot']['game'] or {}).get('xp') == 40:
                break
            phone.wait_for_timeout(100)
        assert rows['garam']['snapshot']['game']['xp'] == 40
        print('ok learning on two devices and the playground island are combined')

        # 4. 수업 중에는 바꾸지 않는다
        home.locator('#v3-enter-learn').click()
        home.evaluate("document.getElementById('view-learn').hidden=false")
        before = home.evaluate(f"localStorage.getItem('{GAME}')")
        home.evaluate(RESUME)
        home.wait_for_timeout(900)
        assert home.evaluate(f"localStorage.getItem('{GAME}')") == before
        print('ok nothing changes under a learner in the middle of a lesson')

        # 5. 학교 컴퓨터: 남의 기록은 계정에 섞이지 않고, 로그아웃하면 제자리로 돌아온다
        school = device(browser)
        study(school, '누군가', 4, 40)
        original = school.evaluate(f"localStorage.getItem('{SCHOOL}')")
        login(school, 'garam')
        expect(school.locator('.record-sync-ask')).to_be_visible()
        school.get_by_role('button', name='나중에 정할게요').click()
        school.wait_for_timeout(500)
        assert school.evaluate(f"localStorage.getItem('{SCHOOL}')") == original and rows['garam']['snapshot']['school']['name'] == '가람'
        school.reload()
        school.get_by_role('button', name='아니요, 다른 사람 기록이에요').click()
        wait(school, SAVED + "&&DokdoApp.state.name==='가람'")
        assert solved(rows['garam']['snapshot']['school']) == 11
        school.goto(base + '/account.html')
        expect(school.locator('#record-cloud-status')).to_contain_text('저절로 저장되고 있어요', timeout=8000)
        shot(school, 'account-pc')
        school.click('#account-signout')
        expect(school.locator('#account-status')).to_contain_text('원래 있던 기록으로', timeout=9000)
        assert school.evaluate(f"localStorage.getItem('{SCHOOL}')") == original
        print('ok someone else’s record on a shared computer is untouched')

        # 로그아웃 단추 없이 계정이 풀리면, 그 뒤의 기록을 앞사람 것으로 여기지 않는다
        loose = device(browser)
        login(loose, 'garam')
        wait(loose, SAVED)
        loose.evaluate("localStorage.removeItem('dokdo-account-session-v2')")
        study(loose, '', 1, 60)
        loose.reload()
        login(loose, 'garam')
        expect(loose.locator('.record-sync-ask')).to_be_visible()
        assert solved(rows['garam']['snapshot']['school']) == 11
        print('ok play after a lost sign-in is asked about, not claimed')

        # 창을 여러 개 열어 두었을 때: 수업을 끊지 않고, 로그아웃하면 다른 창에도 이름이 남지 않는다
        desk, bag = device(browser), device(browser, **PHONE)
        study(desk, '소라', 3)
        login(desk, 'sora')
        desk.get_by_role('button', name='네, 제 기록이에요').click()
        wait(desk, SAVED)
        login(bag, 'sora')
        wait(bag, SAVED)
        desk.evaluate("document.getElementById('view-learn').hidden=false")
        desk.wait_for_timeout(600)
        study(bag, '', 2, 20)
        bag.evaluate(RESUME)
        wait(bag, SAVED)
        for _ in range(50):
            if solved(rows['sora']['snapshot']['school']) == 5:
                break
            bag.wait_for_timeout(100)
        side = window(desk.context)
        side.goto(base + '/account.html')
        expect(side.locator('#record-cloud-status')).to_contain_text('지금 하던 것을 마치면', timeout=8000)
        assert solved(state(desk)) == 3 and not desk.evaluate('DokdoApp.store.blocked')
        desk.evaluate("DokdoApp.mutate(s=>DokdoAppModel.answer(s,DokdoAppModel.Course.getQuestion(DokdoCourseData.questions[50].id),true))")
        assert solved(state(desk)) == 4, '수업 중 답이 저장된다'
        desk.evaluate("document.getElementById('view-learn').hidden=true")
        wait(side, f"Object.values(JSON.parse(localStorage.getItem('{SCHOOL}')).m).filter(r=>r.cor).length===6", 15)
        wait(desk, "Object.values(DokdoApp.state.m).filter(r=>r.cor).length===6&&!DokdoApp.store.blocked")
        print('ok another window waits for the lesson, then both windows agree')
        wait(desk, SAVED)
        said = []
        desk.once('dialog', lambda d: (said.append(d.message), d.accept()))
        desk.evaluate("document.getElementById('reset-record').click()")
        desk.wait_for_timeout(300)
        assert '먼저 로그아웃' in said[0] and solved(state(desk)) == 6
        print('ok a reset that could not hold says so instead')
        side.click('#account-signout')
        expect(side.locator('#account-status')).to_contain_text('로그아웃했', timeout=11000)
        wait(desk, "document.readyState==='complete'&&!DokdoApp.store.blocked")
        print('ok signing out leaves no stuck window')
        side.goto(base + '/')
        bag.goto(base + '/account.html')
        home2 = window(bag.context)
        home2.goto(base + '/')
        wait(home2, "DokdoApp.state?.name==='소라'&&" + SAVED)
        # 계정 화면의 저장이 늦게 끝나면 이 창이 한 번 새로 읽힌다. 그러면 넣어 둔 상태가 사라지므로 자리 잡을 때까지 다시 넣는다.
        pin(home2, "document.getElementById('view-learn').hidden=false;Object.defineProperty(navigator,'onLine',{configurable:true,get:()=>false})",
            "!document.getElementById('view-learn').hidden&&!navigator.onLine&&DokdoApp.state?.name==='소라'")
        bag.click('#account-signout')
        expect(bag.locator('#account-status')).to_contain_text('내 기록은 계정에 있어요', timeout=11000)
        home2.wait_for_timeout(900)
        assert home2.evaluate('!navigator.onLine'), '끊긴 동안에는 새로 읽지 않는다'
        home2.evaluate("Object.defineProperty(navigator,'onLine',{configurable:true,get:()=>true})")
        wait(home2, "document.readyState==='complete'&&!DokdoApp.state?.name&&!DokdoApp.store.blocked")
        assert '소라' not in home2.locator('body').inner_text()
        print('ok a borrowed phone keeps no name in any window after signing out')

        # 두고 간 수업 창: 답은 한 번만 묻고, 2분 넘게 가려져 있으면 다음 사람에게 자리를 내준다
        shared = device(browser)
        study(shared, '손님', 1, 90)
        shared.evaluate("document.getElementById('view-learn').hidden=false")
        shared.wait_for_timeout(600)
        nextone = window(shared.context)
        login(nextone, 'sora')
        nextone.get_by_role('button', name='아니요, 다른 사람 기록이에요').click()
        expect(nextone.locator('.record-sync-note')).to_contain_text('다른 창에서', timeout=6000)
        nextone.wait_for_timeout(4600)
        assert nextone.locator('.record-sync-ask').count() == 0 and shared.evaluate('DokdoApp.state.name') == '손님'
        shared.evaluate("""()=>{const real=Date.now;Object.defineProperty(document,'hidden',{configurable:true,get:()=>true});
          Date.now=()=>real()-130000;document.dispatchEvent(new Event('visibilitychange'));Date.now=real;}""")
        wait(nextone, "DokdoApp.state?.name==='소라'&&" + SAVED, 15)
        wait(shared, "DokdoApp.state?.name==='소라'&&!DokdoApp.store.blocked")
        print('ok an abandoned lesson window gives way, and the question is asked once')

        # 놀이가 적힌 주소로 들어온 뒤 새로 읽어도 새 판이 시작되지 않는다
        play = device(browser)
        login(play, 'sora')
        wait(play, SAVED)
        play.goto(base + '/games.html?game=runner')
        expect(play.locator('#player-dialog')).to_be_visible()
        play.wait_for_timeout(500)
        play.evaluate("document.getElementById('player-dialog').close()")
        used = play.evaluate(f"JSON.parse(localStorage.getItem('{GAME}')).used")
        study_row = rows['sora']
        fresh = device(browser)
        login(fresh, 'sora')
        wait(fresh, SAVED)
        study(fresh, '', 1, 70)
        fresh.evaluate(RESUME)
        for _ in range(60):
            if rows['sora']['revision'] > study_row['revision'] and solved(rows['sora']['snapshot']['school']) == 7:
                break
            fresh.wait_for_timeout(100)
        play.evaluate(RESUME)
        wait(play, f"!location.search&&document.readyState==='complete'&&Object.values(JSON.parse(localStorage.getItem('{SCHOOL}')).m).filter(r=>r.cor).length===7", 15)
        play.wait_for_timeout(500)
        assert play.evaluate(f"JSON.parse(localStorage.getItem('{GAME}')).used") == used and not play.locator('#player-dialog').is_visible()
        print('ok continuing never starts a game or spends a ticket')

        # 계정 화면이 먼저 기록을 가져와도 이 기기의 나이대를 대신 고르지 않는다
        first = device(browser)
        first.goto(base + '/account.html')
        for key in play.evaluate("Object.keys(localStorage).filter(k=>k.startsWith('dokdo-account')&&!/link|base|device/.test(k))"):
            first.evaluate("([k,v])=>localStorage.setItem(k,v)", [key, play.evaluate("k=>localStorage.getItem(k)", key)])
        first.reload()
        wait(first, f"JSON.parse(localStorage.getItem('{SCHOOL}')||'null')?.name==='소라'")
        first.goto(base + '/')
        wait(first, "DokdoApp.state?.name==='소라'")
        assert first.evaluate('DokdoPrivacy.deviceAge()') == ''
        print('ok the account never chooses an age for the device')

        # 6. 만 14세 미만으로 고른 기기에서는 기록이 오가지 않는다
        child = device(browser)
        login(child, 'nara')
        study(child, '', 2, 0, '8-9')
        child.reload()
        count = asked.count('nara')
        child.evaluate(RESUME)
        child.wait_for_timeout(900)
        assert 'nara' not in rows and asked.count('nara') == count
        print('ok a device set to under 14 keeps its record to itself')

        # 7. 기능을 꺼 두면 로그인해도 저장 도구를 불러오지 않는다
        ENABLED = False
        off = device(browser)
        study(off, '가람', 2)
        login(off, 'garam')
        off.wait_for_timeout(900)
        assert not off.evaluate("!!window.DokdoRecordSyncUI||!!document.querySelector('script[src*=record-sync-ui]')")
        off.goto(base + '/account.html')
        expect(off.locator('#signed-in')).to_be_visible()
        assert off.locator('#record-cloud').is_hidden() and '준비 중' in off.locator('#account-scope').inner_text()
        print('ok switched off, nothing changes for anyone')

        for page in (home, phone, school, loose, desk, side, bag, home2, shared, nextone, play, fresh, first, child, off):
            page.wait_for_timeout(50)
            assert not page.errors and not unexplained(page), (page.errors, unexplained(page))
        browser.close()
    print('record sync ok')
finally:
    server.shutdown()
