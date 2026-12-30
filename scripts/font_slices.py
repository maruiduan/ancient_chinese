"""Audit the web fonts against the actual reader inventory, offline.

Run after editing content or CSS. Pass --site DIR to also check every staged
article font against its own simplified/traditional text and title.
"""
from __future__ import annotations

import argparse
import json
import re
import sys
import unicodedata
from collections import defaultdict
from pathlib import Path

from fontTools.ttLib import TTFont

import reader_fonts as reader
import stamp_assets

ROOT = reader.ROOT
FACE = re.compile(r"@font-face\s*\{([^}]*)\}")
RESERVED = re.compile("Andika|SIL|LXGW|霞鹜|霞鶩|遍黑|Plangothic", re.I)


def require(needed, actual, label):
    missing = needed - actual
    if missing:
        summary = " ".join(f"U+{cp:04X} {chr(cp)}" for cp in sorted(missing)[:30])
        raise ValueError(f"{label}: {len(missing)} missing glyphs: {summary}")


def cmap(path):
    font = TTFont(path)
    if font.flavor != "woff2" or font["OS/2"].usWeightClass != 400:
        raise ValueError(f"{path}: expected WOFF2 Regular")
    for name in font["name"].names:
        if name.nameID in (1, 3, 4, 6, 16, 17) and RESERVED.search(name.toUnicode()):
            raise ValueError(f"{path}: reserved font name")
    glyphs = font.getBestCmap()
    if not glyphs:
        raise ValueError(f"{path}: empty Unicode cmap")
    # Consult the glyph offsets and the signed contour count directly to
    # avoid expanding millions of outlines when auditing a staged tree.
    outlines = font.getTableData("glyf")
    offsets = font["loca"].locations
    for cp, name in glyphs.items():
        gid = font.getGlyphID(name)
        start, end = offsets[gid], offsets[gid + 1]
        if not gid or (not chr(cp).isspace() and (end <= start or outlines[start:start + 2] == b"\0\0")):
            raise ValueError(f"{path}: U+{cp:04X} maps to .notdef or an empty glyph")
    if path.parent.name == "latin":
        features = {r.FeatureTag for r in font["GPOS"].table.FeatureList.FeatureRecord}
        if not {"mark", "mkmk"} <= features:
            raise ValueError(f"{path}: missing tone-mark positioning features")
    return set(glyphs)


def declared(ranges):
    points = set()
    for part in ranges.split(","):
        match = re.fullmatch(r"U\+([0-9A-F]+)(?:-([0-9A-F]+))?", part.strip(), re.I)
        if not match:
            raise ValueError(f"Unsupported unicode-range: {part}")
        a, b = int(match[1], 16), int(match[2] or match[1], 16)
        if not a <= b <= 0x10FFFF:
            raise ValueError(f"Invalid unicode-range: {part}")
        span = set(range(a, b + 1))
        if span & points:
            raise ValueError(f"Duplicate unicode-range: {part}")
        points |= span
    return points


def css_coverage(css, base):
    coverage = defaultdict(set)
    for block in FACE.findall(css):
        fields = {key.strip(): value.strip() for key, value in
                  (line.split(":", 1) for line in block.split(";") if ":" in line)}
        if "url(" not in fields["src"]:
            continue
        url = stamp_assets.FONT_URL.search(fields["src"])
        if not url or fields["font-display"] != "swap":
            raise ValueError(f"Expected a versionable local font with swap: {fields['src']}")
        path = base / url[0][4:-1]
        family = fields["font-family"].strip('"')
        points = declared(fields["unicode-range"])
        if not points or coverage[family] & points:
            raise ValueError(f"{path}: empty or overlapping unicode-range for {family}")
        actual = cmap(path)
        require(points, actual, path)
        coverage[family].update(points)
    return coverage


def readings():
    letters = set(reader.PINYIN)
    dictionary = json.loads((ROOT / "data/dict.json").read_text())
    for entry in dictionary["chars"].values():
        for key in ("py", "pySw"):
            letters.update(entry.get(key) or "")
    for record in json.loads((ROOT / "data/titles.json").read_text())["titles"].values():
        letters.update(record[-1])
    return letters


def check(site=None):
    root = site or ROOT
    css = (root / "css/app.css").read_text()
    faces = css_coverage(css, root / "css")
    home = reader.homepage()
    require(home, faces["GW Serif"], "home")
    if faces["GW Serif"] != home:
        raise ValueError("Homepage slice includes unrelated characters")
    for book, points in reader.catalog_titles():
        require(points, faces[f"Lucca Index {book}"], f"{book} catalog")
    letters = readings()
    required = reader.site_chars()
    require(required, set.union(*faces.values()), "site")
    kai = cmap(ROOT / "sources/fonts/kai.woff2")
    titles = cmap(ROOT / "sources/fonts/title.woff2")
    require(kai, faces["Lucca Lookup"], "dictionary")
    rare = faces["Lucca Rare"]
    body = kai | rare
    count = 0
    for _, work in reader.works():
        title, text = reader.repertoire(work)
        for token in reader.tokens(work):
            if token.get("py"):
                letters.update(token["py"])
        require(title, titles, f"{work['id']} title")
        for side in "st":
            require(text[side], body, f"{work['id']} {side}")
        count += 1
    # Dictionary placeholders are ideographs, checked in the site inventory.
    latin = "".join(c for c in letters if unicodedata.name(c, "").startswith(("LATIN ", "COMBINING ")))
    phonetics = reader.PINYIN + latin + unicodedata.normalize("NFD", latin)
    require(set(map(ord, phonetics)), faces["Lucca Pinyin"], "NFC/NFD pinyin")
    if site:
        indices, packs = reader.pack_plan(ROOT, kai)
        checked = set()
        for group, items in indices.items():
            index = json.loads((site / f"css/fonts/index/{group}.json").read_text())
            for key, roles in items.items():
                for role, name in roles.items():
                    hashed = stamp_assets.hashed_path(name, stamp_assets.digest((site / name).read_bytes()))
                    if index[key][role] != hashed:
                        raise ValueError(f"Stale font index: {key} {role}")
                    if hashed not in checked:
                        require(packs[name], cmap(site / hashed), name)
                        checked.add(hashed)
    print(f"font_slices: {len(required)} site characters, {len(rare)} rare fallbacks, "
          f"{count} works in both scripts, 0 uncovered")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--site", type=Path)
    try:
        check(parser.parse_args().site)
    except (ValueError, OSError, KeyError) as exc:
        sys.exit(f"font_slices: {exc}")
