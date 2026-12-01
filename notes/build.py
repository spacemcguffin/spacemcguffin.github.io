from pathlib import Path
from datetime import datetime
from collections import defaultdict
from html import escape
import re
import mistune

ROOT = Path(__file__).resolve().parent
markdown = mistune.create_markdown(escape=True)
months = 'January February March April May June July August September October November December'.split()
posts = []
for file in sorted((ROOT / 'posts').rglob('*.md')):
    source = file.read_text(encoding='utf-8-sig')
    match = re.fullmatch(r'---\s*\n(.*?)\n---[ \t]*\n(.*)', source, re.S)
    if not match:
        raise ValueError(f'{file}: missing front matter')
    date = re.fullmatch(r'\s*date:\s*["\']?(\d{4}-\d{2}-\d{2}(?: \d{2}:\d{2})?)["\']?\s*', match[1])
    if not date:
        raise ValueError(f'{file}: expected date: "YYYY-MM-DD HH:MM" or "YYYY-MM-DD"')
    value = date[1]
    dt = datetime.strptime(value, '%Y-%m-%d %H:%M' if len(value)>10 else '%Y-%m-%d')
    posts.append((dt, len(value)>10, file.name, markdown(match[2])))
posts.sort(key=lambda p: (p[0].date(), p[1], p[0].time()), reverse=True)
years = defaultdict(lambda: defaultdict(list))
for post in posts:
    years[post[0].year][post[0].month].append(post)
lines = []
for i,(year, groups) in enumerate(years.items()):
    lines.append(f'      <div class="timeline" data-year="{year}"'+(' hidden' if i else '')+'>')
    for month, entries in groups.items():
        label = f'{months[month-1]} {year}'
        lines.extend([f'        <section aria-label="{label}">',f'          <h2 class="month"><span>{label}</span></h2>'])
        for dt, timed, name, body in entries:
            stamp = dt.isoformat(timespec='minutes') if timed else dt.date().isoformat()
            lines.extend(['          <article class="note">',f'            <time datetime="{stamp}">',f'              <strong>{dt.day:02d}</strong>',f'              <span class="date-month">{months[month-1][:3]}</span>'])
            if timed:
                lines.append(f'              <span class="date-clock">{dt:%H:%M}</span>')
            lines.extend(['            </time>','            <div>',*['              '+line for line in body.strip().splitlines()],'            </div>','          </article>',''])
        lines.append('        </section>')
    lines.append('      </div>')
if not posts:
    lines.append('      <p>No posts yet.</p>')
template = (ROOT/'template.html').read_text(encoding='utf-8')
(ROOT/'index.html').write_text(template.replace('      <!-- GENERATED TIMELINE -->','\n'.join(lines)), encoding='utf-8')
print(f'Generated {len(posts)} posts')
