import subprocess
import sys
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "scripts"))
import font_slices
import build_www_fonts
import reader_fonts
from fontTools.ttLib import TTFont


class FontSliceCoverage(unittest.TestCase):
    def test_chemistry_fallback_only_covers_the_page_that_loads_it(self):
        local = build_www_fonts.local_han()
        self.assertIn("𫟷", local[ROOT / "www/chemistry"])
        with tempfile.TemporaryDirectory() as directory:
            www = Path(directory)
            (www / "chemistry/stations").mkdir(parents=True)
            (www / "chemistry/stations/table.js").write_text("𫟷磷氧", encoding="utf-8")
            (www / "index.html").write_text("磷", encoding="utf-8")
            with patch.object(build_www_fonts, "WWW", www):
                self.assertEqual(build_www_fonts.www_han(), set("𫟷磷氧"))
                self.assertEqual(build_www_fonts.www_han({www / "chemistry": set("𫟷磷")}), set("磷氧"))

    def test_every_character_has_a_font_slice(self):
        run = subprocess.run([sys.executable, str(ROOT / "scripts/font_slices.py")], capture_output=True, text=True)
        self.assertEqual(run.returncode, 0, run.stderr)

    def test_css_claim_is_not_evidence_of_a_glyph(self):
        css = ('@font-face{font-family:"Example";font-display:swap;'
               'src:url(fonts/xcz/serif-400-01.woff2);unicode-range:U+53E4,U+20000}')
        with self.assertRaisesRegex(ValueError, r"1 missing glyphs: U\+20000"):
            font_slices.css_coverage(css, ROOT / "css")

    def test_overlapping_ranges_in_a_family_are_rejected(self):
        css = ('@font-face{font-family:"Example";font-display:swap;'
               'src:url(fonts/xcz/serif-400-01.woff2);unicode-range:U+53E4}')
        with self.assertRaisesRegex(ValueError, "overlapping"):
            font_slices.css_coverage(css * 2, ROOT / "css")

    def test_private_source_characters_use_collated_glyphs(self):
        mapping = TTFont(ROOT / "sources/fonts/kai.woff2").getBestCmap()
        self.assertEqual(reader_fonts.PRIVATE, {0xE0FA: ord("觡"), 0xE843: ord("龹")})
        # The ordinary 觡 also occurs in this corpus. 龹 only occurs as a PUA.
        self.assertEqual(mapping[0xE0FA], mapping[ord("觡")])
        self.assertIn(0xE843, mapping)

    def test_repertoire_keeps_astral_glyphs_punctuation_and_tables(self):
        piece = {"lines": [{"tokens": [{"s": "双", "t": "雙"}, {"t": "。"}]}],
                 "title": {"s": "诗", "t": "詩"}, "biao": [{"rows": {"s": [[{"x": "𠀀"}]]}}]}
        title, sides = reader_fonts.repertoire(piece)
        self.assertEqual(title, set(map(ord, "诗詩")))
        for side, char in zip("st", "双雙"):
            self.assertEqual(sides[side], title | set(map(ord, char + "。𠀀")))


if __name__ == "__main__":
    unittest.main()
