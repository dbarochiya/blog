/**
 * Unified Pure-Node RK4 Lorenz Attractor Brand Asset Generator (x-z Butterfly View)
 * Parameters: sigma=10, rho=28, beta=8/3, dt=0.004, projection yaw=0°, pitch=0°
 *
 * Emits into repo:
 *   - src/assets/favicon.svg       (ultra-symmetric 4-loop x-z butterfly, 3-rect squircle for build.js)
 *   - scripts/lib/lorenz-path.js   (balanced 10-loop x-z butterfly tuned for build.js og-card.png)
 *
 * Emits into BRAND_OUT_DIR (defaults to ./brand, outside git):
 *   - Master SVGs: dark, gold, light, mono black/white, 40mm laser engraving
 *   - Common avatars: emerald (1024/400), gold (1024), emerald+gold (1024), light (1024), icon (512)
 *   - Seamless looping animated GIFs (30fps, 90 frames, max_colors=256, near-periodic RK4 orbit)
 *   - Print PNGs (2000px black/white), CR80 metallic NFC card SVG + PNG preview
 *   - X Banner (1500x500 SVG + PNG)
 *   - Complete Substack Branding Pack (substack/*)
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

// ---------------------------------------------------------------------------
// 1. High-Precision RK4 Lorenz Integrator & Multi-Metric Symmetry Selector
// ---------------------------------------------------------------------------
function rk4Step(s, dt = 0.004, sigma = 10, rho = 28, beta = 8 / 3) {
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

function integrateOrbit(warmup = 4000, totalSteps = 220000, dt = 0.004) {
  let s = [0.1, 0, 0];
  for (let i = 0; i < warmup; i += 1) s = rk4Step(s, dt);
  const out = new Array(totalSteps);
  for (let i = 0; i < totalSteps; i += 1) {
    s = rk4Step(s, dt);
    out[i] = s;
  }
  return out;
}

function evaluateWindow(pts, st, len, stride = 4) {
  let left = 0;
  let right = 0;
  let crossings = 0;
  let sumX = 0;
  let absXL = 0;
  let absXR = 0;
  let minX = Infinity;
  let maxX = -Infinity;
  let maxZL = -Infinity;
  let maxZR = -Infinity;
  let minZL = Infinity;
  let minZR = Infinity;
  let outerL = 0;
  let midL = 0;
  let outerR = 0;
  let midR = 0;
  let lobesL = 0;
  let lobesR = 0;
  let state = 0;
  let prevSign = Math.sign(pts[st][0]);
  const zTopsL = [];
  const zTopsR = [];

  const count = Math.floor(len / stride);
  for (let k = 0; k < count; k += 1) {
    const [x, , z] = pts[st + k * stride];
    sumX += x;
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (x < 0) {
      left += 1;
      absXL += -x;
      if (z > maxZL) maxZL = z;
      if (z < minZL) minZL = z;
      if (x < -14) outerL += 1;
      else if (x < -6) midL += 1;
      if (z > 32) zTopsL.push(z);
    } else {
      right += 1;
      absXR += x;
      if (z > maxZR) maxZR = z;
      if (z < minZR) minZR = z;
      if (x > 14) outerR += 1;
      else if (x > 6) midR += 1;
      if (z > 32) zTopsR.push(z);
    }
    const sg = Math.sign(x);
    if (sg !== 0 && sg !== prevSign) {
      crossings += 1;
      prevSign = sg;
    }
    if (x < -7 && state !== -1) {
      lobesL += 1;
      state = -1;
    } else if (x > 7 && state !== 1) {
      lobesR += 1;
      state = 1;
    }
  }

  const n = Math.max(1, left + right);
  const wSpan = maxX - minX || 1;
  const hSpan = Math.max(maxZL, maxZR) - Math.min(minZL, minZR) || 1;
  const meanXL = left ? absXL / left : 0;
  const meanXR = right ? absXR / right : 0;
  // Penalize isolated lone outer whiskers (gap between extreme apex and 92nd percentile apex)
  zTopsL.sort((a, b) => a - b);
  zTopsR.sort((a, b) => a - b);
  const p92L = zTopsL.length ? zTopsL[Math.floor(zTopsL.length * 0.92)] : maxZL;
  const p92R = zTopsR.length ? zTopsR[Math.floor(zTopsR.length * 0.92)] : maxZR;
  const whiskerGap = Math.max(maxZL - p92L, maxZR - p92R) / hSpan;

  return {
    ptBal: Math.abs(left - right) / n,
    lobeBal: Math.abs(lobesL - lobesR),
    lobesL,
    lobesR,
    crossings,
    xSym: Math.abs(minX + maxX) / wSpan,
    topSym: Math.abs(maxZL - maxZR) / hSpan,
    botSym: Math.abs(minZL - minZR) / hSpan,
    centSym: Math.abs(sumX / n) / (wSpan * 0.5),
    radialSym: Math.abs(meanXL - meanXR) / ((meanXL + meanXR) * 0.5 || 1),
    outerSym: Math.abs(outerL - outerR) / Math.max(1, outerL + outerR),
    midSym: Math.abs(midL - midR) / Math.max(1, midL + midR),
    wingFill: (outerL + outerR) / n,
    whiskerGap,
    wSpan,
    hSpan,
    minX,
    maxX,
  };
}

function findBalancedWindow(pts, len, stride, step, targetLobes, { requireBalancedThirds = false, minOuterFill = 0.04, innerEnds = false, antiWhisker = false } = {}) {
  let best = null;
  for (let st = 0; st + len < pts.length; st += step) {
    const m = evaluateWindow(pts, st, len, stride);
    if (m.wingFill < minOuterFill) continue;
    let score =
      m.ptBal * 12 +
      m.lobeBal * 1.6 +
      m.xSym * 18 +
      m.topSym * 22 +
      m.botSym * 20 +
      m.centSym * 10 +
      m.radialSym * 10 +
      m.outerSym * 6 +
      m.midSym * 4 +
      Math.abs(m.lobesL + m.lobesR - targetLobes) * 0.55 -
      m.wSpan * 0.025;

    if (antiWhisker) score += m.whiskerGap * 16;

    if (requireBalancedThirds) {
      const tLen = Math.floor(len / 3);
      for (let g = 0; g < 3; g += 1) {
        const tm = evaluateWindow(pts, st + g * tLen, tLen, stride);
        score += tm.ptBal * 4.5 + tm.lobeBal * 1.1;
      }
    }
    if (innerEnds) {
      // Strictly tuck BOTH start & end deep inside the dense central crossing bridge
      const s = pts[st];
      const e = pts[st + len];
      const sDist = Math.abs(s[0]) * 1.6 + Math.max(0, s[2] - 28) * 1.2 + Math.max(0, 16 - s[2]) * 1.2;
      const eDist = Math.abs(e[0]) * 1.6 + Math.max(0, e[2] - 28) * 1.2 + Math.max(0, 16 - e[2]) * 1.2;
      score += (sDist + eDist) * 0.25;
    }
    if (!best || score < best.score) {
      best = { st, len, stride, score, metrics: m };
    }
  }
  const picked = [];
  for (let i = best.st; i < best.st + best.len; i += best.stride) picked.push(pts[i]);
  return { ...best, picked };
}

function findPeriodicOrbit(pts, minLen, maxLen, targetLobesPerSide = 2, stride = 3) {
  let best = null;
  for (let st = 0; st < pts.length - maxLen; st += 100) {
    const a = pts[st];
    const va = [pts[st + 1][0] - a[0], pts[st + 1][1] - a[1], pts[st + 1][2] - a[2]];
    const van = Math.hypot(va[0], va[1], va[2]) || 1;
    for (let len = minLen; len <= maxLen; len += 20) {
      const b = pts[st + len];
      const dist = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
      if (dist > 2.0) continue;
      const vb = [pts[st + len + 1][0] - b[0], pts[st + len + 1][1] - b[1], pts[st + len + 1][2] - b[2]];
      const vbn = Math.hypot(vb[0], vb[1], vb[2]) || 1;
      const cos = (va[0] * vb[0] + va[1] * vb[1] + va[2] * vb[2]) / (van * vbn);
      if (cos < 0.96) continue;
      const m = evaluateWindow(pts, st, len, stride);
      if (m.lobesL !== targetLobesPerSide || m.lobesR !== targetLobesPerSide) continue;
      const score = dist * 1.5 + (1 - cos) * 14 + m.xSym * 35 + m.topSym * 35 + m.botSym * 30 + m.ptBal * 15;
      if (!best || score < best.score) best = { st, len, dist, cos, score, metrics: m };
    }
  }
  const picked = [];
  for (let i = best.st; i < best.st + best.len; i += stride) picked.push(pts[i]);
  return { ...best, picked };
}

function getBounds(pts) {
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity, minD = Infinity, maxD = -Infinity;
  for (const [x, d, z] of pts) {
    const py = -(z - 25);
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (py < minY) minY = py;
    if (py > maxY) maxY = py;
    if (d < minD) minD = d;
    if (d > maxD) maxD = d;
  }
  return { minX, maxX, minY, maxY, minD, maxD };
}

function normalize3D(pts, boxSize = 1000, padX = 112, padY = 102, precision = 1, sharedBounds = null) {
  const b = sharedBounds || getBounds(pts);
  const w = b.maxX - b.minX || 1;
  const h = b.maxY - b.minY || 1;
  const scale = Math.min((boxSize - padX * 2) / w, (boxSize - padY * 2) / h);
  const ox = (boxSize - w * scale) / 2;
  const oy = (boxSize - h * scale) / 2;
  const dSpan = b.maxD - b.minD || 1;
  return pts.map(([x, d, z]) => [
    Number(((x - b.minX) * scale + ox).toFixed(precision)),
    Number(((-(z - 25) - b.minY) * scale + oy).toFixed(precision)),
    Number(Math.max(0, Math.min(1, (d - b.minD) / dSpan)).toFixed(3)),
  ]);
}

// ---------------------------------------------------------------------------
// 2. Geometry & Color Utilities
// ---------------------------------------------------------------------------
function toSmoothSvgPath(pts, closed = false) {
  if (pts.length < 3) {
    return pts.reduce((acc, p, i) => `${acc}${i === 0 ? 'M' : 'L'}${p[0]} ${p[1]}`, '') + (closed ? 'Z' : '');
  }
  if (closed) {
    // Seamless periodic quadratic loop — ZERO blunt open endpoints anywhere
    const n = pts.length;
    const mx0 = ((pts[n - 1][0] + pts[0][0]) * 0.5).toFixed(1);
    const my0 = ((pts[n - 1][1] + pts[0][1]) * 0.5).toFixed(1);
    let d = `M${mx0} ${my0}`;
    for (let i = 0; i < n; i += 1) {
      const next = pts[(i + 1) % n];
      const mx = ((pts[i][0] + next[0]) * 0.5).toFixed(1);
      const my = ((pts[i][1] + next[1]) * 0.5).toFixed(1);
      d += `Q${pts[i][0]} ${pts[i][1]} ${mx} ${my}`;
    }
    return `${d}Z`;
  }
  let d = `M${pts[0][0]} ${pts[0][1]}`;
  for (let i = 1; i < pts.length - 1; i += 1) {
    const mx = ((pts[i][0] + pts[i + 1][0]) * 0.5).toFixed(1);
    const my = ((pts[i][1] + pts[i + 1][1]) * 0.5).toFixed(1);
    d += `Q${pts[i][0]} ${pts[i][1]} ${mx} ${my}`;
  }
  const last = pts[pts.length - 1];
  return `${d}L${last[0]} ${last[1]}`;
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

function smoothstep(edge0, edge1, x) {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

function lerpHex(hexA, hexB, t) {
  const k = Math.max(0, Math.min(1, t));
  const a = parseInt(hexA.slice(1), 16);
  const b = parseInt(hexB.slice(1), 16);
  const r = Math.round(((a >> 16) & 255) * (1 - k) + ((b >> 16) & 255) * k);
  const g = Math.round(((a >> 8) & 255) * (1 - k) + ((b >> 8) & 255) * k);
  const bl = Math.round((a & 255) * (1 - k) + (b & 255) * k);
  return `#${((1 << 24) + (r << 16) + (g << 8) + bl).toString(16).slice(1)}`;
}

function samplePalette(stops, t) {
  const k = Math.max(0, Math.min(1, t));
  const scaled = k * (stops.length - 1);
  const i = Math.min(stops.length - 2, Math.floor(scaled));
  return lerpHex(stops[i], stops[i + 1], scaled - i);
}

function rulerTicksRing(cx = 500, cy = 500, r = 450, count = 24, stroke = 'rgba(255,255,255,0.085)') {
  const lines = [];
  for (let i = 0; i < count; i += 1) {
    const a = (i / count) * Math.PI * 2;
    const len = i % 6 === 0 ? 12 : (i % 3 === 0 ? 7.5 : 3.5);
    lines.push(
      `<line x1="${(cx + Math.cos(a) * r).toFixed(1)}" y1="${(cy + Math.sin(a) * r).toFixed(1)}" ` +
      `x2="${(cx + Math.cos(a) * (r + len)).toFixed(1)}" y2="${(cy + Math.sin(a) * (r + len)).toFixed(1)}" ` +
      `stroke="${stroke}" stroke-width="${i % 6 === 0 ? 1.8 : 1.1}" stroke-linecap="round"/>`
    );
  }
  return lines.join('\n  ');
}

function rulerTicksLine(x0, x1, y, count, color) {
  let out = '';
  for (let i = 0; i < count; i += 1) {
    const x = x0 + (i / (count - 1)) * (x1 - x0);
    const h = i % 4 === 0 ? 9 : 4.5;
    out += `<line x1="${x.toFixed(1)}" y1="${y}" x2="${x.toFixed(1)}" y2="${y - h}" stroke="${color}" stroke-width="${i % 4 === 0 ? 1.3 : 0.9}"/>`;
  }
  return out;
}

// ---------------------------------------------------------------------------
// 3. Multi-Layer Tapered Optical-Bloom Filament Renderer
// ---------------------------------------------------------------------------
const PALETTES = {
  emerald: {
    stops: ['#064e3b', '#059669', '#10b981', '#34d399', '#6ee7b7', '#a7f3d0'],
    accent: '#38bdf8',
    hot: '#d1fae5',
    glow: '#34d399',
    haze: '#059669',
    opScale: 1.0,
    blend: 'screen',
  },
  gold: {
    stops: ['#713f12', '#a16207', '#ca8a04', '#eab308', '#fbbf24', '#fef08a'],
    accent: '#eab308',
    hot: '#fef9c3',
    glow: '#eab308',
    haze: '#140f04',
    opScale: 1.06,
    blend: 'screen',
  },
  emeraldGold: {
    stops: ['#065f46', '#10b981', '#34d399', '#6ee7b7'],
    goldStops: ['#a16207', '#eab308', '#fbbf24', '#fde68a'],
    hot: '#fef9c3',
    glow: '#34d399',
    haze: '#0f1408',
    opScale: 1.02,
    blend: 'screen',
  },
  light: {
    stops: ['#064e3b', '#047857', '#047857', '#059669', '#0f766e'],
    accent: '#0284c7',
    hot: '#064e3b',
    glow: '#047857',
    haze: '#059669',
    opScale: 0.92,
    blend: 'normal',
  },
  nfcEtch: {
    stops: ['#10b981', '#34d399', '#6ee7b7', '#a7f3d0', '#ecfdf5'],
    accent: '#67e8f9',
    hot: '#f0fdf4',
    glow: '#34d399',
    haze: '#059669',
    opScale: 0.96,
    blend: 'screen',
  },
};

function buildSilkLayers(normPts, paletteName, {
  chunks = 104,
  baseWidth = 2.05,
  bloom = true,
  bloomWidthMul = 2.35,
  opMul = 1.0,
  idPrefix = 's',
} = {}) {
  const pal = PALETTES[paletteName] || PALETTES.emerald;
  const isLight = paletteName === 'light';
  const n = normPts.length;
  const chunkLen = Math.ceil(n / chunks);
  const core = [];
  const bloomArr = [];
  const hot = [];

  for (let c = 0; c < chunks; c += 1) {
    const start = c * chunkLen;
    const end = Math.min(n, start + chunkLen + 2);
    if (end - start < 4) continue;
    const slice = normPts.slice(start, end);
    const u = (c + 0.5) / chunks;
    // Smooth fade-in/out across the first/last 9% -> ZERO blunt cutoff tips anywhere
    const env = smoothstep(0, 0.09, u) * smoothstep(1, 0.91, u);
    if (env < 0.02) continue;

    // L/R-SYMMETRIC energy shading!
    // (In Lorenz, signed y correlates +0.88 with x — shading by signed y made the right wing
    // ~31% brighter than the left wing! Shading by radial proximity to the wing center + symmetric
    // vertical position gives true glowing X-bridge depth with balanced L/R wing luminance.)
    let sx = 0;
    let sy = 0;
    for (let i = 0; i < slice.length; i += 1) {
      sx += Math.abs(slice[i][0] - 500) / 400;
      sy += (slice[i][1] - 100) / 800;
    }
    const rAbs = sx / slice.length;
    const vNorm = Math.max(0, Math.min(1, sy / slice.length));
    const coreGlow = 1 - Math.min(1, Math.abs(rAbs - 0.16) * 0.9);
    const shimmer = 0.5 + 0.5 * Math.sin(u * Math.PI * 16 + 0.4);
    const depth = Math.max(0, Math.min(1, 0.42 * coreGlow + 0.34 * vNorm + 0.24 * shimmer));

    let col;
    if (paletteName === 'emeraldGold') {
      // High-frequency smooth gilded-jade weave balanced equally across BOTH wings & bottom lobes
      const mix = 0.5 + 0.5 * Math.sin(u * Math.PI * 18 + 0.15);
      const em = samplePalette(pal.stops, 0.38 + depth * 0.62);
      const gd = samplePalette(pal.goldStops, 0.40 + depth * 0.60);
      col = lerpHex(em, gd, smoothstep(0.40, 0.60, mix));
    } else if (paletteName === 'emerald' || paletteName === 'nfcEtch') {
      const base = samplePalette(pal.stops, 0.38 + depth * 0.62);
      const cyanMix = vNorm < 0.45 ? 0.14 * (0.5 + 0.5 * Math.sin(u * Math.PI * 14)) : 0.02;
      col = lerpHex(base, pal.accent, cyanMix);
    } else if (paletteName === 'light') {
      const base = samplePalette(pal.stops, 0.30 + depth * 0.68);
      const tealMix = vNorm < 0.38 ? 0.16 : 0.03;
      col = lerpHex(base, pal.accent, tealMix);
    } else {
      col = samplePalette(pal.stops, 0.38 + depth * 0.62);
    }

    const d = toSmoothSvgPath(slice);
    const w = (baseWidth * (0.82 + depth * 0.38)).toFixed(2);
    const op = ((isLight ? 0.25 + depth * 0.35 : 0.27 + depth * 0.31) * env * pal.opScale * opMul).toFixed(3);
    core.push(`<path d="${d}" stroke="${col}" stroke-opacity="${op}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`);

    if (bloom && !isLight && c % 2 === 0) {
      const bop = ((0.10 + depth * 0.15) * env * opMul).toFixed(3);
      bloomArr.push(`<path d="${d}" stroke="${col}" stroke-opacity="${bop}" stroke-width="${(baseWidth * bloomWidthMul).toFixed(2)}" stroke-linecap="round" stroke-linejoin="round"/>`);
    }
    if (!isLight && depth > 0.52) {
      const hop = ((depth - 0.42) * 0.40 * env * opMul).toFixed(3);
      const hCol = paletteName === 'emeraldGold'
        ? (Math.sin(u * Math.PI * 18 + 0.15) > 0 ? '#fef9c3' : '#d1fae5')
        : pal.hot;
      hot.push(`<path d="${d}" stroke="${hCol}" stroke-opacity="${hop}" stroke-width="${(baseWidth * 0.62).toFixed(2)}" stroke-linecap="round" stroke-linejoin="round"/>`);
    }
  }

  const defs = bloom && !isLight
    ? `<filter id="${idPrefix}Haze" x="-25%" y="-25%" width="150%" height="150%"><feGaussianBlur stdDeviation="20"/></filter>
    <filter id="${idPrefix}Glow" x="-16%" y="-16%" width="132%" height="132%"><feGaussianBlur stdDeviation="5.2"/></filter>`
    : '';

  const markup = [
    bloom && !isLight ? `<g filter="url(#${idPrefix}Haze)" opacity="0.62">${bloomArr.join('')}</g>` : '',
    bloom && !isLight ? `<g filter="url(#${idPrefix}Glow)" opacity="0.82">${bloomArr.join('')}</g>` : '',
    `<g style="mix-blend-mode:${pal.blend}">${core.join('')}</g>`,
    !isLight ? `<g style="mix-blend-mode:${pal.blend}">${hot.join('')}</g>` : '',
  ].join('\n    ');

  return { defs, markup, pal };
}

// Crisp luminous CLOSED-LOOP icon renderer (zero blunt rounded end-cap stubs!)
function buildIconLayers(normPts, paletteName = 'emerald', strokeBase = 16, glow = true, idPrefix = 'ic', glowScale = 0.9, glowOp = 0.46) {
  const isLight = paletteName === 'light';
  const d = toSmoothSvgPath(normPts, true);
  const gradId = `${idPrefix}Grad`;
  const glowId = `${idPrefix}Glow`;

  const grad = isLight
    ? `<linearGradient id="${gradId}" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#065f46"/>
        <stop offset="48%" stop-color="#047857"/>
        <stop offset="100%" stop-color="#0f766e"/>
      </linearGradient>`
    : `<linearGradient id="${gradId}" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#6ee7b7"/>
        <stop offset="42%" stop-color="#34d399"/>
        <stop offset="68%" stop-color="#5eead4"/>
        <stop offset="100%" stop-color="#a7f3d0"/>
      </linearGradient>`;

  const filter = glow && !isLight
    ? `<filter id="${glowId}" x="-28%" y="-28%" width="156%" height="156%"><feGaussianBlur stdDeviation="${(strokeBase * glowScale).toFixed(1)}"/></filter>`
    : '';

  const layers = [
    glow && !isLight ? `<path d="${d}" stroke="#34d399" stroke-opacity="${glowOp.toFixed(2)}" stroke-width="${(strokeBase * 1.75).toFixed(1)}" stroke-linecap="round" stroke-linejoin="round" filter="url(#${glowId})"/>` : '',
    `<path d="${d}" stroke="url(#${gradId})" stroke-opacity="${isLight ? '0.94' : '0.92'}" stroke-width="${strokeBase.toFixed(1)}" stroke-linecap="round" stroke-linejoin="round"/>`,
    !isLight ? `<path d="${d}" stroke="#ecfdf5" stroke-opacity="0.34" stroke-width="${(strokeBase * 0.36).toFixed(1)}" stroke-linecap="round" stroke-linejoin="round"/>` : '',
  ].join('\n  ');

  return { defs: grad + '\n    ' + filter, markup: layers };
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

// ---------------------------------------------------------------------------
// 4. Cinema-Grade Seamless Periodic-Orbit Animated GIF Renderer
// ---------------------------------------------------------------------------
async function renderAnimatedGif(silkRaw, cometRaw, sharedBounds, outPath, {
  size = 512,
  fps = 30,
  frames = 90,
  palette = 'emerald',
} = {}) {
  if (!sharp) return false;
  try {
    execFileSync('ffmpeg', ['-version'], { stdio: 'ignore' });
  } catch (_) {
    return false;
  }

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'lorenz-xz-gif-'));
  const padX = Math.round(size * 0.122);
  const padY = Math.round(size * 0.114);
  const normSilk = normalize3D(silkRaw, size, padX, padY, 1, sharedBounds);
  const normComet = normalize3D(cometRaw, size, padX, padY, 1, sharedBounds);

  const isGold = palette === 'gold';
  const accent = isGold ? '#eab308' : '#34d399';
  const midGlow = isGold ? '#fbbf24' : '#6ee7b7';
  const hotCol = isGold ? '#fef9c3' : '#d1fae5';
  const hazeCol = isGold ? '#140f04' : '#059669';
  const tailCol = isGold ? '#ca8a04' : '#38bdf8';

  const baseW = Math.max(0.85, size * 0.0024);
  const silk = buildSilkLayers(normSilk, palette, {
    chunks: 92,
    baseWidth: baseW,
    bloom: true,
    bloomWidthMul: 2.4,
    opMul: 0.56,
    idPrefix: 'gb',
  });

  const ticks = rulerTicksRing(size / 2, size / 2, size * 0.45, 24, 'rgba(255,255,255,0.085)');
  const baseSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" fill="none">
    <defs>
      <radialGradient id="gbg" cx="50%" cy="48%" r="56%">
        <stop offset="0%" stop-color="${isGold ? '#140f04' : accent}" stop-opacity="${isGold ? '0.42' : '0.14'}"/>
        <stop offset="56%" stop-color="${isGold ? '#0b0a07' : hazeCol}" stop-opacity="${isGold ? '0.22' : '0.04'}"/>
        <stop offset="100%" stop-color="#07090d" stop-opacity="0"/>
      </radialGradient>
      ${silk.defs}
    </defs>
    <rect width="${size}" height="${size}" fill="#07090d"/>
    <rect width="${size}" height="${size}" fill="url(#gbg)"/>
    <circle cx="${size / 2}" cy="${size / 2}" r="${(size * 0.45).toFixed(1)}" stroke="rgba(255,255,255,0.05)" stroke-width="${Math.max(0.8, size / 512)}"/>
    ${ticks}
    ${silk.markup}
  </svg>`;

  const baseBuf = await sharp(Buffer.from(baseSvg)).png({ compressionLevel: 6 }).toBuffer();

  const n = normComet.length;
  const tailPts = Math.round(n * 0.32);
  const tailSlices = 18;
  const coreW = Math.max(1.65, size * 0.0050);
  const headR = Math.max(2.2, size * 0.0072);

  const buildCometMarkup = (headIdx, brightMul = 1.0) => {
    const out = [];
    for (let s = 0; s < tailSlices; s += 1) {
      const f0 = s / tailSlices; // 0 = oldest tail tip, 1 = head
      const f1 = (s + 1) / tailSlices;
      const offStart = Math.round(tailPts * (1 - f0));
      const offEnd = Math.round(tailPts * (1 - f1));
      const segs = [];
      let cur = [];
      let prevIdx = -1;
      for (let k = offStart; k >= offEnd; k -= 1) {
        const idx = (headIdx - k + n) % n;
        // Guard strictly against drawing a wrap-around chord across array boundary
        if (prevIdx !== -1 && idx < prevIdx) {
          if (cur.length > 1) segs.push(toSmoothSvgPath(cur));
          cur = [];
        }
        cur.push(normComet[idx]);
        prevIdx = idx;
      }
      if (cur.length > 1) segs.push(toSmoothSvgPath(cur));
      const t = (f0 + f1) * 0.5;
      const op = (Math.pow(t, 1.95) * 0.96 * brightMul).toFixed(3);
      const col = t > 0.72
        ? lerpHex(midGlow, hotCol, (t - 0.72) / 0.28)
        : (t > 0.30 ? lerpHex(accent, midGlow, (t - 0.30) / 0.42) : lerpHex(tailCol, accent, t / 0.30));
      const w = (coreW * (0.45 + 0.78 * t)).toFixed(2);
      for (const d of segs) {
        if (t > 0.45) {
          out.push(`<path d="${d}" stroke="${midGlow}" stroke-opacity="${(Number(op) * 0.32).toFixed(3)}" stroke-width="${(Number(w) * 2.7).toFixed(2)}" stroke-linecap="round" stroke-linejoin="round" filter="url(#cg)"/>`);
        }
        out.push(`<path d="${d}" stroke="${col}" stroke-opacity="${op}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`);
      }
    }
    const [hx, hy] = normComet[headIdx];
    out.push(`<circle cx="${hx}" cy="${hy}" r="${(headR * 3.4).toFixed(1)}" fill="url(#hd)" opacity="${(0.95 * brightMul).toFixed(2)}"/>`);
    out.push(`<circle cx="${hx}" cy="${hy}" r="${(headR * 0.78).toFixed(1)}" fill="#ffffff" opacity="${(0.95 * brightMul).toFixed(2)}"/>`);
    return out.join('');
  };

  // Render frames in small parallel batches so memory stays flat
  const batchSize = 10;
  for (let start = 0; start < frames; start += batchSize) {
    const tasks = [];
    for (let f = start; f < Math.min(frames, start + batchSize); f += 1) {
      const h1 = Math.floor((f / frames) * n);
      const h2 = (h1 + Math.floor(n / 2)) % n;
      const overlaySvg = `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" fill="none">
        <defs>
          <filter id="cg" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="${(size * 0.0065).toFixed(2)}"/></filter>
          <radialGradient id="hd" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stop-color="#ffffff" stop-opacity="0.95"/>
            <stop offset="32%" stop-color="${midGlow}" stop-opacity="0.65"/>
            <stop offset="100%" stop-color="${accent}" stop-opacity="0"/>
          </radialGradient>
        </defs>
        ${buildCometMarkup(h2, 0.56)}
        ${buildCometMarkup(h1, 1.0)}
      </svg>`;
      tasks.push(
        sharp(baseBuf)
          .composite([{ input: Buffer.from(overlaySvg), blend: 'screen' }])
          .png({ compressionLevel: 5 })
          .toFile(path.join(tmpDir, `f-${String(f).padStart(3, '0')}.png`))
      );
    }
    await Promise.all(tasks);
  }

  const palFile = path.join(tmpDir, 'palette.png');
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  execFileSync('ffmpeg', [
    '-y', '-framerate', String(fps),
    '-i', path.join(tmpDir, 'f-%03d.png'),
    '-vf', 'palettegen=max_colors=256:stats_mode=full',
    palFile,
  ], { stdio: 'ignore' });
  execFileSync('ffmpeg', [
    '-y', '-framerate', String(fps),
    '-i', path.join(tmpDir, 'f-%03d.png'),
    '-i', palFile,
    '-lavfi', 'paletteuse=dither=sierra2_4a:diff_mode=rectangle',
    '-loop', '0',
    outPath,
  ], { stdio: 'ignore' });
  fs.rmSync(tmpDir, { recursive: true, force: true });
  return true;
}

// ---------------------------------------------------------------------------
// 5. Main Asset Pipeline
// ---------------------------------------------------------------------------
async function main() {
  const rawAll = integrateOrbit(4000, 220000, 0.004);

  // Harmonized real RK4 x-z tiers:
  //   1. silkWin:   ~52 symmetric loops, inner saddle endpoints & anti-whisker (zero stray rim lines!)
  //   2. printWin:  ~30 symmetric loops, inner saddle endpoints & anti-whisker
  //   3. ogWin:     ~10 symmetric loops with balanced thirds (tuned for build.js fixed og-card.png strokes)
  //   4. iconWin:   CLOSED near-periodic 2L/2R orbit (dist=0.153, cos=0.99994, minX=-15.5, maxX=+15.5) -> ZERO blunt stubs!
  //   5. engraveWin:CLOSED near-periodic 4L/4R orbit (40mm CNC/laser etching air gaps)
  //   6. cometWin:  exact 2L/2R near-periodic orbit for seamless GIF loop
  const silkWin = findBalancedWindow(rawAll, 16500, 7, 400, 52, { minOuterFill: 0.06, innerEnds: true, antiWhisker: true });
  const printWin = findBalancedWindow(rawAll, 9600, 6, 350, 30, { minOuterFill: 0.05, innerEnds: true, antiWhisker: true });
  const ogWin = findBalancedWindow(rawAll, 2800, 5, 200, 10, { requireBalancedThirds: true, minOuterFill: 0.05, innerEnds: true });
  const iconWin = findPeriodicOrbit(rawAll, 650, 1100, 2, 2);
  const cometWin = iconWin;
  const engraveWin = findPeriodicOrbit(rawAll, 2000, 2600, 4, 4);

  const silkBounds = getBounds(silkWin.picked);
  const silkNorm = normalize3D(silkWin.picked, 1000, 122, 114, 1, silkBounds);
  const silkWideNorm = normalize3D(silkWin.picked, 1000, 88, 76, 1, silkBounds);
  const printNorm = normalize3D(printWin.picked, 1000, 96, 86, 1);
  const ogNorm = normalize3D(ogWin.picked, 1000, 104, 96, 1);
  const icon1000Norm = normalize3D(iconWin.picked, 1000, 110, 100, 1);
  const favNorm = normalize3D(iconWin.picked, 64, 7.6, 7.0, 1);
  const engraveNorm = normalize3D(engraveWin.picked, 1000, 112, 100, 1);

  const ogPath = toSmoothSvgPath(ogNorm);
  const ogSegs = splitPathSegments(ogNorm, 3);
  const icon1000Segs = splitPathSegments(icon1000Norm, 3);
  const endPt = ogNorm[ogNorm.length - 1];

  // -------------------------------------------------------------------------
  // A. Repo Assets: src/assets/favicon.svg & scripts/lib/lorenz-path.js
  // -------------------------------------------------------------------------
  // IMPORTANT: Keep exact 3 <rect x="1.5" .../> elements AND ensure the FIRST
  // mark element after the 3rd rect starts with <path (NOT <g>) so scripts/build.js
  // toFullBleedIconSvg() wraps all paths cleanly inside scale(0.82) safe zone.
  const favD = toSmoothSvgPath(favNorm, true);
  const faviconSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" fill="none">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#141924"/>
      <stop offset="100%" stop-color="#06080c"/>
    </linearGradient>
    <radialGradient id="gl" cx="50%" cy="46%" r="54%">
      <stop offset="0%" stop-color="#34d399" stop-opacity="0.26"/>
      <stop offset="100%" stop-color="#06080c" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="wg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#6ee7b7"/>
      <stop offset="48%" stop-color="#34d399"/>
      <stop offset="76%" stop-color="#5eead4"/>
      <stop offset="100%" stop-color="#a7f3d0"/>
    </linearGradient>
    <filter id="fg" x="-25%" y="-25%" width="150%" height="150%">
      <feGaussianBlur stdDeviation="0.95"/>
    </filter>
  </defs>
  <rect x="1.5" y="1.5" width="61" height="61" rx="15" fill="url(#bg)"/>
  <rect x="1.5" y="1.5" width="61" height="61" rx="15" fill="url(#gl)"/>
  <rect x="1.5" y="1.5" width="61" height="61" rx="15" stroke="rgba(167,243,208,0.26)" stroke-width="1.5"/>
  <path d="${favD}" stroke="#34d399" stroke-opacity="0.36" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round" filter="url(#fg)"/>
  <path d="${favD}" stroke="url(#wg)" stroke-width="1.95" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="${favD}" stroke="#ecfdf5" stroke-opacity="0.38" stroke-width="0.65" stroke-linecap="round" stroke-linejoin="round"/>
</svg>
`;
  writeFile(path.join(ASSETS_DIR, 'favicon.svg'), faviconSvg);

  const ogSilk = buildSilkLayers(silkWideNorm, 'emerald', {
    chunks: 100,
    baseWidth: 2.35,
    bloom: true,
    bloomWidthMul: 2.3,
    opMul: 1.08,
    idPrefix: 'sog',
  });

  writeFile(
    path.join(__dirname, 'lib', 'lorenz-path.js'),
    `// Auto-generated by scripts/generate-lorenz.js — do not edit by hand\nmodule.exports = {\n` +
      `  FINE_PATH: ${JSON.stringify(ogPath)},\n` +
      `  FINE_SEGS: ${JSON.stringify(ogSegs)},\n` +
      `  ICON_SEGS: ${JSON.stringify(icon1000Segs)},\n` +
      `  END_PT: ${JSON.stringify(endPt)},\n` +
      `  OG_SILK_DEFS: ${JSON.stringify(ogSilk.defs)},\n` +
      `  OG_SILK_MARKUP: ${JSON.stringify(ogSilk.markup)},\n};\n`
  );
  if (process.env.LORENZ_REPO_ONLY === '1') {
    console.log('Updated repo-only assets (favicon.svg, scripts/lib/lorenz-path.js).');
    return;
  }

  // -------------------------------------------------------------------------
  // B. Common Master Avatars & Master SVGs (1000x1000 viewBox, circle-safe!)
  // -------------------------------------------------------------------------
  const darkTicks = rulerTicksRing(500, 500, 450, 24, 'rgba(255,255,255,0.085)');
  const lightTicks = rulerTicksRing(500, 500, 450, 24, 'rgba(9,10,14,0.12)');

  const makeAvatarSvg = (palette, isLight = false) => {
    const silk = buildSilkLayers(silkNorm, palette, {
      chunks: 108,
      baseWidth: isLight ? 2.25 : 2.15,
      bloom: !isLight,
      bloomWidthMul: 2.35,
      opMul: isLight ? 1.12 : 1.04,
      idPrefix: palette,
    });
    const bg0 = isLight ? '#fafaf7' : '#0b0e14';
    const bg1 = isLight ? '#ecece6' : '#050608';
    const glowCol = palette === 'gold' ? '#eab308' : (isLight ? '#059669' : '#34d399');
    const hazeCol = palette === 'gold' ? '#140f04' : (palette === 'emeraldGold' ? '#0f1408' : '#059669');
    return `<svg xmlns="http://www.w3.org/2000/svg" width="1000" height="1000" viewBox="0 0 1000 1000" fill="none">
  <defs>
    <radialGradient id="bg" cx="50%" cy="48%" r="62%">
      <stop offset="0%" stop-color="${bg0}"/>
      <stop offset="100%" stop-color="${bg1}"/>
    </radialGradient>
    <radialGradient id="rg" cx="50%" cy="48%" r="54%">
      <stop offset="0%" stop-color="${palette === 'gold' ? '#1a1405' : glowCol}" stop-opacity="${isLight ? '0.09' : (palette === 'gold' ? '0.45' : '0.13')}"/>
      <stop offset="56%" stop-color="${hazeCol}" stop-opacity="${isLight ? '0.025' : (palette === 'gold' ? '0.20' : '0.04')}"/>
      <stop offset="100%" stop-color="${bg1}" stop-opacity="0"/>
    </radialGradient>
    ${silk.defs}
  </defs>
  <rect width="1000" height="1000" fill="url(#bg)"/>
  <rect width="1000" height="1000" fill="url(#rg)"/>
  <circle cx="500" cy="500" r="450" stroke="${isLight ? 'rgba(9,10,14,0.065)' : 'rgba(255,255,255,0.05)'}" stroke-width="1.5"/>
  ${isLight ? lightTicks : darkTicks}
  ${silk.markup}
</svg>`;
  };

  const iconMarkDark = buildIconLayers(icon1000Norm, 'emerald', 24, true, 'ikD');
  const icon512Svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1000" height="1000" viewBox="0 0 1000 1000" fill="none">
  <defs>
    <radialGradient id="bg" cx="50%" cy="48%" r="62%">
      <stop offset="0%" stop-color="#111620"/>
      <stop offset="100%" stop-color="#06080c"/>
    </radialGradient>
    <radialGradient id="rg" cx="50%" cy="46%" r="54%">
      <stop offset="0%" stop-color="#34d399" stop-opacity="0.22"/>
      <stop offset="100%" stop-color="#06080c" stop-opacity="0"/>
    </radialGradient>
    ${iconMarkDark.defs}
  </defs>
  <rect width="1000" height="1000" fill="url(#bg)"/>
  <rect width="1000" height="1000" fill="url(#rg)"/>
  <g transform="translate(500 500) scale(0.84) translate(-500 -500)">
    ${iconMarkDark.markup}
  </g>
</svg>`;

  const iconTransDark = buildIconLayers(icon1000Norm, 'emerald', 26, true, 'td');
  const transparentIconDarkBgSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="1000" height="1000" viewBox="0 0 1000 1000" fill="none">
  <defs>${iconTransDark.defs}</defs>
  <g transform="translate(500 500) scale(0.88) translate(-500 -500)">${iconTransDark.markup}</g>
</svg>`;

  const iconTransLight = buildIconLayers(icon1000Norm, 'light', 22, false, 'tl');
  const transparentIconLightBgSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="1000" height="1000" viewBox="0 0 1000 1000" fill="none">
  <defs>${iconTransLight.defs}</defs>
  <g transform="translate(500 500) scale(0.88) translate(-500 -500)">${iconTransLight.markup}</g>
</svg>`;

  const markEmeraldSvg = makeAvatarSvg('emerald', false);
  const markGoldSvg = makeAvatarSvg('gold', false);
  const markEmeraldGoldSvg = makeAvatarSvg('emeraldGold', false);
  const markLightSvg = makeAvatarSvg('light', true);

  // Print & Engraving monochrome vectors (transparent bg for universal print/slide placement)
  const printPathD = toSmoothSvgPath(printNorm);
  const monoBlackSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="1000" height="1000" viewBox="0 0 1000 1000" fill="none">
  <path d="${printPathD}" stroke="#090a0e" stroke-width="2.9" stroke-opacity="0.88" stroke-linecap="round" stroke-linejoin="round"/>
</svg>`;
  const monoWhiteSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="1000" height="1000" viewBox="0 0 1000 1000" fill="none">
  <path d="${printPathD}" stroke="#f4f4f5" stroke-width="2.9" stroke-opacity="0.90" stroke-linecap="round" stroke-linejoin="round"/>
</svg>`;
  const engraveSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="40mm" height="40mm" viewBox="0 0 1000 1000" fill="none">
  <path d="${toSmoothSvgPath(engraveNorm, true)}" stroke="#000000" stroke-width="7.2" stroke-linecap="round" stroke-linejoin="round"/>
</svg>`;

  writeFile(path.join(OUT_KIT, 'lorenz-xz-mark-dark.svg'), markEmeraldSvg);
  writeFile(path.join(OUT_KIT, 'lorenz-xz-mark-gold.svg'), markGoldSvg);
  writeFile(path.join(OUT_KIT, 'lorenz-xz-mark-light.svg'), markLightSvg);
  writeFile(path.join(OUT_KIT, 'lorenz-xz-mark-mono-black.svg'), monoBlackSvg);
  writeFile(path.join(OUT_KIT, 'lorenz-xz-mark-mono-white.svg'), monoWhiteSvg);
  writeFile(path.join(OUT_KIT, 'lorenz-xz-engraving-40mm.svg'), engraveSvg);

  // -------------------------------------------------------------------------
  // C. CR80 Metallic NFC Card (85.6mm x 53.98mm -> 1070 x 675 viewBox)
  // -------------------------------------------------------------------------
  const nfcSilk = buildSilkLayers(silkWideNorm, 'nfcEtch', {
    chunks: 96,
    baseWidth: 2.35,
    bloom: true,
    bloomWidthMul: 2.2,
    opMul: 0.92,
    idPrefix: 'nfc',
  });
  const nfcSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="1070" height="675" viewBox="0 0 1070 675" fill="none">
  <defs>
    <linearGradient id="metal" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#141923"/>
      <stop offset="48%" stop-color="#080a0f"/>
      <stop offset="100%" stop-color="#111722"/>
    </linearGradient>
    <linearGradient id="sheen" x1="0" y1="0" x2="0.85" y2="1">
      <stop offset="0%" stop-color="#ffffff" stop-opacity="0.055"/>
      <stop offset="35%" stop-color="#ffffff" stop-opacity="0"/>
      <stop offset="100%" stop-color="#34d399" stop-opacity="0.035"/>
    </linearGradient>
    <radialGradient id="ng" cx="76%" cy="50%" r="42%">
      <stop offset="0%" stop-color="#34d399" stop-opacity="0.16"/>
      <stop offset="100%" stop-color="#080a0f" stop-opacity="0"/>
    </radialGradient>
    ${nfcSilk.defs}
  </defs>
  <rect width="1070" height="675" rx="34" fill="url(#metal)"/>
  <rect width="1070" height="675" rx="34" fill="url(#sheen)"/>
  <rect width="1070" height="675" rx="34" fill="url(#ng)"/>
  <rect x="1.5" y="1.5" width="1067" height="672" rx="32.5" stroke="rgba(255,255,255,0.13)" stroke-width="1.8"/>
  <rect x="26" y="26" width="1018" height="623" rx="20" stroke="rgba(255,255,255,0.035)" stroke-width="1"/>
  <g transform="translate(550, 96) scale(0.47)">
    ${nfcSilk.markup}
  </g>
  <path d="M88 94 A24 24 0 0 1 88 134 M98 86 A35 35 0 0 1 98 142 M108 78 A46 46 0 0 1 108 150" stroke="rgba(255,255,255,0.46)" stroke-width="2.6" stroke-linecap="round"/>
  <line x1="88" y1="426" x2="492" y2="426" stroke="rgba(255,255,255,0.12)" stroke-width="1.2"/>
  ${rulerTicksLine(88, 408, 426, 17, 'rgba(52,211,153,0.46)')}
  <text x="88" y="484" fill="#f4f4f5" font-family="Helvetica Neue, Helvetica, Arial, sans-serif" font-size="38" font-weight="600" letter-spacing="4.6">DHRUV BAROCHIYA</text>
  <text x="88" y="528" fill="#34d399" font-family="Menlo, ui-monospace, monospace" font-size="16.5" letter-spacing="2.4">SENIOR SOFTWARE ENGINEER · HPE</text>
  <text x="88" y="576" fill="#a1a1aa" font-family="Menlo, ui-monospace, monospace" font-size="17" letter-spacing="0.9">dhruvbarochiya.com</text>
</svg>`;
  writeFile(path.join(OUT_KIT, 'nfc-card-xz-front-cr80.svg'), nfcSvg);

  // -------------------------------------------------------------------------
  // D. X Banner (1500 x 500) — profile-avatar safe lower-left zone!
  // -------------------------------------------------------------------------
  const xbSilk = buildSilkLayers(silkWideNorm, 'emerald', {
    chunks: 104,
    baseWidth: 2.3,
    bloom: true,
    bloomWidthMul: 2.35,
    opMul: 1.08,
    idPrefix: 'xb',
  });
  const xBannerSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="1500" height="500" viewBox="0 0 1500 500" fill="none">
  <defs>
    <linearGradient id="xb" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#0b0e14"/>
      <stop offset="100%" stop-color="#050608"/>
    </linearGradient>
    <radialGradient id="xg" cx="77%" cy="50%" r="36%">
      <stop offset="0%" stop-color="#34d399" stop-opacity="0.16"/>
      <stop offset="60%" stop-color="#059669" stop-opacity="0.05"/>
      <stop offset="100%" stop-color="#050608" stop-opacity="0"/>
    </radialGradient>
    ${xbSilk.defs}
  </defs>
  <rect width="1500" height="500" fill="url(#xb)"/>
  <rect width="1500" height="500" fill="url(#xg)"/>
  <line x1="0" y1="54" x2="1500" y2="54" stroke="rgba(255,255,255,0.035)" stroke-width="1"/>
  <line x1="0" y1="446" x2="1500" y2="446" stroke="rgba(255,255,255,0.035)" stroke-width="1"/>
  <g transform="translate(932, 18) scale(0.464)">
    ${xbSilk.markup}
  </g>
  <text x="112" y="138" fill="#34d399" font-family="Menlo, ui-monospace, monospace" font-size="16" letter-spacing="3.0">+ PLATFORM · AI SYSTEMS · TOOLING</text>
  <text x="110" y="216" fill="#f4f4f5" font-family="Helvetica Neue, Helvetica, Arial, sans-serif" font-size="72" font-weight="700" letter-spacing="-2.1">Dhruv Barochiya</text>
  <text x="112" y="272" fill="#a1a1aa" font-family="Menlo, ui-monospace, monospace" font-size="18.5" letter-spacing="0.6">dhruvbarochiya.com · github.com/dbarochiya</text>
  <line x1="112" y1="312" x2="588" y2="312" stroke="rgba(255,255,255,0.10)" stroke-width="1"/>
  ${rulerTicksLine(112, 412, 312, 21, 'rgba(52,211,153,0.48)')}
</svg>`;
  writeFile(path.join(OUT_KIT, 'x-banner-xz-1500x500.svg'), xBannerSvg);

  // -------------------------------------------------------------------------
  // E. Substack Complete Branding Pack (exact dimensions & optical spacing)
  // -------------------------------------------------------------------------
  const wmDarkIcon = buildIconLayers(icon1000Norm, 'emerald', 24, true, 'wmd', 0.56, 0.28);
  const wmDarkSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="1344" height="256" viewBox="0 0 1344 256" fill="none">
  <defs>${wmDarkIcon.defs}</defs>
  <g transform="translate(120, 28) scale(0.20)">${wmDarkIcon.markup}</g>
  <text x="336" y="154" fill="#f4f4f5" font-family="Helvetica Neue, Helvetica, Arial, sans-serif" font-size="82" font-weight="700" letter-spacing="-2.2">Technical Glitch</text>
  <text x="939" y="154" fill="#34d399" font-family="Georgia, serif" font-style="italic" font-size="64">by Dhruv</text>
</svg>`;

  const wmLightIcon = buildIconLayers(icon1000Norm, 'light', 22, false, 'wml');
  const wmLightSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="1344" height="256" viewBox="0 0 1344 256" fill="none">
  <defs>${wmLightIcon.defs}</defs>
  <g transform="translate(120, 28) scale(0.20)">${wmLightIcon.markup}</g>
  <text x="336" y="154" fill="#111317" font-family="Helvetica Neue, Helvetica, Arial, sans-serif" font-size="82" font-weight="700" letter-spacing="-2.2">Technical Glitch</text>
  <text x="939" y="154" fill="#047857" font-family="Georgia, serif" font-style="italic" font-size="64">by Dhruv</text>
</svg>`;

  const ehSilk = buildSilkLayers(silkWideNorm, 'emerald', {
    chunks: 96,
    baseWidth: 2.55,
    bloom: true,
    bloomWidthMul: 2.2,
    opMul: 1.05,
    idPrefix: 'eh',
  });
  const emailHeaderSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="1100" height="220" viewBox="0 0 1100 220" fill="none">
  <defs>
    <linearGradient id="eh" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#0d1118"/>
      <stop offset="100%" stop-color="#050608"/>
    </linearGradient>
    <radialGradient id="ehg" cx="84%" cy="50%" r="36%">
      <stop offset="0%" stop-color="#34d399" stop-opacity="0.17"/>
      <stop offset="100%" stop-color="#050608" stop-opacity="0"/>
    </radialGradient>
    <clipPath id="ehClip"><rect width="1100" height="220" rx="14"/></clipPath>
    ${ehSilk.defs}
  </defs>
  <g clip-path="url(#ehClip)">
    <rect width="1100" height="220" fill="url(#eh)"/>
    <rect width="1100" height="220" fill="url(#ehg)"/>
    <g transform="translate(838, 12) scale(0.196)">${ehSilk.markup}</g>
    <text x="56" y="106" fill="#f4f4f5" font-family="Helvetica Neue, Helvetica, Arial, sans-serif" font-size="56" font-weight="700" letter-spacing="-1.6">Technical Glitch</text>
    <text x="486" y="106" fill="#34d399" font-family="Georgia, serif" font-style="italic" font-size="44">by Dhruv</text>
    <text x="58" y="148" fill="#a1a1aa" font-family="Menlo, ui-monospace, monospace" font-size="14" letter-spacing="2.2">+ PLATFORM · AI SYSTEMS · DHRUVBAROCHIYA.COM</text>
    <line x1="56" y1="184" x2="736" y2="184" stroke="rgba(255,255,255,0.09)" stroke-width="1"/>
    ${rulerTicksLine(56, 304, 184, 17, 'rgba(52,211,153,0.48)')}
  </g>
  <rect x="0.75" y="0.75" width="1098.5" height="218.5" rx="13.5" stroke="rgba(255,255,255,0.095)" stroke-width="1.5"/>
</svg>`;

  const cvSilk = buildSilkLayers(silkWideNorm, 'emerald', {
    chunks: 104,
    baseWidth: 2.3,
    bloom: true,
    bloomWidthMul: 2.35,
    opMul: 1.08,
    idPrefix: 'cv',
  });
  const coverSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="480" viewBox="0 0 1600 480" fill="none">
  <defs>
    <linearGradient id="cv" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#0b0e14"/>
      <stop offset="100%" stop-color="#050608"/>
    </linearGradient>
    <radialGradient id="cvg" cx="78%" cy="50%" r="36%">
      <stop offset="0%" stop-color="#34d399" stop-opacity="0.16"/>
      <stop offset="60%" stop-color="#059669" stop-opacity="0.045"/>
      <stop offset="100%" stop-color="#050608" stop-opacity="0"/>
    </radialGradient>
    ${cvSilk.defs}
  </defs>
  <rect width="1600" height="480" fill="url(#cv)"/>
  <rect width="1600" height="480" fill="url(#cvg)"/>
  <line x1="0" y1="48" x2="1600" y2="48" stroke="rgba(255,255,255,0.032)" stroke-width="1"/>
  <line x1="0" y1="432" x2="1600" y2="432" stroke="rgba(255,255,255,0.032)" stroke-width="1"/>
  <g transform="translate(1038, 12) scale(0.456)">
    ${cvSilk.markup}
  </g>
  <text x="116" y="164" fill="#34d399" font-family="Menlo, ui-monospace, monospace" font-size="16.5" letter-spacing="3.0">+ TECHNICAL GLITCH · NEWSLETTER</text>
  <text x="114" y="246" fill="#f4f4f5" font-family="Helvetica Neue, Helvetica, Arial, sans-serif" font-size="74" font-weight="700" letter-spacing="-2.2">Technical Glitch</text>
  <text x="116" y="302" fill="#d4d4d8" font-family="Georgia, serif" font-style="italic" font-size="25.5">Technology, people, and systems — especially when they go sideways.</text>
  <text x="116" y="356" fill="#8b8b96" font-family="Menlo, ui-monospace, monospace" font-size="16.5" letter-spacing="0.8">by Dhruv Barochiya · dhruvbarochiya.com</text>
  <line x1="116" y1="392" x2="680" y2="392" stroke="rgba(255,255,255,0.10)" stroke-width="1"/>
  ${rulerTicksLine(116, 444, 392, 21, 'rgba(52,211,153,0.48)')}
</svg>`;

  const wSilk = buildSilkLayers(silkWideNorm, 'emerald', {
    chunks: 108,
    baseWidth: 2.1,
    bloom: true,
    bloomWidthMul: 2.4,
    opMul: 1.08,
    idPrefix: 'wl',
  });
  const welcomeSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="1200" viewBox="0 0 1200 1200" fill="none">
  <defs>
    <radialGradient id="wb" cx="50%" cy="42%" r="68%">
      <stop offset="0%" stop-color="#0d1118"/>
      <stop offset="100%" stop-color="#050608"/>
    </radialGradient>
    <radialGradient id="wg" cx="50%" cy="40%" r="48%">
      <stop offset="0%" stop-color="#34d399" stop-opacity="0.15"/>
      <stop offset="62%" stop-color="#059669" stop-opacity="0.04"/>
      <stop offset="100%" stop-color="#050608" stop-opacity="0"/>
    </radialGradient>
    ${wSilk.defs}
  </defs>
  <rect width="1200" height="1200" fill="url(#wb)"/>
  <rect width="1200" height="1200" fill="url(#wg)"/>
  <rect x="64" y="64" width="1072" height="1072" rx="34" stroke="rgba(255,255,255,0.085)" stroke-width="1.5"/>
  <g transform="translate(245, 114) scale(0.71)">
    ${wSilk.markup}
  </g>
  <text x="600" y="846" text-anchor="middle" fill="#34d399" font-family="Menlo, ui-monospace, monospace" font-size="20" letter-spacing="3.6">+ DHRUVBAROCHIYA.COM</text>
  <text x="600" y="932" text-anchor="middle" fill="#f4f4f5" font-family="Helvetica Neue, Helvetica, Arial, sans-serif" font-size="84" font-weight="700" letter-spacing="-2.4">Technical Glitch</text>
  <text x="600" y="996" text-anchor="middle" fill="#a1a1aa" font-family="Georgia, serif" font-style="italic" font-size="36">by Dhruv Barochiya</text>
  <line x1="360" y1="1048" x2="840" y2="1048" stroke="rgba(255,255,255,0.11)" stroke-width="1.2"/>
  ${rulerTicksLine(360, 840, 1048, 25, 'rgba(52,211,153,0.40)')}
</svg>`;

  const subOgSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630" fill="none">
  <defs>
    <radialGradient id="og" cx="77%" cy="50%" r="44%">
      <stop offset="0%" stop-color="#34d399" stop-opacity="0.16"/>
      <stop offset="62%" stop-color="#059669" stop-opacity="0.045"/>
      <stop offset="100%" stop-color="#050608" stop-opacity="0"/>
    </radialGradient>
    ${ogSilk.defs}
  </defs>
  <rect width="1200" height="630" fill="#07090d"/>
  <rect width="1200" height="630" fill="url(#og)"/>
  <g transform="translate(716, 118) scale(0.394)">
    ${ogSilk.markup}
  </g>
  <rect x="64" y="64" width="1072" height="502" rx="22" stroke="rgba(255,255,255,0.095)" stroke-width="1.5"/>
  <text x="116" y="156" fill="#34d399" font-family="Menlo, ui-monospace, monospace" font-size="18" letter-spacing="2.8">+ SUBSTACK · NEWSLETTER</text>
  <text x="114" y="286" fill="#f4f4f5" font-family="Helvetica Neue, Helvetica, Arial, sans-serif" font-size="68" font-weight="700" letter-spacing="-2.0">Technical Glitch</text>
  <text x="116" y="348" fill="#34d399" font-family="Georgia, serif" font-style="italic" font-size="38">by Dhruv Barochiya</text>
  <text x="116" y="406" fill="#a1a1aa" font-family="Helvetica Neue, Helvetica, Arial, sans-serif" font-size="21">Technology, people, and systems — when they go sideways.</text>
  <line x1="116" y1="454" x2="540" y2="454" stroke="rgba(255,255,255,0.09)" stroke-width="1"/>
  ${rulerTicksLine(116, 356, 454, 17, 'rgba(52,211,153,0.36)')}
  <text x="116" y="508" fill="#8b8b96" font-family="Menlo, ui-monospace, monospace" font-size="18">dbarochiya.substack.com · dhruvbarochiya.com</text>
</svg>`;

  if (sharp) {
    await Promise.all([
      renderPng(markEmeraldSvg, path.join(OUT_KIT, 'avatar-emerald-1024.png'), 1024, 1024),
      renderPng(markEmeraldSvg, path.join(OUT_KIT, 'avatar-emerald-400.png'), 400, 400),
      renderPng(markGoldSvg, path.join(OUT_KIT, 'avatar-gold-1024.png'), 1024, 1024),
      renderPng(markEmeraldGoldSvg, path.join(OUT_KIT, 'avatar-emerald-gold-1024.png'), 1024, 1024),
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

    const ok1 = await renderAnimatedGif(silkWin.picked, cometWin.picked, silkBounds, path.join(OUT_KIT, 'lorenz-xz-animated-512.gif'), { size: 512, fps: 30, frames: 90, palette: 'emerald' });
    const ok2 = await renderAnimatedGif(silkWin.picked, cometWin.picked, silkBounds, path.join(OUT_KIT, 'lorenz-xz-gold-animated-512.gif'), { size: 512, fps: 30, frames: 90, palette: 'gold' });
    const ok3 = await renderAnimatedGif(silkWin.picked, cometWin.picked, silkBounds, path.join(SUB_DIR, 'substack-logo-animated-256.gif'), { size: 256, fps: 30, frames: 90, palette: 'emerald' });
    const ok4 = await renderAnimatedGif(silkWin.picked, cometWin.picked, silkBounds, path.join(OUT_KIT, 'lorenz-xz-gold-animated-256.gif'), { size: 256, fps: 30, frames: 90, palette: 'gold' });

    console.log(
      `Generated x-z RK4 Lorenz brand kit:\n` +
      `  silk:    score=${silkWin.score.toFixed(3)} lobes=${silkWin.metrics.lobesL}/${silkWin.metrics.lobesR} xSym=${silkWin.metrics.xSym.toFixed(4)} topSym=${silkWin.metrics.topSym.toFixed(4)}\n` +
      `  print:   score=${printWin.score.toFixed(3)} lobes=${printWin.metrics.lobesL}/${printWin.metrics.lobesR} xSym=${printWin.metrics.xSym.toFixed(4)}\n` +
      `  og:      score=${ogWin.score.toFixed(3)} lobes=${ogWin.metrics.lobesL}/${ogWin.metrics.lobesR} xSym=${ogWin.metrics.xSym.toFixed(4)}\n` +
      `  icon:    score=${iconWin.score.toFixed(3)} lobes=${iconWin.metrics.lobesL}/${iconWin.metrics.lobesR} xSym=${iconWin.metrics.xSym.toFixed(4)} topSym=${iconWin.metrics.topSym.toFixed(4)}\n` +
      `  engrave: lobes=${engraveWin.metrics.lobesL}/${engraveWin.metrics.lobesR} dist=${engraveWin.dist.toFixed(3)} cos=${engraveWin.cos.toFixed(5)}\n` +
      `  comet:   lobes=${cometWin.metrics.lobesL}/${cometWin.metrics.lobesR} dist=${cometWin.dist.toFixed(3)} cos=${cometWin.cos.toFixed(5)} xSym=${cometWin.metrics.xSym.toFixed(4)}\n` +
      `  gifs:    ${ok1 && ok2 && ok3 && ok4}`
    );
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
