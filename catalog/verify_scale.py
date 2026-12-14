"""Exercise large, temporary catalogs. The real CSV and site stay untouched."""
import argparse
import csv
from pathlib import Path
import shutil
import statistics
import tempfile
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from threading import Thread

from playwright.sync_api import sync_playwright, expect
import build


def sample(root, size):
    worlds = root / 'worlds'
    shutil.copytree(build.LIBRARY, worlds)
    shutil.copytree(build.HERE.parent / 'examples', root / 'examples')
    (root / 'catalog').mkdir()
    path = root / 'catalog/worlds.csv'
    data = build.load(build.HERE / 'worlds.csv')
    if size <= len(data):
        raise ValueError('Specify a size larger than the live catalog')
    first = max(int(v['id']) for v in data) + 1
    last = first + size - len(data) - 1
    for i in range(first, last+1):
        theme = build.CODES[i % len(build.CODES)] if i != last else 'other'
        data.append(dict(id=str(i), title=f'Observatory {i}', title_zh=f'观测站 {i}',
                         url=f'https://worlds.example/observation/{i}/', theme=theme, slot='',
                         tags=f'模拟 星图 sample zone{i%47} test{i}z', x='',
                         hint='Open the map to discover a new sky.', hint_zh='展开星图，看看另一片天空。',
                         notice='', notice_zh='', kind='science', genre='', device='web', video='', source=''))
    # Swap two featured slots, then move one old world into the larger directory.
    data[0]['slot'],data[1]['slot'] = data[1]['slot'],data[0]['slot']
    data[9]['slot']=''
    data[-2].update(slot='10',theme='transit')
    with path.open('w',encoding='utf-8-sig',newline='') as f:
        writer=csv.DictWriter(f,build.FIELDS,lineterminator='\n')
        writer.writeheader()
        writer.writerows(reversed(data))
    core, extra = build.compile_scripts(build.load(path))
    (worlds / 'worlds.js').write_text(core,encoding='utf8')
    (worlds / 'directory.js').write_text(extra,encoding='utf8')
    return (worlds / 'index.html').as_uri(), last, len(core.encode()), len(extra.encode())


class TestHost(ThreadingHTTPServer):
    request_queue_size = 64


class TestPage(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass

    def do_GET(self):
        if self.path.endswith('/directory.js'):
            self.server.directory_hits += 1
        super().do_GET()


def check(browser, url, size, last, server):
    ctx=browser.new_context(viewport={'width':1366,'height':768}, reduced_motion='reduce')
    errors,requests=[],[]
    ctx.route('https://**/*',lambda r:r.abort())
    p=ctx.new_page()
    p.set_default_timeout(12000)
    p.on('pageerror',lambda err:errors.append(str(err)))
    p.on('request',lambda r:requests.append(r.url))
    g=p.locator
    try:
        p.goto(url+'#zh/hall')
        expect(g('.steps')).to_be_visible()
        assert server.directory_hits == 0
        expect(g('.arch').first).to_have_attribute('data-window','1')
        g('.arch').first.click()
        expect(g('#bookTitle')).to_have_text('巴黎地铁模拟器')
        g('#readClose').click()
        expect(g('#reader')).to_be_hidden()
        p.evaluate('window.started=performance.now()')
        g('[data-go="all"]').click()
        expect(g('#total')).to_have_text(f'{size} / {size}')
        cold=p.evaluate('performance.now()-window.started')
        assert server.directory_hits == 1
        expect(g('.card')).to_have_count(24)
        g('#viewMode').click()
        expect(g('.record')).to_have_count(50)
        g('#pageNo').fill(str((size+49)//50))
        g('#pageNo').press('Enter')
        last_id=last-1
        expect(g('[data-open]').last).to_have_attribute('data-open',str(last_id))
        g(f'[data-pin="{last_id}"]').click()
        g(f'[data-open="{last_id}"]').click()
        expect(g('#bookTitle')).to_have_text(f'观测站 {last}')
        expect(g('#destination')).to_have_attribute('href',f'https://worlds.example/observation/{last}/')
        expect(g('#pages .src')).to_have_count(0)
        expect(g('#pages .letterpress')).to_be_visible()
        expect(g('#pages .pin')).to_have_attribute('aria-pressed','true')
        g('#readClose').click()
        expect(g('#reader')).to_be_hidden()
        expect(g('#pageNo')).to_have_value(str((size+49)//50))
        expect(g(f'[data-open="{last_id}"]')).to_be_focused()
        g('#query').fill(f'星图 test{last}z')
        expect(g('#total')).to_have_text(f'1 / {size}')
        g('#category').select_option('10')
        g(f'[data-open="{last_id}"]').click()
        expect(g('#after')).to_be_hidden()
        g('#readClose').click()
        expect(g('#query')).to_have_value(f'星图 test{last}z')
        expect(g('#category')).to_have_value('10')
        g('#category').select_option('-1')
        g('#query').fill('')
        g('#sortBy').click()
        expect(g('[data-open]').first).to_have_attribute('data-open',str(last_id))
        g('#onlySaved').click()
        expect(g('#total')).to_have_text(f'1 / {size}')
        g('#onlySaved').click()
        timings=p.evaluate("""end=>{
          const q=document.querySelector('#query'),times=[];
          for(const term of Array(4).fill(['Tokyo train','观测站','@skynet_tiantian','missing',String(end),'星图 zone7','']).flat()){
            const start=performance.now();
            q.value=term;q.dispatchEvent(new Event('input',{bubbles:true}));
            document.querySelector('#volumes').getBoundingClientRect();
            times.push(performance.now()-start);
          }
          return times;
        }""",last)
        expect(g('.record')).to_have_count(50)
        assert not errors, errors
        p.set_viewport_size({'width':375,'height':812})
        g('#query').fill('#'+str(last))
        expect(g('#total')).to_have_text(f'1 / {size}')
        assert p.evaluate("document.querySelector('.catalogFrame').scrollWidth <= document.querySelector('.catalogFrame').clientWidth+1")
        g('#viewMode').click()
        expect(g('.card')).to_have_count(1)
        g(f'[data-open="{last_id}"]').click()
        expect(g('#bookTitle')).to_have_text(f'观测站 {last}')
        p.goto('about:blank')
        p.goto(url+'#en/hall/book/'+str(last))
        expect(g('#bookTitle')).to_have_text(f'Observatory {last}')
        expect(g('#pages .pin')).to_have_attribute('aria-pressed','true')
        assert not errors and not any(h.startswith('https:') for h in requests),errors
        return cold, statistics.median(timings), sorted(timings)[int(.95*len(timings))]
    finally:
        ctx.close()


if __name__=='__main__':
    ap=argparse.ArgumentParser()
    ap.add_argument('--sizes',nargs='+',type=int,default=[1000,10000])
    ap.add_argument('engines',nargs='*',default=['chromium'])
    opts=ap.parse_args()
    with sync_playwright() as pw:
        for count in opts.sizes:
            with tempfile.TemporaryDirectory(prefix='star-library-') as scratch:
                start, last, core, extra = sample(Path(scratch),count)
                with TestHost(('127.0.0.1',0),partial(TestPage,directory=scratch)) as host:
                    Thread(target=host.serve_forever,daemon=True).start()
                    try:
                        start=f'http://127.0.0.1:{host.server_port}/worlds/index.html'
                        for name in opts.engines:
                            host.directory_hits=0
                            browser=getattr(pw,name).launch()
                            try:
                                cold,median,p95=check(browser,start,count,last,host)
                                print(f'{name} PASS {count} rows. Core {core} B, extra {extra} B. '
                                      f'First index {cold:.0f} ms. Search + layout median {median:.1f} ms / p95 {p95:.1f} ms.')
                            finally:
                                browser.close()
                    finally:
                        host.shutdown()
