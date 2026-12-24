/**
 * Zero-dependency Markdown -> HTML compiler covering all constructs used across
 * articles, notes, and technical tutorials. Tokenizes code spans, images, and
 * links before emphasis passes so nested characters/URLs never corrupt HTML.
 */
function sanitizeUrl(raw, { allowMailto = true, allowRelative = true } = {}) {
  const s = String(raw || '').replace(/[\u0000-\u001f\u007f]/g, '').trim();
  if (!s) return '';
  if (s.startsWith('#') || s.startsWith('?') || s.startsWith('/') || s.startsWith('./') || s.startsWith('../')) {
    return allowRelative ? s : '';
  }
  const schemeMatch = s.match(/^([a-zA-Z][a-zA-Z0-9+.-]*):/);
  if (!schemeMatch) {
    return allowRelative ? s : '';
  }
  const scheme = schemeMatch[1].toLowerCase();
  if (scheme === 'http' || scheme === 'https') return s;
  if (allowMailto && (scheme === 'mailto' || scheme === 'tel')) return s;
  return '';
}

function highlightCode(code, lang) {
  const l = String(lang || '').toLowerCase();
  if (!l || l === 'text' || l === 'txt') return escapeHtml(code);
  const isShell = /^(sh|bash|zsh|shell|console)$/.test(l);
  const isJs = /^(js|jsx|ts|tsx|javascript|typescript|json)$/.test(l);
  const isIni = /^(ini|gitconfig|toml|yaml|yml)$/.test(l);
  if (!isShell && !isJs && !isIni) return escapeHtml(code);

  const tokenRe = isShell
    ? /(#[^\n]*)|("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*')|(\$\s)|(--?[a-zA-Z0-9_-]+)|(\$[A-Za-z_][A-Za-z0-9_]*|\$\{[^}]+\})/g
    : isIni
      ? /(#[^\n]*|;[^\n]*)|(\[[^\]]+\])|("(?:\\.|[^"\\])*")|(\b(?:true|false)\b)|(^|\n)([A-Za-z_][A-Za-z0-9_.-]*(?=\s*=))/g
      : /(\/\/[^\n]*|\/\*[\s\S]*?\*\/)|("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|`(?:\\.|[^`\\])*`)|(\b(?:const|let|var|function|return|import|export|from|default|if|else|for|while|class|extends|new|async|await|try|catch|throw|true|false|null|undefined|typeof|in|of)\b)|(\b\d+(?:\.\d+)?\b)/g;

  let out = '';
  let last = 0;
  let m;
  while ((m = tokenRe.exec(code)) !== null) {
    if (m.index > last) out += escapeHtml(code.slice(last, m.index));
    if (isShell) {
      if (m[1]) out += `<span class="tk-c">${escapeHtml(m[1])}</span>`;
      else if (m[2]) out += `<span class="tk-s">${escapeHtml(m[2])}</span>`;
      else if (m[3]) out += `<span class="tk-p">${escapeHtml(m[3])}</span>`;
      else if (m[4]) out += `<span class="tk-k">${escapeHtml(m[4])}</span>`;
      else if (m[5]) out += `<span class="tk-n">${escapeHtml(m[5])}</span>`;
    } else if (isIni) {
      if (m[1]) out += `<span class="tk-c">${escapeHtml(m[1])}</span>`;
      else if (m[2]) out += `<span class="tk-k">${escapeHtml(m[2])}</span>`;
      else if (m[3]) out += `<span class="tk-s">${escapeHtml(m[3])}</span>`;
      else if (m[4]) out += `<span class="tk-n">${escapeHtml(m[4])}</span>`;
      else if (m[6]) out += `${escapeHtml(m[5] || '')}<span class="tk-p">${escapeHtml(m[6])}</span>`;
    } else {
      if (m[1]) out += `<span class="tk-c">${escapeHtml(m[1])}</span>`;
      else if (m[2]) out += `<span class="tk-s">${escapeHtml(m[2])}</span>`;
      else if (m[3]) out += `<span class="tk-k">${escapeHtml(m[3])}</span>`;
      else if (m[4]) out += `<span class="tk-n">${escapeHtml(m[4])}</span>`;
    }
    last = tokenRe.lastIndex;
  }
  if (last < code.length) out += escapeHtml(code.slice(last));
  return out;
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function slugifyHeading(text) {
  return text
    .toLowerCase()
    .replace(/<[^>]+>/g, '')
    .replace(/&[a-z0-9#]+;/gi, '')
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');
}

function parseInline(raw, resolveImage) {
  const tokens = [];
  const stash = (html) => {
    const idx = tokens.length;
    tokens.push(html);
    return `\u0000TOK${idx}\u0000`;
  };

  let text = String(raw);

  // 1. Stash inline code spans first
  text = text.replace(/`([^`]+)`/g, (_, code) => (
    stash(`<code class="nr-inline-code">${escapeHtml(code)}</code>`)
  ));

  // 2. Stash images before links (using non-nested alt safely)
  text = text.replace(/!\[([^\]]*)\]\(([^)\s]+)(?:\s+"([^"]*)")?\)/g, (_, alt, src, title) => {
    const cleanSrc = sanitizeUrl(src, { allowMailto: false, allowRelative: true });
    if (!cleanSrc) return escapeHtml(alt || '');
    const resolved = resolveImage ? resolveImage(cleanSrc, alt, title || '') : { src: cleanSrc, attrs: '' };
    const safeAlt = escapeHtml(alt || 'Article illustration');
    const titleAttr = title ? ` title="${escapeHtml(title)}"` : '';
    const cap = alt && !/^asset-\d+|^cover\./i.test(alt)
      ? `<figcaption>${escapeHtml(alt)}</figcaption>`
      : '';
    const imgHtml = `<img src="${escapeHtml(resolved.src)}" alt="${safeAlt}"${titleAttr}${resolved.attrs || ' loading="lazy" decoding="async"'} />`;
    return stash(`<figure class="nr-figure">${imgHtml}${cap}</figure>`);
  });

  // 3. Stash links safely (reject unsafe schemes, avoid double-escaping URLs containing &)
  text = text.replace(/\[([^\]]+)\]\(([^)\s]+)(?:\s+"([^"]*)")?\)/g, (_, label, url, title) => {
    const cleanUrl = sanitizeUrl(url, { allowMailto: true, allowRelative: true });
    let safeLabel = escapeHtml(label);
    safeLabel = safeLabel.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
    safeLabel = safeLabel.replace(/^_([^_]+)_$/, '<em>$1</em>');
    safeLabel = safeLabel.replace(/^\*([^*]+)\*$/, '<em>$1</em>');
    if (!cleanUrl) return stash(safeLabel);
    const isExt = /^https?:\/\//i.test(cleanUrl);
    const titleAttr = title ? ` title="${escapeHtml(title)}"` : '';
    const extAttrs = isExt ? ' target="_blank" rel="noopener noreferrer"' : '';
    return stash(`<a href="${escapeHtml(cleanUrl)}"${titleAttr}${extAttrs}>${safeLabel}</a>`);
  });

  // 4. Escape remaining raw prose HTML (<href>, <component-name>, etc.)
  text = escapeHtml(text);

  // 5. Bold, italic, strikethrough
  text = text.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  text = text.replace(/~~([^~]+)~~/g, '<del>$1</del>');
  text = text.replace(/(^|[\s(>])\*([^*\n]+)\*(?=[\s.,;:!?<)]|$)/g, '$1<em>$2</em>');
  text = text.replace(/(^|[\s(>])_([^_\n]+)_(?=[\s.,;:!?<)]|$)/g, '$1<em>$2</em>');

  // 6. Restore stashed HTML tokens (twice in case links wrapped tokens)
  text = text.replace(/\u0000TOK(\d+)\u0000/g, (_, idx) => tokens[Number(idx)]);
  text = text.replace(/\u0000TOK(\d+)\u0000/g, (_, idx) => tokens[Number(idx)]);

  return text;
}

function isBlockStart(line) {
  return (
    /^```/.test(line) ||
    /^#{1,6}\s+/.test(line) ||
    /^>\s?/.test(line) ||
    /^(-{3,}|\*{3,}|_{3,})\s*$/.test(line.trim()) ||
    /^\s*[-*+]\s+/.test(line) ||
    /^\s*\d+\.\s+/.test(line)
  );
}

function renderMarkdown(markdown, options = {}) {
  const resolveImage = options.resolveImage || null;
  const lines = String(markdown || '').replace(/\r\n/g, '\n').split('\n');
  const out = [];
  const usedIds = new Set();

  // Compute minimum heading level so articles never skip from h1 -> h3 (e.g. Medium exports)
  let minHeading = 6;
  let inCodeScan = false;
  for (const ln of lines) {
    if (/^```/.test(ln)) { inCodeScan = !inCodeScan; continue; }
    if (inCodeScan) continue;
    const hm = ln.match(/^(#{1,6})\s+/);
    if (hm) minHeading = Math.min(minHeading, hm[1].length);
  }
  const headingShift = minHeading > 2 ? minHeading - 2 : 0;

  let i = 0;

  while (i < lines.length) {
    const line = lines[i];

    if (!line.trim()) {
      i += 1;
      continue;
    }

    const fenceMatch = line.match(/^```(\S*)\s*$/);
    if (fenceMatch) {
      const lang = fenceMatch[1] || '';
      const codeLines = [];
      i += 1;
      while (i < lines.length && !/^```\s*$/.test(lines[i])) {
        codeLines.push(lines[i]);
        i += 1;
      }
      if (i < lines.length) i += 1;
      const langBadge = lang ? `<span class="nr-code-lang nr-mono">${escapeHtml(lang)}</span>` : '<span></span>';
      const highlightedCode = highlightCode(codeLines.join('\n'), lang);
      out.push(
        `<div class="nr-code-block">` +
          `<div class="nr-code-head">${langBadge}<button type="button" class="nr-code-copy nr-mono" data-copy-code aria-label="Copy code">Copy</button></div>` +
          `<pre class="nr-mono"><code${lang ? ` class="language-${escapeHtml(lang)}"` : ''}>${highlightedCode}</code></pre>` +
        `</div>`
      );
      continue;
    }

    if (/^(-{3,}|\*{3,}|_{3,})\s*$/.test(line.trim())) {
      out.push('<hr class="nr-hr" />');
      i += 1;
      continue;
    }

    const headingMatch = line.match(/^(#{1,6})\s+(.*)$/);
    if (headingMatch) {
      const shifted = headingMatch[1].length - headingShift;
      const level = Math.min(6, Math.max(2, shifted));
      const cleanText = headingMatch[2].replace(/\s+>\s*$/, '').replace(/\u00a0/g, ' ').trim();
      const baseId = slugifyHeading(cleanText) || `section-${out.length}`;
      let id = baseId;
      let n = 2;
      while (usedIds.has(id)) {
        id = `${baseId}-${n}`;
        n += 1;
      }
      usedIds.add(id);
      out.push(`<h${level} id="${id}">${parseInline(cleanText, resolveImage)}</h${level}>`);
      i += 1;
      continue;
    }

    if (/^>\s?/.test(line)) {
      const qLines = [];
      while (i < lines.length && /^>\s?/.test(lines[i])) {
        qLines.push(lines[i].replace(/^>\s?/, ''));
        i += 1;
      }
      const qHtml = qLines
        .join('\n')
        .split(/\n{2,}/)
        .map((p) => `<p>${parseInline(p.replace(/\n/g, ' '), resolveImage)}</p>`)
        .join('');
      out.push(`<blockquote class="nr-quote">${qHtml}</blockquote>`);
      continue;
    }

    const ulMatch = line.match(/^(\s*)[-*+]\s+(.*)$/);
    const olMatch = line.match(/^(\s*)\d+\.\s+(.*)$/);
    if (ulMatch || olMatch) {
      const isOrdered = Boolean(olMatch);
      const tag = isOrdered ? 'ol' : 'ul';
      const items = [];
      while (i < lines.length) {
        const cur = lines[i];
        if (!cur.trim()) {
          if (i + 1 < lines.length && (isOrdered ? /^\s*\d+\.\s+/.test(lines[i + 1]) : /^\s*[-*+]\s+/.test(lines[i + 1]))) {
            i += 1;
            continue;
          }
          break;
        }
        const m = cur.match(isOrdered ? /^(\s*)\d+\.\s+(.*)$/ : /^(\s*)[-*+]\s+(.*)$/);
        if (!m) break;
        const indent = m[1].length;
        const htmlItem = parseInline(m[2].trim(), resolveImage);
        if (indent >= 2 && items.length > 0) {
          items[items.length - 1].children.push(htmlItem);
        } else {
          items.push({ text: htmlItem, children: [] });
        }
        i += 1;
      }
      const listHtml = items
        .map((it) => {
          const sub = it.children.length
            ? `<ul>${it.children.map((c) => `<li>${c}</li>`).join('')}</ul>`
            : '';
          return `<li>${it.text}${sub}</li>`;
        })
        .join('');
      out.push(`<${tag} class="nr-list">${listHtml}</${tag}>`);
      continue;
    }

    if (/^!\[[^\]]*\]\([^)]+\)\s*$/.test(line.trim())) {
      out.push(parseInline(line.trim(), resolveImage));
      i += 1;
      continue;
    }

    const pLines = [];
    while (i < lines.length && lines[i].trim() && !isBlockStart(lines[i])) {
      pLines.push(lines[i].trim());
      i += 1;
    }
    const paraText = pLines.join(' ').replace(/\u00a0/g, ' ');
    out.push(`<p>${parseInline(paraText, resolveImage)}</p>`);
  }

  return out.join('\n');
}

function estimateReadingMinutes(markdown) {
  const plain = String(markdown || '')
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/!\[.*?\]\(.*?\)/g, ' ')
    .replace(/[#>*_~`[\]()]/g, ' ');
  const words = plain.trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / 210));
}

module.exports = { renderMarkdown, escapeHtml, estimateReadingMinutes, sanitizeUrl };
