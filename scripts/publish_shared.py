#!/usr/bin/env python3
"""Upload www/shared assets used by 拼音闯关 and 龙语群岛."""
from __future__ import annotations

from pathlib import Path

import deploy_oss
import oss_headers
from put_oss_object import put_object

REQUIRED = (
    'shared/disciplines.js',
    'shared/physics/cannon-es.js',
    'shared/three/addons/controls/OrbitControls.js',
    'shared/mc-sprites.js',
    'shared/pinyin-audio.js',
    'shared/pinyin-rules.js',
    'shared/three/three.module.js',
    'shared/three-loader.js',
    'shared/three/addons/loaders/GLTFLoader.js',
    'shared/three/addons/libs/meshopt_decoder.module.js',
    'shared/print.css',
    'shared/voice.css',
    'shared/voice.js',
    'shared/guides.js',
)


def shared_names(root: Path) -> list[str]:
    shared = root / 'shared'
    if not shared.is_dir():
        raise ValueError('www/shared is missing')
    names = sorted(
        p.relative_to(root).as_posix()
        for p in shared.rglob('*')
        if p.is_file() and not p.name.startswith('.')
    )
    missing = [n for n in REQUIRED if n not in names]
    if missing:
        raise ValueError('shared assets missing: ' + ', '.join(missing))
    return names


def publish_shared(root: Path, uploader=put_object, opener=None) -> list[str]:
    names = shared_names(root)
    deploy_oss.publish_files({name: root / name for name in names}, oss_headers.WWW_BUCKET,
                             partial=True, uploader=uploader, opener=opener)
    return names
