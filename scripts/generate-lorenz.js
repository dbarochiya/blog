/**
 * Pure-Node RK4 Lorenz Attractor Brand Asset Generator
 * Produces mathematically exact Lorenz butterfly vector marks + PNG renders
 * for web (favicon, apple-touch-icon, OG card), X/Substack/GitHub avatars,
 * print (pure mono black/white), and laser-etched metallic NFC cards (CR80).
 *
 * Equations:
 *   dx/dt = sigma * (y - x)
 *   dy/dt = x * (rho - z) - y
 *   dz/dt = x * y - beta * z
 */
const fs = require('fs');
const path = require('path');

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

function computeLorenzPath({
  burnIn = 3000,
  steps = 2200,
  dt = 0.005,
  stride = 2,
  yawDeg = -45,
  pitchDeg = 10,
  boxSize = 1000,
  padding = 140,
  precision = 1,
}) {
  let s = [0.1, 0, 0];
  for (let i = 0; i < burnIn; i += 1) s = rk4Step(s, dt);

  const yaw = (yawDeg * Math.PI) / 180;
  const pitch = (pitchDeg * Math.PI) / 180;
  const cy = Math.cos(yaw);
  const sy = Math.sin(yaw);
  const cp = Math.cos(pitch);
  const sp = Math.sin(pitch);

  const raw = [];
  for (let i = 0; i < steps; i += 1) {
    s = rk4Step(s, dt);
    if (i % stride !== 0) continue;
    const rx = s[0] * cy - s[1] * sy;
    const ry = s[0] * sy + s[1] * cy;
    const rz = s[2] - 25;
    const px = rx;
    const py = -(rz * cp - ry * sp);
    raw.push([px, py]);
  }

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

  const pts = raw.map(([x, y]) => [
    Number(((x - minX) * scale + ox).toFixed(precision)),
    Number(((y - minY) * scale + oy).toFixed(precision)),
  ]);

  const d = toSmoothSvgPath(pts);
  return { d, pts, count: pts.length, endPt: pts[pts.length - 1] };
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

async function main() {
  // 1. Bold favicon cut (iconic twin-wing Lorenz butterfly silhouette at 16px)
  const fav = computeLorenzPath({
    burnIn: 3180,
    steps: 680,
    dt: 0.0055,
    stride: 2,
    yawDeg: -45,
    pitchDeg: 10,
    boxSize: 64,
    padding: 8.5,
    precision: 1,
  });

  // 2. Fine brand mark cut (sculptural, wide balanced twin wings for avatars, X, Substack, OG)
  const fine = computeLorenzPath({
    burnIn: 3120,
    steps: 2500,
    dt: 0.005,
    stride: 2,
    yawDeg: -45,
    pitchDeg: 10,
    boxSize: 1000,
    padding: 135,
    precision: 1,
  });
  const segs = splitPathSegments(fine.pts, 3);

  // 3. Laser-engraving & print cut (crisp symmetric balanced loops matching fine wings)
  const engrave = computeLorenzPath({
    burnIn: 3120,
    steps: 2500,
    dt: 0.005,
    stride: 2,
    yawDeg: -45,
    pitchDeg: 10,
    boxSize: 1000,
    padding: 120,
    precision: 1,
  });

  // Save adaptive favicon for website
  const faviconSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" fill="none">
  <style>
    .bg { fill: #090a0e; }
    .rim { stroke: rgba(255,255,255,0.14); }
    .lorenz { stroke: #34d399; }
    .lorenz-dim { stroke: rgba(52,211,153,0.42); }
    @media (prefers-color-scheme: light) {
      .bg { fill: #f6f6f2; }
      .rim { stroke: rgba(9,10,14,0.16); }
      .lorenz { stroke: #047857; }
      .lorenz-dim { stroke: rgba(4,120,87,0.38); }
    }
  </style>
  <rect class="bg rim" x="2" y="2" width="60" height="60" rx="15" stroke-width="2"/>
  <path class="lorenz-dim" d="${fav.d}" stroke-width="4.4" stroke-linecap="round" stroke-linejoin="round"/>
  <path class="lorenz" d="${fav.d}" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/>
</svg>
`;
  writeFile(path.join(ASSETS_DIR, 'favicon.svg'), faviconSvg);

  // Save shared Lorenz data module for scripts/build.js (zero duplicate math)
  const dataModule = `// Auto-generated by scripts/generate-lorenz.js — do not edit by hand
module.exports = {
  FINE_PATH: ${JSON.stringify(fine.d)},
  FINE_SEGS: ${JSON.stringify(segs)},
  FAV_PATH: ${JSON.stringify(fav.d)},
  END_PT: ${JSON.stringify(fine.endPt)},
};
`;
  writeFile(path.join(__dirname, 'lib', 'lorenz-path.js'), dataModule);

  // Brand Kit SVGs (Dark, Light, Mono Black Print, Mono White, Engraving Single-Stroke)
  const markDarkSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 1000" fill="none">
  <defs>
    <radialGradient id="g" cx="50%" cy="46%" r="54%">
      <stop offset="0%" stop-color="#34d399" stop-opacity="0.18"/>
      <stop offset="100%" stop-color="#090a0e" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="strokeGrad" x1="150" y1="200" x2="850" y2="800" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#6ee7b7"/>
      <stop offset="52%" stop-color="#34d399"/>
      <stop offset="100%" stop-color="#38bdf8"/>
    </linearGradient>
  </defs>
  <rect width="1000" height="1000" fill="#090a0e"/>
  <rect width="1000" height="1000" fill="url(#g)"/>
  <circle cx="500" cy="500" r="392" fill="none" stroke="rgba(255,255,255,0.065)" stroke-width="2"/>
  <path d="${segs[0]}" stroke="#34d399" stroke-opacity="0.30" stroke-width="6.5" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="${segs[1]}" stroke="#34d399" stroke-opacity="0.62" stroke-width="7.5" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="${segs[2]}" stroke="url(#strokeGrad)" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/>
  <circle cx="${fine.endPt[0]}" cy="${fine.endPt[1]}" r="11" fill="#f4f4f5"/>
</svg>
`;

  const markLightSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 1000" fill="none">
  <defs>
    <radialGradient id="gl" cx="50%" cy="46%" r="54%">
      <stop offset="0%" stop-color="#047857" stop-opacity="0.10"/>
      <stop offset="100%" stop-color="#f6f6f2" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="1000" height="1000" fill="#f6f6f2"/>
  <rect width="1000" height="1000" fill="url(#gl)"/>
  <circle cx="500" cy="500" r="392" fill="none" stroke="rgba(9,10,14,0.09)" stroke-width="2"/>
  <path d="${segs[0]}" stroke="#047857" stroke-opacity="0.28" stroke-width="6.5" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="${segs[1]}" stroke="#047857" stroke-opacity="0.60" stroke-width="7.5" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="${segs[2]}" stroke="#047857" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/>
  <circle cx="${fine.endPt[0]}" cy="${fine.endPt[1]}" r="11" fill="#090a0e"/>
</svg>
`;

  const monoBlackSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 1000" fill="none">
  <path d="${engrave.d}" stroke="#000000" stroke-width="5.5" stroke-linecap="round" stroke-linejoin="round"/>
</svg>
`;

  const monoWhiteSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 1000" fill="none">
  <path d="${engrave.d}" stroke="#ffffff" stroke-width="5.5" stroke-linecap="round" stroke-linejoin="round"/>
</svg>
`;

  // Pure laser-etching / CNC vector (no fills, no gradients, single continuous uniform hairline)
  const engravingSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="40mm" height="40mm" viewBox="0 0 1000 1000" fill="none">
  <title>Dhruv Barochiya — Lorenz Attractor Engraving Vector</title>
  <path d="${engrave.d}" stroke="#000000" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/>
</svg>
`;

  // CR80 Standard Metallic NFC Business Card (85.6mm x 53.98mm) — Front & Back Mockup
  const nfcFrontSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="1028" height="648" viewBox="0 0 1028 648" fill="none">
  <defs>
    <linearGradient id="metal" x1="0" y1="0" x2="1028" y2="648" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#17191f"/>
      <stop offset="48%" stop-color="#0b0c10"/>
      <stop offset="100%" stop-color="#14171d"/>
    </linearGradient>
    <linearGradient id="etch" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#e5e7eb"/>
      <stop offset="55%" stop-color="#a7f3d0"/>
      <stop offset="100%" stop-color="#d4d4d8"/>
    </linearGradient>
    <linearGradient id="rim" x1="0" y1="0" x2="1028" y2="648" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="rgba(255,255,255,0.22)"/>
      <stop offset="50%" stop-color="rgba(52,211,153,0.16)"/>
      <stop offset="100%" stop-color="rgba(255,255,255,0.08)"/>
    </linearGradient>
  </defs>
  <rect x="4" y="4" width="1020" height="640" rx="34" fill="url(#metal)" stroke="url(#rim)" stroke-width="2"/>
  <g transform="translate(500, 66) scale(0.46)">
    <path d="${engrave.d}" stroke="url(#etch)" stroke-width="6.5" stroke-linecap="round" stroke-linejoin="round"/>
  </g>
  <g transform="translate(88, 92)" stroke="rgba(212,212,216,0.52)" stroke-width="3" stroke-linecap="round" fill="none">
    <path d="M0 16 C8 8, 8 -8, 0 -16" transform="translate(10, 18)"/>
    <path d="M0 24 C13 12, 13 -12, 0 -24" transform="translate(10, 18)"/>
    <path d="M0 32 C18 16, 18 -16, 0 -32" transform="translate(10, 18)"/>
  </g>
  <text x="86" y="458" fill="#f4f4f5" font-family="Helvetica, Arial, sans-serif" font-weight="700" font-size="38" letter-spacing="3.5">DHRUV BAROCHIYA</text>
  <text x="88" y="498" fill="#a7f3d0" font-family="ui-monospace, Menlo, monospace" font-size="18" letter-spacing="2.2">SENIOR SOFTWARE ENGINEER · HPE</text>
  <text x="88" y="558" fill="#9ca3af" font-family="ui-monospace, Menlo, monospace" font-size="19" letter-spacing="1.2">dhruvbarochiya.com</text>
</svg>
`;

  const bannerSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="1500" height="500" viewBox="0 0 1500 500" fill="none">
  <defs>
    <radialGradient id="bg" cx="76%" cy="50%" r="48%">
      <stop offset="0%" stop-color="#34d399" stop-opacity="0.16"/>
      <stop offset="100%" stop-color="#090a0e" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="1500" height="500" fill="#090a0e"/>
  <rect width="1500" height="500" fill="url(#bg)"/>
  <g transform="translate(880, -30) scale(0.56)">
    <path d="${segs[0]}" stroke="#34d399" stroke-opacity="0.28" stroke-width="6.5" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="${segs[1]}" stroke="#34d399" stroke-opacity="0.60" stroke-width="7.5" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="${segs[2]}" stroke="#34d399" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/>
  </g>
  <text x="110" y="232" fill="#f4f4f5" font-family="Helvetica, Arial, sans-serif" font-weight="700" font-size="56">Dhruv Barochiya</text>
  <text x="110" y="286" fill="#34d399" font-family="Georgia, serif" font-style="italic" font-size="34">crafting quiet software.</text>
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
  }

  console.log(`Generated Lorenz brand kit in ${OUT_KIT} (fav=${fav.count} pts, fine=${fine.count} pts, engrave=${engrave.count} pts)`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
