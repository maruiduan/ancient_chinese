"""Build and validate a deployment directory without modifying the checkout."""
from __future__ import annotations

import argparse
import json
import os
import re
import shutil
import subprocess
import tempfile
import time
from pathlib import Path

import bundle_reader
import english_lessons
import split_reader_data
import stamp_assets

ROOT = Path(__file__).resolve().parents[1]


def validate(root: Path) -> None:
    asset_js = (root / "js/asset-urls.js").read_text(encoding="utf-8")
    urls = json.loads(asset_js.split("window.ASSET_URLS = ", 1)[1].split(";\n", 1)[0])
    build = json.loads((root / "version.json").read_text())["build"]
    index = (root / "index.html").read_text(encoding="utf-8")
    if f'data-build="{build}"' not in index or f'window.SITE_BUILD = "{build}";' not in asset_js:
        raise ValueError("Build identifiers disagree")
    for relative, expected in split_reader_data.files(root):
        if relative not in urls or (root / relative).read_bytes() != expected:
            raise ValueError(f"Missing or stale reader data: {relative}")
    for key in list(urls):
        if key.startswith(stamp_assets.FONT_INDEX):
            urls.update(stamp_assets.index_fonts(json.loads((root / key).read_bytes())))
    if len(set(urls.values())) + 1 > 10000:
        raise ValueError("Release exceeds previous_release.cjs resource limit")
    for canonical, hashed in urls.items():
        original, asset = root / canonical, root / hashed
        if not asset.is_file() or asset.read_bytes() != original.read_bytes():
            raise ValueError(f"Missing or stale hashed asset: {hashed}")
    for path in root.rglob("*"):
        if path.is_file() and stamp_assets.HASHED_NAME.match(path.name):
            if stamp_assets.HASHED_NAME.match(path.name)["digest"] != stamp_assets.digest(path.read_bytes()):
                raise ValueError(f"Incorrect content hash: {path}")
    for ref in re.findall(r'(?:src|href)="([^"#]+)"', index):
        if ref == "/":  # Link back to the main directory, outside the reader.
            continue
        if not re.match(r"(?:https?:|//)", ref) and not (root / ref).is_file():
            raise ValueError(f"Missing entry asset: {ref}")
    for catalog_name in ("catalog", "renjian", "zztj", "shiji", "daode", "lunyu"):
        catalog = json.loads((root / "data" / f"{catalog_name}.json").read_text())
        for volume in catalog["volumes"]:
            for article in volume["articles"]:
                if not (root / "data/articles" / f"{article['id']}.json").is_file():
                    raise ValueError(f"Missing article: {article['id']}")
    manifest = json.loads((root / "audio/manifest.json").read_text())
    for value in manifest.values():
        if not re.fullmatch(r"[a-z]+[1-5]", value) or not (root / "audio" / f"{value}.ogg").is_file():
            raise ValueError(f"Missing manifest recording: {value}")


def active_hashes(previous: Path) -> tuple[str | None, dict[str, bytes]]:
    """Only retain the previous release's active map, never its older backlog."""
    if not (previous / "version.json").is_file():
        return None, {}
    build = json.loads((previous / "version.json").read_text())["build"]
    mapping = (previous / "js/asset-urls.js").read_text(encoding="utf-8")
    urls = json.loads(mapping.split("window.ASSET_URLS = ", 1)[1].split(";\n", 1)[0])
    index = (previous / "index.html").read_text(encoding="utf-8")
    entry_refs = set(re.findall(r'(?:src|href)="([^"#]+)"', index))
    refs = set(urls.values()) | (entry_refs - {"/"})
    assets = {}
    canonical_by_ref = {value: key for key, value in urls.items()}
    while refs:
        rel = refs.pop()
        path = previous / rel
        if Path(rel).is_absolute() or ".." in Path(rel).parts or path.is_symlink():
            raise ValueError(f"Unsafe previous asset: {rel}")
        match = stamp_assets.HASHED_NAME.match(path.name)
        if not match:
            continue
        if path.is_file():
            data = path.read_bytes()
        else:
            # Some historical checkouts omitted a hashed manifest. Recover only
            # from its real canonical bytes and verify the requested digest.
            canonical = canonical_by_ref.get(rel)
            if canonical is None or Path(canonical).is_absolute() or ".." in Path(canonical).parts:
                raise ValueError(f"Previous asset cannot be recovered: {rel}")
            original = previous / canonical
            # The checkout's historical map predates tracking hashed fonts.
            # Keep its exact original bytes outside the published font tree.
            if previous == ROOT and build == "89ce83859183" and canonical.startswith("css/fonts/xcz/"):
                original = ROOT / "sources/fonts/89ce83859183" / original.name
            data = original.read_bytes()
        if stamp_assets.digest(data) != match["digest"]:
            raise ValueError(f"Previous asset hash disagrees: {rel}")
        assets[rel] = data
        if rel.startswith(stamp_assets.FONT_INDEX):
            nested = stamp_assets.index_fonts(json.loads(data))
            canonical_by_ref.update({value: key for key, value in nested.items()})
            refs.update(set(nested.values()) - assets.keys())
            if len(refs) + len(assets) > 10000:
                raise ValueError("Unexpected previous release size")
    return build, assets


def previous_public_site(url: str, site: Path) -> Path:
    """A concurrent publish can change the public index/version during a read."""
    previous = site.parent / "previous"
    for attempt in range(4):
        try:
            subprocess.run(["node", ROOT / "scripts/previous_release.cjs", url, previous, site], check=True)
            # The downloader leaves no directory only for a first deployment.
            return previous if previous.is_dir() else ROOT
        except subprocess.CalledProcessError:
            if attempt == 3:
                raise
            time.sleep(2 ** (attempt + 1))


def stage(output: Path, previous_site: Path | None = None, *, previous_url: str | None = None) -> None:
    output = output.resolve()
    if output.exists():
        raise ValueError(f"Output already exists; choose a new directory: {output}")
    output.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(prefix=".site-stage-", dir=output.parent) as temp:
        site = Path(temp) / "site"
        site.mkdir()
        for name in ("index.html", "favicon.svg", "favicon.ico", "og.png", ".nojekyll", "stats.html", "robots.txt", "sitemap.xml"):
            source = ROOT / name
            if source.is_file():
                shutil.copy2(source, site / name)
        for name in ("css", "js", "data", "audio"):
            ignore = shutil.ignore_patterns("reader") if name == "js" else None
            shutil.copytree(ROOT / name, site / name, ignore=ignore)
        (site / "js/app.js").write_text(bundle_reader.bundle(ROOT / "js"), encoding="utf-8")
        split_reader_data.generate(site)
        if (ROOT / "sources/fonts").is_dir():
            import reader_fonts
            cache = os.environ.get("LUCCA_FONT_CACHE")
            reader_fonts.generate(site, ROOT / "sources/fonts", Path(cache) if cache else None)
        if stamp_assets.main([str(site)]) != 0:
            raise ValueError("Asset stamping failed")
        if previous_url:
            previous_site = previous_public_site(previous_url, site)
        previous_build, previous_assets = active_hashes(previous_site or ROOT)
        for rel, data in previous_assets.items():
            target = site / rel
            if target.exists():
                if target.read_bytes() != data:
                    raise ValueError(f"Content-hash collision: {rel}")
                continue
            target.parent.mkdir(parents=True, exist_ok=True)
            target.write_bytes(data)
        (site / "compatibility.json").write_text(json.dumps({
            "previous_build": previous_build, "previous_releases_retained": 1 if previous_build else 0,
            "files": sorted(previous_assets),
        }, indent=2) + "\n", encoding="utf-8")
        validate(site)
        site.rename(output)
    print(f"Validated site: {output}")


def stage_unified(output: Path, previous_site: Path | None = None, *, previous_url: str | None = None) -> None:
    """Stage the same one-origin tree for local previews, Chrome and OSS."""
    import publish_homepage
    import publish_pinyin

    output = output.resolve()
    if output.exists() or output.is_relative_to(ROOT / "www"):
        raise ValueError(f"Choose a new directory outside www: {output}")
    output.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(prefix=".lucca-stage-", dir=output.parent) as temp:
        site = Path(temp) / "site"
        shutil.copytree(ROOT / "www", site, ignore=shutil.ignore_patterns(".*"))
        for slug in english_lessons.SPEECH_LESSONS:
            lesson = site / "en" / slug / "data.js"
            lesson.write_bytes(english_lessons.asset_bytes(lesson))
        publish_homepage.validate(site)
        publish_pinyin.validate(site / "pinyin")
        if previous_site and (previous_site / "guwen").is_dir():
            previous_site = previous_site / "guwen"
        # Python annotation sources are already compiled into data/articles.
        stage(site / "guwen", previous_site, previous_url=previous_url)
        site.rename(output)
    print(f"Validated unified site: {output}")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("output", type=Path)
    parser.add_argument("--unified", action="store_true", help="stage lucca.top with the reader under guwen/")
    previous = parser.add_mutually_exclusive_group()
    previous.add_argument("--previous-site", type=Path, help="previous successful public OSS artifact; retain its active hashes")
    previous.add_argument("--previous-url", help="public reader URL; download only previous hashes absent from this build")
    args = parser.parse_args()
    (stage_unified if args.unified else stage)(args.output, args.previous_site, previous_url=args.previous_url)
