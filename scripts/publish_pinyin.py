#!/usr/bin/env python3
"""Incrementally publish www/pinyin and its shared assets to lucca-www."""
from __future__ import annotations

import sys
from pathlib import Path

import deploy_oss
import oss_headers
from publish_shared import shared_names
from put_oss_object import put_object

PREFIX = 'pinyin/'
ENTRY = 'index.html'


def files(root: Path) -> list[Path]:
    found = sorted(p for p in root.rglob('*') if p.is_file() and not p.name.startswith('.'))
    if not any(p.relative_to(root).as_posix() == ENTRY for p in found):
        raise ValueError('www/pinyin/index.html is missing')
    return sorted(found, key=lambda p: (p.relative_to(root).as_posix() == ENTRY, p.relative_to(root).as_posix()))


def validate(root: Path) -> list[Path]:
    paths = files(root)
    page = (root / ENTRY).read_text(encoding='utf-8')
    names = {p.relative_to(root).as_posix() for p in paths}
    for ref in __import__('re').findall(r'(?:src|href)="([^":#?]+)"', page):
        if ref.startswith('/') or ref.startswith('http'):
            continue
        if ref not in names:
            raise ValueError('index.html references a missing file: ' + ref)
    if 'href="/"' not in page:
        raise ValueError('pinyin page must link back to the site directory')
    if '/shared/mc-sprites.js' in page and not (root.parent / 'shared/mc-sprites.js').is_file():
        raise ValueError('www/shared/mc-sprites.js is missing')
    return paths


def publish(root: Path, uploader=put_object, opener=None) -> int:
    paths = validate(root)
    objects = {PREFIX + path.relative_to(root).as_posix(): path for path in paths}
    www = root.parent
    if (www / 'shared' / 'mc-sprites.js').is_file() and (www / 'index.html').is_file():
        objects.update({name: www / name for name in shared_names(www)})
    changed = deploy_oss.publish_files(objects, oss_headers.WWW_BUCKET, partial=True,
                                       uploader=uploader, opener=opener)
    return sum(key.startswith(PREFIX) for key in changed)


def main() -> int:
    try:
        publish(Path(sys.argv[1]) if len(sys.argv) > 1 else Path('www/pinyin'))
    except (OSError, ValueError, RuntimeError) as exc:
        print('Pinyin publication failed: ' + str(exc), file=sys.stderr)
        return 1
    return 0


if __name__ == '__main__':
    raise SystemExit(main())
