#!/usr/bin/env python3
"""Build one static Lucca Title subset per page, or audit the checked-in WOFF2s."""
import argparse
import hashlib
import io
import json
import re
from html.parser import HTMLParser
from pathlib import Path

from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont

HERE = Path(__file__).resolve().parent
SITE = HERE.parents[1] / "www/ai"
FONTS = SITE / "assets/fonts"
LOCK = json.loads((HERE / "fonts.lock.json").read_text())


class Titles(HTMLParser):
    def __init__(self, home):
        super().__init__()
        self.headings = {"h1", "h2", "h3"} if home else {"h1"}
        self.parts = None
        self.codes = set()

    def handle_starttag(self, tag, attrs):
        if tag in self.headings:
            self.parts = []

    def handle_endtag(self, tag):
        if tag in self.headings and self.parts is not None:
            # Collapse HTML whitespace across inline tags, keeping non-breaking spaces.
            text = re.sub(r"[ \t\n\r\f]+", " ", "".join(self.parts)).strip(" ")
            self.codes.update(map(ord, text))
            self.parts = None

    def handle_data(self, data):
        if self.parts is not None:
            self.parts.append(data)


def verified(path, digest):
    data = path.read_bytes()
    if hashlib.sha256(data).hexdigest() != digest:
        raise SystemExit(f"Unexpected SHA-256 for {path}")
    return data


def restrict(font, codes):
    options = subset.Options()
    options.layout_features = ["*"]
    options.name_IDs = ["*"]
    options.name_languages = ["*"]
    sub = subset.Subsetter(options=options)
    sub.populate(unicodes=codes)
    sub.subset(font)


def static_font(source, codes):
    font = TTFont(io.BytesIO(verified(source, LOCK["sha256"])), recalcTimestamp=False)
    # Drop unused outlines before instancing the variable CJK font.
    restrict(font, codes)
    instantiateVariableFont(font, {"wght": LOCK["weight"]}, inplace=True)
    del font["STAT"]
    data = io.BytesIO()
    font.save(data)
    return data.getvalue()


def subset_names(names, slug):
    version = re.match(r"Version (\d+\.\d+)", names.getDebugName(5) or "")
    if not version:
        raise SystemExit(f"{slug}: missing or unrecognized font version")
    ps = f"LuccaTitle-{slug}-Regular"
    return {1: "Lucca Title", 2: "Regular", 3: f"{version[1]};{ps}",
            4: "Lucca Title Regular", 6: ps, 16: "Lucca Title", 17: "Regular"}


def render(data, slug, codes):
    font = TTFont(io.BytesIO(data), recalcTimestamp=False)
    restrict(font, codes)
    names = font["name"]
    # Keep upstream attribution, version, trademark and OFL metadata.
    names.names = [n for n in names.names if n.nameID in {0, 5, 7, 8, 9, 10, 11, 12, 13, 14}]
    for key, value in subset_names(names, slug).items():
        names.setName(value, key, 3, 1, 0x409)
    font.flavor = "woff2"
    result = io.BytesIO()
    font.save(result)
    return result.getvalue()


def check(data, slug, codes):
    font = TTFont(io.BytesIO(data))
    cmap = font.getBestCmap()
    missing = [f"U+{c:04X}" for c in sorted(codes) if cmap.get(c, ".notdef") == ".notdef"]
    extra = [f"U+{c:04X}" for c in sorted(cmap.keys() - codes)]
    if missing or extra:
        raise SystemExit(f"{slug}: title coverage mismatch, missing {missing}, extra {extra}")
    names = font["name"]
    wrong_name = any(names.getDebugName(k) != v for k, v in subset_names(names, slug).items())
    if (font.flavor != "woff2" or "fvar" in font or font["OS/2"].usWeightClass != LOCK["weight"]
            or wrong_name or len(data) >= 40 * 1024):
        raise SystemExit(f"{slug}: unexpected font format, name, weight or size")
    print(f"{slug}: {len(codes)} code points, {len(data)} bytes")


def main():
    args = argparse.ArgumentParser(description=__doc__, epilog=LOCK["source"] + LOCK["file"])
    mode = args.add_mutually_exclusive_group(required=True)
    mode.add_argument("--source", type=Path, help=f"local {LOCK['family']} variable TTF")
    mode.add_argument("--check", action="store_true", help="verify existing subsets without the TTF")
    source = args.parse_args().source
    license_dir = FONTS / "licenses/noto-serif-sc"
    verified(license_dir / "OFL.txt", LOCK["ofl_sha256"])
    verified(license_dir / "NOTICE.txt", LOCK["notice_sha256"])
    pages = {}
    for path in [SITE / "index.html", *sorted(SITE.glob("*/index.html"))]:
        home = path.parent == SITE
        parser = Titles(home)
        parser.feed(path.read_text(encoding="utf-8"))
        parser.close()
        if not parser.codes:
            raise SystemExit(f"{path}: no title text")
        pages["index" if home else path.parent.name] = parser.codes
    expected = {f"{slug}.woff2" for slug in pages}
    actual = {path.name for path in FONTS.glob("*.woff2")}
    missing, orphaned = sorted(expected - actual), sorted(actual - expected)
    if orphaned or (not source and missing):
        raise SystemExit(f"Font files mismatch, missing {missing}, orphaned {orphaned}")
    if source:
        data = static_font(source, set.union(*pages.values()))
    for slug, codes in pages.items():
        path = FONTS / f"{slug}.woff2"
        woff2 = render(data, slug, codes) if source else path.read_bytes()
        check(woff2, slug, codes)
        if source:
            path.write_bytes(woff2)


if __name__ == "__main__":
    main()
