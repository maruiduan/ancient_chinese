import io
import json
import os
from pathlib import Path
import subprocess
import sys
import tempfile
import textwrap
import unittest
from unittest.mock import patch
from urllib.error import HTTPError, URLError

ROOT = Path(__file__).resolve().parents[1]
WORKFLOWS = ROOT / '.github/workflows'
sys.path.insert(0, str(ROOT / 'scripts'))
import check_publish_freshness as check


def git(repo, *args):
    return subprocess.check_output(['git', '-C', repo, *args], text=True).strip()


class PublishFreshnessTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        tmp = tempfile.TemporaryDirectory()
        cls.addClassCleanup(tmp.cleanup)
        cls.repo = Path(tmp.name) / 'source.git'
        cls.repo.mkdir()
        git(cls.repo, 'init', '-q', '-b', 'master')
        git(cls.repo, 'config', 'user.name', 'Test')
        git(cls.repo, 'config', 'user.email', 'test@example.org')

        def commit(path):
            target = cls.repo / path
            target.parent.mkdir(parents=True, exist_ok=True)
            target.write_text(path)
            git(cls.repo, 'add', path)
            git(cls.repo, 'commit', '--no-gpg-sign', '-qm', path)
            return git(cls.repo, 'rev-parse', 'HEAD')

        cls.pinyin = commit('www/pinyin/index.html')
        cls.subjects = commit('www/subjects/index.html')
        cls.latest = commit('README.md')  # Neither path-filtered publisher runs again.

    def test_each_queued_job_checks_out_both_changes_even_after_unrelated_push(self):
        for name in ('publish-www.yml', 'publish-pinyin.yml', 'deploy-oss.yml'):
            with self.subTest(workflow=name), tempfile.TemporaryDirectory() as tmp:
                workflow = (WORKFLOWS / name).read_text()
                job = workflow.split('\n  publish:\n')[1]
                self.assertIn("    if: github.ref == 'refs/heads/master'", job.split('steps:')[0])
                self.assertIn("""    concurrency:
      group: lucca-www-publish
      cancel-in-progress: false
      queue: max""", job)
                self.assertNotIn('needs:', job)
                self.assertNotIn('freshness', job)
                # Exercise the actual pre-upload shell step against a local origin.
                checkout, upload = job.split('\n      - ')[-2:]
                self.assertIn('run: python3 scripts/publish_homepage.py www', upload)
                script = textwrap.dedent(checkout.split('run: |\n')[1])
                if name != 'deploy-oss.yml':
                    git(tmp, 'init', '-q')
                    git(tmp, 'remote', 'add', 'origin', self.repo.as_uri())
                    git(tmp, 'fetch', '-q', '--depth', '1', 'origin', self.pinyin)
                    git(tmp, 'checkout', '-q', '--detach', 'FETCH_HEAD')
                env = dict(os.environ, GITHUB_SERVER_URL=self.repo.parent.as_uri(),
                           GITHUB_REPOSITORY='source', GITHUB_SHA=self.pinyin)
                subprocess.run(['bash', '-e', '-c', script], cwd=tmp, env=env, check=True, capture_output=True)
                self.assertEqual(git(tmp, 'rev-parse', 'HEAD'), self.latest)
                for path in ('www/pinyin/index.html', 'www/subjects/index.html'):
                    self.assertEqual((Path(tmp) / path).read_text(), path)

    def check_release(self, candidate, live, expected, *, artifact=None):
        with tempfile.TemporaryDirectory() as tmp:
            version = Path(tmp) / 'version.json'
            version.write_text(json.dumps({'build': 'same-build', 'sha': artifact or candidate}))
            output = Path(tmp) / 'output'
            with (patch.dict(os.environ, GIT_DIR=str(self.repo / '.git'),
                             GITHUB_SHA=candidate, GITHUB_OUTPUT=str(output)),
                  patch.object(check, 'fetch_with_retry') as read,
                  patch('sys.stdout', new_callable=io.StringIO) as log,
                  patch('sys.stderr', new_callable=io.StringIO) as err):
                if isinstance(live, Exception):
                    read.side_effect = live
                else:
                    read.return_value = json.dumps(live).encode()
                status = check.main(version)
            if expected is None:
                self.assertNotEqual(status, 0)
                self.assertFalse(output.exists())
            else:
                self.assertEqual(status, 0, err.getvalue())
                self.assertEqual(output.read_text(), 'deploy=' + str(expected).lower() + '\n')
            if read.called:
                request = read.call_args.args[0]
                self.assertTrue(request.full_url.startswith(check.VERSION + '?'))
                self.assertEqual(request.get_header('Cache-control'), 'no-cache')
                self.assertIsNone(request.get_header('Authorization'))
            return log.getvalue()

    def test_only_a_strictly_newer_deployed_reader_blocks_the_audited_commit(self):
        # The audit can be behind master and still be the newest successful release.
        for sha in (self.pinyin, self.subjects):
            self.check_release(self.subjects, {'build': 'same-build', 'sha': sha}, True)
        log = self.check_release(self.subjects, {'build': 'same-build', 'sha': self.latest}, False)
        self.assertIn(self.subjects, log)
        self.assertIn(self.latest, log)

    def test_first_and_legacy_reader_releases_allow_deployment(self):
        self.check_release(self.subjects, HTTPError(check.VERSION, 404, 'missing', {}, None), True)
        self.check_release(self.subjects, {'build': 'legacy'}, True)

    def test_unknown_release_or_mismatched_artifact_fails_before_upload(self):
        for live in (URLError('unreachable'), {}, {'build': True}, {'build': 'broken', 'sha': 'abc'}):
            with self.subTest(live=live):
                self.check_release(self.subjects, live, None)
        self.check_release(self.subjects, {'build': 'legacy'}, None, artifact=self.pinyin)


class PublishWorkflowTests(unittest.TestCase):
    def test_audit_keeps_its_own_group_and_only_releases_master_after_success(self):
        audit = (WORKFLOWS / 'audit-content.yml').read_text()
        self.assertIn('group: site-${{ github.ref }}\n  cancel-in-progress: false', audit)
        self.assertNotIn('lucca-www-publish', audit)
        self.assertIn("""  oss:
    needs: audit
    if: github.event_name != 'pull_request' && github.ref == 'refs/heads/master'
    uses: ./.github/workflows/deploy-oss.yml""", audit)

    def test_reader_deploy_and_verification_are_outside_the_www_group(self):
        deploy = (WORKFLOWS / 'deploy-oss.yml').read_text()
        reader, www = deploy.split('\n  publish:\n')
        self.assertIn('\n  guwen:\n', reader)
        self.assertNotIn('lucca-www-publish', reader)
        self.assertIn('fetch-depth: 0', reader)
        self.assertNotIn('guwen-lucca', www)
        guard, steps = reader.split('run: python3 scripts/check_publish_freshness.py site/version.json')
        self.assertIn('id: reader', guard)
        for command in ('deploy_oss.py site oss://guwen-lucca', 'verify_live.py site'):
            step, = [step for step in steps.split('\n      - ') if command in step]
            self.assertIn("if: steps.reader.outputs.deploy == 'true'", step)


if __name__ == '__main__':
    unittest.main()
