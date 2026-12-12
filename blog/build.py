from pathlib import Path
from datetime import date as Date, datetime
from urllib.parse import quote
import json, html, re
import markdown, bleach

root = Path(__file__).resolve().parent
escape = html.escape
posts = []
for p in sorted((root / 'posts').glob('*.md'), reverse=True):
    m = re.match(r'^---\n(.*?)\n---\n(.*)$', p.read_text(encoding='utf-8'), re.S)
    if not m:
        continue
    meta = dict(line.split(': ', 1) for line in m[1].splitlines() if ': ' in line)
    title = json.loads(meta['title'])
    date = Date.fromisoformat(meta['date']).isoformat()
    time = meta.get('time', '').strip().strip('"\'')
    if not re.fullmatch(r'(?:[01]\d|2[0-3]):[0-5]\d', time):
        time = ''
    content = bleach.clean(markdown.markdown(m[2]), tags=['p','h1','h2','h3','h4','strong','em','a','img','ul','ol','li','blockquote','pre','code','hr','br','u','del','s','strike'], attributes={'a':['href','title'],'img':['src','alt','title']}, strip=True)
    slug = re.sub(r'^\d{4}-\d{2}-\d{2}-', '', p.stem) or p.stem
    posts.append(dict(id=p.stem, title=title, date=date, time=time, body=content, slug=slug, year=date[:4]))
posts.sort(key=lambda p: (p['date'], p['time'], p['id']), reverse=True)
# Keep assigned URLs stable when new entries share a title.
manifest = root / 'permalinks.json'
urls = json.loads(manifest.read_text(encoding='utf-8')) if manifest.exists() else {}
used = set(urls.values())
for p in posts:
    if p['id'] not in urls:
        base = f"{p['year']}/{p['slug']}"
        candidate = base
        n = 2
        while candidate in used or (root / candidate / 'index.html').exists():
            candidate = f'{base}-{n}'
            n += 1
        urls[p['id']] = candidate
        used.add(candidate)
    p['url'] = '/blog/' + '/'.join(quote(s, safe='') for s in urls[p['id']].split('/')) + '/'

def adjacent(p, direction):
    if not p:
        return ''
    older = direction == 'prev'
    label = 'Previous entry' if older else 'Next entry'
    path = 'm15 18-6-6 6-6' if older else 'm9 18 6-6-6-6'
    icon = f'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="{path}"/></svg>'
    text = f'<span><small>{label}</small><strong>{escape(p["title"])}</strong></span>'
    return f'<a class="neighbor {direction}" rel="{direction}" href="{escape(p["url"])}">' + (icon + text if older else text + icon) + '</a>'

template = (root / 'post-template.html').read_text(encoding='utf-8')
articles = []
for i, p in enumerate(posts):
    stamp = Date.fromisoformat(p['date']).strftime('%d %B %Y').lstrip('0')
    if p['time']:
        stamp += ' · ' + datetime.strptime(p['time'], '%H:%M').strftime('%I:%M%p').lstrip('0').lower()
    desc = ' '.join(bleach.clean(p['body'], tags=[], strip=True).split())[:180]
    values = dict(TITLE=escape(p['title']), URL='https://lewis.lc'+escape(p['url']), DESC=escape(html.unescape(desc)), DATE=escape(stamp), BODY=p['body'], PREV=adjacent(posts[i+1] if i+1<len(posts) else None,'prev'), NEXT=adjacent(posts[i-1] if i else None,'next'))
    target = root / urls[p['id']] / 'index.html'
    target.parent.mkdir(parents=True, exist_ok=True)
    target.write_text(re.sub(r'@@([A-Z]+)@@', lambda m: values[m[1]], template), encoding='utf-8')
    attrs = ' '.join(f'{k}="{escape(p[v])}"' for k,v in [('id','id'),('data-year','year'),('data-date','date'),('data-time','time'),('data-url','url')])
    articles.append(f'<article {attrs}><h2>{escape(p["title"])}</h2><div class="body">{p["body"]}</div></article>')
# Remove generated pages for deleted posts, retaining reserved URLs.
for key, path in urls.items():
    if key not in {p['id'] for p in posts}:
        (root / path / 'index.html').unlink(missing_ok=True)
manifest.write_text(json.dumps(urls, indent=2, ensure_ascii=False)+'\n', encoding='utf-8')
(root / 'index.html').write_text((root / 'template.html').read_text(encoding='utf-8').replace('<!-- POSTS -->', '\n'.join(articles)), encoding='utf-8')
