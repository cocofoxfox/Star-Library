"""Run the README examples on two simulated HTTPS origins. No network or clipboard access."""

import re
import sys
from pathlib import Path
from urllib.parse import urlsplit

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
PROJECT = 'https://github.com/cocofoxfox/Star-Library'
SITE = 'https://thestarlibrary.com/'
GUEST = 'https://another-world.example/room/'
TYPES = {'.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html; charset=utf-8',
         '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml'}


def check(browser, lang):
    suffix = '.zh-CN.md' if lang == 'zh' else '.md'
    readme = ROOT / ('docs/README.zh-CN.md' if lang == 'zh' else 'README.md')
    guide = PROJECT + ('/blob/main/docs/README.zh-CN.md' if lang == 'zh' else '')
    prefix = '../' if lang == 'zh' else ''
    text = readme.read_text(encoding='utf-8')
    alternate = '../README.md' if lang == 'zh' else 'docs/README.zh-CN.md'
    assert f']({alternate})' in text and (readme.parent / alternate).is_file()
    gallery = re.findall(r'(?:src="|\]\()((?:\.\./)?media/gallery/[\w-]+\.jpg)', text)
    assert len(set(gallery)) == 7
    for image in gallery:
        assert image.endswith(f'-{lang}.jpg') and (readme.parent / image).is_file()
    door, badge = re.findall(r'```html\n(.*?)\n```', text, re.S)
    home = SITE + '#' + lang + '/hall'
    assert home in text and home in badge
    index = home + '/index/table'
    assert '(' + index + ')' in text
    for asset in (f'media/index-{lang}.png', f'media/tour-{lang}.mp4', 'skills/connect-worlds/SKILL' + suffix):
        assert f'({prefix}{asset})' in text and (readme.parent / prefix / asset).is_file()
    assert (f'src="{prefix}media/tour-{lang}.mp4"' in text
            or re.search(r'^https://github[.]com/user-attachments/assets/[a-f0-9-]+$', text, re.M))
    assert (ROOT / 'CNAME').read_text().strip() == urlsplit(SITE).hostname
    assert 'name="prompt-' + lang + '"' in text
    assert (ROOT / '.github/ISSUE_TEMPLATE' / ('suggest-world' + suffix)).is_file()
    errors = []
    requests = []

    def serve(route):
        url = route.request.url.split('#')[0]
        requests.append((url, route.request.headers.get('referer')))
        if url == GUEST:
            # The other creator has only the two HTML snippets, no application script.
            route.fulfill(content_type='text/html; charset=utf-8',
                          body='<!doctype html><meta name="viewport" content="width=device-width">'
                          + '<p>' + door + '</p>' + badge)
            return
        if url.startswith(SITE):
            path = urlsplit(url[len(SITE):]).path or 'index.html'
            if path.endswith('/'):
                path += 'index.html'
            file = (ROOT / path).resolve()
            if file.is_relative_to(ROOT) and file.is_file() and file.suffix in TYPES:
                route.fulfill(content_type=TYPES[file.suffix], body=file.read_bytes())
                return
        errors.append('Unexpected request ' + url)
        route.abort()

    ctx = browser.new_context(reduced_motion='reduce', viewport={'width': 390, 'height': 844},
                              has_touch=True, accept_downloads=True, service_workers='block')
    try:
        ctx.route('**/*', serve)
        ctx.add_init_script("""Object.defineProperty(navigator,'clipboard',{value:{
          async writeText(text){window.copied=text;}
        },configurable:true})""")
        page = ctx.new_page()
        page.set_default_timeout(7500)
        page.on('pageerror', lambda e: errors.append(str(e)))
        get = page.locator
        page.goto(GUEST)
        assert get('img').evaluate('img=>img.naturalWidth>0')
        assert not [r for r in requests if r[0].startswith(SITE) and not r[0].endswith('.svg')]
        get('a img').tap()
        page.wait_for_url(SITE + 'worlds/index.html#' + lang + '/hall')
        expect(get('.cabin')).to_be_visible()
        assert page.evaluate('document.referrer') == ''
        assert (SITE, None) in requests and (SITE + 'worlds/insignia.svg', None) in requests
        get('#infoBtn').tap()
        fragment = '#zh' if lang == 'zh' else ''
        hub = SITE + 'community/'
        discord = hub + 'discord/' + fragment
        wechat = hub + 'wechat/' + fragment
        for url in [hub + fragment, discord, wechat]:
            assert '(' + url + ')' in text, url
        policy = 'SECURITY' + suffix
        form = 'broken-link' + suffix
        report = PROJECT + '/issues/new?template=' + form
        policy_text = (readme.parent / policy).read_text(encoding='utf-8')
        assert 'name="unsafe-link"' in policy_text
        assert f'({report})' in text and f'({report})' in policy_text
        assert (ROOT / '.github/ISSUE_TEMPLATE' / form).is_file()
        if lang == 'zh':
            assert 'src="../wechat/group.png"' in text
        else:
            assert 'wechat/group.png' not in text
        assert get('#guide > p > a').evaluate_all('links=>links.map(a=>a.href)') == [
            report, guide, discord, wechat]
        group = ctx.new_page()
        group.on('pageerror', lambda e: errors.append(str(e)))
        group.goto(hub + fragment)
        expect(group.locator('html')).to_have_attribute('lang', lang)
        assert group.locator('.channels a').evaluate_all('links=>links.map(a=>a.href)') == [discord, wechat]
        # Test the fixed invite without contacting Discord or joining the server.
        invite = 'https://discord.gg/2ezjhNq8ZA'
        group.route(invite, lambda route: route.fulfill(content_type='text/html', body='Invite'))
        group.locator('.channels a').first.tap()
        group.wait_for_url(invite)
        group.goto(SITE + 'wechat/' + fragment)
        group.wait_for_url(wechat)
        expect(group.locator('html')).to_have_attribute('lang', lang)
        assert group.locator('.back').evaluate('a=>a.href') == home
        assert group.locator('footer a').evaluate('a=>a.href') == discord
        expect(group.locator('#report a')).to_have_attribute('href', PROJECT + '/issues/new?template=wechat' + suffix)
        assert (ROOT / '.github/ISSUE_TEMPLATE' / ('wechat' + suffix)).is_file()
        if group.locator('#invitation').is_visible():
            assert group.locator('#code').evaluate('img=>img.naturalWidth>0')
            if lang == 'zh':
                assert group.locator('time').text_content() in text
        else:
            assert group.locator('#expired').is_visible() or group.locator('#waiting').is_visible()
        group.locator('.back').tap()
        group.wait_for_url(SITE + 'worlds/index.html#' + lang + '/hall')
        expect(group.locator('.cabin')).to_be_visible()
        group.close()
        get('.bringHome summary').tap()
        expect(get('#badgeCode')).to_have_value(badge)
        expect(get('.draftNote')).to_have_count(0)
        assert get('.bringHome a[target="_blank"]').evaluate_all('links=>links.map(a=>a.href)') == [
            guide + '#prompt-' + lang,
            PROJECT + '/issues/new?template=suggest-world' + suffix]
        get('#copyHome').tap()
        assert page.evaluate('window.copied') == badge
        # A browser's download manager can bypass request interception.
        # Verify bytes against a real loopback server in verify.py.
        expect(get('#getIcon')).to_have_attribute('href', SITE + 'worlds/insignia.svg')
        expect(get('#getIcon')).to_have_attribute('download', 'insignia.svg')
        page.evaluate("Object.defineProperty(navigator,'clipboard',{value:undefined})")
        get('#copyHome').tap()
        expect(get('#badgeCode')).to_be_focused()
        assert get('#badgeCode').evaluate('e=>e.selectionStart===0 && e.selectionEnd===e.value.length')
        # Start a separate visit. The previous visitor has selected text in a textarea.
        page.close()
        page = ctx.new_page()
        page.set_default_timeout(10000)
        page.on('pageerror', lambda e: errors.append(str(e)))
        get = page.locator
        page.goto(GUEST)
        get('a').first.click()
        page.wait_for_url(SITE + 'examples/cabin/index.html?library=star#' + lang)
        expect(get('#libraryHome')).to_have_attribute('href', '../../worlds/index.html#' + lang + '/hall')
        get('#libraryHome').tap()
        page.wait_for_url(SITE + 'worlds/index.html#' + lang + '/hall')
        expect(get('.steps')).to_be_visible()
        page.goto(index)
        get('#query').fill('Japan' if lang == 'en' else '日本')
        expect(get('#total')).to_have_text(re.compile(r'^[1-9]'))
        koi = 'Koi Pond Garden' if lang == 'en' else '日式庭院锦鲤池'
        expect(page.get_by_role('button', name=re.compile('^059 ' + koi))).to_be_visible()
        assert not errors, errors
    finally:
        ctx.close()


if __name__ == '__main__':
    with sync_playwright() as pw:
        for engine in sys.argv[1:] or ['chromium', 'firefox', 'webkit']:
            browser = getattr(pw, engine).launch()
            try:
                for language in ['zh', 'en']:
                    check(browser, language)
                    print(engine, language, 'PASS README, community, legacy WeChat, simulated Pages path, icon, clipboard fallback, cabin')
            finally:
                browser.close()
