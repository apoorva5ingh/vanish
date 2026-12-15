"""Serve the Vanish public website and packaged browser downloads."""
from http.server import ThreadingHTTPServer, BaseHTTPRequestHandler
from pathlib import Path
from urllib.parse import urlsplit
import os
ROOT = Path(__file__).resolve().parents[1]
ROUTES = {
    "/": ("website/index.html", "text/html; charset=utf-8"),
    "/logo.svg": ("extension/icons/on.svg", "image/svg+xml"),
    "/preview.svg": ("docs/preview.svg", "image/svg+xml"),
    "/downloads/vanish-chromium.zip": ("downloads/vanish-chromium.zip", "application/zip"),
    "/downloads/vanish-firefox.zip": ("downloads/vanish-firefox.zip", "application/zip"),
}
class Handler(BaseHTTPRequestHandler):
    def do_GET(self):
        self.serve(False)
    def do_HEAD(self):
        self.serve(True)
    def serve(self, head):
        path = urlsplit(self.path).path
        if path == "/healthz":
            data, kind = b"ok", "text/plain; charset=utf-8"
        elif path in ROUTES:
            rel, kind = ROUTES[path]
            try:
                data = (ROOT / rel).read_bytes()
            except OSError:
                self.send_error(503, "Asset unavailable")
                return
        else:
            self.send_error(404)
            return
        self.send_response(200)
        self.send_header("Content-Type", kind)
        self.send_header("Content-Length", str(len(data)))
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("Referrer-Policy", "strict-origin-when-cross-origin")
        self.send_header("X-Frame-Options", "DENY")
        self.send_header("Content-Security-Policy", "default-src 'none'; style-src 'unsafe-inline'; img-src 'self'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'")
        self.send_header("Cache-Control", "no-cache")
        if kind == "application/zip":
            self.send_header("Content-Disposition", 'attachment; filename="' + path.rsplit("/", 1)[-1] + '"')
        self.end_headers()
        if not head:
            self.wfile.write(data)
if __name__ == "__main__":
    ThreadingHTTPServer(("0.0.0.0", int(os.environ.get("PORT", "10000"))), Handler).serve_forever()
