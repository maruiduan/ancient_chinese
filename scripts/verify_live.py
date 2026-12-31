"""Verify the audited bytes on the public site; never send credentials."""
from __future__ import annotations

import argparse
import hashlib
import json
import re
import time
import urllib.error
import urllib.parse
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

HASHED = re.compile(r"\.[0-9a-f]{12}\.[A-Za-z0-9]+$")


RETRY_ATTEMPTS = 5


def fetch_with_retry(request, attempts=RETRY_ATTEMPTS, sleep=time.sleep, opener=None):
    """Fetch one URL, retrying transient failures (5xx, 429, network) with backoff."""
    opener = opener or urllib.request.urlopen
    for attempt in range(attempts):
        try:
            with opener(request, timeout=20) as response:
                return response.read()
        except urllib.error.HTTPError as exc:
            if (exc.code < 500 and exc.code != 429) or attempt == attempts - 1:
                raise
        except (urllib.error.URLError, TimeoutError, ConnectionError):
            if attempt == attempts - 1:
                raise
        sleep(2 ** attempt)


def public_bytes(base: str, relative: str, *, opener=None) -> bytes:
    if urllib.parse.urlparse(base).scheme != "https":
        raise ValueError("Public verification requires HTTPS")
    url = base.rstrip("/") + "/" + urllib.parse.quote(relative)
    request = urllib.request.Request(f"{url}?release-check={time.time_ns()}",
                                     headers={"Cache-Control": "no-cache"})
    return fetch_with_retry(request, opener=opener)


def verify_file(base: str, relative: str, expected_sha256: str, *, opener=None, read=None) -> None:
    try:
        body = read(relative) if read else public_bytes(base, relative, opener=opener)
    except OSError as exc:
        raise ValueError("Cannot read live asset " + relative + ": " + str(exc)) from exc
    if hashlib.sha256(body).hexdigest() != expected_sha256:
        raise ValueError("Live bytes disagree with audited artifact: " + relative)


def verify(site: Path, base: str, read=None) -> dict:
    """Full reader audit for manual use. Deployments call verify_file on selected keys."""
    version = json.loads((site / "version.json").read_text())
    base = base.rstrip("/") + "/"
    paths = {"index.html", "version.json", "js/asset-urls.js"}
    for path in site.rglob("*"):
        if path.is_file() and HASHED.search(path.name):
            paths.add(path.relative_to(site).as_posix())
    for relative in ("compatibility.json", "audio/manifest.json", "audio/pu4.ogg", "stats.html", "robots.txt", "sitemap.xml"):
        if (site / relative).is_file():
            paths.add(relative)

    def check(relative):
        expected = hashlib.sha256((site / relative).read_bytes()).hexdigest()
        verify_file(base, relative, expected, read=read)
    with ThreadPoolExecutor(max_workers=8) as pool:
        list(pool.map(check, sorted(paths)))
    result = {"build": version["build"], "verified_public_files": len(paths), "base": base}
    compatibility = site / "compatibility.json"
    if compatibility.exists():
        result["previous_build"] = json.loads(compatibility.read_text())["previous_build"]
    print(json.dumps(result, sort_keys=True))
    return result


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("site", type=Path)
    parser.add_argument("base")
    args = parser.parse_args()
    for attempt in range(3):
        try:
            verify(args.site, args.base)
            break
        except Exception:
            if attempt == 2:
                raise
            time.sleep(5)
