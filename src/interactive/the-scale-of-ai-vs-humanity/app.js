/* ==========================================================================
 * The Scale of AI vs. Humanity — Interactive Article Logic (Nocturne Ruler)
 * Zero external dependencies. Strictly consumes `window.ARTICLE_DATA`
 * generated from data/verified_master.json via scripts/embed_data.py.
 * ========================================================================== */
(function () {
  'use strict';

  const D = window.ARTICLE_DATA;
  if (!D) {
    console.error('ARTICLE_DATA missing — run `python3 scripts/embed_data.py` first.');
    return;
  }

  const REDUCED_MOTION = Boolean(
    window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
  const FINE_POINTER = Boolean(
    window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches
  );

  // Theme listener registry so every living canvas updates smoothly on Night/Day toggle
  const themeListeners = [];
  function getPalette() {
    const cs = getComputedStyle(document.documentElement);
    const v = (name, fb) => (cs.getPropertyValue(name).trim() || fb);
    return {
      isDay: document.documentElement.dataset.theme === 'day',
      bg: v('--bg', '#090a0e'),
      text: v('--text', '#ffffff'),
      textSoft: v('--text-soft', '#f4f4f5'),
      body: v('--body', '#d4d4d8'),
      muted: v('--muted', '#a1a1aa'),
      faint: v('--faint', '#8b8b96'),
      rule: v('--rule', 'rgba(255,255,255,0.11)'),
      ruleSoft: v('--rule-soft', 'rgba(255,255,255,0.075)'),
      accent: v('--accent', '#34d399'),
      accentGlow: v('--accent-glow', 'rgba(52,211,153,0.34)'),
      bio: v('--series-bio', '#34d399'),
      ai: v('--series-ai', '#38bdf8'),
      humanity: v('--series-humanity', '#fbbf24'),
      physics: v('--series-physics', '#c4b5fd'),
      plotAxis: v('--plot-axis', 'rgba(255,255,255,0.11)'),
      plotRing: v('--plot-ring', 'rgba(255,255,255,0.08)'),
      tickBase: v('--tick-base', 'rgba(255,255,255,0.20)'),
      codeBg: v('--code-bg', '#07090d'),
    };
  }

  function hexToRgba(color, alpha) {
    if (!color) return `rgba(52,211,153,${alpha})`;
    if (color.startsWith('rgba')) return color.replace(/[\d.]+\)$/, `${alpha})`);
    if (color.startsWith('#')) {
      let h = color.slice(1);
      if (h.length === 3) h = h.split('').map((c) => c + c).join('');
      const n = parseInt(h, 16);
      const r = (n >> 16) & 255;
      const g = (n >> 8) & 255;
      const b = n & 255;
      return `rgba(${r},${g},${b},${alpha})`;
    }
    return color;
  }

  // Number formatting helpers
  function fmtSci(n, sig = 2) {
    if (!Number.isFinite(n) || n === 0) return '0';
    const e = Math.floor(Math.log10(Math.abs(n)));
    const m = n / Math.pow(10, e);
    const sup = String(e)
      .replace('-', '⁻')
      .replace(/0/g, '⁰').replace(/1/g, '¹').replace(/2/g, '²')
      .replace(/3/g, '³').replace(/4/g, '⁴').replace(/5/g, '⁵')
      .replace(/6/g, '⁶').replace(/7/g, '⁷').replace(/8/g, '⁸')
      .replace(/9/g, '⁹');
    return `${m.toFixed(Math.max(0, sig - 1))}×10${sup}`;
  }

  function fmtInt(n) {
    return Number.isFinite(n) ? Math.round(n).toLocaleString('en-US') : '—';
  }

  function fmtCompact(n, dp = 2) {
    if (!Number.isFinite(n)) return '—';
    const a = Math.abs(n);
    if (a >= 1e12) return `${(n / 1e12).toFixed(dp)}T`;
    if (a >= 1e9) return `${(n / 1e9).toFixed(dp)}B`;
    if (a >= 1e6) return `${(n / 1e6).toFixed(dp)}M`;
    if (a >= 1e3) return `${(n / 1e3).toFixed(dp === 2 ? 1 : dp)}k`;
    if (a >= 100) return n.toFixed(0);
    if (a >= 10) return n.toFixed(1);
    return n.toFixed(dp);
  }

  function fmtPowerW(w) {
    if (w >= 1e12) return `${(w / 1e12).toFixed(2)} TW`;
    if (w >= 1e9) return `${(w / 1e9).toFixed(w >= 1e11 ? 0 : 1)} GW`;
    if (w >= 1e6) return `${(w / 1e6).toFixed(1)} MW`;
    if (w >= 1e3) return `${(w / 1e3).toFixed(2)} kW`;
    if (w >= 1) return `${w.toFixed(w < 10 ? 2 : 1)} W`;
    if (w >= 1e-3) return `${(w * 1e3).toFixed(1)} mW`;
    return `${(w * 1e6).toFixed(1)} µW`;
  }

  function fmtEnergyJ(j) {
    if (j >= 1e6) return `${(j / 1e6).toFixed(2)} MJ`;
    if (j >= 1e3) return `${(j / 1e3).toFixed(1)} kJ`;
    if (j >= 1) return `${j.toFixed(2)} J`;
    if (j >= 1e-3) return `${(j * 1e3).toFixed(2)} mJ`;
    if (j >= 1e-6) return `${(j * 1e6).toFixed(2)} µJ`;
    if (j >= 1e-9) return `${(j * 1e9).toFixed(2)} nJ`;
    if (j >= 1e-12) return `${(j * 1e12).toFixed(1)} pJ`;
    if (j >= 1e-15) return `${(j * 1e15).toFixed(2)} fJ`;
    if (j >= 1e-18) return `${(j * 1e18).toFixed(3)} aJ`;
    return `${(j * 1e21).toFixed(2)} zJ`;
  }

  function fmtMult(x) {
    if (x >= 1e9) return `${(x / 1e9).toFixed(2)}B×`;
    if (x >= 1e6) return `${(x / 1e6).toFixed(x >= 1e8 ? 0 : 1)}M×`;
    if (x >= 1e3) return `${(x / 1e3).toFixed(x >= 1e5 ? 0 : 1)}k×`;
    if (x >= 100) return `${x.toFixed(0)}×`;
    return `${x.toFixed(1)}×`;
  }

  function badgeClass(conf) {
    const c = (conf || '').toLowerCase();
    if (c.includes('official')) return 'nr-badge-official';
    if (c.includes('peer')) return 'nr-badge-peer';
    if (c.includes('derived')) return 'nr-badge-phys';
    if (c.includes('third') || c.includes('est')) return 'nr-badge-est';
    return 'nr-badge-proj';
  }

  function badgeText(conf) {
    const c = (conf || '').toLowerCase();
    if (c.includes('official')) return 'OFFICIAL';
    if (c.includes('peer')) return 'PEER-REVIEWED';
    if (c.includes('derived')) return 'DERIVED EXACT';
    if (c.includes('third') || c.includes('est')) return 'EST.';
    return 'PROJECTED';
  }

  function el(tag, attrs, children) {
    const node = document.createElement(tag);
    if (attrs) {
      for (const [k, v] of Object.entries(attrs)) {
        if (k === 'className') node.className = v;
        else if (k === 'textContent') node.textContent = v;
        else if (k === 'innerHTML') node.innerHTML = v;
        else if (k.startsWith('on') && typeof v === 'function') {
          node.addEventListener(k.slice(2).toLowerCase(), v);
        } else {
          node.setAttribute(k, v);
        }
      }
    }
    if (Array.isArray(children)) {
      children.forEach((ch) => {
        if (ch == null) return;
        node.appendChild(typeof ch === 'string' ? document.createTextNode(ch) : ch);
      });
    }
    return node;
  }

  function svgEl(tag, attrs) {
    const node = document.createElementNS('http://www.w3.org/2000/svg', tag);
    if (attrs) {
      for (const [k, v] of Object.entries(attrs)) {
        node.setAttribute(k, String(v));
      }
    }
    return node;
  }

  // DPR canvas sizing helper (capped at 2 per Nocturne Ruler)
  function prepCanvas(canvas) {
    const rect = canvas.getBoundingClientRect();
    const w = Math.max(1, Math.round(rect.width));
    const h = Math.max(1, Math.round(rect.height));
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
    }
    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { ctx, w, h, dpr };
  }

  // Visibility tracker to pause offscreen / background canvases (burns ZERO frames off-screen!)
  function observeCanvasLoop(canvas, onTick) {
    const hasIO = typeof IntersectionObserver === 'function';
    let inView = !hasIO;
    let rafId = null;
    let pausedByUser = false;

    const io = hasIO
      ? new IntersectionObserver((entries) => {
          inView = entries.some((e) => e.isIntersecting);
          if (inView && !REDUCED_MOTION && !document.hidden && !pausedByUser) {
            start();
          } else if (!inView && rafId != null) {
            cancelAnimationFrame(rafId);
            rafId = null;
          }
        }, { threshold: 0.05 })
      : null;
    if (io) io.observe(canvas);

    function step(ts) {
      rafId = null;
      if (!inView || document.hidden || pausedByUser || REDUCED_MOTION) return;
      onTick(ts, pausedByUser);
      rafId = requestAnimationFrame(step);
    }

    function start() {
      if (rafId == null && !REDUCED_MOTION && inView && !document.hidden && !pausedByUser) {
        rafId = requestAnimationFrame(step);
      }
    }

    function renderOnce() {
      onTick(performance.now(), pausedByUser);
    }

    document.addEventListener('visibilitychange', () => {
      if (document.hidden && rafId != null) {
        cancelAnimationFrame(rafId);
        rafId = null;
      } else if (!document.hidden && inView && !pausedByUser && !REDUCED_MOTION) {
        start();
      }
    });

    return {
      start,
      renderOnce,
      setPaused(p) {
        pausedByUser = p;
        if (p && rafId != null) {
          cancelAnimationFrame(rafId);
          rafId = null;
        } else if (!p && !REDUCED_MOTION && inView && !document.hidden) {
          start();
        }
      },
      isPaused: () => pausedByUser,
    };
  }

  // ------------------------------------------------------------------------
  // 1. Theme Toggle + Ambient Pointer Shade
  // ------------------------------------------------------------------------
  function initThemeAndPointer() {
    const btn = document.getElementById('theme-toggle');
    function syncAria() {
      const isDay = document.documentElement.dataset.theme === 'day';
      btn.setAttribute('aria-label', isDay ? 'Switch to Night mode' : 'Switch to Day mode');
    }
    syncAria();
    btn.addEventListener('click', () => {
      const next = document.documentElement.dataset.theme === 'day' ? 'night' : 'day';
      document.documentElement.dataset.theme = next;
      try { localStorage.setItem('theme', next); } catch (_) {}
      syncAria();
      themeListeners.forEach((fn) => fn(next));
    });

    // Pointer ambient radial shade (smooth rAF lerp on fine pointers only)
    if (FINE_POINTER && !REDUCED_MOTION) {
      let tx = 72, ty = 18, cx = 72, cy = 18, raf = null;
      const root = document.documentElement;
      const tick = () => {
        cx += (tx - cx) * 0.14;
        cy += (ty - cy) * 0.14;
        root.style.setProperty('--gx', `${cx.toFixed(2)}%`);
        root.style.setProperty('--gy', `${cy.toFixed(2)}%`);
        if (Math.abs(tx - cx) > 0.08 || Math.abs(ty - cy) > 0.08) {
          raf = requestAnimationFrame(tick);
        } else {
          raf = null;
        }
      };
      window.addEventListener('pointermove', (e) => {
        tx = (e.clientX / Math.max(1, window.innerWidth)) * 100;
        ty = (e.clientY / Math.max(1, window.innerHeight)) * 100;
        if (raf == null) raf = requestAnimationFrame(tick);
      }, { passive: true });
    }
  }

  // ------------------------------------------------------------------------
  // 2. Topbar 16-Tick Ruler, Sliding Gliders, Desktop Vertical Rail & Scroll
  // ------------------------------------------------------------------------
  function moveGlider(strip, glider, activeBtn) {
    if (!strip || !glider || !activeBtn) return;
    const sRect = strip.getBoundingClientRect();
    const bRect = activeBtn.getBoundingClientRect();
    const left = bRect.left - sRect.left + strip.scrollLeft;
    glider.style.width = `${bRect.width}px`;
    glider.style.transform = `translateX(${left}px)`;
    glider.classList.add('is-ready');
  }

  function syncSegScrollFade(seg) {
    const wrap = seg.parentElement;
    if (!wrap || !wrap.classList.contains('nr-seg-wrap')) return;
    const more = seg.scrollWidth - seg.clientWidth - seg.scrollLeft > 4;
    wrap.classList.toggle('has-scroll-right', more);
  }

  function initSegmentedControls() {
    document.querySelectorAll('.nr-seg').forEach((seg) => {
      const glider = seg.querySelector('.nr-pill-glider');
      const active = seg.querySelector('[aria-pressed="true"]') || seg.querySelector('.nr-seg-btn');
      if (glider && active) moveGlider(seg, glider, active);
      syncSegScrollFade(seg);
      if (!seg.dataset.scrollBound) {
        seg.dataset.scrollBound = '1';
        seg.addEventListener('scroll', () => syncSegScrollFade(seg), { passive: true });
      }
    });
    window.addEventListener('resize', () => {
      document.querySelectorAll('.nr-seg').forEach((seg) => {
        const glider = seg.querySelector('.nr-pill-glider');
        const active = seg.querySelector('[aria-pressed="true"]');
        if (glider && active) moveGlider(seg, glider, active);
        syncSegScrollFade(seg);
      });
    }, { passive: true });
  }

  function wireSeg(segId, onChange) {
    const seg = document.getElementById(segId);
    if (!seg) return;
    const glider = seg.querySelector('.nr-pill-glider');
    const btns = Array.from(seg.querySelectorAll('.nr-seg-btn'));
    btns.forEach((btn) => {
      btn.addEventListener('click', () => {
        btns.forEach((b) => b.setAttribute('aria-pressed', b === btn ? 'true' : 'false'));
        moveGlider(seg, glider, btn);
        onChange(btn.dataset.value);
      });
    });
  }

  function initNavAndRulers() {
    // Topbar 16 horizontal ruler ticks
    const topbarTicksWrap = document.getElementById('topbar-ticks');
    const TICK_COUNT = 16;
    const topbarTicks = [];
    for (let i = 0; i < TICK_COUNT; i++) {
      const t = el('span', { className: i % 5 === 0 ? 'nr-tick is-major' : 'nr-tick' });
      topbarTicksWrap.appendChild(t);
      topbarTicks.push(t);
    }

    const tabStrip = document.getElementById('tab-strip');
    const glider = document.getElementById('topbar-glider');
    const tabs = Array.from(tabStrip.querySelectorAll('.nr-tab'));

    function syncTopbar(activeSectionId) {
      let targetTab = tabs[0];
      const map = {
        'sec-hero': 'sec-i',
        'sec-i': 'sec-i',
        'sec-ii': 'sec-ii',
        'sec-iii': 'sec-iii',
        'sec-iv': 'sec-iv',
        'sec-appendix': 'sec-appendix',
      };
      const wanted = map[activeSectionId] || 'sec-i';
      tabs.forEach((tab) => {
        const hit = tab.dataset.section === wanted;
        tab.classList.toggle('is-active', hit);
        if (hit) {
          tab.setAttribute('aria-current', 'true');
          targetTab = tab;
        } else {
          tab.removeAttribute('aria-current');
        }
      });
      moveGlider(tabStrip, glider, targetTab);

      const sRect = tabStrip.getBoundingClientRect();
      const tRect = targetTab.getBoundingClientRect();
      const frac = sRect.width > 0 ? (tRect.left + tRect.width / 2 - sRect.left) / sRect.width : 0.2;
      const hitIdx = Math.max(0, Math.min(TICK_COUNT - 1, Math.round(frac * (TICK_COUNT - 1))));
      topbarTicks.forEach((tick, i) => {
        const d = Math.abs(i - hitIdx);
        tick.classList.toggle('is-hit', d === 0);
        tick.classList.toggle('is-near', d === 1 || d === 2);
      });
    }

    // Desktop sticky 16-tick vertical ruler section rail
    const rail = document.getElementById('ruler-rail');
    const railMap = [
      { tick: 0, id: 'sec-hero', label: '00' },
      { tick: 3, id: 'sec-i', label: 'I' },
      { tick: 6, id: 'sec-ii', label: 'II' },
      { tick: 9, id: 'sec-iii', label: 'III' },
      { tick: 12, id: 'sec-iv', label: 'IV' },
      { tick: 15, id: 'sec-appendix', label: 'LAB' },
    ];
    const railRows = [];
    const railList = el('div', { className: 'nr-rail-ticks' });
    for (let i = 0; i < TICK_COUNT; i++) {
      const entry = railMap.find((m) => m.tick === i);
      if (entry) {
        const row = el('a', {
          href: `#${entry.id}`,
          className: 'nr-rail-row is-section',
          'data-section': entry.id,
        }, [
          el('span', { className: 'nr-rail-tick' }),
          el('span', { className: 'nr-rail-label', textContent: entry.label }),
        ]);
        railList.appendChild(row);
        railRows.push({ idx: i, id: entry.id, node: row });
      } else {
        const row = el('div', { className: 'nr-rail-row is-minor', 'aria-hidden': 'true' }, [
          el('span', { className: 'nr-rail-tick' }),
        ]);
        railList.appendChild(row);
        railRows.push({ idx: i, id: null, node: row });
      }
    }
    rail.appendChild(railList);

    function syncRail(activeSectionId) {
      const activeEntry = railMap.find((m) => m.id === activeSectionId) || railMap[0];
      railRows.forEach((r) => {
        const d = Math.abs(r.idx - activeEntry.tick);
        r.node.classList.toggle('is-hit', d === 0);
        r.node.classList.toggle('is-near', d === 1 || d === 2);
      });
    }

    // Progress bar + active section tracking via rAF-throttled passive scroll listener
    const progressFill = document.getElementById('progress-fill');
    const sections = Array.from(document.querySelectorAll('[data-section-id]'));
    let scrollRaf = null;
    let currentSection = 'sec-hero';

    function updateOnScroll() {
      scrollRaf = null;
      const doc = document.documentElement;
      const maxScroll = Math.max(1, doc.scrollHeight - window.innerHeight);
      const frac = Math.max(0, Math.min(1, window.scrollY / maxScroll));
      progressFill.style.transform = `scaleX(${frac.toFixed(4)})`;

      const probeY = window.scrollY + Math.min(260, window.innerHeight * 0.32);
      let active = sections[0]?.dataset.sectionId || 'sec-hero';
      for (const s of sections) {
        if (s.offsetTop <= probeY) active = s.dataset.sectionId;
      }
      if (active !== currentSection) {
        currentSection = active;
        syncTopbar(active);
        syncRail(active);
      }
    }

    window.addEventListener('scroll', () => {
      if (scrollRaf == null) scrollRaf = requestAnimationFrame(updateOnScroll);
    }, { passive: true });
    window.addEventListener('resize', () => {
      syncTopbar(currentSection);
    }, { passive: true });

    // Defer initial glider measurement until fonts/layout settle
    requestAnimationFrame(() => {
      syncTopbar('sec-i');
      syncRail('sec-hero');
      updateOnScroll();
    });

    // Clicking Lab tab/rail or any source ref opens the Appendix cleanly
    document.querySelectorAll('a[href="#sec-appendix"], a[href^="#src-"]').forEach((a) => {
      a.addEventListener('click', () => {
        const appDet = document.getElementById('appendix-details');
        if (appDet) appDet.open = true;
        if (a.getAttribute('href').startsWith('#src-')) {
          const srcDet = document.getElementById('sources-details');
          if (srcDet) srcDet.open = true;
        }
      });
    });

    // Scroll reveal observer
    const reveals = document.querySelectorAll('.nr-reveal, .nr-cap-band');
    if (REDUCED_MOTION || typeof IntersectionObserver !== 'function') {
      reveals.forEach((n) => n.classList.add('is-visible'));
    } else {
      const rio = new IntersectionObserver((entries, obs) => {
        entries.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add('is-visible');
            obs.unobserve(e.target);
          }
        });
      }, { threshold: 0.08, rootMargin: '0px 0px -30px 0px' });
      reveals.forEach((n) => rio.observe(n));
    }
  }

  // ------------------------------------------------------------------------
  // 3. Static Data Hydration (Zero Hardcoded Drift, null-safe for quiet essay)
  // ------------------------------------------------------------------------
  function setTxt(id, val) {
    const n = document.getElementById(id);
    if (n) n.textContent = val;
  }

  function hydrateStaticText() {
    const P = D.physical_constants_and_limits;
    const S = D.single_human_vs_2026;
    const G = D.all_humanity_combined_8p2B;
    const T = D.timelines_2026_2050;
    const B200 = D.chip_compute_matrix_2026.find((c) => c.name.startsWith('B200 SXM (FP4'));

    setTxt('eq-landauer-300', `${P.Landauer_300K_zJ.toFixed(3)} zJ/bit`);
    setTxt('eq-landauer-310', `${P.Landauer_310K_zJ.toFixed(3)} zJ/bit`);
    setTxt('prose-convergence-band', `${Math.round(P.ATP_x_Landauer_310K)}×–${Math.round(P.photon_1550nm_x_Landauer_300K)}×`);
    setTxt('sw-halving', `${T.algorithmic_only_epoch_ai.halving_months_mid} months`);
    setTxt('sw-ci', `${T.algorithmic_only_epoch_ai.halving_months_95ci[0]}–${T.algorithmic_only_epoch_ai.halving_months_95ci[1]} mo`);
    setTxt('sw-annual', `${T.algorithmic_only_epoch_ai.annual_gain_mid.toFixed(2)}×/yr`);
    setTxt('prose-neocortex-tb', `${S.storage_equivalence.basis_neocortex_mid_TB.toFixed(1)} TB`);
    setTxt('prose-sensory-ratio', `${S.training_18yr_vs_llms.llama_3_1_405b.ratio_sensory_human_over_ai_text.toLocaleString()}× more raw data`);
    setTxt('prose-b200-gap', `${T.multiples_from_b200_fp4_eff.to_brain_1e16_500_TOP_J.toFixed(1)}×`);
    setTxt('hero-sources-link', `${D.sources_index.length} verified sources`);
    setTxt('foot-ver', D.metadata.schema_version);
    setTxt('foot-date', D.metadata.baseline_date);

    const kpiStrip = document.getElementById('hero-kpi-strip');
    if (kpiStrip && B200) {
      const kpis = [
        { label: '1 Brain · Power', val: `${S.compute_tiers.mid.power_W} W`, color: 'c-bio', sub: 'Dimmer than a hallway bulb' },
        { label: 'Efficiency Gap Today', val: `${B200.gap_eff_vs_brain_1e16.toFixed(1)}×`, color: 'c-ai', sub: 'B200 chip vs. mid-range brain' },
        { label: '8.2B · GB200 Oracle', val: `${G.oracle_2026.mid_1e16.platforms.gb200_nvl72_fp4_120kw_pue115.power_TW.toFixed(1)} TW`, color: 'c-humanity', sub: `${G.oracle_2026.mid_1e16.platforms.gb200_nvl72_fp4_120kw_pue115.solar_farm_pct_sahara.toFixed(0)}% of the Sahara in solar` },
        { label: '1 Yr of Human Thought', val: `${G.conscious_output_1yr_nict_2025_min.toFixed(1)} min`, color: 'c-physics', sub: 'In 1 hair-thin glass fiber' },
      ];
      kpiStrip.innerHTML = '';
      kpis.forEach((k) => {
        kpiStrip.appendChild(el('div', { className: 'nr-kpi-cell' }, [
          el('div', { className: 'nr-kpi-label', textContent: k.label }),
          el('div', { className: `nr-kpi-val ${k.color}`, textContent: k.val }),
          el('div', { className: 'nr-kpi-sub', textContent: k.sub }),
        ]));
      });
    }
  }

  // ------------------------------------------------------------------------
  // 3b. v9 Ten Borderless Visual Explainer Figures + Appendix Fiber Canvas
  //     Consumes window.ARTICLE_DATA, window.FRONTIER_2026 & CLAIMS_AUDIT_2026
  // ------------------------------------------------------------------------
  function initExplainerVisuals() {
    const F = window.FRONTIER_2026 || null;
    const CA = window.CLAIMS_AUDIT_2026 || null;
    const S = D.single_human_vs_2026;
    const G = D.all_humanity_combined_8p2B;
    const T = D.timelines_2026_2050;
    const A = D.global_civilization_anchors;
    const W = S.wiring_and_comms;
    const TR = S.training_18yr_vs_llms;
    const B200 = D.chip_compute_matrix_2026.find((c) => c.name.startsWith('B200 SXM (FP4'));
    const b200Mid = S.silicon_equivalence_2026.mid_1e16.b200_fp4_sys;
    const st1 = S.storage_equivalence.for_86p1_TB;
    const gb = G.oracle_2026.mid_1e16.platforms.gb200_nvl72_fp4_120kw_pue115;
    const vr = G.oracle_2026.mid_1e16.platforms.vera_rubin_nvl72_train_227kw_pue115;
    const bioEff = G.bio_efficient_oracle.mid_500_TOP_J.mid_1e16;
    const stH = G.storage_humanity;
    const landW = G.landauer_oracle.mid_1e16.power_300K_W;
    const earthTW = A.electricity_2025_gen_TW_avg;

    const svgWrap = (cls, markup, vb = '0 0 38 38') => {
      const box = el('span', { className: cls, 'aria-hidden': 'true' });
      box.innerHTML = `<svg viewBox="${vb}" fill="none" stroke-linecap="round" stroke-linejoin="round">${markup}</svg>`;
      return box;
    };

    // VISUAL 1: Efficiency & heat
    const v1 = document.getElementById('vis01-eff-heat');
    function drawVis1() {
      if (!v1) return;
      const pal = getPalette();
      v1.innerHTML = '';
      v1.appendChild(el('div', { className: 'nr-vis-eyebrow-row' }, [
        el('span', { textContent: 'Efficiency & Heat · Flagship B200 vs. 1 Human Brain' }),
        el('span', { textContent: 'Log scale' }),
      ]));
      const rows = [
        {
          icon: `<rect x="7" y="7" width="24" height="24" rx="3" stroke="${pal.ai}" stroke-width="1.3" fill="${hexToRgba(pal.ai, 0.12)}"/><rect x="13" y="13" width="4" height="4" fill="${pal.ai}"/><rect x="21" y="13" width="4" height="4" fill="${pal.ai}"/><rect x="13" y="21" width="4" height="4" fill="${pal.ai}"/><rect x="21" y="21" width="4" height="4" fill="${pal.ai}"/>`,
          title: 'Raw math packing / cm³', sub: 'Arithmetic squeezed into volume',
          mag: 79, color: pal.ai, val: '~79× denser', tag: 'Ahead',
        },
        {
          icon: `<path d="M9 19h5l5-5v10l-5-5H9z" stroke="${pal.bio}" stroke-width="1.3" fill="${hexToRgba(pal.bio, 0.14)}"/><path d="M23 15c2 2.5 2 5.5 0 8M27 12c3.5 4.2 3.5 9.8 0 14" stroke="${pal.bio}" stroke-width="1.3"/>`,
          title: 'Batched energy / word', sub: 'Catch: 20 W also breathes & sees',
          mag: 1, color: pal.bio, val: '~1× tie', tag: 'On par', isDot: true,
        },
        {
          icon: `<circle cx="14" cy="17" r="6" stroke="${pal.bio}" stroke-width="1.2" fill="${hexToRgba(pal.bio, 0.14)}"/><path d="M11.5 23v3h5v-3M23 14h6l2 2v3l-2 2h-6z" stroke="${pal.humanity}" stroke-width="1.2" fill="${hexToRgba(pal.humanity, 0.14)}"/><path d="M32 15l3-1M32 18h4M32 21l3 1" stroke="${pal.humanity}" stroke-width="1.1"/>`,
          title: 'Wall electricity', sub: `20 W bulb vs. ${fmtInt(b200Mid.power_W)} W chip (240–264× rack)`,
          mag: B200.gap_eff_vs_brain_1e16, color: pal.humanity, val: `${B200.gap_eff_vs_brain_1e16.toFixed(1)}× more`, tag: 'Behind',
        },
        {
          icon: `<rect x="6" y="8" width="26" height="22" rx="3" stroke="${pal.humanity}" stroke-width="1.2" fill="${hexToRgba(pal.humanity, 0.08)}"/><path d="M11 14h16l-16 5h16l-16 5h16" stroke="${pal.humanity}" stroke-width="1.3"/>`,
          title: 'Heat density / cm³', sub: 'Blood cooling vs. chilled liquid plates',
          mag: 4375, color: pal.humanity, val: '~4,375× hotter', tag: 'Behind',
        },
      ];
      const maxL = Math.log10(6000);
      rows.forEach((r) => {
        const pct = r.isDot ? 2 : Math.max(8, Math.min(100, (Math.log10(r.mag) / maxL) * 100));
        v1.appendChild(el('div', { className: 'nr-v1-row' }, [
          svgWrap('nr-v1-icon', r.icon),
          el('div', { className: 'nr-v1-meta' }, [
            el('div', { className: 'nr-v1-title', textContent: r.title }),
            el('div', { className: 'nr-v1-sub', textContent: r.sub }),
          ]),
          el('div', { className: 'nr-v1-track' }, [
            el('div', { className: 'nr-v1-track-bg' }, [
              el('span', { className: r.isDot ? 'nr-v1-bar is-dot' : 'nr-v1-bar', style: `width:${pct.toFixed(1)}%;background:${r.color};` }),
            ]),
          ]),
          el('div', { className: 'nr-v1-val', style: `color:${r.color};` }, [
            document.createTextNode(r.val),
            el('span', { className: 'nr-v1-tag', textContent: r.tag }),
          ]),
        ]));
      });
    }

    // VISUAL 2: 3-Part Hardware Explainer + Three Storage Tests (86.1 TB)
    const v2 = document.getElementById('vis02-memory');
    function drawVis2() {
      if (!v2) return;
      const pal = getPalette();
      v2.innerHTML = '';
      v2.appendChild(el('div', { className: 'nr-vis-eyebrow-row' }, [
        el('span', { textContent: 'Three Parts Called “Memory” · Then Three Tests (86.1 TB)' }),
        el('span', { textContent: 'Plain anatomy' }),
      ]));

      const trio = el('div', { className: 'nr-hw-trio' });
      const parts = [
        {
          svg: `<rect x="8" y="8" width="40" height="28" rx="3" stroke="${pal.bio}" stroke-width="1.3" fill="${hexToRgba(pal.bio, 0.1)}"/><line x1="15" y1="16" x2="41" y2="16" stroke="${pal.bio}" stroke-width="1.1"/><line x1="15" y1="22" x2="41" y2="22" stroke="${pal.bio}" stroke-width="1.1"/><circle cx="38" cy="29" r="2" fill="${pal.bio}"/>`,
          name: 'Flash storage', desc: 'Large · slower · keeps files unplugged (phone/laptop drive)',
        },
        {
          svg: `<rect x="14" y="8" width="28" height="28" rx="3" stroke="${pal.ai}" stroke-width="1.3" fill="${hexToRgba(pal.ai, 0.12)}"/><rect x="20" y="14" width="16" height="16" rx="1.5" stroke="${pal.ai}" stroke-width="1.1"/><line x1="10" y1="16" x2="14" y2="16" stroke="${pal.ai}"/><line x1="10" y1="28" x2="14" y2="28" stroke="${pal.ai}"/><line x1="42" y1="16" x2="46" y2="16" stroke="${pal.ai}"/><line x1="42" y1="28" x2="46" y2="28" stroke="${pal.ai}"/>`,
          name: 'Processor chip', desc: 'Small silicon square that actually performs the math',
        },
        {
          svg: `<rect x="8" y="10" width="12" height="24" rx="1.5" stroke="${pal.humanity}" stroke-width="1.3" fill="${hexToRgba(pal.humanity, 0.14)}"/><rect x="23" y="10" width="12" height="24" rx="1.5" stroke="${pal.ai}" stroke-width="1.1" fill="${hexToRgba(pal.ai, 0.08)}"/><rect x="38" y="10" width="10" height="24" rx="1.5" stroke="${pal.humanity}" stroke-width="1.3" fill="${hexToRgba(pal.humanity, 0.14)}"/><line x1="20" y1="22" x2="23" y2="22" stroke="${pal.humanity}" stroke-width="1.6"/><line x1="35" y1="22" x2="38" y2="22" stroke="${pal.humanity}" stroke-width="1.6"/>`,
          name: 'Built-in working RAM', desc: 'Ultra-fast shelves welded beside chip · only 180 GB per B200',
        },
      ];
      parts.forEach((pt) => {
        trio.appendChild(el('div', { className: 'nr-hw-card' }, [
          svgWrap('nr-hw-svg', pt.svg, '0 0 56 44'),
          el('div', {}, [
            el('div', { className: 'nr-hw-name', textContent: pt.name }),
            el('div', { className: 'nr-hw-desc', textContent: pt.desc }),
          ]),
        ]));
      });
      v2.appendChild(trio);

      const bands = [
        {
          test: 'Test 1 · Packing density', verdict: 'Flash ahead · ~910–1,040×', vCol: pal.bio,
          left: { name: 'Cortical synapses', val: '1,400 cm³', pct: 100, color: pal.muted, sub: 'Living cortex volume' },
          right: { name: 'Bare flash NAND', val: `${st1.bare_bics8_nand_cm3.toFixed(2)} cm³`, pct: 4, color: pal.bio, sub: 'Fits on 1 enterprise drive' },
        },
        {
          test: 'Test 2 · Unplugged lifespan', verdict: 'DNA far ahead · 0 W', vCol: pal.humanity,
          left: { name: 'Flash drive (unpowered)', val: 'Fades in years', pct: 14, color: pal.humanity, sub: 'Needs power & rewriting' },
          right: { name: 'Laboratory DNA archive', val: `${st1.dna_fountain_mg.toFixed(2)} mg · 1,000+ yr`, pct: 100, color: pal.bio, sub: 'Smaller than 1 salt grain (0 W)' },
        },
        {
          test: 'Test 3 · Keeping weights live', verdict: '172× chip tax for RAM', vCol: pal.humanity,
          left: { name: 'B200 chips for math', val: `~${b200Mid.units_exact.toFixed(1)} chips`, pct: 4, color: pal.ai, sub: 'Matches 10 quadrillion ops/s' },
          right: { name: 'B200 chips for 86.1 TB RAM', val: `${Math.round(st1.hbm3e_b200_180GB_gpus)} chips`, pct: 100, color: pal.humanity, sub: '86,060 GB ÷ 180 GB per chip' },
        },
      ];
      bands.forEach((b) => {
        v2.appendChild(el('div', { className: 'nr-v2-band' }, [
          el('div', { className: 'nr-v2-head' }, [
            el('span', { className: 'nr-v2-test', textContent: b.test }),
            el('span', { className: 'nr-v2-verdict', style: `color:${b.vCol};`, textContent: b.verdict }),
          ]),
          el('div', { className: 'nr-v2-pair' }, [b.left, b.right].map((c) =>
            el('div', {}, [
              el('div', { className: 'nr-v2-col-lbl' }, [
                el('span', { textContent: c.name }),
                el('span', { className: 'nr-v2-col-val', style: `color:${c.color};`, textContent: c.val }),
              ]),
              el('div', { className: 'nr-v2-bar-bg' }, [
                el('div', { className: 'nr-v2-bar-fill', style: `width:${c.pct}%;background:${c.color};` }),
              ]),
              el('div', { className: 'nr-v2-sub', textContent: c.sub }),
            ])
          )),
        ]));
      });
    }

    // VISUAL 3: Audited Communication Split (short-hop ranges + NICT 6T-678T× w/ caveats)
    const v3 = document.getElementById('vis03-comm');
    function drawVis3() {
      if (!v3) return;
      const pal = getPalette();
      v3.innerHTML = '';
      v3.appendChild(el('div', { className: 'nr-vis-eyebrow-row' }, [
        el('span', { textContent: '← Biology leaner up close' }),
        el('span', { textContent: 'Amplified glass ahead far away →' }),
      ]));
      const wrap = el('div', { className: 'nr-v3-split' });
      const rows = [
        {
          center: 'Chiplet bridge\n≤ 2–25 mm',
          leftStat: '10–37× leaner',
          leftDesc: 'UCIe-A (~18× bare vesicle) · UCIe-S (~37× bare vesicle)',
          leftPct: 38, leftCol: pal.bio,
          rightStat: '0.25–0.5 pJ/bit',
          rightDesc: 'Deterministic digital bit vs. probabilistic synapse',
          rightPct: 0,
        },
        {
          center: 'Co-packaged\noptics (5–9 W)',
          leftStat: '120–410× leaner',
          leftDesc: 'Includes resting overhead & amortized AP sensitivity',
          leftPct: 62, leftCol: pal.bio,
          rightStat: '3.1–5.6 pJ/bit',
          rightDesc: 'Newest 1.6T-equiv optics narrow the aisle gap',
          rightPct: 0,
        },
        {
          center: '1.6T plug-in\nfiber (25–30 W)',
          leftStat: '600–1,400× leaner',
          leftDesc: 'Vesicle ~13.6–26.4 fJ vs. 15.6–18.8 pJ/bit DSP module',
          leftPct: 86, leftCol: pal.bio,
          rightStat: 'Unamortized spike ≈ parity',
          rightDesc: '1 full cortical spike (10–32 pJ) ≈ 1 plug-in bit',
          rightPct: 0,
        },
        {
          center: 'Long haul\nbw × distance',
          leftStat: 'Corpus callosum (~10 cm)',
          leftDesc: 'Self-powered · ~200M axons (0.2–10 bps sensitivity)',
          leftPct: 0,
          rightStat: '6T–678T× ahead',
          rightDesc: 'NICT 0.125 mm fiber · 9.22T× generous base · 1.02 Pbps × 1,808 km',
          rightPct: 100, rightCol: pal.ai,
        },
      ];
      rows.forEach((r) => {
        const leftSide = el('div', { className: 'nr-v3-side is-left' }, [
          el('div', { className: 'nr-v3-stat', style: r.leftPct ? `color:${r.leftCol};` : 'color:var(--faint);', textContent: r.leftStat }),
          r.leftPct ? el('div', { className: 'nr-v3-track' }, [
            el('span', { className: 'nr-v3-bar', style: `width:${r.leftPct}%;background:${r.leftCol};` }),
          ]) : el('div', { className: 'nr-v3-track' }),
          el('div', { className: 'nr-v3-desc', textContent: r.leftDesc }),
        ]);
        const ctr = el('div', { className: 'nr-v3-center', innerHTML: r.center.replace('\n', '<br />') });
        const rightSide = el('div', { className: 'nr-v3-side is-right' }, [
          el('div', { className: 'nr-v3-stat', style: r.rightPct ? `color:${r.rightCol};` : 'color:var(--faint);', textContent: r.rightStat }),
          r.rightPct ? el('div', { className: 'nr-v3-track' }, [
            el('span', { className: 'nr-v3-bar', style: `width:${r.rightPct}%;background:${r.rightCol};` }),
          ]) : el('div', { className: 'nr-v3-track' }),
          el('div', { className: 'nr-v3-desc', textContent: r.rightDesc }),
        ]);
        wrap.appendChild(el('div', { className: 'nr-v3-row' }, [leftSide, ctr, rightSide]));
      });
      v3.appendChild(wrap);
      v3.appendChild(el('div', {
        className: 'nr-v3-note',
        textContent: 'Caveats: brain cells fire on chance (~1 in 4 at baseline), not as guaranteed bits; the 1,808 km fiber needed 21 active signal boosters plus rack-scale lasers and processors drawing undisclosed kilowatts.',
      }));
    }

    // VISUAL 4: 2024-2026 Frontier Models (Disclosed vs. 6ND Est. vs. Epoch AI Est.) + Tokens
    const v4 = document.getElementById('vis04-learning');
    function drawVis4() {
      if (!v4) return;
      const pal = getPalette();
      v4.innerHTML = '';
      v4.appendChild(el('div', { className: 'nr-vis-eyebrow-row' }, [
        el('span', { textContent: '2024–2026 Frontier Training vs. 18-Yr Human Brain (3.16 MWh)' }),
        el('span', { textContent: 'Log scale' }),
      ]));
      v4.appendChild(el('div', { className: 'nr-v4-legend' }, [
        el('span', { className: 'nr-v4-leg-item' }, [el('span', { className: 'nr-v4-leg-dot', style: `background:${pal.bio};` }), document.createTextNode('Human baseline')]),
        el('span', { className: 'nr-v4-leg-item' }, [el('span', { className: 'nr-v4-leg-dot', style: `background:${pal.ai};` }), document.createTextNode('Disclosed GPU-hrs')]),
        el('span', { className: 'nr-v4-leg-item' }, [el('span', { className: 'nr-v4-leg-dot', style: `background:${pal.physics};` }), document.createTextNode('6ND lower-bound est.')]),
        el('span', { className: 'nr-v4-leg-item' }, [el('span', { className: 'nr-v4-leg-dot', style: `background:${pal.humanity};` }), document.createTextNode('Epoch AI est.')]),
      ]));

      // Build bars cleanly from FRONTIER_2026 when present
      const brainGWh = 0.003156;
      const minL = 0; // 1x
      const maxL = 5.3; // ~200,000x
      const entries = [
        { name: '18-yr human brain', lo: 1, hi: 1, lbl: '1× (3.16 MWh)', color: pal.bio },
        { name: 'DeepSeek-V4-Flash', lo: 470, hi: 940, lbl: '~470–940×', color: pal.physics },
        { name: 'Kimi K2', lo: 561, hi: 1121, lbl: '~561–1,121×', color: pal.physics },
        { name: 'Llama 4 Maverick', lo: 1106, hi: 1106, lbl: '1,106×', color: pal.ai },
        { name: 'DeepSeek-V3', lo: 1295, hi: 1295, lbl: '1,295×', color: pal.ai },
        { name: 'Qwen3-235B-A22B', lo: 895, hi: 1790, lbl: '~895–1,790×', color: pal.physics },
        { name: 'Llama 4 Scout', lo: 2323, hi: 2323, lbl: '2,323×', color: pal.ai },
        { name: 'DeepSeek-V4-Pro', lo: 1828, hi: 3655, lbl: '~1,828–3,655×', color: pal.physics },
        { name: 'Llama 3.1 405B', lo: 14329, hi: 14329, lbl: '14,329×', color: pal.ai },
        { name: 'GPT-5', lo: 9418, hi: 24865, lbl: '~9k–25k×', color: pal.humanity },
        { name: 'Grok 3', lo: 75291, hi: 75291, lbl: '~75,291×', color: pal.humanity },
        { name: 'Grok 4', lo: 98233, hi: 98233, lbl: '~98,233×', color: pal.humanity },
        { name: 'GPT-4.5', lo: 71580, hi: 143160, lbl: '~72k–143k×', color: pal.humanity },
      ];
      if (F && Array.isArray(F.models)) {
        const findM = (id) => F.models.find((m) => m.id === id);
        const l31 = findM('llama_3_1_405b');
        const g4 = findM('grok_4');
        if (l31) entries[8].lbl = `${fmtInt(l31.vs_18yr_brain_dc)}×`;
        if (g4) entries[11].lbl = `~${fmtInt(g4.vs_18yr_brain_dc)}×`;
      }

      const grpE = el('div', { className: 'nr-v4-group' }, [
        el('div', { className: 'nr-v4-head' }, [
          el('span', { className: 'nr-v4-title', textContent: '(a) Training electricity (× 18-yr brain)' }),
          el('span', { className: 'nr-v4-gap', style: `color:${pal.humanity};`, textContent: '~470× to ~143,000×' }),
        ]),
      ]);
      entries.forEach((e) => {
        const pLo = Math.max(0, Math.min(100, ((Math.log10(e.lo) - minL) / (maxL - minL)) * 100));
        const pHi = Math.max(pLo + 2, Math.min(100, ((Math.log10(e.hi) - minL) / (maxL - minL)) * 100));
        const isRange = e.hi > e.lo;
        grpE.appendChild(el('div', { className: 'nr-v4-bar-row' }, [
          el('span', { className: 'nr-v4-name', textContent: e.name }),
          el('div', { className: 'nr-v4-track' }, [
            isRange
              ? el('div', { className: 'nr-v4-fill', style: `width:${pLo.toFixed(1)}%;background:${hexToRgba(e.color, 0.25)};border-radius:2px 0 0 2px;` })
              : null,
            isRange
              ? el('div', { className: 'nr-v4-range-bar', style: `left:${pLo.toFixed(1)}%;width:${Math.max(2.5, pHi - pLo).toFixed(1)}%;background:${e.color};` })
              : el('div', { className: 'nr-v4-fill', style: `width:${Math.max(2.5, pHi).toFixed(1)}%;background:${e.color};` }),
          ].filter(Boolean)),
          el('span', { className: 'nr-v4-val', style: `color:${e.color};`, textContent: e.lbl }),
        ]));
      });
      v4.appendChild(grpE);

      // (b) Tokens seen bar
      const grpT = el('div', { className: 'nr-v4-group' }, [
        el('div', { className: 'nr-v4-head' }, [
          el('span', { className: 'nr-v4-title', textContent: '(b) Words / tokens seen (age 0–18 vs. pre-training)' }),
          el('span', { className: 'nr-v4-gap', style: `color:${pal.physics};`, textContent: '30,000–400,000× more' }),
        ]),
      ]);
      [
        { name: 'Human (realistic)', val: '100M–500M', num: 3e8, color: pal.bio },
        { name: 'DeepSeek-V3', val: '14.8T tokens', num: 14.8e12, color: pal.ai },
        { name: 'Llama 3.1 405B', val: '15.6T tokens', num: 15.6e12, color: pal.ai },
        { name: 'Qwen3-235B', val: '36.0T tokens', num: 36e12, color: pal.physics },
        { name: 'Llama 4 Scout', val: '40.0T tokens', num: 40e12, color: pal.ai },
      ].forEach((b) => {
        const pct = Math.max(4, Math.min(100, ((Math.log10(b.num) - 7.5) / (13.8 - 7.5)) * 100));
        grpT.appendChild(el('div', { className: 'nr-v4-bar-row' }, [
          el('span', { className: 'nr-v4-name', textContent: b.name }),
          el('div', { className: 'nr-v4-track' }, [
            el('div', { className: 'nr-v4-fill', style: `width:${pct.toFixed(1)}%;background:${b.color};` }),
          ]),
          el('span', { className: 'nr-v4-val', style: `color:${b.color};`, textContent: b.val }),
        ]));
      });
      v4.appendChild(grpT);
      v4.appendChild(el('div', {
        className: 'nr-v4-footnote',
        textContent: 'Note on raw senses: 18 yrs of eyes/ears/skin (~1B bits/s = 47.3 PB) is NOT byte-equivalent to 62.4 TB of Llama 3.1 text — uncompressed video carries far more bytes per unit meaning. The real lesson is pruning noise down to ~10 bits/s and learning cause-and-effect physically. (18-yr brain baseline = 3.16 MWh at 20 W.)',
      }));
    }

    // VISUAL 5: Overall 4-yardstick scorecard
    const v5 = document.getElementById('vis05-scorecard');
    function drawVis5() {
      if (!v5) return;
      v5.innerHTML = '';
      const maxDec = 13.8;
      v5.appendChild(el('div', { className: 'nr-div-head' }, [
        el('span', { className: 'nr-div-head-l', textContent: '← Behind human brain' }),
        el('span', { className: 'nr-div-head-c', textContent: '1×' }),
        el('span', { className: 'nr-div-head-r', textContent: 'Ahead of human brain →' }),
      ]));
      v5.appendChild(el('div', { className: 'nr-div-subhead', textContent: 'Symmetric log scale relative to 1× Human Brain Baseline' }));
      const rowsWrap = el('div', { className: 'nr-div-rows' });
      const items = [
        { type: 'group', lbl: 'Efficiency & Heat' },
        { side: 'right', lbl: 'Raw math density / cm³', val: '~79×', mag: 79, color: 'var(--series-ai)' },
        { side: 'tie', lbl: 'Batched energy per spoken word (~1×, 20 W catch)' },
        { side: 'left', lbl: 'Energy per step', val: `${B200.gap_eff_vs_brain_1e16.toFixed(1)}× / 240–264×`, mag: B200.gap_eff_vs_brain_1e16, color: 'var(--amber)' },
        { side: 'left', lbl: 'Heat density / cm³', val: '~4,375×', mag: 4375, color: 'var(--amber)' },
        { type: 'group', lbl: 'Memory & Storage' },
        { side: 'right', lbl: 'Flash vs. synapses / cm³', val: '~910–1,040×', mag: 975, color: 'var(--series-bio)' },
        { side: 'left', lbl: 'Chips for 86.1 TB live RAM', val: `${Math.round(st1.hbm3e_b200_180GB_gpus)} vs ~3`, mag: 172, color: 'var(--amber)' },
        { type: 'group', lbl: 'Communication & Speed' },
        { side: 'right', lbl: 'Long-haul glass (bw × dist)', val: '6T–678T×', mag: W.nict_2025_over_corpus_callosum, color: 'var(--series-ai)' },
        { side: 'left', lbl: 'Short copper hops (UCIe)', val: '10–37×', mag: 24, color: 'var(--amber)' },
        { type: 'group', lbl: 'Learning (2024–2026)' },
        { side: 'left', lbl: 'Open-model training energy', val: '470–14,329×', mag: 3000, color: 'var(--series-physics)' },
        { side: 'left', lbl: 'Closed frontier (Epoch est.)', val: '~9k–143k×', mag: 75000, color: 'var(--amber)' },
        { side: 'left', lbl: 'Words / tokens to learn', val: '30k–400k×', mag: 120000, color: 'var(--series-physics)' },
      ];
      items.forEach((it) => {
        if (it.type === 'group') {
          rowsWrap.appendChild(el('div', { className: 'nr-div-group-lbl' }, [el('span', { textContent: it.lbl })]));
          return;
        }
        if (it.side === 'tie') {
          rowsWrap.appendChild(el('div', { className: 'nr-div-row is-tie' }, [
            el('span', { className: 'nr-div-tie-dot' }),
            el('span', { className: 'nr-div-tie-lbl', textContent: it.lbl }),
          ]));
          return;
        }
        const pct = Math.max(8, Math.min(100, (Math.log10(Math.max(1.5, it.mag)) / maxDec) * 100));
        if (it.side === 'left') {
          rowsWrap.appendChild(el('div', { className: 'nr-div-row is-left-row' }, [
            el('div', { className: 'nr-div-meta is-left' }, [
              el('span', { className: 'nr-div-lbl', textContent: it.lbl }),
              el('span', { className: 'nr-div-val', style: `color:${it.color};`, textContent: it.val }),
            ]),
            el('div', { className: 'nr-div-track is-left' }, [
              el('span', { className: 'nr-div-bar', style: `width:${pct.toFixed(1)}%;background:${it.color};` }),
            ]),
            el('div', { className: 'nr-div-track is-right' }),
            el('div', { className: 'nr-div-meta is-right' }),
          ]));
        } else {
          rowsWrap.appendChild(el('div', { className: 'nr-div-row is-right-row' }, [
            el('div', { className: 'nr-div-meta is-left' }),
            el('div', { className: 'nr-div-track is-left' }),
            el('div', { className: 'nr-div-track is-right' }, [
              el('span', { className: 'nr-div-bar', style: `width:${pct.toFixed(1)}%;background:${it.color};` }),
            ]),
            el('div', { className: 'nr-div-meta is-right' }, [
              el('span', { className: 'nr-div-val', style: `color:${it.color};`, textContent: it.val }),
              el('span', { className: 'nr-div-lbl', textContent: it.lbl }),
            ]),
          ]));
        }
      });
      v5.appendChild(rowsWrap);
    }

    // VISUAL 6: Beloved 1-on-1 Icon Recipe for 1 Human Brain
    const v6 = document.getElementById('vis06-recipe');
    function drawVis6() {
      if (!v6) return;
      const pal = getPalette();
      v6.innerHTML = '';
      const makeArrow = () => svgWrap('nr-recipe-arrow', `<line x1="2" y1="6" x2="29" y2="6" stroke="${pal.tickBase}" stroke-width="1.2"/><path d="M25 2l5 4-5 4" stroke="${pal.accent}" stroke-width="1.3"/>`, '0 0 34 12');

      v6.appendChild(el('div', { className: 'nr-recipe-head' }, [
        el('span', { textContent: 'To match 1 human brain' }),
        el('span', {}),
        el('span', { textContent: 'You need (late-2026 silicon)' }),
      ]));

      let chipMiniGrid = '';
      for (let r = 0; r < 5; r++) {
        for (let c = 0; c < 6; c++) {
          chipMiniGrid += `<rect x="${4 + c * 5}" y="${6 + r * 5.2}" width="3.6" height="3.6" rx="0.6" fill="${r === 0 && c < 3 ? pal.bio : pal.ai}" opacity="${r === 0 && c < 3 ? 0.95 : 0.65}"/>`;
        }
      }

      const rows = [
        {
          lIcon: `<circle cx="19" cy="18" r="11" stroke="${pal.bio}" stroke-width="1.4" fill="${hexToRgba(pal.bio, 0.1)}"/><path d="M13 18c0-4 3-6 6-6s6 2 6 6c0 3-2 5-3 6h-6c-1-1-3-3-3-6z" stroke="${pal.bio}" stroke-width="1.1"/>`,
          lMain: 'Raw speed', lSub: '10 quadrillion ops/sec',
          rIcon: `<rect x="4" y="11" width="8" height="16" rx="1.5" stroke="${pal.ai}" stroke-width="1.2" fill="${hexToRgba(pal.ai, 0.18)}"/><rect x="15" y="11" width="8" height="16" rx="1.5" stroke="${pal.ai}" stroke-width="1.2" fill="${hexToRgba(pal.ai, 0.18)}"/><rect x="26" y="11" width="6" height="16" rx="1.5" stroke="${pal.ai}" stroke-width="1.2" stroke-dasharray="2 2" fill="${hexToRgba(pal.ai, 0.1)}"/>`,
          rMain: `~${b200Mid.units_exact.toFixed(1)} Blackwell B200 chips`, rSub: 'Tiny chip footprint for raw math', rCol: 'c-ai',
        },
        {
          lIcon: `<circle cx="19" cy="15" r="7.5" stroke="${pal.bio}" stroke-width="1.3" fill="${hexToRgba(pal.bio, 0.14)}"/><path d="M15.5 22.5v3h7v-3M16 28h6" stroke="${pal.bio}" stroke-width="1.2"/>`,
          lMain: 'Wall power', lSub: '20 W (dim bedroom bulb)',
          rIcon: `<path d="M5 13h10l3 3v4l-3 3H5zM18 16h4v4h-4" stroke="${pal.humanity}" stroke-width="1.2" fill="${hexToRgba(pal.humanity, 0.14)}"/><path d="M25 14l5-2M25 18h6M25 22l5 2" stroke="${pal.humanity}" stroke-width="1.2"/>`,
          rMain: `${fmtInt(b200Mid.power_W)} W (${B200.gap_eff_vs_brain_1e16.toFixed(1)}×)`, rSub: 'Two full-power hairdryers nonstop', rCol: 'c-humanity',
        },
        {
          lIcon: `<path d="M6 19c3-5 6-5 9 0s6 5 9 0 6-5 8 0" stroke="${pal.bio}" stroke-width="1.4"/><circle cx="19" cy="19" r="13" stroke="${pal.plotAxis}" stroke-width="0.9"/>`,
          lMain: 'Heat density', lSub: '0.014 W/cm³ (cooled by blood)',
          rIcon: `<rect x="5" y="7" width="28" height="24" rx="3" stroke="${pal.humanity}" stroke-width="1.1" fill="${hexToRgba(pal.humanity, 0.08)}"/><path d="M10 13h18l-18 6h18l-18 6h18" stroke="${pal.humanity}" stroke-width="1.3"/>`,
          rMain: 'Cut heat 4,375×', rSub: 'Chilled liquid plates to survive', rCol: 'c-humanity',
        },
        {
          lIcon: `<circle cx="12" cy="13" r="3" stroke="${pal.bio}" stroke-width="1.2"/><circle cx="26" cy="13" r="3" stroke="${pal.bio}" stroke-width="1.2"/><circle cx="19" cy="26" r="3" stroke="${pal.bio}" stroke-width="1.2"/><path d="M14.5 14.5l9 0M13.5 15.8l4.2 7.5M24.5 15.8l-4.2 7.5" stroke="${pal.bio}" stroke-width="1.1"/>`,
          lMain: 'Live working RAM (86.1 TB)', lSub: '1.4 L cortical synapses',
          rIcon: chipMiniGrid,
          rMain: `${Math.round(st1.hbm3e_b200_180GB_gpus)} B200 chips`, rSub: `vs. 1 flash drive · ${st1.dna_fountain_mg.toFixed(2)} mg DNA (0 W)`, rCol: 'c-ai',
        },
        {
          lIcon: `<path d="M9 9h14a3 3 0 0 1 3 3v17H11a2 2 0 0 1-2-2z" stroke="${pal.bio}" stroke-width="1.2" fill="${hexToRgba(pal.bio, 0.1)}"/><path d="M9 26h17M13 15h9M13 19h7" stroke="${pal.bio}" stroke-width="1.1"/>`,
          lMain: '18-year learning', lSub: `100–500M words · ${TR.human_brain_18yr_MWh.toFixed(2)} MWh`,
          rIcon: `<path d="M21 5L9 21h9l-2 12 13-16h-9z" stroke="${pal.physics}" stroke-width="1.3" fill="${hexToRgba(pal.physics, 0.15)}"/>`,
          rMain: '~500–14,300× open · ~100k× closed', rSub: 'V4-Flash / Llama 3.1 vs. Grok 4 / GPT-4.5 est.', rCol: 'c-physics',
        },
      ];

      rows.forEach((r) => {
        v6.appendChild(el('div', { className: 'nr-recipe-row' }, [
          el('div', { className: 'nr-recipe-side' }, [
            svgWrap('nr-recipe-icon', r.lIcon),
            el('div', { className: 'nr-recipe-txt' }, [
              el('span', { className: 'nr-recipe-main', textContent: r.lMain }),
              el('span', { className: 'nr-recipe-sub', textContent: r.lSub }),
            ]),
          ]),
          makeArrow(),
          el('div', { className: 'nr-recipe-side' }, [
            svgWrap('nr-recipe-icon', r.rIcon),
            el('div', { className: 'nr-recipe-txt' }, [
              el('span', { className: `nr-recipe-main ${r.rCol}`, textContent: r.rMain }),
              el('span', { className: 'nr-recipe-sub', textContent: r.rSub }),
            ]),
          ]),
        ]));
      });
    }

    // VISUAL 7: Two-Clock Timeline (2026 -> 2060, haloed labels painted LAST)
    const v7c = document.getElementById('vis07-clocks');
    function drawVis7() {
      if (!v7c) return;
      const { ctx, w, h } = prepCanvas(v7c);
      const pal = getPalette();
      ctx.clearRect(0, 0, w, h);
      const narrow = w < 480;
      const padL = narrow ? 34 : 50;
      const padR = narrow ? 16 : 24;
      const padT = 30;
      const padB = 34;
      const pw = w - padL - padR;
      const ph = h - padT - padB;
      const yr0 = 2026, yr1 = 2060;
      const xOf = (yr) => padL + ((yr - yr0) / (yr1 - yr0)) * pw;
      const minL = 0, maxL = 4.35;
      const yOf = (val) => padT + (1 - Math.max(0, Math.min(1, (Math.log10(Math.max(1, val)) - minL) / (maxL - minL)))) * ph;

      ctx.fillStyle = hexToRgba(pal.muted, pal.isDay ? 0.08 : 0.06);
      ctx.fillRect(xOf(2031), padT, xOf(2041) - xOf(2031), ph);
      ctx.fillStyle = pal.faint;
      ctx.font = `${narrow ? 9 : 10}px ui-monospace, SFMono-Regular, Menlo, monospace`;
      ctx.textAlign = 'center';
      ctx.fillText('5–15 yr factory lag', (xOf(2031) + xOf(2041)) / 2, padT + ph - 9);

      ctx.beginPath();
      ctx.moveTo(padL, padT + ph);
      ctx.lineTo(w - padR, padT + ph);
      ctx.strokeStyle = pal.rule;
      ctx.lineWidth = 1;
      ctx.stroke();

      (narrow ? [2026, 2036, 2048, 2060] : [2026, 2030, 2040, 2050, 2060]).forEach((yr) => {
        ctx.fillStyle = pal.faint;
        ctx.font = '10.5px ui-monospace, SFMono-Regular, Menlo, monospace';
        ctx.textAlign = yr === 2026 ? 'left' : yr === 2060 ? 'right' : 'center';
        ctx.fillText(String(yr), xOf(yr), h - 10);
      });

      const refLines = [
        { val: 50, label: narrow ? 'Low · 2035–39' : 'Low brain (10¹⁵) · 2035–39', alpha: 0.42, yOff: 13 },
        { val: 500, label: narrow ? 'Mid brain' : 'Mid brain (10¹⁶)', alpha: 0.78, yOff: -6 },
        { val: 5000, label: narrow ? 'High · 2060+' : 'High brain (10¹⁷) · 2060+', alpha: 0.42, yOff: 13 },
      ];
      refLines.forEach((rl) => {
        const yy = yOf(rl.val);
        ctx.beginPath();
        ctx.setLineDash([4, 4]);
        ctx.moveTo(padL, yy);
        ctx.lineTo(w - padR, yy);
        ctx.strokeStyle = hexToRgba(pal.bio, rl.alpha);
        ctx.lineWidth = 1.1;
        ctx.stroke();
        ctx.setLineDash([]);
      });

      const baseV = T.baseline_2026_b200_fp4_eff_TOP_J;
      ctx.beginPath();
      for (let yr = 2026; yr <= 2060; yr += 0.5) {
        const y = yOf(Math.min(15000, baseV * Math.pow(1.40, yr - 2026)));
        if (yr === 2026) ctx.moveTo(xOf(yr), y); else ctx.lineTo(xOf(yr), y);
      }
      for (let yr = 2060; yr >= 2026; yr -= 0.5) {
        ctx.lineTo(xOf(yr), yOf(Math.min(15000, baseV * Math.pow(1.25, yr - 2026))));
      }
      ctx.closePath();
      ctx.fillStyle = hexToRgba(pal.ai, pal.isDay ? 0.16 : 0.18);
      ctx.fill();

      ctx.beginPath();
      for (let yr = 2026; yr <= 2060; yr += 0.5) {
        const y = yOf(Math.min(15000, baseV * Math.pow(1.325, yr - 2026)));
        if (yr === 2026) ctx.moveTo(xOf(yr), y); else ctx.lineTo(xOf(yr), y);
      }
      ctx.strokeStyle = pal.ai;
      ctx.lineWidth = 2;
      ctx.stroke();

      const by = yOf(500);
      const hwLblX = narrow ? xOf(2050) : xOf(2047.5);
      const hwLblY = by + 40;
      ctx.beginPath();
      ctx.moveTo(xOf(2045.5), by + 3);
      ctx.lineTo(xOf(2045.5), hwLblY - 11);
      ctx.strokeStyle = hexToRgba(pal.ai, 0.35);
      ctx.lineWidth = 0.9;
      ctx.stroke();
      ctx.fillStyle = pal.ai;
      ctx.textAlign = 'center';
      ctx.font = `600 ${narrow ? 9.5 : 10.2}px ui-monospace, SFMono-Regular, Menlo, monospace`;
      ctx.fillText(narrow ? '~2042–2050 hw' : '~2042–2050 hardware', hwLblX, hwLblY);

      ctx.beginPath();
      ctx.setLineDash([5, 5]);
      for (let yr = 2026; yr <= 2046; yr += 0.4) {
        const v = yr <= 2030.5
          ? baseV * Math.pow(3.68, yr - 2026)
          : (baseV * Math.pow(3.68, 4.5)) * Math.pow(1.22, yr - 2030.5);
        const y = yOf(Math.min(15000, v));
        if (yr === 2026) ctx.moveTo(xOf(yr), y); else ctx.lineTo(xOf(yr), y);
      }
      ctx.strokeStyle = hexToRgba(pal.physics, 0.8);
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.setLineDash([]);

      const dotX = xOf(2030);
      ctx.beginPath();
      ctx.arc(dotX, by, 4, 0, Math.PI * 2);
      ctx.fillStyle = pal.physics;
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(dotX, by - 6);
      ctx.lineTo(dotX, padT + 22);
      ctx.strokeStyle = hexToRgba(pal.physics, 0.34);
      ctx.lineWidth = 0.9;
      ctx.stroke();
      const lbl30X = narrow ? padL + 4 : padL + 6;
      ctx.fillStyle = pal.physics;
      ctx.textAlign = 'left';
      ctx.font = `600 ${narrow ? 9.4 : 10}px ui-monospace, SFMono-Regular, Menlo, monospace`;
      ctx.fillText('~2030 fast clock', lbl30X, padT + 7);
      ctx.fillStyle = hexToRgba(pal.physics, 0.82);
      ctx.font = `${narrow ? 9 : 9.4}px ui-monospace, SFMono-Regular, Menlo, monospace`;
      ctx.fillText('(1-bit bend)', lbl30X, padT + 19);

      // Reference labels painted LAST with solid bg halos
      refLines.forEach((rl) => {
        const yy = yOf(rl.val);
        ctx.font = `600 ${narrow ? 9.2 : 10}px ui-monospace, SFMono-Regular, Menlo, monospace`;
        const tw = ctx.measureText(rl.label).width;
        ctx.fillStyle = pal.bg;
        ctx.fillRect(w - padR - tw - 5, yy + rl.yOff - 10, tw + 8, 13.5);
        ctx.fillStyle = hexToRgba(pal.bio, Math.min(1, rl.alpha + 0.3));
        ctx.textAlign = 'right';
        ctx.fillText(rl.label, w - padR, yy + rl.yOff);
      });
    }

    // VISUAL 8: 7-Technology Readiness Ladder (5 swimlanes)
    const v8 = document.getElementById('vis08-ladder');
    function drawVis8() {
      if (!v8) return;
      const pal = getPalette();
      v8.innerHTML = '';
      v8.appendChild(el('div', { className: 'nr-vis-eyebrow-row' }, [
        el('span', { textContent: 'Production-Readiness Ladder · Late 2026' }),
        el('span', { textContent: '7 engineering paths' }),
      ]));
      const ladder = el('div', { className: 'nr-v9-ladder' });
      const lanes = [
        { stage: 'Shipping Now', color: pal.bio, techs: [{ name: '1. Lower-precision math & sparse routing', catch: '1-bit wall · 2026–2029' }] },
        { stage: 'Early Deployment', color: pal.ai, techs: [{ name: '2. Optical links on chip edges (CPO)', catch: 'Laser yield ramp · 2026–2038' }, { name: '3. 3D memory stacking & analog CIM', catch: '50–70% conversion tax · 2028–2042' }] },
        { stage: 'Pilot', color: pal.humanity, techs: [{ name: '4. Event-driven / neuromorphic (Loihi 2)', catch: 'Hard for LLMs · through 2040' }, { name: '5. Quartz glass & enzymatic DNA archives', catch: 'Write speed/cost · 2028–2045' }] },
        { stage: 'Lab Research', color: pal.physics, techs: [{ name: '6. Photonic cores & thermal circuits', catch: '4 K cooling loses 300–1,000×' }] },
        { stage: 'Far / No Date', color: pal.muted, techs: [{ name: '7. Sample-efficient continual learning', catch: 'No calendar roadmap yet' }] },
      ];
      lanes.forEach((ln) => {
        ladder.appendChild(el('div', { className: 'nr-v9-lane' }, [
          el('div', { className: 'nr-v9-stage', style: `color:${ln.color};`, textContent: ln.stage }),
          el('div', { className: 'nr-v9-items' }, ln.techs.map((t) =>
            el('div', { className: 'nr-v9-tech' }, [
              el('span', { className: 'nr-v9-name', textContent: t.name }),
              el('span', { className: 'nr-v9-catch', textContent: t.catch }),
            ])
          )),
        ]));
      });
      v8.appendChild(ladder);
    }

    // VISUAL 9: Killer Logarithmic Multiplier Ladder (GB200 NVL72 rack vs Vera Rubin rack!)
    const v9 = document.getElementById('vis09-multiplier');
    function drawVis9() {
      if (!v9) return;
      const pal = getPalette();
      v9.innerHTML = '';
      v9.appendChild(el('div', { className: 'nr-mult-head' }, [
        el('span', { textContent: 'Efficiency Gain vs. GB200 NVL72 Rack (39.29 TW)' }),
        el('span', { textContent: 'All 8.2B minds · Log scale' }),
      ]));
      const gbTW = gb.power_TW; // 39.29 TW (NVL72 rack w/ PUE 1.15)
      const vrTW = vr.power_TW; // 21.24 TW
      const dc2026TW = 0.0625; // IEA 2026 mid estimate (~62.5 GW)
      const rungs = [
        { xGb: gbTW / earthTW, xVr: vrTW / earthTW, lbl: 'Earth’s 3.63 TW grid', sub: '10.8× GB200 · 5.9× Rubin', color: pal.humanity },
        { xGb: gbTW / bioEff.power_TW, xVr: vrTW / bioEff.power_TW, lbl: 'Human-brain efficiency', sub: '164 GW · 4.5% of Earth grid', color: pal.bio },
        { xGb: gbTW / dc2026TW, xVr: vrTW / dc2026TW, lbl: 'All 2026 data centers', sub: '~62.5 GW · 2.6× past biology', color: pal.ai },
        { xGb: gbTW / 0.001, xVr: vrTW / 0.001, lbl: 'ONE 1-GW data center', sub: '164× past bio · 4,248× above floor', color: pal.ai },
        { xGb: (gbTW * 1e12) / landW, xVr: (vrTW * 1e12) / landW, lbl: 'Landauer’s limit (300 K)', sub: `${(landW / 1000).toFixed(1)} kW ≈ 1 Vera Rubin rack`, color: pal.physics },
      ];
      const maxL = Math.log10(rungs[rungs.length - 1].xGb);
      rungs.forEach((r) => {
        const pct = Math.max(4, Math.min(100, (Math.log10(r.xGb) / maxL) * 100));
        const fmtX = (v) => v >= 1e6 ? `${Math.round(v / 1e6)}M×` : v >= 1000 ? `${fmtInt(v)}×` : v >= 100 ? `${Math.round(v)}×` : `${v.toFixed(1)}×`;
        v9.appendChild(el('div', { className: 'nr-mult-row' }, [
          el('div', { className: 'nr-mult-x', style: `color:${r.color};` }, [
            document.createTextNode(fmtX(r.xGb)),
            el('span', { className: 'nr-mult-x-sub', textContent: `${fmtX(r.xVr)} Rubin` }),
          ]),
          el('div', { className: 'nr-mult-track' }, [
            el('span', { className: r.isDot ? 'nr-mult-bar is-dot' : 'nr-mult-bar', style: `width:${pct.toFixed(1)}%;background:${r.color};` }),
          ]),
          el('div', { className: 'nr-mult-desc' }, [
            document.createTextNode(r.lbl),
            el('span', { className: 'nr-mult-desc-sub', textContent: r.sub }),
          ]),
        ]));
      });

      // Side strip: 705.7 ZB global memory silhouettes
      const memRow = el('div', { className: 'nr-v8-mem-row' });
      let miniGrid = '';
      for (let rr = 0; rr < 3; rr++) {
        for (let cc = 0; cc < 6; cc++) {
          miniGrid += `<rect x="${20 + cc * 9.5}" y="${16 + rr * 9.5}" width="7" height="7" rx="1" fill="${pal.ai}" opacity="0.65"/>`;
        }
      }
      [
        { svg: miniGrid, title: 'Live built-in RAM', stat: '3.92 trillion B200s', sub: 'Idling just refreshing charge', color: pal.ai },
        { svg: `<path d="M12 36h26V22h18l10 10v4h8v7H12z" stroke="${pal.humanity}" stroke-width="1.3" fill="${hexToRgba(pal.humanity, 0.1)}"/><circle cx="26" cy="44" r="5" stroke="${pal.humanity}" stroke-width="1.3" fill="${pal.bg}"/><circle cx="62" cy="44" r="5" stroke="${pal.humanity}" stroke-width="1.3" fill="${pal.bg}"/>`, title: 'Lab DNA archive', stat: `${(stH.dna_fountain_mass_kg / 1000).toFixed(2)} metric tons`, sub: `1 pickup truck · ${stH.total_neocortex_mid_ZB.toFixed(1)} ZB`, color: pal.humanity },
        { svg: `<rect x="38" y="13" width="20" height="36" rx="4" stroke="${pal.physics}" stroke-width="1.3" fill="${hexToRgba(pal.physics, 0.08)}"/><rect x="42" y="8" width="12" height="5" rx="1.5" stroke="${pal.physics}" stroke-width="1.2"/><rect x="39" y="21" width="18" height="27" rx="3" fill="${hexToRgba(pal.physics, 0.25)}"/>`, title: 'Dry ssDNA limit', stat: `${stH.dry_ssdna_mass_kg.toFixed(2)} kg · ${stH.dry_ssdna_vol_liters.toFixed(2)} L`, sub: 'Fits inside a 1-L water bottle', color: pal.physics },
      ].forEach((m) => {
        const it = el('div', { className: 'nr-v8-mem-item' });
        it.innerHTML =
          `<svg class="nr-sil-svg" viewBox="0 0 96 58" fill="none" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${m.svg}</svg>` +
          `<div class="nr-map-title">${m.title}</div>` +
          `<div class="nr-map-stat" style="color:${m.color};">${m.stat}</div>` +
          `<div class="nr-map-sub">${m.sub}</div>`;
        memRow.appendChild(it);
      });
      v9.appendChild(memRow);
      v9.appendChild(el('div', {
        className: 'nr-v8-footnote',
        textContent: `Rack note: GB200 NVL72 rack (PUE 1.15) = 240× vs. bio (vs. 187.5× single B200 chip). Quiet solar footnote (7 W/m²): ${gb.solar_farm_pct_sahara}% Sahara (Blackwell) · ${vr.solar_farm_pct_sahara}% (Rubin) · 0.25% (164 GW bio).`,
      }));
    }

    // VISUAL 10: Dual-scale impact (One 1-GW Building vs. All Global DCs + 20 W probes)
    const v10 = document.getElementById('vis10-dual-unlock');
    function drawVis10() {
      if (!v10) return;
      const pal = getPalette();
      v10.innerHTML = '';
      const grid = el('div', { className: 'nr-dual-grid' }, [
        el('div', { className: 'nr-dual-col' }, [
          el('div', { className: 'nr-dual-kicker', style: `color:${pal.bio};`, textContent: 'One 1-GW Building (1 Power Station)' }),
          el('div', { className: 'nr-dual-stat', textContent: '50M minds @ 240×' }),
          el('div', { className: 'nr-dual-sub', textContent: 'Or 50,000 minds running 1,000× faster than flesh — a year of virtual cell biology or battery chemistry in one workday.' }),
          el('div', { className: 'nr-dual-item' }, [
            el('span', { style: `color:${pal.ai};`, textContent: 'At 39,290× (21,240× Rubin)' }),
            document.createTextNode('All 8.2B human-equivalent minds fit inside one building — linking medicine, climate, materials, and math past the 10-bit speech bottleneck.'),
          ]),
        ]),
        el('div', { className: 'nr-dual-col' }, [
          el('div', { className: 'nr-dual-kicker', style: `color:${pal.ai};`, textContent: 'All Global Data Centers (~62.5 GW)' }),
          el('div', { className: 'nr-dual-stat', textContent: '8.2B minds @ 629×' }),
          el('div', { className: 'nr-dual-sub', textContent: '340× past Vera Rubin racks (2.6× past biology). Continuous civilization-scale reasoning inside today’s existing data-center power footprint.' }),
          el('div', { className: 'nr-dual-item' }, [
            el('span', { style: `color:${pal.physics};`, textContent: 'Limits that persist' }),
            document.createTextNode('Rebound demand, real clinical trials & growing seasons, verification, safety, and human judgment over which questions matter.'),
          ]),
        ]),
      ]);
      v10.appendChild(grid);
      v10.appendChild(el('div', { className: 'nr-dual-probe-bar' }, [
        el('span', { className: 'nr-dual-probe-k', textContent: '20 W Autonomous Probes' }),
        document.createTextNode('Past Mars (>20 min radio lag) & deep-ocean craft beyond radio: navigate canyons, track plumes, and recover from faults independently.'),
      ]));
    }

    // APPENDIX A0: IO-guarded Tapering Fiber Pulse (129-153 light-years -> 82 Gbps -> 42.3 min)
    const appFiber = document.getElementById('appendix-fiber-canvas');
    let fPhase = 0;
    const fLoop = appFiber ? observeCanvasLoop(appFiber, (ts, paused) => {
      const { ctx, w, h } = prepCanvas(appFiber);
      const pal = getPalette();
      if (!paused && !REDUCED_MOTION) fPhase = ts * 0.00085;
      ctx.clearRect(0, 0, w, h);

      const narrow = w < 480;
      const midY = h * 0.46;
      const pinX = w * 0.5;
      const leftX = narrow ? 16 : 32;
      const rightX = w - (narrow ? 16 : 32);

      const strands = 7;
      for (let i = 0; i < strands; i++) {
        const y0 = 26 + (i / (strands - 1)) * (h - 86);
        ctx.beginPath();
        for (let s = 0; s <= 56; s++) {
          const u = s / 56;
          const x = leftX + u * (pinX - leftX);
          const ease = u * u * (3 - 2 * u);
          const y = y0 * (1 - ease) + midY * ease;
          if (s === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.strokeStyle = hexToRgba(pal.bio, pal.isDay ? 0.28 : 0.24);
        ctx.lineWidth = 1;
        ctx.stroke();

        const pu = (fPhase * 0.14 + i * 0.14) % 1;
        const pe = pu * pu * (3 - 2 * pu);
        ctx.beginPath();
        ctx.arc(leftX + pu * (pinX - leftX), y0 * (1 - pe) + midY * pe, 2, 0, Math.PI * 2);
        ctx.fillStyle = pal.bio;
        ctx.fill();
      }

      ctx.beginPath();
      ctx.arc(pinX, midY, 5.5, 0, Math.PI * 2);
      ctx.strokeStyle = pal.accent;
      ctx.lineWidth = 1.4;
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(pinX + 6, midY);
      ctx.lineTo(rightX, midY);
      ctx.strokeStyle = hexToRgba(pal.ai, 0.22);
      ctx.lineWidth = 4;
      ctx.stroke();
      ctx.strokeStyle = pal.ai;
      ctx.lineWidth = 1.3;
      ctx.stroke();

      for (let k = 0; k < 6; k++) {
        const u = (fPhase * 0.85 + k / 6) % 1;
        const x = pinX + 10 + u * (rightX - pinX - 18);
        const g = ctx.createLinearGradient(x - 22, midY, x + 3, midY);
        g.addColorStop(0, hexToRgba(pal.ai, 0));
        g.addColorStop(1, pal.ai);
        ctx.beginPath();
        ctx.moveTo(Math.max(pinX + 8, x - 22), midY);
        ctx.lineTo(x + 3, midY);
        ctx.strokeStyle = g;
        ctx.lineWidth = 2.2;
        ctx.lineCap = 'round';
        ctx.stroke();
      }

      ctx.font = `600 ${narrow ? 10 : 11}px ui-monospace, SFMono-Regular, Menlo, monospace`;
      ctx.textAlign = 'left';
      ctx.fillStyle = pal.bio;
      ctx.fillText('129–153 light-years', leftX, h - 22);
      ctx.fillStyle = pal.faint;
      ctx.font = `${narrow ? 9.5 : 10.5}px -apple-system, BlinkMacSystemFont, sans-serif`;
      ctx.fillText('internal brain wiring', leftX, h - 7);

      ctx.textAlign = 'center';
      ctx.fillStyle = pal.textSoft;
      ctx.font = `600 ${narrow ? 9.5 : 10.5}px ui-monospace, SFMono-Regular, Menlo, monospace`;
      ctx.fillText(`${G.conscious_output_Gbps} Gbps output`, pinX, h - 22);
      ctx.fillStyle = pal.faint;
      ctx.font = `${narrow ? 9 : 10}px -apple-system, BlinkMacSystemFont, sans-serif`;
      ctx.fillText('0.0036% of ocean cables', pinX, h - 7);

      ctx.textAlign = 'right';
      ctx.fillStyle = pal.ai;
      ctx.font = `600 ${narrow ? 10 : 11}px ui-monospace, SFMono-Regular, Menlo, monospace`;
      ctx.fillText(`${G.conscious_output_1yr_nict_2025_min.toFixed(1)} min`, rightX, h - 22);
      ctx.fillStyle = pal.faint;
      ctx.font = `${narrow ? 9.5 : 10.5}px -apple-system, BlinkMacSystemFont, sans-serif`;
      ctx.fillText('1 year in 1 glass fiber', rightX, h - 7);
    }) : null;

    function drawAllStatic() {
      drawVis1(); drawVis2(); drawVis3(); drawVis4(); drawVis5();
      drawVis6(); drawVis7(); drawVis8(); drawVis9(); drawVis10();
    }
    drawAllStatic();
    if (fLoop) { fLoop.renderOnce(); fLoop.start(); }
    window.addEventListener('resize', () => { drawAllStatic(); if (fLoop) fLoop.renderOnce(); }, { passive: true });
    themeListeners.push(() => { drawAllStatic(); if (fLoop) fLoop.renderOnce(); });

    const appDet = document.getElementById('appendix-details');
    if (appDet && fLoop) {
      appDet.addEventListener('toggle', () => { if (appDet.open) requestAnimationFrame(() => fLoop.renderOnce()); });
    }
  }

  function initAddendaTables() {
    // A6: 2025-2026 Frontier Models Addendum
    const F = window.FRONTIER_2026;
    if (F) {
      const noteEl = document.getElementById('frontier-disclosure-note');
      if (noteEl && F.meta) noteEl.textContent = F.meta.disclosure_warning;

      const reasonsEl = document.getElementById('frontier-reasons-list');
      if (reasonsEl && Array.isArray(F.why_closed_labs_stopped_disclosing)) {
        reasonsEl.innerHTML = '';
        F.why_closed_labs_stopped_disclosing.forEach((txt) => {
          reasonsEl.appendChild(el('li', { style: 'margin: 6px 0; color: var(--muted); font-size: 14px; line-height: 1.55;', textContent: txt }));
        });
      }

      const tbody = document.querySelector('#frontier-models-table tbody');
      if (tbody && Array.isArray(F.models)) {
        tbody.innerHTML = '';
        const pushRow = (name, params, tok, flops, gwh, mult, status, conf) => {
          tbody.appendChild(el('tr', {}, [
            el('td', { textContent: name }),
            el('td', { className: 'nr-mono', textContent: params }),
            el('td', { className: 'num nr-mono', textContent: tok }),
            el('td', { className: 'num nr-mono', textContent: flops }),
            el('td', { className: 'num nr-mono', textContent: gwh }),
            el('td', { className: 'num nr-mono', textContent: mult }),
            el('td', {}, [el('span', { className: `nr-badge ${badgeClass(conf)}`, textContent: status })]),
          ]));
        };
        F.models.forEach((m) => {
          if (m.pro && m.flash) {
            pushRow('DeepSeek-V4-Pro (Jun 2026)', `${(m.pro.total_params_b / 1000).toFixed(1)}T / ${m.pro.active_params_b}B`, `${m.pro.tokens_t}T`, fmtSci(m.pro.flops_6nd_active, 2), `${m.pro.dc_gwh_band[0].toFixed(2)}–${m.pro.dc_gwh_band[2].toFixed(2)}`, `${fmtInt(m.pro.vs_18yr_brain_band[0])}–${fmtInt(m.pro.vs_18yr_brain_band[2])}×`, '6ND EST.', m.confidence);
            pushRow('DeepSeek-V4-Flash (Jun 2026)', `${m.flash.total_params_b}B / ${m.flash.active_params_b}B`, `${m.flash.tokens_t}T`, fmtSci(m.flash.flops_6nd_active, 2), `${m.flash.dc_gwh_band[0].toFixed(2)}–${m.flash.dc_gwh_band[2].toFixed(2)}`, `${fmtInt(m.flash.vs_18yr_brain_band[0])}–${fmtInt(m.flash.vs_18yr_brain_band[2])}×`, '6ND EST.', m.confidence);
            return;
          }
          const params = m.total_params_b ? (m.active_params_b && m.active_params_b !== m.total_params_b ? `${m.total_params_b >= 1000 ? `${(m.total_params_b / 1000).toFixed(1)}T` : `${m.total_params_b}B`} / ${m.active_params_b}B` : `${m.total_params_b}B dense`) : 'undisclosed';
          const tok = m.tokens_t ? `${m.tokens_t}T` : 'undisclosed';
          const fl = m.flops_range_epoch ? `${fmtSci(m.flops_range_epoch[0], 1)}–${fmtSci(m.flops_range_epoch[1], 1)}` : (m.flops || m.flops_6nd_active) ? fmtSci(m.flops || m.flops_6nd_active, 2) : 'undisclosed';
          let gwh = 'undisclosed', mult = '—', status = 'OFFICIAL';
          if (m.gpu_hours_disclosed) {
            gwh = m.dc_gwh_est_1466w.toFixed(2);
            mult = `${fmtInt(m.vs_18yr_brain_dc)}×`;
            status = 'DISCLOSED';
          } else if (m.dc_gwh_epoch_est) {
            gwh = `${m.dc_gwh_epoch_est.toFixed(1)}`;
            mult = `${fmtInt(m.vs_18yr_brain_dc)}×`;
            status = 'EPOCH EST.';
          } else if (m.dc_gwh_epoch_implied) {
            gwh = `${m.dc_gwh_epoch_implied.toFixed(1)}`;
            mult = `${fmtInt(m.vs_18yr_brain_dc)}×`;
            status = 'EPOCH EST.';
          } else if (m.dc_gwh_combined_range) {
            gwh = `${m.dc_gwh_combined_range[0].toFixed(1)}–${m.dc_gwh_combined_range[1].toFixed(1)}`;
            mult = `${fmtInt(m.vs_18yr_brain_combined_range[0])}–${fmtInt(m.vs_18yr_brain_combined_range[1])}×`;
            status = 'EPOCH EST.';
          } else if (m.dc_gwh_band) {
            gwh = `${m.dc_gwh_band[0].toFixed(2)}–${m.dc_gwh_band[2].toFixed(2)}`;
            mult = `${fmtInt(m.vs_18yr_brain_band[0])}–${fmtInt(m.vs_18yr_brain_band[2])}×`;
            status = m.flops_status && m.flops_status.includes('6nd') ? '6ND EST.' : 'EPOCH EST.';
          } else if (m.id === 'deepseek_v3_2') {
            gwh = 'RL >10% pre';
            status = 'PARTIAL';
          }
          pushRow(`${m.name} (${m.release.split(';')[0]})`, params, tok, fl, gwh, mult, status, m.confidence);
        });
      }
    }

    // A7: Challenged Networking Claims Sensitivity Audit
    const CA = window.CLAIMS_AUDIT_2026;
    if (CA) {
      const c1 = CA.claim_1_synapse_vs_ucie_and_pluggable;
      const c2 = CA.claim_2_nict_fiber_vs_corpus_callosum;
      const sV = document.getElementById('claims-synapse-verdict');
      if (sV && c1) sV.textContent = c1.overall_verdict;
      const fV = document.getElementById('claims-fiber-verdict');
      if (fV && c2) fV.textContent = c2.overall_verdict;

      const sBody = document.querySelector('#claims-synapse-table tbody');
      if (sBody && c1 && c1.ratio_comparison_matrix) {
        const rm = c1.ratio_comparison_matrix;
        sBody.innerHTML = '';
        const fmtR = (v) => Array.isArray(v) ? `${Math.round(v[0])}–${Math.round(v[1])}×` : `${Number(v).toFixed(v >= 100 ? 0 : 1)}×`;
        [
          ['UCIe-A (≤2 mm silicon bridge)', '0.25 pJ/bit', rm.ucie_a_0p25pJ],
          ['UCIe-A measured (Synopsys N3E)', '0.30 pJ/bit', rm.ucie_a_measured_0p30pJ],
          ['UCIe-S (≤25 mm organic pkg)', '0.50 pJ/bit', rm.ucie_s_0p50pJ_article_origin],
          ['1.6T LPO (linear pluggable, 12–16 W)', '7.5–10 pJ/bit', rm.lpo_1p6T_12_to_16W],
          ['1.6T-equiv CPO (5–9 W)', '3.1–5.6 pJ/bit', rm.cpo_1p6T_equiv_5_to_9W],
          ['1.6T DSP pluggable (25 W)', '15.6 pJ/bit', rm.pluggable_1p6T_dsp_25W_15p6pJ],
          ['1.6T DSP pluggable (27.2 W)', '17.0 pJ/bit', rm.pluggable_1p6T_dsp_27p2W_17pJ_article_origin],
          ['1.6T DSP pluggable (30 W)', '18.8 pJ/bit', rm.pluggable_1p6T_dsp_30W_18p75pJ],
        ].forEach(([lbl, eng, o]) => {
          if (!o) return;
          sBody.appendChild(el('tr', {}, [
            el('td', { textContent: lbl }),
            el('td', { className: 'num nr-mono', textContent: eng }),
            el('td', { className: 'num nr-mono', textContent: fmtR(o.vs_bare_vesicle_13p62fJ) }),
            el('td', { className: 'num nr-mono', textContent: fmtR(o.vs_hk_18fJ_mid) }),
            el('td', { className: 'num nr-mono', textContent: fmtR(o.vs_ap_plus_vesicle_26p4fJ_attwell) }),
          ]));
        });
      }

      const fBody = document.querySelector('#claims-fiber-table tbody');
      if (fBody && c2 && Array.isArray(c2.sensitivity_matrix)) {
        fBody.innerHTML = '';
        c2.sensitivity_matrix.forEach((sc) => {
          fBody.appendChild(el('tr', {}, [
            el('td', { textContent: sc.scenario }),
            el('td', { className: 'num nr-mono', textContent: `${sc.cc_agg_Gbps.toFixed(sc.cc_agg_Gbps < 1 ? 3 : 2)} Gbps` }),
            el('td', { className: 'num nr-mono', textContent: fmtSci(sc.cc_bw_dist_bit_m_s, 2) }),
            el('td', { className: 'num nr-mono', textContent: `${(sc.nict_over_cc_from_1p02 / 1e12).toFixed(1)}T×` }),
          ]));
        });
      }
    }
  }

  // ------------------------------------------------------------------------
  // 4. Hero Living Canvas (24-Tick Orbital Instrument Dial)
  //    Multi-pass optical bloom: neural arc (emerald) + silicon tensor grid
  //    (sky) + coherent optical wave (amber/violet), freezes on interaction.
  // ------------------------------------------------------------------------
  function initHeroCanvas() {
    const canvas = document.getElementById('hero-canvas');
    if (!canvas) return;
    let phase = 0.7;
    let pointerAngle = null;
    let hoverActive = false;

    const loop = observeCanvasLoop(canvas, (ts, paused) => {
      const { ctx, w, h } = prepCanvas(canvas);
      const pal = getPalette();
      ctx.clearRect(0, 0, w, h);

      if (!paused && !REDUCED_MOTION) {
        phase = ts * 0.00042;
      }

      const cx = w * 0.52;
      const cy = h * 0.5;
      const R = Math.min(w, h) * 0.41;

      // Subtle concentric polar rings
      [0.54, 0.78, 1.0].forEach((m) => {
        ctx.beginPath();
        ctx.arc(cx, cy, R * m, 0, Math.PI * 2);
        ctx.strokeStyle = pal.plotRing;
        ctx.lineWidth = 1;
        ctx.stroke();
      });

      // 24-tick orbital instrument dial
      const dialTicks = 24;
      const activeFloat = ((pointerAngle != null ? pointerAngle : phase * 1.1) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2);
      const activeIdx = Math.round((activeFloat / (Math.PI * 2)) * dialTicks) % dialTicks;
      for (let i = 0; i < dialTicks; i++) {
        const a = (i / dialTicks) * Math.PI * 2 - Math.PI / 2;
        const isMajor = i % 6 === 0;
        const dist = Math.min(Math.abs(i - activeIdx), dialTicks - Math.abs(i - activeIdx));
        const len = dist === 0 ? 11 : dist === 1 ? 8 : isMajor ? 7 : 4.5;
        const r0 = R + 5;
        const r1 = r0 + len;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
        ctx.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
        ctx.strokeStyle = dist === 0
          ? pal.accent
          : dist <= 2
            ? hexToRgba(pal.bio, 0.55)
            : pal.tickBase;
        ctx.lineWidth = dist === 0 ? 1.6 : 1;
        ctx.stroke();
      }

      // Subtle silicon orthogonal lattice inside inner circle
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, R * 0.75, 0, Math.PI * 2);
      ctx.clip();
      const step = Math.max(16, R * 0.22);
      ctx.strokeStyle = hexToRgba(pal.ai, pal.isDay ? 0.14 : 0.11);
      ctx.lineWidth = 0.8;
      for (let gx = -R; gx <= R; gx += step) {
        ctx.beginPath();
        ctx.moveTo(cx + gx, cy - R);
        ctx.lineTo(cx + gx, cy + R);
        ctx.stroke();
      }
      for (let gy = -R; gy <= R; gy += step) {
        ctx.beginPath();
        ctx.moveTo(cx - R, cy + gy);
        ctx.lineTo(cx + R, cy + gy);
        ctx.stroke();
      }

      // Highlight sweeping tensor nodes along subtle wave
      for (let gx = -R; gx <= R; gx += step) {
        for (let gy = -R; gy <= R; gy += step) {
          const d = Math.hypot(gx, gy);
          if (d > R * 0.72) continue;
          const pulse = 0.5 + 0.5 * Math.sin(phase * 3.4 - d * 0.045 + gx * 0.02);
          if (pulse > 0.76) {
            ctx.beginPath();
            ctx.arc(cx + gx, cy + gy, 1.8 + (pulse - 0.76) * 4, 0, Math.PI * 2);
            ctx.fillStyle = hexToRgba(pal.ai, pal.isDay ? 0.55 : 0.65);
            ctx.fill();
          }
        }
      }
      ctx.restore();

      // Optical wave packet (sky-cyan + physics violet faint harmonic)
      const drawWave = (color, amp, freq, spd, lw, alpha) => {
        ctx.beginPath();
        const span = R * 1.95;
        for (let i = 0; i <= 140; i++) {
          const u = i / 140;
          const x = cx - span * 0.5 + u * span;
          const env = Math.sin(u * Math.PI);
          const y = cy + Math.sin(u * Math.PI * freq - phase * spd) * amp * env * env;
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.strokeStyle = hexToRgba(color, alpha);
        ctx.lineWidth = lw;
        ctx.lineCap = 'round';
        ctx.stroke();
      };
      drawWave(pal.physics, R * 0.16, 10, 4.2, 2.2, pal.isDay ? 0.28 : 0.22);
      drawWave(pal.physics, R * 0.16, 10, 4.2, 1.0, pal.isDay ? 0.72 : 0.62);
      drawWave(pal.ai, R * 0.31, 6, 2.6, 5, pal.isDay ? 0.12 : 0.14);
      drawWave(pal.ai, R * 0.31, 6, 2.6, 1.4, pal.isDay ? 0.85 : 0.88);

      // Multi-pass optical-bloom Lissajous/neural attractor orbit (emerald)
      const pts = [];
      const N = 260;
      for (let i = 0; i < N; i++) {
        const t = phase * 0.8 + (i / N) * Math.PI * 2;
        const x = cx + Math.sin(t * 2 + 0.4) * Math.cos(t * 0.5 + phase * 0.2) * R * 0.82;
        const y = cy + Math.sin(t * 3 + phase * 0.35) * R * 0.62;
        pts.push([x, y]);
      }

      // Outer ghost trail
      ctx.beginPath();
      pts.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
      ctx.strokeStyle = hexToRgba(pal.bio, pal.isDay ? 0.2 : 0.16);
      ctx.lineWidth = 4.5;
      ctx.lineJoin = 'round';
      ctx.stroke();

      // Crisp inner filament
      ctx.beginPath();
      pts.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
      ctx.strokeStyle = hexToRgba(pal.bio, pal.isDay ? 0.76 : 0.65);
      ctx.lineWidth = 1.2;
      ctx.stroke();

      // Glowing comet head along neural arc
      const head = Math.floor(((phase * 0.45) % 1) * N);
      const tailLen = 36;
      for (let k = 0; k < tailLen; k++) {
        const i0 = (head - k - 1 + N) % N;
        const i1 = (head - k + N) % N;
        const f = 1 - k / tailLen;
        ctx.beginPath();
        ctx.moveTo(pts[i0][0], pts[i0][1]);
        ctx.lineTo(pts[i1][0], pts[i1][1]);
        ctx.strokeStyle = hexToRgba(pal.bio, f * f * (pal.isDay ? 0.92 : 0.95));
        ctx.lineWidth = 1.4 + f * 2.2;
        ctx.lineCap = 'round';
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.arc(pts[head][0], pts[head][1], 5.5, 0, Math.PI * 2);
      ctx.fillStyle = hexToRgba(pal.bio, pal.isDay ? 0.22 : 0.28);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(pts[head][0], pts[head][1], 2.2, 0, Math.PI * 2);
      ctx.fillStyle = pal.isDay ? pal.bio : '#d1fae5';
      ctx.fill();

      // Subtle warm amber orbital beacon (8.2B collective horizon)
      const ba = phase * 0.65 - 0.8;
      const bx = cx + Math.cos(ba) * R * 0.98;
      const by = cy + Math.sin(ba) * R * 0.98;
      ctx.beginPath();
      ctx.arc(bx, by, 4.8, 0, Math.PI * 2);
      ctx.fillStyle = hexToRgba(pal.humanity, 0.24);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(bx, by, 2.0, 0, Math.PI * 2);
      ctx.fillStyle = pal.humanity;
      ctx.fill();

      // Quiet center axis hairlines
      ctx.strokeStyle = pal.plotAxis;
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(cx - R - 20, cy);
      ctx.lineTo(cx + R + 20, cy);
      ctx.moveTo(cx, cy - R - 18);
      ctx.lineTo(cx, cy + R + 18);
      ctx.stroke();

      // Pause halo indicator is omitted per design rule (no overlay tooltips/bars)
      if (hoverActive && pointerAngle != null) {
        const px = cx + Math.cos(pointerAngle - Math.PI / 2) * (R + 10);
        const py = cy + Math.sin(pointerAngle - Math.PI / 2) * (R + 10);
        ctx.beginPath();
        ctx.arc(px, py, 2.4, 0, Math.PI * 2);
        ctx.fillStyle = pal.accent;
        ctx.fill();
      }
    });

    canvas.addEventListener('pointerenter', () => {
      hoverActive = true;
      loop.setPaused(true);
      loop.renderOnce();
    });
    canvas.addEventListener('pointermove', (e) => {
      const r = canvas.getBoundingClientRect();
      pointerAngle = Math.atan2(e.clientY - (r.top + r.height * 0.5), e.clientX - (r.left + r.width * 0.52)) + Math.PI / 2;
      loop.renderOnce();
    });
    canvas.addEventListener('pointerleave', () => {
      hoverActive = false;
      pointerAngle = null;
      loop.setPaused(false);
    });
    window.addEventListener('resize', () => loop.renderOnce(), { passive: true });
    themeListeners.push(() => loop.renderOnce());
    loop.renderOnce();
    loop.start();
  }

  // ------------------------------------------------------------------------
  // 5. Interactive Landauer Log-Scale Explorer + Thermal Noise Canvas
  // ------------------------------------------------------------------------
  function initLandauerExplorer() {
    const P = D.physical_constants_and_limits;
    const dnaReg = D.dna_replication_atp_regimes.regimes_at_50kJ_mol_dG_ATP[1]; // 35x Landauer @ 310K
    const brainMid = D.single_human_vs_2026.compute_tiers.mid;
    const b200Fp4 = D.chip_compute_matrix_2026.find((c) => c.name.startsWith('B200 SXM (FP4'));
    const h100Bf16 = D.chip_compute_matrix_2026.find((c) => c.name.startsWith('H100 SXM5 (BF16'));

    const stops = [
      {
        short: "Nature's Floor",
        multLabel: '1.0×',
        mult: 1.0,
        energyJ: P.Landauer_300K_J_bit,
        opsW: P.Landauer_300K_ops_s_W,
        two0W: `${fmtSci(P.Landauer_300K_ops_s_W * 20, 2)} op/s`,
        conf: 'derived-exact',
        colorKey: 'physics',
        desc: "Nature's minimum energy fee at room temperature (27 °C): irreversibly erase one bit for less heat than this and you break the Second Law of Thermodynamics.",
      },
      {
        short: 'Cell Coin',
        multLabel: `${Math.round(P.ATP_x_Landauer_310K)}×`,
        mult: P.ATP_x_Landauer_310K,
        energyJ: P.ATP_50kJ_mol_J,
        opsW: 1 / P.ATP_50kJ_mol_J,
        two0W: `${fmtSci(20 / P.ATP_50kJ_mol_J, 2)} ATP/s`,
        conf: 'peer-reviewed',
        colorKey: 'bio',
        desc: 'One cellular energy coin (ATP) at body temperature (37 °C). Evolution parked it just high enough above molecular jiggling that random bumps rarely trigger accidental flips.',
      },
      {
        short: 'DNA Copy',
        multLabel: `${Math.round(dnaReg.multiple_of_Landauer_310K)}×`,
        mult: dnaReg.multiple_of_Landauer_310K,
        energyJ: dnaReg.aJ_per_bit * 1e-18,
        opsW: 1 / (dnaReg.aJ_per_bit * 1e-18),
        two0W: `${fmtSci(20 / (dnaReg.aJ_per_bit * 1e-18), 2)} b/s`,
        conf: 'peer-reviewed',
        colorKey: 'bio',
        desc: 'Copying DNA inside a living cell (bond + proofreading share; ~1 error per 1–100 billion letters). Building fresh DNA letters from sugar costs more (~699×).',
      },
      {
        short: 'Fiber Light',
        multLabel: `${Math.round(P.photon_1550nm_x_Landauer_300K)}×`,
        mult: P.photon_1550nm_x_Landauer_300K,
        energyJ: P.photon_1550nm_J,
        opsW: 1 / P.photon_1550nm_J,
        two0W: `${fmtSci(20 / P.photon_1550nm_J, 2)} ph/s`,
        conf: 'derived-exact',
        colorKey: 'physics',
        desc: 'One packet of laser light inside glass internet fiber (1550 nm photon). Totally separate from biology, human engineers converged on the same 28×–45× safety cushion.',
      },
      {
        short: 'Human Brain',
        multLabel: fmtMult(brainMid.x_Landauer_300K),
        mult: brainMid.x_Landauer_300K,
        energyJ: brainMid.fJ_per_op * 1e-15,
        opsW: 1 / (brainMid.fJ_per_op * 1e-15),
        two0W: `${fmtSci(brainMid.ops_s, 1)} op/s`,
        conf: 'third-party-est',
        colorKey: 'bio',
        desc: 'Mid-range human brain (20 W). Roughly 25,000× above raw cell chemistry because moving ions across cells, wiring across millimeters, and staying alive all burn energy.',
      },
      {
        short: 'B200 AI Chip',
        multLabel: fmtMult(b200Fp4.eff_x_Landauer_300K),
        mult: b200Fp4.eff_x_Landauer_300K,
        energyJ: b200Fp4.eff_fJ_per_op * 1e-15,
        opsW: b200Fp4.eff_TOP_per_J * 1e12,
        two0W: `${fmtSci(b200Fp4.eff_TOP_per_J * 1e12 * 20, 2)} op/s`,
        conf: 'official',
        colorKey: 'ai',
        desc: "Flagship 2026 NVIDIA B200 chip running low-precision real-world AI workloads. Burns 187.5× more energy per step than a mid-range brain — and 131 million× above nature's floor.",
      },
      {
        short: 'H100 AI Chip',
        multLabel: fmtMult(h100Bf16.eff_x_Landauer_300K),
        mult: h100Bf16.eff_x_Landauer_300K,
        energyJ: h100Bf16.eff_fJ_per_op * 1e-15,
        opsW: h100Bf16.eff_TOP_per_J * 1e12,
        two0W: `${fmtSci(h100Bf16.eff_TOP_per_J * 1e12 * 20, 2)} op/s`,
        conf: 'official',
        colorKey: 'ai',
        desc: '2022 workhorse H100 chip (16-bit precision). Jumping from H100 to B200 gave a 6.37× gain in ~2.5 years — mostly from rounding numbers down, a one-time bonus.',
      },
    ];

    const slider = document.getElementById('landauer-slider');
    const stopsGrid = document.getElementById('landauer-stops');
    const stopBtns = [];
    stops.forEach((s, i) => {
      const btn = el('button', {
        type: 'button',
        className: 'nr-stop-btn',
        'aria-pressed': i === 0 ? 'true' : 'false',
        onClick: () => selectStop(i),
      }, [
        el('span', { className: 'nr-stop-mult', textContent: s.multLabel }),
        el('span', { className: 'nr-stop-name', textContent: s.short }),
      ]);
      stopsGrid.appendChild(btn);
      stopBtns.push(btn);
    });

    let activeIdx = 0;
    let displayLog = 0;
    let targetLog = 0;
    const canvas = document.getElementById('landauer-canvas');
    const particles = Array.from({ length: 42 }, (_, i) => ({
      x: (i / 42),
      y: Math.random(),
      phase: Math.random() * Math.PI * 2,
      speed: 0.7 + Math.random() * 0.9,
    }));

    function selectStop(idx) {
      activeIdx = Math.max(0, Math.min(stops.length - 1, idx));
      const s = stops[activeIdx];
      slider.value = String(activeIdx);
      slider.style.setProperty('--pct', `${(activeIdx / (stops.length - 1)) * 100}%`);
      const pal = getPalette();
      const c = pal[s.colorKey];

      stopBtns.forEach((b, i) => {
        b.setAttribute('aria-pressed', i === activeIdx ? 'true' : 'false');
        b.style.setProperty('--stop-color', pal[stops[i].colorKey]);
      });

      document.getElementById('landauer-mult').textContent = s.multLabel;
      document.getElementById('landauer-mult').style.color = c;
      document.getElementById('landauer-energy').textContent = fmtEnergyJ(s.energyJ);
      document.getElementById('landauer-ops-w').textContent = fmtSci(s.opsW, 2);
      document.getElementById('landauer-20w').textContent = s.two0W;
      document.getElementById('landauer-desc').textContent = s.desc;
      const badge = document.getElementById('landauer-badge');
      badge.className = `nr-badge ${badgeClass(s.conf)}`;
      badge.textContent = badgeText(s.conf);

      targetLog = Math.log10(Math.max(1, s.mult));
      if (REDUCED_MOTION) displayLog = targetLog;
      loop.renderOnce();
    }

    const loop = observeCanvasLoop(canvas, (ts, paused) => {
      const { ctx, w, h } = prepCanvas(canvas);
      const pal = getPalette();
      const s = stops[activeIdx];
      const accent = pal[s.colorKey];

      if (!REDUCED_MOTION && !paused) {
        displayLog += (targetLog - displayLog) * 0.14;
      } else {
        displayLog = targetLog;
      }

      ctx.clearRect(0, 0, w, h);
      const t = ts * 0.001;
      const padL = 36, padR = 16, padT = 18, padB = 30;
      const pw = w - padL - padR;
      const ph = h - padT - padB;
      const floorY = padT + ph * 0.78;

      // Double-well potential curve representing 1 bit resetting to 0 (Landauer erasure)
      const normHeight = Math.min(1, 0.14 + (displayLog / 9.1) * 0.72);
      const barrierTop = floorY - ph * normHeight * 0.85;

      // Log decade baseline gridlines
      ctx.strokeStyle = pal.plotAxis;
      ctx.lineWidth = 0.8;
      [0, 3, 6, 9].forEach((dec) => {
        const yy = floorY - (dec / 9.1) * (ph * 0.78);
        ctx.beginPath();
        ctx.moveTo(padL, yy);
        ctx.lineTo(w - padR, yy);
        ctx.stroke();
        ctx.fillStyle = pal.faint;
        ctx.font = '10px ui-monospace, SFMono-Regular, Menlo, monospace';
        ctx.textAlign = 'right';
        ctx.fillText(`10${dec === 0 ? '⁰' : dec === 3 ? '³' : dec === 6 ? '⁶' : '⁹'}`, padL - 6, yy + 3);
      });

      // Thermal kT noise floor band (constant jitter)
      const bandGrad = ctx.createLinearGradient(0, floorY - 18, 0, floorY + 24);
      bandGrad.addColorStop(0, hexToRgba(pal.physics, 0.0));
      bandGrad.addColorStop(0.5, hexToRgba(pal.physics, pal.isDay ? 0.16 : 0.22));
      bandGrad.addColorStop(1, hexToRgba(pal.physics, 0.04));
      ctx.fillStyle = bandGrad;
      ctx.fillRect(padL, floorY - 18, pw, 42);

      // Jittering Brownian particles at kT thermal floor
      particles.forEach((p, idx) => {
        const px = padL + ((p.x + (paused || REDUCED_MOTION ? 0 : Math.sin(t * p.speed + p.phase) * 0.012) + 1) % 1) * pw;
        const py = floorY - Math.abs(Math.sin(t * p.speed * 2.1 + p.phase)) * 16 + 2;
        ctx.beginPath();
        ctx.arc(px, py, idx % 5 === 0 ? 1.8 : 1.1, 0, Math.PI * 2);
        ctx.fillStyle = hexToRgba(pal.physics, pal.isDay ? 0.55 : 0.6);
        ctx.fill();
      });

      // Double-well curve scaled by selected energy stop
      ctx.beginPath();
      for (let i = 0; i <= 120; i++) {
        const u = (i / 120) * 2 - 1; // -1..1
        const x = padL + (i / 120) * pw;
        // Double well: lowest at u=±0.58, barrier at u=0, rising walls at edges
        const well = Math.pow(u * u - 0.36, 2) * 3.1;
        const y = floorY - Math.min(1.05, well) * (floorY - barrierTop);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = hexToRgba(accent, 0.28);
      ctx.lineWidth = 4;
      ctx.stroke();
      ctx.strokeStyle = accent;
      ctx.lineWidth = 1.6;
      ctx.stroke();

      // Vertical bar indicating barrier height above thermal floor
      const midX = padL + pw * 0.5;
      ctx.beginPath();
      ctx.setLineDash([3, 3]);
      ctx.moveTo(midX, floorY);
      ctx.lineTo(midX, barrierTop + (floorY - barrierTop) * 0.6);
      ctx.strokeStyle = hexToRgba(accent, 0.72);
      ctx.lineWidth = 1.1;
      ctx.stroke();
      ctx.setLineDash([]);

      // Moving bit-state ball sitting calmly in well (high barrier) or trembling near crest (1x Landauer)
      const jitter = Math.max(0.4, 7.5 - displayLog * 1.1);
      const ballX = midX + pw * 0.28 + (paused || REDUCED_MOTION ? 0 : Math.sin(t * 5.2) * jitter * 0.45);
      const ballY = floorY - 4 - Math.abs(Math.cos(t * 4.7)) * jitter * 0.55;
      ctx.beginPath();
      ctx.arc(ballX, ballY, 8, 0, Math.PI * 2);
      ctx.fillStyle = hexToRgba(accent, 0.22);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(ballX, ballY, 3.2, 0, Math.PI * 2);
      ctx.fillStyle = accent;
      ctx.fill();

      // Clean minimal axis labels
      ctx.fillStyle = pal.faint;
      ctx.font = '10.5px ui-monospace, SFMono-Regular, Menlo, monospace';
      ctx.textAlign = 'left';
      ctx.fillText('kT thermal noise floor', padL + 4, h - 9);
      ctx.textAlign = 'right';
      ctx.fillStyle = accent;
      ctx.fillText(`${s.short} · ${s.multLabel}`, w - padR, padT - 4);
    });

    slider.addEventListener('input', () => selectStop(parseInt(slider.value, 10)));
    canvas.addEventListener('pointerenter', () => loop.setPaused(true));
    canvas.addEventListener('pointerleave', () => loop.setPaused(false));
    window.addEventListener('resize', () => loop.renderOnce(), { passive: true });
    themeListeners.push(() => selectStop(activeIdx));
    selectStop(0);
    loop.start();
  }

  // Shared synchronized state across Section 03 (Side-by-Side + Exp A + Exp B) & Sec 02 table
  let sharedBand = 'mid';
  let sharedPop = '8.2';
  let renderHumanFn = () => {};

  // ------------------------------------------------------------------------
  // 6. Single-Human Comparator (Proportional SVGs + Storage Strip + Table)
  // ------------------------------------------------------------------------
  function initHumanComparator() {
    const S = D.single_human_vs_2026;
    const O = D.single_human_oracles;
    const bandKeyMap = { low: 'low_1e15', mid: 'mid_1e16', high: 'high_1e17' };

    let tech = 'b200';

    function render() {
      const band = sharedBand;
      const tier = S.compute_tiers[band];
      const eq = S.silicon_equivalence_2026[bandKeyMap[band]];
      const pal = getPalette();

      let techLabel, techPowerW, techUnits, techColor, techNote;
      if (tech === 'b200') {
        techLabel = 'B200 SXM (FP4)';
        techPowerW = eq.b200_fp4_sys.power_W;
        techUnits = `${eq.b200_fp4_sys.units_exact.toFixed(eq.b200_fp4_sys.units_exact < 1 ? 2 : 1)} GPUs`;
        techColor = pal.ai;
        techNote = `${eq.b200_fp4_sys.units_exact.toFixed(2)} B200 GPUs (MFU 40%, 1.35× sys) vs. 1 human skull (20 W, 1.4 L). Die heat flux is 62.5 W/cm³ vs. 0.014 W/cm³—4,375× hotter!`;
      } else if (tech === 'rubin') {
        techLabel = 'Vera Rubin NVL72 (Train)';
        techPowerW = eq.vera_rubin_nvl72_train_rack.power_W;
        techUnits = `${(eq.vera_rubin_nvl72_train_rack.units_exact * 72).toFixed(2)} R100 GPUs`;
        techColor = pal.ai;
        techNote = `${(eq.vera_rubin_nvl72_train_rack.units_exact * 100).toFixed(2)}% of a 227 kW Vera Rubin NVL72 rack (PUE 1.15). Still ${(techPowerW / 20).toFixed(1)}× hungrier than 20 W biology.`;
      } else if (tech === 'bio') {
        techLabel = 'Bio-Efficient Target (500 TOP/J)';
        techPowerW = O.bio_efficient_500_TOP_J[`${bandKeyMap[band]}_W`];
        techUnits = 'Target silicon';
        techColor = pal.bio;
        techNote = `At 500 TOP/J, matching ${fmtSci(tier.ops_s, 1)} OP/s takes ${fmtPowerW(techPowerW)}. Exactly 20 W at the mid-range 10¹⁶ OP/s anchor.`;
      } else {
        techLabel = 'Landauer 300 K Floor';
        techPowerW = O.landauer_300K[`${bandKeyMap[band]}_uW`] * 1e-6;
        techUnits = 'AAA battery · ~6 yr';
        techColor = pal.physics;
        const yrs = (1.5 / techPowerW) / 8760;
        techNote = `One 1.5 Wh AAA alkaline battery powers ${fmtSci(tier.ops_s, 1)} OP/s continuously for ${yrs >= 1 ? `${yrs.toFixed(2)} years` : `${(yrs * 12).toFixed(1)} months`} (${fmtPowerW(techPowerW)}).`;
      }

      document.getElementById('h-power-metric').textContent = `${fmtPowerW(techPowerW)} vs 20 W`;
      document.getElementById('h-compute-caption').textContent = techNote;

      // SVG 1: Skull vs Hardware power bars (dedicated label column, bar area x=136..372, value col x=456)
      const svgC = document.getElementById('svg-human-compute');
      svgC.innerHTML = '';
      const minLog = -6; // 1 uW
      const maxLog = 5;  // 100 kW
      const barX = 136;
      const barMaxW = 236;
      const toW = (watts) => {
        const l = Math.max(minLog, Math.min(maxLog, Math.log10(Math.max(1e-6, watts))));
        return Math.max(3, ((l - minLog) / (maxLog - minLog)) * barMaxW);
      };

      // Grid hairlines
      [[-6, '1µW'], [-3, '1mW'], [0, '1W'], [3, '1kW'], [5, '100kW']].forEach(([p, lbl]) => {
        const x = barX + ((p - minLog) / (maxLog - minLog)) * barMaxW;
        svgC.appendChild(svgEl('line', { x1: x, y1: 18, x2: x, y2: 128, stroke: pal.plotAxis, 'stroke-width': 1 }));
        const t = svgEl('text', { x, y: 146, fill: pal.faint, 'font-size': 9.5, 'text-anchor': 'middle', 'font-family': 'ui-monospace, SFMono-Regular, Menlo, monospace' });
        t.textContent = lbl;
        svgC.appendChild(t);
      });

      // Row A: Human Brain silhouette + bar
      svgC.appendChild(svgEl('circle', { cx: 24, cy: 48, r: 14, fill: hexToRgba(pal.bio, 0.14), stroke: pal.bio, 'stroke-width': 1.4 }));
      svgC.appendChild(svgEl('path', { d: 'M17 48c0-5 4-8 7-8s7 3 7 8c0 4-3 6-4 8h-6c-1-2-4-4-4-8z', fill: 'none', stroke: pal.bio, 'stroke-width': 1.1 }));
      const lblA = svgEl('text', { x: 46, y: 45, fill: pal.textSoft, 'font-size': 11, 'font-weight': 600, 'font-family': 'ui-monospace, SFMono-Regular, Menlo, monospace' });
      lblA.textContent = '1 Brain';
      svgC.appendChild(lblA);
      const subA = svgEl('text', { x: 46, y: 59, fill: pal.faint, 'font-size': 9.5, 'font-family': 'ui-monospace, SFMono-Regular, Menlo, monospace' });
      subA.textContent = '20 W · 1.4 L';
      svgC.appendChild(subA);
      svgC.appendChild(svgEl('rect', { x: barX, y: 39, width: toW(20), height: 18, rx: 3, fill: hexToRgba(pal.bio, 0.85) }));

      // Row B: Selected Target icon + bar
      svgC.appendChild(svgEl('rect', { x: 11, y: 84, width: 26, height: 26, rx: 4, fill: hexToRgba(techColor, 0.14), stroke: techColor, 'stroke-width': 1.4 }));
      for (let r = 0; r < 2; r++) {
        for (let c = 0; c < 2; c++) {
          svgC.appendChild(svgEl('rect', { x: 16 + c * 9, y: 89 + r * 9, width: 6, height: 6, rx: 1, fill: techColor, opacity: 0.78 }));
        }
      }
      const lblB = svgEl('text', { x: 46, y: 94, fill: pal.textSoft, 'font-size': 11, 'font-weight': 600, 'font-family': 'ui-monospace, SFMono-Regular, Menlo, monospace' });
      lblB.textContent = tech === 'b200' ? 'B200 FP4' : tech === 'rubin' ? 'Rubin' : tech === 'bio' ? 'Bio-Eff' : 'Landauer';
      svgC.appendChild(lblB);
      const subB = svgEl('text', { x: 46, y: 108, fill: pal.faint, 'font-size': 9.2, 'font-family': 'ui-monospace, SFMono-Regular, Menlo, monospace' });
      subB.textContent = techUnits.length > 14 ? techUnits.replace(' target', '') : techUnits;
      svgC.appendChild(subB);
      svgC.appendChild(svgEl('rect', { x: barX, y: 88, width: toW(techPowerW), height: 18, rx: 3, fill: hexToRgba(techColor, 0.88) }));

      // Dedicated right-aligned value column — zero collision at ANY scale
      const ratioTxt = svgEl('text', { x: 454, y: 52, fill: pal.bio, 'font-size': 10.5, 'font-weight': 700, 'text-anchor': 'end', 'font-family': 'ui-monospace, SFMono-Regular, Menlo, monospace' });
      ratioTxt.textContent = '20.0 W';
      svgC.appendChild(ratioTxt);
      const ratioTxt2 = svgEl('text', { x: 454, y: 101, fill: techColor, 'font-size': 10.5, 'font-weight': 700, 'text-anchor': 'end', 'font-family': 'ui-monospace, SFMono-Regular, Menlo, monospace' });
      ratioTxt2.textContent = fmtPowerW(techPowerW);
      svgC.appendChild(ratioTxt2);

      // SVG 2: HBM Memory Wall Shock (Compute GPUs vs Memory-bound GPUs)
      const st = S.storage_equivalence.for_86p1_TB;
      const computeGpus = eq.b200_fp4_sys.units_exact;
      const memB200 = st.hbm3e_b200_180GB_gpus;
      const memRubin = st.hbm4_rubin_288GB_gpus;
      const shockRatio = memB200 / computeGpus;

      document.getElementById('h-mem-metric').textContent = `${Math.round(memB200)} B200s (${Math.round(shockRatio)}×)`;
      document.getElementById('h-mem-caption').textContent =
        `To match ${fmtSci(tier.ops_s, 1)} OP/s takes only ${computeGpus.toFixed(computeGpus < 1 ? 2 : 1)} B200s—but keeping 1 neocortex's ${S.storage_equivalence.basis_neocortex_mid_TB.toFixed(1)} TB synaptic weights resident in HBM takes ${Math.round(memB200)} B200s (or ${Math.round(memRubin)} Vera Rubin GPUs).`;

      const svgM = document.getElementById('svg-human-memory');
      svgM.innerHTML = '';
      // Draw mini dot matrix (each dot = 4 B200 GPUs -> 120 dots ≈ 480 GPUs)
      const totalDots = Math.round(memB200 / 4); // 120 dots
      const cols = 20;
      const compDots = Math.max(1, Math.round(computeGpus / 4));
      const mLbl = svgEl('text', { x: 4, y: 16, fill: pal.faint, 'font-size': 9.8, 'font-family': 'ui-monospace, SFMono-Regular, Menlo, monospace' });
      mLbl.textContent = `Each dot = 4 B200 GPUs · ${Math.round(memB200)} total for HBM3e vs. ${computeGpus.toFixed(1)} for compute`;
      svgM.appendChild(mLbl);

      for (let i = 0; i < totalDots; i++) {
        const cx = 12 + (i % cols) * 19.5;
        const cy = 36 + Math.floor(i / cols) * 18;
        const isComp = i < compDots;
        svgM.appendChild(svgEl('rect', {
          x: cx - 5,
          y: cy - 5,
          width: 10,
          height: 10,
          rx: 2,
          fill: isComp ? pal.bio : hexToRgba(pal.ai, pal.isDay ? 0.65 : 0.72),
          stroke: isComp ? pal.bio : 'none',
          'stroke-width': isComp ? 1.2 : 0,
        }));
      }
      const mFoot = svgEl('text', { x: 4, y: 148, fill: pal.muted, 'font-size': 10, 'font-family': 'ui-monospace, SFMono-Regular, Menlo, monospace' });
      mFoot.textContent = `Highlighted green: compute (${computeGpus.toFixed(1)})  ·  Blue: HBM4 Rubin alt = ${Math.round(memRubin)} GPUs`;
      svgM.appendChild(mFoot);

      // Storage Shrink Strip (5 materials holding 86.1 TB)
      const strip = document.getElementById('human-storage-strip');
      strip.innerHTML = '';
      const storageItems = [
        { name: 'HBM3e (B200)', val: `${Math.round(st.hbm3e_b200_180GB_gpus)} GPUs`, pct: 100, color: pal.ai, note: `${Math.round(st.hbm3e_36GB_cubes).toLocaleString()} cubes · volatile` },
        { name: 'Project Silica', val: `${st.silica_fused_4p84TB_plates.toFixed(1)} plates`, pct: 68, color: pal.ai, note: `${st.silica_fused_vol_cm3.toFixed(0)} cm³ · >10,000 yr` },
        { name: '122 TB SSD', val: `${st.u2_122TB_ssds.toFixed(2)}× drive`, pct: 46, color: pal.ai, note: `Fits inside 1 pocket drive` },
        { name: 'BiCS8 NAND', val: `${st.bare_bics8_nand_cm3.toFixed(2)} cm³`, pct: 28, color: pal.bio, note: `Bare die · sugar-cube scale` },
        { name: 'DNA Fountain', val: `${st.dna_fountain_mg.toFixed(2)} mg`, pct: 11, color: pal.physics, note: `Dry ssDNA: ${st.dry_ssdna_ng.toFixed(0)} ng` },
      ];
      storageItems.forEach((it) => {
        strip.appendChild(
          el('div', { className: 'nr-storage-item' }, [
            el('div', { className: 'nr-storage-name', textContent: it.name }),
            el('div', { className: 'nr-storage-bar-bg' }, [
              el('div', { className: 'nr-storage-bar-fill', style: `width:${it.pct}%;background:${it.color};` }),
            ]),
            el('div', { className: 'nr-storage-val', textContent: it.val }),
            el('div', { className: 'nr-storage-note', textContent: it.note }),
          ])
        );
      });

      // Plain-English analogy bar
      const ab = document.getElementById('human-analogy-bar');
      ab.innerHTML = `<strong>Landauer anchor:</strong> ${D.plain_english_analogies.single_human_landauer_vs_b200} &nbsp;·&nbsp; <strong>Heat flux:</strong> ${D.plain_english_analogies.b200_vs_brain_heat_flux}`;

      // Comparison Table
      const tbody = document.querySelector('#human-comp-table tbody');
      tbody.innerHTML = '';
      const brainEdp = S.edp_fixed_1e18_ops.find((e) => e.label.includes(band === 'low' ? '1e15' : band === 'mid' ? '1e16' : '1e17'));
      const picks = [
        {
          name: `Human Brain (${band} · ${fmtSci(tier.ops_s, 1)} OP/s)`,
          eff: `${tier.TOP_per_J.toFixed(0)} TOP/J`,
          pwr: '20.0 W',
          flux: `${tier.power_density_W_cm3.toFixed(3)}`,
          edp: fmtSci(brainEdp.edp_J_s, 2),
          conf: tier.confidence,
          hl: true,
        },
        ...[
          { prefix: 'H100 SXM5 (BF16', edpMatch: null },
          { prefix: 'B200 SXM (FP8', edpMatch: null },
          { prefix: 'B200 SXM (FP4', edpMatch: 'B200 FP4 eff.' },
          { prefix: 'AMD MI455X', edpMatch: 'AMD MI455X FP4' },
          { prefix: 'Rubin R100 (NVFP4 train, 1,800', edpMatch: '1,800 W Max-Q' },
          { prefix: 'TPU v7 Ironwood (FP8 dense, 800', edpMatch: 'TPU v7 FP8 eff.' },
          { prefix: 'Intel Hala Point', edpMatch: null },
        ].map(({ prefix, edpMatch }) => {
          const c = D.chip_compute_matrix_2026.find((x) => x.name.startsWith(prefix));
          if (!c) return null;
          const pwr = tier.ops_s / (c.eff_TOP_per_J * 1e12);
          const edpObj = edpMatch ? S.edp_fixed_1e18_ops.find((e) => e.label.includes(edpMatch)) : null;
          const edp = edpObj ? fmtSci(edpObj.edp_J_s, 2) : fmtSci((1e18 / (c.eff_TOP_per_J * 1e12)) * (1e18 / (c.peak_ops_s * c.mfu)), 2);
          return {
            name: c.name,
            eff: `${c.eff_TOP_per_J.toFixed(2)} TOP/J`,
            pwr: fmtPowerW(pwr),
            flux: c.power_density_W_cm3 != null
              ? (c.power_density_W_cm3 < 0.1 ? `${c.power_density_W_cm3.toFixed(3)} (chassis)` : c.power_density_W_cm3.toFixed(1))
              : '—',
            edp,
            conf: c.confidence,
            hl: false,
          };
        }).filter(Boolean),
      ];
      picks.forEach((r) => {
        tbody.appendChild(
          el('tr', { className: r.hl ? 'is-highlight' : '' }, [
            el('td', { textContent: r.name }),
            el('td', { className: 'num', textContent: r.eff }),
            el('td', { className: 'num', textContent: r.pwr }),
            el('td', { className: 'num', textContent: r.flux }),
            el('td', { className: 'num', textContent: r.edp }),
            el('td', {}, [el('span', { className: `nr-badge ${badgeClass(r.conf)}`, textContent: badgeText(r.conf) })]),
          ])
        );
      });
    }

    renderHumanFn = render;
    wireSeg('seg-human-tech', (v) => { tech = v; render(); });
    themeListeners.push(render);
    render();
  }

  // ------------------------------------------------------------------------
  // 7. Words vs. Raw Sensory Bits Inversion Bars
  // ------------------------------------------------------------------------
  function initInversionBars() {
    const tr = D.single_human_vs_2026.training_18yr_vs_llms;
    const ag = D.inference_and_agentic_efficiency.agentic_reasoning_multiplier;
    let mode = 'tokens';

    function render() {
      const pal = getPalette();
      const wrap = document.getElementById('inversion-bars');
      wrap.innerHTML = '';
      let rows = [];
      if (mode === 'tokens') {
        rows = [
          { name: 'Human LENA spoken (18 yr)', sub: 'Empirical child audio', val: 120e6, label: '103–137M tok', color: pal.bio },
          { name: 'Human incl. books & media', sub: 'Realistic ceiling', val: 300e6, label: '100–500M tok', color: pal.bio },
          { name: 'DeepSeek-V3 pre-train', sub: '671B / 37B MoE', val: tr.deepseek_v3.tokens_T * 1e12, label: `${tr.deepseek_v3.tokens_T}T tok`, color: pal.ai },
          { name: 'Llama 3.1 405B', sub: 'Dense Transformer', val: tr.llama_3_1_405b.tokens_T * 1e12, label: `${tr.llama_3_1_405b.tokens_T}T tok`, color: pal.ai },
          { name: 'Llama 4 Scout', sub: '109B / 17B MoE', val: 40e12, label: '40T tok', color: pal.ai },
        ];
      } else if (mode === 'bytes') {
        rows = [
          { name: 'Human text equiv. (~300M tok)', sub: '@ 4 bytes/token', val: 0.0012, label: '1.2 GB', color: pal.bio },
          { name: 'DeepSeek-V3 text corpus', sub: '14.8T tokens', val: tr.deepseek_v3.text_TB_decimal_at_4B_tok, label: `${tr.deepseek_v3.text_TB_decimal_at_4B_tok} TB`, color: pal.ai },
          { name: 'Llama 3.1 405B text corpus', sub: '15.6T tokens', val: tr.llama_3_1_405b.text_TB_decimal_at_4B_tok, label: `${tr.llama_3_1_405b.text_TB_decimal_at_4B_tok} TB`, color: pal.ai },
          { name: 'Human raw sensory (18 yr)', sub: '10⁹ bps nonstop', val: tr.human_raw_sensory_PB_decimal * 1000, label: `${tr.human_raw_sensory_PB_decimal.toFixed(1)} PB`, color: pal.bio },
        ];
      } else {
        rows = [
          { name: 'Human brain (18 yr @ 20 W)', sub: 'Metabolic budget', val: tr.human_brain_18yr_MWh, label: `${tr.human_brain_18yr_MWh.toFixed(2)} MWh`, color: pal.bio },
          { name: 'Human whole body (18 yr)', sub: '@ 100 W avg', val: tr.human_body_18yr_MWh, label: `${tr.human_body_18yr_MWh.toFixed(1)} MWh`, color: pal.bio },
          { name: 'DeepSeek-V3 pre-train DC', sub: 'PUE 1.15 · 2.66M H800-hr', val: tr.deepseek_v3.pretrain_energy_dc_GWh_pue115 * 1000, label: `${tr.deepseek_v3.pretrain_energy_dc_GWh_pue115.toFixed(2)} GWh`, color: pal.ai },
          { name: 'Llama 4 Maverick DC', sub: '2.38M H100-hr', val: tr.llama_4_models_2025.maverick_400B_17B_act_22T_tok.energy_dc_GWh * 1000, label: `${tr.llama_4_models_2025.maverick_400B_17B_act_22T_tok.energy_dc_GWh.toFixed(2)} GWh`, color: pal.ai },
          { name: 'Llama 3.1 405B DC', sub: 'PUE 1.15 · 30.8M H100-hr', val: tr.llama_3_1_405b.energy_dc_GWh_pue115 * 1000, label: `${tr.llama_3_1_405b.energy_dc_GWh_pue115.toFixed(1)} GWh`, color: pal.ai },
        ];
      }

      const vals = rows.map((r) => Math.log10(Math.max(1e-6, r.val)));
      const minL = Math.min(...vals) - 0.8;
      const maxL = Math.max(...vals);

      rows.forEach((r, i) => {
        const pct = Math.max(4, Math.min(100, ((vals[i] - minL) / (maxL - minL)) * 100));
        wrap.appendChild(
          el('div', { className: 'nr-bar-row' }, [
            el('div', { className: 'nr-bar-name' }, [
              document.createTextNode(r.name),
              el('span', { className: 'nr-bar-sub', textContent: r.sub }),
            ]),
            el('div', { className: 'nr-bar-track' }, [
              el('div', { className: 'nr-bar-fill', style: `width:${pct.toFixed(1)}%;background:${r.color};` }),
            ]),
            el('div', { className: 'nr-bar-val', style: `color:${r.color};`, textContent: r.label }),
          ])
        );
      });

      const aStrip = document.getElementById('agentic-strip');
      aStrip.innerHTML = '';
      [
        ['Hard reasoning query', `${(ag.tokens_per_hard_query[0] / 1000).toFixed(0)}k–${(ag.tokens_per_hard_query[1] / 1000).toFixed(0)}k tokens`],
        ['Energy @ 0.3–3 J/tok', `${ag.energy_wh[0]}–${ag.energy_wh[1]} Wh`],
        ['Brain time @ 20 W', `${ag.equiv_human_brain_minutes_at_20w[0]}–${ag.equiv_human_brain_minutes_at_20w[1]} min`],
        ['DeepSeek-V3 vs Llama 3.1', `${tr.deepseek_v3.ratio_vs_llama31_energy_pretrain.toFixed(1)}× less train energy (same 4.28 pJ/FLOP!)`],
      ].forEach(([k, v]) => {
        aStrip.appendChild(el('div', {}, [
          el('span', { className: 'nr-stat-k', textContent: k }),
          el('div', { className: 'nr-mono', style: 'font-size:13.5px;font-weight:700;color:var(--text);', textContent: v }),
        ]));
      });
    }

    wireSeg('seg-inversion-mode', (v) => { mode = v; render(); });
    themeListeners.push(render);
    render();
  }

  // ------------------------------------------------------------------------
  // 8. Section 03: All 8.2B / 8.3B Humanity Power Tower, Isometric Cubes & Fiber
  // ------------------------------------------------------------------------
  function initHumanitySection() {
    const A = D.global_civilization_anchors;
    const S = D.single_human_vs_2026;
    const O = D.single_human_oracles;
    const bandKeyMap = { low: 'low_1e15', mid: 'mid_1e16', high: 'high_1e17' };

    const cubesCanvas = document.getElementById('cubes-canvas');
    const fiberCanvas = document.getElementById('fiber-canvas');
    let cubePhase = 0;
    let fiberPhase = 0;

    function getDS() {
      return sharedPop === '8.3' ? D.all_humanity_combined_8p3B_un_wpp_2026 : D.all_humanity_combined_8p2B;
    }

    function renderSideBySide(ds, bk) {
      const sbs = document.getElementById('sbs-matrix');
      if (!sbs) return;
      const tier = S.compute_tiers[sharedBand];
      const eq = S.silicon_equivalence_2026[bk];
      const st = S.storage_equivalence.for_86p1_TB;
      const plat = ds.oracle_2026[bk].platforms;
      const gb = plat.gb200_nvl72_fp4_120kw_pue115;
      const rub = plat.vera_rubin_nvl72_train_227kw_pue115;
      const bioA_W = O.bio_efficient_500_TOP_J[`${bk}_W`];
      const bioB = ds.bio_efficient_oracle.mid_500_TOP_J[bk];
      const landA_uW = O.landauer_300K[`${bk}_uW`];
      const landB_kW = ds.landauer_oracle[bk].power_300K_W / 1000;
      const aaaYrs = (1.5 / (landA_uW * 1e-6)) / 8760;
      const sh = ds.storage_humanity;

      const gg = document.getElementById('guardrail-gbps');
      if (gg) gg.textContent = `${ds.conscious_output_Gbps} Gbps`;

      const expALabel = 'Experiment A · 1 Human Brain';
      const expBLabel = `Experiment B · ${ds.population_B}B Oracle Brain`;

      sbs.innerHTML = '';
      sbs.appendChild(el('div', { className: 'nr-sbs-head' }, [
        el('div', { className: 'nr-sbs-tag c-faint', textContent: 'Benchmark' }),
        el('div', { className: 'nr-sbs-col-h' }, [
          document.createTextNode('Experiment A · 1 Human Brain'),
          el('span', { className: 'nr-sbs-col-sub', textContent: `1.4 L · 1 person · ${fmtSci(tier.ops_s, 1)} ops/s` }),
        ]),
        el('div', { className: 'nr-sbs-col-h is-b' }, [
          document.createTextNode(`Experiment B · ${ds.population_B}B Minds ("Oracle")`),
          el('span', { className: 'nr-sbs-col-sub', textContent: `Wired perfectly · zero friction` }),
        ]),
      ]));

      const sbsRows = [
        {
          tag: "Today's AI (2026)",
          color: 'c-ai',
          aMain: `${eq.b200_fp4_sys.units_exact.toFixed(eq.b200_fp4_sys.units_exact < 1 ? 2 : 1)} B200 chips (${fmtPowerW(eq.b200_fp4_sys.power_W)})`,
          aSub: `Live desk memory: ${Math.round(st.hbm3e_b200_180GB_gpus)} B200s (${Math.round(st.hbm4_rubin_288GB_gpus)} Rubin)`,
          bMain: `${gb.power_TW.toFixed(gb.power_TW < 10 ? 2 : 1)} TW GB200 · ${rub.power_TW.toFixed(rub.power_TW < 10 ? 2 : 1)} TW Rubin`,
          bSub: `${gb.solar_farm_pct_sahara.toFixed(gb.solar_farm_pct_sahara < 10 ? 1 : 0)}% of Sahara (GB200) · ${gb.dc_floor_in_manhattans.toFixed(gb.dc_floor_in_manhattans < 2 ? 2 : 1)}× Manhattan`,
        },
        {
          tag: 'Biology Already',
          color: 'c-bio',
          aMain: '20 W (dim bulb) · 86.1 TB',
          aSub: '149k–176k km wiring · 100M–500M words learned',
          bMain: `${ds.bio_brain_power_GW} GW (${ds.bio_brain_pct_earth_elec_gen_2025.toFixed(2)}% of Earth grid)`,
          bSub: `${sh.total_neocortex_mid_ZB.toFixed(1)} ZB memory · ${ds.wiring_white_matter_ly_age20[0]}–${ds.wiring_white_matter_ly_age20[1]} ly wiring`,
        },
        {
          tag: 'At Bio-Efficiency',
          color: 'c-bio',
          aMain: `${fmtPowerW(bioA_W)} silent chip`,
          aSub: `0.40 mg DNA archive (smaller than salt) · 0 W idle`,
          bMain: `${bioB.power_GW >= 1000 ? `${bioB.power_TW.toFixed(2)} TW` : `${bioB.power_GW.toFixed(bioB.power_GW < 20 ? 1 : 0)} GW`} (${((bioB.solar_farm_mid_7Wm2_km2 / A.reference_areas_km2.sahara_desert) * 100).toFixed(2)}% Sahara)`,
          bSub: `${(sh.dna_fountain_mass_kg / 1000).toFixed(2)} t DNA van (${sh.dna_fountain_vol_m3.toFixed(2)} m³) · 0 W idle`,
        },
        {
          tag: "Nature's Floor",
          color: 'c-physics',
          aMain: `${landA_uW.toFixed(1)} µW (AAA battery: ${aaaYrs >= 1 ? `${aaaYrs.toFixed(1)} yr` : `${(aaaYrs * 12).toFixed(0)} mo`})`,
          aSub: `189 ng dry DNA (invisible speck)`,
          bMain: `${landB_kW >= 1000 ? `${(landB_kW / 1000).toFixed(2)} MW` : `${landB_kW.toFixed(1)} kW`} (${sharedBand === 'mid' ? '≈ 1 Rubin rack!' : `${(landB_kW / 227).toFixed(1)}× Rubin rack`})`,
          bSub: `${sh.dry_ssdna_mass_kg.toFixed(2)} kg dry DNA in ${sh.dry_ssdna_vol_liters.toFixed(2)} L (fits in 1-L bottle)`,
        },
      ];

      sbsRows.forEach((r) => {
        sbs.appendChild(el('div', { className: 'nr-sbs-row' }, [
          el('div', { className: `nr-sbs-tag ${r.color}`, textContent: r.tag }),
          el('div', { className: 'nr-sbs-cell', 'data-exp': expALabel }, [
            el('strong', { textContent: r.aMain }),
            el('span', { className: 'nr-sbs-detail', textContent: r.aSub }),
          ]),
          el('div', { className: 'nr-sbs-cell', 'data-exp': expBLabel }, [
            el('strong', { textContent: r.bMain }),
            el('span', { className: 'nr-sbs-detail', textContent: r.bSub }),
          ]),
        ]));
      });
    }

    function renderPowerAndTable() {
      const ds = getDS();
      const bk = bandKeyMap[sharedBand];
      const pal = getPalette();
      renderSideBySide(ds, bk);
      const plat = ds.oracle_2026[bk].platforms;
      const land = ds.landauer_oracle[bk];
      const sh = ds.storage_humanity;

      const gb200 = plat.gb200_nvl72_fp4_120kw_pue115;
      const rubinTr = plat.vera_rubin_nvl72_train_227kw_pue115;
      const rubinIn = plat.vera_rubin_nvl72_inf_190kw_pue115;

      document.getElementById('g-oracle-ratio').textContent =
        `GB200 Oracle: ${gb200.x_earth_elec_gen_2025.toFixed(gb200.x_earth_elec_gen_2025 < 10 ? 2 : 1)}× Earth Elec.`;
      setTxt('tbl-pop-label', `${ds.population_B}B`);
      setTxt('prose-ly-span', `${ds.wiring_white_matter_ly_age20[0]}–${ds.wiring_white_matter_ly_age20[1]} light-years`);
      setTxt('prose-conscious-gbps', `${ds.conscious_output_Gbps} Gbps`);
      setTxt('prose-fiber-min', `${ds.conscious_output_1yr_nict_2025_min.toFixed(1)} minutes`);
      setTxt('g-storage-headline', `${sh.total_neocortex_mid_ZB.toFixed(1)} ZB Neocortex`);
      setTxt('fiber-headline', `${ds.conscious_output_1yr_PB_decimal.toFixed(1)} PB → ${ds.conscious_output_1yr_nict_2025_min.toFixed(1)} min`);
      setTxt('fiber-caption', `${ds.population_B}B brains × 10 bps conscious output = ${ds.conscious_output_Gbps} Gbps (${ds.conscious_output_1yr_PB_decimal.toFixed(1)} PB/yr). A single 0.125 mm NICT 2025 19-core fiber (1.02 Pbps) clears the entire year in ${ds.conscious_output_1yr_nict_2025_min.toFixed(1)} min; a standard 1.6 Tbps link takes ${ds.conscious_output_1yr_1p6T_link_days.toFixed(1)} days.`);

      // Power Tower Bars (kW -> TW log scale)
      const bars = [
        { name: `Landauer 300 K (${ds.population_B}B)`, sub: '≈ 1 Vera Rubin rack', w: land.power_300K_W, color: pal.physics },
        { name: '2025 Global Data Centers', sub: 'IEA avg continuous', w: A.data_centers_IEA['2025_avg_GW'] * 1e9, color: pal.muted },
        { name: `${ds.population_B}B Human Brains`, sub: '20 W × pop · biological', w: ds.bio_brain_power_GW * 1e9, color: pal.bio },
        { name: 'Earth Elec. Gen (2025)', sub: 'Ember 31,779 TWh/yr', w: A.electricity_2025_gen_TW_avg * 1e12, color: pal.muted },
        { name: 'Rubin NVL72 Inf. Oracle', sub: `${fmtCompact(rubinIn.units, 2)} racks`, w: rubinIn.power_TW * 1e12, color: pal.ai },
        { name: 'Earth Primary Energy', sub: 'EI 602 EJ/yr', w: A.primary_energy_EI_2025_TW_8760h * 1e12, color: pal.muted },
        { name: 'Rubin NVL72 Train Oracle', sub: `${fmtCompact(rubinTr.units, 2)} racks`, w: rubinTr.power_TW * 1e12, color: pal.ai },
        { name: 'GB200 NVL72 Oracle', sub: `${fmtCompact(gb200.units, 2)} racks`, w: gb200.power_TW * 1e12, color: pal.humanity },
      ].sort((a, b) => a.w - b.w);

      const minL = 4; // 10 kW
      const maxL = Math.max(14.7, Math.log10(gb200.power_TW * 1e12) + 0.15);
      const wrap = document.getElementById('power-tower-bars');
      wrap.innerHTML = '';
      bars.forEach((b) => {
        const pct = Math.max(4, Math.min(100, ((Math.log10(b.w) - minL) / (maxL - minL)) * 100));
        wrap.appendChild(el('div', { className: 'nr-bar-row' }, [
          el('div', { className: 'nr-bar-name' }, [
            document.createTextNode(b.name),
            el('span', { className: 'nr-bar-sub', textContent: b.sub }),
          ]),
          el('div', { className: 'nr-bar-track' }, [
            el('div', { className: 'nr-bar-fill', style: `width:${pct.toFixed(1)}%;background:${b.color};` }),
          ]),
          el('div', { className: 'nr-bar-val', style: `color:${b.color};`, textContent: fmtPowerW(b.w) }),
        ]));
      });

      // Side Anchor Readouts
      const side = document.getElementById('global-anchor-readouts');
      side.innerHTML = '';
      const anchors = [
        ['Bio brains vs. 2025 DCs', `${ds.bio_brain_x_2025_global_DC_55p4GW.toFixed(2)}× all DCs`],
        ['Bio brains % Earth elec.', `${ds.bio_brain_pct_earth_elec_gen_2025.toFixed(2)}%`],
        ['GB200 DC floor (3.5×)', `${gb200.dc_floor_in_manhattans.toFixed(gb200.dc_floor_in_manhattans < 2 ? 2 : 1)}× Manhattan`],
        ['Rubin train DC floor', `${rubinTr.dc_floor_in_manhattans.toFixed(rubinTr.dc_floor_in_manhattans < 2 ? 2 : 1)}× Manhattan`],
        ['GB200 Solar @ 7 W/m²', `${gb200.solar_farm_pct_sahara.toFixed(gb200.solar_farm_pct_sahara < 10 ? 1 : 0)}% of Sahara`],
        ['Rubin Solar @ 7 W/m²', `${rubinTr.solar_farm_pct_sahara.toFixed(rubinTr.solar_farm_pct_sahara < 10 ? 1 : 0)}% of Sahara`],
        ['Neocortex vs. StorageSphere', `${sh.x_idc_installed_storagesphere_13ZB.toFixed(1)}× installed`],
        ['HBM3e refresh-only draw', `${(sh.hbm3e_refresh_power_GW_at_1p04e_11_W_b / 1000).toFixed(1)} TW`],
        ['Bio 18-yr Brain Energy', `${ds.cumulative_18yr_brain_TWh.toLocaleString()} TWh`],
      ];
      anchors.forEach(([k, v]) => {
        side.appendChild(el('div', { className: 'nr-scale-item' }, [
          el('span', { className: 'nr-scale-k', textContent: k }),
          el('span', { className: 'nr-scale-v', textContent: v }),
        ]));
      });

      // Global comparison table
      const tbody = document.querySelector('#global-comp-table tbody');
      tbody.innerHTML = '';
      const brainVolM3 = ds.population_B * 1.4e6;
      const brainEdgeM = Math.round(Math.cbrt(brainVolM3));
      const rows = [
        ['Continuous Power', `${ds.bio_brain_power_GW} GW brains (${ds.bio_body_power_GW} GW body)`, `${gb200.power_TW.toFixed(2)} TW GB200 · ${rubinTr.power_TW.toFixed(2)} TW Rubin`, `${A.electricity_2025_gen_TW_avg.toFixed(2)} TW Earth elec · ${A.primary_energy_EI_2025_TW_8760h.toFixed(1)} TW prim.`, `Landauer 300 K = ${(land.power_300K_W / 1000).toFixed(1)} kW`],
        ['Footprint (DC Floor)', `${brainEdgeM} m cube (${(ds.population_B * 1.4).toFixed(1)}M m³ tissue)`, `${gb200.dc_floor_in_manhattans.toFixed(2)}× / ${rubinTr.dc_floor_in_manhattans.toFixed(2)}× Manhattan`, `Manhattan = ${A.reference_areas_km2.manhattan} km²`, `Sahara solar = ${gb200.solar_farm_pct_sahara.toFixed(1)}% (GB200)`],
        ['Memory / Weights', `${sh.total_neocortex_mid_ZB.toFixed(1)} ZB neocortex (${(sh.total_whole_brain_upper_ZB / 1000).toFixed(2)} YB max)`, `${(sh.hbm3e_b200_180GB_gpus / 1e12).toFixed(2)}T B200s (${(sh.hbm3e_refresh_power_GW_at_1p04e_11_W_b / 1000).toFixed(1)} TW refresh!)`, `${A.idc_datasphere_vs_storagesphere.installed_persistent_storagesphere_mid2020s_ZB} ZB installed · ${A.idc_datasphere_vs_storagesphere.created_2026_ZB} ZB created`, `54× all installed persistent storage`],
        ['Cold Archive Mass/Vol', `Biosphere DNA: 57B metric tons`, `${Math.round(sh.ssd_122p88TB_olympic_pools)} pools (SSD) · ${sh.bare_bics8_nand_olympic_pools.toFixed(1)} pools (BiCS8)`, `DNA Fountain: ${(sh.dna_fountain_mass_kg / 1000).toFixed(2)} t (${sh.dna_fountain_vol_m3.toFixed(2)} m³)`, `Dry ssDNA: ${sh.dry_ssdna_mass_kg.toFixed(2)} kg (<1 L bottle)`],
        ['Wiring & Output', `${ds.wiring_white_matter_ly_age20[0]}–${ds.wiring_white_matter_ly_age20[1]} ly axons · ${ds.conscious_output_Gbps} Gbps`, `${ds.conscious_output_1yr_nict_2025_min.toFixed(1)} min on 1 NICT 2025 fiber`, `${A.internet_bandwidth_and_traffic.telegeography_intl_bandwidth_Tbps.toLocaleString()} Tbps global intl. BW`, `${ds.wiring_age20_x_proxima_centauri_4p24ly[0]}–${ds.wiring_age20_x_proxima_centauri_4p24ly[1]}× Proxima Centauri`],
        ['18-yr Cumul. Energy', `${ds.cumulative_18yr_brain_TWh.toLocaleString()} TWh brain (${ds.cumulative_18yr_body_TWh.toLocaleString()} TWh body)`, `2025 DCs = ${A.data_centers_IEA['2025_TWh']} TWh/yr`, `${A.electricity_2025_gen_TWh_Ember.toLocaleString()} TWh Earth elec/yr`, `${ds.cumulative_18yr_brain_yr_of_2025_elec_gen.toFixed(2)} yr of Earth elec (brains)`],
      ];
      const colLabels = ['Metric / Domain', `All Humanity (${ds.population_B}B)`, '2026 AI / Tech', 'Earth / Physics', 'Note'];
      rows.forEach((r) => {
        tbody.appendChild(el('tr', {}, [
          el('td', { textContent: r[0] }),
          el('td', { className: 'num', 'data-col': colLabels[1], textContent: r[1] }),
          el('td', { className: 'num', 'data-col': colLabels[2], textContent: r[2] }),
          el('td', { className: 'num', 'data-col': colLabels[3], textContent: r[3] }),
          el('td', { 'data-col': colLabels[4], textContent: r[4] }),
        ]));
      });

      document.getElementById('g-cubes-caption').textContent =
        `Cube edges are log-modulated so both a ${brainEdgeM} m monolith and a 9.7 cm Nalgene bottle remain legible side-by-side. True volumes: ${(ds.population_B * 1.4).toFixed(1)}B L brains · ${Math.round(sh.ssd_122p88TB_olympic_pools)} Olympic pools (122 TB SSDs) · ${sh.bare_bics8_nand_olympic_pools.toFixed(1)} pools (BiCS8 NAND) · ${sh.dna_fountain_vol_m3.toFixed(2)} m³ (DNA Fountain, ${(sh.dna_fountain_mass_kg / 1000).toFixed(2)} t) · ${sh.dry_ssdna_vol_liters.toFixed(2)} L (dry ssDNA, ${sh.dry_ssdna_mass_kg.toFixed(2)} kg).`;
    }

    // Isometric Cubes Canvas (Physical Storage & Brain Volumes)
    const cubesLoop = observeCanvasLoop(cubesCanvas, (ts, paused) => {
      const { ctx, w, h } = prepCanvas(cubesCanvas);
      const pal = getPalette();
      const ds = getDS();
      const sh = ds.storage_humanity;
      if (!paused && !REDUCED_MOTION) cubePhase = ts * 0.0011;

      ctx.clearRect(0, 0, w, h);
      const brainEdgeM = Math.round(Math.cbrt(ds.population_B * 1.4e6));
      const items = [
        { label: `${ds.population_B}B Brains`, side: `${brainEdgeM} m edge`, vol: `${(ds.population_B * 1.4).toFixed(1)}M m³`, r: 50, color: pal.bio },
        { label: '122 TB SSDs', side: `${Math.round(sh.ssd_122p88TB_olympic_pools)} pools`, vol: `${fmtCompact(sh.ssd_122p88TB_vol_m3, 0)} m³`, r: 38, color: pal.ai },
        { label: 'BiCS8 NAND', side: `${sh.bare_bics8_nand_olympic_pools.toFixed(1)} pools`, vol: `${fmtCompact(sh.bare_bics8_nand_vol_m3, 0)} m³`, r: 26, color: pal.ai },
        { label: 'DNA Fountain', side: `${(sh.dna_fountain_mass_kg / 1000).toFixed(2)} t van`, vol: `${sh.dna_fountain_vol_m3.toFixed(2)} m³`, r: 15, color: pal.humanity },
        { label: 'Dry ssDNA', side: `${sh.dry_ssdna_mass_kg.toFixed(2)} kg`, vol: `${sh.dry_ssdna_vol_liters.toFixed(2)} L bottle`, r: 8.5, color: pal.physics },
      ];

      const colW = w / items.length;
      const baseY = h * 0.62;

      // Subtle horizon baseline
      ctx.beginPath();
      ctx.moveTo(16, baseY + 18);
      ctx.lineTo(w - 16, baseY + 18);
      ctx.strokeStyle = pal.plotAxis;
      ctx.lineWidth = 1;
      ctx.stroke();

      items.forEach((it, idx) => {
        const cx = colW * idx + colW * 0.5;
        const bob = Math.sin(cubePhase + idx * 0.85) * 3.0;
        const s = Math.min(it.r, colW * 0.34);
        const dx = s * 0.86;
        const dy = s * 0.44;
        const cy = baseY - s * 0.35 + bob;

        // Soft ambient glow under cube
        ctx.beginPath();
        ctx.ellipse(cx, baseY + 18, s * 0.72, 4, 0, 0, Math.PI * 2);
        ctx.fillStyle = hexToRgba(it.color, pal.isDay ? 0.14 : 0.18);
        ctx.fill();

        // Top face
        ctx.beginPath();
        ctx.moveTo(cx, cy - s);
        ctx.lineTo(cx + dx, cy - s + dy);
        ctx.lineTo(cx, cy - s + dy * 2);
        ctx.lineTo(cx - dx, cy - s + dy);
        ctx.closePath();
        ctx.fillStyle = hexToRgba(it.color, pal.isDay ? 0.30 : 0.36);
        ctx.fill();
        ctx.strokeStyle = hexToRgba(it.color, 0.9);
        ctx.lineWidth = 1.1;
        ctx.stroke();

        // Left face
        ctx.beginPath();
        ctx.moveTo(cx - dx, cy - s + dy);
        ctx.lineTo(cx, cy - s + dy * 2);
        ctx.lineTo(cx, cy + dy * 1.15);
        ctx.lineTo(cx - dx, cy + dy * 0.15);
        ctx.closePath();
        ctx.fillStyle = hexToRgba(it.color, pal.isDay ? 0.16 : 0.19);
        ctx.fill();
        ctx.strokeStyle = hexToRgba(it.color, 0.75);
        ctx.stroke();

        // Right face
        ctx.beginPath();
        ctx.moveTo(cx + dx, cy - s + dy);
        ctx.lineTo(cx, cy - s + dy * 2);
        ctx.lineTo(cx, cy + dy * 1.15);
        ctx.lineTo(cx + dx, cy + dy * 0.15);
        ctx.closePath();
        ctx.fillStyle = hexToRgba(it.color, pal.isDay ? 0.22 : 0.27);
        ctx.fill();
        ctx.strokeStyle = hexToRgba(it.color, 0.85);
        ctx.stroke();

        // Labels below horizon
        ctx.textAlign = 'center';
        ctx.fillStyle = pal.textSoft;
        ctx.font = '600 11px ui-monospace, SFMono-Regular, Menlo, monospace';
        ctx.fillText(it.label, cx, baseY + 42);
        ctx.fillStyle = it.color;
        ctx.font = '700 12px ui-monospace, SFMono-Regular, Menlo, monospace';
        ctx.fillText(it.side, cx, baseY + 60);
        ctx.fillStyle = pal.faint;
        ctx.font = '10.5px ui-monospace, SFMono-Regular, Menlo, monospace';
        ctx.fillText(it.vol, cx, baseY + 76);
      });
    });

    // Animated "130 Light-Years → 42 Minutes" Fiber Pulse Canvas
    const fiberLoop = fiberCanvas ? observeCanvasLoop(fiberCanvas, (ts, paused) => {
      const { ctx, w, h } = prepCanvas(fiberCanvas);
      const pal = getPalette();
      const ds = getDS();
      if (!paused && !REDUCED_MOTION) fiberPhase = ts * 0.001;

      ctx.clearRect(0, 0, w, h);
      const midY = h * 0.5;
      const splitX = w * 0.48;
      const leftPad = 22;
      const rightPad = w - 22;

      // Left: sprawling multi-strand white-matter neural filaments (129-153 ly)
      const strands = 9;
      for (let i = 0; i < strands; i++) {
        const y0 = 26 + (i / (strands - 1)) * (h - 68);
        ctx.beginPath();
        for (let s = 0; s <= 60; s++) {
          const u = s / 60;
          const x = leftPad + u * (splitX - leftPad);
          const wave = Math.sin(u * Math.PI * 3 + i * 0.9 + fiberPhase * 0.4) * (1 - u * 0.85) * 10;
          const y = y0 * (1 - u * 0.88) + midY * (u * 0.88) + wave;
          if (s === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.strokeStyle = hexToRgba(pal.bio, pal.isDay ? 0.30 : 0.25);
        ctx.lineWidth = 1.1;
        ctx.stroke();

        // Slow conscious 10 bps pulse crawling down each strand
        const pU = ((fiberPhase * 0.14 + i * 0.13) % 1);
        const px = leftPad + pU * (splitX - leftPad);
        const pw = Math.sin(pU * Math.PI * 3 + i * 0.9 + fiberPhase * 0.4) * (1 - pU * 0.85) * 10;
        const py = y0 * (1 - pU * 0.88) + midY * (pU * 0.88) + pw;
        ctx.beginPath();
        ctx.arc(px, py, 2.2, 0, Math.PI * 2);
        ctx.fillStyle = pal.bio;
        ctx.fill();
      }

      // Compression lens / funnel ring at splitX
      ctx.beginPath();
      ctx.ellipse(splitX, midY, 6, 26, 0, 0, Math.PI * 2);
      ctx.strokeStyle = pal.accent;
      ctx.lineWidth = 1.4;
      ctx.stroke();

      // Right: single hair-thin 0.125 mm 19-core NICT 2025 fiber beaming fast wave packets
      ctx.beginPath();
      ctx.moveTo(splitX + 6, midY);
      ctx.lineTo(rightPad, midY);
      ctx.strokeStyle = hexToRgba(pal.ai, 0.24);
      ctx.lineWidth = 6;
      ctx.stroke();
      ctx.strokeStyle = pal.ai;
      ctx.lineWidth = 1.4;
      ctx.stroke();

      for (let k = 0; k < 14; k++) {
        const u = ((fiberPhase * 0.95 + k / 14) % 1);
        const x = splitX + 8 + u * (rightPad - splitX - 16);
        const len = 18;
        const grad = ctx.createLinearGradient(x - len, midY, x + 4, midY);
        grad.addColorStop(0, hexToRgba(pal.ai, 0));
        grad.addColorStop(0.7, hexToRgba(pal.ai, 0.95));
        grad.addColorStop(1, '#ffffff');
        ctx.beginPath();
        ctx.moveTo(Math.max(splitX + 8, x - len), midY);
        ctx.lineTo(x + 4, midY);
        ctx.strokeStyle = grad;
        ctx.lineWidth = 2.6;
        ctx.lineCap = 'round';
        ctx.stroke();
      }

      // Crisp left/right axis annotations
      ctx.font = '600 11px ui-monospace, SFMono-Regular, Menlo, monospace';
      ctx.textAlign = 'left';
      ctx.fillStyle = pal.bio;
      ctx.fillText(`${ds.wiring_white_matter_ly_age20[0]}–${ds.wiring_white_matter_ly_age20[1]} ly white matter`, leftPad, h - 16);
      ctx.fillStyle = pal.faint;
      ctx.font = '10px ui-monospace, SFMono-Regular, Menlo, monospace';
      ctx.fillText(`10 bps/human · ${ds.conscious_output_Gbps} Gbps aggregate`, leftPad, h - 3);

      ctx.textAlign = 'right';
      ctx.font = '600 11px ui-monospace, SFMono-Regular, Menlo, monospace';
      ctx.fillStyle = pal.ai;
      ctx.fillText(`1× NICT 0.125 mm fiber · 1.02 Pbps`, rightPad, h - 16);
      ctx.fillStyle = pal.faint;
      ctx.font = '10px ui-monospace, SFMono-Regular, Menlo, monospace';
      ctx.fillText(`1 yr of conscious thought in ${ds.conscious_output_1yr_nict_2025_min.toFixed(1)} min`, rightPad, h - 3);
    }) : null;

    cubesCanvas.addEventListener('pointerenter', () => cubesLoop.setPaused(true));
    cubesCanvas.addEventListener('pointerleave', () => cubesLoop.setPaused(false));
    if (fiberCanvas && fiberLoop) {
      fiberCanvas.addEventListener('pointerenter', () => fiberLoop.setPaused(true));
      fiberCanvas.addEventListener('pointerleave', () => fiberLoop.setPaused(false));
    }

    function updateAll() {
      renderPowerAndTable();
      renderHumanFn();
      cubesLoop.renderOnce();
      if (fiberLoop) fiberLoop.renderOnce();
    }

    wireSeg('seg-pop', (v) => { sharedPop = v; updateAll(); });
    wireSeg('seg-glob-band', (v) => { sharedBand = v; updateAll(); });
    window.addEventListener('resize', () => { cubesLoop.renderOnce(); if (fiberLoop) fiberLoop.renderOnce(); }, { passive: true });
    themeListeners.push(updateAll);
    updateAll();
    cubesLoop.start();
    if (fiberLoop) fiberLoop.start();
  }

  // ------------------------------------------------------------------------
  // 9. Section 04: Interactive Convergence Timeline Chart (2026 -> 2060)
  // ------------------------------------------------------------------------
  function initTimelineSection() {
    const T = D.timelines_2026_2050;
    const S = D.single_human_vs_2026;
    const N = D.networking_and_interconnects;
    const P = D.physical_constants_and_limits;

    let layer = 'compute';
    let scenario = 'hw';
    let hoverYear = null;
    let drawProg = REDUCED_MOTION ? 1 : 0;

    const canvas = document.getElementById('timeline-canvas');
    const tooltip = document.getElementById('timeline-tooltip');

    const layerDefs = {
      compute: {
        title: 'Compute Energy Efficiency (TOP/J · Higher is Better)',
        unit: 'TOP/J',
        yMin: 1,
        yMax: 1e5,
        yTicks: [1, 10, 100, 1e3, 1e4, 1e5],
        startVal: T.baseline_2026_b200_fp4_eff_TOP_J, // 2.667
        refs: [
          { y: 50, label: 'Brain Low · 50 TOP/J', colorKey: 'bio' },
          { y: 500, label: 'Brain Mid · 500 TOP/J', colorKey: 'bio' },
          { y: 5000, label: 'Brain High · 5,000 TOP/J', colorKey: 'bio' },
        ],
        rates: {
          hw: { mid: 1.40, lo: 1.25, hi: 1.55, note: 'Post-Dennard HW only (moderate 1.40×/yr; band 1.25–1.55×/yr)' },
          stacked: { mid: 3.68, lo: 2.17, hi: 7.39, note: 'Task-level capability/W (HW × Epoch AI algo; NOT raw transistor fJ/op)' },
          cons: { mid: 1.25, lo: 1.15, hi: 1.35, note: 'Conservative post-Dennard HW (1.25×/yr; hits 500 TOP/J ~2049.5)' },
        },
        invert: false,
        quantCapYear: 2029.5,
      },
      net: {
        title: 'Short-Range Interconnect Energy (pJ/bit · Lower is Better)',
        unit: 'pJ/bit',
        yMin: 1e-4,
        yMax: 25,
        yTicks: [1e-4, 1e-3, 1e-2, 0.1, 1, 10],
        startVal: 6.0, // NVLink5 / CPO draft baseline
        refs: [
          { y: 0.25, label: 'UCIe-A target · 0.25 pJ/b', colorKey: 'ai' },
          { y: N.biological_wiring_and_signaling.signaling_atp_energetics.synaptic_vesicle_energy_fJ / 1000, label: 'Synaptic vesicle · 13.6 fJ', colorKey: 'bio' },
          { y: P.photon_1550nm_aJ / 1e6, label: '1× 1550 nm photon · 128 zJ', colorKey: 'physics' },
        ],
        rates: {
          hw: { mid: 0.84, lo: 0.90, hi: 0.78, note: 'CPO / optical interposers toward 0.5–1 pJ/bit shoreline' },
          stacked: { mid: 0.78, lo: 0.85, hi: 0.72, note: 'Co-packaged optics + sparse routing reducing bits moved' },
          cons: { mid: 0.91, lo: 0.94, hi: 0.87, note: 'Conservative SerDes/copper + slow CPO fab ramp' },
        },
        invert: true,
      },
      sample: {
        title: 'Linguistic Training Tokens to Competence (Lower is Better)',
        unit: 'tok',
        yMin: 1e7,
        yMax: 1e14,
        yTicks: [1e8, 1e10, 1e12, 1e14],
        startVal: S.training_18yr_vs_llms.llama_3_1_405b.tokens_T * 1e12, // 15.6T
        refs: [
          { y: 5e8, label: 'Human realistic ceiling · 500M tok', colorKey: 'bio' },
          { y: 1.2e8, label: 'Human LENA spoken · ~120M tok', colorKey: 'bio' },
        ],
        rates: {
          hw: { mid: 0.88, lo: 0.95, hi: 0.78, note: 'Data-curation gains without continual learning breakthrough' },
          stacked: { mid: 0.65, lo: 0.80, hi: 0.50, note: 'Optimistic curriculum + multimodal grounding (open grand challenge)' },
          cons: { mid: 0.95, lo: 0.98, hi: 0.88, note: 'Reasoning/RL trade pre-train tokens for test-time tokens' },
        },
        invert: true,
      },
      dna_arch: {
        title: 'Synthetic DNA Archive Write Cost ($/GB · Target Window)',
        unit: '$/GB',
        yMin: 0.5,
        yMax: 1e7,
        yTicks: [1, 100, 1e4, 1e6],
        startVal: 3.5e6, // Ceze, Nivala & Strauss (2019) academic pool ~$3,500/MB = ~$3.5M/GB
        refs: [
          { y: 10, label: 'Enterprise cold target · $10/GB', colorKey: 'humanity' },
          { y: 1, label: 'Archival parity target · $1/GB', colorKey: 'bio' },
        ],
        rates: {
          hw: { mid: 0.55, lo: 0.68, hi: 0.42, note: 'CMOS-parallel enzymatic TdT synthesis (2030–2045 ramp; start = ~$3.5M/GB Ceze 2019 pool anchor)' },
          stacked: { mid: 0.46, lo: 0.60, hi: 0.35, note: 'Parallel enzymatic + higher ECC coding density' },
          cons: { mid: 0.72, lo: 0.82, hi: 0.60, note: 'Reagent & sequencing read-cost bottlenecks ($30/Gb commercial today)' },
        },
        invert: true,
      },
      dna_write: {
        title: 'Archive Write Energy (J/bit · Lower is Better)',
        unit: 'J/bit',
        yMin: 1e-20,
        yMax: 1e-2,
        yTicks: [1e-19, 1e-15, 1e-11, 1e-7, 1e-3],
        startVal: 1e-3, // DNA Fountain chem synth ~1 mJ/bit
        refs: [
          { y: 1.01e-8, label: 'Project Silica · 10.1 nJ/bit', colorKey: 'ai' },
          { y: 2.076e-18, label: 'De novo dNTP · 2.08 aJ (699×)', colorKey: 'bio' },
          { y: 1.04e-19, label: 'In-vivo DNA copy · 0.104 aJ (35×)', colorKey: 'physics' },
        ],
        rates: {
          hw: { mid: 0.58, lo: 0.72, hi: 0.45, note: 'Enzymatic TdT replaces phosphoramidite chemistry' },
          stacked: { mid: 0.44, lo: 0.58, hi: 0.32, note: 'Microfluidic nanoliter enzymatic reactors' },
          cons: { mid: 0.74, lo: 0.84, hi: 0.62, note: 'Macro fluidics & purification overhead persist' },
        },
        invert: true,
      },
    };

    function fmtY(val, unit) {
      if (unit === 'TOP/J') {
        if (val >= 1e12) return `${fmtSci(val, 2)} TOP/J`;
        if (val >= 1e9) return `${(val / 1e9).toFixed(val >= 1e10 ? 0 : 1)}B TOP/J`;
        if (val >= 1e6) return `${(val / 1e6).toFixed(val >= 1e7 ? 0 : 1)}M TOP/J`;
        if (val >= 1e3) return `${(val / 1e3).toFixed(val >= 1e4 ? 0 : 1)}k TOP/J`;
        return `${val.toFixed(val < 10 ? 2 : 0)} TOP/J`;
      }
      if (unit === 'pJ/bit') return val >= 0.01 ? `${val.toFixed(val < 1 ? 2 : 1)} pJ/b` : `${(val * 1000).toFixed(2)} fJ/b`;
      if (unit === 'tok') return `${fmtCompact(val, 1)} tok`;
      if (unit === '$/GB') return val >= 1000 ? `$${fmtCompact(val, 1)}/GB` : `$${val.toFixed(val < 10 ? 2 : 0)}/GB`;
      return fmtEnergyJ(val);
    }

    function renderChart() {
      const def = layerDefs[layer];
      const sc = def.rates[scenario];
      document.getElementById('timeline-title').textContent = def.title;

      const { ctx, w, h } = prepCanvas(canvas);
      const pal = getPalette();
      const narrow = w < 480;
      ctx.clearRect(0, 0, w, h);

      const padL = narrow ? 48 : 68;
      const padR = narrow ? 14 : 26;
      const padT = 26;
      const padB = 34;
      const pw = w - padL - padR;
      const ph = h - padT - padB;
      const yr0 = 2026, yr1 = 2060;
      const xOf = (yr) => padL + ((yr - yr0) / (yr1 - yr0)) * pw;
      const minL = Math.log10(def.yMin), maxL = Math.log10(def.yMax);
      const yOf = (val) => {
        const l = Math.max(minL, Math.min(maxL, Math.log10(Math.max(1e-25, val))));
        return padT + (1 - (l - minL) / (maxL - minL)) * ph;
      };

      // 5-15 yr Lab -> Fab lag translucent window (2031-2041) — label tucked cleanly at bottom!
      const lagX0 = xOf(2031), lagX1 = xOf(2041);
      ctx.fillStyle = hexToRgba(pal.muted, pal.isDay ? 0.075 : 0.065);
      ctx.fillRect(lagX0, padT, lagX1 - lagX0, ph);
      ctx.fillStyle = pal.faint;
      ctx.font = `${narrow ? 9 : 10}px ui-monospace, SFMono-Regular, Menlo, monospace`;
      ctx.textAlign = 'center';
      ctx.fillText(narrow ? '5–15 yr lag' : '5–15 yr lab→fab lag', (lagX0 + lagX1) * 0.5, padT + ph - 9);

      // Horizontal log gridlines
      def.yTicks.forEach((tv) => {
        const y = yOf(tv);
        ctx.beginPath();
        ctx.moveTo(padL, y);
        ctx.lineTo(w - padR, y);
        ctx.strokeStyle = pal.plotAxis;
        ctx.lineWidth = 0.8;
        ctx.stroke();
        ctx.fillStyle = pal.faint;
        ctx.font = '10px ui-monospace, SFMono-Regular, Menlo, monospace';
        ctx.textAlign = 'right';
        ctx.fillText(
          def.unit === '$/GB' ? `$${fmtCompact(tv, 0)}` : def.unit === 'J/bit' || def.unit === 'tok' ? fmtSci(tv, 1).replace('1×', '') : fmtCompact(tv, 0),
          padL - 8,
          y + 3
        );
      });

      // X axis ticks (sparse on narrow mobile so labels never crowd)
      const xYears = narrow ? [2026, 2036, 2048, 2060] : [2026, 2030, 2035, 2040, 2045, 2050, 2055, 2060];
      xYears.forEach((yr) => {
        const x = xOf(yr);
        ctx.beginPath();
        ctx.moveTo(x, padT + ph);
        ctx.lineTo(x, padT + ph + 5);
        ctx.strokeStyle = pal.tickBase;
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.fillStyle = pal.faint;
        ctx.font = '10.5px ui-monospace, SFMono-Regular, Menlo, monospace';
        ctx.textAlign = yr === 2026 ? 'left' : yr === 2060 ? 'right' : 'center';
        ctx.fillText(String(yr), x, h - 10);
      });

      // Reference target lines w/ subtle bg pill behind text so lines never strike through labels
      def.refs.forEach((rf) => {
        if (rf.y < def.yMin || rf.y > def.yMax) return;
        const y = yOf(rf.y);
        const c = pal[rf.colorKey];
        ctx.beginPath();
        ctx.setLineDash([4, 4]);
        ctx.moveTo(padL, y);
        ctx.lineTo(w - padR, y);
        ctx.strokeStyle = hexToRgba(c, pal.isDay ? 0.65 : 0.58);
        ctx.lineWidth = 1.1;
        ctx.stroke();
        ctx.setLineDash([]);
        const lbl = narrow
          ? rf.label.replace('Brain ', '').replace(' · ', ' ').replace(' TOP/J', '')
          : rf.label;
        ctx.font = `600 ${narrow ? 9.2 : 10}px ui-monospace, SFMono-Regular, Menlo, monospace`;
        const tw = ctx.measureText(lbl).width;
        ctx.fillStyle = hexToRgba(pal.bg, 0.86);
        ctx.fillRect(w - padR - tw - 6, y - 14, tw + 6, 12);
        ctx.fillStyle = c;
        ctx.textAlign = 'right';
        ctx.fillText(lbl, w - padR - 3, y - 5);
      });

      // Compute trajectory curve + uncertainty envelope
      const maxSteps = Math.max(2, Math.floor(68 * drawProg));
      const years = [];
      for (let i = 0; i <= maxSteps; i++) {
        years.push(yr0 + (i / 68) * (yr1 - yr0));
      }
      const valAt = (yr, rate) => {
        const dt = yr - yr0;
        let v = def.startVal * Math.pow(rate, dt);
        // Physical ceiling clamps so charts stay realistic
        if (layer === 'compute' && scenario !== 'stacked') {
          v = Math.min(v, 5e4); // practical irreversible CMOS ceiling visual hint
        }
        return v;
      };

      const seriesColor = scenario === 'stacked' ? pal.humanity : pal.ai;

      // Uncertainty envelope polygon
      ctx.beginPath();
      years.forEach((yr, i) => {
        const y = yOf(valAt(yr, sc.hi));
        if (i === 0) ctx.moveTo(xOf(yr), y);
        else ctx.lineTo(xOf(yr), y);
      });
      for (let i = years.length - 1; i >= 0; i--) {
        ctx.lineTo(xOf(years[i]), yOf(valAt(years[i], sc.lo)));
      }
      ctx.closePath();
      ctx.fillStyle = hexToRgba(seriesColor, pal.isDay ? 0.14 : 0.16);
      ctx.fill();

      // Primary trajectory line
      ctx.beginPath();
      if (scenario === 'stacked') ctx.setLineDash([6, 4]);
      years.forEach((yr, i) => {
        const y = yOf(valAt(yr, sc.mid));
        if (i === 0) ctx.moveTo(xOf(yr), y);
        else ctx.lineTo(xOf(yr), y);
      });
      ctx.strokeStyle = seriesColor;
      ctx.lineWidth = 2.4;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.stroke();
      ctx.setLineDash([]);

      // Quantization ceiling callout dot (compute layer only)
      if (def.quantCapYear && drawProg > 0.18) {
        const qx = xOf(def.quantCapYear);
        const qy = yOf(valAt(def.quantCapYear, sc.mid));
        ctx.beginPath();
        ctx.arc(qx, qy, 4.5, 0, Math.PI * 2);
        ctx.fillStyle = pal.humanity;
        ctx.fill();
        ctx.fillStyle = pal.humanity;
        ctx.font = '600 9.5px ui-monospace, SFMono-Regular, Menlo, monospace';
        ctx.textAlign = 'left';
        ctx.fillText('1-bit quantization ceiling', qx + 8, Math.max(padT + 26, qy + 14));
      }

      // Hover crosshair + tooltip
      if (hoverYear != null) {
        const hx = xOf(hoverYear);
        const mv = valAt(hoverYear, sc.mid);
        const lov = valAt(hoverYear, sc.lo);
        const hiv = valAt(hoverYear, sc.hi);
        const hy = yOf(mv);
        ctx.beginPath();
        ctx.moveTo(hx, padT);
        ctx.lineTo(hx, padT + ph);
        ctx.strokeStyle = hexToRgba(pal.textSoft, 0.35);
        ctx.lineWidth = 1;
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(hx, hy, 4.5, 0, Math.PI * 2);
        ctx.fillStyle = seriesColor;
        ctx.fill();

        const landNote = (layer === 'compute' && mv > 3.48e8)
          ? '<div class="nr-tt-note">Exceeds 300 K Landauer floor (348M TOP/J) — task-level algo gain only.</div>'
          : (mv > def.yMax ? '<div class="nr-tt-note">Above chart ceiling (clamped on axis).</div>' : '');
        tooltip.innerHTML =
          `<div style="font-weight:700;color:${pal.text};margin-bottom:4px;">Year ${Math.round(hoverYear)}</div>` +
          `<div class="nr-tt-row"><span class="nr-tt-left"><span class="nr-tt-dot" style="background:${seriesColor};"></span>Mid</span><strong style="white-space:nowrap;">${fmtY(mv, def.unit)}</strong></div>` +
          `<div class="nr-tt-row" style="opacity:0.8;gap:8px;"><span>Band</span><span style="text-align:right;">${fmtY(def.invert ? hiv : lov, def.unit)} – ${fmtY(def.invert ? lov : hiv, def.unit)}</span></div>` +
          landNote;
        const tipW = 240;
        const leftPx = hx + 14 + tipW > w ? hx - tipW - 14 : hx + 14;
        tooltip.style.left = `${Math.max(8, leftPx)}px`;
        tooltip.style.top = `${Math.max(8, Math.min(h - 110, hy - 36))}px`;
        tooltip.classList.add('is-visible');
      } else {
        tooltip.classList.remove('is-visible');
      }

      // Summary strip below chart
      const sum = document.getElementById('timeline-summary');
      sum.innerHTML = '';
      let milestone = 'See target band';
      if (layer === 'compute') {
        milestone = scenario === 'hw'
          ? `~${Math.round(T.hardware_only_post_dennard.moderate_1p40x_yr.year_500_TOP_J)} (500 TOP/J)`
          : scenario === 'cons'
            ? `~${Math.round(T.hardware_only_post_dennard.conservative_1p25x_yr.year_500_TOP_J)} (500 TOP/J)`
            : `~${Math.round(2026 + T.stacked_hw_plus_algo_effective_capability_per_W.mid_1p30_x_2p83.yrs_to_187p5x)} (task-level)`;
      } else if (layer === 'net') {
        milestone = '0.5–1 pJ/b CPO · 2026–2038';
      } else if (layer === 'sample') {
        milestone = 'Open grand challenge';
      } else if (layer === 'dna_arch') {
        milestone = '$1–10/GB target · 2030–2045';
      } else if (layer === 'dna_write') {
        milestone = 'Silica 10.1 nJ/b · Enzymatic next';
      }

      [
        ['2026 Anchor', fmtY(def.startVal, def.unit)],
        ['Est. Crossing / Window', milestone],
        ['Key Caveat', sc.note],
      ].forEach(([k, v]) => {
        sum.appendChild(el('div', {}, [
          el('div', { className: 'nr-stat-k', textContent: k }),
          el('div', { style: 'font-size:13.5px;color:var(--text-soft);margin-top:3px;line-height:1.45;', textContent: v }),
        ]));
      });
    }

    let drawRaf = null;
    let chartInView = typeof IntersectionObserver !== 'function';

    function animateDraw() {
      if (drawRaf != null) {
        cancelAnimationFrame(drawRaf);
        drawRaf = null;
      }
      if (REDUCED_MOTION || !chartInView) {
        drawProg = 1;
        renderChart();
        return;
      }
      drawProg = 0.04;
      const start = performance.now();
      const dur = 680;
      const step = (ts) => {
        drawRaf = null;
        if (!chartInView) return;
        const u = Math.min(1, (ts - start) / dur);
        drawProg = 1 - Math.pow(1 - u, 3);
        renderChart();
        if (u < 1) drawRaf = requestAnimationFrame(step);
      };
      drawRaf = requestAnimationFrame(step);
    }

    canvas.addEventListener('pointermove', (e) => {
      const r = canvas.getBoundingClientRect();
      const padL = 68, padR = 26;
      const frac = Math.max(0, Math.min(1, (e.clientX - r.left - padL) / (r.width - padL - padR)));
      hoverYear = 2026 + frac * (2060 - 2026);
      renderChart();
    });
    canvas.addEventListener('pointerleave', () => {
      hoverYear = null;
      renderChart();
    });

    wireSeg('seg-layer', (v) => { layer = v; animateDraw(); });
    wireSeg('seg-scenario', (v) => { scenario = v; animateDraw(); });
    window.addEventListener('resize', renderChart, { passive: true });
    themeListeners.push(renderChart);

    // Pause/cancel draw frames when offscreen; trigger draw once scrolled into view
    if (typeof IntersectionObserver === 'function' && !REDUCED_MOTION) {
      let played = false;
      const io = new IntersectionObserver((entries) => {
        chartInView = entries.some((e) => e.isIntersecting);
        if (!chartInView && drawRaf != null) {
          cancelAnimationFrame(drawRaf);
          drawRaf = null;
        }
        if (!played && chartInView) {
          played = true;
          animateDraw();
        }
      }, { threshold: 0.12 });
      io.observe(canvas);
      renderChart();
    } else {
      animateDraw();
    }

    // Frontier Tech Roadmap Ledger (verified windows + catches!)
    const roadmapWrap = document.getElementById('frontier-roadmap');
    roadmapWrap.innerHTML = '';
    const extraFront = [
      { win: '2026–2029', name: 'FP4 / Ternary BitNet b1.58 + HBM4 + NVLink 6', spec: '5–20 TOP/J sys · NVLink 6 = 3.6 TB/s/GPU', catch: 'One-time precision bonus saturates; Rubin NVFP4 real-world is ~4.7–8.2 TOP/J before ternary.', conf: 'official' },
      { win: '2026–2038', name: 'CPO, TSMC COUPE & Hollow-Core Fiber', spec: '0.5–1 pJ/bit shoreline · COUPE 3.2 → 51.2 Tbps · 0.997c', catch: 'Still ~10⁶× above 1 photon/bit; Azure DNANF saves 1.5 µs/km (NYC–London GC 27.3→18.6 ms).', conf: 'official' },
      { win: '2028–2035', name: 'Project Silica & Borosilicate Glass (Nature Feb 2026)', spec: '4.84 TB fused (10.1 nJ/b) · 2.02 TB boro (8.85 nJ/b) · >10,000 yr', catch: 'WORM archival only; full laser wall-plug overhead higher than optical write energy.', conf: 'peer-reviewed' },
      { win: '2026–2040', name: 'Event-Driven Neuromorphic (Intel Hala Point)', spec: '20 POp/s @ 2.6 kW · >15 TOPS/W DNN at lower draw', catch: 'Mapping dense Transformers remains hard; CMOS switching base still bounds dense ops.', conf: 'official' },
      { win: '2028–2040', name: 'Analog In-Memory Computing (RRAM / PCM)', spec: '60–150 TOP/J macro (ISSCC 2024–26)', catch: 'Full-chip drops 2–5× lower due to 50–70% ADC/DAC power penalty + drift & endurance.', conf: 'peer-reviewed' },
      { win: '2030–2045', name: 'Enzymatic TdT DNA Synthesis + Nanopore', spec: '$1–10/GB target · 10³–10⁴× SSD density', catch: 'Cycle time 10–20 s/nt; commercial sequencing still ~$30/Gb today (reagents ~$1.5–10/Gb).', conf: 'third-party-est' },
      { win: '2032–2045', name: 'Photonic Tensor Cores (MZI / Microring)', spec: '100–1,000 TOP/J optical core only', catch: 'Excludes DAC/ADC, 10–30% laser wall-plug efficiency, and large waveguide area per weight.', conf: 'projected-range' },
      { win: '2027–2040', name: 'Thermodynamic / Probabilistic TSUs (Extropic / Normal)', spec: 'Extropic Z1 & Normal CN101 sampling/diffusion ASICs', catch: 'Targets stochastic sampling—not general dense deterministic Transformer GEMMs.', conf: 'projected-range' },
      { win: '2035–2055+', name: 'Reversible / Adiabatic CMOS', spec: '500–10,000+ TOP/J (only path past Landauer)', catch: 'Resonant power clocks, slower switching speeds, and substantial area overhead.', conf: 'projected-range' },
      { win: '2035–2055+', name: 'Superconducting RSFQ / AQFP (4 K)', spec: '10,000 TOP/J chip → 10–33 TOP/J wall-plug', catch: '300–1,000× 4 K Carnot cryo-refrigeration penalty collapses it below a 20 W room-temp brain!', conf: 'peer-reviewed' },
    ];
    extraFront.forEach((f) => {
      roadmapWrap.appendChild(
        el('div', { className: 'nr-roadmap-row' }, [
          el('span', { className: 'nr-roadmap-win', textContent: f.win }),
          el('div', { className: 'nr-roadmap-name' }, [
            document.createTextNode(f.name),
            el('span', { className: 'nr-roadmap-spec', textContent: f.spec }),
          ]),
          el('div', { className: 'nr-roadmap-catch', textContent: f.catch }),
          el('span', { className: `nr-badge ${badgeClass(f.conf)}`, textContent: badgeText(f.conf) }),
        ])
      );
    });
  }

  // ------------------------------------------------------------------------
  // 10. Section 05: 6 Capability Bands with Animated Hairline Micro-Gauges
  // ------------------------------------------------------------------------
  function initCapabilities() {
    const wrap = document.getElementById('capabilities-grid');
    if (!wrap) return;
    wrap.innerHTML = '';
    const caps = [
      { idx: '01', title: 'Daily Life, Phones & Laptops', life: 'Smart assistants run offline inside phones, laptops, or glasses — instant, silent, private, and cool.', ceo: 'Cuts cloud costs and latency; value shifts from renting tokens to on-device experience.', metric: '1–5 W offline', pct: 76, color: 'var(--series-bio)' },
      { idx: '02', title: 'Helpful Robots', life: 'Home, warehouse, and rescue robots move all day on normal batteries — no backpack servers or Wi-Fi tether.', ceo: 'Unlocks practical automation wherever safety and dexterity pass real-world tests.', metric: '1–20 W mobile', pct: 72, color: 'var(--series-bio)' },
      { idx: '03', title: 'Medicine & Science', life: 'Faster drug discovery, personalized care, and simulations solving problems that once took lifetimes.', ceo: 'Research scales by aiming parallel thought at verifiable lab experiments (1 yr in <9 hrs).', metric: '50M minds / GW', pct: 92, color: 'var(--series-ai)' },
      { idx: '04', title: 'Power Grids & Infrastructure', life: 'AI stops competing as fiercely with homes and schools for the same local substations and water cooling.', ceo: 'Eases the terawatt grid wall — though rebound demand keeps total usage climbing.', metric: '187.5× relief', pct: 84, color: 'var(--series-ai)' },
      { idx: '05', title: 'Work & Management', life: 'Routine drafting, triage, and coding fade into background helpers; care, craft, and judgment stay human.', ceo: 'Scarcity flips from compute budgets to trusted data, verification, accountability, and taste.', metric: 'Human judgment', pct: 66, color: 'var(--series-humanity)' },
      { idx: '06', title: 'Lifelong Archives', life: 'Family history, books, films, and science sit safely for millennia with no spinning drives or backups.', ceo: 'Cold-storage electricity and migration cycles drop toward zero for regulated archives.', metric: '>10,000 yr · 0 W', pct: 96, color: 'var(--series-physics)' },
      { idx: '07', title: 'Brain Implants & Prosthetics', life: 'Safer, thinner medical devices help restore speech, sight, or movement without warming living tissue.', ceo: 'Opens long-duration clinical neurology devices inside strict thermal safety envelopes.', metric: '≤14 mW/cm³', pct: 68, color: 'var(--series-humanity)' },
      { idx: '08', title: 'Space Exploration', life: 'Rovers and probes think for themselves instead of waiting 20+ minutes for instructions from Earth.', ceo: 'Off-grid autonomy unlocks outer-planet science and disaster comms on minimal power.', metric: '~20 W class', pct: 62, color: 'var(--series-physics)' },
    ];
    caps.forEach((c) => {
      wrap.appendChild(
        el('div', { className: 'nr-cap-band' }, [
          el('span', { className: 'nr-cap-idx', textContent: c.idx }),
          el('div', {}, [
            el('h3', { className: 'nr-cap-title', textContent: c.title }),
            el('p', { className: 'nr-cap-dual' }, [el('strong', { textContent: 'Everyday' }), document.createTextNode(c.life)]),
            el('p', { className: 'nr-cap-dual' }, [el('strong', { textContent: 'Leadership' }), document.createTextNode(c.ceo)]),
          ]),
          el('div', { className: 'nr-cap-gauge-wrap' }, [
            el('div', { className: 'nr-cap-gauge-top' }, [
              el('span', { textContent: 'Verified anchor' }),
              el('strong', { textContent: c.metric }),
            ]),
            el('div', { className: 'nr-micro-gauge' }, [
              el('div', { className: 'nr-micro-gauge-fill', style: `width:${c.pct}%;background:${c.color};` }),
            ]),
          ]),
        ])
      );
    });
  }

  // ------------------------------------------------------------------------
  // 11. Methodology, Audit Corrections, Uncertainties & Sources Ledger
  // ------------------------------------------------------------------------
  function initMethodologyAndSources() {
    // Confidence legend + boundaries
    const mb = document.getElementById('methodology-body');
    const cl = D.metadata.confidence_legend;
    mb.innerHTML = '';
    const ul = el('ul', { className: 'nr-conf-list' });
    Object.entries(cl).forEach(([k, v]) => {
      ul.appendChild(el('li', { className: 'nr-conf-row' }, [
        el('span', { className: `nr-badge ${badgeClass(k)}`, textContent: badgeText(k) }),
        el('span', { textContent: v }),
      ]));
    });
    mb.appendChild(ul);
    mb.appendChild(el('p', { style: 'margin:10px 0 0;font-size:13.5px;' }, [
      el('strong', { style: 'color:var(--text-soft);', textContent: 'Accounting & Quantum Boundaries: ' }),
      document.createTextNode(
        `Primary scaling uses 8.2B (late 2024/2025 baseline) with 8.3B UN WPP mid-2026 toggle (+1.22%). Silicon comparisons apply MFU 40% and 1.35× chip-to-system overhead (or PUE 1.15 on rack envelopes). Quantum communication note: Holevo's bound caps an unentangled qubit at ≤1 classical bit; superdense coding reaches 2 bits with pre-shared entanglement; the no-communication theorem forbids faster-than-light signaling.`
      ),
    ]));

    // Audit Corrections (FIX-01..FIX-14)
    const auditList = document.getElementById('audit-list');
    document.getElementById('audit-count').textContent = `${D.audit_discrepancies_caught_and_fixed.length} fixes`;
    D.audit_discrepancies_caught_and_fixed.forEach((f) => {
      const sevCls = f.severity === 'critical' ? 'nr-sev-crit' : f.severity === 'moderate' ? 'nr-sev-mod' : 'nr-sev-minor';
      auditList.appendChild(el('div', { className: 'nr-audit-row' }, [
        el('span', { className: 'nr-mono', style: 'color:var(--text-soft);font-weight:700;', textContent: f.id }),
        el('span', { className: `nr-mono ${sevCls}`, style: 'font-size:11px;text-transform:uppercase;', textContent: f.severity }),
        el('span', { className: 'nr-audit-msg', textContent: f.summary }),
      ]));
    });

    // Open uncertainties
    const uList = document.getElementById('uncertainties-list');
    document.getElementById('uncert-count').textContent = `${D.open_uncertainties.length} items`;
    D.open_uncertainties.forEach((u) => {
      uList.appendChild(el('li', { style: 'margin-bottom:6px;', textContent: u }));
    });

    // Primary sources ledger
    const sList = document.getElementById('sources-list');
    document.getElementById('sources-count').textContent = `${D.sources_index.length} sources`;
    D.sources_index.forEach((s, idx) => {
      sList.appendChild(
        el('li', { className: 'nr-source-item', id: s.id }, [
          el('span', { className: 'nr-src-num', textContent: `[${idx + 1}]` }),
          el('div', {}, [
            el('a', {
              href: s.url,
              className: 'nr-src-link',
              target: '_blank',
              rel: 'noopener noreferrer',
              textContent: s.label,
            }),
            el('span', { className: 'nr-src-cat', textContent: s.category }),
          ]),
          el('span', { className: `nr-badge ${badgeClass(s.confidence)}`, textContent: badgeText(s.confidence) }),
        ])
      );
    });
  }

  // ------------------------------------------------------------------------
  // Boot
  // ------------------------------------------------------------------------
  function boot() {
    initThemeAndPointer();
    hydrateStaticText();
    initHeroCanvas();
    initExplainerVisuals();
    initLandauerExplorer();
    initHumanComparator();
    initInversionBars();
    initHumanitySection();
    initTimelineSection();
    initCapabilities();
    initMethodologyAndSources();
    initAddendaTables();
    initNavAndRulers();

    // Re-measure pill gliders & canvases cleanly when Appendix expands
    const appDet = document.getElementById('appendix-details');
    if (appDet) {
      appDet.addEventListener('toggle', () => {
        if (appDet.open) {
          requestAnimationFrame(() => {
            initSegmentedControls();
            window.dispatchEvent(new Event('resize'));
          });
        }
      });
    }
    requestAnimationFrame(initSegmentedControls);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
