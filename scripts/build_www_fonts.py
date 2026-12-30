"""Build the OFL subsets used by www. See www/shared/fonts/README.md."""
import argparse
import hashlib
import re
import unicodedata
from html import unescape
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
WWW = ROOT / "www"
SHARED = WWW / "shared"
PAGES = [WWW / name for name in ("index.html", "pinyin-fluency/index.html", "pinyin/reflex/index.html",
         "astro/index.html", "astrophysics/index.html", "history/index.html", "subjects/index.html",
         "cs/index.html", "phonics/index.html", "math/index.html", "music/index.html",
         "geometry/index.html", "biology/index.html", "civics/index.html", "hanzi/index.html",
         "engineering/index.html", "body/index.html", "earth/index.html")]
PAGES.append(ROOT / "tools/pinyin/src/index.html")
# Cached homepages from before the merge still reference these immutable URLs.
PREVIOUS_TITLE_EXTRAS = {
    "title-extra.55fbdc23aaad.woff2",
    "title-extra.74a61a815136.woff2",
    "title-extra.643445f0a4b7.woff2",
    "title-extra.5d7e4f9c408f.woff2",
    "title-extra.abf82aa3e323.woff2",
    "title-extra.1bffddd68314.woff2",
    "title-extra.8560f6a54233.woff2",
    "title-extra.82de81d83caa.woff2",
}
SOURCES = {
    "title": "050080d9255a86808f2945bffac582b31ef32bc36411ce29563b4961670c66f9",
    "pinyin": "4361126189a2d0e0da66999352db58aaf1b4ca940faf8a8239d725f8303d890d",
}


def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def characters(role):
    if role in ("title", "title-extra"):
        html = PAGES[0].read_text(encoding="utf-8")
        labels = re.findall(r'<span data-en="([^"]+)" class="name( (?:extra|lab)-title)?">([^<]+)', html)
        if len(labels) != 18:
            raise ValueError("Expected eighteen bilingual module titles")
        # Keep new hall glyphs in the homepage-only subset to preserve the shared CSS hash.
        shared = "Llucca" + "".join(en + zh for en, extra_title, zh in labels if not extra_title)
        if role == "title":
            return shared
        extra = "".join(unescape(en) + zh for en, extra_title, zh in labels if extra_title)
        return "".join(sorted(set(extra) - set(shared)))
    # Both the spelling keyboard and saved answers can contain decomposed tones.
    letters = "abcdefghijklmnopqrstuvwxyzāáǎàēéěèīíǐìōóǒòūúǔùüǖǘǚǜêńňǹḿ"
    pinyin = letters + letters.upper() + "ɑɡ '’·-0123456789"
    return pinyin + unicodedata.normalize("NFD", pinyin)


def build(role, path):
    from fontTools import subset
    from fontTools.ttLib import TTFont
    from fontTools.varLib.instancer import instantiateVariableFont

    source = "title" if role == "title-extra" else role
    if digest(path) != SOURCES[source]:
        raise ValueError(f"Unexpected source font: {path}")
    font = TTFont(path, recalcTimestamp=False)
    options = subset.Options()
    options.layout_features = ["*"]
    options.name_IDs = [0, 5, 13, 14]
    sub = subset.Subsetter(options)
    required = set(map(ord, characters(role)))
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
    stamp(names)
