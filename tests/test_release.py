import hashlib
import json
import os
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch
from urllib.error import HTTPError

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))
import deploy_oss
import english_lessons
import oss_headers
from oss_fixture import FakeOSS
from put_oss_object import request_headers
import publish_homepage
import split_reader_data
import stage_site
import stamp_assets


def fixture(root):
    files = {"index.html": '<html data-build=""><link href="favicon.svg"><link href="css/app.css"><script src="js/asset-urls.js"></script><script src="js/app.js"></script></html>',
             "favicon.svg": '<svg xmlns="http://www.w3.org/2000/svg"/>', ".nojekyll": "", "css/app.css": "body{}", "js/app.js": "void 0;", "js/asset-urls.js": "",
             "audio/manifest.json": '{"pù":"pu4"}', "audio/pu4.ogg": "fixture recording"}
    files.update({
        "data/poetry-notes.json": '{"authors":{},"credit":{},"pieces":{}}',
        "data/famous.json": '{"pieces":{},"lines":[]}',
        "data/provenance.json": '{"pieces":{}}',
        "data/dict.json": '{"chars":{}}',
    })
    for name in ("tang", "songci", "ke"):
        files[f"data/{name}.json"] = '{"title":{},"pieces":[]}'
    for name in ("catalog", "renjian", "zztj", "shiji", "daode", "lunyu"):
        files[f"data/{name}.json"] = '{"volumes":[]}'
    for rel, text in files.items():
        path = root / rel
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(text)
    split_reader_data.generate(root)
    return root


class ReleaseTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.site = fixture(Path(self.temp.name) / "site")
        self.assertEqual(stamp_assets.main([str(self.site)]), 0)

    def test_audited_version_includes_commit_without_changing_the_content_build(self):
        path = self.site / "version.json"
        build = json.loads(path.read_text())["build"]
        with patch.dict(os.environ, GITHUB_SHA="d" * 40):
            self.assertEqual(stamp_assets.main([str(self.site)]), 0)
        self.assertEqual(json.loads(path.read_text()), {"build": build, "sha": "d" * 40})
        stage_site.validate(self.site)

    def publish(self, remote):
        return deploy_oss.publish(self.site, "oss://" + remote.bucket,
                                  uploader=remote.upload, opener=remote.open)

    def test_assets_precede_entry_points_and_old_hashes_survive(self):
        remote = FakeOSS("guwen-lucca")
        old = "data/old.0123456789ab.json"
        remote.objects[old] = b"old tab still needs this"
        changed = self.publish(remote)
        self.assertEqual(remote.calls[0], ("GET", deploy_oss.MANIFEST))
        self.assertEqual(remote.puts[-3:], [*deploy_oss.ENTRY_POINTS, deploy_oss.MANIFEST])
        files = deploy_oss.tree_files(self.site)
        self.assertEqual(changed, set(files))
        self.assertCountEqual(remote.puts[:-1], files)
        self.assertIn(old, remote.objects)
        manifest = json.loads(remote.objects[deploy_oss.MANIFEST])
        self.assertEqual(set(manifest["files"]), set(files))
        for key, path in files.items():
            self.assertEqual(manifest["files"][key]["sha256"], hashlib.sha256(path.read_bytes()).hexdigest())
        self.assertCountEqual(remote.gets, [deploy_oss.MANIFEST, *deploy_oss.ENTRY_POINTS])
        self.assertFalse((self.site / ".deploy").exists())

    def test_unchanged_release_and_small_update(self):
        remote = FakeOSS("guwen-lucca")
        self.publish(remote)
        remote.calls.clear()
        self.assertEqual(self.publish(remote), set())
        self.assertEqual(remote.puts, [])
        self.assertCountEqual(remote.gets, [deploy_oss.MANIFEST, deploy_oss.PENDING, *deploy_oss.ENTRY_POINTS])

        remote.calls.clear()
        (self.site / "audio/pu4.ogg").write_bytes(b"new recording")
        (self.site / "stats.html").write_text("added page")
        (self.site / ".nojekyll").unlink()
        self.assertEqual(self.publish(remote), {"audio/pu4.ogg", "stats.html"})
        self.assertEqual(remote.puts, [deploy_oss.PENDING, "audio/pu4.ogg", "stats.html", deploy_oss.MANIFEST])
        self.assertCountEqual(remote.gets, [deploy_oss.MANIFEST, deploy_oss.PENDING, "stats.html", *deploy_oss.ENTRY_POINTS])
        self.assertIn(".nojekyll", remote.objects)
        self.assertNotIn(".nojekyll", json.loads(remote.objects[deploy_oss.MANIFEST])["files"])

    def test_failed_asset_upload_keeps_entry_points_and_manifest_untouched(self):
        remote = FakeOSS("guwen-lucca")
        remote.fail_put = "js/app.js"
        with self.assertRaisesRegex(RuntimeError, "js/app.js"):
            self.publish(remote)
        self.assertTrue(set(remote.puts).isdisjoint((*deploy_oss.ENTRY_POINTS, deploy_oss.MANIFEST)))

    def test_failed_verification_then_revert_repairs_partial_upload(self):
        remote = FakeOSS("guwen-lucca")
        self.publish(remote)
        manifest = remote.objects[deploy_oss.MANIFEST]
        audio = self.site / "audio/pu4.ogg"
        original = audio.read_bytes()
        audio.write_bytes(b"intermediate")
        remote.stale = "index.html"
        with self.assertRaisesRegex(ValueError, "index.html"):
            self.publish(remote)
        self.assertEqual(remote.objects["audio/pu4.ogg"], b"intermediate")
        self.assertEqual(remote.objects[deploy_oss.MANIFEST], manifest)

        remote.stale = None
        audio.write_bytes(original)
        self.assertEqual(self.publish(remote), {"audio/pu4.ogg"})
        self.assertEqual(remote.objects["audio/pu4.ogg"], original)
        self.assertEqual(self.publish(remote), set())

    def test_only_missing_manifest_falls_back_to_full_upload(self):
        remote = FakeOSS("guwen-lucca")
        with patch.object(remote, "open", side_effect=HTTPError("url", 403, "denied", {}, None)):
            with self.assertRaises(HTTPError):
                self.publish(remote)
        for body in (b"broken", b"{}"):
            remote.objects[deploy_oss.MANIFEST] = body
            with self.assertRaises(ValueError):
                self.publish(remote)
        self.assertEqual(remote.puts, [])

    def test_hash_validation_precedes_upload(self):
        next((self.site / "js").glob("app.*.js")).write_text("corrupted")
        remote = FakeOSS("guwen-lucca")
        with self.assertRaises(ValueError):
            self.publish(remote)
        self.assertEqual(remote.calls, [])

    def test_stamp_alone_cannot_hide_stale_reader_data(self):
        (self.site / "data/reader/tang/index.json").write_text('{"pieces":[]}')
        self.assertEqual(stamp_assets.main([str(self.site)]), 0)
        with self.assertRaisesRegex(ValueError, "stale reader data"):
            stage_site.validate(self.site)

    def test_stage_does_not_modify_source_and_rejects_existing_output(self):
        source = fixture(Path(self.temp.name) / "source")
        before = {p.relative_to(source): p.read_bytes() for p in source.rglob("*") if p.is_file()}
        output = Path(self.temp.name) / "release"
        with patch.object(stage_site, "ROOT", source):
            stage_site.stage(output)
            with self.assertRaises(ValueError):
                stage_site.stage(output)
        self.assertEqual(before, {p.relative_to(source): p.read_bytes() for p in source.rglob("*") if p.is_file()})
        stage_site.validate(output)

    def test_unified_stage_keeps_directory_and_reader_separate(self):
        source = fixture(Path(self.temp.name) / "source")
        index = source / "index.html"
        index.write_text(index.read_text().replace('</html>', '<a href="/">Home</a></html>'))
        www = source / "www"
        (www / "pinyin").mkdir(parents=True)
        (www / "index.html").write_text("directory")
        (www / "pinyin/index.html").write_text('<a href="/">Home</a>')
        lesson = b'window.LESSON={"sentences":[{"w":[1,2],"s":1}],"vocab":[{"w":"sun"}]};'
        for slug in english_lessons.SPEECH_LESSONS:
            path = www / "en" / slug / "data.js"
            path.parent.mkdir(parents=True)
            path.write_bytes(lesson)
        output = Path(self.temp.name) / "release"
        with patch.object(stage_site, "ROOT", source), patch.object(publish_homepage, "validate"):
            stage_site.stage_unified(output)
        self.assertEqual((output / "index.html").read_text(), "directory")
        self.assertFalse((output / "audio").exists())
        self.assertEqual((output / "guwen/audio/pu4.ogg").read_text(), "fixture recording")
        self.assertIn('href="/"', (output / "guwen/index.html").read_text())
        stage_site.validate(output / "guwen")
        self.assertEqual(english_lessons.parse((output / "en/jobs/data.js").read_bytes()),
                         {"sentences": [{"s": 1}], "vocab": [{"w": "sun"}]})
        self.assertEqual((www / "en/jobs/data.js").read_bytes(), lesson)

    def test_cache_headers(self):
        hashed = request_headers("guwen-lucca", "js/app.0123456789ab.js", b"js")
        self.assertEqual(hashed["Cache-Control"], "public, max-age=31536000, immutable")
        self.assertNotIn("x-oss-persistent-headers", hashed)
        for key in ("guwen/index.html", "guwen/robots.txt", "sitemap.xml"):
            self.assertIn("x-oss-persistent-headers", request_headers("lucca-www", key, b"body"))
        html_type, html_cache = oss_headers.object_metadata("index.html")
        text_type, text_cache = oss_headers.object_metadata("robots.txt")
        xml_type, xml_cache = oss_headers.object_metadata("sitemap.xml")
        self.assertEqual(html_type, "text/html; charset=utf-8")
        self.assertEqual(text_type, "text/plain; charset=utf-8")
        self.assertEqual(xml_type, "application/xml")
        self.assertNotIn("charset", xml_type)
        self.assertEqual(html_cache, text_cache)
        self.assertEqual(text_cache, xml_cache)
        self.assertEqual(html_cache, "no-cache, must-revalidate")

    def test_pages_retains_exactly_one_previous_release_active_hashes(self):
        source = fixture(Path(self.temp.name) / "source")
        versions = []
        maps = []
        for number in range(1, 4):
            (source / "data/catalog.json").write_text(json.dumps({"volumes": [], "edition": number}))
            (source / "js/app.js").write_text(f"void {number};")
            output = Path(self.temp.name) / f"release-{number}"
            with patch.object(stage_site, "ROOT", source):
                stage_site.stage(output, versions[-1] if versions else None)
            versions.append(output)
            mapping = (output / "js/asset-urls.js").read_text().split("window.ASSET_URLS = ", 1)[1].split(";\n", 1)[0]
            maps.append(json.loads(mapping))
        old_url = maps[0]["data/catalog.json"]
        previous_url = maps[1]["data/catalog.json"]
        self.assertTrue((versions[1] / old_url).is_file())
        self.assertTrue((versions[2] / previous_url).is_file())
        self.assertFalse((versions[2] / old_url).exists(), "Do not retain the previous release's own backlog")
        stage_site.validate(versions[2])

    def test_previous_corrupt_hash_fails_before_publishing_stage(self):
        source = fixture(Path(self.temp.name) / "source")
        next((self.site / "js").glob("app.*.js")).write_text("corrupted")
        output = Path(self.temp.name) / "release"
        with patch.object(stage_site, "ROOT", source):
            with self.assertRaisesRegex(ValueError, "Previous asset hash disagrees"):
                stage_site.stage(output, self.site)
        self.assertFalse(output.exists())

    def test_public_previous_read_uses_stamped_tree_and_fails_closed_after_retries(self):
        source = fixture(Path(self.temp.name) / "source")
        output = Path(self.temp.name) / "release"

        def unavailable(command, check):
            self.assertTrue(check)
            self.assertTrue((command[-1] / "version.json").is_file())
            raise subprocess.CalledProcessError(1, command)

        with (patch.object(stage_site, "ROOT", source),
              patch.object(stage_site.subprocess, "run", side_effect=unavailable) as download,
              patch.object(stage_site.time, "sleep")):
            with self.assertRaises(subprocess.CalledProcessError):
                stage_site.stage(output, previous_url="https://example.test/guwen/")
        self.assertGreater(download.call_count, 1)
        self.assertFalse(output.exists())

    def test_previous_path_traversal_is_rejected(self):
        path = self.site / "js/asset-urls.js"
        path.write_text('window.ASSET_URLS = {"bad":"../outside.0123456789ab.js"};\n')
        with self.assertRaisesRegex(ValueError, "Unsafe previous asset"):
            stage_site.active_hashes(self.site)

    def test_missing_old_manifest_hash_is_recovered_only_from_matching_real_bytes(self):
        manifest_hash = next((self.site / "audio").glob("manifest.*.json"))
        expected = manifest_hash.read_bytes()
        manifest_hash.unlink()
        build, assets = stage_site.active_hashes(self.site)
        self.assertEqual(assets[manifest_hash.relative_to(self.site).as_posix()], expected)
        (self.site / "audio/manifest.json").write_text('{"changed":"pu4"}')
        with self.assertRaisesRegex(ValueError, "Previous asset hash disagrees"):
            stage_site.active_hashes(self.site)

    def test_stage_copies_robots_and_sitemap_as_real_files(self):
        source = fixture(Path(self.temp.name) / "seo-source")
        robots = "User-agent: *\nAllow: /\n\nSitemap: https://lucca.top/sitemap.xml\n"
        sitemap = "<?xml version=\"1.0\" encoding=\"UTF-8\"?>\n<urlset></urlset>\n"
        (source / "robots.txt").write_text(robots)
        (source / "sitemap.xml").write_text(sitemap)
        output = Path(self.temp.name) / "seo-release"
        with patch.object(stage_site, "ROOT", source):
            stage_site.stage(output)
        self.assertEqual((output / "robots.txt").read_text(), robots)
        self.assertEqual((output / "sitemap.xml").read_text(), sitemap)
        self.assertNotIn("<!DOCTYPE html", (output / "robots.txt").read_text())

    def test_only_audited_artifact_can_reach_deploy_workflows(self):
        root = Path(__file__).resolve().parents[1]
        workflow = (root / ".github/workflows/audit-content.yml").read_text()
        self.assertIn("    needs: [audit, checks]", workflow)
        self.assertEqual(workflow.count("artifact-id: ${{ needs.audit.outputs.artifact-id }}"), 1)
        self.assertIn("github.event_name != 'pull_request' && github.ref == 'refs/heads/master' && !inputs.reset-compatibility", workflow)
        self.assertIn("--previous-url https://lucca-www.oss-cn-hongkong.aliyuncs.com/guwen/", workflow)
        self.assertIn("path: site.tar.zst", workflow)
        self.assertNotIn("maruiduan.github.io", workflow)
        self.assertFalse((root / ".github/workflows/deploy-pages.yml").exists())
        self.assertIn("python3 scripts/stage_site.py site --unified", workflow)
        self.assertIn("uses: ./.github/workflows/publish-www.yml", workflow)
        for old in ("deploy-oss.yml", "publish-pinyin.yml"):
            self.assertFalse((root / ".github/workflows" / old).exists())
        text = (root / ".github/workflows/publish-www.yml").read_text()
        self.assertIn("  workflow_call:", text)
        self.assertNotIn("  push:", text)
        self.assertNotIn("git push", text)
        self.assertNotIn("stamp_assets.py", text)
        self.assertIn("artifact-ids: ${{ inputs.artifact-id }}", text)
        self.assertIn("tar --zstd -xf site.tar.zst", text)
        self.assertIn("scripts/publish_homepage.py site", text)
        self.assertNotIn("exit 0", text)

    def test_audited_reader_is_uploaded_and_verified_under_the_same_prefix(self):
        with patch.dict(os.environ, GITHUB_SHA="e" * 40):
            self.assertEqual(stamp_assets.main([str(self.site)]), 0)
        with self.assertRaisesRegex(ValueError, "audited checkout"):
            publish_homepage.validate_reader(self.site, "d" * 40)
        publish_homepage.validate_reader(self.site, "e" * 40)
        remote = FakeOSS()
        deploy_oss.publish(self.site, "oss://lucca-www/guwen/", uploader=remote.upload, opener=remote.open)
        self.assertEqual(remote.puts[-3:], ["guwen/index.html", "guwen/version.json", deploy_oss.MANIFEST])
        self.assertCountEqual(remote.gets, [deploy_oss.MANIFEST, "guwen/index.html", "guwen/version.json"])

    def test_header_policy_changes_trigger_republish_without_content_changes(self):
        remote = FakeOSS("guwen-lucca")
        self.publish(remote)
        with patch.object(oss_headers, "GUWEN_CSP", "default-src 'self'"):
            self.assertEqual(self.publish(remote), {"index.html"})
