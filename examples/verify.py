"""Local browser checks. Only tests use Playwright. No external site is contacted."""

import sys
from http.server import ThreadingHTTPServer
from threading import Thread
from urllib.parse import urlsplit

from playwright.sync_api import expect, sync_playwright

from serve import HERE, Site, static_site, worlds


def check_language(page, lang):
    expect(page.locator('html')).to_have_attribute('lang', 'en' if lang == 'en' else 'zh-CN')
    expect(page.locator(f'h1 span[lang="{lang}"]')).to_be_visible()
    expect(page.locator('main p:visible')).to_have_count(1)
    expect(page.locator(f'main p[lang="{lang}"]')).to_be_visible()
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')


def check_door(page, touch):
    # Use landmarks in the source image, independent of the link's bounding box.
    w, h = page.viewport_size.values()
    scale = max(w / 1672, h / 941)
    dx = (w - scale * 1672) * (.54 if w / h <= 2/3 else .5)
    dy = (h - scale * 941) * .57
    x, y = dx + 983 * scale, dy + 559 * scale
    marker = page.locator('.door i').bounding_box()
    assert abs(marker['x'] + marker['width'] / 2 - x) < 2
    assert abs(marker['y'] + marker['height'] / 2 - y) < 2
    select = page.touchscreen.tap if touch else page.mouse.click
    current = page.url
    select(dx + 800 * scale, dy + 530 * scale)  # Window
    expect(page).to_have_url(current)
    expect(page.locator('[data-world-fx]')).to_have_count(0)
    select(x, dy + 603 * scale)  # Lower door panel


def walkthrough(browser, a, b, touch):
    viewport = {'width': 390, 'height': 844} if touch else {'width': 1366, 'height': 768}
    page = browser.new_page(viewport=viewport, has_touch=touch)
    page.set_default_timeout(6000)
    requests, errors = [], []
    page.on('request', lambda r: requests.append(r.url))
    page.on('pageerror', lambda e: errors.append(str(e)))
    response = page.goto(a)
    assert 'access-control-allow-origin' not in response.headers
    check_language(page, 'en')
    assert page.locator('nav button').all_text_contents() == ['English', '中文']
    page.locator('button[lang="zh"]').click()
    check_language(page, 'zh')
    page.locator('summary').click()
    expect(page.locator('code')).to_contain_text(b)
    page.locator('button[lang="en"]').click()
    expect(page.locator('code')).to_contain_text(b + '#en')
    page.keyboard.press('Escape')
    check_language(page, 'en')
    page.mouse.click(8, 85)
    page.locator('.book').hover()
    assert not any(url.startswith(b) for url in requests), 'Unrequested contact with target'
    assert page.url == a + '#en'
    with page.expect_response(lambda r: r.url.split('#')[0] == b) as nav:
        if touch:
            page.locator('.book').tap()
        else:
            page.locator('.book').click()
        expect(page.locator('[data-world-fx=frost]')).to_be_visible(timeout=900)
    page.wait_for_url(b + '#en')
    assert nav.value.status == 200 and nav.value.request.is_navigation_request()
    assert nav.value.headers['x-frame-options'] == 'DENY'
    assert "frame-ancestors 'none'" in nav.value.headers['content-security-policy']
    assert 'access-control-allow-origin' not in nav.value.headers
    assert len(page.frames) == len(page.context.pages) == 1
    assert page.evaluate('document.referrer') == ''
    check_language(page, 'en')
    page.locator('#weather').click()
    expect(page.locator('#weather')).to_have_accessible_name('Start snow')
    page.locator('button[lang="zh"]').click()
    check_language(page, 'zh')
    expect(page.locator('#weather')).to_have_accessible_name('下雪')
    page.go_back()
    page.wait_for_url(a + '#en')
    expect(page.locator('[data-world-fx]')).to_have_count(0)
    page.locator('#passage').press('Enter')
    page.wait_for_url(b + '#en')
    check_door(page, touch)
    expect(page.locator('[data-world-fx=lantern]')).to_be_visible(timeout=900)
    page.wait_for_url(a + '#en')
    assert page.evaluate('document.referrer') == ''
    assert {urlsplit(u).netloc for u in requests} == {urlsplit(a).netloc, urlsplit(b).netloc}
    assert not errors, errors
    page.context.close()


def basic_links(browser, a, b):
    page = browser.new_page(java_script_enabled=False)
    page.set_default_timeout(6000)
    page.goto(a)
    expect(page.locator('small')).to_have_text(urlsplit(b).netloc)
    page.locator('.book').click()
    page.wait_for_url(b)
    page.locator('.door').click()
    page.wait_for_url(a)
    page.context.close()
    page = browser.new_page(reduced_motion='reduce')
    page.set_default_timeout(6000)
    local = (HERE / 'library' / 'index.html').as_uri()
    page.goto(local)
    page.locator('#fxToggle').click()
    expect(page.locator('.fx-still')).to_be_visible()
    page.locator('[data-effect=orbit]').click()
    expect(page.locator('[data-world-fx]')).to_have_count(0)
    page.locator('summary').click()
    expect(page.locator('code')).not_to_contain_text('file:///')
    page.locator('summary').click()
    page.locator('.book').click()
    page.wait_for_url((HERE / 'cabin' / 'index.html').as_uri() + '#en')
    check_language(page, 'en')
    expect(page.locator('#weather')).to_have_accessible_name('Start snow')
    page.locator('nav button[lang="zh"]').click()
    page.locator('.door').click()
    page.wait_for_url(local + '#zh')
    check_language(page, 'zh')
    page.context.close()


def transitions(browser, a, b):
    page = browser.new_page(viewport={'width': 844, 'height': 390}, has_touch=True)
    page.set_default_timeout(6000)
    destinations, errors = [], []
    page.on('request', lambda req: destinations.append(req.url) if req.url.startswith(b) else None)
    page.on('pageerror', lambda err: errors.append(str(err)))
    page.goto(a)
    link = page.locator('#passage')
    layer = page.locator('[data-world-fx]')
    page.locator('#fxToggle').tap()
    expect(page.locator('#fxChoices button')).to_have_count(4)
    assert page.locator('#fxChoices').evaluate('menu => menu.scrollHeight <= menu.clientHeight + 1')
    page.locator('[data-effect=orbit]').tap()
    expect(layer).to_have_attribute('data-world-fx', 'orbit')
    expect(layer).to_have_count(0)
    assert not destinations and page.url == a, 'Preview made a network request or navigated'
    page.locator('button[lang=en]').click()
    expect(link).to_have_attribute('data-crossing', 'orbit')
    page.locator('.book').tap()
    expect(layer).to_have_attribute('data-world-fx', 'orbit')
    page.keyboard.press('Escape')
    expect(layer).to_have_count(0)
    expect(page).to_have_url(a + '#en')
    page.locator('.book').dblclick()
    page.wait_for_url(b + '#en')
    assert sum(url.split('#')[0] == b for url in destinations) == 1
    page.locator('#fxToggle').click()
    page.locator('[data-effect=none]').click()
    expect(page.locator('main a')).to_have_attribute('data-crossing', 'none')
    page.locator('.door').click()
    page.wait_for_url(a + '#en')
    assert not errors, errors
    page.context.close()


def extension_and_fallback(browser, a, b):
    page = browser.new_page(viewport={'width': 390, 'height': 844})
    page.set_default_timeout(6000)
    # Simulate a contributor including one local file before the demo menu.
    def include_starter(route):
        original = route.fetch()
        marker = '<script src="../transitions/picker.js">'
        html = original.text().replace(marker, '<script src="../transitions/starter.js"></script>' + marker)
        route.fulfill(response=original, body=html)
    page.route(a, include_starter)
    page.goto(a)
    page.locator('#fxToggle').click()
    page.locator('[data-effect=ripple]').click()
    expect(page.locator('[data-world-fx=ripple]')).to_be_visible()
    page.keyboard.press('Escape')
    page.locator('.book').click()
    expect(page.locator('[data-world-fx=ripple]')).to_be_visible()
    page.wait_for_url(b + '#en')
    # A broken drawing function and a missing effect must never trap a visitor.
    page.evaluate("""() => {
      WorldLinks.register({ id:'bad', zh:'异常', en:'Error', duration:500,
        draw() { throw Error('Intentional failure'); } });
      document.querySelector('main a').dataset.crossing = 'bad';
    }""")
    page.locator('.door').click()
    page.wait_for_url(a + '#en')
    page.route('**/transitions/frost.js', lambda r: r.abort())
    page.reload()
    assert 'frost' not in page.evaluate('WorldLinks.list().map(item => item.id)')
    page.locator('.book').click()
    page.wait_for_url(b + '#en')
    page.context.close()


def blocked_embed(browser, b):
    # A blank parent has no CSP of its own. The target rejects framing.
    # A denied frame can have the target URL even when it renders nothing.
    page = browser.new_page()
    requests = []
    page.on('request', lambda r: requests.append(r.url))
    page.set_content(f'<iframe title="test" src="{b}"></iframe>', timeout=6000)
    assert b in requests and b + 'snow.js' not in requests and b + 'cabin.css' not in requests
    page.goto(b)
    expect(page.locator('#weather')).to_be_visible()
    assert b + 'snow.js' in requests and b + 'cabin.css' in requests
    page.context.close()


def unrelated_target(browser, other):
    # Change only the source author's href, before their scripts run. The third
    # server has a plain document with no scripts, no return link and no SDK.
    page = browser.new_page()
    page.set_default_timeout(6000)
    target = other + 'trail?season=winter#rock'
    with ThreadingHTTPServer(('127.0.0.1', 0), Site) as source:
        source.files = static_site('library', '../cabin/index.html', target)
        Thread(target=source.serve_forever, daemon=True).start()
        a = f'http://localhost:{source.server_port}/'
        try:
            page.goto(a)
            page.locator('nav button[lang=en]').click()
            expect(page.locator('#passage')).to_have_attribute('href', target)
            page.locator('.book').click()
            page.wait_for_url(target)
            expect(page.locator('h1')).to_have_text('Rock')
            expect(page.locator('script,a')).to_have_count(0)
            assert page.evaluate('document.referrer') == ''
            page.go_back()
            page.wait_for_url(a + '#en')
        finally:
            source.shutdown()
    page.context.close()


def library_badge(browser, a, b):
    """A visitor starts in the cabin. There is no previous library page."""
    page = browser.new_page(has_touch=True, viewport={'width': 390, 'height': 844},
                            reduced_motion='reduce')
    page.set_default_timeout(7000)
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('response', lambda r: errors.append(r.url) if r.status >= 400 else None)
    try:
        page.goto(b + '?library=star&return=https://example.invalid/#en')
        badge = page.locator('#libraryHome')
        expect(badge).to_have_accessible_name('Return to Star Library')
        expect(badge).to_have_attribute('href', a + 'worlds/index.html#en/hall')
        assert badge.locator('img').evaluate('img=>img.naturalWidth>0')
        badge.tap()
        page.wait_for_url(a + 'worlds/index.html#en/hall')
        expect(page.locator('.steps')).to_be_visible()
        assert page.evaluate('document.referrer') == ''
        page.locator('.cabin').tap()
        page.wait_for_url(b + '?library=star#en')
        page.locator('nav button[lang=zh]').tap()
        expect(badge).to_have_accessible_name('回到星夜图书馆')
        badge.press('Enter')
        page.wait_for_url(a + 'worlds/index.html#zh/hall')
        expect(page.locator('#scenery')).to_be_visible()
        assert not errors, errors
    finally:
        page.context.close()


def check():
    selected = sys.argv[1:] or ['chromium', 'firefox', 'webkit']
    with worlds() as (a, b), ThreadingHTTPServer(('127.0.0.1', 0), Site) as other, sync_playwright() as p:
        other.files = {'/trail': ('text/html', b'<!doctype html><h1 id="rock">Rock</h1>')}
        Thread(target=other.serve_forever, daemon=True).start()
        try:
            for name in selected:
                browser = getattr(p, name).launch()
                print(name, browser.version, flush=True)
                walkthrough(browser, a, b, False)
                print('  PASS  mouse, language, Back, keyboard, direct return')
                walkthrough(browser, a, b, True)
                print('  PASS  touch viewport, language and navigation')
                library_badge(browser, a, b)
                print('  PASS  direct cabin entry, cross-origin library icon, touch and keyboard')
                basic_links(browser, a, b)
                print('  PASS  JavaScript off, local files and reduced motion')
                blocked_embed(browser, b)
                print('  PASS  frame blocked, same target works at top level')
                unrelated_target(browser, f'http://127.0.0.1:{other.server_port}/')
                print('  PASS  independent unmodified target, query, fragment and Back')
                transitions(browser, a, b)
                print('  PASS  preview, language, Escape, double-click, no effect')
                extension_and_fallback(browser, a, b)
                print('  PASS  local extension, rendering error and missing effect')
                browser.close()
        finally:
            other.shutdown()


if __name__ == '__main__':
    check()
