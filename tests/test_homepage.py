from datetime import datetime, timezone
from itertools import product
import json
import os
import re
from pathlib import Path
import sys
import tempfile
import unittest
from unittest.mock import patch

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'scripts'))
import publish_homepage as home
from oss_fixture import FakeOSS
from deploy_oss import MANIFEST, PENDING
from publish_shared import publish_shared
from put_oss_object import request_headers


@patch.dict(os.environ, GITHUB_SHA='a' * 40)
class HomepageTests(unittest.TestCase):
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

    def test_cli_failure_returns_nonzero(self):
        with patch.object(home, 'publish', side_effect=RuntimeError('AccessDenied')):
            self.assertEqual(home.main(), 1)

    def test_browser_gate_is_limited_to_reader_and_directory(self):
        audit = (ROOT / '.github/workflows/audit-content.yml').read_text()
        self.assertEqual(re.findall(r'node tests/e2e/.*', audit), [
            'node tests/e2e/browser.cjs site',
            'node tests/e2e/directory.cjs',
        ])


class HomepageReleaseTests(unittest.TestCase):
    def setUp(self):
        self.root = Path(self.enterContext(tempfile.TemporaryDirectory()))
        self.remote = FakeOSS()
        self.sha = 'b' * 40
        self.git = self.enterContext(patch.object(home.subprocess, 'check_output', return_value=self.sha + '\n'))
        # Exercise the real publish path with small files. The content validators
        # have separate coverage on the source tree and a stamped reader.
        self.enterContext(patch.object(home, 'validate'))
        self.reader = self.enterContext(patch.object(home.stage_site, 'validate'))
        for name in (*home.SHARED_ASSETS, 'index.html', 'robots.txt', 'guwen/index.html',
                     'guwen/app.js', 'en/index.html', 'en/jobs/index.html', 'en/jobs/data.js',
                     'astro/index.html', 'astro/app.js', 'pinyin/audio/a.mp3', 'pinyin/reflex/index.html'):
            self.write(name, name)
        self.write('pinyin/index.html', '<a href="/">Home</a>')
        self.write('guwen/version.json', json.dumps({'build': 'same', 'sha': self.sha}))

    def write(self, name, text):
        path = self.root / name
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(text)

    def publish(self):
        return home.publish(self.root, uploader=self.remote.upload, opener=self.remote.open)

    def test_unified_release_verified_then_stamped_with_audited_checkout(self):
        start = datetime.now(timezone.utc).replace(microsecond=0)
        changed = self.publish()
        self.git.assert_called_once_with(['git', 'rev-parse', 'HEAD'], cwd=ROOT, text=True)
        self.reader.assert_called_once_with(self.root / 'guwen')
        keys = {p.relative_to(self.root).as_posix() for p in self.root.rglob('*') if p.is_file()}
        self.assertEqual(changed, keys)
        pages = {key for key in keys if key.endswith('.html')}
        assets = keys - pages - {'guwen/version.json'}
        puts = self.remote.puts
        self.assertCountEqual(puts[:len(assets)], assets)
        self.assertLess(puts.index('en/jobs/index.html'), puts.index('en/index.html'))
        self.assertLess(puts.index('pinyin/reflex/index.html'), puts.index('pinyin/index.html'))
        self.assertEqual(puts[-5:], ['guwen/index.html', 'guwen/version.json', 'index.html', 'version.json', MANIFEST])
        self.assertCountEqual(self.remote.gets, [MANIFEST, *pages, 'guwen/version.json', 'version.json'])
        self.assertEqual(self.remote.calls[-3:], [('PUT', 'version.json'), ('GET', 'version.json'), ('PUT', MANIFEST)])

        uploaded = self.remote.objects
        stamp = json.loads(uploaded['version.json'])
        self.assertEqual(stamp['sha'], self.sha)
        published = datetime.strptime(stamp['published_at'], '%Y-%m-%dT%H:%M:%SZ').replace(tzinfo=timezone.utc)
        self.assertLessEqual(start, published)
        self.assertLessEqual(published, datetime.now(timezone.utc))
        headers = request_headers('lucca-www', 'version.json', uploaded['version.json'])
        self.assertEqual(headers['Content-Type'], 'application/json; charset=utf-8')
        self.assertEqual(headers['Cache-Control'], 'no-cache, must-revalidate')

    def test_incremental_release_checks_only_changed_pages_and_key_entries(self):
        self.publish()
        self.remote.calls.clear()
        self.git.return_value = 'c' * 40
        self.write('guwen/version.json', json.dumps({'build': 'same', 'sha': 'c' * 40}))
        self.write('en/jobs/index.html', 'new lesson')
        self.write('shared/print.css', 'new style')
        self.write('pinyin/audio/a.mp3', 'new audio')
        changes = {'guwen/version.json', 'en/jobs/index.html', 'shared/print.css', 'pinyin/audio/a.mp3'}
        self.assertEqual(self.publish(), changes)
        self.assertCountEqual(self.remote.puts, [PENDING, *changes, 'version.json', MANIFEST])
        self.assertCountEqual(self.remote.gets, [
            MANIFEST, PENDING, 'en/jobs/index.html', 'index.html', 'guwen/index.html',
            'pinyin/index.html', 'guwen/version.json', 'version.json',
        ])
        self.assertEqual(json.loads(self.remote.objects['version.json'])['sha'], 'c' * 40)

    def test_standalone_publishers_share_state_without_forgetting_other_modules(self):
        self.publish()
        self.remote.calls.clear()
        publish_shared(self.root, uploader=self.remote.upload, opener=self.remote.open)
        self.assertEqual(self.remote.puts, [])
        self.write('shared/print.css', 'updated')
        self.write('pinyin/audio/a.mp3', 'changed')
        count = home.publish_pinyin.publish(self.root / 'pinyin', uploader=self.remote.upload, opener=self.remote.open)
        self.assertEqual(count, 1)
        self.assertCountEqual(self.remote.puts, [PENDING, 'shared/print.css', 'pinyin/audio/a.mp3', MANIFEST])
        self.remote.calls.clear()
        self.assertEqual(self.publish(), set())
        self.assertEqual(self.remote.puts, [])

    def test_reader_only_update_does_not_hide_stale_unified_stamp(self):
        self.publish()
        self.git.return_value = 'c' * 40
        self.write('guwen/version.json', json.dumps({'build': 'same', 'sha': 'c' * 40}))
        with patch.object(home.deploy_oss, 'validate'):
            home.deploy_oss.publish(self.root / 'guwen', 'oss://lucca-www/guwen',
                                    uploader=self.remote.upload, opener=self.remote.open)
        self.assertEqual(json.loads(self.remote.objects['version.json'])['sha'], self.sha)
        self.remote.calls.clear()
        self.assertEqual(self.publish(), set())
        self.assertEqual(self.remote.puts, ['version.json', MANIFEST])
        self.assertEqual(json.loads(self.remote.objects['version.json'])['sha'], 'c' * 40)

    def test_asset_upload_failure_blocks_all_html_and_both_stamps(self):
        for failed in ('shared/three/three.module.js', 'guwen/app.js', 'en/jobs/data.js',
                       'astro/app.js', 'pinyin/audio/a.mp3'):
            with self.subTest(asset=failed):
                self.remote = FakeOSS()
                self.remote.fail_put = failed
                with self.assertRaisesRegex(RuntimeError, failed):
                    self.publish()
                self.assertFalse(any(k.endswith(('.html', 'version.json')) for k in self.remote.puts))
                self.assertNotIn(MANIFEST, self.remote.puts)

    def test_public_mismatch_blocks_parent_pages_and_manifest(self):
        for failed, parent in (('en/jobs/index.html', 'en/index.html'),
                               ('pinyin/index.html', 'index.html'),
                               ('guwen/index.html', 'index.html'),
                               ('index.html', 'version.json'),
                               ('version.json', MANIFEST)):
            with self.subTest(page=failed):
                self.remote = FakeOSS()
                self.remote.stale = failed
                with self.assertRaisesRegex(ValueError, failed):
                    self.publish()
                self.assertIn(failed, self.remote.puts)
                self.assertNotIn(parent, self.remote.puts)
                self.assertNotIn(MANIFEST, self.remote.puts)

    def test_reader_failure_prevents_directory_or_stamp_upload(self):
        self.reader.side_effect = ValueError('reader failed verification')
        with self.assertRaisesRegex(ValueError, 'reader failed verification'):
            self.publish()
        self.assertEqual(self.remote.calls, [])


if __name__ == '__main__':
    unittest.main()
