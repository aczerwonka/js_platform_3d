// Lokalny podgląd: node test/serve.js -> http://localhost:8124
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
const root = path.resolve(import.meta.dirname, '../public'), mime = { html: 'text/html; charset=utf-8', js: 'application/javascript', css: 'text/css', json: 'application/json' };
export const server = http.createServer((q, r) => {
  if (q.url === '/favicon.ico') { r.writeHead(204); return r.end(); } // gra ma ikonę w index.html, pyta o nią tylko strona pomocnicza testu
  const f = path.join(root, path.normalize(decodeURIComponent(q.url.split('?')[0])).replace(/\/$/, '/index.html'));
  if (!f.startsWith(root)) { r.writeHead(403); return r.end(); }
  fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': mime[f.split('.').pop()] || 'text/plain', 'cache-control': 'no-store' }); r.end(d); });
});
if (process.argv[1] === import.meta.filename) server.listen(8124, '127.0.0.1', () => console.log('http://localhost:8124'));
