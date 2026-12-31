"""Check the homepage title and its small extension to the shared font."""
import hashlib
from pathlib import Path
import re
import unittest
from xml.etree import ElementTree

from fontTools.ttLib import TTFont

WWW = Path(__file__).resolve().parents[1] / 'www'


class AstrophysicsEntry(unittest.TestCase):
    def test_homepage_title_and_font_coverage(self):
        home = (WWW / 'index.html').read_text(encoding='utf-8')
        shared = (WWW / 'shared/print.css').read_text(encoding='utf-8')
        entry, = re.findall(r'<a\b[^>]*href="/astrophysics/index\.html"[^>]*>(.*?)</a>', home, re.S)
        titles = re.findall(r'<span\b(?=[^>]*\bclass="name\b)[^>]*\bdata-en="([^"]+)"[^>]*>([^<]+)</span>', entry)
        self.assertEqual(titles, [('Astrophysics', '天体物理')])
        needed = set(map(ord, ''.join(titles[0])))
        primary, = re.findall(r'url\((fonts/title\.[0-9a-f]+\.woff2)\)', shared)
        extra, = re.findall(r'url\(/(shared/fonts/title-extra\.[0-9a-f]+\.woff2)\)', home)
        for path in [WWW / 'shared' / primary, WWW / extra]:
            with TTFont(path) as font:
                needed.difference_update(font.getBestCmap())
        self.assertFalse(needed, f'Missing Astrophysics characters: {needed}')
        self.assertNotIn('url(/astrophysics/title.', home)

    def test_canonical_lab_and_no_inline_code(self):
        html = (WWW / 'astrophysics/index.html').read_text(encoding='utf-8')
        canonical = 'https://www.lucca.top/astrophysics/index.html'
        self.assertIn(f'<link rel="canonical" href="{canonical}">', html)
        locations = ElementTree.parse(WWW / 'sitemap.xml').findall('.//{*}loc')
        self.assertEqual(sum(loc.text == canonical for loc in locations), 1)
        version = hashlib.sha256((WWW / 'shared/print.css').read_bytes()).hexdigest()[:12]
        self.assertIn(f'href="../shared/print.css?v={version}"', html)
        self.assertIn("default-src 'self'; base-uri 'none'; object-src 'none'; "
                      "script-src 'self'; style-src 'self'; img-src 'self' data:", html)
        self.assertNotRegex(html, r'<style|\s(?:style|on\w+)=|<script(?![^>]*\bsrc=)')

    def test_eight_bilingual_tabs_and_local_scene_modules(self):
        root = WWW / 'astrophysics'
        html = (root / 'index.html').read_text(encoding='utf-8')
        tabs = re.findall(r'<button data-lab="([^"]+)">.*?<span data-en="([^"]+)">([^<]+)</span>',
                          html, re.S)
        expected = ['orbits', 'stars', 'black-hole', 'eclipses-seasons', 'cosmic-scale',
                    'rocket', 'slingshot', 'exoplanet']
        self.assertEqual([key for key, _, _ in tabs], expected)
        self.assertEqual(len({en for _, en, _ in tabs}), 8)
        self.assertEqual(len({zh for _, _, zh in tabs}), 8)
        app = (root / 'app.js').read_text(encoding='utf-8')
        for key in expected:
            self.assertIn(f"'./labs/{key}.js'", app)
            source = (root / f'labs/{key}.js').read_text(encoding='utf-8')
            if key in expected[5:]:
                self.assertIn("import * as THREE from '../../shared/three/three.module.js'", source)
                self.assertIn(f'export function {key}(', source)
        self.assertTrue((WWW / 'shared/three/three.module.js').is_file())
        for path in root.rglob('*.js'):
            source = path.read_text(encoding='utf-8')
            self.assertNotRegex(source, r'''(?:from\s+|import\s*\()\s*['"](?:https?:)?//''')
            self.assertNotRegex(source, r'''\.setAttribute\(['"]style['"]|\.style\.cssText''')
