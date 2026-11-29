"""Check that the bundled runtime is complete and served from a project subpath."""

import hashlib
from functools import partial
from http.server import ThreadingHTTPServer
from pathlib import Path
from threading import Thread
import unittest
from urllib.request import urlopen

from serve import FileGuardHandler

ROOT = Path(__file__).resolve().parents[1]


class RuntimeHandler(FileGuardHandler):
    def translate_path(self, path):
        return super().translate_path(path.removeprefix("/ParadigmaLAB"))

    def log_message(self, *args):
        pass


class RuntimeAssetTests(unittest.TestCase):
    def test_runtime_assets_over_http(self):
        handler = partial(RuntimeHandler, directory=str(ROOT))
        server = ThreadingHTTPServer(("127.0.0.1", 0), handler)
        thread = Thread(target=server.serve_forever, daemon=True)
        thread.start()
        try:
            manifest = ROOT / "vendor/pyodide/SHA256SUMS"
            for line in manifest.read_text(encoding="ascii").splitlines():
                expected_hash, name = line.split()
                with self.subTest(asset=name):
                    url = (f"http://127.0.0.1:{server.server_port}"
                           f"/ParadigmaLAB/vendor/pyodide/{name}")
                    with urlopen(url, timeout=10) as response:
                        self.assertEqual(response.status, 200)
                        if name.endswith(".wasm"):
                            self.assertEqual(response.headers.get_content_type(),
                                             "application/wasm")
                        if name.endswith((".js", ".mjs")):
                            self.assertIn(response.headers.get_content_type(),
                                          ("application/javascript", "text/javascript"))
                        self.assertEqual(hashlib.sha256(response.read()).hexdigest(),
                                         expected_hash)
        finally:
            server.shutdown()
            server.server_close()
            thread.join(timeout=5)


if __name__ == "__main__":
    unittest.main()
