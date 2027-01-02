"""Copies the room from its design folder into the site. Usage: python3 room/sync.py <design folder>
Writes public/room/* and room/home.html (scripts/prerender.mjs turns that into the home page)."""
import re, shutil, sys
from pathlib import Path

src, root = Path(sys.argv[1]), Path(__file__).resolve().parent.parent
out = root / 'public/room'
ASSET = re.compile(r"""(['"`])([\w${}-]+\.(?:webp|mp3|glb|json))\1""")
for f in src.rglob('*'):
    if f.is_dir() or f.name == 'index.html':
        continue
    to = out / f.relative_to(src)
    to.parent.mkdir(parents=True, exist_ok=True)
    if f.suffix == '.js' and not f.name.startswith(('three', 'GLTF', 'Buffer')):
        to.write_text(ASSET.sub(r'\1/room/\2\1', f.read_text()))
    else:
        shutil.copyfile(f, to)

h = (src / 'index.html').read_text()


def swap(a, b):
    global h
    assert h.count(a) == 1, (h.count(a), a)
    h = h.replace(a, b)


h = re.sub(r'<title>.*?</title>\n', '', h, count=1)
h = re.sub(r'<meta name="claude:search"[^>]*>\n', '', h, count=1)
h = h.replace('"./', '"/room/')
# links to this same site stay in the tab
h = re.sub(r'href="https://www\.rasyidbejay\.com(/[^"]*)" target="_blank" rel="noopener"', r'href="\1"', h)
swap('<meta charset="utf-8">\n', '''<meta charset="utf-8">
<script>if (/^#\\/projects/.test(location.hash)) location.replace(location.hash.slice(1))</script>
<link rel="icon" type="image/svg+xml" href="/favicon.svg"><link rel="icon" type="image/png" sizes="96x96" href="/favicon-96x96.png"><link rel="apple-touch-icon" href="/apple-touch-icon.png"><link rel="manifest" href="/site.webmanifest">
<meta name="theme-color" content="#efe6d8">
<!--head-->
<noscript><style>#stage{display:none!important}#classic[hidden],#classic section[hidden]{display:block!important}</style></noscript>
''')
# ways to the full pages, for visitors and search engines
swap('<p class="go"><a class="btn" href="#/contact">Start a project</a></p>', '<p class="go"><a class="btn" href="#/contact">Start a project</a><a class="plain" href="/services">All the details</a></p>')
swap('<span>A sample project for a made-up company</span></a></li></ul>', '<span>A sample project for a made-up company</span></a></li></ul><p class="go"><a class="plain" href="/projects">All projects</a></p>')
swap('and like Apple products, Harry Potter, plants and flowers.</p>', 'and like Apple products, Harry Potter, plants and flowers.</p><p class="go"><a class="plain" href="/about">More about me</a></p>')
(root / 'room/home.html').write_text(h)
