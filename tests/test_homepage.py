from datetime import datetime, timezone
import hashlib
import io
from itertools import product
import json
import os
import re
from pathlib import Path
import sys
from urllib.parse import unquote, urlsplit
import tempfile
import unittest
from unittest.mock import patch

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'scripts'))
import publish_homepage as home
from publish_shared import shared_names
from put_oss_object import request_headers


@patch.dict(os.environ, GITHUB_SHA='a' * 40)
class HomepageTests(unittest.TestCase):
    def setUp(self):
        # These tests exercise the directory uploader against www/ offline.
        self.reader = self.enterContext(patch.object(home, 'publish_reader'))

    def test_subjects_group_every_public_destination(self):
        root = ROOT / 'www'
        page = (root / 'index.html').read_text()
        sections = re.findall(r'<section[^>]*>(.*?)</section>', page, re.S)
        groups = ['天文与航天', '物理与工程', '数学', '计算机科学', '化学',
                  '生命科学', '地球科学', '历史与社会', '语文与人文', '英语']
        self.assertEqual(len(sections), len(groups))
        for number, (title, section) in enumerate(zip(groups, sections), 1):
            self.assertIn(f'>{number:02d}</small>', section)
            self.assertIn(f'>{title}</span></h2>', section)
            self.assertIn('class="card live', section)
        self.assertNotRegex(page, r'3D|工坊|馆')
        self.assertIn('href="/astrophysics/index.html#falcon"', sections[0])
        self.assertIn('href="/guwen/index.html"', sections[8])
        self.assertIn('href="/writing/index.html"', sections[8])
        self.assertIn('href="/drill/index.html"', sections[8])
        self.assertIn('href="/phonics-rules/index.html"', sections[9])
        # Older pinyin activities remain accessible from the Hanzi page.
        hanzi = (root / 'hanzi/index.html').read_text()
        local = {url.split('#')[0] for url in re.findall(r'href="(/[^"]*index.html[^"]*)"', page + hanzi)}
        self.assertEqual(local, home.MODULE_URLS | {
            '/pinyin/index.html', '/pinyin/reflex/index.html', '/pinyin-fluency/index.html',
        })
        expected = {'https://lucca.top/' + path.relative_to(root).as_posix()
                    for path in root.glob('*/**/index.html')}
        expected.update({'https://lucca.top/', 'https://lucca.top/guwen/index.html'})
        urls = re.findall(r'<loc>([^<]+)</loc>', (root / 'sitemap.xml').read_text())
        self.assertCountEqual(urls, expected)

    def test_all_modules_are_real_links_without_javascript(self):
        root = ROOT / 'www'
        modules = {
            path.parent.name: {p.relative_to(root).as_posix() for p in path.parent.rglob('*') if p.is_file()}
            for path in root.glob('*/index.html') if path.parent.name not in {'pinyin', 'pinyin-fluency'}
        }
        bodies = home.validate(root)
        self.assertEqual(set(bodies), set(home.FILES).union(*modules.values()))
        self.assertTrue({'astrophysics/' + name for name in (
            'index.html', 'app.js', 'styles.css', 'physics-core.js', 'draw.js', 'i18n.js', 'ui.js',
            'labs/orbits.js', 'labs/stars.js', 'labs/black-hole.js', 'labs/eclipses-seasons.js',
            'labs/cosmic-scale.js')} <= modules['astrophysics'])
        self.assertTrue({'cs/index.html', 'cs/app.js', 'cs/cs-core.js', 'cs/data.js', 'cs/style.css'} <= modules['cs'])
        self.assertTrue({'math/index.html', 'math/app.js', 'math/math-core.js', 'math/styles.css'} <= modules['math'])
        self.assertTrue({'music/index.html', 'music/app.js', 'music/music-core.js', 'music/styles.css',
                         'music/audio.js', 'music/ui.js', 'music/xylophone.js', 'music/rhythm.js', 'music/waves.js',
                         'music/monochord.js', 'music/drum-wheel.js', 'music/stage3d.js', 'music/marimba.js'} <= modules['music'])
        self.assertTrue({'geometry/' + name for name in (
            'index.html', 'app.js', 'styles.css', 'geometry-core.js', 'draw.js', 'studio.js', 'ui.js',
            'labs/shapes.js', 'labs/area.js', 'labs/polyhedra.js', 'labs/tessellation.js',
            'labs/circle-pi.js')} <= modules['geometry'])
        self.assertTrue({'biology/' + name for name in (
            'index.html', 'app.js', 'styles.css', 'biology-core.js', 'audio.js', 'studio.js',
            'shapes.js', 'canvas.js', 'sunlight.svg', 'grain.svg', 'labs/tree-of-life.js',
            'labs/cell-factory.js', 'labs/dna-heredity.js', 'labs/virus-immune.js')} <= modules['biology'])
        self.assertTrue({'civics/' + name for name in (
            'index.html', 'app.js', 'styles.css', 'audio.js', 'civics-core.js', 'studio.js',
            'toys.js', 'canvas.js', 'stations/budget.js', 'stations/decision.js',
            'stations/rules.js', 'stations/trade.js')} <= modules['civics'])
        self.assertTrue({'hanzi/' + name for name in (
            'index.html', 'styles.css', 'hills.svg', 'app.js', 'audio.js', 'studio.js', 'model.js',
            'canvas.js', 'props.js', 'glyphs.js', 'stations/origins.js', 'stations/evolution.js',
            'stations/radicals.js', 'stations/pinyin.js', 'stations/printing-seal.js')} <= modules['hanzi'])
        self.assertTrue({'engineering/index.html', 'engineering/app.js', 'engineering/studio.js',
                         'engineering/station-catapult.js'} <= modules['engineering'])
        self.assertTrue({'body/' + name for name in (
            'index.html', 'app.js', 'styles.css', 'body-core.js', 'audio.js', 'studio.js',
            'model.js', 'canvas.js', 'stations/heart.js', 'stations/lungs.js',
            'stations/eye.js', 'stations/motion.js')} <= modules['body'])
        self.assertTrue({'chemistry/' + name for name in (
            'index.html', 'app.js', 'styles.css', 'chemistry-core.js', 'audio.js', 'model.js',
            'studio.js', 'canvas.js', 'apparatus.js', 'workbench.webp', 'stations/build.js',
            'stations/thermal.js', 'stations/acid.js', 'stations/flame.js')} <= modules['chemistry'])
        self.assertTrue({'earth/' + name for name in (
            'index.html', 'styles.css', 'landscape.svg', 'app.js', 'studio.js', 'audio.js', 'craft.js',
            'stations/volcano.js', 'stations/quake.js', 'stations/rain.js', 'stations/fossils.js')} <= modules['earth'])
        self.assertTrue({'optics/' + name for name in (
            'index.html', 'styles.css', 'app.js', 'audio.js', 'optics-core.js', 'studio.js',
            'canvas.js', 'model.js', 'stations/lights.js', 'stations/mirrors.js', 'stations/sun.js',
            'stations/illusions.js')} <= modules['optics'])
        self.assertTrue({'flight/' + name for name in (
            'index.html', 'app.js', 'styles.css', 'sky.svg', 'flight-core.js', 'audio.js', 'ui.js',
            'model.js', 'studio.js', 'canvas.js', 'stations/wing.js', 'stations/boat.js',
            'stations/sub.js', 'stations/balloon.js')} <= modules['flight'])
        order = list(bodies)
        for module, files in modules.items():
            entry = module + '/index.html'
            self.assertIn('/' + entry, home.MODULE_URLS)
            self.assertEqual(bodies['sitemap.xml'].count(f'<loc>https://lucca.top/{entry}</loc>'.encode()), 1)
            for asset in files - {entry}:
                self.assertLess(order.index(asset), order.index(entry))
            self.assertLess(order.index(entry), order.index('index.html'))

    def test_imported_activities_do_not_ask_for_text_entry(self):
        for module in ('en', 'ai', 'writing', 'drill', 'phonics-rules'):
            for path in (ROOT / 'www' / module).rglob('*'):
                if path.suffix not in ('.html', '.js'):
                    continue
                source = path.read_text(encoding='utf-8')
                self.assertNotRegex(source, r'(?i)<textarea\b|\bcontenteditable\b|\bprompt\s*\(', path)
                self.assertNotRegex(source, r'''(?i)createElement\(\s*["'](?:input|textarea)["']''', path)
                for tag in re.findall(r'(?i)<input\b[^>]*>', source):
                    self.assertRegex(tag, r'''(?i)\btype=["'](?:range|radio|checkbox|button)["']''', path)

    def test_missing_or_duplicate_halls_in_sitemap_block_publication(self):
        root = ROOT / 'www'
        read = Path.read_bytes
        sitemap = root / 'sitemap.xml'
        for module, copies in product((*home.MODULE_ASSETS, 'guwen', 'en/decodable', 'ai/llm'), (0, 2)):
            entry = f'<url><loc>https://lucca.top/{module}/index.html</loc></url>'.encode()
            invalid = read(sitemap).replace(entry, entry * copies)
            with self.subTest(module=module, copies=copies), patch.object(
                    Path, 'read_bytes', lambda path: invalid if path == sitemap else read(path)):
                with self.assertRaisesRegex(ValueError, f'sitemap.*{module}'):
                    home.publish(root, uploader=lambda *_: self.fail('unexpected PUT'))

    def test_validate_every_file_before_upload(self):
        with tempfile.TemporaryDirectory() as tmp:
            with self.assertRaises(FileNotFoundError):
                home.publish(Path(tmp), uploader=lambda *_: self.fail('unexpected PUT'))
        with patch.object(home.publish_pinyin, 'validate', side_effect=ValueError('missing pinyin')):
            with self.assertRaisesRegex(ValueError, 'missing pinyin'):
                home.publish(ROOT / 'www', uploader=lambda *_: self.fail('unexpected PUT'))

    def test_empty_hall_dependencies_fail_before_upload(self):
        root = ROOT / 'www'
        read = Path.read_bytes
        page = (root / 'index.html').read_text(encoding='utf-8')
        title, = (p for p in (root / 'shared/fonts').glob('title-extra.*.woff2') if p.name in page)
        for asset in ('en/vocab/index.html', 'en/assets/lesson.js', 'en/media/jobs-2005.mp3',
                      'en/decodable/books.js', 'ai/assets/common.js', 'ai/llm/llm.js',
                      'astrophysics/physics-core.js', 'astrophysics/labs/black-hole.js', 'astrophysics/index.html',
                      'cs/cs-core.js', 'phonics/audio.js', 'math/labs/derivative.js', 'math/studio.js',
                      'music/audio.js', 'music/music-core.js', 'music/index.html',
                      'geometry/labs/polyhedra.js', 'geometry/geometry-core.js', 'geometry/index.html',
                      'biology/labs/cell-factory.js', 'biology/biology-core.js', 'biology/index.html',
                      'civics/civics-core.js', 'civics/stations/budget.js', 'civics/index.html',
                      'engineering/station-gears.js', 'engineering/index.html',
                      'subjects/scenes/rgbe.js', 'subjects/assets/env/studio_small_09_256.hdr',
                      'hanzi/glyphs.js', 'hanzi/stations/origins.js', 'hanzi/index.html',
                      'body/body-core.js', 'body/stations/eye.js', 'body/index.html',
                      'earth/stations/volcano.js', 'earth/index.html',
                      'optics/optics-core.js', 'optics/stations/illusions.js', 'optics/index.html',
                      'flight/flight-core.js', 'flight/stations/wing.js', 'flight/index.html',
                      'music/marimba.js', 'music/stage3d.js', 'music/monochord.js', 'music/drum-wheel.js',
                      'biology/assets/models/cell.glb', 'body/assets/models/heart.glb',
                      'chemistry/chemistry-core.js', 'chemistry/stations/acid.js', 'chemistry/index.html',
                      'chemistry/workbench.webp', 'chemistry/stations/thermal.js', 'chemistry/stations/build.js',
                      'chemistry/stations/flame.js', 'chemistry/studio.js', 'chemistry/canvas.js',
                      'shared/three/three.module.js', 'shared/three/addons/controls/OrbitControls.js',
                      'shared/print.css', title.relative_to(root), 'astro/language.js'):
            with self.subTest(asset=asset), patch.object(
                    Path, 'read_bytes', lambda path: b'' if path == root / asset else read(path)):
                with self.assertRaisesRegex(ValueError, 'Missing .* asset'):
                    home.publish(root, uploader=lambda *_: self.fail('unexpected PUT'))

    def test_put_failure_propagates_and_never_reads_or_publishes_entry(self):
        calls = []
        def denied(path, destination):
            calls.append(destination)
            raise RuntimeError('AccessDenied')
        with self.assertRaisesRegex(RuntimeError, 'AccessDenied'):
            home.publish(ROOT / 'www', uploader=denied, opener=lambda *_: self.fail('unexpected GET'))
        first = shared_names(ROOT / 'www')[0]
        self.assertEqual(calls, ['oss://lucca-www/' + first])

    def test_unified_release_verified_then_stamped_with_audited_checkout(self):
        calls = []
        uploaded = {}

        def upload(path, dest):
            name = dest.removeprefix('oss://lucca-www/')
            calls.append('PUT ' + name)
            uploaded[name] = path.read_bytes()

        def read(request, **kwargs):
            name = unquote(urlsplit(request.full_url).path.lstrip('/'))
            if request.get_method() == 'HEAD':
                calls.append('HEAD ' + name)
                response = io.BytesIO()
                response.headers = {'ETag': hashlib.md5(uploaded[name]).hexdigest()} if name in uploaded else {}
                return response
            calls.append('GET ' + name)
            return io.BytesIO(uploaded[name])

        start = datetime.now(timezone.utc).replace(microsecond=0)
        with patch.object(home.subprocess, 'check_output', return_value='b' * 40 + '\n') as git:
            home.publish(ROOT / 'www', uploader=upload, opener=read)
        git.assert_called_once_with(['git', 'rev-parse', 'HEAD'], cwd=ROOT, text=True)
        self.reader.assert_called_once_with(ROOT / 'www/guwen', 'b' * 40)
        shared = shared_names(ROOT / 'www')
        shared_calls = [item for name in shared for item in ('PUT ' + name, 'GET ' + name)]
        pinyin = [p.relative_to(ROOT / 'www').as_posix() for p in home.publish_pinyin.files(ROOT / 'www/pinyin')]
        pinyin_calls = [call for call in calls if ' pinyin/' in call]
        self.assertCountEqual(pinyin_calls, [verb + name for name in pinyin for verb in ('HEAD ', 'PUT ', 'HEAD ')])
        self.assertEqual([c for c in pinyin_calls if c.startswith('PUT ')][-1], 'PUT pinyin/index.html')
        order = list(home.validate(ROOT / 'www'))
        self.assertEqual(order[-2:], ['history/index.html', 'index.html'])
        for module in ('ai', 'en'):
            entries = [name for name in order if name.startswith(module + '/') and name.endswith('.html')]
            assets = [name for name in order if name.startswith(module + '/') and name not in entries]
            self.assertLess(max(map(order.index, assets)), min(map(order.index, entries)))
            self.assertEqual(entries[-1], module + '/index.html')
        self.assertLess(order.index('astro/app.js'), order.index('astro/index.html'))
        self.assertLess(order.index('subjects/data/physics.js'), order.index('subjects/index.html'))
        self.assertLess(order.index('phonics/app.js'), order.index('phonics/index.html'))
        self.assertLess(order.index('phonics/index.html'), order.index('history/app.js'))
        self.assertLess(order.index('music/index.html'), order.index('history/app.js'))
        for module in ('biology', 'civics', 'hanzi', 'engineering', 'body', 'chemistry', 'earth', 'optics', 'flight'):
            self.assertLess(order.index('geometry/index.html'), order.index(module + '/app.js'))
            self.assertLess(order.index(module + '/index.html'), order.index('history/app.js'))
        self.assertLess(order.index('biology/index.html'), order.index('civics/app.js'))
        self.assertLess(order.index('civics/index.html'), order.index('hanzi/app.js'))
        self.assertLess(order.index('hanzi/index.html'), order.index('engineering/app.js'))
        self.assertLess(order.index('engineering/index.html'), order.index('body/app.js'))
        for module in ('earth', 'chemistry', 'optics', 'flight'):
            self.assertLess(order.index('body/index.html'), order.index(module + '/app.js'))
        self.assertLess(order.index('subjects/index.html'), order.index('history/app.js'))
        self.assertLess(order.index('astro/index.html'), order.index('history/app.js'))
        self.assertLess(order.index('history/app.js'), order.index('history/index.html'))
        pages = [item for name in order for item in ('PUT ' + name, 'GET ' + name)]
        self.assertEqual(calls, shared_calls + pinyin_calls + pages + ['PUT version.json', 'GET version.json'])
        stamp = json.loads(uploaded['version.json'])
        self.assertEqual(stamp['sha'], 'b' * 40)  # Trigger was a, checkout b.
        published = datetime.strptime(stamp['published_at'], '%Y-%m-%dT%H:%M:%SZ').replace(tzinfo=timezone.utc)
        self.assertLessEqual(start, published)
        self.assertLessEqual(published, datetime.now(timezone.utc))
        headers = request_headers('lucca-www', 'version.json', uploaded['version.json'])
        self.assertEqual(headers['Content-Type'], 'application/json; charset=utf-8')
        self.assertEqual(headers['Cache-Control'], 'no-cache, must-revalidate')

    def test_failed_pinyin_verification_blocks_homepage_and_stamp(self):
        uploaded = []
        with (patch.object(home.publish_pinyin, 'public_etag', return_value='stale'),
              self.assertRaisesRegex(RuntimeError, 'Public bytes differ')):
            home.publish(ROOT / 'www', uploader=lambda _, dest: uploaded.append(dest),
                         opener=lambda req, **kw: io.BytesIO((ROOT / 'www' / urlsplit(req.full_url).path[1:]).read_bytes()))
        self.assertIn('oss://lucca-www/pinyin/index.html', uploaded)
        self.assertNotIn('oss://lucca-www/index.html', uploaded)
        self.assertNotIn('oss://lucca-www/version.json', uploaded)

    @patch.object(home.publish_pinyin, 'publish_files')
    def test_failed_homepage_verification_does_not_advance_stamp(self, _pinyin):
        uploaded = []

        def read(request, **kwargs):
            name = urlsplit(request.full_url).path.lstrip('/')
            return io.BytesIO(b'stale' if name == 'index.html' else (ROOT / 'www' / name).read_bytes())

        with self.assertRaisesRegex(RuntimeError, 'index.html'):
            home.publish(ROOT / 'www', uploader=lambda _, dest: uploaded.append(dest), opener=read)
        self.assertEqual(uploaded[-1], 'oss://lucca-www/index.html')
        self.assertNotIn('oss://lucca-www/version.json', uploaded)

    @patch.object(home.publish_pinyin, 'publish_files')
    def test_unverified_dependencies_block_entry_pages(self, _pinyin):
        three = 'shared/three/three.module.js'
        physics = 'shared/physics/cannon-es.js'
        for failed in (three, physics, home.FLUENCY_PAGE, 'astro/app.js', 'astro/index.html', 'astrophysics/app.js',
                       'astrophysics/labs/stars.js', 'astrophysics/index.html', 'subjects/data/physics.js',
                       'subjects/index.html', 'cs/app.js', 'cs/index.html', 'phonics/app.js', 'phonics/index.html',
                       'math/app.js', 'math/labs/balance.js', 'math/index.html', 'music/audio.js', 'music/index.html',
                       'geometry/app.js', 'geometry/index.html', 'biology/app.js', 'biology/index.html',
                       'civics/app.js', 'civics/index.html', 'hanzi/app.js', 'hanzi/index.html',
                       'engineering/app.js', 'engineering/index.html',
                       'body/app.js', 'body/stations/heart.js', 'body/index.html',
                       'chemistry/app.js', 'chemistry/index.html', 'optics/app.js', 'optics/index.html',
                       'earth/app.js', 'earth/stations/volcano.js', 'earth/index.html',
                       'flight/app.js', 'flight/index.html',
                       'history/app.js', 'history/index.html'):
            with self.subTest(failed=failed):
                uploaded = []

                def opener(request, **kwargs):
                    name = urlsplit(request.full_url).path.lstrip('/')
                    if name == failed:
                        return io.BytesIO(b'stale')
                    return io.BytesIO((ROOT / 'www' / name).read_bytes())

                with self.assertRaisesRegex(RuntimeError, failed):
                    home.publish(ROOT / 'www', uploader=lambda _, dest: uploaded.append(dest),
                                 opener=opener)
                self.assertEqual(uploaded[-1], 'oss://lucca-www/' + failed)
                self.assertNotIn('oss://lucca-www/index.html', uploaded)
                if failed != 'history/index.html':
                    self.assertNotIn('oss://lucca-www/history/index.html', uploaded)
                if failed in (three, 'phonics/app.js'):
                    self.assertNotIn('oss://lucca-www/phonics/index.html', uploaded)
                if failed == three or (failed.startswith('math/') and failed != 'math/index.html'):
                    self.assertNotIn('oss://lucca-www/math/index.html', uploaded)
                if failed in (three, 'music/audio.js'):
                    self.assertNotIn('oss://lucca-www/music/index.html', uploaded)
                if failed in (three, physics, 'engineering/app.js'):
                    self.assertNotIn('oss://lucca-www/engineering/index.html', uploaded)
                if failed in (three, 'biology/app.js'):
                    self.assertNotIn('oss://lucca-www/biology/index.html', uploaded)
                if failed in (three, 'hanzi/app.js'):
                    self.assertNotIn('oss://lucca-www/hanzi/index.html', uploaded)
                if failed in (three, 'body/app.js', 'body/stations/heart.js'):
                    self.assertNotIn('oss://lucca-www/body/index.html', uploaded)
                for module in ('earth', 'chemistry', 'optics', 'flight'):
                    if failed == three or (failed.startswith(module + '/') and not failed.endswith('index.html')):
                        self.assertNotIn(f'oss://lucca-www/{module}/index.html', uploaded)
                if failed in (three, 'geometry/app.js'):
                    self.assertNotIn('oss://lucca-www/geometry/index.html', uploaded)
                if failed in (three, 'civics/app.js'):
                    self.assertNotIn('oss://lucca-www/civics/index.html', uploaded)
                if failed in (home.FLUENCY_PAGE, 'astro/app.js'):
                    self.assertNotIn('oss://lucca-www/astro/index.html', uploaded)
                if failed in (three, 'astrophysics/app.js', 'astrophysics/labs/stars.js'):
                    self.assertNotIn('oss://lucca-www/astrophysics/index.html', uploaded)
                if failed in (three, 'cs/app.js'):
                    self.assertNotIn('oss://lucca-www/cs/index.html', uploaded)

    def test_stale_public_bytes_fail(self):
        with self.assertRaisesRegex(RuntimeError, 'public bytes differ'):
            home.publish(ROOT / 'www', uploader=lambda *_: None, opener=lambda *a, **k: io.BytesIO(b'stale'))

    def test_cli_failure_returns_nonzero(self):
        with patch.object(home, 'publish', side_effect=RuntimeError('AccessDenied')):
            self.assertEqual(home.main(), 1)

    def test_reader_failure_prevents_directory_or_stamp_upload(self):
        self.reader.side_effect = ValueError('reader failed verification')
        with self.assertRaisesRegex(ValueError, 'reader failed verification'):
            home.publish(ROOT / 'www', uploader=lambda *_: self.fail('unexpected PUT'))

    def test_browser_gate_is_limited_to_reader_and_directory(self):
        audit = (ROOT / '.github/workflows/audit-content.yml').read_text()
        self.assertEqual(re.findall(r'node tests/e2e/.*', audit), [
            'node tests/e2e/browser.cjs site',
            'node tests/e2e/directory.cjs',
        ])


if __name__ == '__main__':
    unittest.main()
