"""Allow OSS uploads only for the current master commit, after acquiring the publish lock."""
import json
import os
import re
import sys
import urllib.request


def commit_sha(value):
    if not isinstance(value, str) or not re.fullmatch(r'[0-9a-f]{40}', value):
        raise ValueError('Expected a full commit SHA')
    return value


def master_head():
    api = os.environ.get('GITHUB_API_URL', 'https://api.github.com')
    repo = os.environ['GITHUB_REPOSITORY']
    request = urllib.request.Request(
        f'{api}/repos/{repo}/git/ref/heads/master',
        headers={'Authorization': 'Bearer ' + os.environ['GITHUB_TOKEN'],
                 'Accept': 'application/vnd.github+json', 'Cache-Control': 'no-cache'},
    )
    with urllib.request.urlopen(request, timeout=30) as response:
        ref = json.load(response)
    if ref['ref'] != 'refs/heads/master' or ref['object']['type'] != 'commit':
        raise ValueError('Expected refs/heads/master pointing to a commit')
    return commit_sha(ref['object']['sha'])


def main():
    try:
        sha = commit_sha(os.environ['GITHUB_SHA'])
        head = master_head()
        fresh = sha == head
        with open(os.environ['GITHUB_OUTPUT'], 'a', encoding='utf-8') as output:
            print('fresh=' + str(fresh).lower(), file=output)
    except (KeyError, OSError, TypeError, ValueError) as exc:
        print(f'Failed to check publish freshness against origin/master: {exc}', file=sys.stderr)
        return 1
    if fresh:
        print(f'Publishing current origin/master {head}')
    else:
        print(f'Skipping stale publish of {sha}. Current origin/master is {head}.')
    return 0


if __name__ == '__main__':
    raise SystemExit(main())
