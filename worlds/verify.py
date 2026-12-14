"""Local Star Library regression tests. No external site is loaded.

Run with Python 3.10+, Playwright and installed browser engines.
python -B verify.py --full chromium firefox webkit
"""
import argparse
import csv
import re
from contextlib import contextmanager
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
from urllib.parse import urlsplit

from playwright.sync_api import expect, sync_playwright

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent
FILE = (HERE / 'index.html').as_uri()
with (ROOT / 'catalog/worlds.csv').open(encoding='utf-8-sig', newline='') as f:
    ROWS = list(csv.DictReader(f))
TOTAL = len(ROWS)
GAME_COUNT = sum(row['kind'] == 'game' for row in ROWS)
LAST_ID = str(max(int(row['id']) for row in ROWS)-1)
MAX_WAIT = 5200
TYPES = {'.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html; charset=utf-8',
         '.webp': 'image/webp', '.svg': 'image/svg+xml', '.csv': 'text/csv; charset=utf-8'}


class PreviewServer(ThreadingHTTPServer):
    # A new browser context can request every script and cover at once.
    request_queue_size = 64


class Page(BaseHTTPRequestHandler):
    def log_message(self, *args):
        pass

    def do_GET(self):
        path = (ROOT / urlsplit(self.path).path.lstrip('/')).resolve()
        if (not path.is_file() or not path.is_relative_to(ROOT) or
                path.suffix not in TYPES or path.relative_to(ROOT).parts[0] not in ('worlds', 'examples', 'catalog')):
            self.send_error(404)
            return
        content = path.read_bytes()
        self.send_response(200)
        self.send_header('Content-Type', TYPES[path.suffix])
        self.send_header('Content-Length', str(len(content)))
        self.end_headers()
        try:
            self.wfile.write(content)
        except (BrokenPipeError, ConnectionResetError, ConnectionAbortedError):
            pass


@contextmanager
def library(browser, url, *, size=(1440, 810), touch=False, motion=False):
    context = browser.new_context(viewport=dict(zip(('width', 'height'), size)), has_touch=touch,
                                  accept_downloads=True, reduced_motion='no-preference' if motion else 'reduce')
    errors, outgoing = [], []

    def mock(route):
        outgoing.append((route.request.url, route.request.headers.get('referer')))
        route.fulfill(content_type='text/html', body='<!doctype html><h1>Other origin</h1>')

    context.route(re.compile('^https?://(?!127[.]0[.]0[.]1:)'), mock)
    page = context.new_page()
    page.set_default_timeout(MAX_WAIT)
    page.on('pageerror', lambda err: errors.append(str(err)))
    page.on('console', lambda msg: errors.append(msg.text[:180]) if msg.type == 'error' else None)
    page.on('requestfailed', lambda r: errors.append((r.url[:160], r.failure))
            if 'REFUSED' in str(r.failure) else None)
    page.on('response', lambda response: errors.append(response.url) if response.status >= 400 else None)
    try:
        page.goto(url)
        page.wait_for_selector('#hotspots button')
        expect(page.locator('#scenery')).to_have_js_property('complete', True)
        assert page.locator('#scenery').evaluate('image => image.naturalWidth > 0')
        yield page, outgoing
        assert not outgoing, outgoing
        assert not errors, errors
    except Exception:
        print('  Error at', page.url, errors, outgoing, flush=True)
        raise
    finally:
        context.close()


def room(page, scene):
    expect(page.locator('body')).to_have_attribute('data-room', scene)
    expect(page.locator('#reader')).to_be_hidden()


def volume(page, n, lang=None):
    expect(page.locator('#reader')).to_be_visible()
    info = page.evaluate("""() => {
      const el = s => document.querySelector(s);
      return [el('#bookTitle').textContent, el('#destination').getAttribute('href'), el('.src').href,
        el('.rightPage .folioNo').textContent.slice(-3),el('.leftPage .plate').style.getPropertyValue('--strip'),
        el('#destination').referrerPolicy,el('.src').rel,document.documentElement.lang];
    }""")
    lang = lang or ('en' if info[-1] == 'en' else 'zh')
    book = ITEMS[n]
    assert info[:4] == [book[lang], book['url'], book['x'] or book['source'], f'{n + 1:03}'], (n, info)
    assert page.locator('#newTab').evaluate('a=>[a.getAttribute("href"),a.target,a.referrerPolicy]') == [
        book['url'], '_blank', 'no-referrer']
    assert (f'strip-{n // 10 + 1}.webp' in info[4] or 'blob:' in info[4]) and info[5] == 'no-referrer'
    assert set(info[6].split()) >= {'noreferrer', 'noopener'}
    key = 'notice_zh' if lang == 'zh' else 'notice'
    note = next(row[key] for row in ROWS if int(row['id']) == n + 1)
    assert page.locator('.warning').all_text_contents() == ([note] if note else [])


def close(page):
    page.locator('#readClose').click()
    expect(page.locator('#reader')).to_be_hidden()


def metadata(browser, url):
    with library(browser, url) as (page, _):
        expect(page.locator('html')).to_have_attribute('lang', 'en')
        assert page.locator('.language button').all_text_contents() == ['English', '中文']
        expect(page.locator('#en')).to_have_attribute('aria-pressed', 'true')
        data = page.evaluate('STAR_LIBRARY')
        assert len(data) == 10 and all(len(group['volumes']) == 10 for group in data)
        books = [book for group in data for book in group['volumes']]
        for lang, name in [('en', 'README.md'), ('zh', 'README.zh-CN.md')]:
            md = (HERE / name).read_text(encoding='utf-8')
            rows = [line for line in md.splitlines() if re.match(r'^\| \d{3} \|', line)]
            assert len(rows) == len(books) == len({v['url'] for v in books}) == len({v['x'] or v['source'] for v in books}) == 100
            for i, (v, row) in enumerate(zip(books, rows), 1):
                credit = v['x'] or v['source']
                assert row.startswith(f'| {i:03} |') and row.endswith(f"]({credit}) |")
                assert re.findall(r'\]\(([^)]+)\)', row) == [v['url'], credit], (i, row)
                assert f"[{v[lang]}]" in row and urlsplit(v['url']).hostname in row
                assert v['url'].startswith('https://') and credit.startswith('https://')
                if v['x']:
                    assert v['x'].startswith('https://x.com/')
                assert len(v['guide']) == 2 and all(v['guide'])
        images = [f.name for f in (HERE / 'art').glob('*.webp')]
        assert len(images) == 16
        broken = page.evaluate("""async names => {
          const valid = await Promise.all(names.map(async f => {
            const i=new Image();i.src='art/'+f;await i.decode();return i.naturalWidth>1480&&i.naturalHeight>=900;
          }));
          return names.filter((_,k)=>!valid[k]);
        }""", images)
        assert not broken, broken
        return books


def tour(browser, url, full):
    with library(browser, url) as (p, outgoing):
        get = p.locator
        room(p, 'hall')
        assert get('#app iframe').count() == 0
        for i in [0, 10, 30, 20, 24]:
            win = get(f'[data-window="{i}"]')
            win.click(position={'x': win.bounding_box()['width'] * .47, 'y': win.bounding_box()['height'] * .8})
            volume(p, i)
            close(p)
        get('.sphere').click()
        expect(get('#reader')).to_be_visible()
        assert get('.warning').count() == 0
        close(p)
        get('.steps').click()
        room(p, 'stair')
        for i in [0, 10, 30, 20, 21, 23]:
            get(f'[data-window="{i}"]').click()
            volume(p, i)
            close(p)
        get('.passage').click()
        room(p, 'gallery')
        get('.observatory').click()
        room(p, 'lens')
        p.keyboard.press('Escape')
        room(p, 'gallery')
        for g in range(10) if full else [0, 4, 9]:
            get(f'[data-case="{g}"]').click()
            expect(get('#reader')).to_be_visible()
            assert int(get('.folioNo:visible').inner_text()[-3:]) in range(g * 10 + 1, g * 10 + 11)
            close(p)
            get(f'[data-bay="{g}"] .plaque').click()
            room(p, 'shelf')
            expect(get('.leaf')).to_have_count(10)
            expect(get(f'.leaf[data-id="{g * 10}"]')).to_be_visible()
            get('[data-go="gallery"]').click()
            room(p, 'gallery')
        get('.downstairs').click()
        room(p, 'stair')
        get('.return').click()
        room(p, 'hall')
        get('.telescope').click()
        room(p, 'lens')
        get('.dial').click()
        get('.scopeTitle button').click()
        volume(p, 21)
        close(p)
        get('[data-go="shelf"]').click()
        room(p, 'shelf')
        get('.leaf[data-id="22"]').click()
        volume(p, 22)
        close(p)
        get('[data-go="lens"]').click()
        expect(get('.star[data-id="22"]')).to_have_attribute('aria-pressed', 'true')
        get('#whichRoute').click()
        in_sky = sum(row['theme'] == 'space' for row in ROWS)
        expect(get('#total')).to_have_text(f'{in_sky} / {TOTAL}')
        expect(get('.card')).to_have_count(min(24, in_sky))
        get('#catClose').click()
        room(p, 'lens')
        get('#logo').click()
        room(p, 'hall')
        assert not outgoing


def all_books(browser, url, full):
    # Separate page histories keep browser history limits independent of test speed.
    for g in range(10) if full else [0, 7, 9]:
        lang = 'zh' if g % 2 == 0 else 'en'
        base = url + '#' + lang
        for mode, entry in [('leaf', f'/shelf/{g+1}'), ('star', f'/lens/{g+1}'), ('card', '/hall/index')]:
            with library(browser, base + entry) as (p, _):
                if mode == 'card':
                    expect(p.locator('.card')).to_have_count(24)
                    p.locator('#category').select_option(str(g))
                    theme = p.evaluate('i => STAR_LIBRARY[i].code', g)
                    count = sum(row['theme'] == theme for row in ROWS)
                    expect(p.locator('#total')).to_have_text(f'{count} / {TOTAL}')
                    expect(p.locator('.card')).to_have_count(min(24, count))
                for vi in range(10) if full else [0, 4, 9]:
                    n = g * 10 + vi
                    sel = f'.{mode}[data-id="{n}"]' if mode != 'card' else f'[data-open="{n}"]'
                    p.locator(sel).click()
                    volume(p, n, lang)
                    close(p)
        print(f'    shelf, sky, index {g+1:02}', flush=True)


def index(browser, url):
    with library(browser, url) as (p, _):
        get = p.locator
        get('#en').click()
        get('#hintsBtn').click()
        expect(get('body')).to_have_class(re.compile('hiddenHints'))
        get('#hintsBtn').click()
        get('#infoBtn').click()
        expect(get('#infoTitle')).to_have_text('Visitor guide')
        p.keyboard.press('Escape')
        get('[data-go="saved"]').click()
        expect(get('#empty')).to_be_visible()
        get('#onlySaved').click()
        expect(get('.card')).to_have_count(24)
        expect(get('#total')).to_have_text(f'{TOTAL} / {TOTAL}')
        get('#category').select_option('-3')
        expect(get('#total')).to_have_text(f'{GAME_COUNT} / {TOTAL}')
        get('#category').select_option('-1')
        get('#query').fill('tokyo train')
        expect(get('[data-open="0"]')).to_be_visible()
        get('#query').fill('Koenji')
        expect(get('[data-open="0"]')).to_be_visible()
        get('#query').fill('苏州 雨')
        expect(get('[data-open="10"]')).to_be_visible()
        get('#query').fill('')
        get('#viewMode').click()
        expect(get('.record')).to_have_count(50)
        get('#pageNext').click()
        expect(get('[data-open="99"]')).to_be_visible()
        expect(get('.filter #sortBy')).to_be_visible()
        get('#sortBy').click()
        expect(get('[data-open]').first).to_have_attribute('data-open', LAST_ID)
        get('#sortBy').click()
        get('#viewMode').click()
        for query in ['011', '苏园林', 'skynet2000.github.io', '@skynet_tiantian', 'Shuiyue']:
            get('#query').fill(query)
            expect(get('[data-open="10"]')).to_be_visible()
        get('#query').fill('no-match-for-this')
        expect(get('#empty')).to_be_visible()
        get('#query').fill('011')
        get('[data-open="10"]').click()
        volume(p, 10, 'en')
        expect(get('#after')).to_be_hidden()
        get('.bookActions .pin').click()
        p.keyboard.press('Escape')
        expect(get('#reader')).to_be_hidden()
        expect(get('#query')).to_have_value('011')
        get('#query').fill('')
        get('#pageNo').fill('5')
        get('#pageNo').press('Enter')
        expect(get('#pageNo')).to_have_value('5')
        get('[data-pin="99"]').click()
        get('#onlySaved').click()
        expect(get('.card')).to_have_count(2)
        get('[data-open="10"]').click()
        p.keyboard.press('ArrowRight')
        volume(p, 99, 'en')
        get('#after').click()
        volume(p, 10, 'en')
        close(p)
        with p.expect_download() as download:
            get('#export').click()
        content = Path(download.value.path()).read_text(encoding='utf-8')
        for n in [10, 99]:
            assert ITEMS[n]['url'] in content and ITEMS[n]['x'] in content
        p.reload()
        expect(get('.card')).to_have_count(2)
        get('[data-pin="99"]').click()
        expect(get('.card')).to_have_count(1)
        get('#catClose').click()
        room(p, 'hall')
        get('#zh').click()
        p.keyboard.press('/')
        expect(get('#query')).to_be_focused()
        p.keyboard.press('Escape')
        expect(get('#catalog')).to_be_hidden()
        if p.evaluate("typeof window.AudioContext==='function'"):
            get('#audioBtn').click()
            expect(get('#audioBtn')).to_have_attribute('aria-pressed', 'true')
            get('#audioBtn').click()
            expect(get('#audioBtn')).to_have_attribute('aria-pressed', 'false')
        else:
            expect(get('#audioBtn')).to_be_hidden()
            print('    AudioContext unavailable, sound control hidden', flush=True)


def travel(browser, url, portable=False):
    with library(browser, url + '#en/hall', motion=True) as (p, outgoing):
        get = p.locator
        get('#infoBtn').click()
        get('.bringHome summary').click()
        with p.expect_download(timeout=MAX_WAIT) as download:
            get('#getIcon').click()
        assert download.value.suggested_filename == 'insignia.svg'
        assert Path(download.value.path()).read_bytes() == (HERE / 'insignia.svg').read_bytes()
        get('#infoClose').click()
        get('[data-go="all"]').click()
        expect(get('.catHead #csvFile')).to_be_visible()
        expect(get('.pageBar #csvFile')).to_have_count(0)
        expect(get('#export')).to_be_hidden()
        with p.expect_download(timeout=MAX_WAIT) as table:
            get('#csvFile').click()
        assert Path(table.value.path()).read_bytes() == (ROOT / 'catalog/worlds.csv').read_bytes()
        get('#catClose').click()
        expect(get('#catalog')).to_be_hidden()
        get('.cabin').click()
        p.wait_for_url(lambda here: here.endswith('?library=star#en'))
        assert 'url(' in p.evaluate("getComputedStyle(document.body,'::before').backgroundImage")
        expect(get('#libraryHome')).to_have_accessible_name('Return to Star Library')
        assert get('#libraryHome img').evaluate('img => img.naturalWidth > 0')
        get('#libraryHome').click()
        p.wait_for_url(url + '#en/hall')
        room(p, 'hall')
        get('.cabin').click()
        p.wait_for_url(lambda here: here.endswith('?library=star#en'))
        get('main a').click()
        p.wait_for_url(lambda here: here.startswith(url+'#en'))
        room(p, 'hall')
        get('[data-window="10"]').click()
        volume(p, 10, 'en')
        get('#before').click()
        p.wait_for_url(lambda here: here.endswith('#en/hall/book/010'))
        volume(p, 9, 'en')
        expect(get('#turning')).to_be_hidden()
        get('#after').click()
        p.wait_for_url(lambda here: here.endswith('#en/hall/book/011'))
        expect(get('#turning')).to_be_hidden()
        if portable:
            assert 'blob:' in get('#paper').evaluate('el=>getComputedStyle(el).backgroundImage')
            assert 'blob:' in get('.leftPage .plate').evaluate("el=>getComputedStyle(el,'::before').backgroundImage")
        current = p.url
        with p.context.expect_page(timeout=MAX_WAIT) as new_page:
            get('#newTab').click()
        other = new_page.value
        expect(other.locator('h1')).to_have_text('Other origin')
        assert other.evaluate('window.opener===null && document.referrer===""')
        assert outgoing == [(ITEMS[10]['url'], None)], outgoing
        outgoing.clear()
        other.close()
        expect(p).to_have_url(current)
        volume(p, 10, 'en')
        get('#destination').click()
        expect(get('[data-world-fx]')).to_have_count(1)
        p.keyboard.press('Escape')
        expect(get('[data-world-fx]')).to_have_count(0)
        volume(p, 10, 'en')
        assert not outgoing
        get('#destination').click()
        expect(get('h1')).to_have_text('Other origin')
        assert outgoing == [(ITEMS[10]['url'], None)], outgoing
        outgoing.clear()
        p.go_back()
        volume(p, 10, 'en')
        expect(get('[data-world-fx]')).to_have_count(0)
        close(p)
        room(p, 'hall')


def compact(browser, url):
    with library(browser, url, size=(390, 844), touch=True) as (p, _):
        get = p.locator
        get('[data-window="10"]').tap()
        volume(p, 10)
        get('#after').tap()
        volume(p, 11)
        get('#readClose').tap()
        room(p, 'hall')
        for _ in range(5):
            if get('#viewport').evaluate('el=>el.scrollLeft+el.clientWidth>el.scrollWidth-12'):
                break
            old = get('#viewport').evaluate('el=>el.scrollLeft')
            get('#panRight').tap()
            expect(get('#viewport')).not_to_have_js_property('scrollLeft', old)
        get('.telescope').tap()
        room(p, 'lens')
        for n in range(20, 30):
            get(f'.star[data-id="{n}"]').tap()
            volume(p, n)
            get('#readClose').tap()
            room(p, 'lens')
        get('[data-go="shelf"]').tap()
        for n in [20, 24, 29]:
            leaf = get(f'.leaf[data-id="{n}"]')
            leaf.evaluate("el=>el.scrollIntoView({inline:'center'})")
            leaf.tap()
            volume(p, n)
            get('#readClose').tap()
            room(p, 'shelf')
        get('[data-go="gallery"]').tap()
        room(p, 'gallery')
        get('[data-bay="1"] .plaque').tap()
        room(p, 'shelf')
        p.set_viewport_size({'width': 844, 'height': 390})
        get('[data-go="lens"]').tap()
        get('.star[data-id="17"]').tap()
        volume(p, 17)
        get('#readClose').tap()
        get('[data-go="all"]').tap()
        expect(get('.card')).to_have_count(24)


def compact_catalog(browser, url):
    for lang, width, height in [('en', 320, 568), ('zh', 390, 844)]:
        with library(browser, url + '#' + lang + '/stair/index', size=(width, height), touch=True) as (p, _):
            get = p.locator
            expect(get('.card')).to_have_count(24)
            for w, h in [(width, height), (height, width), (width, height)]:
                p.set_viewport_size({'width': w, 'height': h})
                boxes = [get(k).bounding_box() for k in ('.searchBox', '#category', '#sortBy')]
                assert max(r['y'] for r in boxes) - min(r['y'] for r in boxes) < 1
                for k in ['.catHead', '.catalogFrame', '#volumes']:
                    assert get(k).evaluate('e => e.scrollWidth <= e.clientWidth + 1'), (w, k)
                for k in ['#viewMode', '#csvFile', '#sortBy', '#onlySaved', '#catClose', '#pageNext']:
                    r = get(k).bounding_box()
                    # Firefox can return 43.99998474121094 for a 44 CSS pixel control.
                    assert round(min(r['width'], r['height']), 3) >= 44 and r['x'] + r['width'] <= w, (w, k, r)
            get('#pageNext').tap()
            expect(get('#pageNo')).to_have_value('2')
            get('#sortBy').tap()
            expect(get('[data-open]').first).to_have_attribute('data-open', LAST_ID)
            get('#viewMode').tap()
            get('#category').select_option('1')
            get('#query').tap()
            get('#query').fill('苏州 雨')
            get('#query').press('Enter')
            expect(get('.record')).to_have_count(1)
            expect(get('#export')).to_be_hidden()
            with p.expect_download() as dl:
                get('#csvFile').tap()
            assert Path(dl.value.path()).read_bytes() == (ROOT / 'catalog/worlds.csv').read_bytes()
            get('.record .pin').tap()
            get('#onlySaved').tap()
            expect(get('#export')).to_be_visible()
            get('.record [data-open]').tap()
            volume(p, 10, lang)
            get('#readClose').tap()
            expect(get('#query')).to_have_value('苏州 雨')
            expect(get('.record')).to_have_count(1)
            get('.record .pin').tap()
            expect(get('#export')).to_be_hidden()
            expect(get('#csvFile')).to_be_visible()


def check():
    global ITEMS
    ap = argparse.ArgumentParser()
    ap.add_argument('--full', action='store_true')
    ap.add_argument('--portable', type=Path, help='Also check the single-file build')
    ap.add_argument('engines', nargs='*')
    args = ap.parse_args()
    with PreviewServer(('127.0.0.1', 0), Page) as server, sync_playwright() as pw:
        Thread(target=server.serve_forever, daemon=True).start()
        url = f'http://127.0.0.1:{server.server_port}/worlds/index.html'
        try:
            for name in args.engines or ['chromium', 'firefox', 'webkit']:
                browser = getattr(pw, name).launch()
                try:
                    print(name, browser.version, flush=True)
                    ITEMS = metadata(browser, url)
                    print('  PASS 100 shelf links, sources, 16 image assets', flush=True)
                    if args.portable:
                        offline = args.portable.resolve().as_uri()
                        tour(browser, offline, False)
                        travel(browser, offline, True)
                        print('  PASS single-file navigation, illustrations, cabin and Back', flush=True)
                    tour(browser, url, args.full)
                    print('  PASS hall, staircase, gallery, shelves, telescope', flush=True)
                    index(browser, url)
                    print('  PASS index, search, bookmarks, export, language, sound', flush=True)
                    travel(browser, url)
                    print('  PASS cabin, page turn, Escape, mock destination and Back', flush=True)
                    compact(browser, url)
                    compact_catalog(browser, url)
                    print('  PASS touch, portrait and landscape', flush=True)
                    tour(browser, FILE, False)
                    print('  PASS double-clicked HTML', flush=True)
                    all_books(browser, url, args.full)
                    print('  PASS all 300 entries' if args.full else '  PASS sampled books', flush=True)
                finally:
                    browser.close()
        finally:
            server.shutdown()


if __name__ == '__main__':
    check()
