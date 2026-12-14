"""Build the static library from worlds.csv with Python 3.10+ and no network."""
import argparse
import csv
import ipaddress
import json
from pathlib import Path
import re
from urllib.parse import urlsplit

HERE = Path(__file__).resolve().parent
LIBRARY = HERE.parent / 'worlds'
FIELDS = 'id title title_zh url theme tags x hint hint_zh slot notice notice_zh kind genre device video source'.split()
KINDS = ('game', 'art', 'story', 'music', 'science', 'explore', 'make')
THEMES = [
    ('transit', '夜班车', 'Night transit'), ('gardens', '山水之间', 'Courtyards & mountains'),
    ('space', '飞出引力井', 'Beyond gravity'), ('ocean', '潜入深蓝', 'Into the blue'),
    ('architecture', '走进建筑', 'Inside architecture'), ('nature', '山谷来风', 'Wind through the valley'),
    ('motion', '追逐地平线', 'Chasing the horizon'), ('night', '暗夜回廊', 'After dark'),
    ('cities', '城市与幻境', 'Imagined cities'), ('art', '光与回声', 'Light & echoes'),
    ('other', '其他主题', 'Other themes')
]
CODES = [x[0] for x in THEMES]


def validate_link(url):
    parts = urlsplit(url)
    host = parts.hostname or ''
    if (not url.startswith('https://') or not re.fullmatch(r'[a-zA-Z0-9.-]+\.[A-Za-z]{2,63}', host)
            or parts.netloc.lower() != host or '..' in host or host.endswith(('.local', '.localhost'))
            or re.search(r'[\s<>\\\x00-\x1f\x7f"|\x60]', url)):
        raise ValueError('Use a direct HTTPS address with no login, port or local host')
    try:
        ipaddress.ip_address(host)
    except ValueError:
        pass
    else:
        raise ValueError('Use a public hostname')
    if re.search(r'[?&#](?:access_token|api_?key|auth|token|secret|signature|session|password|x-amz-signature)=',
                 url, re.I):
        raise ValueError('Remove private or signed parameters')
    return host + (parts.path or '/') + ('?' + parts.query if parts.query else '') + ('#' + parts.fragment if parts.fragment else '')


def load(source):
    seen, addresses, slots, records = set(), set(), set(), []
    with source.open('r', encoding='utf-8-sig', newline='') as src:
        reader = csv.DictReader(src, strict=True)
        if reader.fieldnames != FIELDS:
            raise ValueError('Unexpected header. See catalog/README.md')
        for r in reader:
            try:
                if None in r or None in r.values():
                    raise ValueError('Incorrect number of columns')
                for k, value in r.items():
                    if value != value.strip() or re.search(r'[\x00-\x1f\x7f]', value) or value.startswith(('=', '+', '-', '@')):
                        raise ValueError('Check spacing, formula or control character in ' + k)
                if not re.fullmatch('[1-9][0-9]{0,6}', r['id']):
                    raise ValueError('Use a stable positive integer id')
                ident = int(r['id'])
                if ident in seen:
                    raise ValueError('Duplicate id')
                seen.add(ident)
                canonical = validate_link(r['url'])
                if canonical in addresses:
                    raise ValueError('Duplicate destination')
                addresses.add(canonical)
                if not (r['title'] or r['title_zh']) or r['theme'] not in CODES:
                    raise ValueError('A title and a known theme are required')
                if r['x'] and not re.fullmatch(r'https://x[.]com/[a-zA-Z0-9_]{1,20}/status/[0-9]+', r['x']):
                    raise ValueError('Use the original public X post or leave x empty')
                if r['kind'] not in KINDS or bool(r['genre']) != (r['kind'] == 'game'):
                    raise ValueError('Use a valid category and specify a genre for games only')
                if r['device'] not in ('desktop', 'web', 'touch', 'webgpu'):
                    raise ValueError('Use a known device')
                if r['genre'] and not re.fullmatch('[a-z][a-z0-9-]*', r['genre']):
                    raise ValueError('Use a genre code')
                for key in ('video', 'source'):
                    if r[key]:
                        validate_link(r[key])
                if r['slot']:
                    slot = int(r['slot'])
                    if slot not in range(1, 101) or slot in slots:
                        raise ValueError('Each featured position must be unique and in 1..100')
                    if (slot-1)//10 != CODES.index(r['theme']):
                        raise ValueError('Featured position and theme do not match')
                    slots.add(slot)
                else:
                    slot = None
                for key in ('title', 'title_zh', 'hint', 'hint_zh', 'tags', 'notice', 'notice_zh'):
                    if len(r[key]) > 240 or any(c in r[key] for c in '<>|[]'):
                        raise ValueError('Use short plain text in ' + key)
                records.append(r)
            except ValueError as e:
                raise ValueError(f'Row {reader.line_num}: {e}') from e
    if len(slots) != 100:
        raise ValueError('Fill the 100 illustrated slots. Leave slot blank for all additional worlds.')
    return sorted(records, key=lambda r: int(r['id']))


def volume(r):
    book = dict(id=int(r['id'])-1, zh=r['title_zh'] or r['title'], en=r['title'] or r['title_zh'],
                url=r['url'], x=r['x'],
                guide=[r['hint_zh'] or r['hint'], r['hint'] or r['hint_zh']], tags=r['tags'])
    if r['notice'] or r['notice_zh']:
        book['notice'] = [r['notice_zh'] or r['notice'], r['notice'] or r['notice_zh']]
    for field in ('kind', 'genre', 'device', 'video', 'source'):
        if r[field]:
            book[field] = r[field]
    return book


def encode(obj):
    # Generated scripts also run as text in the single-file edition.
    return json.dumps(obj, ensure_ascii=False, separators=(',', ':')).replace('<', r'\u003c')


def compile_scripts(rows):
    groups = [dict(code=code, zh=zh, en=en, volumes=[]) for code, zh, en in THEMES[:10]]
    featured = sorted((r for r in rows if r['slot']), key=lambda r:int(r['slot']))
    for pos, row in enumerate(featured):
        groups[pos//10]['volumes'].append(volume(row))
    extras = [dict(**volume(r), gi=CODES.index(r['theme'])) for r in rows if not r['slot']]
    preface = '// Generated by catalog/build.py from catalog/worlds.csv. Do not edit here.\n'
    def group_js(g):
        fields = {k: v for k, v in g.items() if k != 'volumes'}
        return encode(fields)[:-1] + ',"volumes":[\n' + ',\n'.join(map(encode, g['volumes'])) + '\n]}'

    core = preface + 'window.STAR_LIBRARY = [\n' + ',\n'.join(map(group_js, groups)) + '\n];\n'
    core += 'window.STAR_COUNT = ' + str(len(rows)) + ';\n'
    core += 'window.STAR_OTHER = ' + encode(dict(zip(('code','zh','en'), THEMES[-1]))) + ';\n'
    extra = preface + 'window.STAR_EXTRA = [\n' + ',\n'.join(map(encode, extras)) + '\n];\n'
    return core, extra


def render_list(text, rows, lang):
    slots = {int(r['slot']): r for r in rows if r['slot']}
    count = 0

    def replace(_):
        nonlocal count
        count += 1
        item = volume(slots[count])
        title = item[lang] or item['en' if lang == 'zh' else 'zh']
        url, x = item['url'], item['x']
        who = x.split('/')[3] if x else ''
        label = '@' + who if who and who != 'i' else 'X'
        credit = f'[{label}]({x})' if x else '—'
        if not x and item.get('source'):
            caption = '出处' if lang == 'zh' else 'Source'
            credit = f"[{caption}]({item['source']})"
        return (f"| {item['id']+1:03} | [{title}]({url}) | " + chr(96) + urlsplit(url).hostname + chr(96) +
                f" | {credit} |")

    result = re.sub(r'^\| [0-9]{3,} \|.*$', replace, text, flags=re.M)
    if count != 100:
        raise ValueError('Expected 100 rows in the illustrated guide')
    return result


def catalog_sizes(rows):
    return len(rows), sum(r['kind'] == 'game' for r in rows)


def about(rows):
    total, games = catalog_sizes(rows)
    return f'Explore {total} worlds, including {games} games. Connect your own world with an AI agent.'


def render_counts(text, summary, path):
    # Keep the Markdown on its own line so GitHub renders the emphasis.
    start, end = '<!-- catalog-counts -->', '<!-- /catalog-counts -->'
    if text.count(start) != 1 or text.count(end) != 1 or text.index(start) > text.index(end):
        raise ValueError(f'Expected one catalog count block in {path}')
    before, body = text.split(start)
    return before + start + '\n**' + summary + '**\n' + end + body.split(end)[1]


def render_home(text, prefix, total, games):
    description = (f'Explore {total} worlds, including {games} games. '
                   'Open a book, look through the telescope or search the full index.')
    download = (f'<a lang="en" href="{prefix}catalog/worlds.csv">Download the catalog '
                f'({total} worlds, {games} games) · CSV</a> · '
                f'<a lang="zh" href="{prefix}catalog/worlds.csv">下载总表'
                f'（{total} 个项目，其中 {games} 款游戏）· CSV</a>')

    def update(pattern, replacement):
        nonlocal text
        text, count = re.subn(pattern, lambda m: replacement, text)
        if count != 1:
            raise ValueError(f'Expected one match in {prefix or "root"} page for {pattern}')

    for field in ('name="description"', 'property="og:description"'):
        update(f'<meta {field} content="[^"]*">', f'<meta {field} content="{description}">')
    update(r'<!-- catalog-download -->.*?<!-- /catalog-download -->',
           '<!-- catalog-download -->' + download + '<!-- /catalog-download -->')
    return text


def build(check=False):
    rows = load(HERE / 'worlds.csv')
    core, extra = compile_scripts(rows)
    files = {LIBRARY / 'worlds.js': core, LIBRARY / 'directory.js': extra}
    root = HERE.parent
    total, games = catalog_sizes(rows)
    for lang, name, summary in [
        ('en', 'README.md', f'{total} worlds, including {games} games'),
        ('zh', 'README.zh-CN.md', f'全馆 {total} 个项目，其中 {games} 款游戏'),
    ]:
        home = root / 'docs' / name if lang == 'zh' else root / name
        for path in (home, HERE / name, LIBRARY / name):
            text = path.read_text(encoding='utf8')
            if path.parent == LIBRARY:
                text = render_list(text, rows, lang)
            files[path] = render_counts(text, summary, path)
    for path, prefix in [(root / 'index.html', ''), (LIBRARY / 'index.html', '../')]:
        files[path] = render_home(path.read_text(encoding='utf8'), prefix, total, games)
    for file, data in files.items():
        if check:
            if not file.exists() or file.read_text(encoding='utf8') != data:
                raise ValueError('Rebuild ' + str(file.relative_to(root)) + ' with python catalog/build.py')
        else:
            file.write_text(data, encoding='utf8', newline='\n')
    print(f'{total} worlds, {games} games, {sum(bool(r["slot"]) for r in rows)} on the shelves')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    mode = parser.add_mutually_exclusive_group()
    mode.add_argument('--check', action='store_true', help='Validate without writing')
    mode.add_argument('--about', action='store_true', help='Print the repository description without publishing')
    args = parser.parse_args()
    if args.about:
        print(about(load(HERE / 'worlds.csv')))
    else:
        build(args.check)
