"""Run two loopback-only static origins for the demo. Neither page needs this in production."""

from contextlib import ExitStack, contextmanager
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Event, Thread
from urllib.parse import urlsplit

HERE = Path(__file__).resolve().parent


def static_site(folder, local_link, destination):
    """Prepare independent static responses. Replace one relative link at startup."""
    files = {}
    types = {'.css': 'text/css', '.webp': 'image/webp', '.js': 'text/javascript'}
    for path in (HERE / folder).iterdir():
        if path.suffix in types and path.is_file() and not path.is_symlink():
            files['/' + path.name] = (types[path.suffix], path.read_bytes())
    # Each origin serves its own copy. No CDN or requests to the other site.
    for path in (HERE / 'transitions').iterdir():
        if path.suffix in ('.css', '.js') and path.is_file() and not path.is_symlink():
            files['/transitions/' + path.name] = (types[path.suffix], path.read_bytes())
    html = (HERE / folder / 'index.html').read_text(encoding='utf-8')
    marker = f'href="{local_link}"'
    if html.count(marker) != 1:
        raise ValueError(f'Expected one {marker} in {folder}/index.html')
    html = html.replace(marker, f'href="{destination}"')
    if folder == 'cabin':
        # Keep the badge local to this host. Its fixed link goes to the other origin.
        files['/worlds/insignia.svg'] = ('image/svg+xml', (HERE.parent / 'worlds/insignia.svg').read_bytes())
        html = html.replace('href="../../worlds/index.html"', f'href="{destination}worlds/index.html"')
    page = html.replace('>' + local_link[3:] + '</small>', '>' + urlsplit(destination).netloc + '</small>').encode()
    files['/'] = files['/index.html'] = ('text/html; charset=utf-8', page)
    return files


class Site(BaseHTTPRequestHandler):
    def log_message(self, *args):
        pass

    def do_GET(self):
        path = urlsplit(self.path).path
        if path not in self.server.files:
            self.send_error(404)
            return
        kind, data = self.server.files[path]
        self.send_response(200)
        self.send_header('Content-Type', kind)
        self.send_header('Content-Length', str(len(data)))
        self.send_header('Content-Security-Policy',
                         "default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; "
                         "script-src 'self' 'unsafe-inline'; frame-ancestors 'none'; "
                         "connect-src 'none'; object-src 'none'; base-uri 'none'")
        self.send_header('X-Frame-Options', 'DENY')
        self.send_header('X-Content-Type-Options', 'nosniff')
        self.send_header('Referrer-Policy', 'no-referrer')
        self.end_headers()
        self.wfile.write(data)


@contextmanager
def worlds():
    with ExitStack() as stack:
        library, cabin = [stack.enter_context(ThreadingHTTPServer(('127.0.0.1', 0), Site))
                          for _ in range(2)]
        a = f'http://127.0.0.1:{library.server_port}/'
        b = f'http://localhost:{cabin.server_port}/'
        library.files = static_site('library', '../cabin/index.html', b)
        cabin.files = static_site('cabin', '../library/index.html', a)
        # The first origin also serves the full hall. Only the cabin lives on the second.
        hall = HERE.parent / 'worlds'
        types = {'.html': 'text/html; charset=utf-8', '.svg': 'image/svg+xml',
                 '.webp': 'image/webp', '.js': 'text/javascript', '.css': 'text/css'}
        for path in [*hall.iterdir(), *(hall / 'art').glob('*.webp')]:
            if path.suffix not in types or not path.is_file() or path.is_symlink():
                continue
            data = path.read_bytes()
            if path.name == 'library.js':
                data = data.replace(b'../examples/cabin/index.html?library=star', (b + '?library=star').encode())
            library.files['/worlds/' + path.relative_to(hall).as_posix()] = (types[path.suffix], data)
        library.files.update({'/examples' + key: value for key, value in library.files.items()
                              if key.startswith('/transitions/')})
        library.files['/catalog/worlds.csv'] = ('text/csv; charset=utf-8',
                                                (HERE.parent / 'catalog/worlds.csv').read_bytes())
        for site in (library, cabin):
            Thread(target=site.serve_forever, daemon=True).start()
            stack.callback(site.shutdown)
        yield a, b


if __name__ == '__main__':
    with worlds() as (start, destination):
        print(f'Library  {start}\nCabin    {destination}\nCtrl+C to stop.', flush=True)
        try:
            Event().wait()
        except KeyboardInterrupt:
            pass
