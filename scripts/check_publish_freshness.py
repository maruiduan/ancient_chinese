"""Prevent an older audited release from rolling back the unified site."""
import json
import os
from pathlib import Path
import re
import subprocess
import sys
import time
import urllib.error
import urllib.request

from verify_live import fetch_with_retry

VERSION = 'https://lucca-www.oss-cn-hongkong.aliyuncs.com/guwen/version.json'


def commit_sha(value):
    if not isinstance(value, str) or not re.fullmatch(r'[0-9a-f]{40}', value):
        raise ValueError('Expected a full commit SHA')
    return value


def deployed_sha():
    request = urllib.request.Request(
        f'{VERSION}?release-check={time.time_ns()}', headers={'Cache-Control': 'no-cache'},
    )
    try:
        version = json.loads(fetch_with_retry(request))
    except urllib.error.HTTPError as exc:
        if exc.code == 404:  # First deployment.
            return None
        raise
    if not isinstance(version, dict) or not isinstance(version.get('build'), str) or not version['build']:
        raise ValueError('Invalid live reader version')
    # Releases predating this guard have only a content-based build ID.
    return commit_sha(version['sha']) if 'sha' in version else None


def main(version_path: Path):
    try:
        sha = commit_sha(json.loads(version_path.read_text())['sha'])
        if sha != os.environ['GITHUB_SHA']:
            raise ValueError('Audited reader SHA does not match the workflow commit')
        live = deployed_sha()
        deploy = True
        if live and live != sha:
            base = subprocess.check_output(['git', 'merge-base', sha, live], text=True).strip()
            if base == sha:
                print(f'Skipping {sha}: newer reader {live} is already deployed.')
                deploy = False
            elif base != live:
                raise ValueError(f'Reader commits {sha} and {live} have diverged')
        with open(os.environ['GITHUB_OUTPUT'], 'a', encoding='utf-8') as output:
            print('deploy=' + str(deploy).lower(), file=output)
    except (KeyError, OSError, TypeError, ValueError, subprocess.CalledProcessError) as exc:
        print(f'Failed to check reader release: {exc}', file=sys.stderr)
        return 1
    return 0


if __name__ == '__main__':
    raise SystemExit(main(Path(sys.argv[1])))
