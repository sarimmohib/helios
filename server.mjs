import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { gzipSync } from 'node:zlib';

const root = process.cwd();
const port = process.env.PORT || 8123;
const mounts = [
  ['/haider/', join(root, 'portals', 'haider')],
  ['/console/', join(root, 'portals', 'console')],
  ['/sands/', join(root, 'worlds', 'sands-of-sovereignty', 'dist')],
  ['/aetherium/', join(root, 'worlds', 'aetherium-vault-—-file000', 'dist')],
  ['/bucket-list/', join(root, 'worlds', 'bucket-list', 'dist')],
  ['/terre/', join(root, 'worlds', 'terre-battue-—-clay-court-tennis-&-athletic-motivation (1)', 'dist')],
  ['/photography/', join(root, 'worlds', 'photography', 'dist')]
];
const mime = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json', '.woff2': 'font/woff2', '.png': 'image/png',
  '.jpeg': 'image/jpeg', '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.mp3': 'audio/mpeg'
};
const compressible = new Set(['.html', '.css', '.js', '.mjs', '.json', '.svg']);
const gzipCache = new Map(); // path+mtime -> gzipped buffer

createServer(async (req, res) => {
  try {
    let path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    let base = root;
    for (const [prefix, dir] of mounts) {
      if (path === prefix.slice(0, -1) || path.startsWith(prefix)) {
        base = dir;
        path = path.slice(prefix.length - 1) || '/';
        break;
      }
    }
    if (path === '/') path = '/index.html';
    const file = normalize(join(base, path));
    if (!file.startsWith(normalize(base))) { res.writeHead(403); res.end(); return; }

    const info = await stat(file);
    const etag = '"' + info.size.toString(36) + '-' + Math.floor(info.mtimeMs).toString(36) + '"';
    if (req.headers['if-none-match'] === etag) { res.writeHead(304); res.end(); return; }

    const ext = extname(file);
    const headers = {
      'Content-Type': mime[ext] || 'application/octet-stream',
      'Cache-Control': 'no-cache',
      ETag: etag
    };
    let data = await readFile(file);
    if (compressible.has(ext) && /\bgzip\b/.test(req.headers['accept-encoding'] || '')) {
      const key = etag;
      let gz = gzipCache.get(key);
      if (!gz) {
        gz = gzipSync(data, { level: 6 });
        if (gzipCache.size > 300) gzipCache.clear();
        gzipCache.set(key, gz);
      }
      data = gz;
      headers['Content-Encoding'] = 'gzip';
      headers.Vary = 'Accept-Encoding';
    }
    headers['Content-Length'] = data.length;
    res.writeHead(200, headers);
    res.end(data);
  } catch {
    res.writeHead(404); res.end('not found');
  }
}).listen(port, () => console.log(`HELIOS running → http://localhost:${port}`));
