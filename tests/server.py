"""Static server for the consent tests. Serves the repository root and records POST /log bodies."""
import http.server, json, os, sys, threading

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
LOGS = []

class H(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *a, **k):
        super().__init__(*a, directory=ROOT, **k)
    def log_message(self, *a):
        pass
    def end_headers(self):
        self.send_header('Cache-Control', 'no-store')
        super().end_headers()
    def do_POST(self):
        n = int(self.headers.get('Content-Length') or 0)
        body = self.rfile.read(n).decode('utf-8', 'replace')
        if self.path.startswith('/log'):
            LOGS.append(body)
        self.send_response(204); self.end_headers()
    def do_GET(self):
        if self.path.startswith('/__logs'):
            data = json.dumps(LOGS).encode()
            self.send_response(200); self.send_header('Content-Type', 'application/json'); self.end_headers(); self.wfile.write(data); return
        if self.path.startswith('/lab.html'):
            self.path = '/tests/fixtures/page.html'
        return super().do_GET()

if __name__ == '__main__':
    port = int(sys.argv[sys.argv.index('--port') + 1]) if '--port' in sys.argv else 8790
    http.server.ThreadingHTTPServer(('127.0.0.1', port), H).serve_forever()
