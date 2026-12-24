/**
 * Unified Pure-Node RK4 Lorenz Attractor Brand Asset Generator (x-z Butterfly View)
 * Parameters: sigma=10, rho=28, beta=8/3, dt=0.006, projection yaw=0°, pitch=0°
 *
 * Emits into repo:
 *   - src/assets/favicon.svg       (5-loop balanced x-z butterfly — razor crisp 16px..512px)
 *   - scripts/lib/lorenz-path.js   (11-loop silk x-z butterfly for og-card.png)
 *
 * Emits into BRAND_OUT_DIR (defaults to ./brand, outside git):
 *   - Common avatars (1024/400/512 PNG — emerald/cyan, emerald+gold nod, ivory day mode)
 *   - Seamless looping animated GIFs (256px & 512px, emerald/cyan & emerald+gold)
 *   - Master SVGs (dark, light, mono black/white, 40mm laser-engraving vector)
 *   - Print PNGs (2000px black/white), CR80 metallic NFC card SVG + PNG preview
 *   - X Banner (1500x500)
 *   - Complete Substack Branding Pack (brand/substack/*)
 */
const fs = require('fs');
const path = require('path');
const os = require('os');
const { execFileSync } = require('child_process');

let sharp = null;
try {
  sharp = require('sharp');
} catch (_) {
  sharp = null;
}

const OUT_KIT = process.env.BRAND_OUT_DIR || path.join(process.cwd(), 'brand');
const SUB_DIR = path.join(OUT_KIT, 'substack');
const ASSETS_DIR = path.join(process.cwd(), 'src', 'assets');

function rk4Step(s, dt = 0.006, sigma = 10, rho = 28, beta = 8 / 3) {
  const f = ([x, y, z]) => [
    sigma * (y - x),
    x * (rho - z) - y,
    x * y - beta * z,
  ];
  const k1 = f(s);
  const k2 = f([s[0] + 0.5 * dt * k1[0], s[1] + 0.5 * dt * k1[1], s[2] + 0.5 * dt * k1[2]]);
  const k3 = f([s[0] + 0.5 * dt * k2[0], s[1] + 0.5 * dt * k2[1], s[2] + 0.5 * dt * k2[2]]);
  const k4 = f([s[0] + dt * k3[0], s[1] + dt * k3[1], s[2] + dt * k3[2]]);
  return [
    s[0] + (dt / 6) * (k1[0] + 2 * k2[0] + 2 * k3[0] + k4[0]),
    s[1] + (dt / 6) * (k1[1] + 2 * k2[1] + 2 * k3[1] + k4[1]),
    s[2] + (dt / 6) * (k1[2] + 2 * k2[2] + 2 * k3[2] + k4[2]),
  ];
}

function integrateOrbit(warmup = 2400, totalSteps = 22000, dt = 0.006) {
  let s = [0.1, 0, 0];
  for (let i = 0; i < warmup; i += 1) s = rk4Step(s, dt);
  const out = [];
  for (let i = 0; i < totalSteps; i += 1) {
    s = rk4Step(s, dt);
    out.push(s);
  }
  return out;
}

// Iconic front x-z butterfly projection (yaw=0°, pitch=0° matches the classic Lorenz attractor silhouette)
function projectXZ(samples, yawDeg = 0, pitchDeg = 0) {
  const y = (yawDeg * Math.PI) / 180;
  const p = (pitchDeg * Math.PI) / 180;
  const cy = Math.cos(y);
  const sy = Math.sin(y);
  const cp = Math.cos(p);
  const sp = Math.sin(p);
  return samples.map(([sx, sy0, sz]) => {
    const rx = sx * cy - sy0 * sy;
    const ry = sx * sy + sy0 * cy;
    const rz = sz - 25;
    return [rx, -(rz * cp - ry * sp)];
  });
}

function normalizePoints(raw, boxSize = 1000, padding = 100, precision = 1) {
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  for (const [x, y] of raw) {
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
  }
  const w = maxX - minX;
  const h = maxY - minY;
  const scale = (boxSize - padding * 2) / Math.max(w, h);
  const ox = (boxSize - w * scale) / 2;
  const oy = (boxSize - h * scale) / 2;
  return raw.map(([x, y]) => [
    Number(((x - minX) * scale + ox).toFixed(precision)),
    Number(((y - minY) * scale + oy).toFixed(precision)),
  ]);
}

function toSmoothSvgPath(pts) {
  if (pts.length < 3) {
    return pts.reduce((acc, p, i) => `${acc}${i === 0 ? 'M' : 'L'}${p[0]} ${p[1]}`, '');
  }
  let d = `M${pts[0][0]} ${pts[0][1]}`;
  for (let i = 1; i < pts.length - 1; i += 1) {
    const mx = Number(((pts[i][0] + pts[i + 1][0]) / 2).toFixed(1));
    const my = Number(((pts[i][1] + pts[i + 1][1]) / 2).toFixed(1));
    d += `Q${pts[i][0]} ${pts[i][1]} ${mx} ${my}`;
  }
  const last = pts[pts.length - 1];
  return `${d}L${last[0]} ${last[1]}`;
}

function findBalancedWindow(proj, windowLen, targetCross, stride = 3) {
  let bestStart = 0;
  let bestScore = Infinity;
  for (let st = 0; st < proj.length - windowLen; st += 120) {
    let left = 0;
    let right = 0;
    let crossings = 0;
    let prevSign = Math.sign(proj[st][0]);
    for (let i = st; i < st + windowLen; i += stride) {
      const x = proj[i][0];
      if (x < 0) left += 1;
      else right += 1;
      const sg = Math.sign(x);
      if (sg !== 0 && sg !== prevSign) {
        crossings += 1;
        prevSign = sg;
      }
    }
    const balance = Math.abs(left - right) / (left + right);
    const score = balance * 3.0 + Math.abs(crossings - targetCross) * 0.25;
    if (score < bestScore) {
      bestScore = score;
      bestStart = st;
    }
  }
  const picked = [];
  for (let i = bestStart; i < bestStart + windowLen; i += stride) picked.push(proj[i]);
  return { picked, bestScore };
}

function splitPathSegments(pts, groups = 3) {
  const chunk = Math.floor(pts.length / groups);
  const segs = [];
  for (let g = 0; g < groups; g += 1) {
    const start = g * chunk;
    const end = g === groups - 1 ? pts.length : (g + 1) * chunk + 2;
    segs.push(toSmoothSvgPath(pts.slice(start, end)));
  }
  return segs;
}

function rulerTicksRing(cx = 500, cy = 500, r = 420, count = 24, stroke = 'rgba(255,255,255,0.13)') {
  const lines = [];
  for (let i = 0; i < count; i += 1) {
    const a = (i / count) * Math.PI * 2;
    const len = i % 6 === 0 ? 15 : (i % 3 === 0 ? 9 : 4.5);
    lines.push(
      `<line x1="${(cx + Math.cos(a) * r).toFixed(1)}" y1="${(cy + Math.sin(a) * r).toFixed(1)}" ` +
      `x2="${(cx + Math.cos(a) * (r + len)).toFixed(1)}" y2="${(cy + Math.sin(a) * (r + len)).toFixed(1)}" ` +
      `stroke="${stroke}" stroke-width="${i % 6 === 0 ? 2.4 : 1.4}" stroke-linecap="round"/>`
    );
  }
  return lines.join('\n  ');
}

function rulerTicksLine(x0, x1, y, count, color) {
  let out = '';
  for (let i = 0; i < count; i += 1) {
    const x = x0 + (i / (count - 1)) * (x1 - x0);
    const h = i % 4 === 0 ? 10 : 5;
    out += `<line x1="${x.toFixed(1)}" y1="${y}" x2="${x.toFixed(1)}" y2="${y - h}" stroke="${color}" stroke-width="${i % 4 === 0 ? 1.5 : 1}"/>`;
  }
  return out;
}

function layeredPaths(segs, palette = 'emerald', strokeBase = 7.5, glow = true) {
  const sets = {
    emerald: [
      { c: '#34d399', op: 0.28, w: 0.85 },
      { c: '#38bdf8', op: 0.62, w: 0.95 },
      { c: '#6ee7b7', op: 0.98, w: 1.15 },
    ],
    silk: [
      { c: '#10b981', op: 0.26, w: 0.72 },
      { c: '#34d399', op: 0.58, w: 0.88 },
      { c: '#38bdf8', op: 0.70, w: 0.92 },
      { c: '#a7f3d0', op: 0.96, w: 1.12 },
    ],
    gold: [
      { c: '#34d399', op: 0.34, w: 0.82 },
      { c: '#fbbf24', op: 0.68, w: 0.92 },
      { c: '#6ee7b7', op: 0.96, w: 1.12 },
    ],
    light: [
      { c: '#047857', op: 0.26, w: 0.75 },
      { c: '#0284c7', op: 0.55, w: 0.90 },
      { c: '#047857', op: 0.95, w: 1.12 },
    ],
  };
  const colors = sets[palette] || sets.emerald;
  return segs.map((d, i) => {
    const col = colors[Math.min(i, colors.length - 1)];
    const w = (strokeBase * col.w).toFixed(1);
    const halo = glow && i === segs.length - 1
      ? `<path d="${d}" fill="none" stroke="${col.c}" stroke-opacity="0.22" stroke-width="${(strokeBase * col.w * 2.6).toFixed(1)}" stroke-linecap="round" stroke-linejoin="round"/>`
      : '';
    return `${halo}<path d="${d}" fill="none" stroke="${col.c}" stroke-opacity="${col.op}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
  }).join('\n  ');
}

function writeFile(filePath, content) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, content, 'utf8');
}

async function renderPng(svg, outPath, w, h) {
  if (!sharp) return;
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  await sharp(Buffer.from(svg), { density: 144 })
    .resize(w, h)
    .png({ compressionLevel: 9 })
    .toFile(outPath);
}

async function renderAnimatedGif(rawPts, outPath, { size = 256, fps = 24, frames = 72, palette = 'emerald', strokeScale = 1 } = {}) {
  if (!sharp) return false;
  try {
    execFileSync('ffmpeg', ['-version'], { stdio: 'ignore' });
  } catch (_) {
    return false;
  }

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'lorenz-xz-gif-'));
  const scaled = normalizePoints(rawPts, size, Math.round(size * 0.12), 1);
  const ghostD = toSmoothSvgPath(scaled);
  const n = scaled.length;
  const tailLen = Math.round(n * 0.28);
  const coreW = Math.max(1.3, size * 0.0062 * strokeScale);
  const glowW = coreW * 3.0;
  const headR = Math.max(2.6, size * 0.012);
  const isGold = palette === 'gold';
  const farColor = isGold ? 'rgba(251,191,36,0.34)' : 'rgba(56,189,248,0.36)';
  const midColor = isGold ? 'rgba(251,191,36,0.74)' : 'rgba(52,211,153,0.72)';
  const nearColor = isGold ? '#fde68a' : '#a7f3d0';
  const glowColor = isGold ? '#fbbf24' : '#34d399';
  const headColor = isGold ? '#fbbf24' : '#6ee7b7';
  const ticks = rulerTicksRing(size / 2, size / 2, size * 0.44, 24, 'rgba(255,255,255,0.10)');

  const getSeg = (headIdx, offsetStart, offsetEnd) => {
    const chunks = [];
    let cur = [];
    let prevIdx = -1;
    for (let k = offsetEnd; k >= offsetStart; k -= 1) {
      const idx = (headIdx - k + n) % n;
      if (prevIdx !== -1 && idx < prevIdx) {
        if (cur.length > 1) chunks.push(toSmoothSvgPath(cur));
        cur = [];
      }
      cur.push(scaled[idx]);
      prevIdx = idx;
    }
    if (cur.length > 1) chunks.push(toSmoothSvgPath(cur));
    return chunks.join('');
  };

  const tasks = [];
  for (let f = 0; f < frames; f += 1) {
    const headIdx = Math.floor((f / frames) * n);
    const sFar = getSeg(headIdx, Math.round(tailLen * 0.55), tailLen);
    const sMid = getSeg(headIdx, Math.round(tailLen * 0.20), Math.round(tailLen * 0.58));
    const sNear = getSeg(headIdx, 0, Math.round(tailLen * 0.22));
    const [hx, hy] = scaled[headIdx];

    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" fill="none">
      <defs>
        <radialGradient id="bg" cx="50%" cy="46%" r="54%">
          <stop offset="0%" stop-color="${glowColor}" stop-opacity="0.18"/>
          <stop offset="100%" stop-color="#07090d" stop-opacity="0"/>
        </radialGradient>
        <radialGradient id="hd" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stop-color="#ffffff" stop-opacity="1"/>
          <stop offset="45%" stop-color="${headColor}" stop-opacity="0.88"/>
          <stop offset="100%" stop-color="${glowColor}" stop-opacity="0"/>
        </radialGradient>
      </defs>
      <rect width="${size}" height="${size}" fill="#07090d"/>
      <rect width="${size}" height="${size}" fill="url(#bg)"/>
      <circle cx="${size / 2}" cy="${size / 2}" r="${(size * 0.44).toFixed(1)}" stroke="rgba(255,255,255,0.06)" stroke-width="${Math.max(1, size / 500)}"/>
      ${ticks}
      <path d="${ghostD}" stroke="${glowColor}" stroke-opacity="0.19" stroke-width="${(coreW * 0.72).toFixed(2)}" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="${sFar}" stroke="${farColor}" stroke-width="${(coreW * 0.90).toFixed(2)}" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="${sMid}" stroke="${midColor}" stroke-width="${coreW.toFixed(2)}" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="${sNear}" stroke="${headColor}" stroke-opacity="0.26" stroke-width="${glowW.toFixed(2)}" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="${sNear}" stroke="${nearColor}" stroke-width="${(coreW * 1.18).toFixed(2)}" stroke-linecap="round" stroke-linejoin="round"/>
      <circle cx="${hx}" cy="${hy}" r="${(headR * 2.5).toFixed(1)}" fill="url(#hd)"/>
      <circle cx="${hx}" cy="${hy}" r="${headR.toFixed(1)}" fill="#f8fafc"/>
    </svg>`;
    tasks.push(sharp(Buffer.from(svg)).png({ compressionLevel: 6 }).toFile(path.join(tmpDir, `f-${String(f).padStart(3, '0')}.png`)));
  }
  await Promise.all(tasks);

  const palFile = path.join(tmpDir, 'palette.png');
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  execFileSync('ffmpeg', [
    '-y', '-framerate', String(fps),
    '-i', path.join(tmpDir, 'f-%03d.png'),
    '-vf', 'palettegen=max_colors=96:stats_mode=diff',
    palFile,
  ], { stdio: 'ignore' });
  execFileSync('ffmpeg', [
    '-y', '-framerate', String(fps),
    '-i', path.join(tmpDir, 'f-%03d.png'),
    '-i', palFile,
    '-lavfi', 'paletteuse=dither=bayer:bayer_scale=3:diff_mode=rectangle',
    '-loop', '0',
    outPath,
  ], { stdio: 'ignore' });
  fs.rmSync(tmpDir, { recursive: true, force: true });
  return true;
}

async function main() {
  const rawAll = integrateOrbit(2400, 22000, 0.006);
  const projAll = projectXZ(rawAll, 0, 0);

  // Two harmonized tiers sharing the EXACT x-z butterfly silhouette:
  //   1. Icon tier (5 loops, balanced, bold strokes — razor-sharp 16px..64px)
  //   2. Silk tier (11 loops, luminous multi-wing contour — avatars, GIFs, banners, print/NFC)
  const iconWin = findBalancedWindow(projAll, 1180, 4, 3);
  const silkWin = findBalancedWindow(projAll, 4600, 10, 4);

  const favPts = normalizePoints(iconWin.picked, 64, 7.2, 1);
  const favSegs = splitPathSegments(favPts, 3);
  const icon1000Pts = normalizePoints(iconWin.picked, 1000, 105, 1);
  const icon1000Segs = splitPathSegments(icon1000Pts, 3);

  const silkPts = normalizePoints(silkWin.picked, 1000, 104, 1);
  const silkD = toSmoothSvgPath(silkPts);
  const silkSegs = splitPathSegments(silkPts, 3);
  const engravePts = normalizePoints(iconWin.picked, 1000, 118, 1);
  const engraveD = toSmoothSvgPath(engravePts);
  const endPt = silkPts[silkPts.length - 1];

  // 1. Update site favicon.svg (exact 3-rect structure consumed by scripts/build.js toFullBleedIconSvg)
  const faviconSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" fill="none">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#131822"/>
      <stop offset="100%" stop-color="#07090d"/>
    </linearGradient>
    <radialGradient id="gl" cx="50%" cy="46%" r="54%">
      <stop offset="0%" stop-color="#34d399" stop-opacity="0.24"/>
      <stop offset="100%" stop-color="#07090d" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect x="1.5" y="1.5" width="61" height="61" rx="15" fill="url(#bg)"/>
  <rect x="1.5" y="1.5" width="61" height="61" rx="15" fill="url(#gl)"/>
  <rect x="1.5" y="1.5" width="61" height="61" rx="15" stroke="rgba(167,243,208,0.22)" stroke-width="1.5"/>
  <path d="${toSmoothSvgPath(favPts)}" stroke="#34d399" stroke-opacity="0.16" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="${favSegs[0]}" stroke="#34d399" stroke-opacity="0.34" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="${favSegs[1]}" stroke="#38bdf8" stroke-opacity="0.72" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="${favSegs[2]}" stroke="#6ee7b7" stroke-opacity="0.28" stroke-width="4.4" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="${favSegs[2]}" stroke="#a7f3d0" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/>
</svg>
`;
  writeFile(path.join(ASSETS_DIR, 'favicon.svg'), faviconSvg);

  // 2. Update scripts/lib/lorenz-path.js for og-card.png (iconic x-z butterfly)
  writeFile(
    path.join(__dirname, 'lib', 'lorenz-path.js'),
    `// Auto-generated by scripts/generate-lorenz.js — do not edit by hand\nmodule.exports = {\n` +
      `  FINE_PATH: ${JSON.stringify(silkD)},\n` +
      `  FINE_SEGS: ${JSON.stringify(silkSegs)},\n` +
      `  ICON_SEGS: ${JSON.stringify(icon1000Segs)},\n` +
      `  END_PT: ${JSON.stringify(endPt)},\n};\n`
  );

  // 3. Common Master Avatars & Brand Kit Vectors (all written to OUT_KIT)
  const darkTicks = rulerTicksRing(500, 500, 428, 24, 'rgba(255,255,255,0.12)');
  const lightTicks = rulerTicksRing(500, 500, 428, 24, 'rgba(9,10,14,0.15)');

  const makeAvatarSvg = (palette, isLight = false) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 1000" fill="none">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${isLight ? '#fafaf7' : '#131822'}"/>
      <stop offset="100%" stop-color="${isLight ? '#ecece6' : '#07090d'}"/>
    </linearGradient>
    <radialGradient id="rg" cx="50%" cy="46%" r="54%">
      <stop offset="0%" stop-color="${isLight ? '#059669' : '#34d399'}" stop-opacity="${isLight ? '0.13' : '0.22'}"/>
      <stop offset="100%" stop-color="${isLight ? '#ecece6' : '#07090d'}" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="1000" height="1000" fill="url(#bg)"/>
  <rect width="1000" height="1000" fill="url(#rg)"/>
  <circle cx="500" cy="500" r="428" stroke="${isLight ? 'rgba(9,10,14,0.08)' : 'rgba(255,255,255,0.065)'}" stroke-width="2"/>
  ${isLight ? lightTicks : darkTicks}
  <path d="${silkD}" stroke="${isLight ? '#047857' : '#34d399'}" stroke-opacity="0.14" stroke-width="5.2" stroke-linecap="round" stroke-linejoin="round"/>
  ${layeredPaths(silkSegs, palette, 7.6, true)}
  <circle cx="${endPt[0]}" cy="${endPt[1]}" r="12" fill="${isLight ? '#047857' : '#ffffff'}" fill-opacity="0.95"/>
  <circle cx="${endPt[0]}" cy="${endPt[1]}" r="26" fill="${palette === 'gold' ? '#fbbf24' : '#34d399'}" fill-opacity="0.22"/>
</svg>`;

  const icon512Svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 1000" fill="none">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#131822"/>
      <stop offset="100%" stop-color="#07090d"/>
    </linearGradient>
    <radialGradient id="rg" cx="50%" cy="46%" r="54%">
      <stop offset="0%" stop-color="#34d399" stop-opacity="0.24"/>
      <stop offset="100%" stop-color="#07090d" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="1000" height="1000" fill="url(#bg)"/>
  <rect width="1000" height="1000" fill="url(#rg)"/>
  <g transform="translate(500 500) scale(0.82) translate(-500 -500)">${layeredPaths(icon1000Segs, 'emerald', 22, true)}</g>
</svg>`;

  const markEmeraldSvg = makeAvatarSvg('emerald', false);
  const markGoldSvg = makeAvatarSvg('gold', false);
  const markLightSvg = makeAvatarSvg('light', true);

  const monoBlackSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 1000" fill="none">
  <path d="${silkD}" stroke="#090a0e" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>
</svg>`;
  const monoWhiteSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 1000" fill="none">
  <path d="${silkD}" stroke="#f4f4f5" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>
</svg>`;
  const engraveSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="40mm" height="40mm" viewBox="0 0 1000 1000" fill="none">
  <path d="${engraveD}" stroke="#000000" stroke-width="11" stroke-linecap="round" stroke-linejoin="round"/>
</svg>`;

  const transparentIconDarkBgSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 1000" fill="none">
  ${layeredPaths(icon1000Segs, 'emerald', 22, false)}
</svg>`;
  const transparentIconLightBgSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 1000" fill="none">
  ${layeredPaths(icon1000Segs, 'light', 22, false)}
</svg>`;

  writeFile(path.join(OUT_KIT, 'lorenz-xz-mark-dark.svg'), markEmeraldSvg);
  writeFile(path.join(OUT_KIT, 'lorenz-xz-mark-gold.svg'), markGoldSvg);
  writeFile(path.join(OUT_KIT, 'lorenz-xz-mark-light.svg'), markLightSvg);
  writeFile(path.join(OUT_KIT, 'lorenz-xz-mark-mono-black.svg'), monoBlackSvg);
  writeFile(path.join(OUT_KIT, 'lorenz-xz-mark-mono-white.svg'), monoWhiteSvg);
  writeFile(path.join(OUT_KIT, 'lorenz-xz-engraving-40mm.svg'), engraveSvg);

  // 4. CR80 Metallic NFC Card (85.6mm x 53.98mm -> 1070 x 675 viewBox)
  const nfcSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="85.6mm" height="53.98mm" viewBox="0 0 1070 675" fill="none">
  <defs>
    <linearGradient id="metal" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#11151d"/>
      <stop offset="55%" stop-color="#090a0e"/>
      <stop offset="100%" stop-color="#131922"/>
    </linearGradient>
    <radialGradient id="ng" cx="76%" cy="50%" r="44%">
      <stop offset="0%" stop-color="#34d399" stop-opacity="0.16"/>
      <stop offset="100%" stop-color="#090a0e" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="1070" height="675" rx="34" fill="url(#metal)"/>
  <rect width="1070" height="675" rx="34" fill="url(#ng)"/>
  <rect x="1.5" y="1.5" width="1067" height="672" rx="33" stroke="rgba(255,255,255,0.12)" stroke-width="2"/>
  <g transform="translate(555, 118) scale(0.45)">
    <path d="${engraveD}" stroke="#a7f3d0" stroke-opacity="0.92" stroke-width="14" stroke-linecap="round" stroke-linejoin="round"/>
  </g>
  <path d="M96 92 A28 28 0 0 1 96 136 M106 84 A40 40 0 0 1 106 144 M116 76 A52 52 0 0 1 116 152" stroke="rgba(255,255,255,0.42)" stroke-width="3" stroke-linecap="round"/>
  <line x1="88" y1="430" x2="500" y2="430" stroke="rgba(255,255,255,0.14)" stroke-width="1.5"/>
  ${rulerTicksLine(88, 440, 430, 19, 'rgba(52,211,153,0.42)')}
  <text x="88" y="486" fill="#f4f4f5" font-family="Helvetica, Arial, sans-serif" font-size="40" font-weight="700" letter-spacing="4.2">DHRUV BAROCHIYA</text>
  <text x="88" y="528" fill="#34d399" font-family="ui-monospace, Menlo, monospace" font-size="20" letter-spacing="2.2">SENIOR SOFTWARE ENGINEER · HPE</text>
  <text x="88" y="582" fill="#a1a1aa" font-family="ui-monospace, Menlo, monospace" font-size="21" letter-spacing="0.8">dhruvbarochiya.com</text>
</svg>`;
  writeFile(path.join(OUT_KIT, 'nfc-card-xz-front-cr80.svg'), nfcSvg);

  // 5. X Banner (1500 x 500)
  const xBannerSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="1500" height="500" viewBox="0 0 1500 500" fill="none">
  <defs>
    <linearGradient id="xb" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#0d1118"/>
      <stop offset="100%" stop-color="#07090d"/>
    </linearGradient>
    <radialGradient id="xg" cx="76%" cy="50%" r="40%">
      <stop offset="0%" stop-color="#34d399" stop-opacity="0.22"/>
      <stop offset="65%" stop-color="#0ea5e9" stop-opacity="0.06"/>
      <stop offset="100%" stop-color="#07090d" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="1500" height="500" fill="url(#xb)"/>
  <rect width="1500" height="500" fill="url(#xg)"/>
  <g transform="translate(920, 42) scale(0.43)">${layeredPaths(silkSegs, 'emerald', 8.2, true)}</g>
  <text x="108" y="218" fill="#f4f4f5" font-family="Helvetica, Arial, sans-serif" font-size="74" font-weight="700" letter-spacing="-2.2">Dhruv Barochiya</text>
  <text x="108" y="276" fill="#34d399" font-family="ui-monospace, Menlo, monospace" font-size="21" letter-spacing="2.4">PLATFORMS · AI SYSTEMS · DEVELOPER TOOLING</text>
  <text x="108" y="330" fill="#a1a1aa" font-family="ui-monospace, Menlo, monospace" font-size="20">dhruvbarochiya.com · github.com/dbarochiya</text>
  <line x1="108" y1="368" x2="620" y2="368" stroke="rgba(255,255,255,0.10)" stroke-width="1"/>
  ${rulerTicksLine(108, 420, 368, 21, 'rgba(52,211,153,0.34)')}
</svg>`;
  writeFile(path.join(OUT_KIT, 'x-banner-xz-1500x500.svg'), xBannerSvg);

  // 6. Substack Complete Branding Pack (matching exact x-z Lorenz silhouette!)
  const wmDarkSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="1344" height="256" viewBox="0 0 1344 256" fill="none">
  <g transform="translate(32, 24) scale(0.208)">${layeredPaths(icon1000Segs, 'emerald', 24, false)}</g>
  <text x="256" y="150" fill="#f4f4f5" font-family="Helvetica, Arial, sans-serif" font-size="88" font-weight="700" letter-spacing="-2.4">Technical Glitch</text>
  <text x="926" y="150" fill="#34d399" font-family="Georgia, serif" font-style="italic" font-size="68">by Dhruv</text>
</svg>`;
  const wmLightSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="1344" height="256" viewBox="0 0 1344 256" fill="none">
  <g transform="translate(32, 24) scale(0.208)">${layeredPaths(icon1000Segs, 'light', 24, false)}</g>
  <text x="256" y="150" fill="#111317" font-family="Helvetica, Arial, sans-serif" font-size="88" font-weight="700" letter-spacing="-2.4">Technical Glitch</text>
  <text x="926" y="150" fill="#047857" font-family="Georgia, serif" font-style="italic" font-size="68">by Dhruv</text>
</svg>`;

  const emailHeaderSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="1100" height="220" viewBox="0 0 1100 220" fill="none">
  <defs>
    <linearGradient id="eh" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#111620"/>
      <stop offset="100%" stop-color="#07090d"/>
    </linearGradient>
    <radialGradient id="ehg" cx="84%" cy="50%" r="42%">
      <stop offset="0%" stop-color="#34d399" stop-opacity="0.22"/>
      <stop offset="100%" stop-color="#07090d" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="1100" height="220" rx="14" fill="url(#eh)"/>
  <rect width="1100" height="220" rx="14" fill="url(#ehg)"/>
  <rect x="0.75" y="0.75" width="1098.5" height="218.5" rx="13.5" stroke="rgba(255,255,255,0.10)" stroke-width="1.5"/>
  <g transform="translate(836, 4) scale(0.215)">${layeredPaths(silkSegs, 'emerald', 11, true)}</g>
  <g transform="translate(46, 44) scale(0.128)">${layeredPaths(icon1000Segs, 'emerald', 26, false)}</g>
  <text x="192" y="108" fill="#f4f4f5" font-family="Helvetica, Arial, sans-serif" font-size="54" font-weight="700" letter-spacing="-1.6">Technical Glitch</text>
  <text x="614" y="108" fill="#34d399" font-family="Georgia, serif" font-style="italic" font-size="44">by Dhruv</text>
  <text x="194" y="148" fill="#a1a1aa" font-family="ui-monospace, Menlo, monospace" font-size="15.5" letter-spacing="2.1">+ PLATFORM · AI SYSTEMS · DHRUVBAROCHIYA.COM</text>
  <line x1="48" y1="184" x2="1052" y2="184" stroke="rgba(255,255,255,0.09)" stroke-width="1"/>
  ${rulerTicksLine(48, 320, 184, 17, 'rgba(52,211,153,0.34)')}
</svg>`;

  const coverSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="480" viewBox="0 0 1600 480" fill="none">
  <defs>
    <linearGradient id="cv" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#0d1118"/>
      <stop offset="100%" stop-color="#07090d"/>
    </linearGradient>
    <radialGradient id="cvg" cx="78%" cy="50%" r="38%">
      <stop offset="0%" stop-color="#34d399" stop-opacity="0.22"/>
      <stop offset="62%" stop-color="#0ea5e9" stop-opacity="0.06"/>
      <stop offset="100%" stop-color="#07090d" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="1600" height="480" fill="url(#cv)"/>
  <rect width="1600" height="480" fill="url(#cvg)"/>
  <g transform="translate(1055, 18) scale(0.44)">${layeredPaths(silkSegs, 'emerald', 8.2, true)}</g>
  <text x="116" y="182" fill="#34d399" font-family="ui-monospace, Menlo, monospace" font-size="19" letter-spacing="2.8">+ TECHNICAL GLITCH · NEWSLETTER</text>
  <text x="116" y="266" fill="#f4f4f5" font-family="Helvetica, Arial, sans-serif" font-size="76" font-weight="700" letter-spacing="-2.4">Technical Glitch</text>
  <text x="116" y="324" fill="#a1a1aa" font-family="Georgia, serif" font-style="italic" font-size="27">Technology, people, and systems — especially when they go sideways.</text>
  <text x="116" y="384" fill="#8b8b96" font-family="ui-monospace, Menlo, monospace" font-size="18" letter-spacing="0.8">by Dhruv Barochiya · dhruvbarochiya.com</text>
  <line x1="116" y1="418" x2="720" y2="418" stroke="rgba(255,255,255,0.10)" stroke-width="1"/>
  ${rulerTicksLine(116, 460, 418, 25, 'rgba(52,211,153,0.34)')}
</svg>`;

  const welcomeSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="1200" viewBox="0 0 1200 1200" fill="none">
  <defs>
    <linearGradient id="wb" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#111620"/>
      <stop offset="100%" stop-color="#07090d"/>
    </linearGradient>
    <radialGradient id="wg" cx="50%" cy="40%" r="52%">
      <stop offset="0%" stop-color="#34d399" stop-opacity="0.22"/>
      <stop offset="65%" stop-color="#0ea5e9" stop-opacity="0.06"/>
      <stop offset="100%" stop-color="#07090d" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="1200" height="1200" fill="url(#wb)"/>
  <rect width="1200" height="1200" fill="url(#wg)"/>
  <rect x="64" y="64" width="1072" height="1072" rx="36" stroke="rgba(255,255,255,0.09)" stroke-width="2"/>
  <g transform="translate(245, 118) scale(0.71)">${layeredPaths(silkSegs, 'emerald', 8, true)}</g>
  <text x="600" y="852" text-anchor="middle" fill="#34d399" font-family="ui-monospace, Menlo, monospace" font-size="24" letter-spacing="3.5">+ DHRUVBAROCHIYA.COM</text>
  <text x="600" y="936" text-anchor="middle" fill="#f4f4f5" font-family="Helvetica, Arial, sans-serif" font-size="88" font-weight="700" letter-spacing="-2.6">Technical Glitch</text>
  <text x="600" y="1002" text-anchor="middle" fill="#a1a1aa" font-family="Georgia, serif" font-style="italic" font-size="38">by Dhruv Barochiya</text>
  <line x1="360" y1="1054" x2="840" y2="1054" stroke="rgba(255,255,255,0.12)" stroke-width="1.5"/>
  ${rulerTicksLine(360, 840, 1054, 25, 'rgba(52,211,153,0.42)')}
</svg>`;

  const subOgSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630" fill="none">
  <defs>
    <radialGradient id="og" cx="80%" cy="46%" r="48%">
      <stop offset="0%" stop-color="#34d399" stop-opacity="0.22"/>
      <stop offset="100%" stop-color="#07090d" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="1200" height="630" fill="#090a0e"/>
  <rect width="1200" height="630" fill="url(#og)"/>
  <g transform="translate(730, 128) scale(0.37)">${layeredPaths(silkSegs, 'emerald', 8.8, true)}</g>
  <rect x="64" y="64" width="1072" height="502" rx="22" stroke="rgba(255,255,255,0.10)" stroke-width="1.5"/>
  <text x="116" y="156" fill="#34d399" font-family="ui-monospace, Menlo, monospace" font-size="21" letter-spacing="2.4">+ SUBSTACK · NEWSLETTER</text>
  <text x="116" y="294" fill="#f4f4f5" font-family="Helvetica, Arial, sans-serif" font-size="72" font-weight="700" letter-spacing="-2.2">Technical Glitch</text>
  <text x="116" y="362" fill="#34d399" font-family="Georgia, serif" font-style="italic" font-size="40">by Dhruv Barochiya</text>
  <text x="116" y="424" fill="#a1a1aa" font-family="Helvetica, Arial, sans-serif" font-size="22">Technology, people, and systems — when they go sideways.</text>
  <text x="116" y="514" fill="#8b8b96" font-family="ui-monospace, Menlo, monospace" font-size="20">dbarochiya.substack.com · dhruvbarochiya.com</text>
</svg>`;

  if (sharp) {
    await Promise.all([
      renderPng(markEmeraldSvg, path.join(OUT_KIT, 'avatar-emerald-1024.png'), 1024, 1024),
      renderPng(markEmeraldSvg, path.join(OUT_KIT, 'avatar-emerald-400.png'), 400, 400),
      renderPng(markGoldSvg, path.join(OUT_KIT, 'avatar-emerald-gold-1024.png'), 1024, 1024),
      renderPng(markLightSvg, path.join(OUT_KIT, 'avatar-light-1024.png'), 1024, 1024),
      renderPng(icon512Svg, path.join(OUT_KIT, 'avatar-icon-512.png'), 512, 512),
      renderPng(monoBlackSvg, path.join(OUT_KIT, 'print-xz-black-2000.png'), 2000, 2000),
      renderPng(monoWhiteSvg, path.join(OUT_KIT, 'print-xz-white-2000.png'), 2000, 2000),
      renderPng(nfcSvg, path.join(OUT_KIT, 'nfc-card-xz-front-preview.png'), 1070, 675),
      renderPng(xBannerSvg, path.join(OUT_KIT, 'x-banner-xz-1500x500.png'), 1500, 500),
      renderPng(icon512Svg, path.join(SUB_DIR, 'substack-logo-512.png'), 512, 512),
      renderPng(icon512Svg, path.join(SUB_DIR, 'substack-logo-256.png'), 256, 256),
      renderPng(transparentIconDarkBgSvg, path.join(SUB_DIR, 'substack-logo-transparent-darkbg-512.png'), 512, 512),
      renderPng(transparentIconLightBgSvg, path.join(SUB_DIR, 'substack-logo-transparent-lightbg-512.png'), 512, 512),
      renderPng(wmDarkSvg, path.join(SUB_DIR, 'substack-wordmark-darkbg-1344x256.png'), 1344, 256),
      renderPng(wmLightSvg, path.join(SUB_DIR, 'substack-wordmark-lightbg-1344x256.png'), 1344, 256),
      renderPng(emailHeaderSvg, path.join(SUB_DIR, 'substack-email-header-1100x220.png'), 1100, 220),
      renderPng(coverSvg, path.join(SUB_DIR, 'substack-cover-1600x480.png'), 1600, 480),
      renderPng(welcomeSvg, path.join(SUB_DIR, 'substack-welcome-1200x1200.png'), 1200, 1200),
      renderPng(subOgSvg, path.join(SUB_DIR, 'substack-og-1200x630.png'), 1200, 630),
    ]);

    const ok1 = await renderAnimatedGif(silkWin.picked, path.join(OUT_KIT, 'lorenz-xz-animated-512.gif'), { size: 512, fps: 24, frames: 72, palette: 'emerald' });
    const ok2 = await renderAnimatedGif(silkWin.picked, path.join(SUB_DIR, 'substack-logo-animated-256.gif'), { size: 256, fps: 24, frames: 72, palette: 'emerald', strokeScale: 1.25 });
    const ok3 = await renderAnimatedGif(silkWin.picked, path.join(OUT_KIT, 'lorenz-xz-gold-animated-256.gif'), { size: 256, fps: 24, frames: 72, palette: 'gold', strokeScale: 1.25 });
    console.log(`Generated x-z RK4 Lorenz brand kit (iconScore=${iconWin.bestScore.toFixed(3)}, silkScore=${silkWin.bestScore.toFixed(3)}, gifs=${ok1 && ok2 && ok3})`);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
