from pathlib import Path
import json, html, re
import markdown, bleach
root=Path(__file__).resolve().parent
posts=[]
for p in sorted((root/'posts').glob('*.md'),reverse=True):
    m=re.match(r'^---\n(.*?)\n---\n(.*)$',p.read_text(encoding='utf-8'),re.S)
    if not m: continue
    meta=dict(line.split(': ',1) for line in m[1].splitlines() if ': ' in line)
    title=json.loads(meta['title']); date=meta['date']; content=bleach.clean(markdown.markdown(m[2]),tags=['p','h1','h2','h3','h4','strong','em','a','img','ul','ol','li','blockquote','pre','code','hr','br','u','del','s','strike'],attributes={'a':['href','title'],'img':['src','alt','title']},strip=True)
    from datetime import date as Date
    Date.fromisoformat(date)
    time=meta.get("time", "").strip().strip('"\'')
    if not re.fullmatch(r"(?:[01]\d|2[0-3]):[0-5]\d", time): time=""
    posts.append(f'<article id="{html.escape(p.stem, quote=True)}" data-year="{date[:4]}" data-date="{date}" data-time="{time}"><h2>{html.escape(title)}</h2><div class="body">{content}</div></article>')
(root/'index.html').write_text((root/'template.html').read_text(encoding='utf-8').replace('<!-- POSTS -->','\n'.join(posts)),encoding='utf-8')
