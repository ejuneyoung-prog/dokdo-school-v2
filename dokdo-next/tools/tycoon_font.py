"""독도 타이쿤 글꼴 부분집합을 다시 만듭니다. 게임에 새 글자를 쓴 뒤에 돌립니다.
usage: python tools/tycoon_font.py <NotoSansKR-Bold.ttf>   (fonttools 필요. 글꼴은 OFL, licenses/noto-sans-cjk-OFL.txt)"""
import base64, io, re, sys
from pathlib import Path
from fontTools import subset
from fontTools.ttLib import TTFont
ROOT = Path(__file__).resolve().parent.parent
page = ROOT / 'tycoon.html'
html = page.read_text(encoding='utf-8')
old = re.search(r'base64,([A-Za-z0-9+/=]+)', html).group(1)
chars = set(map(chr, TTFont(io.BytesIO(base64.b64decode(old))).getBestCmap()))
for name in ('tycoon.js', 'village.js'):
    chars |= {c for c in (ROOT / 'assets' / name).read_text(encoding='utf-8') if '가' <= c <= '힣' or c in '★☆✕·'}
font = TTFont(sys.argv[1])
opt = subset.Options(); opt.flavor = 'woff'; opt.layout_features = ['kern']; opt.hinting = False
s = subset.Subsetter(opt); s.populate(text=''.join(chars)); s.subset(font); font.flavor = 'woff'
out = io.BytesIO(); font.save(out)
new = base64.b64encode(out.getvalue()).decode()
page.write_text(html.replace(old, new), encoding='utf-8')
print(len(chars), '글자 ·', len(old), '→', len(new))
