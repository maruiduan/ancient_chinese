"""Build the OFL subsets used by www. See www/shared/fonts/README.md."""
import argparse
from collections import defaultdict
import hashlib
import re
import unicodedata
from html import unescape
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
WWW = ROOT / "www"
SHARED = WWW / "shared"
# The pinyin entry is generated from tools/pinyin/src/index.html.
PAGES = [WWW / "index.html", *sorted(WWW.glob("*/**/index.html")),
         ROOT / "tools/pinyin/src/index.html"]
PAGES.remove(WWW / "pinyin/index.html")
# Cached homepages from before the merge still reference these immutable URLs.
PREVIOUS_TITLE_EXTRAS = {
    "title-extra.9d2d820d9ac2.woff2",
    "title-extra.82de81d83caa.woff2",
    "title-extra.55fbdc23aaad.woff2",
    "title-extra.74a61a815136.woff2",
    "title-extra.643445f0a4b7.woff2",
    "title-extra.5d7e4f9c408f.woff2",
    "title-extra.abf82aa3e323.woff2",
    "title-extra.1bffddd68314.woff2",
    "title-extra.8560f6a54233.woff2",
    "title-extra.c1b5338a2670.woff2",
}
SOURCES = {
    "title": "050080d9255a86808f2945bffac582b31ef32bc36411ce29563b4961670c66f9",
    "pinyin": "4361126189a2d0e0da66999352db58aaf1b4ca940faf8a8239d725f8303d890d",
}


def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def characters(role):
    # The original common face is also used by cached learning pages.
    if role == "title":
        return " ACEHILMPRSTacdefghilmnorstuvy古启天学拼数文时河然科自英蒙语读长间馆"
    if role == "title-extra":
        html = PAGES[0].read_text(encoding="utf-8")
        titles = re.findall(r'<(?:h1|span) data-en="([^"]+)"[^>]*>([^<]+)', html)
        if not titles:
            raise ValueError("Missing bilingual directory titles")
        text = "".join(unescape(en + zh) for en, zh in titles)
        return "".join(sorted(set(text) - set(characters("title"))))
    # Pinyin choices and older saved answers can contain decomposed tones.
    letters = "abcdefghijklmnopqrstuvwxyzāáǎàēéěèīíǐìōóǒòūúǔùüǖǘǚǜêńňǹḿ"
    pinyin = letters + letters.upper() + "ɑɡ '’·-0123456789"
    return pinyin + unicodedata.normalize("NFD", pinyin)


def local_han_sheets(root):
    """Only credit supplements loaded after print.css, including shared life science fonts."""
    root = root.resolve()
    for page in root.glob("*/index.html"):
        links = page.read_text(encoding="utf-8").partition("/shared/print.css")[2]
        for href in re.findall(r'<link rel="stylesheet" href="((?:[\w.-]+/)*han\.css)">', links):
            sheet = (page.parent / href).resolve()
            if not sheet.is_relative_to(root):
                raise ValueError(f"Expected a local stylesheet: {href}")
            css = sheet.read_text(encoding="utf-8")
            faces = re.findall(r"url\((fonts/[\w-]+\.([a-f0-9]{12})\.woff2)\)", css)
            if len(faces) != 1:
                raise ValueError(f"Expected one hashed local fallback: {sheet}")
            name, stamp = faces[0]
            font = sheet.parent / name
            if digest(font)[:12] != stamp:
                raise ValueError(f"Stale www font hash: {font}")
            yield page, sheet, font


def local_han():
    """Some terms need glyphs outside the shared Noto Serif SC source."""
    from fontTools.ttLib import TTFont
    local = defaultdict(set)
    for page, _, path in local_han_sheets(WWW):
        with TTFont(path) as font:
            local[page.parent].update(map(chr, font.getBestCmap()))
    return local


def www_han(local=None):
    # Include dynamically constructed labels and canvas explanations.
    han = re.compile(r"[\u2e80-\u303f\u31c0-\u31ef\u3400-\u9fff\uf900-\ufaff\uff01-\uff60\U00020000-\U000323af]")
    chars = set()
    for path in WWW.rglob("*"):
        if path.suffix in (".html", ".js", ".json", ".svg"):
            used = set(han.findall(path.read_text(encoding="utf-8")))
            if local:
                used.difference_update(local.get(WWW / path.relative_to(WWW).parts[0], ()))
            chars.update(used)
    return chars


def build_han(path):
    # Stable Unicode buckets limit how many slices change with new lessons.
    groups = defaultdict(set)
    for char in www_han(local_han()):
        # The few characters outside the basic CJK block fit in one slice.
        group = ord(char) // 2048 if 0x4E00 <= ord(char) <= 0x9FFF else 0
        groups[group].add(char)
    faces = []
    names = set()
    for group, chars in sorted(groups.items()):
        name = build(f"han-{group:02x}", path, chars)
        names.add(name)
        start = max(0x4E00, group * 2048)
        unicode_range = (f"U+{start:X}-{(group+1)*2048-1:X}" if group else
                         "U+2E80-303F,U+31C0-31EF,U+3400-4DFF,U+F900-FAFF,U+FF01-FF60,U+20000-323AF")
        faces.append(f'@font-face{{font-family:"Lucca Han";src:url(fonts/{name}) format("woff2");'
                     f'font-weight:400;font-display:swap;unicode-range:{unicode_range}}}')
    css = SHARED / "print.css"
    marker = "/* Generated Chinese fallback slices. See scripts/build_www_fonts.py. */"
    prefix = css.read_text(encoding="utf-8").partition(marker)[0].rstrip()
    css.write_text(prefix + "\n\n" + marker + "\n" + "\n".join(faces) + "\n", encoding="utf-8")
    for old in (SHARED / "fonts").glob("han-??.????????????.woff2"):
        if old.name not in names:
            old.unlink()


def build(role, path, chars=None):
    from fontTools import subset
    from fontTools.ttLib import TTFont
    from fontTools.varLib.instancer import instantiateVariableFont

    source = "pinyin" if role == "pinyin" else "title"
    if digest(path) != SOURCES[source]:
        raise ValueError(f"Unexpected source font: {path}")
    font = TTFont(path, recalcTimestamp=False)
    options = subset.Options()
    options.layout_features = ["*"]
    options.name_IDs = [0, 5, 13, 14]
    sub = subset.Subsetter(options)
    required = set(map(ord, chars if chars is not None else characters(role)))
    sub.populate(unicodes=required)
    sub.subset(font)
    if source == "title":
        instantiateVariableFont(font, {"wght": 400}, inplace=True)
    family = "Lucca " + role.replace("-", " ").title()
    style = "Regular" if source == "title" else "Bold"
    ps_name = family.replace(" ", "") + "-" + style
    for key, value in {1: family, 2: style, 3: ps_name + "-subset", 4: family + " " + style,
                       6: ps_name, 16: family, 17: style}.items():
        font["name"].setName(value, key, 3, 1, 0x409)
    font.flavor = "woff2"
    folder = SHARED / "fonts"
    folder.mkdir(parents=True, exist_ok=True)
    temp = folder / (role + ".woff2")
    font.save(temp)
    check = TTFont(temp)
    missing = required.difference(check.getBestCmap())
    if missing or "fvar" in check:
        raise ValueError(f"{role}: expected static font, missing {sorted(missing)}")
    output = folder / f"{role}.{digest(temp)[:12]}.woff2"
    temp.replace(output)
    print(output.name, len(required), "codepoints,", output.stat().st_size, "bytes")
    return output.name


def stamp(names):
    css = SHARED / "print.css"
    home = PAGES[0]
    for role, name in names.items():
        target = home if role == "title-extra" else css
        source = target.read_text(encoding="utf-8")
        updated = re.sub(rf"fonts/{role}(?:\.[0-9a-f]{{12}})?\.woff2", "fonts/" + name, source)
        if "fonts/" + name not in updated:
            raise ValueError(f"Missing {role} font reference in {target}")
        if updated != source:
            target.write_text(updated, encoding="utf-8")
    version = digest(css)[:12]
    for page in PAGES:
        text = page.read_text(encoding="utf-8")
        updated = re.sub(r"/shared/print\.css(?:\?v=[0-9a-f]{12})?",
                         "/shared/print.css?v=" + version, text)
        if updated != text:
            page.write_text(updated, encoding="utf-8")
    # Retire only generated subsets after their replacements are referenced.
    source = css.read_text(encoding="utf-8") + home.read_text(encoding="utf-8")
    for role, name in names.items():
        for old in (SHARED / "fonts").glob(f"{role}.{'[0-9a-f]' * 12}.woff2"):
            if old.name != name and old.name not in PREVIOUS_TITLE_EXTRAS and old.name not in source:
                old.unlink()


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--stamp", action="store_true", help="only update the stylesheet version")
    parser.add_argument("fonts", nargs="*", type=Path, metavar="TTF")
    args = parser.parse_args()
    if len(args.fonts) != (0 if args.stamp else 2):
        parser.error("supply Noto Serif SC and Andika Bold TTFs, or --stamp")
    names = {role: build(role, path) for role, path in zip(SOURCES, args.fonts)}
    if not args.stamp:
        names["title-extra"] = build("title-extra", args.fonts[0])
        build_han(args.fonts[0])
    stamp(names)
