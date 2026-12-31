"""In-memory public OSS bucket for offline publication tests."""
import io
from urllib.error import HTTPError
from urllib.parse import unquote, urlsplit


class FakeOSS:
    def __init__(self, bucket="lucca-www"):
        self.bucket = bucket
        self.objects = {}
        self.calls = []
        self.fail_put = None
        self.stale = None

    @property
    def puts(self):
        return [key for method, key in self.calls if method == "PUT"]

    @property
    def gets(self):
        return [key for method, key in self.calls if method == "GET"]

    def upload(self, path, destination):
        prefix = f"oss://{self.bucket}/"
        assert destination.startswith(prefix), destination
        key = destination.removeprefix(prefix)
        self.calls.append(("PUT", key))
        if key == self.fail_put:
            raise RuntimeError("Failed PUT " + key)
        self.objects[key] = path.read_bytes()

    def open(self, request, timeout):
        url = urlsplit(request.full_url)
        assert url.scheme == "https" and url.hostname.startswith(self.bucket + ".")
        assert request.get_method() == "GET"
        assert request.get_header("Cache-control") == "no-cache"
        assert request.get_header("Authorization") is None
        key = unquote(url.path.lstrip("/"))
        self.calls.append(("GET", key))
        if key not in self.objects:
            raise HTTPError(request.full_url, 404, "missing", {}, None)
        return io.BytesIO(b"stale" if key == self.stale else self.objects[key])
