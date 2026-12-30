#!/usr/bin/env python3
"""Create a portable preview. No user storage is accessed in preview mode."""
from pathlib import Path
import base64,re,argparse
ROOT=Path(__file__).resolve().parents[1]
def make_preview(output):
    html=(ROOT/'index.html').read_text(encoding='utf-8')
    html=html.replace('name="dokdo-mode" content="live"','name="dokdo-mode" content="preview"')
    html=html.replace("script-src 'self'","script-src 'self' 'unsafe-inline'")
    for sheet in ['app.css','games-entry.css','school-v3.css']:
        html=html.replace('<link rel="stylesheet" href="./assets/'+sheet+'">','<style>'+ (ROOT/'assets'/sheet).read_text()+'</style>')
    def data(path):
        p=ROOT/path
        mime={'png':'image/png','webp':'image/webp','mp3':'audio/mpeg','wav':'audio/wav','svg':'image/svg+xml'}[p.suffix[1:]]
        return 'data:'+mime+';base64,'+base64.b64encode(p.read_bytes()).decode()
    assets=['assets/dongdo-facilities.png','assets/dokdo-islands.webp','assets/sea-texture.webp','assets/dokdo-terrain.webp','assets/ambient.wav']
    def script(match):
        text=(ROOT/match[1]).read_text()
        for asset in assets:text=text.replace('./'+asset,data(asset))
        return '<script>'+text.replace('</script','<\\/script')+'</script>'
    # Keep execution after DOM parsing; otherwise app.js sees no elements.
    sources=re.findall(r'<script defer src="./([^"]+)"></script>',html)
    html=re.sub(r'<script defer src="./[^"]+"></script>','',html)
    scripts=[]
    for path in sources:
        text=(ROOT/path).read_text()
        if path=='assets/site-config.js':
            # A portable demonstration must carry no operating backend or
            # analytics identifiers, independently of the runtime guards.
            text=re.sub(r"(apiUrl|gaId):'[^']*'",lambda m:m.group(1)+":''",text)
        for asset in assets:text=text.replace('./'+asset,data(asset))
        scripts.append('<script>'+text.replace('</script','<\\/script')+'</script>')
    scripts.insert(sources.index('assets/app.js'),'<script>'+(ROOT/'assets/demo-ids.js').read_text()+'</script>')
    html=html.replace('</body>',''.join(scripts)+'</body>')
    html=html.replace('./assets/icon.svg',data('assets/icon.svg')).replace('href="./demo.html"','href="#demo-banner"')
    html=html.replace('href="./question-review.html"', 'href="./dokdo-questions-v1.3-review.html"')
    html=html.replace('href="./games.html', 'target="_blank" rel="noopener noreferrer" href="https://dokdo-school-v2.vercel.app/dokdo-next/games.html')
    html=html.replace('href="./fishing.html', 'target="_blank" rel="noopener noreferrer" href="https://dokdo-school-v2.vercel.app/dokdo-next/fishing.html')
    html=html.replace('href="./typing.html', 'target="_blank" rel="noopener noreferrer" href="https://dokdo-school-v2.vercel.app/dokdo-next/typing.html')
    # 대문의 놀이 바로 가기도 운영 어드벤처에서 새 창으로 엽니다.
    for game in ['tycoon','gangchi','jaridom','night','rhythm']:
        html=html.replace('href="./'+game+'.html', 'target="_blank" rel="noopener noreferrer" href="https://dokdo-school-v2.vercel.app/dokdo-next/'+game+'.html')
    html=html.replace('MY LITTLE DOKDO · 내 독도 코리아 어드벤처', '미리보기 · 게임은 운영 어드벤처에서 새 창으로 열려요')
    Path(output).write_text(html,encoding='utf-8')
if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('output',nargs='?',default=str(ROOT/'preview.html'));a=p.parse_args()
    make_preview(a.output);print(a.output)
