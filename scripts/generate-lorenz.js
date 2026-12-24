/**
 * Pure-Node RK4 Lorenz Attractor Brand Asset Generator
 * Automatically selects the most balanced twin-wing butterfly window,
 * smooths curves via quadratic midpoint Beziers, and exports:
 *   - adaptive favicon.svg + lorenz-path.js for the site
 *   - Dark/Light master SVGs + 1024px/400px circle-safe avatars
 *   - Pure mono Black/White print SVGs + 2000px PNGs
 *   - Single-stroke 40mm laser-engraving vector for metallic NFC cards
 *   - CR80 metallic NFC card mockup & X/Substack 1500x500 header banner
 *   - Seamless looping animated GIFs (via ffmpeg palettegen/paletteuse when installed)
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
const ASSETS_DIR = path.join(process.cwd(), 'src', 'assets');

function rk4Step(s, dt, sigma = 10, rho = 28, beta = 8 / 3) {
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
  d += `L${last[0]} ${last[1]}`;
  return d;
}

function projectRaw(samples, yawDeg = -45, pitchDeg = 10) {
  const yaw = (yawDeg * Math.PI) / 180;
  const pitch = (pitchDeg * Math.PI) / 180;
  const cy = Math.cos(yaw);
  const sy = Math.sin(yaw);
  const cp = Math.cos(pitch);
  const sp = Math.sin(pitch);
  return samples.map((s) => {
    const rx = s[0] * cy - s[1] * sy;
    const ry = s[0] * sy + s[1] * cy;
    const rz = s[2] - 25;
    return [rx, -(rz * cp - ry * sp)];
  });
}

function normalizePoints(raw, boxSize = 1000, padding = 135, precision = 1) {
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  for (const [x, y] of raw) {
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
  }
  const w = maxX - minX;
  const h = maxY - minY;
  const avail = boxSize - padding * 2;
  const scale = avail / Math.max(w, h);
  const ox = (boxSize - w * scale) / 2;
  const oy = (boxSize - h * scale) / 2;
  return raw.map(([x, y]) => [
    Number(((x - minX) * scale + ox).toFixed(precision)),
    Number(((y - minY) * scale + oy).toFixed(precision)),
  ]);
}

// Search a long RK4 orbit for the most symmetric, evenly spaced twin-wing segment
function findBalancedWindow({ dt = 0.006, totalSteps = 14000, windowLen = 1900, stride = 3 }) {
  let s = [0.1, 0, 0];
  const all = [];
  for (let i = 0; i < 2000; i += 1) s = rk4Step(s, dt);
  for (let i = 0; i < totalSteps; i += 1) {
    s = rk4Step(s, dt);
    all.push(s);
  }
  const projAll = projectRaw(all, -45, 10);

  let bestStart = 0;
  let bestScore = Infinity;
  for (let start = 0; start < totalSteps - windowLen; start += 180) {
    let left = 0;
    let right = 0;
    let crossings = 0;
    let minGapPenalty = 0;
    let prevSign = Math.sign(projAll[start][0]);
    for (let i = start; i < start + windowLen; i += stride) {
      const x = projAll[i][0];
      if (x < 0) left += 1;
      else right += 1;
      const sg = Math.sign(x);
      if (sg !== 0 && sg !== prevSign) {
        crossings += 1;
        prevSign = sg;
      }
      // Penalize hugging the inner eye tightly (creates cleaner engraving spacing)
      if (Math.abs(Math.abs(x) - 11.5) < 3.2 && Math.abs(projAll[i][1] + 2) < 4.5) {
        minGapPenalty += 1;
      }
    }
    const balance = Math.abs(left - right) / (left + right);
    // Favor 6-9 wing crossings (sculptural twin loops without dense black blobs)
    const crossPenalty = Math.abs(crossings - 7) * 0.09;
    const score = balance * 2.2 + crossPenalty + minGapPenalty * 0.004;
    if (score < bestScore) {
      bestScore = score;
      bestStart = start;
    }
  }

  const picked = [];
  for (let i = bestStart; i < bestStart + windowLen; i += stride) {
    picked.push(projAll[i]);
  }
  return { picked, raw3d: all.slice(bestStart, bestStart + windowLen), bestStart, bestScore };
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

function rulerTicksSvg(cx = 500, cy = 500, r = 408, count = 24, stroke = 'rgba(255,255,255,0.14)') {
  const lines = [];
  for (let i = 0; i < count; i += 1) {
    const a = (i / count) * Math.PI * 2;
    const len = i % 6 === 0 ? 16 : (i % 3 === 0 ? 10 : 5);
    const x1 = (cx + Math.cos(a) * r).toFixed(1);
    const y1 = (cy + Math.sin(a) * r).toFixed(1);
    const x2 = (cx + Math.cos(a) * (r + len)).toFixed(1);
    const y2 = (cy + Math.sin(a) * (r + len)).toFixed(1);
    lines.push(`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${stroke}" stroke-width="${i % 6 === 0 ? 2.5 : 1.5}" stroke-linecap="round"/>`);
  }
  return lines.join('\n  ');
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

async function renderAnimatedGif(pts, endSize = 512, outPath, fps = 24, frames = 72) {
  if (!sharp) return false;
  let hasFfmpeg = false;
  try {
    execFileSync('ffmpeg', ['-version'], { stdio: 'ignore' });
    hasFfmpeg = true;
  } catch (_) {}
  if (!hasFfmpeg) return false;

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'lorenz-gif-'));
  const scaled = normalizePoints(pts, endSize, Math.round(endSize * 0.14), 1);
  const ghostD = toSmoothSvgPath(scaled);
  const n = scaled.length;
  const tailLen = Math.round(n * 0.34);
  const glowW = Math.max(4, Math.round(endSize * 0.022));
  const coreW = Math.max(1.8, endSize * 0.0068);
  const headR = Math.max(3.5, endSize * 0.013);
  const scaleFactor = endSize / 1000;
  const ticks = rulerTicksSvg(endSize / 2, endSize / 2, endSize * 0.415, 24, 'rgba(255,255,255,0.12)');

  const tasks = [];
  for (let f = 0; f < frames; f += 1) {
    const headIdx = Math.floor((f / frames) * n);
    // Split comet into 3 fading segments wrapping around smoothly
    const getSeg = (offsetStart, offsetEnd) => {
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
    const sFar = getSeg(Math.round(tailLen * 0.55), tailLen);
    const sMid = getSeg(Math.round(tailLen * 0.22), Math.round(tailLen * 0.58));
    const sNear = getSeg(0, Math.round(tailLen * 0.25));
    const hx = scaled[headIdx][0];
    const hy = scaled[headIdx][1];

    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${endSize}" height="${endSize}" viewBox="0 0 ${endSize} ${endSize}" fill="none">
      <defs>
        <radialGradient id="bg" cx="50%" cy="46%" r="54%">
          <stop offset="0%" stop-color="#34d399" stop-opacity="0.18"/>
          <stop offset="100%" stop-color="#090a0e" stop-opacity="0"/>
        </radialGradient>
        <radialGradient id="hd" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stop-color="#ffffff" stop-opacity="1"/>
          <stop offset="45%" stop-color="#6ee7b7" stop-opacity="0.85"/>
          <stop offset="100%" stop-color="#34d399" stop-opacity="0"/>
        </radialGradient>
      </defs>
      <rect width="${endSize}" height="${endSize}" fill="#090a0e"/>
      <rect width="${endSize}" height="${endSize}" fill="url(#bg)"/>
      <circle cx="${endSize / 2}" cy="${endSize / 2}" r="${(endSize * 0.415).toFixed(1)}" stroke="rgba(255,255,255,0.065)" stroke-width="${Math.max(1, scaleFactor * 2)}"/>
      ${ticks}
      <path d="${ghostD}" stroke="rgba(52,211,153,0.16)" stroke-width="${(coreW * 0.78).toFixed(2)}" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="${sFar}" stroke="rgba(56,189,248,0.28)" stroke-width="${(coreW * 0.92).toFixed(2)}" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="${sMid}" stroke="rgba(52,211,153,0.68)" stroke-width="${coreW.toFixed(2)}" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="${sNear}" stroke="#6ee7b7" stroke-opacity="0.24" stroke-width="${glowW}" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="${sNear}" stroke="#a7f3d0" stroke-width="${(coreW * 1.18).toFixed(2)}" stroke-linecap="round" stroke-linejoin="round"/>
      <circle cx="${hx}" cy="${hy}" r="${(headR * 2.5).toFixed(1)}" fill="url(#hd)"/>
      <circle cx="${hx}" cy="${hy}" r="${headR.toFixed(1)}" fill="#f4f4f5"/>
    </svg>`;
    const file = path.join(tmpDir, `f-${String(f).padStart(3, '0')}.png`);
    tasks.push(sharp(Buffer.from(svg)).png({ compressionLevel: 6 }).toFile(file));
  }
  await Promise.all(tasks);

  const palFile = path.join(tmpDir, 'palette.png');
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
  const best = findBalancedWindow({ dt: 0.006, totalSteps: 14000, windowLen: 1860, stride: 3 });
  const finePts = normalizePoints(best.picked, 1000, 148, 1);
  const engravePts = normalizePoints(best.picked, 1000, 128, 1);
  const favPts = normalizePoints(
    best.picked.filter((_, idx) => idx % 3 === 0),
    64, 8.5, 1
  );

  const fineD = toSmoothSvgPath(finePts);
  const fineSegs = splitPathSegments(finePts, 3);
  const engraveD = toSmoothSvgPath(engravePts);
  const favD = toSmoothSvgPath(favPts);
  const endPt = finePts[finePts.length - 1];

  const faviconSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" fill="none">
  <style>
    .bg { fill: #090a0e; }
    .rim { stroke: rgba(255,255,255,0.14); }
    .lorenz { stroke: #34d399; }
    .lorenz-dim { stroke: rgba(52,211,153,0.34); }
    @media (prefers-color-scheme: light) {
      .bg { fill: #f6f6f2; }
      .rim { stroke: rgba(9,10,14,0.16); }
      .lorenz { stroke: #047857; }
      .lorenz-dim { stroke: rgba(4,120,87,0.30); }
    }
  </style>
  <rect class="bg rim" x="2" y="2" width="60" height="60" rx="15" stroke-width="2"/>
  <path class="lorenz-dim" d="${favD}" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/>
  <path class="lorenz" d="${favD}" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"/>
</svg>
`;
  writeFile(path.join(ASSETS_DIR, 'favicon.svg'), faviconSvg);

  const dataModule = `// Auto-generated by scripts/generate-lorenz.js — do not edit by hand
module.exports = {
  FINE_PATH: ${JSON.stringify(fineD)},
  FINE_SEGS: ${JSON.stringify(fineSegs)},
  FAV_PATH: ${JSON.stringify(favD)},
  END_PT: ${JSON.stringify(endPt)},
};
`;
  writeFile(path.join(__dirname, 'lib', 'lorenz-path.js'), dataModule);

  const darkTicks = rulerTicksSvg(500, 500, 412, 24, 'rgba(255,255,255,0.14)');
  const lightTicks = rulerTicksSvg(500, 500, 412, 24, 'rgba(9,10,14,0.16)');

  const markDarkSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 1000" fill="none">
  <defs>
    <radialGradient id="g" cx="50%" cy="46%" r="54%">
      <stop offset="0%" stop-color="#34d399" stop-opacity="0.20"/>
      <stop offset="62%" stop-color="#0ea5e9" stop-opacity="0.06"/>
      <stop offset="100%" stop-color="#090a0e" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="ribbon" x1="120" y1="220" x2="880" y2="780" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#38bdf8"/>
      <stop offset="48%" stop-color="#34d399"/>
      <stop offset="100%" stop-color="#a7f3d0"/>
    </linearGradient>
    <radialGradient id="hd" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="#ffffff"/>
      <stop offset="42%" stop-color="#6ee7b7" stop-opacity="0.8"/>
      <stop offset="100%" stop-color="#34d399" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="1000" height="1000" fill="#090a0e"/>
  <rect width="1000" height="1000" fill="url(#g)"/>
  <circle cx="500" cy="500" r="412" stroke="rgba(255,255,255,0.065)" stroke-width="2"/>
  ${darkTicks}
  <path d="${fineD}" stroke="#34d399" stroke-opacity="0.14" stroke-width="22" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="${fineSegs[0]}" stroke="#38bdf8" stroke-opacity="0.34" stroke-width="6.5" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="${fineSegs[1]}" stroke="#34d399" stroke-opacity="0.68" stroke-width="7.5" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="${fineSegs[2]}" stroke="url(#ribbon)" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/>
  <circle cx="${endPt[0]}" cy="${endPt[1]}" r="26" fill="url(#hd)"/>
  <circle cx="${endPt[0]}" cy="${endPt[1]}" r="9.5" fill="#f4f4f5"/>
</svg>
`;

  const markLightSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 1000" fill="none">
  <defs>
    <radialGradient id="gl" cx="50%" cy="46%" r="54%">
      <stop offset="0%" stop-color="#047857" stop-opacity="0.11"/>
      <stop offset="100%" stop-color="#f6f6f2" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="ribbonL" x1="120" y1="220" x2="880" y2="780" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#0369a1"/>
      <stop offset="50%" stop-color="#047857"/>
      <stop offset="100%" stop-color="#065f46"/>
    </linearGradient>
  </defs>
  <rect width="1000" height="1000" fill="#f6f6f2"/>
  <rect width="1000" height="1000" fill="url(#gl)"/>
  <circle cx="500" cy="500" r="412" stroke="rgba(9,10,14,0.09)" stroke-width="2"/>
  ${lightTicks}
  <path d="${fineSegs[0]}" stroke="#0369a1" stroke-opacity="0.32" stroke-width="6.5" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="${fineSegs[1]}" stroke="#047857" stroke-opacity="0.65" stroke-width="7.5" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="${fineSegs[2]}" stroke="url(#ribbonL)" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/>
  <circle cx="${endPt[0]}" cy="${endPt[1]}" r="9.5" fill="#090a0e"/>
</svg>
`;

  const monoBlackSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 1000" fill="none">
  <path d="${engraveD}" stroke="#000000" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>
</svg>
`;

  const monoWhiteSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 1000" fill="none">
  <path d="${engraveD}" stroke="#ffffff" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>
</svg>
`;

  const engravingSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="40mm" height="40mm" viewBox="0 0 1000 1000" fill="none">
  <title>Dhruv Barochiya — Lorenz Attractor Engraving Vector</title>
  <path d="${engraveD}" stroke="#000000" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/>
</svg>
`;

  const cardTicks = Array.from({ length: 19 }, (_, i) => {
    const x = 86 + i * 22;
    const h = i % 6 === 0 ? 11 : 6;
    return `<line x1="${x}" y1="402" x2="${x}" y2="${402 + h}" stroke="rgba(52,211,153,${i === 0 ? '0.9' : '0.26'})" stroke-width="${i === 0 ? 2 : 1.2}"/>`;
  }).join('\n  ');

  const nfcFrontSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="1028" height="648" viewBox="0 0 1028 648" fill="none">
  <defs>
    <linearGradient id="metal" x1="0" y1="0" x2="1028" y2="648" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#191d24"/>
      <stop offset="46%" stop-color="#090a0e"/>
      <stop offset="100%" stop-color="#151921"/>
    </linearGradient>
    <linearGradient id="etch" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#e5e7eb"/>
      <stop offset="50%" stop-color="#6ee7b7"/>
      <stop offset="100%" stop-color="#d4d4d8"/>
    </linearGradient>
    <linearGradient id="rim" x1="0" y1="0" x2="1028" y2="648" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="rgba(255,255,255,0.24)"/>
      <stop offset="50%" stop-color="rgba(52,211,153,0.20)"/>
      <stop offset="100%" stop-color="rgba(255,255,255,0.08)"/>
    </linearGradient>
  </defs>
  <rect x="4" y="4" width="1020" height="640" rx="34" fill="url(#metal)" stroke="url(#rim)" stroke-width="2"/>
  <g transform="translate(495, 58) scale(0.49)">
    <path d="${engraveD}" stroke="#34d399" stroke-opacity="0.16" stroke-width="18" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="${engraveD}" stroke="url(#etch)" stroke-width="7.2" stroke-linecap="round" stroke-linejoin="round"/>
  </g>
  <g transform="translate(88, 92)" stroke="rgba(212,212,216,0.52)" stroke-width="3" stroke-linecap="round" fill="none">
    <path d="M0 16 C8 8, 8 -8, 0 -16" transform="translate(10, 18)"/>
    <path d="M0 24 C13 12, 13 -12, 0 -24" transform="translate(10, 18)"/>
    <path d="M0 32 C18 16, 18 -16, 0 -32" transform="translate(10, 18)"/>
  </g>
  ${cardTicks}
  <text x="86" y="468" fill="#f4f4f5" font-family="Helvetica, Arial, sans-serif" font-weight="700" font-size="38" letter-spacing="3.5">DHRUV BAROCHIYA</text>
  <text x="88" y="508" fill="#6ee7b7" font-family="ui-monospace, Menlo, monospace" font-size="18" letter-spacing="2.2">SENIOR SOFTWARE ENGINEER · HPE</text>
  <text x="88" y="564" fill="#9ca3af" font-family="ui-monospace, Menlo, monospace" font-size="19" letter-spacing="1.2">dhruvbarochiya.com</text>
</svg>
`;

  const bannerSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="1500" height="500" viewBox="0 0 1500 500" fill="none">
  <defs>
    <radialGradient id="bg" cx="76%" cy="50%" r="48%">
      <stop offset="0%" stop-color="#34d399" stop-opacity="0.18"/>
      <stop offset="100%" stop-color="#090a0e" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="br" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#38bdf8"/>
      <stop offset="50%" stop-color="#34d399"/>
      <stop offset="100%" stop-color="#a7f3d0"/>
    </linearGradient>
  </defs>
  <rect width="1500" height="500" fill="#090a0e"/>
  <rect width="1500" height="500" fill="url(#bg)"/>
  <g transform="translate(880, -30) scale(0.56)">
    <path d="${fineD}" stroke="#34d399" stroke-opacity="0.14" stroke-width="22" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="${fineSegs[0]}" stroke="#38bdf8" stroke-opacity="0.34" stroke-width="6.5" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="${fineSegs[1]}" stroke="#34d399" stroke-opacity="0.68" stroke-width="7.5" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="${fineSegs[2]}" stroke="url(#br)" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/>
  </g>
  <text x="110" y="232" fill="#f4f4f5" font-family="Helvetica, Arial, sans-serif" font-weight="700" font-size="58">Dhruv Barochiya</text>
  <text x="110" y="286" fill="#34d399" font-family="ui-monospace, Menlo, monospace" font-size="22" letter-spacing="1.8">PLATFORMS · AI SYSTEMS · DEVELOPER TOOLING</text>
  <text x="110" y="344" fill="#8b8b96" font-family="ui-monospace, Menlo, monospace" font-size="20">dhruvbarochiya.com  ·  github.com/dbarochiya</text>
</svg>
`;

  writeFile(path.join(OUT_KIT, 'lorenz-mark-dark.svg'), markDarkSvg);
  writeFile(path.join(OUT_KIT, 'lorenz-mark-light.svg'), markLightSvg);
  writeFile(path.join(OUT_KIT, 'lorenz-mark-mono-black.svg'), monoBlackSvg);
  writeFile(path.join(OUT_KIT, 'lorenz-mark-mono-white.svg'), monoWhiteSvg);
  writeFile(path.join(OUT_KIT, 'lorenz-mark-engraving-40mm.svg'), engravingSvg);
  writeFile(path.join(OUT_KIT, 'nfc-card-front-cr80.svg'), nfcFrontSvg);
  writeFile(path.join(OUT_KIT, 'x-banner-1500x500.svg'), bannerSvg);

  if (sharp) {
    await Promise.all([
      renderPng(markDarkSvg, path.join(OUT_KIT, 'avatar-dark-1024.png'), 1024, 1024),
      renderPng(markDarkSvg, path.join(OUT_KIT, 'avatar-dark-400.png'), 400, 400),
      renderPng(markLightSvg, path.join(OUT_KIT, 'avatar-light-1024.png'), 1024, 1024),
      renderPng(monoBlackSvg, path.join(OUT_KIT, 'print-mark-black-2000.png'), 2000, 2000),
      renderPng(monoWhiteSvg, path.join(OUT_KIT, 'print-mark-white-2000.png'), 2000, 2000),
      renderPng(nfcFrontSvg, path.join(OUT_KIT, 'nfc-card-front-preview.png'), 1028, 648),
      renderPng(bannerSvg, path.join(OUT_KIT, 'x-banner-1500x500.png'), 1500, 500),
    ]);
    const gif512 = await renderAnimatedGif(best.picked, 512, path.join(OUT_KIT, 'lorenz-animated-512.gif'), 24, 72);
    const gif256 = await renderAnimatedGif(best.picked, 256, path.join(OUT_KIT, 'lorenz-animated-256.gif'), 24, 60);
    console.log(`GIFs rendered: 512=${gif512}, 256=${gif256}`);
  }

  console.log(`Generated balanced Lorenz brand kit in ${OUT_KIT} (start=${best.bestStart}, score=${best.bestScore.toFixed(3)}, pts=${finePts.length})`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
