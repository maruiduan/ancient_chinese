"""Hall-specific outlines must only count for pages that can display them."""
from pathlib import Path
import shutil
import sys
import tempfile
import unittest
from unittest.mock import patch

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'scripts'))
import font_slices


class LifeFonts(unittest.TestCase):
    def test_local_slice_only_covers_linked_pages(self):
        with tempfile.TemporaryDirectory() as folder:
            www = Path(folder)
            biology, body = www / 'biology', www / 'body'
            body.mkdir()
            (biology / 'fonts').mkdir(parents=True)
            source = ROOT / 'www/biology'
            shutil.copy(source / 'han.css', biology)
            shutil.copy(source / 'index.html', biology)
            font, = (source / 'fonts').glob('life-han.*.woff2')
            target = Path(shutil.copy(font, biology / 'fonts'))
            page = body / 'index.html'
            page.write_text('<link rel="stylesheet" href="../shared/print.css">')
            (body / 'station.js').write_text('胃')
            missing = {ord('胃')}
            with patch.object(font_slices.build_www_fonts, 'WWW', www):
                with self.assertRaisesRegex(ValueError, 'station.js.*missing glyphs'):
                    font_slices.check_local_han(missing)
                page.write_text(page.read_text() + '<link rel="stylesheet" href="../biology/han.css">')
                font_slices.check_local_han(missing)
                target.write_bytes(target.read_bytes() + b'changed')
                with self.assertRaisesRegex(ValueError, 'Stale www font hash'):
                    font_slices.check_local_han(missing)
