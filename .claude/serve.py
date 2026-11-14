"""Local staging server for the church website.

Same as `python -m http.server`, but tells the browser never to cache,
so a normal reload always shows the latest edits.

Run from anywhere:  python .claude/serve.py   (then open http://localhost:8080)
"""
import http.server
import os

SITE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


class NoCacheHandler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=SITE, **kwargs)

    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()


if __name__ == "__main__":
    print(f"Serving {SITE} at http://localhost:8080  (Ctrl+C to stop)")
    http.server.ThreadingHTTPServer(("127.0.0.1", 8080), NoCacheHandler).serve_forever()
