from pathlib import Path
import unittest
import re
import sys

from fontTools.ttLib import TTFont

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'scripts'))
import build_www_fonts
import oss_headers
from publish_shared import REQUIRED, shared_names


class SharedAssetsTests(unittest.TestCase):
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
        self.assertLessEqual(set('天体物理实验室Astrophysics Lab'), covered)
        self.assertLessEqual(set('计算机启蒙馆Computing Hall自然拼读Phonics数学启蒙Math Ideas'), covered)
        self.assertLessEqual(set('音乐与节拍数学馆Music and Rhythm Math'), covered)
        self.assertLessEqual(set('几何图形馆Geometry Hall'), covered)
        self.assertLessEqual(set('生命与生物馆Life & Biology'), covered)
        self.assertLessEqual(set('社会与政治沙盘Civics Sandbox'), covered)
        self.assertLessEqual(set('汉字与拼音工坊Hanzi and Pinyin Workshop'), covered)
        self.assertLessEqual(set('3D 机械工程工坊Engineering Workshop'), covered)
        self.assertLessEqual(set('人体与感官工坊Human Body & Senses 3D Workshop'), covered)
        self.assertLessEqual(set('地质与气象工坊Earth & Weather Workshop'), covered)
        previous = {shared / 'fonts' / name for name in build_www_fonts.PREVIOUS_TITLE_EXTRAS}
        for subset in previous:
            self.assertIn(build_www_fonts.digest(subset)[:12], subset.name)
            self.assertNotIn(subset.name, home)
        self.assertEqual(set((shared / 'fonts').glob('title*.woff2')), {shared / path, shared / extra, *previous})

    def test_pages_use_current_print_css(self):
        version = build_www_fonts.digest(ROOT / 'www/shared/print.css')[:12]
        for path in [*build_www_fonts.PAGES, ROOT / 'www/pinyin/index.html']:
            page = path.read_text(encoding='utf-8')
            prefix = '..' if path.parent.name in (
                'math', 'astrophysics', 'geometry', 'biology', 'engineering', 'body', 'earth') else ''
            self.assertIn(f'href="{prefix}/shared/print.css?v={version}"', page, path)

    def test_hall_policy_is_local_and_route_specific(self):
        def policy(path):
            headers = dict(oss_headers.persistent_pairs(oss_headers.WWW_BUCKET, path))
            return headers['content-security-policy']

        for key in ('geometry/index.html', 'biology/index.html', 'civics/index.html',
                    'engineering/index.html', 'body/index.html', 'earth/index.html'):
            page = (ROOT / 'www' / key).read_text(encoding='utf-8')
            meta = re.search(r'http-equiv="Content-Security-Policy" content="([^"]+)"', page).group(1)
            self.assertNotRegex(page, r'<style\b|\sstyle=|<script(?![^>]*\bsrc=)')
            for active in (policy(key), meta):
                self.assertIn("script-src 'self';", active)
                self.assertIn("style-src 'self';", active)
                self.assertNotIn("'wasm-unsafe-eval'", active)
                self.assertNotIn("'unsafe-inline'", active)
                self.assertNotIn('https:', active)
        for path in ('earth/other.html', 'body/other.html', 'engineering/other.html', 'hanzi/other.html',
                     'civics/other.html', 'biology/other.html', 'geometry/other.html',
                     'astrophysics/index.html', 'math/index.html', 'music/index.html', 'index.html'):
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
                     'geometry', 'biology', 'civics', 'hanzi', 'engineering', 'body', 'earth'):
            self.assertEqual(page.count(f'/{hall}/index.html'), 1, hall)
        self.assertNotIn('气球闯关', page)

    def test_shared_js_is_revalidated(self):
        self.assertEqual(oss_headers.object_metadata('shared/mc-sprites.js'),
                         ('application/javascript', 'no-cache, must-revalidate'))
        self.assertEqual(oss_headers.object_metadata('shared/audio/cmn-diao1.mp3')[0], 'audio/mpeg')


if __name__ == '__main__':
    unittest.main()
