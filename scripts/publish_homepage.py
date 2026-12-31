#!/usr/bin/env python3
"""Publish one audited lucca.top tree, with the directory and release stamp last."""
from __future__ import annotations

from datetime import datetime, timezone
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import quote, urljoin, urlsplit
import hashlib
import json
import re
import subprocess
import sys
import tempfile
import urllib.request
import xml.etree.ElementTree as ET

import deploy_oss
import english_lessons
import publish_pinyin
from publish_shared import REQUIRED as SHARED_ASSETS, publish_shared
from put_oss_object import put_object
import verify_live

FLUENCY_PAGE = 'pinyin-fluency/index.html'
FILES = ('robots.txt', 'sitemap.xml', 'favicon.ico', 'og.png', FLUENCY_PAGE, 'index.html')  # Homepage last.
ORIGIN = 'https://lucca-www.oss-cn-hongkong.aliyuncs.com/'
# In upload order. Every module publishes its full tree, including nested GLBs,
# before its index. Check key dependencies before the first upload so a missing
# source file cannot leave a partially published module.
MODULE_ASSETS = {
    'en': (
        'assets/en.css', 'assets/core.js', 'assets/catalog.js', 'assets/lesson.js',
        'assets/player.js', 'assets/vocab.js', 'vocab/index.html', 'decodable/index.html',
        'decodable/reader.js', 'decodable/books.js', 'decodable/art.js', 'decodable/decodable.css',
        *(f'{slug}/{name}' for slug in english_lessons.SPEECH_LESSONS for name in ('data.js', 'index.html')),
    ),
    'ai': ('assets/ai.css', 'assets/common.js'),
    'astro': ('app.js', 'language.js', 'atlas.css'),
    'astrophysics': (
        'app.js', 'styles.css', 'physics-core.js', 'draw.js', 'i18n.js', 'ui.js', 'audio.js', 'space.js',
        'labs/orbits.js', 'labs/stars.js', 'labs/black-hole.js', 'labs/eclipses-seasons.js', 'labs/cosmic-scale.js',
        'missions.js', 'missions.css', 'labs/falcon.js', 'labs/starship.js', 'labs/nightsky-stars.js',
    ),
    'subjects': ('app.js', 'style.css', 'data/physics.js', 'scenes/flat-stage.js', 'scenes/rgbe.js',
                 'assets/env/studio_small_09_256.hdr'),
    'cs': ('app.js', 'style.css', 'cs-core.js', 'data.js', 'stations.js', 'stations.css', 'station-icons.js'),
    'phonics': ('app.js', 'style.css', 'audio.js', 'data.js', 'stage3d.js'),
    'writing': (
        'app.js', 'styles.css', 'lessons.js', 'strokes.js', 'pad.js', 'ink.js', 'match.js', 'audio.js',
        'ARPHICPL.TXT',
    ),
    'drill': (
        'app.js', 'style.css', 'stars.css', 'parent.css', 'engine/learning.js', 'engine/questions.js',
        'engine/stars.js', 'engine/world.js', 'packs/registry.js', 'packs/pinyin.json', 'pinyin-rules.js',
    ),
    'phonics-rules': (
        'app.js', 'style.css', 'curriculum.js', 'english.js', 'engine.js', 'world.js', 'exam.js', 'exam.css',
        'stars.js', 'stars.css', 'speech/index.js', 'speech/phones0.mp3', 'packs/phonics-rules.json',
    ),
    'math': (
        'app.js', 'styles.css', 'math-core.js', 'ui.js', 'draw.js', 'number-blocks.js', 'studio.js',
        'labs/balance.js', 'labs/number-theory.js', 'labs/number-line.js', 'labs/integral.js',
        'labs/derivative.js', 'labs/geometry.js', 'labs/galton.js',
    ),
    'music': (
        'app.js', 'styles.css', 'music-core.js', 'audio.js', 'ui.js', 'xylophone.js', 'rhythm.js', 'waves.js',
        'stage3d.js', 'marimba.js', 'monochord.js', 'drum-wheel.js',
    ),
    'geometry': (
        'app.js', 'styles.css', 'geometry-core.js', 'ui.js', 'draw.js', 'studio.js', 'audio.js', 'paper.js', 'solids.js',
        'labs/shapes.js', 'labs/area.js', 'labs/polyhedra.js', 'labs/tessellation.js', 'labs/circle-pi.js',
    ),
    'biology': (
        'app.js', 'styles.css', 'biology-core.js', 'audio.js', 'studio.js', 'shapes.js', 'canvas.js', 'specimens.js',
        'sunlight.svg', 'grain.svg', 'labs/tree-of-life.js', 'labs/cell-factory.js', 'labs/dna-heredity.js',
        'labs/virus-immune.js', 'assets/models/cell.glb', 'assets/models/dna.glb', 'assets/models/virus.glb',
        'field.js', 'field.css', 'han.css', 'assets/archaeopteryx.jpg',
    ),
    'civics': (
        'app.js', 'styles.css', 'audio.js', 'civics-core.js', 'studio.js', 'toys.js', 'canvas.js',
        'stations/budget.js', 'stations/decision.js', 'stations/rules.js', 'stations/trade.js',
    ),
    'hanzi': (
        'styles.css', 'hills.svg', 'app.js', 'audio.js', 'studio.js', 'model.js', 'canvas.js', 'props.js',
        'glyphs.js', 'stations/origins.js', 'stations/evolution.js', 'stations/radicals.js',
        'stations/pinyin.js', 'stations/printing-seal.js',
    ),
    'engineering': (
        'app.js', 'styles.css', 'studio.js', 'models.js', 'audio.js', 'i18n.js', 'workshop.svg',
        'station-gears.js', 'station-bridges.js', 'station-engine.js', 'station-catapult.js',
    ),
    'body': (
        'app.js', 'styles.css', 'body-core.js', 'audio.js', 'studio.js', 'model.js', 'canvas.js', 'anatomy.js',
        'stations/heart.js', 'stations/lungs.js', 'stations/eye.js', 'stations/motion.js',
        'assets/models/heart.glb', 'assets/models/eye.glb', 'assets/models/lungs.glb', 'assets/models/brain.glb',
    ),
    'earth': (
        'styles.css', 'landscape.svg', 'app.js', 'studio.js', 'audio.js', 'craft.js',
        'stations/volcano.js', 'stations/quake.js', 'stations/rain.js', 'stations/fossils.js',
        'catalog.js', 'catalog.css', 'diagram.js',
    ),
    'chemistry': (
        'app.js', 'styles.css', 'chemistry-core.js', 'audio.js', 'model.js', 'studio.js', 'canvas.js',
        'apparatus.js', 'workbench.webp', 'stations/build.js', 'stations/thermal.js', 'stations/acid.js',
        'stations/flame.js', 'menu.js', 'menu.css', 'han.css', 'illustration.js',
    ),
    'optics': (
        'styles.css', 'app.js', 'audio.js', 'optics-core.js', 'studio.js', 'canvas.js', 'model.js',
        'stations/lights.js', 'stations/mirrors.js', 'stations/sun.js', 'stations/illusions.js',
    ),
    'flight': (
        'app.js', 'styles.css', 'sky.svg', 'flight-core.js', 'audio.js', 'ui.js', 'model.js', 'studio.js',
        'canvas.js', 'stations/wing.js', 'stations/boat.js', 'stations/sub.js', 'stations/balloon.js',
    ),
    'history': ('app.js', 'style.css'),
}
MODULE_URLS = {'/guwen/index.html', '/en/decodable/index.html'}
MODULE_URLS.update(f'/{module}/index.html' for module in MODULE_ASSETS)


class Links(HTMLParser):
    def __init__(self, *, homepage=False):
        super().__init__()
        self.homepage = homepage
        self.modules = []
        self.hrefs = []
        self.resources = []
        self.canonical = None

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if tag == 'a':
            href = attrs.get('href') or ''
            if self.homepage and href.startswith('./'):
                href = href[1:]  # At the site root, ./flight/ resolves to /flight/.
            self.hrefs.append(href)
            if 'card' in attrs.get('class', '').split():
                self.modules.append(href)
        if tag == 'link' and attrs.get('rel') == 'canonical':
            self.canonical = attrs.get('href')
        if tag in ('script', 'img', 'audio', 'source') and attrs.get('src'):
            self.resources.append(attrs['src'])
        if tag == 'link' and attrs.get('rel') in ('stylesheet', 'icon', 'preload'):
            self.resources.append(attrs['href'])


def validate_lessons(bodies):
    """Check the imported pages, including nested scripts and speech recordings."""
    for name, body in bodies.items():
        if not name.startswith(('ai/', 'en/')):
            continue
        refs = []
        if name.endswith('.html'):
            links = Links()
            links.feed(body.decode('utf-8'))
            if links.canonical != 'https://lucca.top/' + name:
                raise ValueError('Incorrect lesson canonical: ' + name)
            refs.extend(links.resources)
            refs.extend(links.hrefs)
        elif name.endswith('/data.js'):
            lesson = english_lessons.parse(body)
            refs.append(lesson['audio'])
        if name.endswith(('.html', '.css')):
            refs.extend(re.findall(r"""url\(['"]?([^)'"]+\.woff2)['"]?\)""", body.decode('utf-8')))
        for ref in refs:
            url = urlsplit(urljoin('/' + name, ref))
            if url.hostname in ('guwen.lucca.top', 'en.lucca.top', 'ai.lucca.top'):
                raise ValueError(f'Obsolete lesson URL: {name} -> {ref}')
            if url.scheme or url.netloc or url.path == '/' or url.path[1:] in SHARED_ASSETS:
                continue
            if not bodies.get(url.path.lstrip('/')):
                raise ValueError(f'Missing lesson asset: {name} -> {ref}')


def validate(root: Path):
    order = list(FILES[:-1])
    for module in MODULE_ASSETS:
        entry = root / module / 'index.html'
        assets = (p.relative_to(root).as_posix() for p in entry.parent.rglob('*')
                  if p.is_file() and p != entry)
        # All nested lessons need their scripts, fonts and recordings first.
        order.extend(sorted(assets, key=lambda name: (name.endswith('.html'), name)))
        order.append(entry.relative_to(root).as_posix())
    order.append('index.html')
    bodies = {name: (root / name).read_bytes() for name in order}
    for module, assets in MODULE_ASSETS.items():
        for name in ('index.html', *assets):
            if not bodies.get(f'{module}/{name}'):
                raise ValueError(f'Missing {module} asset: {name}')
    validate_lessons(bodies)
    page = bodies['index.html'].decode('utf-8')
    links = Links(homepage=True)
    links.feed(page)
    if len(links.modules) != len(MODULE_URLS) or set(links.modules) != MODULE_URLS:
        raise ValueError('Homepage must contain real navigation links for all live modules')
    if any(links.hrefs.count(url) != 1 for url in MODULE_URLS) or any(
            (href or '').startswith('/pinyin') for href in links.hrefs):
        raise ValueError('Homepage must link to each module once and omit pinyin')
    if links.canonical != 'https://lucca.top/':
        raise ValueError('Homepage canonical URL is incorrect')
    if 'Sitemap: https://lucca.top/sitemap.xml' not in bodies['robots.txt'].decode('utf-8').splitlines():
        raise ValueError('Homepage robots.txt must declare its sitemap')
    sitemap = ET.fromstring(bodies['sitemap.xml'])
    locations = [el.text for el in sitemap.iter('{http://www.sitemaps.org/schemas/sitemap/0.9}loc')]
    pages = {'/' + name for name in bodies if name.endswith('/index.html')}
    for path in sorted(MODULE_URLS | pages | {'/'}):
        if locations.count('https://lucca.top' + path) != 1:
            raise ValueError('Homepage sitemap must list each local page exactly once: ' + path)

    # Shared assets upload separately, before these pages.
    for name in SHARED_ASSETS:
        if not (root / name).is_file() or not (root / name).read_bytes():
            raise ValueError('Missing shared asset: ' + name)
    css = (root / 'shared/print.css').read_text(encoding='utf-8')
    for name in re.findall(r'url\((?:/shared/)?(fonts/[\w.-]+\.woff2)\)', page + css):
        path = root / 'shared' / name
        if not path.is_file() or not path.read_bytes():
            raise ValueError('Missing shared font asset: ' + name)
    for banned in ('busuanzi', '详细统计', '古文访问量', '首页 · 访问量', 'tongji.baidu.com/web5', '电影跟读'):
        if banned in page:
            raise ValueError('Homepage must not publish removed counter or copy: ' + banned)
    if 'hm.baidu.com/hm.js' not in page:
        raise ValueError('Homepage must keep the Baidu analytics script')
    return bodies


def publish_reader(reader: Path, sha: str):
    # Use the audited reader as-is, including the active compatibility hashes.
    version = json.loads((reader / 'version.json').read_bytes())
    if version.get('sha') != sha:
        raise ValueError('The staged reader must match the audited checkout')
    deploy_oss.publish(reader, 'oss://lucca-www/guwen')
    verify_live.verify(reader, ORIGIN + 'guwen/')


def publish(root: Path, uploader=put_object, opener=urllib.request.urlopen):
    bodies = validate(root)  # Validate all files before making any changes.
    pinyin = root / 'pinyin'
    paths = publish_pinyin.validate(pinyin)
    sha = subprocess.check_output(['git', 'rev-parse', 'HEAD'], cwd=Path(__file__).resolve().parents[1], text=True).strip()
    print(f'Publishing lucca-www from {sha}')
    publish_reader(root / 'guwen', sha)
    publish_shared(root, uploader=uploader, opener=opener)
    publish_pinyin.publish_files(pinyin, paths, uploader,
                                 lambda key: publish_pinyin.public_etag(key, opener=opener))

    def upload_and_verify(path, name, expected):
        uploader(path, 'oss://lucca-www/' + name)
        digest = hashlib.sha256(expected).hexdigest()
        request = urllib.request.Request(ORIGIN + quote(name) + '?release=' + digest,
                                         headers={'Cache-Control': 'no-cache'})
        with opener(request, timeout=60) as response:
            actual = response.read()
        if actual != expected:
            raise RuntimeError('Homepage public bytes differ from published file: ' + name)
        print('Verified homepage ' + name)

    for name, body in bodies.items():
        upload_and_verify(root / name, name, body)

    # Stamp the verified checkout even if master advanced during the upload.
    with tempfile.TemporaryDirectory() as tmp:
        stamp = Path(tmp) / 'version.json'
        now = datetime.now(timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ')
        body = (json.dumps({'sha': sha, 'published_at': now}) + '\n').encode('utf-8')
        stamp.write_bytes(body)
        upload_and_verify(stamp, stamp.name, body)


def main():
    try:
        publish(Path(sys.argv[1]) if len(sys.argv) > 1 else Path('site'))
    except (OSError, ValueError, RuntimeError, ET.ParseError, subprocess.CalledProcessError) as exc:
        print('Homepage publication failed: ' + str(exc), file=sys.stderr)
        return 1
    return 0


if __name__ == '__main__':
    raise SystemExit(main())
