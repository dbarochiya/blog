/**
 * Zero-dependency local static server for previewing public/ with gzip compression.
 * Usage: node scripts/serve.js [port]
 */
const http = require('http');
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const ROOT = path.join(process.cwd(), 'public');
const PORT = Number(process.argv[2] || process.env.PORT || 9999);

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
};

const COMPRESSIBLE = new Set(['.html', '.css', '.js', '.json', '.webmanifest', '.xml', '.txt', '.svg']);

const server = http.createServer((req, res) => {
  let reqPath;
  try {
    reqPath = decodeURIComponent((req.url || '/').split('?')[0]);
  } catch (_) {
    res.writeHead(400, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Bad Request');
    return;
  }
  const rootResolved = path.resolve(ROOT);
  const safePath = path.normalize(reqPath).replace(/^(\.\.(\/|\\|$))+/, '').replace(/^\/+/, '');
  let target = path.resolve(rootResolved, safePath);
  if (target !== rootResolved && !target.startsWith(rootResolved + path.sep)) {
    res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Forbidden');
    return;
  }

  if (fs.existsSync(target) && fs.statSync(target).isDirectory()) {
    target = path.join(target, 'index.html');
  } else if (!path.extname(target) && fs.existsSync(path.join(target, 'index.html'))) {
    target = path.join(target, 'index.html');
  }

  const is404 = !fs.existsSync(target) || !fs.statSync(target).isFile();
  if (is404) {
    target = path.join(ROOT, '404.html');
  }

  const ext = path.extname(target).toLowerCase();
  const isHashed = !is404 && (reqPath.startsWith('/assets/') || reqPath === '/favicon.svg' || reqPath === '/apple-touch-icon.png' || reqPath === '/og-card.png');
  const headers = {
    'Content-Type': MIME[ext] || 'application/octet-stream',
    'Cache-Control': isHashed ? 'public, max-age=31536000, immutable' : 'no-cache',
  };

  const buf = fs.readFileSync(target);
  const acceptsGzip = /\bgzip\b/.test(req.headers['accept-encoding'] || '');
  if (COMPRESSIBLE.has(ext) && acceptsGzip && buf.length > 512) {
    const gz = zlib.gzipSync(buf, { level: 6 });
    headers['Content-Encoding'] = 'gzip';
    headers['Vary'] = 'Accept-Encoding';
    res.writeHead(is404 ? 404 : 200, headers);
    res.end(gz);
    return;
  }

  res.writeHead(is404 ? 404 : 200, headers);
  res.end(buf);
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`Serving public/ at http://127.0.0.1:${PORT}/`);
});
