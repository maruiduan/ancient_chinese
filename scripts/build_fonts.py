"""Refresh OFL masters and CSS faces from verified upstream files (offline)."""
from __future__ import annotations

import argparse
import hashlib
import io
import json
import re
from pathlib import Path

from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont

from reader_fonts import ROOT, PRIVATE, PINYIN, catalog_titles, homepage, repertoire, site_chars, subset_font, works

FONTS = ROOT / "css/fonts"
SOURCES = ROOT / "sources/fonts"
LOCK = json.loads(Path(__file__).with_name("fonts.lock.json").read_text())


def check(path, expected):
    if hashlib.sha256(path.read_bytes()).hexdigest() != expected:
        raise ValueError(f"Unexpected SHA-256 for {path}")


def source(directory, name, license_dir):
    check(directory / name, LOCK[name]["sha256"])
    license_hash = LOCK[name].get("license_file_sha256", LOCK[name]["license_sha256"])
    check(FONTS / "licenses" / license_dir / "OFL.txt", license_hash)
    return TTFont(directory / name, recalcTimestamp=False)


def rename(font, family):
    names = font["name"]
    ps = family.replace(" ", "") + "-Regular"
    for i in (1, 2, 3, 4, 6, 16, 17, 18, 20, 21, 22, 25):
        names.removeNames(nameID=i)
    for i, value in {1: family, 2: "Regular", 3: ps + " " + names.getDebugName(5),
                     4: family + " Regular", 6: ps, 16: family, 17: "Regular"}.items():
        names.setName(value, i, 3, 1, 0x409)


def prepare(font, family, points):
    subset_font(font, points)
    if "fvar" in font:
        instantiateVariableFont(font, {"wght": 400}, inplace=True)
        if "STAT" in font:
            del font["STAT"]
    rename(font, family)
    font.flavor = None
    data = io.BytesIO()
    font.save(data)
    return data.getvalue()


def save(data, path, points=None):
    font = TTFont(io.BytesIO(data), recalcTimestamp=False)
    if points is not None:
        subset_font(font, points)
    font.flavor = "woff2"
    path.parent.mkdir(parents=True, exist_ok=True)
    font.save(path)
    print(f"{path.relative_to(ROOT)} {len(font.getBestCmap())} glyphs, {path.stat().st_size} bytes", flush=True)


def ranges(points):
    runs = []
    for cp in sorted(points):
        if runs and runs[-1][1] + 1 == cp:
            runs[-1][1] = cp
        else:
            runs.append([cp, cp])
    return ",".join(f"U+{a:X}" + (f"-{b:X}" if a != b else "") for a, b in runs)


def build(directory):
    faces = []

    def face(family, name, data, points):
        save(data, FONTS / name, points)
        faces.append(f'@font-face{{font-family:"{family}";font-weight:400;font-display:swap;'
                     f'src:url(fonts/{name}) format("woff2");unicode-range:{ranges(points)}}}')

    titles = set().union(*(repertoire(work)[0] for _, work in works()))
    noto = source(directory, "NotoSerifSC.ttf", "noto")
    serif = prepare(noto, "Lucca Title", titles | homepage())
    save(serif, SOURCES / "title.woff2")
    face("GW Serif", "xcz/serif-400-01.woff2", serif, homepage())

    # A catalog can list hundreds of works. Avoid fetching all their individual
    # title packs, or putting the entire title repertoire on the homepage.
    catalogs = dict(catalog_titles())
    noto = source(directory, "NotoSerifSC.ttf", "noto")
    catalog = prepare(noto, "Lucca Title", set.union(*catalogs.values()))
    for book, points in catalogs.items():
        family = f"Lucca Index {book}"
        face(family, f"catalog/{book}.woff2", catalog, points)
        faces.append(f'.home[data-book="{book}"]{{--title-font:"{family}",var(--serif)}}')

    latin = source(directory, "Andika-Regular.ttf", "andika")
    letters = set(map(ord, PINYIN))
    pinyin = prepare(latin, "Lucca Pinyin", letters)
    face("Lucca Pinyin", "latin/pinyin.woff2", pinyin, letters)

    wen = source(directory, "LXGWWenKai-Regular.ttf", "wenkai")
    for table in wen["cmap"].tables:
        if table.isUnicode() and table.format in (4, 12):
            for cp, glyph in PRIVATE.items():
                table.cmap[cp] = table.cmap[glyph]
    required = site_chars()
    points = set(wen.getBestCmap()) & required
    kai = prepare(wen, "Lucca Kai", points)
    save(kai, SOURCES / "kai.woff2")

    # The fallback comes after local UI fonts. It also handles dictionary
    # lookups from the catalog, where there is no current article font.
    ordered = sorted(points)
    for i in range(0, len(ordered), 160):
        face("Lucca Lookup", f"lookup/{i // 160:02}.woff2", kai, ordered[i:i + 160])
    missing = sorted(required - points - letters)
    rare = source(directory, "PlangothicP1-Regular.ttf", "plangothic")
    extra = prepare(rare, "Lucca Rare", missing)
    for i in range(0, len(missing), 24):
        face("Lucca Rare", f"rare/{i // 24:02}.woff2", extra, missing[i:i + 24])

    css = ROOT / "css/app.css"
    css.write_text(re.sub(r"(?<=/\* BEGIN reader fonts \*/\n).*?(?=/\* END reader fonts \*/)",
                          "\n".join(faces) + "\n", css.read_text(), flags=re.S))


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("directory", type=Path, help="directory of the TTF files in fonts.lock.json")
    build(parser.parse_args().directory)
