import json
from pathlib import Path
import sys
import tempfile
import unittest

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'scripts'))
import publish_pinyin as pinyin
import deploy_oss
import oss_headers
from oss_fixture import FakeOSS


class PinyinPublishTests(unittest.TestCase):
    def test_real_page_validates_and_entry_goes_last(self):
        paths = pinyin.validate(ROOT / 'www' / 'pinyin')
        self.assertEqual(paths[-1].name, 'index.html')
        self.assertTrue(any(p.suffix == '.mp3' for p in paths))

    def test_hashed_audio_is_immutable_and_typed(self):
        self.assertEqual(oss_headers.object_metadata('pinyin/audio/ma1.0123456789ab.mp3'),
                         ('audio/mpeg', 'public, max-age=31536000, immutable'))
        self.assertEqual(oss_headers.object_metadata('pinyin/fonts/x.woff2')[0], 'font/woff2')

    def test_only_changed_files_upload_and_entry_after_assets(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            (root / 'a.js').write_text('a')
            (root / 'b.js').write_text('b')
            (root / 'index.html').write_text('<script src="a.js"></script><script src="b.js"></script><a href="/">x</a>')
            remote = FakeOSS()
            self.assertEqual(pinyin.publish(root, uploader=remote.upload, opener=remote.open), 3)
            self.assertEqual(remote.puts[-2:], ['pinyin/index.html', deploy_oss.MANIFEST])
            self.assertCountEqual(remote.gets, [deploy_oss.MANIFEST, 'pinyin/index.html'])

            remote.calls.clear()
            (root / 'b.js').write_text('new')
            changed = pinyin.publish(root, uploader=remote.upload, opener=remote.open)
            self.assertEqual(changed, 1)
            self.assertEqual(remote.puts, [deploy_oss.PENDING, 'pinyin/b.js', deploy_oss.MANIFEST])
            self.assertCountEqual(remote.gets, [deploy_oss.MANIFEST, deploy_oss.PENDING, 'pinyin/index.html'])
            self.assertIn('pinyin/a.js', json.loads(remote.objects[deploy_oss.MANIFEST])['files'])

    def test_missing_reference_blocks_every_upload(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            (root / 'index.html').write_text('<script src="gone.js"></script><a href="/">x</a>')
            with self.assertRaisesRegex(ValueError, 'missing file'):
                pinyin.publish(root, uploader=lambda *_: self.fail('unexpected PUT'))

    def test_mismatch_after_publish_fails(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            (root / 'index.html').write_text('<a href="/">x</a>')
            remote = FakeOSS()
            remote.stale = 'pinyin/index.html'
            with self.assertRaisesRegex(ValueError, 'pinyin/index.html'):
                pinyin.publish(root, uploader=remote.upload, opener=remote.open)
            self.assertNotIn(deploy_oss.MANIFEST, remote.puts)


if __name__ == '__main__':
    unittest.main()
