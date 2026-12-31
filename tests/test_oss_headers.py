import base64
import hashlib
import hmac
import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))
import oss_headers
import put_oss_object

ROOT = Path(__file__).resolve().parents[1]


class PersistentHeaderTests(unittest.TestCase):
    def test_history_and_shared_three_long_lived_cache(self):
        expected_cache = "public, max-age=604800, stale-while-revalidate=2592000"
        self.assertEqual(oss_headers.object_metadata("history/assets/models/great_wall.glb"),
                         ("model/gltf-binary", expected_cache))
        self.assertEqual(oss_headers.object_metadata("history/assets/dynasties/han_gaozu.webp"),
                         ("image/webp", expected_cache))
        self.assertEqual(oss_headers.object_metadata("shared/three/three.module.js"),
                         ("application/javascript", expected_cache))
        self.assertEqual(oss_headers.object_metadata("shared/three-loader.js"),
                         ("application/javascript", expected_cache))
        self.assertEqual(oss_headers.object_metadata("history/index.html"),
                         ("text/html; charset=utf-8", "no-cache, must-revalidate"))

    def test_astronomy_asset_metadata(self):
        for ext, mime in (("glb", "model/gltf-binary"), ("webp", "image/webp"),
                          ("jpg", "image/jpeg"), ("jpeg", "image/jpeg"), ("png", "image/png")):
            with self.subTest(ext=ext):
                self.assertEqual(oss_headers.object_metadata("astro/assets/body." + ext),
                                 (mime, "public, max-age=604800, stale-while-revalidate=2592000"))

    def test_subjects_asset_cache(self):
        for ext in ("glb", "webp", "png", "jpg", "jpeg"):
            with self.subTest(ext=ext):
                self.assertEqual(oss_headers.object_metadata("subjects/assets/models/body." + ext)[1],
                                 "public, max-age=604800, stale-while-revalidate=2592000")
        for key in ("subjects/index.html", "subjects/assets/data.json", "subjects/app.js"):
            self.assertEqual(oss_headers.object_metadata(key)[1], "no-cache, must-revalidate")

    def test_aliyun_example_encoding(self):
        encoded = oss_headers.encode_persistent_headers([
            ("myheader1", "myvalue1"),
            ("myheader2", "myvalue2"),
        ])
        self.assertEqual(encoded, "myheader1:bXl2YWx1ZTE=,myheader2:bXl2YWx1ZTI=")
        self.assertEqual(oss_headers.decode_persistent_headers(encoded), {
            "myheader1": "myvalue1",
            "myheader2": "myvalue2",
        })

    def test_live_policies_round_trip(self):
        guwen = oss_headers.decode_persistent_headers(
            oss_headers.persistent_header_value(oss_headers.GUWEN_BUCKET, "index.html"))
        www = oss_headers.decode_persistent_headers(
            oss_headers.persistent_header_value(oss_headers.WWW_BUCKET, "index.html"))
        robots = oss_headers.decode_persistent_headers(
            oss_headers.persistent_header_value(oss_headers.GUWEN_BUCKET, "robots.txt"))
        sitemap = oss_headers.decode_persistent_headers(
            oss_headers.persistent_header_value(oss_headers.WWW_BUCKET, "sitemap.xml"))
        common = {
            "strict-transport-security": "max-age=31536000; includeSubDomains",
            "x-content-type-options": "nosniff",
            "referrer-policy": "strict-origin-when-cross-origin",
            "x-frame-options": "SAMEORIGIN",
            "permissions-policy": "geolocation=(), microphone=(), camera=()",
        }
        self.assertEqual(robots, common)
        self.assertEqual(sitemap, common)
        self.assertEqual({k: v for k, v in guwen.items() if k != "content-security-policy"}, common)
        self.assertEqual({k: v for k, v in www.items() if k != "content-security-policy"}, common)
        self.assertIn("https://hm.baidu.com", guwen["content-security-policy"])
        self.assertNotIn("busuanzi", guwen["content-security-policy"])
        self.assertIn("https://api.lucca.top", guwen["content-security-policy"])
        self.assertIn("'unsafe-inline'", guwen["content-security-policy"])
        self.assertIn("https://hm.baidu.com", www["content-security-policy"])
        self.assertNotIn("busuanzi", www["content-security-policy"])
        self.assertIn("'unsafe-inline'", www["content-security-policy"])
        self.assertNotIn("https://api.lucca.top", www["content-security-policy"])
        self.assertNotIn("media-src", www["content-security-policy"])
        self.assertIsNone(oss_headers.persistent_header_value(oss_headers.GUWEN_BUCKET, "js/app.js"))
        self.assertFalse(oss_headers.requires_persistent("css/app.css"))
        self.assertTrue(oss_headers.requires_persistent("stats.html"))

    def test_model_permissions_are_scoped_to_www_history_and_subjects_indexes(self):
        def csp(bucket, key):
            encoded = oss_headers.persistent_header_value(bucket, key)
            return oss_headers.decode_persistent_headers(encoded)["content-security-policy"]

        key = "history/index.html"
        active = csp(oss_headers.WWW_BUCKET, key)
        directives = {name: set(values) for name, *values in
                      (part.split() for part in active.split(";"))}
        self.assertEqual(directives["script-src"], {"'self'", "'unsafe-inline'", "'wasm-unsafe-eval'"})
        self.assertEqual(directives["connect-src"], {"'self'", "blob:"})
        self.assertEqual(directives["img-src"], {"'self'", "data:", "blob:"})
        self.assertNotIn("'unsafe-eval'", active)
        self.assertEqual(csp(oss_headers.WWW_BUCKET, "subjects/index.html"), oss_headers.HISTORY_CSP)
        self.assertEqual(csp(oss_headers.GUWEN_BUCKET, "subjects/index.html"), oss_headers.GUWEN_CSP)
        for name in ("index.html", "astro/index.html", "pinyin/index.html", "subjects/other.html",
                     "other/subjects/index.html", "history/other.html", "other/history/index.html"):
            self.assertEqual(csp(oss_headers.WWW_BUCKET, name), oss_headers.WWW_CSP)
        self.assertEqual(csp(oss_headers.GUWEN_BUCKET, key), oss_headers.GUWEN_CSP)
        self.assertEqual(csp(oss_headers.WWW_BUCKET, "pinyin-fluency/index.html"), oss_headers.FLUENCY_CSP)
        self.assertNotIn("'wasm-unsafe-eval'", oss_headers.WWW_CSP)
        self.assertNotIn("blob:", oss_headers.WWW_CSP)

    def test_reader_ai_and_english_keep_distinct_policies_on_one_origin(self):
        def headers(key):
            encoded = oss_headers.persistent_header_value(oss_headers.WWW_BUCKET, key)
            return oss_headers.decode_persistent_headers(encoded)

        policy = "content-security-policy"
        for page in ("guwen/index.html", "guwen/stats.html"):
            self.assertEqual(headers(page)[policy], oss_headers.GUWEN_CSP)
        for page in ("ai/index.html", "ai/llm/index.html", "en/index.html",
                     "en/decodable/index.html", "en/jobs/index.html"):
            csp = headers(page)[policy]
            self.assertNotIn("unsafe-eval", csp)
            self.assertNotIn("api.lucca.top", csp)
            script = next(d.strip() for d in csp.split(";") if d.strip().startswith("script-src"))
            self.assertNotIn("unsafe-inline", script)
            if page.startswith("en/"):
                self.assertIn("media-src 'self' blob:", csp)
                self.assertIn("style-src 'self';", csp)
            else:
                self.assertIn("https://hm.baidu.com", script)
        for path in (ROOT / "www").rglob("index.html"):
            key = path.relative_to(ROOT / "www").as_posix()
            recording = key in {f"en/{name}/index.html" for name in ("jobs", "feifei", "urban", "robinson", "cuddy")}
            self.assertEqual("microphone=(self)" in headers(key)["permissions-policy"], recording, key)
        for other in ("enough/index.html", "guwen2/index.html", "aix/index.html", "other/ai/index.html"):
            self.assertEqual(headers(other)[policy], oss_headers.WWW_CSP)

    def test_fluency_dependencies_are_allowed_only_on_exact_route(self):
        key = "pinyin-fluency/index.html"
        def headers(bucket, name):
            return oss_headers.decode_persistent_headers(oss_headers.persistent_header_value(bucket, name))
        active = headers(oss_headers.WWW_BUCKET, key)
        homepage = headers(oss_headers.WWW_BUCKET, "index.html")
        self.assertEqual(homepage, headers(oss_headers.WWW_BUCKET, "pinyin/index.html"))
        self.assertEqual(homepage, headers(oss_headers.WWW_BUCKET, "astro/index.html"))
        self.assertEqual(active["permissions-policy"], homepage["permissions-policy"])
        policy = dict(part.strip().split(" ", 1) for part in active["content-security-policy"].split(";"))
        self.assertNotIn("cdn.jsdelivr.net", active["content-security-policy"])
        self.assertIn("https://upload.wikimedia.org/wikipedia/commons/", policy["media-src"].split())
        self.assertIn("'self'", policy["script-src"].split())
        self.assertNotIn("https:", policy["script-src"].split())
        self.assertNotIn("https:", policy["media-src"].split())
        self.assertNotIn("cdn.jsdelivr.net", homepage["content-security-policy"])
        self.assertNotIn("cdn.jsdelivr.net", headers(oss_headers.GUWEN_BUCKET, key)["content-security-policy"])
        self.assertEqual(oss_headers.object_metadata(key), ("text/html; charset=utf-8", "no-cache, must-revalidate"))

    def test_signature_v1_includes_persistent_headers_and_not_cache_control(self):
        headers = {
            "Content-Type": "text/plain",
            "Content-MD5": "abc",
            "Cache-Control": "no-cache, must-revalidate",
            "Date": "Wed, 28 Feb 2018 02:03:25 GMT",
            "x-oss-persistent-headers": "myheader1:bXl2YWx1ZTE=,myheader2:bXl2YWx1ZTI=",
        }
        signed = put_oss_object.string_to_sign("PUT", headers, "examplebucket", "tmp")
        self.assertEqual(
            signed,
            "PUT\n"
            "abc\n"
            "text/plain\n"
            "Wed, 28 Feb 2018 02:03:25 GMT\n"
            "x-oss-persistent-headers:myheader1:bXl2YWx1ZTE=,myheader2:bXl2YWx1ZTI=\n"
            "/examplebucket/tmp",
        )
        self.assertNotIn("no-cache", signed)
        expected = base64.b64encode(hmac.new(b"secret", signed.encode(), hashlib.sha1).digest()).decode()
        self.assertEqual(put_oss_object.sign_v1(signed, "secret"), expected)

    def test_put_headers_refuse_to_omit_persistent_metadata(self):
        headers = put_oss_object.request_headers("guwen-lucca", "index.html", b"<html></html>", now="Wed, 28 Feb 2018 02:03:25 GMT")
        decoded = oss_headers.decode_persistent_headers(headers["x-oss-persistent-headers"])
        self.assertEqual(headers["Content-Type"], "text/html; charset=utf-8")
        self.assertEqual(headers["Cache-Control"], "no-cache, must-revalidate")
        self.assertIn("content-security-policy", decoded)
        self.assertNotIn("cache-control", decoded)
        self.assertNotIn("content-type", decoded)
        plain = put_oss_object.request_headers("guwen-lucca", "js/app.js", b"void 0;", now="Wed, 28 Feb 2018 02:03:25 GMT")
        self.assertNotIn("x-oss-persistent-headers", plain)

    def test_published_sitemaps_list_real_canonical_urls_only(self):
        origin = "https://lucca.top"
        for folder in (ROOT, ROOT / "www"):
            robots = (folder / "robots.txt").read_text(encoding="utf-8")
            sitemap = (folder / "sitemap.xml").read_text(encoding="utf-8")
            self.assertIn(f"Sitemap: {origin}/sitemap.xml\n", robots)
            self.assertNotIn("<", robots)
            locs = [line for line in sitemap.split("<loc>") if "</loc>" in line]
            locs = [item.split("</loc>", 1)[0] for item in locs]
            self.assertTrue(locs)
            for loc in locs:
                self.assertTrue(loc.startswith(origin + "/"), loc)
                self.assertNotIn("#", loc)
                self.assertNotIn("oss-", loc)
            self.assertIn(origin + "/guwen/index.html", locs)
            if folder.name == "www":
                self.assertIn(origin + "/", locs)


if __name__ == "__main__":
    unittest.main()
