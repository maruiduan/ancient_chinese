"""Incrementally publish a validated site to OSS, retaining old immutable assets."""
from __future__ import annotations

import argparse
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timezone
import hashlib
import json
from pathlib import Path
import re
import tempfile
import urllib.error
import uuid

import oss_headers
from put_oss_object import bucket_origin, put_object, uploaded_asset_matches
from stage_site import validate
import verify_live

ENTRY_POINTS = ("index.html", "version.json")
MANIFEST = ".deploy/manifest.json"
PENDING = ".deploy/pending.json"
WORKERS = 32


def tree_files(site: Path, prefix: str = "") -> dict[str, Path]:
    return {prefix + path.relative_to(site).as_posix(): path
            for path in site.rglob("*") if path.is_file()}


def fingerprint(bucket: str, key: str, path: Path) -> dict[str, str]:
    # A change to cache policy or CSP also requires a PUT, even for identical bytes.
    metadata = (*oss_headers.object_metadata(key), oss_headers.persistent_header_value(bucket, key))
    with path.open("rb") as stream:
        digest = hashlib.file_digest(stream, "sha256").hexdigest()
    return {"sha256": digest, "headers": hashlib.sha256(json.dumps(metadata).encode()).hexdigest()}


def read_state(origin: str, key: str, opener) -> dict | None:
    try:
        data = verify_live.public_bytes(origin, key, opener=opener)
    except urllib.error.HTTPError as exc:
        if exc.code == 404:
            return None
        raise
    state = json.loads(data)
    if not isinstance(state, dict):
        raise ValueError(f"Invalid OSS deployment state: {key}")
    return state


def previous_release(origin: str, opener) -> tuple[str | None, dict, set[str] | None]:
    manifest = read_state(origin, MANIFEST, opener)
    if manifest is None:
        print("No OSS manifest found, uploading the full audited tree.")
        return None, {}, None
    if not manifest.get("id") or not isinstance(manifest["id"], str) or not isinstance(manifest.get("files"), dict):
        raise ValueError("Invalid OSS deployment manifest")

    # An interrupted upload can leave new bytes under a mutable key. Even a
    # revert to the last successful digest must overwrite those bytes again.
    pending = read_state(origin, PENDING, opener)
    # An empty key list still marks an interrupted release with only new assets.
    dirty = None
    if pending is not None:
        keys = pending.get("keys")
        if (not isinstance(pending.get("base"), str) or not isinstance(keys, list)
                or not all(isinstance(key, str) for key in keys)):
            raise ValueError("Invalid OSS pending upload record")
        if pending["base"] == manifest["id"]:
            dirty = set(keys)
            print(f"Recovering {len(dirty)} keys from an interrupted upload.")
    return manifest["id"], manifest["files"], dirty


def publish_files(files: dict[str, Path], bucket: str, *, partial: bool = False,
                  release_sha: str | None = None, workers: int = WORKERS,
                  uploader=put_object, opener=None) -> set[str]:
    """Publish bucket-relative keys. Standalone subtrees share the bucket manifest."""
    if any(key.startswith(".deploy/") for key in files):
        raise ValueError("The .deploy/ prefix is reserved for deployment state")
    if release_sha and "version.json" in files:
        raise ValueError("The unified version.json is generated after public verification")
    origin = bucket_origin(bucket)
    current = {key: fingerprint(bucket, key, path) for key, path in files.items()}
    base, previous, pending = previous_release(origin, opener)
    dirty = pending or set()
    changed = {key for key, value in current.items() if key in dirty or previous.get(key) != value}
    if partial:
        # A standalone reader or pinyin publish must not forget other modules.
        current.update({k: v for k, v in previous.items() if k not in files and k not in dirty})
    print(f"OSS {bucket}: {len(changed)} changed, {len(files) - len(changed)} unchanged.", flush=True)

    def put_json(key, value):
        body = (json.dumps(value, sort_keys=True, separators=(",", ":")) + "\n").encode()
        with tempfile.TemporaryDirectory() as tmp:
            path = Path(tmp) / Path(key).name
            path.write_bytes(body)
            uploader(path, f"oss://{bucket}/{key}")
        return hashlib.sha256(body).hexdigest()

    if base and changed:
        # Keep the last successful manifest intact. Its new ID will retire this
        # marker without a DELETE. Carry forward dirty keys across repeated failures.
        put_json(PENDING, {"base": base, "keys": sorted(dirty | (changed & previous.keys()))})

    def upload(key):
        uploader(files[key], f"oss://{bucket}/{key}")

    def upload_asset(key):
        # Always repair potentially overwritten keys, even on a revert.
        if (pending is not None and key not in previous
                and uploaded_asset_matches(files[key], bucket, key, opener)):
            return key
        upload(key)

    def check(key):
        verify_live.verify_file(origin, key, current[key]["sha256"], opener=opener)

    def publish_page(key):
        if key in changed:
            upload(key)
        check(key)

    entries = [tuple(prefix + name for name in ENTRY_POINTS if prefix + name in files)
               for prefix in ("guwen/", "")]
    last = {key for group in entries for key in group}
    pages = {key for key in changed if key.lower().endswith(".html")} - last
    if "pinyin/index.html" in files:
        pages.add("pinyin/index.html")

    with ThreadPoolExecutor(max_workers=workers) as pool:
        # Every asset PUT includes Content-MD5. Wait for all of them before any
        # HTML, then verify nested lessons before exposing their parent pages.
        assets = sorted(changed - pages - last)
        reused = 0
        for count, skipped in enumerate(pool.map(upload_asset, assets), 1):
            if skipped is not None:
                changed.remove(skipped)
                reused += 1
            if count % 1000 == 0 or count == len(assets):
                print(f"Processed {count}/{len(assets)} assets ({reused} reused).", flush=True)
        for depth in sorted({key.count("/") for key in pages}, reverse=True):
            list(pool.map(publish_page, sorted(key for key in pages if key.count("/") == depth)))
        # Keep the reader index/version pair together, then the directory last.
        for group in entries:
            for key in group:
                if key in changed:
                    upload(key)
            list(pool.map(check, group))

    print(f"Verified {len(pages) + len(last)} public pages and entry points.")
    if base and pending is None and current == previous:
        # A standalone reader upload can update guwen/version.json without
        # advancing the unified stamp. Only skip a genuinely complete rerun.
        if not release_sha or (read_state(origin, "version.json", opener) or {}).get("sha") == release_sha:
            return changed
    if release_sha:
        now = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
        digest = put_json("version.json", {"sha": release_sha, "published_at": now})
        verify_live.verify_file(origin, "version.json", digest, opener=opener)
    put_json(MANIFEST, {"id": uuid.uuid4().hex, "files": current})
    return changed


def publish(site: Path, destination: str, *, uploader=put_object, opener=None,
            workers: int = WORKERS) -> set[str]:
    """Publish the standalone reader or its guwen/ prefix."""
    validate(site)
    bucket, _, folder = destination.rstrip("/").removeprefix("oss://").partition("/")
    files = tree_files(site, folder + "/" if folder else "")
    return publish_files(files, bucket, partial=bool(folder), workers=workers,
                         uploader=uploader, opener=opener)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("site", type=Path)
    parser.add_argument("destination")
    args = parser.parse_args()
    if not re.fullmatch(r"oss://[a-z0-9][a-z0-9-]+(?:/guwen)?/?", args.destination):
        parser.error("destination must be an OSS bucket URL or its guwen/ prefix")
    if args.destination.rstrip("/") == f"oss://{oss_headers.WWW_BUCKET}":
        parser.error("use the guwen/ prefix for the reader on lucca-www")
    publish(args.site.resolve(), args.destination)
