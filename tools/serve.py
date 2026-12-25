"""本機預覽：python tools/serve.py [埠]。關閉快取，避免瀏覽器拿到舊檔。"""
import http.server, os, pathlib, sys
os.chdir(pathlib.Path(__file__).resolve().parent.parent)
class H(http.server.SimpleHTTPRequestHandler):
    extensions_map = {**http.server.SimpleHTTPRequestHandler.extensions_map, '.js': 'text/javascript', '.webmanifest': 'application/manifest+json', '.woff2': 'font/woff2', '.wasm': 'application/wasm'}
    def end_headers(self): self.send_header('Cache-Control', 'no-cache'); super().end_headers()
    def log_message(self, *a): pass
p = int(sys.argv[1]) if len(sys.argv) > 1 else 5260
print(f'http://localhost:{p}', flush=True); http.server.ThreadingHTTPServer(('127.0.0.1', p), H).serve_forever()
