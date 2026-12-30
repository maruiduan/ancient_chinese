"""Shared reader inventories and offline, article-sized WOFF2 packing."""
from __future__ import annotations

import io
import json
import os
import re
import string
import unicodedata
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

from fontTools import subset
from fontTools.ttLib import TTFont, woff2

ROOT = Path(__file__).resolve().parents[1]
HASHED = re.compile(r"\.[0-9a-f]{12}\.json$")
# Two source-specific, independently collated glyphs. Preserve the source text.
# See css/fonts/licenses/README.md for the passages and editions.
PRIVATE = {0xE0FA: ord("觡"), 0xE843: ord("龹")}
TONES = "āáǎàēéěèīíǐìōóǒòūúǔùüǖǘǚǜɑɡêńňǹḿŋ"
PINYIN = string.ascii_letters + " '’·-" + TONES + TONES.upper()
PINYIN += unicodedata.normalize("NFD", PINYIN) + "u\u0308\u030c"


def source_files(root):
    yield from sorted(p for p in (root / "data").rglob("*.json") if not HASHED.search(p.name))
    yield from sorted((root / "js/reader").glob("*.js"))
    yield from (root / "js/app.js", root / "js/account.js", root / "index.html")


def site_chars(root=ROOT):
    chars = set()
    css = (root / "css/app.css").read_text()
    for value in re.findall(r'content:\s*"([^"]*)"', css):
        chars.update(value)
    for path in source_files(root):
        text = path.read_text(encoding="utf-8")
        chars.update(text)
        if path.suffix == ".json" and r"\u" in text:
            # Include escaped astral and BMP text, not just the literal JSON.
            chars.update(json.dumps(json.loads(text), ensure_ascii=False))
    return {ord(c) for c in chars if c not in "\r\n\t"}


def homepage(root=ROOT):
    books = json.loads((root / "data/books.json").read_text())
    return set(map(ord, books["title"] + "".join(b["title"] for b in books["books"])))


def catalog_titles(root=ROOT):
    """One face per book covers its index, volume headings and resume links."""
    data = root / "data"
    for book in ("catalog", "zztj", "shiji", "daode", "lunyu", "renjian"):
        index = json.loads((data / f"{book}.json").read_text())
        labels = [index["title"]]
        for volume in index["volumes"]:
            labels.append(volume["title"])
            if book == "catalog":
                labels.append(" · " + volume["subtitle"])
            labels.extend(item["title"] for item in volume["articles"])
            labels.extend(item["title"] for item in volume.get("entries", []))
        yield book, set(map(ord, "".join(labels)))
    for kind, name in (("tang", "tang"), ("ci", "songci"), ("ke", "ke")):
        index = json.loads((data / f"{name}.json").read_text())
        labels = list(index["title"].values())
        for piece in index["pieces"]:
            labels.extend(piece["title"].values())
            labels.extend(piece["author"].values())
        yield kind, set(map(ord, "".join(labels)))


def works(root=ROOT):
    data = root / "data"
    for path in sorted((data / "articles").glob("*.json")):
        if not HASHED.search(path.name):
            article = json.loads(path.read_text())
            key = article["id"]
            yield key[:2] if re.fullmatch("s[0-9]{3}", key) else key.split("-")[0], article
    for kind, name in (("tang", "tang"), ("ci", "songci"), ("ke", "ke")):
        for piece in json.loads((data / f"{name}.json").read_text())["pieces"]:
            key = piece["id"]
            yield key[:2] if re.fullmatch("[tc][0-9]{3}", key) else kind, piece


def tokens(work):
    lines = work.get("lines") or (s for para in work["paragraphs"] for s in para["sentences"])
    for line in lines:
        yield from line["tokens"]


def repertoire(work):
    original_tokens = list(tokens(work))
    titles = set(map(ord, "".join(work["title"].values())))
    chars = {}
    for side in "st":
        original = "".join(tok.get(side) or tok["t"] for tok in original_tokens)
        for table in work.get("biao", []):
            rows = table["rows"]
            original += "".join(c.get("x", "") for row in rows.get(side, rows["s"]) for c in row)
        # Include title characters for tap-to-look-up on the heading.
        chars[side] = {ord(c) for c in original if c not in "\r\n\t"} | titles
    return titles, chars


def subset_font(font, points):
    options = subset.Options(layout_features=["*"], name_IDs=[0, 1, 2, 3, 4, 5, 6, 8, 9, 11, 12, 13, 14, 16, 17],
                             name_languages=["*"], ignore_missing_unicodes=False, bidi_closure=False)
    cutter = subset.Subsetter(options=options)
    cutter.populate(unicodes=points)
    cutter.subset(font)
    font.flavor = "woff2"


def sfnt(path):
    """Decompress once before sharing read-only sources with the packing workers."""
    font = TTFont(path, recalcTimestamp=False)
    points = set(font.getBestCmap())
    font.flavor = font.flavorData = None
    dest = io.BytesIO()
    font.save(dest)
    return dest.getvalue(), points


def pack_plan(root, available):
    """One entry per work. Neighbouring short headings share one small title font."""
    indices, packs = {}, {}
    for group, work in works(root):
        key = work["id"]
        titles, chars = repertoire(work)
        items = indices.setdefault(group, {})
        if not re.fullmatch("[a-z0-9-]+", key) or key in items:
            raise ValueError(f"Invalid or duplicate font key {key}")
        title = f"css/fonts/title/{group}-{len(items) // 6}.woff2"
        packs.setdefault(title, set()).update(titles)
        entry = {"title": title}
        for side in "st":
            points = chars[side] & available
            name = f"css/fonts/kai/{key}-{side}.woff2"
            if side == "t" and points == packs[entry["s"]]:
                name = entry["s"]
            packs[name] = points
            entry[side] = name
        items[key] = entry
    return indices, packs


def init_worker(sources):
    global _sources
    _sources = sources
    # FontTools' WOFF2 writer uses Brotli's default quality 11 with no quality
    # option. Limit this override to the disposable packing worker processes.
    import brotli
    from functools import partial
    from types import SimpleNamespace
    woff2.brotli = SimpleNamespace(compress=partial(brotli.compress, quality=5), decompress=brotli.decompress, MODE_FONT=brotli.MODE_FONT)


def pack(job):
    path, points = job
    font = TTFont(io.BytesIO(_sources[path.parent.name]), recalcTimestamp=False)
    subset_font(font, points)
    # Null transforms are standard WOFF2. Avoid outlining every glyph again
    # for thousands of slices. The input has already been through FontTools.
    font.flavorData = woff2.WOFF2FlavorData(transformedTables=set())
    font.save(path)
    if set(TTFont(path).getBestCmap()) != points:
        raise ValueError(f"Packed cmap disagrees with requested glyphs: {path}")
    return path.stat().st_size


def generate(root, sources):
    """Only write to a staging directory. No upstream fonts or downloads needed."""
    kai, available = sfnt(sources / "kai.woff2")
    title, _ = sfnt(sources / "title.woff2")
    indices, packs = pack_plan(root, available)
    for directory in ("kai", "title", "index"):
        (root / "css/fonts" / directory).mkdir(parents=True, exist_ok=True)
    jobs = [(root / name, points) for name, points in sorted(packs.items())]
    with ProcessPoolExecutor(max_workers=min(os.cpu_count() or 1, 6), initializer=init_worker,
                             initargs=({"kai": kai, "title": title},)) as pool:
        total = sum(pool.map(pack, jobs, chunksize=8))
    for group, items in indices.items():
        (root / f"css/fonts/index/{group}.json").write_text(json.dumps(items, separators=(",", ":")))
    print(f"Packed {len(jobs)} reading fonts ({total:,} bytes) in {len(indices)} indexes")
