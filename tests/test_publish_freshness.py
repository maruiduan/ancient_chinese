import io
import json
import os
from pathlib import Path
import sys
import tempfile
import unittest
from unittest.mock import patch
from urllib.error import URLError

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'scripts'))
import check_publish_freshness as check


class PublishFreshnessTests(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.output = Path(tmp.name) / 'output'
        self.output.touch()
        env = patch.dict(os.environ, GITHUB_SHA='a' * 40, GITHUB_TOKEN='test-token',
                         GITHUB_REPOSITORY='owner/repo', GITHUB_API_URL='https://api.github.com',
                         GITHUB_OUTPUT=str(self.output))
        env.start()
        self.addCleanup(env.stop)

    def run_check(self, result):
        with (patch('urllib.request.urlopen') as get,
              patch('sys.stdout', new_callable=io.StringIO) as out,
              patch('sys.stderr', new_callable=io.StringIO) as err):
            if isinstance(result, Exception):
                get.side_effect = result
            else:
                get.return_value = io.BytesIO(json.dumps(result).encode())
            status = check.main()
        request = get.call_args.args[0]
        self.assertEqual(request.full_url, 'https://api.github.com/repos/owner/repo/git/ref/heads/master')
        self.assertEqual(request.get_header('Authorization'), 'Bearer test-token')
        return status, out.getvalue(), err.getvalue()

    def test_only_exact_master_head_allows_upload(self):
        head = {'ref': 'refs/heads/master', 'object': {'type': 'commit', 'sha': 'a' * 40}}
        status, _, err = self.run_check(head)
        self.assertEqual(status, 0, err)
        self.assertEqual(self.output.read_text(), 'fresh=true\n')

    def test_stale_publish_succeeds_and_logs_both_commits(self):
        head = {'ref': 'refs/heads/master', 'object': {'type': 'commit', 'sha': 'b' * 40}}
        status, log, err = self.run_check(head)
        self.assertEqual(status, 0, err)
        self.assertEqual(self.output.read_text(), 'fresh=false\n')
        for message in ('Skipping stale', 'a' * 40, 'origin/master', 'b' * 40):
            self.assertIn(message, log)

    def test_unknown_head_fails_without_authorizing_upload(self):
        for result in (URLError('unreachable'), {},
                       {'ref': 'refs/heads/master', 'object': {'type': 'commit', 'sha': 'abcdef'}},
                       {'ref': 'refs/heads/other', 'object': {'type': 'commit', 'sha': 'a' * 40}}):
            with self.subTest(result=result):
                status, _, err = self.run_check(result)
                self.assertNotEqual(status, 0)
                self.assertIn('origin/master', err)
                self.assertEqual(self.output.read_text(), '')

    def test_missing_publish_sha_fails_before_lookup(self):
        del os.environ['GITHUB_SHA']
        with patch('urllib.request.urlopen') as get, patch('sys.stderr', new_callable=io.StringIO) as err:
            self.assertNotEqual(check.main(), 0)
        get.assert_not_called()
        self.assertIn('GITHUB_SHA', err.getvalue())
        self.assertEqual(self.output.read_text(), '')


class PublishWorkflowTests(unittest.TestCase):
    workflows = ROOT / '.github/workflows'

    def test_audit_keeps_its_own_group_and_only_releases_master_after_success(self):
        audit = (self.workflows / 'audit-content.yml').read_text()
        self.assertIn('group: site-${{ github.ref }}\n  cancel-in-progress: false', audit)
        self.assertNotIn('lucca-www-publish', audit)
        self.assertIn("""  oss:
    needs: audit
    if: github.event_name != 'pull_request' && github.ref == 'refs/heads/master'
    uses: ./.github/workflows/deploy-oss.yml""", audit)

    def test_each_upload_checks_master_inside_the_same_non_cancelling_job_lock(self):
        for workflow, command, guard in (
            ('publish-www.yml', 'publish_homepage.py www', 'freshness'),
            ('publish-pinyin.yml', 'publish_pinyin.py www/pinyin', 'freshness'),
            ('deploy-oss.yml', 'deploy_oss.py site oss://guwen-lucca', 'reader_freshness'),
            ('deploy-oss.yml', 'publish_homepage.py www', 'freshness'),
        ):
            with self.subTest(workflow=workflow, command=command):
                text = (self.workflows / workflow).read_text()
                self.assertIn('    concurrency:\n      group: lucca-www-publish\n      cancel-in-progress: false', text)
                steps = text.split('\n      - ')
                index, = [i for i, step in enumerate(steps) if 'python3 scripts/' + command in step]
                check_step = steps[index - 1]
                self.assertIn('run: python3 scripts/check_publish_freshness.py', check_step)
                self.assertIn('GITHUB_TOKEN: ${{ github.token }}', check_step)
                self.assertIn('id: ' + guard, check_step)
                self.assertIn(f"if: steps.{guard}.outputs.fresh == 'true'", steps[index])
                if guard == 'reader_freshness':
                    self.assertIn('scripts/verify_live.py site', steps[index + 1])
                    self.assertIn("if: steps.reader_freshness.outputs.fresh == 'true'", steps[index + 1])


if __name__ == '__main__':
    unittest.main()
