/**
 * Zero-framework static site builder for dhruvbarochiya.com
 * Generates pure HTML, CSS, minimal vanilla JS, RSS, sitemap, redirects,
 * and WebP-optimized images (when sharp is installed locally) into public/.
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { parseFrontmatter } = require('./lib/frontmatter');
const { renderMarkdown, escapeHtml, estimateReadingMinutes, sanitizeUrl } = require('./lib/markdown');
const { OG_SILK_DEFS, OG_SILK_MARKUP } = require('./lib/lorenz-path');

let sharp = null;
try {
  sharp = require('sharp');
} catch (_) {
  sharp = null;
}

const ROOT = process.cwd();
const DATA_DIR = path.join(ROOT, 'data');
const POSTS_DIR = path.join(ROOT, 'content', 'posts');
const ASSETS_SRC = path.join(ROOT, 'src', 'assets');
const OUT_DIR = path.join(ROOT, 'public');

const THEME_BOOT_SCRIPT = `<script>(function(){try{var s=localStorage.getItem('theme');var t=(s==='day'||s==='night')?s:(window.matchMedia&&window.matchMedia('(prefers-color-scheme: light)').matches?'day':'night');document.documentElement.dataset.theme=t;var m=document.querySelector('meta[name="theme-color"]');if(m)m.setAttribute('content',t==='day'?'#f6f6f2':'#090a0e');}catch(e){document.documentElement.dataset.theme='night';}})();</script>`;

const SEARCH_ICON = '<svg class="nr-search-icon" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>';
const SUN_ICON = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/></svg>';

function shortHash(buf) {
  return crypto.createHash('sha256').update(buf).digest('hex').slice(0, 8);
}

function minifyCss(css) {
  return String(css)
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/\s+/g, ' ')
    .replace(/\s*([{}:;,>~])\s*/g, '$1')
    .replace(/;}/g, '}')
    .trim();
}

function minifyJs(src) {
  // Safe comment & indentation stripper (preserves strings, template literals, and regexes)
  const s = String(src || '');
  let out = '';
  let i = 0;
  let mode = 'code'; // code | sq | dq | tpl | line | block
  while (i < s.length) {
    const ch = s[i];
    const next = s[i + 1];
    if (mode === 'code') {
      if (ch === "'" ) { mode = 'sq'; out += ch; i += 1; continue; }
      if (ch === '"') { mode = 'dq'; out += ch; i += 1; continue; }
      if (ch === '`') { mode = 'tpl'; out += ch; i += 1; continue; }
      if (ch === '/' && next === '*') { mode = 'block'; i += 2; continue; }
      if (ch === '/' && next === '/') {
        const prev = i > 0 ? s[i - 1] : '\n';
        if (prev === '\n' || prev === '\r' || prev === ' ' || prev === '\t' || prev === ';') {
          mode = 'line'; i += 2; continue;
        }
      }
      out += ch; i += 1; continue;
    }
    if (mode === 'sq' || mode === 'dq' || mode === 'tpl') {
      out += ch;
      if (ch === '\\' && next !== undefined) { out += next; i += 2; continue; }
      if ((mode === 'sq' && ch === "'") || (mode === 'dq' && ch === '"') || (mode === 'tpl' && ch === '`')) {
        mode = 'code';
      }
      i += 1; continue;
    }
    if (mode === 'line') {
      if (ch === '\n') { out += '\n'; mode = 'code'; }
      i += 1; continue;
    }
    if (mode === 'block') {
      if (ch === '*' && next === '/') { mode = 'code'; i += 2; continue; }
      i += 1; continue;
    }
  }
  return out
    .split('\n')
    .map((ln) => ln.trim())
    .filter(Boolean)
    .join('\n')
    .replace(/\n([}\]),;])/g, '$1')
    .replace(/([{\[(;,])\n/g, '$1');
}

function xmlEscape(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function wrapLines(text, maxChars = 34, maxLines = 3) {
  const words = String(text || '').trim().split(/\s+/).filter(Boolean);
  const lines = [];
  let cur = '';
  for (const w of words) {
    if (!cur) cur = w;
    else if ((cur + ' ' + w).length <= maxChars) cur += ' ' + w;
    else {
      lines.push(cur);
      cur = w;
      if (lines.length === maxLines - 1) break;
    }
  }
  if (cur && lines.length < maxLines) lines.push(cur);
  if (lines.length === maxLines && words.join(' ').length > lines.join(' ').length) {
    lines[maxLines - 1] = lines[maxLines - 1].replace(/[.,;:\s]*$/, '') + '…';
  }
  return lines;
}

async function generateOgCard(outRelPath, { eyebrow, title, subtitle, italicTitle = false }) {
  if (!sharp) return false;
  const fullOut = path.join(OUT_DIR, outRelPath);
  ensureDir(path.dirname(fullOut));
  const titleLines = wrapLines(title, italicTitle ? 28 : 24, 4);
  const subLines = wrapLines(subtitle, 56, 3);
  const isLong = titleLines.length > 2;
  const titleSize = italicTitle ? 48 : (titleLines.length >= 4 ? 38 : (isLong ? 42 : 48));
  const titleLh = titleLines.length >= 4 ? 46 : (isLong ? 50 : 58);
  const titleY = titleLines.length >= 4 ? 218 : (isLong ? 232 : 264);
  const subY = titleY + (titleLines.length - 1) * titleLh + (isLong ? 42 : 50);
  const ruleY = Math.min(480, subY + Math.max(0, subLines.length - 1) * 30 + 24);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630" fill="none">
    <defs>
      <radialGradient id="g" cx="77%" cy="50%" r="44%">
        <stop offset="0%" stop-color="#34d399" stop-opacity="0.16"/>
        <stop offset="62%" stop-color="#059669" stop-opacity="0.045"/>
        <stop offset="100%" stop-color="#050608" stop-opacity="0"/>
      </radialGradient>
      ${OG_SILK_DEFS}
    </defs>
    <rect width="1200" height="630" fill="#07090d"/>
    <rect width="1200" height="630" fill="url(#g)"/>
    <g transform="translate(724, 118) scale(0.394)">
      ${OG_SILK_MARKUP}
    </g>
    <rect x="64" y="64" width="1072" height="502" rx="22" fill="none" stroke="#ffffff" stroke-opacity="0.095" stroke-width="1.5"/>
    <text x="116" y="156" fill="#34d399" font-family="Menlo, ui-monospace, monospace" font-size="18" letter-spacing="2.6">+ ${xmlEscape(eyebrow)}</text>
    ${titleLines.map((ln, idx) => `<text x="114" y="${titleY + idx * titleLh}" fill="#f4f4f5" font-family="${italicTitle ? 'Georgia, serif' : 'Helvetica Neue, Helvetica, Arial, sans-serif'}" font-style="${italicTitle ? 'italic' : 'normal'}" font-weight="${italicTitle ? '400' : '700'}" font-size="${titleSize}" letter-spacing="${italicTitle ? '0' : '-1.1'}">${xmlEscape(ln)}</text>`).join('')}
    ${subLines.map((ln, idx) => `<text x="116" y="${subY + idx * 30}" fill="#a1a1aa" font-family="Helvetica Neue, Helvetica, Arial, sans-serif" font-size="21.5">${xmlEscape(ln)}</text>`).join('')}
    <line x1="116" y1="${ruleY}" x2="540" y2="${ruleY}" stroke="#ffffff" stroke-opacity="0.09" stroke-width="1"/>
    <text x="116" y="518" fill="#8b8b96" font-family="Menlo, ui-monospace, monospace" font-size="19">dhruvbarochiya.com</text>
  </svg>`;
  await sharp(Buffer.from(svg)).png({ compressionLevel: 9 }).toFile(fullOut);
  return true;
}

function cspMeta(site) {
  const gaScript = site.analyticsId ? ' https://www.googletagmanager.com' : '';
  const gaConnect = site.analyticsId
    ? ' https://www.googletagmanager.com https://www.google-analytics.com https://*.google-analytics.com https://analytics.google.com https://*.analytics.google.com https://www.google.com'
    : '';
  const policy = [
    "default-src 'self'",
    `script-src 'self' 'unsafe-inline'${gaScript}`,
    "style-src 'self' 'unsafe-inline'",
    `img-src 'self' data: https:`,
    `connect-src 'self'${gaConnect}`,
    "font-src 'self'",
    "base-uri 'self'",
    "form-action 'self'",
  ].join('; ');
  return `<meta http-equiv="Content-Security-Policy" content="${escapeHtml(policy)}" />`;
}

function safeJsonLd(obj) {
  return `<script type="application/ld+json">${JSON.stringify(obj).replace(/</g, '\\u003c')}</script>`;
}

function readJson(name) {
  return JSON.parse(fs.readFileSync(path.join(DATA_DIR, name), 'utf8'));
}

function ensureDir(dir) {
  fs.mkdirSync(dir, { recursive: true });
}

function writeOut(relPath, content) {
  const full = path.join(OUT_DIR, relPath);
  ensureDir(path.dirname(full));
  fs.writeFileSync(full, content);
}

function formatShortDate(iso) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return String(d.getUTCFullYear());
}

function formatFullDate(iso) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

function analyticsSnippet(site) {
  if (!site.analyticsId) return '';
  const id = escapeHtml(site.analyticsId);
  return `<script>(function(){var h=location.hostname;if(h==='localhost'||h==='127.0.0.1'||h==='')return;window.dataLayer=window.dataLayer||[];function g(){dataLayer.push(arguments);}window.gtag=g;g('js',new Date());g('config','${id}',{anonymize_ip:true,allow_google_signals:false,allow_ad_personalization_signals:false});var loaded=false;function load(){if(loaded)return;loaded=true;var s=document.createElement('script');s.async=true;s.src='https://www.googletagmanager.com/gtag/js?id=${id}';document.head.appendChild(s);}function defer(){if('requestIdleCallback' in window){requestIdleCallback(load,{timeout:3000});}else{setTimeout(load,2500);}}if(document.readyState==='complete'){defer();}else{window.addEventListener('load',defer,{once:true});}['pointerdown','keydown','scroll'].forEach(function(e){window.addEventListener(e,load,{once:true,passive:true});});})();</script>`;
}

function renderHead({ site, title, description, canonicalUrl, ogType = 'website', ogImagePath = '', ogCardType = 'summary_large_image', articleMeta = null, jsonLd = null, inlineCss, jsHref, noindex = false }) {
  const fullTitle = title ? `${title} · ${site.name}` : `${site.name} — ${site.role}`;
  const desc = description || site.description;
  const fallbackImg = sharp ? '/og-card.png' : '/favicon.svg';
  const ogImage = `${site.siteUrl}${ogImagePath || fallbackImg}`;
  const hasLargeOg = Boolean(sharp || ogImagePath);
  const twitterCard = hasLargeOg ? ogCardType : 'summary';
  return `<!DOCTYPE html>
<html lang="en" data-theme="night">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  ${cspMeta(site)}
  <title>${escapeHtml(fullTitle)}</title>
  <meta name="description" content="${escapeHtml(desc)}" />
  <meta name="theme-color" content="#090a0e" />
  ${noindex ? '<meta name="robots" content="noindex" />' : ''}
  ${canonicalUrl ? `<link rel="canonical" href="${escapeHtml(canonicalUrl)}" />` : ''}
  <link rel="icon" href="/favicon.ico" sizes="16x16 32x32 48x48" />
  <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
  <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
  <link rel="manifest" href="/manifest.webmanifest" />
  <link rel="alternate" type="application/rss+xml" title="${escapeHtml(site.name)} RSS" href="/rss.xml" />
  <meta property="og:site_name" content="${escapeHtml(site.name)}" />
  <meta property="og:title" content="${escapeHtml(fullTitle)}" />
  <meta property="og:description" content="${escapeHtml(desc)}" />
  <meta property="og:type" content="${escapeHtml(ogType)}" />
  ${canonicalUrl ? `<meta property="og:url" content="${escapeHtml(canonicalUrl)}" />` : ''}
  <meta property="og:image" content="${escapeHtml(ogImage)}" />
  ${hasLargeOg ? '<meta property="og:image:width" content="1200" /><meta property="og:image:height" content="630" />' : ''}
  ${articleMeta?.date ? `<meta property="article:published_time" content="${escapeHtml(articleMeta.date)}" />` : ''}
  ${(articleMeta?.tags || []).map((t) => `<meta property="article:tag" content="${escapeHtml(t)}" />`).join('')}
  <meta name="twitter:card" content="${escapeHtml(twitterCard)}" />
  <meta name="twitter:title" content="${escapeHtml(fullTitle)}" />
  <meta name="twitter:description" content="${escapeHtml(desc)}" />
  <meta name="twitter:image" content="${escapeHtml(ogImage)}" />
  ${jsonLd ? safeJsonLd(jsonLd) : ''}
  ${THEME_BOOT_SCRIPT}
  <style>${inlineCss}</style>
  <script src="${jsHref}" defer></script>
  ${analyticsSnippet(site)}
</head>`;
}

function renderFooter(site) {
  const year = new Date().getFullYear();
  return `<footer class="nr-site-footer nr-mono no-print">
  <span>© ${year} ${escapeHtml(site.name)}</span>
  <div class="nr-footer-links">
    <a href="/about/">About</a>
    <a href="${escapeHtml(site.social.substack)}" target="_blank" rel="noopener noreferrer">Substack ↗</a>
    <a href="${escapeHtml(site.social.github)}" target="_blank" rel="noopener noreferrer">GitHub</a>
    <a href="${escapeHtml(site.social.linkedin)}" target="_blank" rel="noopener noreferrer">LinkedIn</a>
    <a href="${escapeHtml(site.social.x)}" target="_blank" rel="noopener noreferrer">X</a>
    <a href="${escapeHtml(site.social.medium)}" target="_blank" rel="noopener noreferrer">Medium</a>
    <a href="${escapeHtml(site.social.coffee)}" target="_blank" rel="noopener noreferrer">Coffee</a>
    <a href="/rss.xml">RSS</a>
  </div>
</footer>`;
}

function renderUnifiedTopBar({ site, mode = 'home', activeTab = 'all', sticky = false, showProgress = false }) {
  const ticks = Array.from({ length: 16 }, () => '<span class="nr-tick"></span>').join('');
  const eyebrowHtml = mode === 'home'
    ? `<div class="nr-eyebrow nr-mono"><span><span class="nr-eyebrow-plus">+</span> ${escapeHtml(site.eyebrow)}</span><span class="nr-eyebrow-clock" data-ist-clock></span></div>`
    : `<a href="/" class="nr-eyebrow nr-eyebrow-link nr-mono"><span><span class="nr-eyebrow-plus">+</span> ${escapeHtml(site.name.toUpperCase())}</span><span class="nr-eyebrow-clock" data-ist-clock></span></a>`;

  const navItems = mode === 'home'
    ? `<button type="button" class="nr-tab${activeTab === 'all' ? ' is-active' : ''}" data-filter="all" aria-pressed="${activeTab === 'all'}">All</button>` +
      `<button type="button" class="nr-tab${activeTab === 'build' ? ' is-active' : ''}" data-filter="build" aria-pressed="${activeTab === 'build'}">Builds</button>` +
      `<button type="button" class="nr-tab${activeTab === 'blog' ? ' is-active' : ''}" data-filter="blog" aria-pressed="${activeTab === 'blog'}">Blog</button>` +
      `<button type="button" class="nr-tab${activeTab === 'about' ? ' is-active' : ''}" data-filter="about" aria-pressed="${activeTab === 'about'}">About</button>`
    : `<a href="/" class="nr-tab${activeTab === 'all' ? ' is-active' : ''}"${activeTab === 'all' ? ' aria-current="page"' : ''}>All</a>` +
      `<a href="/?tab=builds" class="nr-tab${activeTab === 'build' ? ' is-active' : ''}"${activeTab === 'build' ? ' aria-current="page"' : ''}>Builds</a>` +
      `<a href="/?tab=blog" class="nr-tab${activeTab === 'blog' ? ' is-active' : ''}"${activeTab === 'blog' ? ' aria-current="page"' : ''}>Blog</a>` +
      `<a href="/about/" class="nr-tab${activeTab === 'about' ? ' is-active' : ''}"${activeTab === 'about' ? ' aria-current="page"' : ''}>About</a>`;

  const inner = `<div class="nr-topbar-inner">
    ${eyebrowHtml}
    <div class="nr-nav-cluster">
      <div class="nr-nav-right">
        <div id="nr-ticks" class="nr-ticks" aria-hidden="true">${ticks}</div>
        <nav id="tab-strip" class="nr-tabs nr-mono" aria-label="Primary navigation">
          <span id="ruler-glider" class="nr-pill-glider" aria-hidden="true"></span>
          ${navItems}
        </nav>
      </div>
      <button type="button" class="nr-theme-btn" data-theme-toggle aria-label="Switch theme">${SUN_ICON}</button>
    </div>
  </div>`;

  if (sticky) {
    return `<header class="nr-topbar-sticky no-print">${inner}${showProgress ? '<div class="nr-progress-track"><div id="read-progress" class="nr-progress-fill"></div></div>' : ''}</header>`;
  }
  return `<header class="nr-topbar no-print">${inner}</header>`;
}

async function optimizeImage(srcFile, outRelPath, maxWidth = 1200) {
  const fullOut = path.join(OUT_DIR, outRelPath);
  ensureDir(path.dirname(fullOut));

  if (sharp) {
    try {
      const img = sharp(srcFile).rotate();
      const meta = await img.metadata();
      const ext = path.extname(outRelPath).toLowerCase();
      let pipeline = img.resize({ width: maxWidth, withoutEnlargement: true });
      if (ext === '.webp') {
        pipeline = pipeline.webp({ quality: 82 });
      } else if (ext === '.jpeg' || ext === '.jpg') {
        pipeline = pipeline.jpeg({ quality: 84, mozjpeg: true });
      } else if (ext === '.png') {
        pipeline = pipeline.png({ compressionLevel: 9 });
      }
      const info = await pipeline.toFile(fullOut);
      return {
        outRelPath,
        width: info.width || meta.width || null,
        height: info.height || meta.height || null,
        size: info.size || fs.statSync(fullOut).size,
      };
    } catch (_) {
      // Fallback to raw copy if sharp rejects format
    }
  }
  fs.copyFileSync(srcFile, fullOut);
  return { outRelPath, width: null, height: null, size: fs.statSync(fullOut).size };
}

function buildIco(entries) {
  // Multi-resolution PNG-in-ICO container (supported natively by Chrome, Firefox, Safari, Edge, Windows)
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(entries.length, 4);
  const dirs = [];
  const bodies = [];
  let offset = 6 + entries.length * 16;
  for (const { size, buf } of entries) {
    const dir = Buffer.alloc(16);
    dir.writeUInt8(size >= 256 ? 0 : size, 0);
    dir.writeUInt8(size >= 256 ? 0 : size, 1);
    dir.writeUInt8(0, 2);
    dir.writeUInt8(0, 3);
    dir.writeUInt16LE(1, 4);
    dir.writeUInt16LE(32, 6);
    dir.writeUInt32LE(buf.length, 8);
    dir.writeUInt32LE(offset, 12);
    dirs.push(dir);
    bodies.push(buf);
    offset += buf.length;
  }
  return Buffer.concat([header, ...dirs, ...bodies]);
}

function toFullBleedIconSvg(svg) {
  // Contract with src/assets/favicon.svg: keep the 3 squircle <rect> lines and
  // start mark geometry directly with <path (no wrapper <g>) so safe-zone scale(0.82) applies.
  const full = svg
    .replace(/<rect x="1\.5" y="1\.5" width="61" height="61" rx="15" stroke="[^"]*" stroke-width="[^"]*"\/>/, '')
    .replace(/<rect x="1\.5" y="1\.5" width="61" height="61" rx="15"/g, '<rect width="64" height="64"');
  // Apply Android/iOS maskable safe-zone padding so wingtips never clip circular masks
  return full
    .replace(/(<rect width="64" height="64"[^>]*\/>\s*)(<path[\s\S]*)(<\/svg>)/, '$1<g transform="translate(32 32) scale(0.82) translate(-32 -32)">$2</g>$3');
}

async function copyBrandAssets(site) {
  const srcFav = path.join(ASSETS_SRC, 'favicon.svg');
  if (fs.existsSync(srcFav)) {
    const svgText = fs.readFileSync(srcFav, 'utf8');
    fs.writeFileSync(path.join(OUT_DIR, 'favicon.svg'), svgText);

    if (sharp) {
      const squircleBuf = Buffer.from(svgText);
      const fullBleedBuf = Buffer.from(toFullBleedIconSvg(svgText));
      const [p16, p32, p48] = await Promise.all([
        sharp(squircleBuf).resize(16, 16).png({ compressionLevel: 9 }).toBuffer(),
        sharp(squircleBuf).resize(32, 32).png({ compressionLevel: 9 }).toBuffer(),
        sharp(squircleBuf).resize(48, 48).png({ compressionLevel: 9 }).toBuffer(),
        sharp(fullBleedBuf).resize(180, 180).png({ compressionLevel: 9 }).toFile(path.join(OUT_DIR, 'apple-touch-icon.png')),
        sharp(fullBleedBuf).resize(192, 192).png({ compressionLevel: 9 }).toFile(path.join(OUT_DIR, 'icon-192.png')),
        sharp(fullBleedBuf).resize(512, 512).png({ compressionLevel: 9 }).toFile(path.join(OUT_DIR, 'icon-512.png')),
      ]);
      fs.writeFileSync(
        path.join(OUT_DIR, 'favicon.ico'),
        buildIco([{ size: 16, buf: p16 }, { size: 32, buf: p32 }, { size: 48, buf: p48 }])
      );
    }
  }
  await generateOgCard('og-card.png', {
    eyebrow: site.eyebrow || site.role.toUpperCase(),
    title: site.name,
    subtitle: `${site.role} · Hewlett Packard Enterprise`,
    italicTitle: false,
  });
}

async function loadAndBuildPosts() {
  if (!fs.existsSync(POSTS_DIR)) return [];
  const entries = fs.readdirSync(POSTS_DIR, { withFileTypes: true }).filter((d) => d.isDirectory());
  const posts = [];

  for (const dir of entries) {
    const postDir = path.join(POSTS_DIR, dir.name);
    const mdFile = ['index.md', 'index.mdx']
      .map((f) => path.join(postDir, f))
      .find((f) => fs.existsSync(f));
    if (!mdFile) continue;

    const raw = fs.readFileSync(mdFile, 'utf8');
    const { data, body } = parseFrontmatter(raw);
    if (data.published === false) continue;

    const slug = dir.name;
    const imageMap = new Map();

    // Pre-optimize any referenced local images (e.g. ./asset.png)
    const imgRegex = /!\[[^\]]*\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g;
    let m;
    while ((m = imgRegex.exec(body)) !== null) {
      const ref = m[1];
      if (/^https?:\/\//i.test(ref) || imageMap.has(ref)) continue;
      const resolvedSrc = path.resolve(postDir, ref);
      if (!fs.existsSync(resolvedSrc) || !fs.statSync(resolvedSrc).isFile()) continue;

      const parsed = path.parse(resolvedSrc);
      const isConvertible = ['.png', '.jpg', '.jpeg'].includes(parsed.ext.toLowerCase());
      const useWebp = Boolean(sharp) && isConvertible;
      const outName = `${slug}-${parsed.name}${useWebp ? '.webp' : parsed.ext.toLowerCase()}`
        .replace(/[^a-zA-Z0-9._-]/g, '-');
      const outRel = `assets/images/${outName}`;
      const info = await optimizeImage(resolvedSrc, outRel, 1200);
      let srcset = '';
      if (useWebp && info.width && info.width > 720) {
        const variants = [];
        const outSmallName = `${slug}-${parsed.name}-640.webp`.replace(/[^a-zA-Z0-9._-]/g, '-');
        const small = await optimizeImage(resolvedSrc, `assets/images/${outSmallName}`, 640);
        variants.push(`/${small.outRelPath} ${small.width || 640}w`);
        if (info.width > 960) {
          const outMidName = `${slug}-${parsed.name}-900.webp`.replace(/[^a-zA-Z0-9._-]/g, '-');
          const mid = await optimizeImage(resolvedSrc, `assets/images/${outMidName}`, 900);
          variants.push(`/${mid.outRelPath} ${mid.width || 900}w`);
        }
        variants.push(`/${info.outRelPath} ${info.width}w`);
        srcset = variants.join(', ');
      }
      imageMap.set(ref, {
        src: `/${info.outRelPath}`,
        width: info.width,
        height: info.height,
        srcset,
      });
    }

    let imgIdx = 0;
    const htmlBody = renderMarkdown(body, {
      resolveImage: (ref) => {
        const isFirst = imgIdx === 0;
        imgIdx += 1;
        const loadAttrs = isFirst ? ' loading="eager" fetchpriority="high" decoding="async"' : ' loading="lazy" decoding="async"';
        const hit = imageMap.get(ref);
        if (!hit) return { src: ref, attrs: loadAttrs };
        const dims = hit.width && hit.height ? ` width="${hit.width}" height="${hit.height}"` : '';
        const resp = hit.srcset ? ` srcset="${hit.srcset}" sizes="(max-width: 720px) 100vw, 720px"` : '';
        return { src: hit.src, attrs: `${dims}${resp}${loadAttrs}` };
      },
    });

    const tags = Array.isArray(data.tags) ? data.tags.map(String) : [];
    const postType = data.type === 'observation' ? 'Observation' : 'Article';
    const redirects = Array.isArray(data.redirect_from) ? data.redirect_from : (data.redirect_from ? [data.redirect_from] : []);

    posts.push({
      slug,
      url: `/${slug}/`,
      title: String(data.title || slug).replace(/\u00a0/g, ' ').trim(),
      subtitle: String(data.subtitle || '').replace(/\u00a0/g, ' ').trim(),
      date: String(data.date || ''),
      when: formatShortDate(data.date),
      fullDate: formatFullDate(data.date),
      tags,
      badge: postType,
      canonicalLink: sanitizeUrl(data.canonical_link || '', { allowMailto: false, allowRelative: false }),
      archiveNote: data.archive_note ? String(data.archive_note).trim() : '',
      ogImagePath: '',
      readMinutes: estimateReadingMinutes(body),
      redirects,
      htmlBody,
    });
  }

  posts.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  return posts;
}

function renderLeftRail(site) {
  return `<div class="nr-mob-formula">
    <canvas class="nr-formula-canvas" data-formula-canvas role="button" tabindex="0" aria-label="Interactive complex math visualization"></canvas>
  </div>

  <div class="nr-mob-actions">
    <button type="button" class="nr-pill-cta nr-mono" data-copy-email="${escapeHtml(site.email)}">Reach out · Email</button>
    <div class="nr-mob-links nr-mono">
      <a href="${escapeHtml(site.social.substack)}" target="_blank" rel="noopener noreferrer" class="nr-text-link" style="color:inherit;">Substack ↗</a>
      <a href="${escapeHtml(site.social.github)}" target="_blank" rel="noopener noreferrer" style="text-decoration:none;">GitHub</a>
    </div>
  </div>

  <aside class="nr-left">
    <div class="nr-formula-rail">
      <canvas class="nr-formula-canvas" data-formula-canvas role="button" tabindex="0" aria-label="Interactive complex math visualization"></canvas>
    </div>

    <div class="nr-contact nr-mono">
      <button type="button" class="nr-email-btn nr-mono" data-copy-email="${escapeHtml(site.email)}">${escapeHtml(site.email)}</button>
      <div class="nr-links-row">
        <a href="${escapeHtml(site.social.substack)}" target="_blank" rel="noopener noreferrer">Substack ↗</a>
        <a href="${escapeHtml(site.social.github)}" target="_blank" rel="noopener noreferrer">GitHub</a>
        <a href="${escapeHtml(site.social.linkedin)}" target="_blank" rel="noopener noreferrer">LinkedIn</a>
      </div>
      <div class="nr-links-row nr-links-secondary">
        <a href="${escapeHtml(site.social.x)}" target="_blank" rel="noopener noreferrer">X</a>
        <a href="${escapeHtml(site.social.medium)}" target="_blank" rel="noopener noreferrer">Medium</a>
        <a href="${escapeHtml(site.social.coffee)}" target="_blank" rel="noopener noreferrer">Coffee</a>
        <a href="/rss.xml">RSS</a>
      </div>
    </div>

    <div id="lens-box" class="nr-lens">
      <div class="nr-lens-kicker nr-mono">
        <span class="pulse-dot" aria-hidden="true"></span>
        <span>NOW · <span data-ist-clock>IST</span></span>
      </div>
      <p class="nr-lens-text">${escapeHtml(site.now)}</p>
    </div>
  </aside>`;
}

function renderAboutPanel(site, hidden = true) {
  const expRows = site.experience.map((job) => `<div class="nr-row nr-row-static">
    <div class="nr-row-grid">
      <div class="nr-row-top-mob">
        <span class="nr-when nr-mono">${escapeHtml(job.period)}</span>
        <span class="nr-badge nr-badge-blog nr-mono">Work</span>
      </div>
      <span class="nr-when nr-mono nr-row-desktop-only">${escapeHtml(job.period.replace(' — Present', '+'))}</span>
      <div class="nr-row-main">
        <div class="nr-title">${escapeHtml(job.role)}</div>
        <div class="nr-sub">${escapeHtml(job.company)}${job.location ? ` · ${escapeHtml(job.location)}` : ''}</div>
        <ul class="nr-bullets">${job.highlights.map((h) => `<li>${escapeHtml(h)}</li>`).join('')}</ul>
      </div>
      <span class="nr-badge nr-badge-blog nr-mono nr-row-desktop-only">Work</span>
    </div>
  </div>`).join('\n');

  const stackRows = site.skills.map((g) => `<div class="nr-row nr-row-static">
    <div class="nr-row-grid">
      <div class="nr-row-top-mob">
        <span class="nr-when nr-mono">Stack</span>
      </div>
      <span class="nr-when nr-mono nr-row-desktop-only">Stack</span>
      <div class="nr-row-main">
        <div class="nr-title">${escapeHtml(g.category)}</div>
        <div class="nr-sub nr-mono" style="font-size:12.5px;">${escapeHtml(g.items.join(' · '))}</div>
      </div>
      <span class="nr-badge nr-badge-blog nr-mono nr-row-desktop-only">${g.items.length}</span>
    </div>
  </div>`).join('\n');

  const principlesHtml = (site.principles || []).length
    ? `<div class="nr-group-label nr-mono">Principles</div>
    <ul class="nr-principles">
      ${site.principles.map((p) => `<li>${escapeHtml(p)}</li>`).join('\n')}
    </ul>`
    : '';

  return `<section id="about-panel" class="nr-about-panel"${hidden ? ' hidden' : ''} aria-label="About">
    <div class="nr-prose-block">
      ${site.about.map((p) => `<p>${escapeHtml(p)}</p>`).join('\n')}
    </div>

    ${principlesHtml}

    <div class="nr-group-label nr-mono">Background</div>
    <div class="nr-stream">${expRows}</div>

    <div class="nr-group-label nr-mono">Stack</div>
    <div class="nr-stream">${stackRows}</div>
  </section>`;
}

function renderShellPage({ site, builds, writing, posts, inlineCss, jsHref, initialTab = 'all', title = '', description = '', canonicalUrl = '' }) {
  const isAbout = initialTab === 'about';

  // Preserve intentional order: recent 2026 builds (including PromptVault) -> Substack -> OSS -> archived posts
  const recentBuilds = builds.filter((b) => String(b.when) === '2026');
  const olderBuilds = builds.filter((b) => String(b.when) !== '2026');
  const feedItems = [];
  if (recentBuilds.length) feedItems.push({ kind: 'build', data: recentBuilds[0] });
  if (recentBuilds.length > 1) feedItems.push({ kind: 'build', data: recentBuilds[1] });
  if (recentBuilds.length > 2) recentBuilds.slice(2).forEach((b) => feedItems.push({ kind: 'build', data: b }));
  writing.forEach((w) => feedItems.push({ kind: 'external', data: w }));
  olderBuilds.forEach((b) => feedItems.push({ kind: 'build', data: b }));
  posts.forEach((p) => feedItems.push({ kind: 'post', data: p }));

  const rowsHtml = feedItems.map((item) => {
    if (item.kind === 'build') {
      const b = item.data;
      const search = `${b.title} ${b.summary} ${b.badge} ${b.when} ${b.why || ''} ${(b.tags || []).join(' ')} build tool open source`;
      return `<article class="nr-row" data-entry data-kind="build"
        data-search="${escapeHtml(search)}"
        data-lens-kicker="${escapeHtml(`${b.badge.toUpperCase()} · ${b.when}`)}"
        data-lens-title="${escapeHtml(b.title)}"
        data-lens-desc="${escapeHtml(b.why || b.summary)}"
        data-lens-meta="${escapeHtml(b.repoLabel || 'Open Source')}">
        <button type="button" class="nr-row-trigger" data-build-toggle aria-expanded="false">
          <div class="nr-row-grid">
            <div class="nr-row-top-mob">
              <span class="nr-when nr-mono">${escapeHtml(b.when)}</span>
              <span class="nr-badge nr-badge-build nr-mono">${escapeHtml(b.badge)} <span data-sign class="nr-arrow">+</span></span>
            </div>
            <span class="nr-when nr-mono nr-row-desktop-only">${escapeHtml(b.when)}</span>
            <div class="nr-row-main">
              <div class="nr-title">${escapeHtml(b.title)}</div>
              <div class="nr-sub">${escapeHtml(b.summary)}</div>
            </div>
            <span class="nr-badge nr-badge-build nr-mono nr-row-desktop-only">${escapeHtml(b.badge)} <span data-sign class="nr-arrow">+</span></span>
          </div>
        </button>
        <div class="nr-acc">
          <div>
            <div class="nr-acc-inner">
              ${b.why ? `<p class="nr-why">${escapeHtml(b.why)}</p>` : ''}
              ${b.snippet ? `<pre class="nr-pre-snip nr-mono">${escapeHtml(b.snippet)}</pre>` : ''}
              <div class="nr-acc-links nr-mono">
                ${sanitizeUrl(b.repoUrl, { allowMailto: false, allowRelative: false }) ? `<a href="${escapeHtml(sanitizeUrl(b.repoUrl, { allowMailto: false, allowRelative: false }))}" target="_blank" rel="noopener noreferrer">${escapeHtml(b.repoLabel || 'Repository')} ↗</a>` : `<span style="color:var(--faint);">${escapeHtml(b.statusNote || 'Active build')}</span>`}
                ${sanitizeUrl(b.demoUrl, { allowMailto: false, allowRelative: false }) ? `<a href="${escapeHtml(sanitizeUrl(b.demoUrl, { allowMailto: false, allowRelative: false }))}" target="_blank" rel="noopener noreferrer" aria-label="Live demo for ${escapeHtml(b.title)}">Live demo ↗</a>` : ''}
              </div>
            </div>
          </div>
        </div>
      </article>`;
    }

    if (item.kind === 'external') {
      const w = item.data;
      const safeExternal = sanitizeUrl(w.url, { allowMailto: false, allowRelative: true }) || '#';
      const search = `${w.title} ${w.summary} ${w.badge} ${w.when} ${(w.tags || []).join(' ')} blog substack`;
      return `<article class="nr-row" data-entry data-kind="blog"
        data-search="${escapeHtml(search)}"
        data-lens-kicker="${escapeHtml(`${w.badge.toUpperCase()} · ${w.when}`)}"
        data-lens-title="${escapeHtml(w.title)}"
        data-lens-desc="${escapeHtml(w.summary)}"
        data-lens-meta="${escapeHtml(w.meta || 'External')}">
        <a href="${escapeHtml(safeExternal)}" target="_blank" rel="noopener noreferrer" class="nr-row-trigger">
          <div class="nr-row-grid">
            <div class="nr-row-top-mob">
              <span class="nr-when nr-mono">${escapeHtml(w.when)}</span>
              <span class="nr-badge nr-badge-substack nr-mono">${escapeHtml(w.badge)} <span class="nr-arrow">↗</span></span>
            </div>
            <span class="nr-when nr-mono nr-row-desktop-only">${escapeHtml(w.when)}</span>
            <div class="nr-row-main">
              <div class="nr-title">${escapeHtml(w.title)}</div>
              <div class="nr-sub">${escapeHtml(w.summary)}</div>
            </div>
            <span class="nr-badge nr-badge-substack nr-mono nr-row-desktop-only">${escapeHtml(w.badge)} <span class="nr-arrow">↗</span></span>
          </div>
        </a>
      </article>`;
    }

    const p = item.data;
    const search = `${p.title} ${p.subtitle} ${p.badge} ${p.when} ${p.tags.join(' ')} blog article`;
    return `<article class="nr-row" data-entry data-kind="blog"
      data-search="${escapeHtml(search)}"
      data-lens-kicker="${escapeHtml(`${p.badge.toUpperCase()} · ${p.fullDate}`)}"
      data-lens-title="${escapeHtml(p.title)}"
      data-lens-desc="${escapeHtml(p.subtitle || `${p.readMinutes} min read`)}"
      data-lens-meta="${escapeHtml(`${p.readMinutes} min read${p.tags.length ? ` · ${p.tags.join(', ')}` : ''}`)}">
      <a href="${escapeHtml(p.url)}" class="nr-row-trigger">
        <div class="nr-row-grid">
          <div class="nr-row-top-mob">
            <span class="nr-when nr-mono">${escapeHtml(p.when)}</span>
            <span class="nr-badge nr-badge-blog nr-mono">${escapeHtml(p.badge)} <span class="nr-arrow">↗</span></span>
          </div>
          <span class="nr-when nr-mono nr-row-desktop-only">${escapeHtml(p.when)}</span>
          <div class="nr-row-main">
            <div class="nr-title">${escapeHtml(p.title)}</div>
            ${p.subtitle ? `<div class="nr-sub">${escapeHtml(p.subtitle)}</div>` : ''}
          </div>
          <span class="nr-badge nr-badge-blog nr-mono nr-row-desktop-only">${escapeHtml(p.badge)} <span class="nr-arrow">↗</span></span>
        </div>
      </a>
    </article>`;
  }).join('\n');

  const homeLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Person',
        name: site.name,
        url: `${site.siteUrl}/`,
        jobTitle: site.role,
        description: site.description,
        image: `${site.siteUrl}/og-card.png`,
        sameAs: Object.values(site.social || {}).filter(Boolean),
      },
      {
        '@type': 'WebSite',
        name: site.name,
        url: `${site.siteUrl}/`,
        description: site.description,
      },
    ],
  };

  return `${renderHead({ site, title, description: description || site.description, canonicalUrl: canonicalUrl || `${site.siteUrl}/`, jsonLd: homeLd, inlineCss, jsHref })}
<body data-tz="${escapeHtml(site.timezone || 'Asia/Kolkata')}" data-initial-tab="${escapeHtml(initialTab)}" data-site-name="${escapeHtml(site.name)}" data-site-role="${escapeHtml(site.role)}">
  <a href="#main-content" class="skip-link sr-only">Skip to content</a>
  <div id="global-shade" class="nr-pointer-shade" aria-hidden="true"></div>
  <div class="nr-shell">
    <div class="nr-container">
      ${renderUnifiedTopBar({ site, mode: 'home', activeTab: initialTab })}

      <section class="nr-hero">
        <h1 class="nr-name-title">${escapeHtml(site.name)} <span class="nr-serif-em">&mdash;&nbsp;${escapeHtml(site.tagline)}</span></h1>
        <p class="nr-hero-sub">
          Senior Software Engineer at Hewlett Packard Enterprise (HPE). I build internal developer platforms, CI/CD infrastructure, and grounded AI systems powered by RAG, context engineering, and MCP tooling — with notes here and on <a href="${escapeHtml(site.social.substack)}" target="_blank" rel="noopener noreferrer" class="nr-text-link">Substack ↗</a>.
        </p>
      </section>

      <div class="nr-body-grid">
        ${renderLeftRail(site)}

        <main id="main-content" style="min-width:0;">
          <div id="feed-panel"${isAbout ? ' hidden' : ''}>
            <div class="nr-search-bar">
              ${SEARCH_ICON}
              <input id="search-input" type="text" inputmode="search" enterkeyhint="search" class="nr-search-input" placeholder="Search builds, blog notes, tags..." aria-label="Search builds and blog posts" autocomplete="off" />
              <span id="search-meta" class="nr-search-meta nr-mono"></span>
              <button type="button" id="search-clear" class="nr-search-clear nr-mono">× Clear</button>
              <span id="search-kbd" class="nr-kbd nr-mono" aria-hidden="true">/</span>
            </div>

            <div id="stream-main" class="nr-stream">
              ${rowsHtml}
              <div id="stream-empty" class="nr-empty" hidden>
                <div style="font-size:14px;font-weight:500;color:var(--text);" data-empty-msg>No matching items.</div>
                <div style="font-size:12.5px;color:var(--muted);">Try another keyword or clear your filter.</div>
                <button type="button" id="empty-reset" class="nr-ghost-cta nr-mono" style="margin-top:4px;">Reset search &amp; show All</button>
              </div>
            </div>
          </div>

          ${renderAboutPanel(site, !isAbout)}
        </main>
      </div>
    </div>
    ${renderFooter(site)}
  </div>
</body>
</html>`;
}

function renderPostPage({ site, post, prev, next, inlineCss, jsHref }) {
  const canonical = post.canonicalLink || `${site.siteUrl}${post.url}`;
  const shareUrl = `${site.siteUrl}${post.url}`;
  const ogImg = post.ogImagePath ? `${site.siteUrl}${post.ogImagePath}` : `${site.siteUrl}${sharp ? '/og-card.png' : '/favicon.svg'}`;
  const postLd = {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline: post.title,
    description: post.subtitle || site.description,
    datePublished: post.date || undefined,
    dateModified: post.date || undefined,
    image: ogImg,
    keywords: post.tags.length ? post.tags.join(', ') : undefined,
    author: { '@type': 'Person', name: site.name, url: `${site.siteUrl}/` },
    mainEntityOfPage: { '@type': 'WebPage', '@id': shareUrl },
  };
  return `${renderHead({ site, title: post.title, description: post.subtitle || site.description, canonicalUrl: canonical, ogType: 'article', ogImagePath: post.ogImagePath, articleMeta: { date: post.date, tags: post.tags }, jsonLd: postLd, inlineCss, jsHref })}
<body data-tz="${escapeHtml(site.timezone || 'Asia/Kolkata')}">
  <a href="#main-content" class="skip-link sr-only">Skip to content</a>
  <div id="global-shade" class="nr-pointer-shade" aria-hidden="true"></div>
  <div class="nr-shell">
    ${renderUnifiedTopBar({ site, mode: 'page', activeTab: 'blog', sticky: true, showProgress: true })}
    <main id="main-content">
    <article class="nr-article">
      <header class="nr-article-head">
        <div class="nr-article-meta nr-mono">
          <span>${escapeHtml(post.fullDate)}</span>
          <span>·</span>
          <span>${post.readMinutes} min read</span>
          ${post.tags.length ? `<span>·</span><span>${escapeHtml(post.tags.join(', '))}</span>` : ''}
          <span>·</span>
          <button type="button" class="nr-meta-btn nr-mono" data-copy-url="${escapeHtml(shareUrl)}">Copy link</button>
        </div>
        <h1 class="nr-article-title">${escapeHtml(post.title)}</h1>
        ${post.subtitle ? `<p class="nr-article-sub">${escapeHtml(post.subtitle)}</p>` : ''}
      </header>

      ${post.archiveNote ? `<aside class="nr-archive-note nr-mono" role="note">${escapeHtml(post.archiveNote)}</aside>` : ''}

      <div class="nr-article-body">
        ${post.htmlBody}
      </div>

      <footer class="nr-article-foot">
        <div class="nr-signoff">
          <div class="nr-signoff-left">
            <span class="nr-signoff-name">${escapeHtml(site.name)}</span>
            <span class="nr-signoff-sep" aria-hidden="true">—</span>
            <span class="nr-signoff-links nr-mono">
              <a href="${escapeHtml(site.social.substack)}" target="_blank" rel="noopener noreferrer" class="nr-text-link">Substack ↗</a>
              <span aria-hidden="true">·</span>
              <button type="button" class="nr-btn-link" data-copy-email="${escapeHtml(site.email)}">Email</button>
              <span aria-hidden="true">·</span>
              <a href="/about/" class="nr-btn-link">About</a>
              <span aria-hidden="true">·</span>
              <a href="${escapeHtml(site.social.coffee)}" target="_blank" rel="noopener noreferrer" class="nr-btn-link">Coffee ↗</a>
            </span>
          </div>
          <button type="button" class="nr-btn-link nr-mono nr-signoff-top no-print" data-scroll-top>Top ↑</button>
        </div>

        <nav class="nr-adj-nav" aria-label="Adjacent posts">
          <div>${prev ? `<a href="${escapeHtml(prev.url)}" class="nr-adj-link"><span class="nr-adj-kicker nr-mono">← Previous</span><span class="nr-adj-title">${escapeHtml(prev.title)}</span></a>` : ''}</div>
          <div class="nr-adj-next">${next ? `<a href="${escapeHtml(next.url)}" class="nr-adj-link"><span class="nr-adj-kicker nr-mono">Next →</span><span class="nr-adj-title">${escapeHtml(next.title)}</span></a>` : ''}</div>
        </nav>
      </footer>
    </article>
    </main>
    ${renderFooter(site)}
  </div>
</body>
</html>`;
}

function renderNotFoundPage({ site, inlineCss, jsHref }) {
  return `${renderHead({ site, title: '404 — Not Found', description: 'Page not found.', inlineCss, jsHref, noindex: true })}
<body>
  <a href="#main-content" class="skip-link sr-only">Skip to content</a>
  <div id="global-shade" class="nr-pointer-shade" aria-hidden="true"></div>
  <div class="nr-shell">
    <div class="nr-container nr-subpage-container">
      ${renderUnifiedTopBar({ site, mode: 'page', activeTab: '' })}
      <main id="main-content" class="nr-article" style="text-align:center;padding-top:84px;">
        <div class="nr-mono" style="font-size:12px;color:var(--accent-text);margin-bottom:12px;">ERROR 404</div>
        <h1 class="nr-article-title">This page doesn&apos;t exist.</h1>
        <p class="nr-article-sub" style="margin-bottom:24px;">The link may have moved or been archived.</p>
        <a href="/" class="nr-pill-cta nr-mono">← Back to home</a>
      </main>
    </div>
    ${renderFooter(site)}
  </div>
</body>
</html>`;
}

function renderRedirectPage(site, targetUrl) {
  const absUrl = /^https?:\/\//i.test(targetUrl) ? targetUrl : `${site.siteUrl}${targetUrl}`;
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>Redirecting…</title>
  <meta http-equiv="refresh" content="0; url=${escapeHtml(targetUrl)}" />
  <link rel="canonical" href="${escapeHtml(absUrl)}" />
</head>
<body><p>Redirecting to <a href="${escapeHtml(targetUrl)}">${escapeHtml(targetUrl)}</a>…</p></body>
</html>`;
}

function renderRss(site, posts, writing = []) {
  const seen = new Set();
  const entries = [];

  for (const p of posts) {
    const link = `${site.siteUrl}${p.url}`;
    const ts = p.date ? new Date(p.date).getTime() : 0;
    if (seen.has(link)) continue;
    seen.add(link);
    entries.push({
      title: p.title,
      link,
      ts: Number.isNaN(ts) ? 0 : ts,
      pubDate: p.date && !Number.isNaN(ts) ? new Date(ts).toUTCString() : new Date().toUTCString(),
      description: p.subtitle || p.title,
      tags: p.tags || [],
    });
  }

  for (const w of writing) {
    const link = sanitizeUrl(w.url, { allowMailto: false, allowRelative: false });
    if (!link || !w.pubDate || seen.has(link)) continue;
    const ts = new Date(w.pubDate).getTime();
    if (Number.isNaN(ts)) continue;
    seen.add(link);
    entries.push({
      title: w.title,
      link,
      ts,
      pubDate: new Date(ts).toUTCString(),
      description: w.summary || w.title,
      tags: w.tags || [],
    });
  }

  entries.sort((a, b) => b.ts - a.ts);
  const latest = entries[0]?.pubDate || new Date().toUTCString();
  const items = entries.map((e) => {
    const cats = e.tags.map((t) => `\n      <category>${escapeHtml(t)}</category>`).join('');
    return `    <item>
      <title>${escapeHtml(e.title)}</title>
      <link>${escapeHtml(e.link)}</link>
      <guid isPermaLink="true">${escapeHtml(e.link)}</guid>
      <pubDate>${e.pubDate}</pubDate>
      <description>${escapeHtml(e.description)}</description>${cats}
    </item>`;
  }).join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${escapeHtml(site.name)}</title>
    <link>${escapeHtml(site.siteUrl)}/</link>
    <atom:link href="${escapeHtml(site.siteUrl)}/rss.xml" rel="self" type="application/rss+xml" />
    <description>${escapeHtml(site.description)}</description>
    <language>en</language>
    <lastBuildDate>${latest}</lastBuildDate>
${items}
  </channel>
</rss>`;
}

function renderSitemap(site, posts, writing = []) {
  const allDates = [
    ...posts.map((p) => p.date),
    ...writing.map((w) => w.pubDate),
  ]
    .map((d) => (d ? new Date(d).getTime() : NaN))
    .filter((ts) => !Number.isNaN(ts));
  const latestDay = allDates.length
    ? new Date(Math.max(...allDates)).toISOString().slice(0, 10)
    : new Date().toISOString().slice(0, 10);
  const entries = [
    { loc: '/', lastmod: latestDay },
    { loc: '/about/', lastmod: latestDay },
    ...posts.map((p) => ({
      loc: p.url,
      lastmod: p.date && !Number.isNaN(new Date(p.date).getTime()) ? new Date(p.date).toISOString().slice(0, 10) : latestDay,
    })),
  ];
  const body = entries.map((e) => `  <url><loc>${escapeHtml(`${site.siteUrl}${e.loc}`)}</loc><lastmod>${e.lastmod}</lastmod></url>`).join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${body}
</urlset>`;
}

function renderLlmsTxt(site, builds, writing, posts) {
  const safeBuildUrl = (b) =>
    sanitizeUrl(b.demoUrl, { allowMailto: false, allowRelative: false }) ||
    sanitizeUrl(b.repoUrl, { allowMailto: false, allowRelative: false }) ||
    `${site.siteUrl}/?tab=builds`;
  const lines = [
    `# ${site.name}`,
    '',
    `> ${site.description}`,
    '',
    `- Role: ${site.role} at Hewlett Packard Enterprise (HPE)`,
    `- Location: ${site.location}`,
    `- Website: ${site.siteUrl}/`,
    `- About: ${site.siteUrl}/about/`,
    `- RSS: ${site.siteUrl}/rss.xml`,
    `- GitHub: ${site.social.github}`,
    `- LinkedIn: ${site.social.linkedin}`,
    `- X: ${site.social.x}`,
    `- Substack: ${site.social.substack}`,
    '',
    '## Projects & Tools',
    ...builds.map((b) => `- [${b.title}](${safeBuildUrl(b)}): ${b.summary}`),
    '',
    '## External Writing (Substack)',
    ...writing.map((w) => {
      const u = sanitizeUrl(w.url, { allowMailto: false, allowRelative: true }) || site.siteUrl;
      return `- [${w.title}](${u}): ${w.summary}`;
    }),
    '',
    '## Articles',
    ...posts.map((p) => `- [${p.title}](${site.siteUrl}${p.url}) (${p.fullDate}): ${p.subtitle || ''}`),
    '',
  ];
  return lines.join('\n');
}

function renderManifest(site) {
  return JSON.stringify({
    name: site.name,
    short_name: site.name.split(/\s+/)[0] || site.name,
    description: site.description,
    start_url: '/',
    display: 'standalone',
    background_color: '#090a0e',
    theme_color: '#090a0e',
    icons: [
      { src: '/favicon.svg', sizes: 'any', type: 'image/svg+xml' },
      { src: '/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any maskable' },
      { src: '/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any maskable' },
    ],
  }, null, 2);
}

async function build() {
  const t0 = Date.now();
  const site = readJson('site.json');
  const builds = readJson('builds.json');
  const writing = readJson('writing.json');

  fs.rmSync(OUT_DIR, { recursive: true, force: true });
  ensureDir(OUT_DIR);

  // Minify CSS for zero render-blocking inline delivery; minify & hash JS for immutable cache
  const inlineCss = minifyCss(fs.readFileSync(path.join(ASSETS_SRC, 'styles.css'), 'utf8'));
  const jsBuf = Buffer.from(minifyJs(fs.readFileSync(path.join(ASSETS_SRC, 'app.js'), 'utf8')), 'utf8');
  const jsHref = `/assets/app.js?v=${shortHash(jsBuf)}`;
  writeOut('assets/app.js', jsBuf);

  await copyBrandAssets(site);
  const posts = await loadAndBuildPosts();
  for (const post of posts) {
    const ogRel = `assets/og/${post.slug.replace(/[^a-zA-Z0-9._-]/g, '-')}.png`;
    if (await generateOgCard(ogRel, {
      eyebrow: `${post.badge.toUpperCase()} · ${post.fullDate}`,
      title: post.title,
      subtitle: post.subtitle || `${post.readMinutes} min read`,
      italicTitle: false,
    })) {
      post.ogImagePath = `/${ogRel}`;
    }
  }

  writeOut('index.html', renderShellPage({ site, builds, writing, posts, inlineCss, jsHref, initialTab: 'all', canonicalUrl: `${site.siteUrl}/` }));
  writeOut('about/index.html', renderShellPage({ site, builds, writing, posts, inlineCss, jsHref, initialTab: 'about', title: 'About', description: `About ${site.name} — background, focus, experience, and stack.`, canonicalUrl: `${site.siteUrl}/about/` }));
  writeOut('404.html', renderNotFoundPage({ site, inlineCss, jsHref }));
  writeOut('manifest.webmanifest', renderManifest(site));
  writeOut('rss.xml', renderRss(site, posts, writing));
  writeOut('sitemap.xml', renderSitemap(site, posts, writing));
  writeOut('robots.txt', `User-agent: *\nAllow: /\nSitemap: ${site.siteUrl}/sitemap.xml\n`);
  writeOut('llms.txt', renderLlmsTxt(site, builds, writing, posts));

  const outResolved = path.resolve(OUT_DIR);
  posts.forEach((post, idx) => {
    const prev = idx < posts.length - 1 ? posts[idx + 1] : null;
    const next = idx > 0 ? posts[idx - 1] : null;
    writeOut(`${post.slug}/index.html`, renderPostPage({ site, post, prev, next, inlineCss, jsHref }));
    post.redirects.forEach((r) => {
      const clean = String(r).replace(/^\/+|\/+$/g, '');
      if (!clean || clean.includes('..') || clean.includes('\0')) return;
      const dest = path.resolve(outResolved, clean, 'index.html');
      if (!dest.startsWith(outResolved + path.sep)) return;
      writeOut(`${clean}/index.html`, renderRedirectPage(site, post.url));
    });
  });

  // Preserve standalone zero-framework interactive routes under public/
  const interactiveSrc = path.join(ROOT, 'src', 'interactive');
  if (fs.existsSync(interactiveSrc)) {
    fs.cpSync(interactiveSrc, OUT_DIR, { recursive: true });
  }

  const elapsed = Date.now() - t0;
  console.log(
    `Built ${posts.length} posts, ${builds.length} builds, About, RSS & sitemap into public/ in ${elapsed}ms` +
      (sharp ? ' (WebP image optimization enabled)' : ' (raw image copy — install sharp for WebP optimization)')
  );
}

build().catch((err) => {
  console.error(err);
  process.exit(1);
});
