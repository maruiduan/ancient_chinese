"""Build the two OFL subsets used by www. See www/shared/fonts/README.md."""
import argparse
import hashlib
import re
import unicodedata
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
WWW = ROOT / "www"
SHARED = WWW / "shared"
PAGES = [WWW / name for name in ("index.html", "pinyin-fluency/index.html",
         "pinyin/reflex/index.html", "astro/index.html", "history/index.html", "subjects/index.html",
         "phonics/index.html")]
PAGES.append(ROOT / "tools/pinyin/src/index.html")
SOURCES = {
    "title": "050080d9255a86808f2945bffac582b31ef32bc36411ce29563b4961670c66f9",
    "pinyin": "4361126189a2d0e0da66999352db58aaf1b4ca940faf8a8239d725f8303d890d",
}


def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def characters(role):
    if role == "title":
        html = PAGES[0].read_text(encoding="utf-8")
        labels = re.findall(r'<span data-en="([^"]+)" class="name">([^<]+)', html)
        if len(labels) != 7:
            raise ValueError("Expected seven bilingual module titles")
        return "Llucca" + "".join(en + zh for en, zh in labels)
    # Both the spelling keyboard and saved answers can contain decomposed tones.
    letters = "abcdefghijklmnopqrstuvwxyzāáǎàēéěèīíǐìōóǒòūúǔùüǖǘǚǜêńňǹḿ"
    pinyin = letters + letters.upper() + "ɑɡ '’·-0123456789"
    return pinyin + unicodedata.normalize("NFD", pinyin)


def build(role, path):
    from fontTools import subset
    from fontTools.ttLib import TTFont
    from fontTools.varLib.instancer import instantiateVariableFont

    if digest(path) != SOURCES[role]:
        raise ValueError(f"Unexpected source font: {path}")
    font = TTFont(path, recalcTimestamp=False)
    options = subset.Options()
    options.layout_features = ["*"]
    options.name_IDs = [0, 5, 13, 14]
    sub = subset.Subsetter(options)
    required = set(map(ord, characters(role)))
    sub.populate(unicodes=required)
    sub.subset(font)
    if role == "title":
        instantiateVariableFont(font, {"wght": 400}, inplace=True)
    family = "Lucca " + role.title()
    style = "Regular" if role == "title" else "Bold"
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
    source = css.read_text(encoding="utf-8")
    for role, name in names.items():
        source = re.sub(rf"fonts/{role}(?:\.[0-9a-f]{{12}})?\.woff2", "fonts/" + name, source)
    css.write_text(source, encoding="utf-8")
    for page in PAGES:
        text = page.read_text(encoding="utf-8")
        text = re.sub(r"/shared/print\.css(?:\?v=[0-9a-f]{12})?",
                      "/shared/print.css?v=" + digest(css)[:12], text)
        page.write_text(text, encoding="utf-8")
    # Retire only generated subsets after their replacements are referenced.
    for role, name in names.items():
        for old in (SHARED / "fonts").glob(f"{role}.{'[0-9a-f]' * 12}.woff2"):
            if old.name != name and old.name not in source:
                old.unlink()


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--stamp", action="store_true", help="only update the stylesheet version")
    parser.add_argument("fonts", nargs="*", type=Path, metavar="TTF")
    args = parser.parse_args()
    if len(args.fonts) != (0 if args.stamp else 2):
        parser.error("supply Noto Serif SC and Andika Bold TTFs, or --stamp")
    stamp({role: build(role, path) for role, path in zip(SOURCES, args.fonts)})
