from html import unescape
from pathlib import Path
import unittest
import re
import sys
from urllib.parse import urljoin

from fontTools.ttLib import TTFont

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'scripts'))
import build_www_fonts
import oss_headers
from publish_homepage import MODULE_URLS
from publish_shared import REQUIRED, shared_names


class SharedAssetsTests(unittest.TestCase):
    def test_www_inventory_includes_chinese_punctuation(self):
        self.assertLessEqual(set('，。！？、：《》（）「」'), build_www_fonts.www_han())

    def test_title_font_covers_homepage_labels(self):
        shared = ROOT / 'www/shared'
        css = (shared / 'print.css').read_text(encoding='utf-8')
        home = (ROOT / 'www/index.html').read_text(encoding='utf-8')
        path, = re.findall(r'url\((fonts/title\.[0-9a-f]{12}\.woff2)\)', css)
        extra, = re.findall(r'url\(/shared/(fonts/title-extra\.[0-9a-f]{12}\.woff2)\)', home)
        covered = set()
        for role, filename in [('title', path), ('title-extra', extra)]:
            self.assertIn(build_www_fonts.digest(shared / filename)[:12], filename)
            with TTFont(shared / filename) as font:
                glyphs = set(map(chr, font.getBestCmap()))
            missing = set(build_www_fonts.characters(role)) - glyphs
            self.assertFalse(missing, f'{role} is missing {missing}')
            if role == 'title-extra':
                self.assertEqual(glyphs, set(build_www_fonts.characters(role)))
                self.assertTrue(covered.isdisjoint(glyphs))
            covered.update(glyphs)
        labels = re.findall(r'<span\b(?=[^>]*\bclass="name\b)[^>]*\bdata-en="([^"]+)"[^>]*>([^<]+)</span>', home)
        self.assertEqual(len(labels), len(MODULE_URLS))
        for en, zh in labels:
            self.assertLessEqual(set(unescape(en + zh)), covered, zh)
        previous = {shared / 'fonts' / name for name in build_www_fonts.PREVIOUS_TITLE_EXTRAS}
        readme = (shared / 'fonts/README.md').read_text(encoding='utf-8')
        for subset in previous:
            self.assertIn(build_www_fonts.digest(subset)[:12], subset.name)
            self.assertIn(subset.name, readme)
            self.assertNotIn(subset.name, home)
        self.assertEqual(set((shared / 'fonts').glob('title*.woff2')), {shared / path, shared / extra, *previous})

    def test_pages_use_current_print_css(self):
        version = build_www_fonts.digest(ROOT / 'www/shared/print.css')[:12]
        for path in [*build_www_fonts.PAGES, ROOT / 'www/pinyin/index.html']:
            page = path.read_text(encoding='utf-8')
            href, = re.findall(r'href="([^"]*/shared/print\.css[^"]*)"', page)
            base = '/' + path.relative_to(ROOT / 'www').as_posix() if path.is_relative_to(ROOT / 'www') else '/pinyin/index.html'
            self.assertEqual(urljoin(base, href), f'/shared/print.css?v={version}', path)

    def test_hall_policy_is_local_and_route_specific(self):
        def policy(path):
            headers = dict(oss_headers.persistent_pairs(oss_headers.WWW_BUCKET, path))
            return headers['content-security-policy']

        local = ('geometry', 'biology', 'civics', 'engineering', 'body', 'earth', 'chemistry', 'optics', 'flight')
        for module in local:
            key = f'{module}/index.html'
            page = (ROOT / 'www' / key).read_text(encoding='utf-8')
            meta = re.search(r'http-equiv="Content-Security-Policy" content="([^"]+)"', page).group(1)
            self.assertNotRegex(page, r'<style\b|\sstyle=|<script(?![^>]*\bsrc=)')
            for active in (policy(key), meta):
                self.assertIn("script-src 'self';", active)
                self.assertIn("style-src 'self';", active)
                self.assertNotIn("'wasm-unsafe-eval'", active)
                self.assertNotIn("'unsafe-inline'", active)
                self.assertNotIn('https:', active)
                if module in ('body', 'biology'):
                    self.assertIn("img-src 'self' data: blob:", active)
                    self.assertIn("connect-src 'self' blob:", active)
                    self.assertEqual(active.count('blob:'), 2)
                else:
                    self.assertNotIn('blob:', active)
            self.assertEqual(policy(f'{module}/other.html'), oss_headers.WWW_CSP)
        for path in ('hanzi/other.html', 'astrophysics/index.html', 'math/index.html', 'music/index.html', 'index.html'):
            self.assertEqual(policy(path), oss_headers.WWW_CSP)

    def test_hanzi_policy_allows_only_local_modules_and_the_import_map(self):
        import base64
        import hashlib
        page = (ROOT / 'www/hanzi/index.html').read_text(encoding='utf-8')
        imports = re.search(r'<script type="importmap">(.*?)</script>', page).group(1)
        digest = base64.b64encode(hashlib.sha256(imports.encode()).digest()).decode()
        meta = re.search(r'http-equiv="Content-Security-Policy" content="([^"]+)"', page).group(1)
        headers = dict(oss_headers.persistent_pairs(oss_headers.WWW_BUCKET, 'hanzi/index.html'))
        for active in (headers['content-security-policy'], meta):
            self.assertIn(f"script-src 'self' 'sha256-{digest}';", active)
            self.assertIn("style-src 'self';", active)
            self.assertNotIn("'wasm-unsafe-eval'", active)
            self.assertNotIn("'unsafe-inline'", active)
            self.assertNotIn('https:', active)

    def test_required_shared_files_exist(self):
        names = shared_names(ROOT / 'www')
        self.assertIn('shared/physics/cannon-es.js', REQUIRED)
        self.assertIn('shared/three-loader.js', REQUIRED)
        self.assertIn('shared/three/addons/loaders/GLTFLoader.js', REQUIRED)
        for name in REQUIRED:
            self.assertIn(name, names)
            self.assertGreater((ROOT / 'www' / name).stat().st_size, 100)

    def test_pinyin_and_fluency_load_shared_modules(self):
        pinyin = (ROOT / 'www/pinyin/index.html').read_text(encoding='utf-8')
        fluency = (ROOT / 'www/pinyin-fluency/index.html').read_text(encoding='utf-8')
        self.assertIn('/shared/mc-sprites.js', pinyin)
        for src in ('/shared/mc-sprites.js', '/shared/pinyin-audio.js', '/shared/pinyin-rules.js',
                    '/shared/three/three.module.js', '/shared/three/addons/loaders/GLTFLoader.js'):
            self.assertIn(src, fluency)
        self.assertNotIn('cdn.jsdelivr.net/npm/three', fluency)
        self.assertIn('LuccaMC', (ROOT / 'www/shared/mc-sprites.js').read_text(encoding='utf-8'))
        self.assertIn('LuccaPinyinAudio', (ROOT / 'www/shared/pinyin-audio.js').read_text(encoding='utf-8'))
        self.assertIn('整体认读', (ROOT / 'www/shared/pinyin-rules.js').read_text(encoding='utf-8'))

    def test_homepage_has_one_entry_for_each_hall(self):
        page = (ROOT / 'www/index.html').read_text(encoding='utf-8')
        self.assertEqual(re.findall(r"""href=["'](/pinyin[^"']*)["']""", page),
                         [])
        for hall in ('astro', 'astrophysics', 'history', 'subjects', 'cs', 'phonics', 'math', 'music',
                     'geometry', 'biology', 'civics', 'hanzi', 'engineering', 'body',
                     'earth', 'chemistry', 'optics', 'flight'):
            self.assertEqual(page.count(f'href="/{hall}/index.html"'), 1, hall)
        self.assertNotIn('气球闯关', page)

    def test_shared_js_is_revalidated(self):
        self.assertEqual(oss_headers.object_metadata('shared/mc-sprites.js'),
                         ('application/javascript', 'no-cache, must-revalidate'))
        self.assertEqual(oss_headers.object_metadata('shared/audio/cmn-diao1.mp3')[0], 'audio/mpeg')


if __name__ == '__main__':
    unittest.main()
