/**
 * Local-only Visual Studio / WYSIWYG server for editing data/*.json and content/posts/*
 * Binds strictly to 127.0.0.1. NEVER emits editor files into public/ or production builds.
 *
 * Usage: npm run studio   (defaults to http://127.0.0.1:9999/__studio/)
 */
const http = require('http');
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
const { execFile } = require('child_process');
const { parseFrontmatter } = require('./lib/frontmatter');
const { renderMarkdown, sanitizeUrl } = require('./lib/markdown');

const ROOT = process.cwd();
const PUB_DIR = path.join(ROOT, 'public');
const DATA_DIR = path.join(ROOT, 'data');
const POSTS_DIR = path.join(ROOT, 'content', 'posts');
const STUDIO_HTML = path.join(__dirname, 'studio.html');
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
const ALLOWED_DATA = new Set(['site.json', 'builds.json', 'writing.json']);

function isLocalHost(hostHeader) {
  const h = String(hostHeader || '').split(':')[0].toLowerCase();
  return h === '127.0.0.1' || h === 'localhost';
}

function isAllowedOrigin(req) {
  const origin = req.headers.origin;
  if (!origin) return true;
  try {
    const u = new URL(origin);
    return u.hostname === '127.0.0.1' || u.hostname === 'localhost';
  } catch (_) {
    return false;
  }
}

function sendJson(res, status, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  });
  res.end(body);
}

function readBody(req, maxBytes = 2 * 1024 * 1024) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > maxBytes) {
        reject(new Error('Payload too large'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    req.on('error', reject);
  });
}

function runScript(scriptRel) {
  const t0 = Date.now();
  return new Promise((resolve, reject) => {
    execFile(process.execPath, [path.join(__dirname, scriptRel)], { cwd: ROOT }, (err, stdout, stderr) => {
      if (err) return reject(new Error(stderr || stdout || err.message));
      resolve({ ms: Date.now() - t0, output: (stdout || stderr || '').trim() });
    });
  });
}

function safeSlug(raw) {
  const s = String(raw || '').trim();
  if (!/^[a-zA-Z0-9._-]+$/.test(s) || s.includes('..')) return null;
  const full = path.resolve(POSTS_DIR, s);
  if (!full.startsWith(path.resolve(POSTS_DIR) + path.sep)) return null;
  return { slug: s, dir: full };
}

function yamlString(val) {
  return `"${String(val || '').replace(/[\r\n]+/g, ' ').replace(/\\/g, '\\\\').replace(/"/g, '\\"')}"`;
}

function validateData(file, parsed) {
  if (file === 'site.json') {
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return 'site.json must be a JSON object.';
    if (!String(parsed.name || '').trim()) return 'site.json requires a non-empty name.';
    if (parsed.social && typeof parsed.social === 'object') {
      for (const [k, v] of Object.entries(parsed.social)) {
        if (v && !sanitizeUrl(v, { allowMailto: false, allowRelative: false })) {
          return `Invalid URL for social.${k}`;
        }
      }
    }
    return null;
  }
  if (file === 'builds.json') {
    if (!Array.isArray(parsed)) return 'builds.json must be a JSON array.';
    for (const [idx, b] of parsed.entries()) {
      if (!b || typeof b !== 'object' || !String(b.title || '').trim()) {
        return `Build #${idx + 1} requires a non-empty title.`;
      }
      if (b.repoUrl && !sanitizeUrl(b.repoUrl, { allowMailto: false, allowRelative: false })) {
        return `Build "${b.title}" has an invalid repoUrl.`;
      }
      if (b.demoUrl && !sanitizeUrl(b.demoUrl, { allowMailto: false, allowRelative: false })) {
        return `Build "${b.title}" has an invalid demoUrl.`;
      }
    }
    return null;
  }
  if (file === 'writing.json') {
    if (!Array.isArray(parsed)) return 'writing.json must be a JSON array.';
    for (const [idx, w] of parsed.entries()) {
      if (!w || typeof w !== 'object' || !String(w.title || '').trim()) {
        return `Writing item #${idx + 1} requires a non-empty title.`;
      }
      if (!sanitizeUrl(w.url, { allowMailto: false, allowRelative: true })) {
        return `Writing item "${w.title}" has an invalid URL.`;
      }
    }
    return null;
  }
  return 'Unknown data file.';
}

function serializeFrontmatter(meta) {
  const tags = Array.isArray(meta.tags)
    ? meta.tags.map((t) => String(t).trim()).filter(Boolean)
    : String(meta.tags || '').split(',').map((t) => t.trim()).filter(Boolean);
  const lines = [
    '---',
    `title: ${yamlString(meta.title || '')}`,
    `subtitle: ${yamlString(meta.subtitle || '')}`,
    `type: ${yamlString(meta.type === 'observation' ? 'observation' : 'article')}`,
    `date: ${yamlString(meta.date || new Date().toISOString())}`,
    `tags: [${tags.map((t) => yamlString(t)).join(', ')}]`,
    `published: ${Boolean(meta.published)}`,
  ];
  if (meta.canonical_link && String(meta.canonical_link).trim()) {
    lines.push(`canonical_link: ${yamlString(String(meta.canonical_link).trim())}`);
  }
  if (meta.cover && String(meta.cover).trim()) {
    lines.push(`cover: ${yamlString(String(meta.cover).trim())}`);
  }
  if (meta.archive_note && String(meta.archive_note).trim()) {
    lines.push(`archive_note: ${yamlString(String(meta.archive_note).trim())}`);
  }
  if (Array.isArray(meta.redirect_from) && meta.redirect_from.length) {
    lines.push('redirect_from:');
    meta.redirect_from.forEach((r) => lines.push(`  - ${String(r).trim()}`));
  }
  lines.push('---', '');
  return lines.join('\n');
}

function listPosts() {
  if (!fs.existsSync(POSTS_DIR)) return [];
  const items = [];
  for (const d of fs.readdirSync(POSTS_DIR, { withFileTypes: true })) {
    if (!d.isDirectory()) continue;
    const postDir = path.join(POSTS_DIR, d.name);
    const mdFile = ['index.md', 'index.mdx'].map((f) => path.join(postDir, f)).find((f) => fs.existsSync(f));
    if (!mdFile) continue;
    const { data } = parseFrontmatter(fs.readFileSync(mdFile, 'utf8'));
    items.push({
      slug: d.name,
      file: path.basename(mdFile),
      title: String(data.title || d.name),
      subtitle: String(data.subtitle || ''),
      type: data.type === 'observation' ? 'observation' : 'article',
      date: String(data.date || ''),
      tags: Array.isArray(data.tags) ? data.tags : [],
      published: data.published !== false,
    });
  }
  items.sort((a, b) => new Date(b.date || 0).getTime() - new Date(a.date || 0).getTime());
  return items;
}

function serveStatic(req, res, reqPath) {
  const pubResolved = path.resolve(PUB_DIR);
  const safePath = path.normalize(reqPath).replace(/^(\.\.(\/|\\|$))+/, '').replace(/^\/+/, '');
  let target = path.resolve(pubResolved, safePath);
  if (target !== pubResolved && !target.startsWith(pubResolved + path.sep)) {
    res.writeHead(403, { 'Content-Type': 'text/plain' });
    res.end('Forbidden');
    return;
  }
  if (fs.existsSync(target) && fs.statSync(target).isDirectory()) {
    target = path.join(target, 'index.html');
  } else if (!path.extname(target) && fs.existsSync(path.join(target, 'index.html'))) {
    target = path.join(target, 'index.html');
  }
  const is404 = !fs.existsSync(target) || !fs.statSync(target).isFile();
  if (is404) target = path.join(PUB_DIR, '404.html');
  if (!fs.existsSync(target)) {
    res.writeHead(404, { 'Content-Type': 'text/plain' });
    res.end('public/ not built yet. Run npm run build.');
    return;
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
    headers['Content-Encoding'] = 'gzip';
    headers['Vary'] = 'Accept-Encoding';
    res.writeHead(is404 ? 404 : 200, headers);
    res.end(zlib.gzipSync(buf, { level: 6 }));
    return;
  }
  res.writeHead(is404 ? 404 : 200, headers);
  res.end(buf);
}

const server = http.createServer(async (req, res) => {
  let reqPath;
  try {
    const urlObj = new URL(req.url || '/', `http://127.0.0.1:${PORT}`);
    reqPath = decodeURIComponent(urlObj.pathname);
  } catch (_) {
    res.writeHead(400, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Bad Request');
    return;
  }

  if (reqPath === '/__studio' || reqPath === '/__studio/' || reqPath === '/__studio/index.html') {
    if (!isLocalHost(req.headers.host)) {
      res.writeHead(403);
      res.end('Localhost only');
      return;
    }
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
    res.end(fs.readFileSync(STUDIO_HTML, 'utf8'));
    return;
  }

  if (reqPath.startsWith('/__api/')) {
    if (!isLocalHost(req.headers.host) || !isAllowedOrigin(req)) {
      return sendJson(res, 403, { error: 'Forbidden: loopback origin required.' });
    }
    try {
      // GET/POST /__api/data/<file>
      if (reqPath.startsWith('/__api/data/')) {
        const file = reqPath.replace('/__api/data/', '');
        if (!ALLOWED_DATA.has(file)) return sendJson(res, 404, { error: 'Unknown data file.' });
        const full = path.join(DATA_DIR, file);
        if (req.method === 'GET') {
          return sendJson(res, 200, JSON.parse(fs.readFileSync(full, 'utf8')));
        }
        if (req.method === 'POST') {
          const parsed = JSON.parse(await readBody(req));
          const errMsg = validateData(file, parsed);
          if (errMsg) return sendJson(res, 400, { error: errMsg });
          fs.writeFileSync(full, `${JSON.stringify(parsed, null, 2)}\n`, 'utf8');
          const build = await runScript('build.js');
          return sendJson(res, 200, { ok: true, file, build });
        }
      }

      // GET /__api/posts
      if (reqPath === '/__api/posts' && req.method === 'GET') {
        return sendJson(res, 200, listPosts());
      }

      // POST /__api/posts (create new post)
      if (reqPath === '/__api/posts' && req.method === 'POST') {
        const payload = JSON.parse(await readBody(req));
        const rawSlug = String(payload.slug || payload.title || '')
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-+|-+$/g, '');
        const target = safeSlug(rawSlug);
        if (!target) return sendJson(res, 400, { error: 'Invalid title or slug.' });
        if (fs.existsSync(target.dir)) return sendJson(res, 409, { error: `Post "${target.slug}" already exists.` });
        fs.mkdirSync(target.dir, { recursive: true });
        const mdFile = path.join(target.dir, 'index.md');
        const meta = {
          title: payload.title || target.slug,
          subtitle: payload.subtitle || '',
          type: payload.type === 'observation' ? 'observation' : 'article',
          date: payload.date || new Date().toISOString(),
          tags: payload.tags || [],
          published: Boolean(payload.published),
        };
        const body = payload.body || `Write your ${meta.type} here.\n`;
        fs.writeFileSync(mdFile, `${serializeFrontmatter(meta)}\n${body}`, 'utf8');
        const build = await runScript('build.js');
        return sendJson(res, 201, { ok: true, slug: target.slug, build });
      }

      // POST /__api/posts/<slug>/upload (save image asset into post directory)
      if (reqPath.startsWith('/__api/posts/') && reqPath.endsWith('/upload') && req.method === 'POST') {
        const rawSlug = reqPath.slice('/__api/posts/'.length, -'/upload'.length);
        const target = safeSlug(rawSlug);
        if (!target || !fs.existsSync(target.dir)) return sendJson(res, 404, { error: 'Post not found.' });
        const payload = JSON.parse(await readBody(req, 8 * 1024 * 1024));
        const match = String(payload.dataUrl || '').match(/^data:(image\/(?:png|jpeg|webp|gif));base64,([A-Za-z0-9+/=]+)$/);
        if (!match) return sendJson(res, 400, { error: 'Only PNG, JPEG, WebP, or GIF images are allowed.' });
        const extMap = { 'image/png': '.png', 'image/jpeg': '.jpg', 'image/webp': '.webp', 'image/gif': '.gif' };
        const base = path.parse(String(payload.filename || 'image')).name
          .toLowerCase().replace(/[^a-z0-9_-]+/g, '-').replace(/^-+|-+$/g, '') || `img-${Date.now()}`;
        const fileName = `${base}${extMap[match[1]]}`;
        const dest = path.resolve(target.dir, fileName);
        if (!dest.startsWith(target.dir + path.sep)) return sendJson(res, 400, { error: 'Invalid filename.' });
        const buf = Buffer.from(match[2], 'base64');
        if (buf.length > 5 * 1024 * 1024) return sendJson(res, 400, { error: 'Image must be <= 5 MB.' });
        fs.writeFileSync(dest, buf);
        return sendJson(res, 201, { ok: true, filename: fileName, markdown: `![${base}](./${fileName})` });
      }

      // GET / POST / DELETE /__api/posts/<slug>
      if (reqPath.startsWith('/__api/posts/')) {
        const rawSlug = reqPath.replace('/__api/posts/', '');
        const target = safeSlug(rawSlug);
        if (!target) return sendJson(res, 400, { error: 'Invalid slug.' });
        const mdFile = ['index.md', 'index.mdx'].map((f) => path.join(target.dir, f)).find((f) => fs.existsSync(f));
        if (!mdFile) return sendJson(res, 404, { error: 'Post not found.' });

        if (req.method === 'GET') {
          const { data, body } = parseFrontmatter(fs.readFileSync(mdFile, 'utf8'));
          return sendJson(res, 200, { slug: target.slug, file: path.basename(mdFile), meta: data, body });
        }
        if (req.method === 'POST') {
          const payload = JSON.parse(await readBody(req));
          const meta = { ...(payload.meta || {}) };
          const body = String(payload.body || '');
          fs.writeFileSync(mdFile, `${serializeFrontmatter(meta)}\n${body.trimEnd()}\n`, 'utf8');
          const build = await runScript('build.js');
          return sendJson(res, 200, { ok: true, slug: target.slug, build });
        }
        if (req.method === 'DELETE') {
          fs.rmSync(target.dir, { recursive: true, force: true });
          const build = await runScript('build.js');
          return sendJson(res, 200, { ok: true, slug: target.slug, build });
        }
      }

      // POST /__api/preview (render live Markdown preview using exact site compiler)
      if (reqPath === '/__api/preview' && req.method === 'POST') {
        const payload = JSON.parse(await readBody(req));
        const slug = String(payload.slug || '');
        const html = renderMarkdown(String(payload.body || ''), {
          resolveImage: (ref) => {
            if (/^https?:\/\//i.test(ref)) return { src: ref, attrs: '' };
            const base = path.parse(ref).name;
            const outName = `${slug}-${base}.webp`.replace(/[^a-zA-Z0-9._-]/g, '-');
            if (slug && fs.existsSync(path.join(PUB_DIR, 'assets', 'images', outName))) {
              return { src: `/assets/images/${outName}`, attrs: '' };
            }
            return { src: ref, attrs: '' };
          },
        });
        return sendJson(res, 200, { html });
      }

      // POST /__api/sync-substack
      if (reqPath === '/__api/sync-substack' && req.method === 'POST') {
        const sync = await runScript('sync-substack.js');
        const build = await runScript('build.js');
        return sendJson(res, 200, { ok: true, sync, build });
      }

      // POST /__api/rebuild
      if (reqPath === '/__api/rebuild' && req.method === 'POST') {
        const build = await runScript('build.js');
        return sendJson(res, 200, { ok: true, build });
      }

      return sendJson(res, 404, { error: 'Unknown API endpoint.' });
    } catch (err) {
      return sendJson(res, 500, { error: String(err.message || err) });
    }
  }

  serveStatic(req, res, reqPath);
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`Site live at   http://127.0.0.1:${PORT}/`);
  console.log(`Local Studio   http://127.0.0.1:${PORT}/__studio/`);
});
