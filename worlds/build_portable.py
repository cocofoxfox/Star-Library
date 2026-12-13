"""Build the self-contained Star Library. Uses Python 3.10+, no network.

Usage: python build_portable.py path/to/Star-Library.html
The output is deterministic. Rebuild it after changing art, links or scripts.
"""
import argparse
import base64
import hashlib
import json
from pathlib import Path
import re

LIBRARY = Path(__file__).resolve().parent
CABIN = LIBRARY.parent / 'examples' / 'cabin'


def encoded(data):
    return base64.b64encode(data).decode('ascii')


def replace_one(string, before, after):
    if string.count(before) != 1:
        raise ValueError(f'Expected a single occurrence of {before!r}')
    return string.replace(before, after)


def read_files(directory):
    text = (directory / 'index.html').read_text(encoding='utf8')
    css = '\n'.join((directory / x).read_text(encoding='utf8')
                    for x in re.findall(r'<link rel="stylesheet" href="([^"]+)">', text))
    scripts = []
    for url, code in re.findall(r'<script(?: src="([^"]+)")?>(.*?)</script>', text, re.S):
        scripts.append((directory / url).read_text(encoding='utf8') if url else code)
    body = re.search(r'<body[^>]*>(.*?)<script', text, re.S)[1]
    body = re.sub(r'<noscript>.*?</noscript>', '', body, flags=re.S)
    css = re.sub(r'url\(["\x27]?(?:art/)?([\w-]+)[.]webp["\x27]?\)', r'var(--plate-\1)', css)
    return body, css, '\n'.join(scripts)


def build():
    main, style, main_js = read_files(LIBRARY)
    cabin, cabin_style, cabin_js = read_files(CABIN)
    catalog = (LIBRARY.parent / 'catalog' / 'worlds.csv').read_bytes()
    main = replace_one(main, 'href="../catalog/worlds.csv"', 'href="data:text/csv;base64,' + encoded(catalog) + '"')
    main_js = (LIBRARY / 'directory.js').read_text(encoding='utf8') + '\n' + main_js
    logo = 'data:image/svg+xml;base64,' + encoded((LIBRARY / 'insignia.svg').read_bytes())
    main = replace_one(main, 'src="insignia.svg"', f'src="{logo}"')
    main = replace_one(main, ' src="art/hall.webp"', '')
    cabin = replace_one(cabin, 'src="../../worlds/insignia.svg"', f'src="{logo}"')
    cabin = replace_one(cabin, 'href="../../worlds/index.html"', 'href="./"')
    cabin = replace_one(cabin, 'href="../library/index.html"', 'href="./"')
    main_js = replace_one(main_js, "const art=name=>'art/'+name+'.webp';",
                          'const art=name=>picture(name);')
    main_js = replace_one(main_js, "'../examples/cabin/index.html?library=star'",
                          "localPage+'?library=star'")
    cabin_js = replace_one(cabin_js, "badge?.getAttribute('href').split('#')[0] || '../../worlds/index.html'", 'localPage')
    cabin_js = replace_one(cabin_js, "'worlds/index.html'", "'Star Library'")
    images = {p.stem: encoded(p.read_bytes()) for p in sorted((LIBRARY / 'art').glob('*.webp'))}
    images['cabin'] = encoded((CABIN / 'cabin.webp').read_bytes())
    loader = """
(() => {
'use strict';
const localPage=location.href.split(/[?#]/)[0];
const inCabin=new URLSearchParams(location.search).get('library')==='star';
const artFiles=@@images@@;
const cache=new Map();
function picture(key){
  if(!cache.has(key)){
    const data=atob(artFiles[key]);
    const bytes=new Uint8Array(data.length);
    for(let i=0;i<data.length;i++)bytes[i]=data.charCodeAt(i);
    const url=URL.createObjectURL(new Blob([bytes],{type:'image/webp'}));
    cache.set(key,url);
    delete artFiles[key];
  }
  return cache.get(key);
}
const template=document.getElementById(inCabin?'cabin-view':'library-view');
document.body.prepend(template.content);
template.remove();
const colors=document.createElement('style');
colors.textContent=inCabin?@@cabin_css@@:@@library_css@@;
document.head.append(colors);
for(const id of inCabin?['cabin']:['folio','shelf']){
  document.documentElement.style.setProperty('--plate-'+id,'url('+picture(id)+')');
}
if(inCabin) {
  document.title='Aurora Cabin · 极光小屋';
  @@cabin_js@@
} else {
  @@library_js@@
}
})();
"""
    for key, value in [('images', json.dumps(images, separators=(',', ':'))),
                       ('cabin_css', json.dumps(cabin_style, ensure_ascii=False)),
                       ('library_css', json.dumps(style, ensure_ascii=False)),
                       ('cabin_js', cabin_js), ('library_js', main_js)]:
        loader = replace_one(loader, '@@' + key + '@@', value)
    assert '</script' not in loader.lower()
    digest = encoded(hashlib.sha256(loader.encode('utf8')).digest())
    return f"""<!doctype html>
<html lang="en" data-bilingual>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="theme-color" content="#110e10">
<meta name="referrer" content="no-referrer">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; script-src 'sha256-{digest}'; img-src data: blob:; object-src 'none'; base-uri 'none'; form-action 'none'">
<title>Star Library · 星夜图书馆 | LinkOurWorlds</title>
<link rel="icon" href="{logo}">
<style>body{{margin:0;background:#100b0c;color:#fff0d6}}</style>
</head>
<body data-room="hall">
<template id="library-view">{main}</template>
<template id="cabin-view">{cabin}</template>
<noscript>Enable JavaScript to visit the library. <span lang="zh">请开启 JavaScript，以便参观星夜图书馆。</span></noscript>
<script>{loader}</script>
</body>
</html>
"""


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('output', type=Path)
    args = parser.parse_args()
    if args.output.suffix.lower() != '.html' or args.output.resolve().is_relative_to(LIBRARY.parent):
        parser.error('Choose an HTML path outside the source directory.')
    args.output.write_bytes(build().encode('utf8'))
    print(f'{args.output.name}  {args.output.stat().st_size:,} bytes')
