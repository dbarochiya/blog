/**
 * Zero-dependency Substack archive + RSS -> data/writing.json sync script.
 * Fetches ALL published posts via Substack's public cursor-paginated archive API
 * (no 20-item RSS cap), falling back to /feed RSS if needed. Runs at build time
 * in CI (or locally via `npm run sync-substack`), NOT in visitors' browsers.
 */
const fs = require('fs');
const path = require('path');

const SUBSTACK_BASE = (process.env.SUBSTACK_URL || 'https://dbarochiya.substack.com').replace(/\/+$/, '');
const FEED_URL = process.env.SUBSTACK_FEED_URL || `${SUBSTACK_BASE}/feed`;
const OUT_FILE = path.join(process.cwd(), 'data', 'writing.json');
const MAX_ITEMS = Number(process.env.SUBSTACK_MAX_ITEMS || 100);

function decodeEntities(str) {
  return String(str || '')
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)));
}

function stripHtml(str) {
  return decodeEntities(str)
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function truncate(str, max = 160) {
  if (str.length <= max) return str;
  const cut = str.slice(0, max - 1);
  const lastSpace = cut.lastIndexOf(' ');
  return `${(lastSpace > 80 ? cut.slice(0, lastSpace) : cut).trim()}…`;
}

function extractTag(block, tagName) {
  const m = block.match(new RegExp(`<${tagName}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${tagName}>`, 'i'));
  return m ? m[1] : '';
}

function formatWhen(pubDate) {
  const d = new Date(pubDate);
  if (Number.isNaN(d.getTime())) return 'New';
  const nowYear = new Date().getUTCFullYear();
  if (d.getUTCFullYear() === nowYear) {
    return d.toLocaleDateString('en-US', { month: 'short', timeZone: 'UTC' }) + ' ' + String(d.getUTCFullYear()).slice(-2);
  }
  return String(d.getUTCFullYear());
}

function parseRss(xml) {
  const items = [];
  const matches = String(xml || '').match(/<item\b[\s\S]*?<\/item>/gi) || [];
  const seen = new Set();

  for (const block of matches) {
    const title = stripHtml(extractTag(block, 'title'));
    const url = decodeEntities(extractTag(block, 'link')).trim();
    const pubDate = decodeEntities(extractTag(block, 'pubDate')).trim();
    const rawDesc = extractTag(block, 'description');
    const summary = truncate(stripHtml(rawDesc), 155);
    if (!title || !url || seen.has(url)) continue;
    seen.add(url);

    const slug = url
      .replace(/^https?:\/\/[^/]+\/p\//i, '')
      .replace(/[^a-z0-9-]+/gi, '-')
      .replace(/^-+|-+$/g, '')
      .toLowerCase() || `substack-${items.length + 1}`;

    items.push({
      id: `substack-${slug}`,
      when: formatWhen(pubDate),
      badge: 'Substack',
      title,
      summary: summary || 'Read the full essay on Substack.',
      url,
      meta: 'dbarochiya.substack.com',
      pubDate: pubDate ? new Date(pubDate).toISOString() : '',
      tags: ['substack', 'essay', 'writing'],
    });

    if (items.length >= MAX_ITEMS) break;
  }

  return items;
}

async function fetchArchivePosts() {
  const collected = [];
  const seen = new Set();
  let cursor = null;

  for (let page = 0; page < 20 && collected.length < MAX_ITEMS; page += 1) {
    const qs = cursor ? `?sort=new&cursor=${encodeURIComponent(cursor)}` : '?sort=new';
    const res = await fetch(`${SUBSTACK_BASE}/api/v1/archive${qs}`, {
      headers: { 'User-Agent': 'dhruvbarochiya.com-static-sync/1.0' },
      signal: AbortSignal.timeout(10000),
    });
    if (!res.ok) throw new Error(`Archive API HTTP ${res.status}`);
    const payload = await res.json();
    const posts = Array.isArray(payload) ? payload : (payload.posts || []);
    if (!posts.length) break;

    for (const p of posts) {
      const url = String(p.canonical_url || `${SUBSTACK_BASE}/p/${p.slug}`).trim();
      const title = String(p.title || '').trim();
      if (!title || !url || seen.has(url)) continue;
      seen.add(url);
      const rawSummary = String(p.subtitle || p.truncated_body_text || p.description || '').replace(/\s+/g, ' ').trim();
      const pubDate = p.post_date || '';
      const slug = String(p.slug || url.replace(/^https?:\/\/[^/]+\/p\//i, ''))
        .replace(/[^a-z0-9-]+/gi, '-')
        .replace(/^-+|-+$/g, '')
        .toLowerCase() || `substack-${collected.length + 1}`;

      collected.push({
        id: `substack-${slug}`,
        when: formatWhen(pubDate),
        badge: 'Substack',
        title,
        summary: truncate(rawSummary, 155) || 'Read the full essay on Substack.',
        url,
        meta: new URL(SUBSTACK_BASE).hostname,
        pubDate: pubDate ? new Date(pubDate).toISOString() : '',
        tags: ['substack', 'essay', 'writing'],
      });
      if (collected.length >= MAX_ITEMS) break;
    }

    cursor = payload.nextCursor || null;
    if (!cursor) break;
  }

  return collected;
}

async function main() {
  if (process.env.RSS_TEST_XML_FILE) {
    const parsed = parseRss(fs.readFileSync(process.env.RSS_TEST_XML_FILE, 'utf8'));
    console.log(JSON.stringify(parsed, null, 2));
    return;
  }

  const existing = fs.existsSync(OUT_FILE)
    ? JSON.parse(fs.readFileSync(OUT_FILE, 'utf8'))
    : [];

  try {
    let fetched = [];
    let source = 'archive API';
    try {
      fetched = await fetchArchivePosts();
    } catch (apiErr) {
      source = 'RSS feed';
      const res = await fetch(FEED_URL, {
        headers: { 'User-Agent': 'dhruvbarochiya.com-static-sync/1.0' },
        signal: AbortSignal.timeout(10000),
      });
      if (!res.ok) throw new Error(`API: ${apiErr.message}; RSS: HTTP ${res.status}`);
      fetched = parseRss(await res.text());
    }

    if (!fetched.length) {
      console.log(`Substack ${source} returned 0 posts — keeping existing data/writing.json (${existing.length} entries).`);
      return;
    }

    // Preserve any manual non-Substack external links
    const manual = existing.filter((e) => !String(e.id || '').startsWith('substack-'));
    const next = [...fetched, ...manual];
    fs.writeFileSync(OUT_FILE, `${JSON.stringify(next, null, 2)}\n`, 'utf8');
    console.log(`Synced ${fetched.length} Substack post(s) via ${source} into data/writing.json (${next.length} total external items).`);
  } catch (err) {
    console.warn(`Substack sync skipped (${err.message}) — keeping existing data/writing.json (${existing.length} entries).`);
  }
}

if (require.main === module) {
  main();
}

module.exports = { parseRss };
