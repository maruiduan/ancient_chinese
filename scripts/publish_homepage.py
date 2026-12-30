#!/usr/bin/env python3
"""Publish and verify the homepage, shared assets and pinyin from one checkout."""
from __future__ import annotations

from datetime import datetime, timezone
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import quote
import hashlib
import json
import re
import subprocess
import sys
import tempfile
import urllib.request
import xml.etree.ElementTree as ET

import publish_pinyin
from publish_shared import publish_shared
from put_oss_object import put_object

FLUENCY_PAGE = 'pinyin-fluency/index.html'
FILES = ('robots.txt', 'sitemap.xml', 'favicon.ico', 'og.png', FLUENCY_PAGE, 'index.html')  # Homepage last.
ORIGIN = 'https://lucca-www.oss-cn-hongkong.aliyuncs.com/'
MODULE_URLS = {'https://guwen.lucca.top/', 'https://en.lucca.top/', 'https://ai.lucca.top/',
               '/astro/index.html', '/astrophysics/index.html', '/history/index.html', '/subjects/index.html',
               '/cs/index.html', '/phonics/index.html', '/math/index.html', '/music/index.html',
               '/geometry/index.html', '/biology/index.html', '/civics/index.html', '/hanzi/index.html',
               '/engineering/index.html', '/chemistry/index.html'}


class Links(HTMLParser):
    def __init__(self):
        super().__init__()
        self.modules = []
        self.hrefs = []
        self.canonical = None

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if tag == 'a':
            self.hrefs.append(attrs.get('href'))
        if tag == 'a' and 'card' in attrs.get('class', '').split():
            self.modules.append(attrs.get('href'))
        if tag == 'link' and attrs.get('rel') == 'canonical':
            self.canonical = attrs.get('href')


def validate(root: Path):
    astro_assets = sorted(p.relative_to(root).as_posix() for p in (root / 'astro').rglob('*')
                          if p.is_file() and p != root / 'astro/index.html')
    astrophysics_assets = sorted(p.relative_to(root).as_posix() for p in (root / 'astrophysics').rglob('*')
                                 if p.is_file() and p != root / 'astrophysics/index.html')
    history_assets = sorted(p.relative_to(root).as_posix() for p in (root / 'history').rglob('*')
                            if p.is_file() and p != root / 'history/index.html')
    subject_assets = sorted(p.relative_to(root).as_posix() for p in (root / 'subjects').rglob('*')
                            if p.is_file() and p != root / 'subjects/index.html')
    cs_assets = sorted(p.relative_to(root).as_posix() for p in (root / 'cs').rglob('*')
                       if p.is_file() and p != root / 'cs/index.html')
    phonics_assets = sorted(p.relative_to(root).as_posix() for p in (root / 'phonics').rglob('*')
                            if p.is_file() and p != root / 'phonics/index.html')
    math_assets = sorted(p.relative_to(root).as_posix() for p in (root / 'math').rglob('*')
                         if p.is_file() and p != root / 'math/index.html')
    music_assets = sorted(p.relative_to(root).as_posix() for p in (root / 'music').rglob('*')
                          if p.is_file() and p != root / 'music/index.html')
    geometry_assets = sorted(p.relative_to(root).as_posix() for p in (root / 'geometry').rglob('*')
                             if p.is_file() and p != root / 'geometry/index.html')
    biology_assets = sorted(p.relative_to(root).as_posix() for p in (root / 'biology').rglob('*')
                            if p.is_file() and p != root / 'biology/index.html')
    civics_assets = sorted(p.relative_to(root).as_posix() for p in (root / 'civics').rglob('*')
                           if p.is_file() and p != root / 'civics/index.html')
    hanzi_assets = sorted(p.relative_to(root).as_posix() for p in (root / 'hanzi').rglob('*')
                          if p.is_file() and p != root / 'hanzi/index.html')
    engineering_assets = sorted(p.relative_to(root).as_posix() for p in (root / 'engineering').rglob('*')
                                if p.is_file() and p != root / 'engineering/index.html')
    chemistry_assets = sorted(p.relative_to(root).as_posix() for p in (root / 'chemistry').rglob('*')
                              if p.is_file() and p != root / 'chemistry/index.html')
    order = (*FILES[:-1], *astro_assets, 'astro/index.html', *astrophysics_assets, 'astrophysics/index.html',
             *subject_assets, 'subjects/index.html',
             *cs_assets, 'cs/index.html', *phonics_assets, 'phonics/index.html',
             *math_assets, 'math/index.html', *music_assets, 'music/index.html',
             *geometry_assets, 'geometry/index.html', *biology_assets, 'biology/index.html',
             *civics_assets, 'civics/index.html', *hanzi_assets, 'hanzi/index.html',
             *engineering_assets, 'engineering/index.html',
             *chemistry_assets, 'chemistry/index.html',
             *history_assets, 'history/index.html', 'index.html')
    bodies = {name: (root / name).read_bytes() for name in order}
    links = Links()
    links.feed(bodies['index.html'].decode('utf-8'))
    if len(links.modules) != len(MODULE_URLS) or set(links.modules) != MODULE_URLS:
        raise ValueError('Homepage must contain real navigation links for all live modules')
    if any(links.hrefs.count(url) != 1 for url in MODULE_URLS) or any(
            (href or '').startswith('/pinyin') for href in links.hrefs):
        raise ValueError('Homepage must link to each module once and omit pinyin')
    if links.canonical != 'https://www.lucca.top/':
        raise ValueError('Homepage canonical URL is incorrect')
    if 'Sitemap: https://www.lucca.top/sitemap.xml' not in bodies['robots.txt'].decode('utf-8').splitlines():
        raise ValueError('Homepage robots.txt must declare its sitemap')
    sitemap = ET.fromstring(bodies['sitemap.xml'])
    locations = [el.text for el in sitemap.iter('{http://www.sitemaps.org/schemas/sitemap/0.9}loc')]
    for path in sorted(MODULE_URLS | {'/'}):
        if path.startswith('/') and locations.count('https://www.lucca.top' + path) != 1:
            raise ValueError('Homepage sitemap must list each local page exactly once: ' + path)
    for name in ('index.html', 'app.js', 'styles.css', 'physics-core.js', 'draw.js', 'i18n.js', 'ui.js',
                 'labs/orbits.js', 'labs/stars.js', 'labs/black-hole.js', 'labs/eclipses-seasons.js',
                 'labs/cosmic-scale.js'):
        if not bodies.get('astrophysics/' + name):
            raise ValueError('Missing Astrophysics Lab asset: ' + name)
    for name in ('app.js', 'style.css', 'cs-core.js', 'data.js'):
        if not bodies.get('cs/' + name):
            raise ValueError('Missing Computing Hall asset: ' + name)
    for name in ('app.js', 'style.css', 'audio.js', 'data.js', 'stage3d.js'):
        if not bodies.get('phonics/' + name):
            raise ValueError('Missing Phonics asset: ' + name)
    for name in ('app.js', 'styles.css', 'math-core.js', 'ui.js', 'draw.js', 'number-blocks.js', 'studio.js',
                 'labs/balance.js', 'labs/number-theory.js', 'labs/number-line.js', 'labs/integral.js',
                 'labs/derivative.js', 'labs/geometry.js', 'labs/galton.js'):
        if not bodies.get('math/' + name):
            raise ValueError('Missing Math asset: ' + name)
    for name in ('index.html', 'app.js', 'styles.css', 'music-core.js', 'audio.js', 'ui.js',
                 'xylophone.js', 'rhythm.js', 'waves.js'):
        if not bodies.get('music/' + name):
            raise ValueError('Missing Music asset: ' + name)
    for name in ('index.html', 'app.js', 'styles.css', 'geometry-core.js', 'ui.js', 'draw.js', 'studio.js',
                 'labs/shapes.js', 'labs/area.js', 'labs/polyhedra.js', 'labs/tessellation.js', 'labs/circle-pi.js'):
        if not bodies.get('geometry/' + name):
            raise ValueError('Missing Geometry Hall asset: ' + name)
    for name in ('index.html', 'app.js', 'styles.css', 'biology-core.js', 'audio.js', 'studio.js',
                 'shapes.js', 'canvas.js', 'sunlight.svg', 'grain.svg', 'labs/tree-of-life.js',
                 'labs/cell-factory.js', 'labs/dna-heredity.js', 'labs/virus-immune.js'):
        if not bodies.get('biology/' + name):
            raise ValueError('Missing Biology asset: ' + name)
    for name in ('index.html', 'app.js', 'styles.css', 'studio.js', 'models.js', 'audio.js', 'i18n.js',
                 'workshop.svg', 'station-gears.js', 'station-bridges.js', 'station-engine.js', 'station-catapult.js'):
        if not bodies.get('engineering/' + name):
            raise ValueError('Missing Engineering asset: ' + name)
    for name in ('subjects/scenes/rgbe.js', 'subjects/assets/env/studio_small_09_256.hdr'):
        if not bodies.get(name):
            raise ValueError('Missing Biology and Chemistry studio asset: ' + name)
    for name in ('index.html', 'app.js', 'styles.css', 'audio.js', 'civics-core.js', 'studio.js',
                 'toys.js', 'canvas.js', 'stations/budget.js', 'stations/decision.js',
                 'stations/rules.js', 'stations/trade.js'):
        if not bodies.get('civics/' + name):
            raise ValueError('Missing Civics Sandbox asset: ' + name)
    for name in ('index.html', 'styles.css', 'hills.svg', 'app.js', 'audio.js', 'studio.js', 'model.js',
                 'canvas.js', 'props.js', 'glyphs.js', 'stations/origins.js', 'stations/evolution.js',
                 'stations/radicals.js', 'stations/pinyin.js', 'stations/printing-seal.js'):
        if not bodies.get('hanzi/' + name):
            raise ValueError('Missing Hanzi Workshop asset: ' + name)
    for name in ('index.html', 'app.js', 'styles.css', 'chemistry-core.js', 'audio.js', 'model.js',
                 'studio.js', 'canvas.js', 'apparatus.js', 'workbench.webp', 'stations/build.js',
                 'stations/thermal.js', 'stations/acid.js', 'stations/flame.js'):
        if not bodies.get('chemistry/' + name):
            raise ValueError('Missing Chemistry Workshop asset: ' + name)
    if not bodies.get('astro/language.js'):
        raise ValueError('Missing homepage asset: astro/language.js')

    # Shared assets are uploaded separately, before any of the module bodies.
    def shared_asset(name):
        path = root / 'shared' / name
        if not path.is_file() or not (content := path.read_bytes()):
            raise ValueError('Missing shared asset: ' + name)
        return content

    # Even the Canvas fallback imports Three and OrbitControls.
    shared_asset('three/three.module.js')
    shared_asset('three/addons/controls/OrbitControls.js')
    page = bodies['index.html'].decode('utf-8')
    css = shared_asset('print.css').decode('utf-8')
    for name in re.findall(r'url\((?:/shared/)?(fonts/[\w.-]+\.woff2)\)', page + css):
        shared_asset(name)
    for banned in ('busuanzi', '详细统计', '古文访问量', '首页 · 访问量', 'tongji.baidu.com/web5', '电影跟读'):
        if banned in page:
            raise ValueError('Homepage must not publish removed counter or copy: ' + banned)
    if 'hm.baidu.com/hm.js' not in page:
        raise ValueError('Homepage must keep the Baidu analytics script')
    return bodies


def publish(root: Path, uploader=put_object, opener=urllib.request.urlopen):
    bodies = validate(root)  # Validate all files before making any changes.
    pinyin = root / 'pinyin'
    paths = publish_pinyin.validate(pinyin)
    sha = subprocess.check_output(['git', 'rev-parse', 'HEAD'], cwd=root, text=True).strip()
    print(f'Publishing lucca-www from {sha}')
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
        publish(Path(sys.argv[1]) if len(sys.argv) > 1 else Path('www'))
    except (OSError, ValueError, RuntimeError, ET.ParseError, subprocess.CalledProcessError) as exc:
        print('Homepage publication failed: ' + str(exc), file=sys.stderr)
        return 1
    return 0


if __name__ == '__main__':
    raise SystemExit(main())
