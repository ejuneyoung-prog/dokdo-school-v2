#!/usr/bin/env python3
"""독도 리듬 노트 만들기.

앱에 이미 있는 독도코리아 곡(assets/music/bgmN.mp3)의 박자와 강세를 분석해
assets/rhythm-charts.js 를 만든다. 생성물은 손으로 고치지 않는다.
박자가 어긋난 곳은 SONGS 의 설정(시작·끝·bpm 고정 등)을 고친 뒤 다시 만든다.

  python3 tools/rhythm/make_chart.py          # 다시 만들기
  python3 tools/rhythm/make_chart.py --check  # 생성물이 지금 분석과 같은지 확인(맥 afconvert 필요)
  python3 tools/rhythm/make_chart.py --extreme  # 극한 노트만 다시 만들기(소리 분석 없음, 어디서나 됨)
  python3 tools/rhythm/make_chart.py --story    # 새 방식 노트만 다시 만들기(소리 분석 없음, 어디서나 됨)

분석은 numpy 없이 표준 라이브러리만 쓴다. 맥의 afconvert 로 mp3 를 11025Hz 모노 WAV 로 푼다.
"""
import array, json, math, os, shutil, subprocess, sys, tempfile, wave
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / 'assets' / 'rhythm-charts.js'
RATE, HOP = 11025, 256
FPS = RATE / HOP

# 곡 목록. file 은 앱 배경음악과 같은 파일, title 은 site-config.js 의 곡 이름 그대로.
SONGS = [
    {'id': 'letsmove', 'file': 'assets/music/bgm4.mp3', 'title': "Let's Move", 'titleEn': "Let's Move"},
    {'id': 'history', 'file': 'assets/music/bgm1.mp3', 'title': '독도 히스토리 (리마스터)', 'titleEn': 'Dokdo History (Remastered)'},
    # 아리랑(가야금)은 박이 흔들려(박 정렬 74%) 빼고, 박이 또렷한 가야금 곡으로 바꿨다(11/15).
    {'id': 'gayageum', 'file': 'assets/music/bgm6.mp3', 'title': '독도의 역사 (가야금)', 'titleEn': 'Dokdo History (Gayageum)'},
]
# 난이도별 초당 노트 수 목표와 쓰는 박자 칸(1=정박만, 2=8분음표까지)
LEVELS = {'easy': {'density': 1.05, 'sub': 1, 'gap': 1}, 'normal': {'density': 2.1, 'sub': 2, 'gap': 1}}


# 극한(12/21 교수님: 지금 것이 너무 쉬운 아이들이 있다 · 처음에는 쉽게 하다가 나중에는 진짜 어렵게).
# 소리를 다시 분석하지 않고, 이미 만든 쉬움·보통 노트와 박 시각만으로 만든다(그래서 맥이 아니어도 다시 만들 수 있다).
# 곡의 앞에서부터: 쉬움 노트 → 보통 노트 → 8분음표 모두 → 한 박 걸러 16분음표 연타 → 마디 끝 박만 빼고 16분음표 연타.
EXTREME_AT = (0.15, 0.35, 0.60, 0.80)
HAND = (0, 1, 1, 0, 1, 0, 0, 1, 1, 1, 0, 0, 1, 0, 1, 0)  # 한 손의 두 줄 가운데 어느 쪽인지(왼손 D·F, 오른손 J·K)


def extreme(easy, normal, beats):
    t0, t1 = normal[0][0], normal[-1][0]
    ta, tb, tc, td = (t0 + int((t1 - t0) * r) for r in EXTREME_AT)
    out = [list(n) for n in easy if n[0] < ta] + [list(n) for n in normal if ta <= n[0] < tb]
    for n in out:  # 긴 노트는 다음 구간에 걸치지 않을 때만 남긴다
        if n[2] and n[0] + n[2] > (ta if n[0] < ta else tb) - 200:
            n[2] = 0
    k, used = 0, [-9999] * 4
    for b in range(len(beats) - 1):
        for j in range(4):
            t = beats[b] + (beats[b + 1] - beats[b]) * j // 4
            if t < tb or t > t1:
                continue
            if j % 2 and (t < tc or (t < td and b % 2 == 0) or (t >= td and b % 4 == 3)):
                continue  # 16분음표 자리: 구간에 따라 비운다
            hand = k % 2  # 두 손을 번갈아 친다
            lane = HAND[(k // 2 + 5 * hand) % len(HAND)] + 2 * hand
            if t - used[lane] < 300:  # 같은 줄을 연달아 치지 않게 그 손의 다른 줄로
                lane ^= 1
            used[lane] = t
            out.append([t, lane, 0])
            if t >= tc and j == 0 and b % 4 == 0:  # 마디 첫 박은 두 손으로 함께
                other = 3 - lane
                if t - used[other] < 300:
                    other ^= 1
                used[other] = t
                out.append([t, other, 0])
            k += 1
    out.sort(key=lambda n: (n[0], n[1]))
    return out


# 새 방식(2027-01-01): 한 곡이 다섯 마당이고, 마당마다 새로 나오는 것이 하나씩 있다.
# 1 짧은 불빛 · 2 긴 불빛과 옆 칸으로 미는 불빛 · 3 갈림길(잔잔한 바다/높은 파도) · 4 메아리 · 5 두 칸 함께 눌러 등대 켜기
# 극한처럼 이미 만든 쉬움·보통 노트와 박 시각만 쓴다. step 은 곡 순서(0·1·2)이고, 뒤의 곡일수록 한 걸음씩 어렵다.
STORY_AT = (0.0, 0.18, 0.38, 0.62, 0.82)
SHORT, SLIDE_UP, SLIDE_DOWN, ECHO_SEEN, ECHO_HIDDEN = range(5)
# 메아리 한 마디의 박자(8분음표 자리)와 줄. 뒤로 갈수록 촘촘하다.
ECHOES = [((0, 2, 4), (1, 2, 1)), ((0, 2, 4), (0, 1, 2)), ((0, 2, 4, 6), (3, 2, 1, 0)), ((0, 2, 3, 4), (1, 1, 2, 3)),
          ((0, 2, 4, 5), (2, 0, 2, 3)), ((0, 1, 2, 4), (0, 1, 2, 3)), ((0, 2, 3, 4, 6), (3, 1, 0, 2, 3)), ((0, 1, 2, 4, 5), (1, 2, 0, 3, 2))]


def story(easy, normal, beats, step):
    bars = min(len(beats) - 1, next(i for i, t in enumerate(beats + [10 ** 9]) if t > normal[-1][0])) // 4
    at = [int(bars * r) for r in STORY_AT] + [bars]

    def when(bar, half=0):
        """마디와 그 안의 8분음표 자리(0~7)의 시각(ms)."""
        b, h = bar * 4 + half // 2, half % 2
        return beats[b] + (beats[b + 1] - beats[b]) * h // 2

    def between(src, a, b):
        return [n for n in src if when(a) <= n[0] < when(b)]

    on_beat = set(beats)
    notes = [[t, l, 0, SHORT] for t, l, _ in between(easy, 0, at[1])]
    # 2마당: 첫 마디는 쉬고, 긴 불빛 한 마디와 미는 불빛 한 마디가 번갈아 나온다.
    for i, bar in enumerate(range(at[1] + 1, at[2])):
        two, one = when(bar, 4) - when(bar), when(bar, 2) - when(bar)
        if i % 2 == 0:
            lane = (1, 2, 0, 3)[i // 2 % 4]
            notes.append([when(bar), lane, two, SHORT])
            if i >= 2:
                notes.append([when(bar, 6), 3 - lane, 0, SHORT])
            if i >= 4 and step:
                notes.append([when(bar, 2), 3 - lane, 0, SHORT])
        else:
            lane, kind = ((1, SLIDE_UP), (2, SLIDE_DOWN), (0, SLIDE_UP), (3, SLIDE_DOWN))[i // 2 % 4]
            notes.append([when(bar), lane, one, kind])
            if i >= 3:  # 밀었던 손으로 되돌아온다
                back = lane + 1 if kind == SLIDE_UP else lane - 1
                notes.append([when(bar, 4), back, one, SLIDE_DOWN if kind == SLIDE_UP else SLIDE_UP])
    # 3마당: 두 마디 동안 고르고, 한 마디 쉰 뒤 고른 길의 노트가 내려온다.
    fork = [when(at[2]), when(at[2] + 2)]
    branch = between(normal, at[2] + 3, at[3])
    calm = [[t, l, 0, SHORT] for t, l, _ in branch if t in on_beat or any(when(b) <= t < when(b + 1) for b in range(at[2] + 4, at[3], 2))]
    high, used = [], [-9999] * 4
    for bar in range(at[2] + 3, at[3]):
        for h in range(8):
            t = when(bar, h)
            src = next((n for n in branch if abs(n[0] - t) <= 2), None)
            if src is None and h % 2 and (step == 0 or (step == 1 and bar % 2)):
                continue
            lane = src[1] if src else (bar + h) % 4
            if t - used[lane] < 300:
                lane = next(l for l in (lane ^ 1, 3 - lane, (3 - lane) ^ 1) if t - used[l] >= 300)
            used[lane] = t
            high.append([t, lane, 0, SHORT])
    # 4마당: 한 마디 쉬고, 듣는 마디와 되받아치는 마디가 번갈아 온다. 앞의 절반은 되받아칠 자리도 흐리게 보인다.
    calls, rounds = [], (at[4] - at[3] - 1) // 2
    for i in range(rounds):
        bar = at[3] + 1 + i * 2
        slots, lanes = ECHOES[min(len(ECHOES) - 1, i * (2 + 2 * step) // max(1, rounds - 1))]
        calls.append([when(bar), when(bar + 1), when(bar + 2), [[when(bar, h), l] for h, l in zip(slots, lanes)]])
        notes += [[when(bar + 1, h), l, 0, ECHO_SEEN if i * 2 < rounds else ECHO_HIDDEN] for h, l in zip(slots, lanes)]
    # 5마당: 한 마디 쉬고, 두 칸 함께 누르기. 절반이 지나면 사이사이에 짧은 불빛이 끼고, 끝에는 두 칸을 길게 누른다.
    pairs = [(1, 2), (0, 3), (0, 2), (1, 3)]
    first, last = at[4] + 1, bars - 1
    for i, bar in enumerate(range(first, last)):
        late = i * 2 >= last - first
        a, b = pairs[i % 4], pairs[(i + 1) % 4]
        for h, p in ((0, a), (4, b)) if i else ((0, a),):
            notes += [[when(bar, h), l, 0, SHORT] for l in p]
        if i:
            notes.append([when(bar, 2), next(l for l in range(4) if l not in a), 0, SHORT])
            notes.append([when(bar, 6), next(l for l in range(4) if l not in b), 0, SHORT])
        for h, p in ((1, a), (3, a), (5, b), (7, b)) if late else ((3, a), (7, b)) if step else ((3, a),):
            notes.append([when(bar, h), next(l for l in range(3, -1, -1) if l not in p), 0, SHORT])
    notes += [[when(last), l, when(last, 4) - when(last), SHORT] for l in (1, 2)]
    for part in (notes, calm, high):
        part.sort(key=lambda n: (n[0], n[1]))
    return {'parts': [0] + [when(b) for b in at[1:5]], 'fork': fork, 'notes': notes, 'calm': calm, 'high': high, 'calls': calls}


def derive(d, step, names):
    """쉬움·보통·박에서 만드는 것들. names 에 든 것만 새로 만들고 나머지는 있던 값을 둔다."""
    out = {k: v for k, v in d.items() if k not in ('extreme', 'beats', 'story')}
    out['extreme'] = extreme(d['easy'], d['normal'], d['beats']) if 'extreme' in names else d['extreme']
    # 박 시각(ms). 화면의 박자선과 판정선 맥박이 쓴다. 0번째·4번째… 박이 마디 첫 박(노트 가산점과 같은 기준).
    out['beats'] = d['beats']
    out['story'] = story(d['easy'], d['normal'], d['beats'], step) if 'story' in names else d.get('story')
    return out


def decode(path):
    if not shutil.which('afconvert'):
        sys.exit('afconvert 가 없습니다. 이 도구는 맥에서만 돌립니다(노트 생성물은 저장소에 들어 있어 앱 실행에는 필요 없습니다).')
    with tempfile.TemporaryDirectory() as tmp:
        wav = os.path.join(tmp, 'a.wav')
        subprocess.run(['afconvert', '-f', 'WAVE', '-d', 'LEI16@%d' % RATE, '-c', '1', str(path), wav], check=True)
        with wave.open(wav) as w:
            data = array.array('h', w.readframes(w.getnframes()))
    if sys.byteorder != 'little':
        data.byteswap()
    return data


def bands(samples):
    """프레임마다 저음·고음 에너지. 한 극 저역 필터로 둘을 가른다."""
    lo_e, hi_e = [], []
    a = 1 - math.exp(-2 * math.pi * 250 / RATE)
    y = 0.0
    sl = sh = 0.0
    for i, s in enumerate(samples):
        x = s / 32768.0
        y += a * (x - y)
        h = x - y
        sl += y * y
        sh += h * h
        if (i + 1) % HOP == 0:
            lo_e.append(sl / HOP)
            hi_e.append(sh / HOP)
            sl = sh = 0.0
    return lo_e, hi_e


def onset_curve(lo_e, hi_e):
    lg = lambda v: math.log(v + 1e-7)
    lo = [lg(v) for v in lo_e]
    hi = [lg(v) for v in hi_e]
    env = [0.0]
    for i in range(1, len(lo)):
        env.append(max(0.0, lo[i] - lo[i - 1]) * 0.8 + max(0.0, hi[i] - hi[i - 1]))
    # 짧은 평활
    sm = [sum(env[max(0, i - 1):i + 2]) / len(env[max(0, i - 1):i + 2]) for i in range(len(env))]
    return sm, lo, hi


def at(env, t):
    """시각 t(초)의 값, 선형 보간."""
    f = t * FPS
    i = int(f)
    if i < 0 or i + 1 >= len(env):
        return 0.0
    return env[i] + (env[i + 1] - env[i]) * (f - i)


def peak(env, t, r=2):
    i = int(round(t * FPS))
    return max(env[max(0, i - r):i + r + 1] or [0.0])


def tempo(env, start, end):
    """bpm 과 첫 박 위치. 빗살(comb) 점수로 거친 탐색 → 세밀 탐색."""
    def score(bpm, phase):
        step = 60.0 / bpm
        t = start + phase
        s = n = 0
        while t < end:
            s += at(env, t) + 0.5 * at(env, t + step / 2)
            n += 1
            t += step
        return s / max(n, 1)

    best = (0, 0, 0)
    for b10 in range(800, 1650, 5):
        bpm = b10 / 10
        step = 60 / bpm
        for k in range(16):
            sc = score(bpm, step * k / 16)
            if sc > best[0]:
                best = (sc, bpm, step * k / 16)
    _, bpm0, ph0 = best
    for b100 in range(int(bpm0 * 100) - 60, int(bpm0 * 100) + 61, 1):
        bpm = b100 / 100
        step = 60 / bpm
        for k in range(-8, 9):
            ph = (ph0 + step * k / 64) % step
            sc = score(bpm, ph)
            if sc > best[0]:
                best = (sc, bpm, ph)
    return best[1], start + best[2]


def track(env, step, beat0, end, tight=400.0):
    """동적 계획법 박자 추적(Ellis 2007). 전체 bpm 을 기대값으로 두고, 곡 안에서 조금씩
    빨라지거나 느려지는 박을 따라간다. 반환값은 박 시각(초) 목록."""
    period = step * FPS
    top = sorted(env)[int(len(env) * 0.95)] or 1.0
    o = [v / top for v in env]
    n = min(len(o), int(end * FPS) + 1)
    first = max(0, int(beat0 * FPS - period / 2))
    score = [0.0] * n
    back = [-1] * n
    for t in range(first, n):
        best, arg = 0.0, -1
        lo_i, hi_i = int(t - 1.5 * period), int(t - 0.67 * period)
        for u in range(max(first, lo_i), max(first, hi_i + 1)):
            pen = math.log((t - u) / period)
            v = score[u] - tight * pen * pen
            if v > best or arg < 0:
                best, arg = v, u
        score[t] = o[t] + (best if arg >= 0 else 0.0)
        back[t] = arg
    # 끝 근처에서 점수가 가장 높은 곳부터 거꾸로
    tail = range(max(first, n - int(period)), n)
    t = max(tail, key=lambda i: score[i])
    out = []
    while t >= 0 and t >= first:
        out.append(t)
        t = back[t]
    out.reverse()
    # 프레임 해상도(23ms)를 넘어서도록 꼭짓점 보간
    res = []
    for f in out:
        if 0 < f < len(env) - 1:
            a, b, c = env[f - 1], env[f], env[f + 1]
            d = a - 2 * b + c
            f = f + (max(-0.5, min(0.5, 0.5 * (a - c) / d)) if d < -1e-9 else 0.0)
        res.append(f / FPS)
    # 프레임 단위 흔들림을 지운다: 앞뒤 4박씩, 박 번호에 대한 직선 맞춤 값을 쓴다(느린 빨라짐·느려짐은 남는다).
    smooth = []
    for i in range(len(res)):
        lo_i, hi_i = max(0, i - 4), min(len(res), i + 5)
        xs = list(range(lo_i, hi_i))
        ys = res[lo_i:hi_i]
        mx, my = sum(xs) / len(xs), sum(ys) / len(ys)
        sxx = sum((x - mx) ** 2 for x in xs) or 1.0
        k = sum((x - mx) * (y - my) for x, y in zip(xs, ys)) / sxx
        smooth.append(my + k * (i - mx))
    return smooth


def active_range(lo_e, hi_e):
    tot = [a + b for a, b in zip(lo_e, hi_e)]
    loud = sorted(tot)[int(len(tot) * 0.9)]
    th = loud * 0.03
    first = next(i for i, v in enumerate(tot) if v > th)
    last = len(tot) - 1 - next(i for i, v in enumerate(reversed(tot)) if v > th)
    return first / FPS, last / FPS


def local_norm(vals, times, win=8.0):
    out = []
    for i, t in enumerate(times):
        w = sorted(v for v, u in zip(vals, times) if abs(u - t) <= win / 2)
        ref = w[int(len(w) * 0.8)] if w else 1
        out.append(vals[i] / (ref + 1e-9))
    return out


def make(song, order):
    samples = decode(ROOT / song['file'])
    duration = len(samples) / RATE
    lo_e, hi_e = bands(samples)
    env, lo, hi = onset_curve(lo_e, hi_e)
    start, end = active_range(lo_e, hi_e)
    bpm, beat0 = tempo(env, start, end)
    step = 60.0 / bpm
    while beat0 - step >= start - step / 4:
        beat0 -= step
    beats = track(env, step, beat0, end)
    charts = {}
    for name, lv in LEVELS.items():
        sub = lv['sub']
        grid = []
        for k in range(len(beats) * sub):
            b = k // sub
            if k % sub == 0:
                t = beats[b]
            elif b + 1 < len(beats):
                t = (beats[b] + beats[b + 1]) / 2
            else:
                continue
            if start + 1.0 <= t <= end - 1.0:
                grid.append((k, t))
        raw = [peak(env, t) for _, t in grid]
        times = [t for _, t in grid]
        norm = local_norm(raw, times)
        # 정박·강박에 가산점: 마디 첫 박 > 정박 > 8분
        weight = []
        for (k, t), v in zip(grid, norm):
            beat_k = k / sub
            w = v
            if beat_k == int(beat_k):
                w *= 1.25
                if int(beat_k) % 4 == 0:
                    w *= 1.15
            weight.append(w)
        target = int((end - start) * lv['density'])
        order = sorted(range(len(grid)), key=lambda i: -weight[i])
        chosen = set()
        for i in order:
            if len(chosen) >= target:
                break
            if weight[i] < 0.35:
                break
            if any(j in chosen for j in range(i - lv['gap'], i + lv['gap'] + 1) if j != i) and sub == 1:
                continue
            chosen.add(i)
        idx = sorted(chosen)
        notes = []
        # 줄 배정: 이 곡에서 고른 노트들의 음색(고음−저음 기울기)을 4등분해 낮은 소리일수록 왼쪽(D), 높을수록 오른쪽(K).
        # 곡마다 기준을 따로 잡아 네 줄이 고르게 쓰이게 한다(처음 판은 J·K에 85%가 몰렸다, 검수 11/15).
        tilts = []
        for i in idx:
            f = int(round(grid[i][1] * FPS))
            tilts.append((hi[f] - lo[f]) if f < len(lo) else 0.0)
        cuts = sorted(tilts)
        q = [cuts[int(len(cuts) * r)] for r in (0.25, 0.5, 0.75)] if cuts else [0, 0, 0]
        hold_gap = 3 if name == 'easy' else 2
        free_at = [0.0] * 4
        last_lane, run = -1, 0
        for n, i in enumerate(idx):
            k, t = grid[i]
            f = int(round(t * FPS))
            lane = sum(1 for c in q if tilts[n] > c)
            if lane == last_lane:
                run += 1
                if run >= 2:  # 같은 줄 세 번째는 가운데 쪽 이웃 줄로
                    lane = lane + 1 if lane < 2 else lane - 1
                    run = 0
            else:
                run = 0
            if free_at[lane] > t - 0.1:  # 앞의 긴 노트가 아직 그 줄을 쓰고 있으면 비어 있는 줄로
                lane = min(range(4), key=lambda l: (free_at[l] > t - 0.1, abs(l - lane)))
            last_lane = lane
            # 길게 누르기: 다음 노트까지 비어 있고(쉬움 3박, 보통 2박 이상) 소리가 1박 뒤에도 크게 남아 있을 때만
            length = 0
            nxt = grid[idx[n + 1]][1] if n + 1 < len(idx) else end
            if nxt - t >= hold_gap * step:
                f2 = int(round((t + step) * FPS))
                if f2 < len(lo) and lo[f2] + hi[f2] > lo[f] + hi[f] - 1.0:
                    length = min(2 * step, nxt - t - step)
            length_ms = int(round(length * 1000)) if length >= step * 0.9 else 0
            free_at[lane] = t + length_ms / 1000
            notes.append([int(round(t * 1000)), lane, length_ms])
        charts[name] = notes
    return derive({
        'id': song['id'], 'title': song['title'], 'titleEn': song['titleEn'], 'file': './' + song['file'],
        'bpm': round(bpm, 2), 'duration': int(duration * 1000), 'easy': charts['easy'], 'normal': charts['normal'],
        'beats': [int(round(t * 1000)) for t in beats],
    }, order, ('extreme', 'story'))


def render(data):
    body = json.dumps(data, ensure_ascii=False, separators=(',', ':'))
    return ('/* 독도 리듬 노트 — tools/rhythm/make_chart.py 가 만든 생성물입니다. 손으로 고치지 마세요.\n'
            ' * 노트 한 개 = [시각(ms), 줄(0~3 = D·F·J·K), 길게 누르기 길이(ms, 0이면 짧은 노트)], beats = 박 시각(ms)\n'
            ' * story = 새 방식. 노트의 네 번째 값: 0 짧은·긴 불빛, 1 오른쪽으로 밀기, 2 왼쪽으로 밀기, 3 메아리(보임), 4 메아리(안 보임) */\n'
            "(function(root){const charts=%s;if(typeof module==='object'&&module.exports)module.exports=charts;else root.DokdoRhythmCharts=charts;})(typeof globalThis!=='undefined'?globalThis:this);\n" % body)


def stored():
    """저장소에 있는 생성물을 읽는다(극한·새 방식만 다시 만들 때)."""
    text = OUT.read_text(encoding='utf-8')
    return json.loads(text[text.index('const charts=') + 13:text.index(";if(typeof module==='object'")])


def main():
    names = [k for k in ('extreme', 'story') if '--' + k in sys.argv]
    if names:
        data = [derive(d, i, names) for i, d in enumerate(stored())]
        for d in data:
            e, st = d['extreme'], d['story']
            print(d['id'], 'extreme', len(e), [sum(1 for n in e if n[1] == l) for l in range(4)], 'per second %.2f' % (len(e) / (d['duration'] / 1000)))
            if st:
                print(d['id'], 'story', len(st['notes']), 'calm', len(st['calm']), 'high', len(st['high']), 'echoes', len(st['calls']), 'parts', st['parts'])
        OUT.write_text(render(data), encoding='utf-8')
        return
    data = [make(s, i) for i, s in enumerate(SONGS)]
    text = render(data)
    if '--check' in sys.argv:
        ok = OUT.read_text(encoding='utf-8') == text
        print(json.dumps({'charts': len(data), 'mode': 'check', 'same': ok}))
        sys.exit(0 if ok else 1)
    OUT.write_text(text, encoding='utf-8')
    for d in data:
        lanes = lambda ns: [sum(1 for n in ns if n[1] == l) for l in range(4)]
        print(d['id'], 'bpm', d['bpm'], 'easy', len(d['easy']), lanes(d['easy']), 'holds', sum(1 for n in d['easy'] if n[2]), '| normal', len(d['normal']), lanes(d['normal']), 'holds', sum(1 for n in d['normal'] if n[2]))


if __name__ == '__main__':
    main()
