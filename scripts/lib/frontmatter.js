/**
 * Zero-dependency YAML frontmatter parser tailored for blog post Markdown files.
 * Handles strings (quoted/unquoted), booleans, numbers, inline arrays ([a, b]),
 * and block lists (- item).
 */
function unquote(val) {
  const s = val.trim();
  if ((s.startsWith('"') && s.endsWith('"')) || (s.startsWith("'") && s.endsWith("'"))) {
    const inner = s.slice(1, -1);
    return s.startsWith('"') ? inner.replace(/\\"/g, '"').replace(/\\\\/g, '\\') : inner;
  }
  return s;
}

function parseScalar(raw) {
  const s = raw.trim();
  if (s === '' || s === 'null' || s === '~') return null;
  if (s === 'true') return true;
  if (s === 'false') return false;
  if (s.startsWith('[') && s.endsWith(']')) {
    const inner = s.slice(1, -1).trim();
    if (!inner) return [];
    return inner.split(',').map((item) => unquote(item)).filter(Boolean);
  }
  if (/^-?\d+(\.\d+)?$/.test(s)) return Number(s);
  return unquote(s);
}

function parseFrontmatter(raw) {
  const text = raw.replace(/\r\n/g, '\n');
  if (!text.startsWith('---\n')) {
    return { data: {}, body: text };
  }
  const endIdx = text.indexOf('\n---\n', 4);
  if (endIdx === -1) {
    if (text.endsWith('\n---')) {
      return { data: parseYamlLines(text.slice(4, -4)), body: '' };
    }
    return { data: {}, body: text };
  }
  const yamlBlock = text.slice(4, endIdx);
  const body = text.slice(endIdx + 5);
  return { data: parseYamlLines(yamlBlock), body };
}

function parseYamlLines(block) {
  const data = {};
  const lines = block.split('\n');
  let activeKey = null;

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;

    const listMatch = line.match(/^\s+-\s+(.*)$/);
    if (listMatch && activeKey) {
      if (!Array.isArray(data[activeKey])) data[activeKey] = [];
      data[activeKey].push(unquote(listMatch[1]));
      continue;
    }

    const kvMatch = line.match(/^([A-Za-z0-9_-]+)\s*:\s*(.*)$/);
    if (kvMatch) {
      const key = kvMatch[1];
      const rest = kvMatch[2].trim();
      if (rest === '') {
        data[key] = [];
        activeKey = key;
      } else {
        data[key] = parseScalar(rest);
        activeKey = null;
      }
    }
  }
  return data;
}

module.exports = { parseFrontmatter };
