(() => {
  const SUN_SVG = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/></svg>';
  const MOON_SVG = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/></svg>';
  const reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = window.matchMedia && window.matchMedia('(pointer: fine)').matches;

  /* ---------------- Night / Day Theme ---------------- */
  const themeListeners = [];
  function applyThemeIcons() {
    const isDay = document.documentElement.dataset.theme === 'day';
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', isDay ? '#f6f6f2' : '#090a0e');
    document.querySelectorAll('[data-theme-toggle]').forEach((btn) => {
      btn.innerHTML = isDay ? MOON_SVG : SUN_SVG;
      const label = isDay ? 'Switch to Night mode' : 'Switch to Day mode';
      btn.setAttribute('aria-label', label);
      btn.setAttribute('title', label);
    });
    themeListeners.forEach((fn) => fn());
  }

  function initTheme() {
    applyThemeIcons();
    document.querySelectorAll('[data-theme-toggle]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const next = document.documentElement.dataset.theme === 'day' ? 'night' : 'day';
        document.documentElement.dataset.theme = next;
        try { localStorage.setItem('theme', next); } catch (_) {}
        applyThemeIcons();
      });
    });
  }

  /* ---------------- Live IST Clock ---------------- */
  function formatClock() {
    try {
      const tz = document.body.dataset.tz || 'Asia/Kolkata';
      return new Date().toLocaleTimeString('en-IN', {
        timeZone: tz,
        hour: '2-digit',
        minute: '2-digit',
        hour12: false,
      }) + ' IST';
    } catch (_) {
      return '';
    }
  }

  function initClock() {
    const nodes = document.querySelectorAll('[data-ist-clock]');
    if (!nodes.length) return;
    const update = () => {
      const txt = formatClock();
      if (txt) nodes.forEach((n) => { n.textContent = txt; });
    };
    update();
    setInterval(update, 30000);
  }

  /* ---------------- Copy Email / Code ---------------- */
  async function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return;
    }
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    document.execCommand('copy');
    document.body.removeChild(ta);
  }

  function initCopyControls() {
    document.querySelectorAll('[data-copy-email]').forEach((btn) => {
      const orig = btn.textContent;
      btn.addEventListener('click', async () => {
        const email = btn.getAttribute('data-copy-email');
        if (!email) return;
        try {
          await copyText(email);
          btn.textContent = '✓ Copied email';
          setTimeout(() => { btn.textContent = orig; }, 1600);
        } catch (_) {
          window.location.href = `mailto:${email}`;
        }
      });
    });

    document.querySelectorAll('[data-copy-code]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const block = btn.closest('.nr-code-block');
        const code = block ? block.querySelector('code') : null;
        if (!code) return;
        try {
          await copyText(code.textContent);
          btn.textContent = 'Copied!';
          setTimeout(() => { btn.textContent = 'Copy'; }, 1500);
        } catch (_) {}
      });
    });

    document.querySelectorAll('[data-copy-url]').forEach((btn) => {
      const orig = btn.textContent;
      btn.addEventListener('click', async () => {
        const url = btn.getAttribute('data-copy-url') || window.location.href;
        try {
          await copyText(url);
          btn.textContent = '✓ Copied link';
          setTimeout(() => { btn.textContent = orig; }, 1600);
        } catch (_) {}
      });
    });

    document.querySelectorAll('[data-scroll-top]').forEach((btn) => {
      btn.addEventListener('click', () => {
        window.scrollTo({ top: 0, behavior: reducedMotion ? 'auto' : 'smooth' });
      });
    });
  }

  /* ---------------- Full-Website Pointer Shading ---------------- */
  let pointerNormX = 0.5;
  function initPointerShade() {
    const shade = document.getElementById('global-shade');
    if (!shade || reducedMotion || !finePointer) return;
    let tx = window.innerWidth * 0.52;
    let ty = window.innerHeight * 0.22;
    let cx = tx;
    let cy = ty;
    let rafId = null;

    function tick() {
      const dx = tx - cx;
      const dy = ty - cy;
      cx += dx * 0.14;
      cy += dy * 0.14;
      shade.style.setProperty('--gx', `${cx.toFixed(1)}px`);
      shade.style.setProperty('--gy', `${cy.toFixed(1)}px`);
      pointerNormX = Math.max(0.05, Math.min(0.95, cx / Math.max(window.innerWidth, 1)));
      if (Math.abs(dx) > 0.4 || Math.abs(dy) > 0.4) {
        rafId = requestAnimationFrame(tick);
      } else {
        rafId = null;
      }
    }

    document.addEventListener('pointermove', (e) => {
      tx = e.clientX;
      ty = e.clientY;
      if (!rafId) rafId = requestAnimationFrame(tick);
    }, { passive: true });
  }

  /* ---------------- Interactive Complex-Number & Math Lab ----------------
   * Borderless, cohesive living canvas — zero text clutter, zero progress bar.
   * Randomly shuffles 12 distinct complex-number & mathematical animations on
   * every visit, auto-cycles smoothly, advances on click/tap, pauses when
   * off-screen or hidden, and responds live to cursor/touch (x, y).
   */
  const TWO_PI = Math.PI * 2;

  function drawAxes(ctx, w, h, axisColor, ringColor, circular = false) {
    const cx = w / 2;
    const cy = h / 2;
    ctx.strokeStyle = axisColor;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, cy);
    ctx.lineTo(w, cy);
    ctx.moveTo(cx, 0);
    ctx.lineTo(cx, h);
    ctx.stroke();

    if (circular) {
      const r = Math.min(w, h) * 0.36;
      ctx.strokeStyle = ringColor;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, TWO_PI);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx, cy, r * 0.55, 0, TWO_PI);
      ctx.stroke();
    }
  }

  function buildLorenz3d() {
    const dt = 0.006;
    const sigma = 10;
    const rho = 28;
    const beta = 8 / 3;
    const step = (s) => {
      const f = ([x, y, z]) => [sigma * (y - x), x * (rho - z) - y, x * y - beta * z];
      const k1 = f(s);
      const k2 = f([s[0] + 0.5 * dt * k1[0], s[1] + 0.5 * dt * k1[1], s[2] + 0.5 * dt * k1[2]]);
      const k3 = f([s[0] + 0.5 * dt * k2[0], s[1] + 0.5 * dt * k2[1], s[2] + 0.5 * dt * k2[2]]);
      const k4 = f([s[0] + dt * k3[0], s[1] + dt * k3[1], s[2] + dt * k3[2]]);
      return [
        s[0] + (dt / 6) * (k1[0] + 2 * k2[0] + 2 * k3[0] + k4[0]),
        s[1] + (dt / 6) * (k1[1] + 2 * k2[1] + 2 * k3[1] + k4[1]),
        s[2] + (dt / 6) * (k1[2] + 2 * k2[2] + 2 * k3[2] + k4[2]),
      ];
    };
    let s = [0.1, 0, 0];
    for (let i = 0; i < 5600; i += 1) s = step(s);
    const pts = [];
    for (let i = 0; i < 1860; i += 1) {
      s = step(s);
      if (i % 3 === 0) pts.push([s[0], s[1], s[2] - 25]);
    }
    return pts;
  }

  function complexCharts() {
    const lorenzPts = buildLorenz3d();
    const lorenzLen = lorenzPts.length;
    return [
      // 0. Flagship Opening — Real-Time 3D Lorenz Strange Attractor (always plays first)
      (ctx, w, h, t, ptr, pal) => {
        const cx = w / 2;
        const cy = h / 2;
        const yaw = -Math.PI / 4 + (ptr.inside ? (ptr.nx - 0.5) * 1.45 : Math.sin(t * 0.24) * 0.26);
        const pitch = 0.17 + (ptr.inside ? (ptr.ny - 0.5) * 0.95 : Math.cos(t * 0.20) * 0.10);
        const cyw = Math.cos(yaw);
        const syw = Math.sin(yaw);
        const cp = Math.cos(pitch);
        const sp = Math.sin(pitch);
        const scale = Math.min(w * 0.0175, h * 0.0215);

        const proj = new Array(lorenzLen);
        for (let i = 0; i < lorenzLen; i += 1) {
          const p = lorenzPts[i];
          const rx = p[0] * cyw - p[1] * syw;
          const ry = p[0] * syw + p[1] * cyw;
          const rz = p[2];
          proj[i] = [cx + rx * scale, cy - (rz * cp - ry * sp) * scale];
        }

        // Subtle orbital framing ring
        ctx.strokeStyle = pal.ring;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(cx, cy, Math.min(w, h) * 0.44, 0, TWO_PI);
        ctx.stroke();

        // Full balanced butterfly ghost manifold
        ctx.strokeStyle = pal.ghost;
        ctx.lineWidth = 1.05;
        ctx.lineJoin = 'round';
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(proj[0][0], proj[0][1]);
        for (let i = 1; i < lorenzLen; i += 1) ctx.lineTo(proj[i][0], proj[i][1]);
        ctx.stroke();

        // Luminous 3-band comet trail sweeping continuously through both wings
        const head = Math.floor((t * 54) % lorenzLen);
        const tailLen = Math.round(lorenzLen * 0.42);
        const drawBand = (fromBack, toBack, color, width) => {
          ctx.strokeStyle = color;
          ctx.lineWidth = width;
          ctx.beginPath();
          let prevIdx = -1;
          for (let k = toBack; k >= fromBack; k -= 1) {
            const idx = (head - k + lorenzLen) % lorenzLen;
            const pt = proj[idx];
            if (prevIdx === -1 || idx < prevIdx) ctx.moveTo(pt[0], pt[1]);
            else ctx.lineTo(pt[0], pt[1]);
            prevIdx = idx;
          }
          ctx.stroke();
        };
        drawBand(Math.round(tailLen * 0.56), tailLen, pal.alt, 1.35);
        drawBand(Math.round(tailLen * 0.18), Math.round(tailLen * 0.58), pal.line, 1.85);
        drawBand(0, Math.round(tailLen * 0.20), pal.line, 2.5);

        // Glowing phase head dot
        const hp = proj[head];
        ctx.fillStyle = pal.ghost;
        ctx.beginPath();
        ctx.arc(hp[0], hp[1], 7, 0, TWO_PI);
        ctx.fill();
        ctx.fillStyle = pal.line;
        ctx.beginPath();
        ctx.arc(hp[0], hp[1], 3.1, 0, TWO_PI);
        ctx.fill();
      },

      // 1. Argand Plane — Chained Complex Epicycles z(t) = Σ r_k e^(i ω_k t)
      (ctx, w, h, t, ptr, pal) => {
        drawAxes(ctx, w, h, pal.axis, pal.ring, true);
        const cx = w / 2;
        const cy = h / 2;
        const base = Math.min(w, h) * 0.25;
        const boost = 0.72 + ptr.ny * 0.45;
        const ratio = ptr.inside ? Math.round(2 + ptr.nx * 5) : 3;

        const radii = [base * boost, base * 0.46, base * 0.22];
        const freqs = [1, -ratio, ratio * 2 + 1];

        // Orbit trail
        ctx.strokeStyle = pal.line;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        const steps = 110;
        for (let i = 0; i <= steps; i += 1) {
          const th = t - 2.6 + (i / steps) * 2.6;
          let x = cx;
          let y = cy;
          for (let k = 0; k < 3; k += 1) {
            x += Math.cos(th * freqs[k]) * radii[k];
            y += Math.sin(th * freqs[k]) * radii[k];
          }
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();

        // Active vector chain & circles
        let vx = cx;
        let vy = cy;
        for (let k = 0; k < 3; k += 1) {
          ctx.strokeStyle = pal.ghost;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.arc(vx, vy, radii[k], 0, TWO_PI);
          ctx.stroke();

          const nx = vx + Math.cos(t * freqs[k]) * radii[k];
          const ny = vy + Math.sin(t * freqs[k]) * radii[k];
          ctx.strokeStyle = k === 0 ? pal.alt : pal.line;
          ctx.lineWidth = 1.25;
          ctx.beginPath();
          ctx.moveTo(vx, vy);
          ctx.lineTo(nx, ny);
          ctx.stroke();
          vx = nx;
          vy = ny;
        }
        ctx.fillStyle = pal.line;
        ctx.beginPath();
        ctx.arc(vx, vy, 3, 0, TWO_PI);
        ctx.fill();
      },

      // 2. Holomorphic Complex Vector Field — f(z) = (z - z0) / (z - z1)
      (ctx, w, h, t, ptr, pal) => {
        drawAxes(ctx, w, h, pal.axis, pal.ring, false);
        const cols = 13;
        const rows = h < 100 ? 5 : 6;
        const p1x = ptr.inside ? ptr.nx * 2 - 1 : Math.cos(t * 0.55) * 0.55;
        const p1y = ptr.inside ? (ptr.ny * 2 - 1) * 0.65 : Math.sin(t * 0.72) * 0.38;
        const p2x = -p1x * 0.65;
        const p2y = -p1y * 0.65;

        const len = Math.min(w / cols, h / rows) * 0.42;
        for (let r = 0; r < rows; r += 1) {
          for (let c = 0; c < cols; c += 1) {
            const px = ((c + 0.5) / cols) * w;
            const py = ((r + 0.5) / rows) * h;
            const zx = (px / w) * 2 - 1;
            const zy = ((py / h) * 2 - 1) * (h / w) * 1.4;

            const ax = zx - p1x;
            const ay = zy - p1y;
            const bx = zx - p2x;
            const by = zy - p2y;
            const denom = Math.max(0.02, bx * bx + by * by);
            const fx = (ax * bx + ay * by) / denom;
            const fy = (ay * bx - ax * by) / denom;
            const ang = Math.atan2(fy, fx) + Math.sin(t * 0.9) * 0.28;

            const dx = Math.cos(ang) * len;
            const dy = Math.sin(ang) * len;
            const normA = (ang + Math.PI) / TWO_PI;
            ctx.strokeStyle = normA < 0.33 ? pal.line : (normA < 0.66 ? pal.alt : pal.warm);
            ctx.lineWidth = 1.15;
            ctx.beginPath();
            ctx.moveTo(px - dx * 0.5, py - dy * 0.5);
            ctx.lineTo(px + dx * 0.5, py + dy * 0.5);
            ctx.stroke();

            ctx.fillStyle = ctx.strokeStyle;
            ctx.beginPath();
            ctx.arc(px + dx * 0.5, py + dy * 0.5, 1.2, 0, TWO_PI);
            ctx.fill();
          }
        }

        // Movable pole/zero markers
        const s1x = (p1x * 0.5 + 0.5) * w;
        const s1y = (p1y / 0.65 * 0.5 + 0.5) * h;
        ctx.fillStyle = pal.line;
        ctx.beginPath();
        ctx.arc(s1x, s1y, 3, 0, TWO_PI);
        ctx.fill();
      },

      // 3. Complex Julia Orbits — z_{n+1} = z_n^2 + c
      (ctx, w, h, t, ptr, pal) => {
        drawAxes(ctx, w, h, pal.axis, pal.ring, true);
        const cx = w / 2;
        const cy = h / 2;
        const scale = Math.min(w, h) * 0.33;
        const cre = ptr.inside ? -0.9 + ptr.nx * 1.35 : -0.4 + Math.cos(t * 0.45) * 0.34;
        const cim = ptr.inside ? -0.68 + ptr.ny * 1.36 : 0.42 * Math.sin(t * 0.62);

        const seeds = 22;
        for (let s = 0; s < seeds; s += 1) {
          const theta = (s / seeds) * TWO_PI + t * 0.14;
          let zr = 0.72 * Math.cos(theta);
          let zi = 0.72 * Math.sin(theta);

          ctx.strokeStyle = s % 3 === 0 ? pal.alt : (s % 5 === 0 ? pal.warm : pal.ghost);
          ctx.lineWidth = s % 4 === 0 ? 1.15 : 0.9;
          ctx.beginPath();
          ctx.moveTo(cx + zr * scale, cy + zi * scale);

          for (let it = 0; it < 14; it += 1) {
            const nr = zr * zr - zi * zi + cre;
            const ni = 2 * zr * zi + cim;
            zr = nr;
            zi = ni;
            if (zr * zr + zi * zi > 6.5) break;
            ctx.lineTo(cx + zr * scale, cy + zi * scale);
          }
          ctx.stroke();

          ctx.fillStyle = pal.line;
          if (zr * zr + zi * zi <= 6.5) {
            ctx.beginPath();
            ctx.arc(cx + zr * scale, cy + zi * scale, 1.5, 0, TWO_PI);
            ctx.fill();
          }
        }

        // c-parameter dot
        ctx.fillStyle = pal.warm;
        ctx.beginPath();
        ctx.arc(cx + cre * scale * 0.75, cy + cim * scale * 0.75, 3, 0, TWO_PI);
        ctx.fill();
      },

      // 4. Fourier Epicycle → Real-Time Wave Projection
      (ctx, w, h, t, ptr, pal) => {
        const ox = w * 0.22;
        const oy = h / 2;
        const waveStart = w * 0.41;
        const baseR = Math.min(w * 0.14, h * 0.28);
        const terms = ptr.inside ? Math.max(1, Math.min(6, Math.round(1 + (1 - ptr.ny) * 5))) : (2 + (Math.floor(t * 0.35) % 4));
        const speed = 0.8 + ptr.nx * 0.8;

        ctx.strokeStyle = pal.axis;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(0, oy);
        ctx.lineTo(w, oy);
        ctx.stroke();

        let vx = ox;
        let vy = oy;
        for (let k = 0; k < terms; k += 1) {
          const n = k * 2 + 1;
          const r = baseR * (1.05 / n);
          ctx.strokeStyle = pal.ring;
          ctx.beginPath();
          ctx.arc(vx, vy, r, 0, TWO_PI);
          ctx.stroke();
          const nx = vx + Math.cos(t * speed * n) * r;
          const ny = vy + Math.sin(t * speed * n) * r;
          ctx.strokeStyle = k === 0 ? pal.alt : pal.line;
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(vx, vy);
          ctx.lineTo(nx, ny);
          ctx.stroke();
          vx = nx;
          vy = ny;
        }

        // Projection line
        ctx.strokeStyle = pal.ghost;
        ctx.setLineDash([2, 3]);
        ctx.beginPath();
        ctx.moveTo(vx, vy);
        ctx.lineTo(waveStart, vy);
        ctx.stroke();
        ctx.setLineDash([]);

        // Projected wave
        ctx.strokeStyle = pal.line;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        const span = w - waveStart - 4;
        for (let i = 0; i <= span; i += 2) {
          const u = i / Math.max(span, 1);
          const th = t * speed - u * 4.6;
          let y = oy;
          for (let k = 0; k < terms; k += 1) {
            const n = k * 2 + 1;
            y += Math.sin(th * n) * (baseR * (1.05 / n));
          }
          if (i === 0) ctx.moveTo(waveStart + i, y);
          else ctx.lineTo(waveStart + i, y);
        }
        ctx.stroke();

        ctx.fillStyle = pal.line;
        ctx.beginPath();
        ctx.arc(waveStart, vy, 2.8, 0, TWO_PI);
        ctx.fill();
      },

      // 5. Lissajous Complex Phase Knot
      (ctx, w, h, t, ptr, pal) => {
        drawAxes(ctx, w, h, pal.axis, pal.ring, false);
        const cx = w / 2;
        const cy = h / 2;
        const rx = w * 0.40;
        const ry = h * 0.38;
        const a = ptr.inside ? 2 + Math.round(ptr.nx * 4) : 3;
        const b = ptr.inside ? 2 + Math.round(ptr.ny * 4) : 4;
        const delta = t * 0.65 + ptr.nx * 2.2;

        // Ghost layer
        ctx.strokeStyle = pal.ghost;
        ctx.lineWidth = 1;
        ctx.beginPath();
        for (let i = 0; i <= 160; i += 1) {
          const u = (i / 160) * TWO_PI;
          const x = cx + Math.sin(a * u + delta - 0.35) * rx;
          const y = cy + Math.sin(b * u) * ry;
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();

        // Main luminous knot
        ctx.strokeStyle = pal.line;
        ctx.lineWidth = 1.45;
        ctx.beginPath();
        for (let i = 0; i <= 160; i += 1) {
          const u = (i / 160) * TWO_PI;
          const x = cx + Math.sin(a * u + delta) * rx;
          const y = cy + Math.sin(b * u) * ry;
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();

        const bx = cx + Math.sin(a * t + delta) * rx;
        const by = cy + Math.sin(b * t) * ry;
        ctx.fillStyle = pal.alt;
        ctx.beginPath();
        ctx.arc(bx, by, 3.2, 0, TWO_PI);
        ctx.fill();
      },

      // 6. Dual-Source Complex Interference |e^(ikr1)/r1 + e^(ikr2)/r2|
      (ctx, w, h, t, ptr, pal) => {
        const s1x = w * 0.30;
        const s1y = h * 0.50;
        const s2x = ptr.inside ? ptr.nx * w : w * (0.68 + Math.sin(t * 0.5) * 0.08);
        const s2y = ptr.inside ? ptr.ny * h : h * (0.50 + Math.cos(t * 0.65) * 0.14);

        const rings = 5;
        for (let k = 0; k < rings; k += 1) {
          const rad = ((t * 18 + k * 24) % 120) + 4;
          ctx.strokeStyle = pal.ring;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.arc(s1x, s1y, rad, 0, TWO_PI);
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(s2x, s2y, rad, 0, TWO_PI);
          ctx.stroke();
        }

        // Resulting superposed wave amplitude along center line
        ctx.strokeStyle = pal.line;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        const midY = h / 2;
        for (let px = 0; px <= w; px += 2) {
          const d1 = Math.hypot(px - s1x, midY - s1y) * 0.14;
          const d2 = Math.hypot(px - s2x, midY - s2y) * 0.14;
          const re = Math.cos(d1 - t * 2.1) / (1 + d1 * 0.08) + Math.cos(d2 - t * 2.1) / (1 + d2 * 0.08);
          const py = midY - re * (h * 0.21);
          if (px === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();

        ctx.fillStyle = pal.line;
        ctx.beginPath();
        ctx.arc(s1x, s1y, 2.8, 0, TWO_PI);
        ctx.fill();
        ctx.fillStyle = pal.alt;
        ctx.beginPath();
        ctx.arc(s2x, s2y, 3.2, 0, TWO_PI);
        ctx.fill();
      },

      // 7. Polar Rose & Rotating Harmonic Envelope
      (ctx, w, h, t, ptr, pal) => {
        drawAxes(ctx, w, h, pal.axis, pal.ring, true);
        const cx = w / 2;
        const cy = h / 2;
        const maxR = Math.min(w, h) * 0.42;
        const k = ptr.inside ? 2 + Math.round(ptr.nx * 5) : (3 + Math.sin(t * 0.25) * 1.5);
        const twist = t * 0.35 + (ptr.ny - 0.5) * 1.2;

        ctx.strokeStyle = pal.alt;
        ctx.lineWidth = 1;
        ctx.beginPath();
        for (let i = 0; i <= 180; i += 1) {
          const th = (i / 180) * TWO_PI;
          const r = maxR * (0.28 + 0.72 * Math.abs(Math.sin(k * th - twist)));
          const x = cx + Math.cos(th) * r;
          const y = cy + Math.sin(th) * r;
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();

        ctx.strokeStyle = pal.line;
        ctx.lineWidth = 1.45;
        ctx.beginPath();
        for (let i = 0; i <= 180; i += 1) {
          const th = (i / 180) * TWO_PI;
          const r = maxR * Math.cos(k * th + twist);
          const x = cx + Math.cos(th) * r;
          const y = cy + Math.sin(th) * r;
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      },

      // 8. Complex Roots of Unity — Modular Chord Envelope (Cardioid / Nephroid)
      (ctx, w, h, t, ptr, pal) => {
        const cx = w / 2;
        const cy = h / 2;
        const r = Math.min(w, h) * 0.43;
        const n = 72;
        const mult = ptr.inside ? (1.5 + ptr.nx * 5.5) : (2.0 + Math.sin(t * 0.35) * 1.4 + (t * 0.14) % 4);

        ctx.strokeStyle = pal.ring;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, TWO_PI);
        ctx.stroke();

        ctx.lineWidth = 0.85;
        for (let i = 0; i < n; i += 1) {
          const a1 = (i / n) * TWO_PI + t * 0.1;
          const a2 = ((i * mult) / n) * TWO_PI + t * 0.1;
          ctx.strokeStyle = i % 3 === 0 ? pal.alt : (i % 5 === 0 ? pal.warm : pal.ghost);
          ctx.beginPath();
          ctx.moveTo(cx + Math.cos(a1) * r, cy + Math.sin(a1) * r);
          ctx.lineTo(cx + Math.cos(a2) * r, cy + Math.sin(a2) * r);
          ctx.stroke();
        }

        // Crisp highlighted outer harmonic trace
        ctx.strokeStyle = pal.line;
        ctx.lineWidth = 1.25;
        ctx.beginPath();
        for (let i = 0; i < 24; i += 1) {
          const k = i * 3;
          const a1 = (k / n) * TWO_PI + t * 0.1;
          const a2 = ((k * mult) / n) * TWO_PI + t * 0.1;
          ctx.moveTo(cx + Math.cos(a1) * r, cy + Math.sin(a1) * r);
          ctx.lineTo(cx + Math.cos(a2) * r, cy + Math.sin(a2) * r);
        }
        ctx.stroke();
      },

      // 9. Spirograph / Hypotrochoid Complex Gear Lace
      (ctx, w, h, t, ptr, pal) => {
        drawAxes(ctx, w, h, pal.axis, pal.ring, false);
        const cx = w / 2;
        const cy = h / 2;
        const scale = Math.min(w, h) * 0.42;
        const R = 1.0;
        const rRatio = ptr.inside ? (0.18 + ptr.nx * 0.38) : (0.28 + Math.sin(t * 0.28) * 0.08);
        const d = ptr.inside ? (0.25 + ptr.ny * 0.48) : (0.46 + Math.cos(t * 0.34) * 0.14);
        const ratio = (R - rRatio) / rRatio;

        ctx.strokeStyle = pal.line;
        ctx.lineWidth = 1.25;
        ctx.beginPath();
        const maxTheta = TWO_PI * 5;
        const steps = 280;
        for (let i = 0; i <= steps; i += 1) {
          const th = (i / steps) * maxTheta + t * 0.22;
          const x = ((R - rRatio) * Math.cos(th) + d * Math.cos(ratio * th)) * scale * 0.85;
          const y = ((R - rRatio) * Math.sin(th) - d * Math.sin(ratio * th)) * scale * 0.85;
          if (i === 0) ctx.moveTo(cx + x, cy + y);
          else ctx.lineTo(cx + x, cy + y);
        }
        ctx.stroke();

        // Moving pen tip
        const tipTh = maxTheta + t * 0.22;
        const tx = cx + ((R - rRatio) * Math.cos(tipTh) + d * Math.cos(ratio * tipTh)) * scale * 0.85;
        const ty = cy + ((R - rRatio) * Math.sin(tipTh) - d * Math.sin(ratio * tipTh)) * scale * 0.85;
        ctx.fillStyle = pal.alt;
        ctx.beginPath();
        ctx.arc(tx, ty, 3, 0, TWO_PI);
        ctx.fill();
      },

      // 10. Lorenz Strange Attractor — 3D Rotatable Projection
      (ctx, w, h, t, ptr, pal) => {
        const cx = w / 2;
        const cy = h / 2;
        const scale = Math.min(w, h) * 0.02;
        const yaw = ptr.inside ? (ptr.nx - 0.5) * 3.2 : t * 0.28;
        const pitch = ptr.inside ? (ptr.ny - 0.5) * 1.4 : 0.45 + Math.sin(t * 0.22) * 0.18;
        const cyw = Math.cos(yaw);
        const syw = Math.sin(yaw);
        const cp = Math.cos(pitch);
        const sp = Math.sin(pitch);

        let x = 0.1;
        let y = 0;
        let z = 0;
        const dt = 0.008;
        const sigma = 10;
        const rho = 28;
        const beta = 8 / 3;

        // Warm-up onto attractor
        for (let i = 0; i < 80; i += 1) {
          const dx = sigma * (y - x);
          const dy = x * (rho - z) - y;
          const dz = x * y - beta * z;
          x += dx * dt; y += dy * dt; z += dz * dt;
        }

        const total = 260;
        ctx.lineWidth = 1.2;
        let prevX = 0;
        let prevY = 0;
        for (let i = 0; i < total; i += 1) {
          const dx = sigma * (y - x);
          const dy = x * (rho - z) - y;
          const dz = x * y - beta * z;
          x += dx * dt; y += dy * dt; z += dz * dt;

          const cz = z - 25;
          const rx = x * cyw - cz * syw;
          const rz = x * syw + cz * cyw;
          const ry = y * cp - rz * sp;

          const px = cx + rx * scale * 1.35;
          const py = cy + ry * scale * 1.15;
          if (i > 0) {
            ctx.strokeStyle = i < 85 ? pal.ghost : (i < 175 ? pal.alt : pal.line);
            ctx.beginPath();
            ctx.moveTo(prevX, prevY);
            ctx.lineTo(px, py);
            ctx.stroke();
          }
          prevX = px;
          prevY = py;
        }

        ctx.fillStyle = pal.warm;
        ctx.beginPath();
        ctx.arc(prevX, prevY, 2.8, 0, TWO_PI);
        ctx.fill();
      },

      // 11. Conformal Complex Grid Warp — w = z + a·z²/(1 + |z|²)
      (ctx, w, h, t, ptr, pal) => {
        const cx = w / 2;
        const cy = h / 2;
        const warp = ptr.inside ? ((ptr.nx - 0.5) * 1.4) : (Math.sin(t * 0.65) * 0.62);
        const poleX = ptr.inside ? (ptr.nx * 2 - 1) * 0.6 : Math.cos(t * 0.45) * 0.35;
        const poleY = ptr.inside ? (ptr.ny * 2 - 1) * 0.5 : Math.sin(t * 0.55) * 0.25;

        function mapPt(u, v) {
          const dx = u - poleX;
          const dy = v - poleY;
          const r2 = dx * dx + dy * dy + 0.14;
          const wx = u + (dx * dx - dy * dy) * (warp * 0.42) / r2;
          const wy = v + (2 * dx * dy) * (warp * 0.42) / r2;
          return [cx + wx * w * 0.38, cy + wy * h * 0.44];
        }

        const lines = 7;
        const segs = 28;
        ctx.lineWidth = 1.05;
        for (let g = 0; g < lines; g += 1) {
          const fixed = (g / (lines - 1)) * 2 - 1;
          ctx.strokeStyle = g === Math.floor(lines / 2) ? pal.line : pal.ghost;
          ctx.beginPath();
          for (let s = 0; s <= segs; s += 1) {
            const v = (s / segs) * 2 - 1;
            const [px, py] = mapPt(v, fixed);
            if (s === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
          }
          ctx.stroke();

          ctx.strokeStyle = g === Math.floor(lines / 2) ? pal.alt : pal.ring;
          ctx.beginPath();
          for (let s = 0; s <= segs; s += 1) {
            const u = (s / segs) * 2 - 1;
            const [px, py] = mapPt(fixed, u);
            if (s === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
          }
          ctx.stroke();
        }
      },

      // 12. Phyllotaxis Golden-Angle Complex Spiral — r = √n · e^(i n φ)
      (ctx, w, h, t, ptr, pal) => {
        const cx = w / 2;
        const cy = h / 2;
        const maxR = Math.min(w, h) * 0.45;
        const golden = 2.399963229728653;
        const delta = ptr.inside ? (ptr.nx - 0.5) * 0.08 : Math.sin(t * 0.42) * 0.025;
        const twist = t * 0.32 + (ptr.ny - 0.5) * 0.8;
        const count = 95;

        for (let n = 1; n <= count; n += 1) {
          const r = maxR * Math.sqrt(n / count);
          const th = n * (golden + delta) + twist;
          const px = cx + Math.cos(th) * r;
          const py = cy + Math.sin(th) * r;
          const dotR = 1.15 + (n / count) * 1.45;
          ctx.fillStyle = n % 5 === 0 ? pal.alt : (n % 8 === 0 ? pal.warm : pal.line);
          ctx.beginPath();
          ctx.arc(px, py, dotR, 0, TWO_PI);
          ctx.fill();
        }
      },
    ];
  }

  function shuffledIndices(len) {
    const arr = Array.from({ length: len }, (_, i) => i);
    for (let i = len - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  }

  function easeInOutCubic(u) {
    return u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
  }

  function initFormulaLoop() {
    const canvases = Array.from(document.querySelectorAll('[data-formula-canvas]'));
    if (!canvases.length) return;

    const charts = complexCharts();
    const restOrder = shuffledIndices(charts.length - 1).map((i) => i + 1);
    const order = [0, ...restOrder];
    const pointerStates = new Map();
    const visibleSet = new Set();

    let idxA = 0;
    let t = Math.random() * 6;
    const DWELL = 6.2;
    const TRANSITION = 1.0;
    const CYCLE = DWELL + TRANSITION;
    let elapsedSec = 0;
    let lastFrameNow = performance.now();
    let rafId = null;

    function getPtr(canvas) {
      if (!pointerStates.has(canvas)) {
        pointerStates.set(canvas, { nx: 0.5, ny: 0.5, tx: 0.5, ty: 0.5, inside: false, downX: 0, downY: 0 });
      }
      return pointerStates.get(canvas);
    }

    function advanceChart() {
      idxA = (idxA + 1) % order.length;
      elapsedSec = 0;
      lastFrameNow = performance.now();
      if (reducedMotion) renderFrame(performance.now());
    }

    canvases.forEach((canvas) => {
      const ptr = getPtr(canvas);
      canvas.addEventListener('pointerenter', () => { ptr.inside = true; });
      canvas.addEventListener('pointerleave', () => { ptr.inside = false; ptr.tx = 0.5; ptr.ty = 0.5; });
      canvas.addEventListener('pointermove', (e) => {
        const r = canvas.getBoundingClientRect();
        ptr.inside = true;
        ptr.tx = Math.max(0.02, Math.min(0.98, (e.clientX - r.left) / Math.max(r.width, 1)));
        ptr.ty = Math.max(0.02, Math.min(0.98, (e.clientY - r.top) / Math.max(r.height, 1)));
      }, { passive: true });
      canvas.addEventListener('pointerdown', (e) => {
        ptr.downX = e.clientX;
        ptr.downY = e.clientY;
        if (e.pointerType !== 'mouse') {
          const r = canvas.getBoundingClientRect();
          ptr.inside = true;
          ptr.tx = Math.max(0.02, Math.min(0.98, (e.clientX - r.left) / Math.max(r.width, 1)));
          ptr.ty = Math.max(0.02, Math.min(0.98, (e.clientY - r.top) / Math.max(r.height, 1)));
        }
      }, { passive: true });
      canvas.addEventListener('click', (e) => {
        if (Math.hypot(e.clientX - ptr.downX, e.clientY - ptr.downY) < 8) {
          advanceChart();
        }
      });
      canvas.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          advanceChart();
        }
      });

      if (typeof IntersectionObserver !== 'undefined') {
        const io = new IntersectionObserver((entries) => {
          entries.forEach((ent) => {
            if (ent.isIntersecting) visibleSet.add(canvas);
            else visibleSet.delete(canvas);
          });
        });
        io.observe(canvas);
      } else {
        visibleSet.add(canvas);
      }
    });

    function sizeCanvas(canvas) {
      const rect = canvas.getBoundingClientRect();
      if (rect.width < 12 || rect.height < 12) return null;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const tw = Math.round(rect.width * dpr);
      const th = Math.round(rect.height * dpr);
      if (canvas.width !== tw || canvas.height !== th) {
        canvas.width = tw;
        canvas.height = th;
      }
      const ctx = canvas.getContext('2d');
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      return { ctx, w: rect.width, h: rect.height };
    }

    function readPalette() {
      const cs = getComputedStyle(document.documentElement);
      return {
        axis: cs.getPropertyValue('--plot-axis').trim() || 'rgba(255,255,255,0.11)',
        ring: cs.getPropertyValue('--plot-ring').trim() || 'rgba(255,255,255,0.08)',
        ghost: cs.getPropertyValue('--plot-ghost').trim() || 'rgba(52,211,153,0.24)',
        line: cs.getPropertyValue('--plot-line').trim() || '#34d399',
        alt: cs.getPropertyValue('--plot-alt').trim() || 'rgba(56,189,248,0.72)',
        warm: cs.getPropertyValue('--plot-warm').trim() || 'rgba(251,191,36,0.70)',
      };
    }

    let pal = readPalette();
    themeListeners.push(() => {
      pal = readPalette();
      if (reducedMotion) renderFrame(performance.now());
    });

    function renderFrame(now) {
      const dtSec = Math.min(0.1, Math.max(0, (now - lastFrameNow) / 1000));
      lastFrameNow = now;

      // Freeze auto-cycling whenever the user is hovering or touching a chart
      const isInteracting = canvases.some((c) => getPtr(c).inside);
      if (!isInteracting || elapsedSec > DWELL) {
        elapsedSec += dtSec;
      }

      let fade = 0;
      if (elapsedSec >= CYCLE) {
        elapsedSec = 0;
        idxA = (idxA + 1) % order.length;
      } else if (elapsedSec > DWELL) {
        fade = easeInOutCubic((elapsedSec - DWELL) / TRANSITION);
      }

      const drawA = charts[order[idxA]];
      const drawB = charts[order[(idxA + 1) % order.length]];

      for (const canvas of canvases) {
        if (!visibleSet.has(canvas) && !reducedMotion) continue;
        const box = sizeCanvas(canvas);
        if (!box) continue;
        const { ctx, w, h } = box;
        const ptr = getPtr(canvas);
        if (!ptr.inside) {
          ptr.nx += (pointerNormX - ptr.nx) * 0.04;
          ptr.ny += (0.5 - ptr.ny) * 0.04;
        } else {
          ptr.nx += (ptr.tx - ptr.nx) * 0.16;
          ptr.ny += (ptr.ty - ptr.ny) * 0.16;
        }

        ctx.clearRect(0, 0, w, h);
        if (fade <= 0.005) {
          ctx.globalAlpha = 1;
          drawA(ctx, w, h, t, ptr, pal);
        } else {
          ctx.globalAlpha = 1 - fade;
          drawA(ctx, w, h, t, ptr, pal);
          ctx.globalAlpha = fade;
          drawB(ctx, w, h, t, ptr, pal);
          ctx.globalAlpha = 1;
        }
      }

      if (!reducedMotion && !document.hidden) {
        t += dtSec * 1.08;
        rafId = requestAnimationFrame(renderFrame);
      } else {
        rafId = null;
      }
    }

    rafId = requestAnimationFrame(renderFrame);

    document.addEventListener('visibilitychange', () => {
      if (document.hidden && rafId) {
        cancelAnimationFrame(rafId);
        rafId = null;
      } else if (!document.hidden && !reducedMotion && !rafId) {
        lastFrameNow = performance.now();
        rafId = requestAnimationFrame(renderFrame);
      }
    });

    window.addEventListener('resize', () => {
      if (reducedMotion) renderFrame(performance.now());
    }, { passive: true });
  }

  /* ---------------- Shared Top Pill Ruler (All Pages) ---------------- */
  function positionTopRuler() {
    const strip = document.getElementById('tab-strip');
    const glider = document.getElementById('ruler-glider');
    const ticksEl = document.getElementById('nr-ticks');
    if (!strip || !glider || !ticksEl) return;
    const btn = strip.querySelector('.nr-tab.is-active');
    if (!btn) {
      glider.classList.remove('is-ready');
      ticksEl.querySelectorAll('.nr-tick').forEach((tk) => {
        tk.classList.remove('is-hit', 'is-near');
      });
      return;
    }
    const wr = strip.getBoundingClientRect();
    const br = btn.getBoundingClientRect();
    if (wr.width < 10) return;
    const left = br.left - wr.left;
    glider.style.width = `${br.width}px`;
    glider.style.transform = `translateX(${left}px)`;
    glider.classList.add('is-ready');

    const centerPct = (left + br.width / 2) / wr.width;
    const ticks = ticksEl.querySelectorAll('.nr-tick');
    const hitIdx = Math.round(centerPct * (ticks.length - 1));
    ticks.forEach((tk, i) => {
      tk.classList.toggle('is-hit', i === hitIdx);
      tk.classList.toggle('is-near', Math.abs(i - hitIdx) === 1 || Math.abs(i - hitIdx) === 2);
    });
  }

  function initSubpageRuler() {
    const strip = document.getElementById('tab-strip');
    const stream = document.getElementById('stream-main');
    if (!strip || stream) return;
    requestAnimationFrame(positionTopRuler);
    if (typeof ResizeObserver !== 'undefined') {
      new ResizeObserver(positionTopRuler).observe(strip);
    }
    window.addEventListener('resize', positionTopRuler, { passive: true });
  }

  /* ---------------- 4-Tab Instant In-Place Switch (All / Builds / Blog / About) ---------------- */
  function initHomeStream() {
    const strip = document.getElementById('tab-strip');
    const stream = document.getElementById('stream-main');
    const feedPanel = document.getElementById('feed-panel');
    const aboutPanel = document.getElementById('about-panel');
    const searchInput = document.getElementById('search-input');
    const searchMeta = document.getElementById('search-meta');
    const searchClear = document.getElementById('search-clear');
    const searchKbd = document.getElementById('search-kbd');
    const emptyBox = document.getElementById('stream-empty');
    const emptyReset = document.getElementById('empty-reset');
    const lensBox = document.getElementById('lens-box');
    const defaultLensHtml = lensBox ? lensBox.innerHTML : '';

    if (!strip || !stream) return;

    const tabs = Array.from(strip.querySelectorAll('[data-filter]'));
    const rows = Array.from(stream.querySelectorAll('[data-entry]'));
    const siteName = document.body.dataset.siteName || 'Dhruv Barochiya';
    const siteRole = document.body.dataset.siteRole || 'Software Engineer';
    let activeFilter = document.body.dataset.initialTab || 'all';
    let query = '';

    // Respect optional URL param ?tab=builds|blog or /about/ path
    function tabFromLocation() {
      if (/^\/about\/?$/.test(window.location.pathname)) return 'about';
      const params = new URLSearchParams(window.location.search);
      const paramTab = params.get('tab');
      if (paramTab === 'builds' || paramTab === 'build') return 'build';
      if (paramTab === 'blog') return 'blog';
      return document.body.dataset.initialTab === 'about' && /^\/about\/?$/.test(window.location.pathname)
        ? 'about'
        : 'all';
    }
    activeFilter = tabFromLocation();

    function applyFilter() {
      const q = query.trim().toLowerCase();
      let shown = 0;
      rows.forEach((row) => {
        const kind = row.getAttribute('data-kind');
        const hay = (row.getAttribute('data-search') || '').toLowerCase();
        const matchTab = activeFilter === 'all' || kind === activeFilter;
        const matchQuery = !q || hay.includes(q);
        const visible = matchTab && matchQuery;
        row.classList.toggle('is-hidden', !visible);
        if (visible) shown += 1;
      });

      if (emptyBox) {
        emptyBox.hidden = shown > 0;
        const msg = emptyBox.querySelector('[data-empty-msg]');
        if (msg) msg.textContent = q ? `No matching items for "${query.trim()}".` : 'No items in this section yet.';
      }
      if (searchMeta) searchMeta.textContent = q ? `${shown} ${shown === 1 ? 'match' : 'matches'}` : `${shown}`;
      if (searchClear) searchClear.style.display = q ? 'inline-block' : 'none';
      if (searchKbd) searchKbd.style.display = q ? 'none' : '';
    }

    function setFilter(next, updateUrl = true) {
      activeFilter = next;
      const isAbout = activeFilter === 'about';
      tabs.forEach((t) => {
        const active = t.getAttribute('data-filter') === activeFilter;
        t.classList.toggle('is-active', active);
        t.setAttribute('aria-pressed', active ? 'true' : 'false');
      });
      if (feedPanel) feedPanel.hidden = isAbout;
      if (aboutPanel) aboutPanel.hidden = !isAbout;
      if (!isAbout) applyFilter();
      requestAnimationFrame(positionTopRuler);

      if (updateUrl && window.history && window.history.pushState) {
        const nextUrl = isAbout
          ? '/about/'
          : activeFilter === 'build'
            ? '/?tab=builds'
            : activeFilter === 'blog'
              ? '/?tab=blog'
              : '/';
        if (`${window.location.pathname}${window.location.search}` !== nextUrl) {
          window.history.pushState({ tab: activeFilter }, '', nextUrl);
        }
      }
      document.title = isAbout
        ? `About · ${siteName}`
        : activeFilter === 'build'
          ? `Builds · ${siteName}`
          : activeFilter === 'blog'
            ? `Blog · ${siteName}`
            : `${siteName} — ${siteRole}`;
    }

    tabs.forEach((t) => {
      t.addEventListener('click', () => setFilter(t.getAttribute('data-filter'), true));
    });

    window.addEventListener('popstate', () => {
      setFilter(tabFromLocation(), false);
    });

    if (searchInput) {
      searchInput.addEventListener('input', (e) => {
        query = e.target.value;
        applyFilter();
      });
    }

    function clearSearch(resetTab) {
      query = '';
      if (searchInput) {
        searchInput.value = '';
        searchInput.focus();
      }
      if (resetTab) setFilter('all', true);
      else applyFilter();
    }

    if (searchClear) searchClear.addEventListener('click', () => clearSearch(false));
    if (emptyReset) emptyReset.addEventListener('click', () => clearSearch(true));

    document.addEventListener('keydown', (e) => {
      const tag = document.activeElement ? document.activeElement.tagName : '';
      if (e.key === '/' && tag !== 'INPUT' && tag !== 'TEXTAREA' && activeFilter !== 'about' && searchInput) {
        e.preventDefault();
        searchInput.focus();
      } else if (e.key === 'Escape' && query && activeFilter !== 'about') {
        clearSearch(false);
      }
    });

    // Inline Build Accordions
    stream.querySelectorAll('[data-build-toggle]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const row = btn.closest('.nr-row');
        const acc = row ? row.querySelector('.nr-acc') : null;
        const signs = row ? row.querySelectorAll('[data-sign]') : [];
        if (!acc) return;
        const opening = !acc.classList.contains('is-open');
        // Collapse other open build panels cleanly
        stream.querySelectorAll('.nr-acc.is-open').forEach((other) => {
          if (other !== acc) {
            other.classList.remove('is-open');
            const otherRow = other.closest('.nr-row');
            const oBtn = otherRow.querySelector('[data-build-toggle]');
            if (oBtn) oBtn.setAttribute('aria-expanded', 'false');
            otherRow.querySelectorAll('[data-sign]').forEach((s) => { s.textContent = '+'; });
          }
        });
        acc.classList.toggle('is-open', opening);
        btn.setAttribute('aria-expanded', opening ? 'true' : 'false');
        signs.forEach((s) => { s.textContent = opening ? '−' : '+'; });
      });
    });

    // Left-rail hover preview lens
    if (lensBox && finePointer) {
      rows.forEach((row) => {
        row.addEventListener('mouseenter', () => {
          const kicker = row.getAttribute('data-lens-kicker') || '';
          const title = row.getAttribute('data-lens-title') || '';
          const desc = row.getAttribute('data-lens-desc') || '';
          const meta = row.getAttribute('data-lens-meta') || '';
          lensBox.textContent = '';
          const k = document.createElement('div');
          k.className = 'nr-lens-kicker nr-mono';
          k.textContent = kicker;
          const h = document.createElement('div');
          h.className = 'nr-lens-title';
          h.textContent = title;
          const p = document.createElement('p');
          p.className = 'nr-lens-text';
          p.textContent = desc;
          const m = document.createElement('div');
          m.className = 'nr-lens-meta nr-mono';
          m.textContent = meta;
          lensBox.append(k, h, p, m);
        });
      });

      stream.addEventListener('mouseleave', () => {
        lensBox.innerHTML = defaultLensHtml;
        const clk = lensBox.querySelector('[data-ist-clock]');
        if (clk) {
          const txt = formatClock();
          if (txt) clk.textContent = txt;
        }
      });
    }

    setFilter(activeFilter, false);
    requestAnimationFrame(positionTopRuler);
    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(positionTopRuler);
      ro.observe(strip);
    }
    window.addEventListener('resize', positionTopRuler, { passive: true });
  }

  /* ---------------- Article Scroll Progress ---------------- */
  function initReadProgress() {
    const bar = document.getElementById('read-progress');
    if (!bar) return;
    let maxScroll = 0;
    let ticking = false;
    const measure = () => {
      maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
    };
    const update = () => {
      const pct = maxScroll > 0 ? Math.min(100, Math.max(0, (window.scrollY / maxScroll) * 100)) : 100;
      bar.style.width = `${pct.toFixed(1)}%`;
      ticking = false;
    };
    measure();
    update();
    window.addEventListener('resize', () => { measure(); update(); }, { passive: true });
    window.addEventListener('load', () => { measure(); update(); }, { passive: true });
    if (typeof ResizeObserver !== 'undefined') {
      new ResizeObserver(() => { measure(); }).observe(document.body);
    }
    window.addEventListener('scroll', () => {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(update);
      }
    }, { passive: true });
  }

  /* ---------------- Instant Internal Link Prefetch ---------------- */
  function initPrefetch() {
    if (!finePointer) return;
    const seen = new Set();
    document.addEventListener('pointerenter', (e) => {
      const a = e.target && e.target.closest ? e.target.closest('a[href^="/"]') : null;
      if (!a) return;
      const href = a.getAttribute('href');
      if (!href || seen.has(href) || href === window.location.pathname || href.endsWith('.xml')) return;
      seen.add(href);
      const link = document.createElement('link');
      link.rel = 'prefetch';
      link.href = href;
      document.head.appendChild(link);
    }, true);
  }

  initTheme();
  initClock();
  initCopyControls();
  initPointerShade();
  initFormulaLoop();
  initSubpageRuler();
  initHomeStream();
  initReadProgress();
  initPrefetch();
})();
