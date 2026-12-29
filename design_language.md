# Dhruv Barochiya — Nocturne Ruler Design Language & Brand System

> Single reusable source of truth for `dhruvbarochiya.com`, **Technical Glitch** (Substack), GitHub (`dbarochiya`), X (`@dhruvbarochiya`), LinkedIn, side projects (`AutoLens`, `Asset Analyzer`, `PromptVault`), print collateral, and metallic CR80 NFC cards.
>
> Deterministic generator: [`scripts/generate-lorenz.js`](./scripts/generate-lorenz.js) · Site builder: [`scripts/build.js`](./scripts/build.js) · Stylesheet: [`src/assets/styles.css`](./src/assets/styles.css)
>
> Visual QA: Approved across all 21 active `brand_kit/` assets, 11 `brand_kit/substack/` assets, and web/PWA icons (`public/`). File sizes use binary `KB` (`1 KB = 1,024 B`).

---

## 1. Visual Philosophy, Voice & Tone ("Quiet Engineering + Living Math")

- **Structure:** High-contrast editorial minimalism — hairline rules, `tabular-nums` monospaced index columns, generous breathing room, zero heavy card boxes.
- **Signature Motifs:**
  1. **Ruler Tick Scale:** 16 vertical graduation ticks above primary navigation (`#nr-ticks`), reacting to pointer/active tab state (`scaleY(0.3333)` base → `0.6667` near → `1.0` hit). Brand marks echo this with a `24`-tick orbital dial (`r = 450` in `1000×1000` viewBox) and banner/card horizontal hairlines (`17–25` ticks).
  2. **The Lorenz Attractor:** Real chaotic phase-space trajectory in the front **`x-z` butterfly view** — deterministic yet alive, representing systems engineering, feedback loops, and signal emerging from noise.
  3. **Three-Voice Typography:** Crisp geometric sans for names/titles, italic editorial serif for warmth/sub-lines and article titles, and monospaced metadata for dates, eyebrows, badges, and coordinates.
- **Voice & Copy Rules:**
  - Human, crisp, technical, zero hype. Lead with what you built and why; never invent buzzwords or internal project names.
  - **Core copy (`data/site.json`):**
    - Eyebrow (Home): `+ PLATFORM · AI & TOOLING` (subpages render `+ DHRUV BAROCHIYA`; `x-banner-xz-1500x500` uses `+ PLATFORM · AI SYSTEMS · TOOLING`).
    - Hero tagline: `platforms, AI systems & tooling.`
    - Site meta description (`206` chars — trim to `≤155` chars for Substack SEO): *"Senior Software Engineer at Hewlett Packard Enterprise (HPE) building internal developer platforms, DevOps/CI infrastructure, and an AI knowledge (RAG) platform powered by context engineering and MCP tools."*
    - Newsletter (`data/writing.json`): **Technical Glitch by Dhruv** (`https://dbarochiya.substack.com/`) — *"Writing about technology, people, and their interactions — especially when it goes sideways."*
    - Recommended Substack one-line description (`81` chars): *"Notes on internal platforms, AI systems, tooling, and when software meets people."*
- **Canonical sources:** [`data/site.json`](./data/site.json) · [`data/writing.json`](./data/writing.json)

---

## 2. Color Tokens (Verified from `src/assets/styles.css` + WCAG 2.1 Ratios)

All contrast ratios below are computed directly against each theme's `--bg` (or `--code-bg` / solid button fill as noted). Solid opaque colors are verified exact; translucent `rgba()` layers derive their hue from the listed base color.

### Night Mode — Default (`html[data-theme="night"]`, `color-scheme: dark`)

| Token | Value | Contrast | Use |
| :--- | :--- | :--- | :--- |
| `--bg` | `#090a0e` | — | Canvas background (deep obsidian, never pure `#000`) |
| `--surface` | `rgba(255, 255, 255, 0.032)` | — | Quiet control fills (nav pill, search bar, callouts) |
| `--surface-hover` | `rgba(255, 255, 255, 0.042)` | — | Row hover & clear-button highlight |
| `--control-shadow` | `none` | — | Flat control elevation in Night mode |
| `--text` | `#ffffff` | `19.79:1` on `#090a0e` | Primary titles |
| `--text-soft` | `#f4f4f5` | `18.00:1` on `#090a0e` | Sub-page headers, body base, brand wordmarks |
| `--body` | `#d4d4d8` | `13.39:1` on `#090a0e` | Long-form article prose |
| `--muted` | `#a1a1aa` | `7.72:1` on `#090a0e` | Summaries, secondary nav, blog badges |
| `--faint` | `#8b8b96` | `5.87:1` on `#090a0e` | Dates, metadata, footer base, placeholders (AA pass) |
| `--rule` | `rgba(255, 255, 255, 0.11)` | — | Primary section dividers, control borders |
| `--rule-soft` | `rgba(255, 255, 255, 0.075)` | — | Stream row hairlines |
| `--accent` | `#34d399` | `10.29:1` on `#090a0e` | Active pill glider, CTAs, pulse dot, rule accents |
| `--accent-text` | `#34d399` | `10.29:1` on `#090a0e` | Links, eyebrows, build badges, italic serif tagline |
| `--accent-ink` | `#090a0e` | `10.29:1` on `#34d399` | Text on solid `--accent` buttons/pills (AAA pass) |
| `--accent-glow` | `rgba(52, 211, 153, 0.34)` | — | Active tick, glider, and CTA glow |
| `--tick-base` | `rgba(255, 255, 255, 0.20)` | — | Resting ruler ticks |
| `--tick-near` | `rgba(52, 211, 153, 0.52)` | — | Adjacent ruler ticks on hover/selection |
| `--amber` | `#fbbf24` | `11.85:1` on `#090a0e` | External/Substack badge, archive callout border |
| `--shade-a` | `rgba(52, 211, 153, 0.095)` | — | Outer viewport pointer radial gradient |
| `--shade-b` | `rgba(56, 189, 248, 0.045)` | — | Inner viewport pointer radial gradient |
| `--bar-bg` | `rgba(9, 10, 14, 0.86)` | — | Sticky topbar glass fill (`backdrop-filter: blur(12px)`) |
| `--code-bg` | `#07090d` | — | Code block & build snippet background |
| `--code-head` | `rgba(255, 255, 255, 0.04)` | — | Code block header bar |
| `--code-text` | `#e5e7eb` | `16.09:1` on `#07090d` | Code block text |
| `--snip-text` | `#a7f3d0` | `15.54:1` on `#07090d` | Build accordion snippet text |
| `--plot-ghost` | `rgba(52, 211, 153, 0.24)` | — | Faint canvas trace / ghost curve |
| `--plot-line` | `rgba(52, 211, 153, 0.94)` | — | Primary live canvas curve |
| `--plot-alt` | `rgba(56, 189, 248, 0.72)` | `9.24:1` solid `#38bdf8` | Secondary canvas curve (sky-cyan) |
| `--plot-warm` | `rgba(251, 191, 36, 0.70)` | `11.85:1` solid `#fbbf24` | Warm tertiary canvas accent |
| `--plot-axis` | `rgba(255, 255, 255, 0.11)` | — | Live canvas crosshairs |
| `--plot-ring` | `rgba(255, 255, 255, 0.08)` | — | Live canvas polar rings |
| `--focus-ring` | `rgba(52, 211, 153, 0.55)` | — | `:focus-visible` `2px` outline |

### Day Mode (`html[data-theme="day"]`, `color-scheme: light`)

| Token | Value | Contrast | Use |
| :--- | :--- | :--- | :--- |
| `--bg` | `#f6f6f2` | — | Warm architectural stone canvas (never blinding `#fff`) |
| `--surface` | `#ffffff` | — | Elevated controls, search bar, callouts |
| `--surface-hover` | `rgba(9, 10, 14, 0.04)` | — | Row hover highlight |
| `--control-shadow` | `0 1px 3px rgba(9, 10, 14, 0.065), 0 1px 1px rgba(9, 10, 14, 0.04)` | — | Subtle tactile elevation on light stone |
| `--text` | `#090a0e` | `18.26:1` on `#f6f6f2` | Primary titles |
| `--text-soft` | `#111317` | `17.16:1` on `#f6f6f2` | Sub-page headers, brand wordmarks |
| `--body` | `#27272a` | `13.75:1` on `#f6f6f2` | Long-form article prose |
| `--muted` | `#52525b` | `7.13:1` on `#f6f6f2` | Summaries, secondary nav |
| `--faint` | `#686872` | `5.09:1` on `#f6f6f2` | Dates, metadata, placeholders (AA pass) |
| `--rule` | `rgba(9, 10, 14, 0.14)` | — | Primary section dividers |
| `--rule-soft` | `rgba(9, 10, 14, 0.09)` | — | Stream row hairlines |
| `--accent` | `#047857` | `5.06:1` on `#f6f6f2` | Deep emerald primary button/glider fill |
| `--accent-text` | `#047857` | `5.06:1` on `#f6f6f2` | Links, eyebrows, build badges, italic serif tagline |
| `--accent-ink` | `#ffffff` | `5.48:1` on `#047857` | Text on solid `#047857` buttons (AA pass) |
| `--accent-glow` | `rgba(4, 120, 87, 0.30)` | — | Active tick, glider, and CTA shadow |
| `--tick-base` | `rgba(9, 10, 14, 0.22)` | — | Resting ruler ticks |
| `--tick-near` | `rgba(5, 150, 105, 0.58)` | — | Adjacent ruler ticks on hover/selection |
| `--amber` | `#c2410c` | `4.78:1` on `#f6f6f2` | External/Substack badge, archive callout (AA pass) |
| `--shade-a` | `rgba(16, 185, 129, 0.105)` | — | Outer viewport pointer radial gradient |
| `--shade-b` | `rgba(255, 255, 255, 0.80)` | — | Inner viewport pointer radial gradient |
| `--bar-bg` | `rgba(246, 246, 242, 0.90)` | — | Sticky topbar glass fill |
| `--code-bg` | `#11141a` | — | Dark code island inside Day mode |
| `--code-head` | `rgba(255, 255, 255, 0.06)` | — | Code block header bar |
| `--code-text` | `#f3f4f6` | `16.76:1` on `#11141a` | Code block text |
| `--snip-text` | `#6ee7b7` | `12.10:1` on `#11141a` | Build accordion snippet text |
| `--plot-ghost` | `rgba(5, 150, 105, 0.24)` | — | Faint canvas trace |
| `--plot-line` | `#047857` | `5.06:1` on `#f6f6f2` | Primary live canvas curve |
| `--plot-alt` | `rgba(2, 132, 199, 0.72)` | `3.78:1` solid `#0284c7` | Decorative secondary canvas curve (non-text; AA UI pass) |
| `--plot-warm` | `rgba(194, 65, 12, 0.68)` | `4.78:1` solid `#c2410c` | Decorative warm canvas curve |
| `--plot-axis` | `rgba(9, 10, 14, 0.13)` | — | Live canvas crosshairs |
| `--plot-ring` | `rgba(9, 10, 14, 0.09)` | — | Live canvas polar rings |
| `--focus-ring` | `rgba(5, 150, 105, 0.5)` | — | `:focus-visible` `2px` outline |

### Syntax Highlighting & Export-Only Brand Palette Tokens (Not `:root` CSS vars)

- **Code tokens** (rendered on `--code-bg`, `#07090d` Night / `#11141a` Day): `.tk-c` `#7c8594` italic (`5.35:1` on `#07090d`), `.tk-s` `#6ee7b7` (`13.07:1`), `.tk-k` `#7dd3fc` (`11.95:1`), `.tk-p` `#fbbf24` (`11.94:1`), `.tk-n` `#c4b5fd` (`10.79:1`).
- **Brand export canvas corners** (used only in `scripts/generate-lorenz.js` & `favicon.svg`, **not** CSS variables in `styles.css`):
  - **Emerald dark:** `#0b0e14` → `#050608` (GIFs & Substack OG base `#07090d`, favicon `#141924` → `#06080c`), filament stops `#064e3b → #059669 → #10b981 → #34d399 → #6ee7b7 → #a7f3d0`, hot core `#d1fae5`, subtle sky-cyan accent `#38bdf8`.
  - **Amber-Gold dark** (honors original GitHub mark): obsidian-amber radial `#1a1405` / `#140f04` → `#050608` / `#07090d` (zero maroon shadow tint), stops `#713f12 → #a16207 → #ca8a04 → #eab308 → #fbbf24 → #fef08a`, hot core `#fef9c3`.
  - **Emerald + Gold weave:** emerald `#065f46 → #10b981 → #34d399 → #6ee7b7` woven at high frequency (`18π`) with gold `#a16207 → #eab308 → #fbbf24 → #fde68a` over haze `#0f1408`.
  - **Day / Light export:** stone gradient `#fafaf7` → `#ecece6`, stops `#064e3b → #047857 → #047857 → #059669 → #0f766e` + subtle `#0284c7` accent.
  - **NFC etched metallic:** brushed metal `#141923 → #080a0f → #111722`, stops `#10b981 → #34d399 → #6ee7b7 → #a7f3d0 → #ecfdf5`, accent `#67e8f9`.

---

## 3. Typography, Spacing, Grid & Motion Curves

- **Three-Voice Font Stack:**
  - **Sans (UI & Headings):** `-apple-system, BlinkMacSystemFont, 'Inter', 'Segoe UI', Roboto, Helvetica, Arial, sans-serif`
    - Hero name (`h1.nr-name-title`): `clamp(34px, 5.2vw, 52px)`, `700`, `line-height: 1.07`, `-0.032em`.
    - Hero subtitle (`.nr-hero-sub`): `18px` desktop (`16px` mobile), `400`, `line-height: 1.66` (`1.6`).
    - Stream title (`.nr-title`): `16.5px`, `600`, `line-height: 1.35`; summary (`.nr-sub`): `14px`, `400`, `line-height: 1.54`.
    - Article prose (`.nr-article-body`): `17.5px`, `400`, `line-height: 1.78`.
  - **Editorial Serif (Warmth & Article Titles):** `'Iowan Old Style', 'Palatino Linotype', Palatino, Georgia, serif`
    - Hero italic tagline (`.nr-serif-em`): italic, `500`, `var(--accent-text)`, `-0.01em`.
    - Article `h1.nr-article-title`: `clamp(30px, 4.6vw, 44px)`, `500`, `line-height: 1.15`, `-0.012em`.
    - Sign-off name (`.nr-signoff-name`): italic, `500`, `16.5px`.
  - **Mono (Precision Metadata & Coordinates):** `ui-monospace, 'SFMono-Regular', Menlo, Monaco, Consolas, monospace` with `font-variant-numeric: tabular-nums`.
    - Eyebrow: `12px` (`11.5px` mobile, `11px` `<360px`), `500`, `0.06em` tracking.
    - Group labels (`.nr-group-label`): `12px`, `600`, uppercase, `0.09em` tracking.
    - Row date/badge: `12px` (`500` / `600`); inline code: `0.86em`; code blocks: `12.5px`, `line-height: 1.65`.
- **Spacing, Grid & Breakpoints:**
  - Outer shell container (`.nr-container`): `max-width: 980px`, padding `36px 36px 72px` desktop (`18px max(18px, safe-area) 56px` mobile).
  - Desktop two-rail grid (`.nr-body-grid`): `256px minmax(0, 1fr)`, `column-gap: 44px`; sticky left rail at `top: 28px`, floating Lorenz/math canvas height `184px` (`146px` mobile).
  - Stream row grid (`.nr-row-grid`): `56px minmax(0, 1fr) auto`, `column-gap: 18px`, padding `16px 12px` (`margin: 0 -12px`, `border-radius: 10px`).
  - Article reading column (`.nr-article`): `max-width: 720px`, padding `44px 24px 72px` (`28px 16px 56px` mobile).
  - Responsive breakpoints: `820px` (collapses to single column, reveals mobile formula/actions + IST clock in eyebrow), `359px` (tightens eyebrow, hides clock).
  - Print stylesheet (`@media print`): pure `#ffffff` background, `#000000` titles, `#047857` labels/links, hides `.nr-pointer-shade` and `.no-print`.
- **Motion Physics (GPU-composited `transform` / `opacity` only):**
  - Active pill glider transform: `380ms cubic-bezier(0.34, 1.32, 0.64, 1)`; width: `320ms cubic-bezier(0.22, 1, 0.36, 1)`.
  - Tab press & arrow nudge: `200–220ms cubic-bezier(0.34, 1.56, 0.64, 1)`.
  - Ruler tick scale: `280ms cubic-bezier(0.22, 1, 0.36, 1)` + `240ms ease` color.
  - Row hover slide (`translateX(5px)` + sibling dim `opacity: 0.46`) & accordion (`grid-template-rows`): `220–280ms cubic-bezier(0.22, 1, 0.36, 1)`.
  - Reading progress bar (`.nr-progress-fill`): `80ms linear` `scaleX`.
  - Live status dot (`pulseDot`): `2.4s ease-in-out infinite` (`scale 1 → 1.65`, `opacity 1 → 0.35`).
  - Pointer radial light (`.nr-pointer-shade`): `rAF` lerp factor `0.14` (`finePointer` only).
  - Accessibility & power: `@media (prefers-reduced-motion: reduce)` disables smooth scroll, pulse animation, and transitions; live canvas pauses off-screen and in hidden tabs.

---

## 4. The Lorenz Attractor Mark Specification

All static marks, favicons, animated GIFs, banners, Substack graphics, and laser engravings come from **one deterministic RK4 ODE integration** in [`scripts/generate-lorenz.js`](./scripts/generate-lorenz.js) — never hand-drawn stand-ins.

- **Differential Equations:** `dx/dt = σ(y − x)`, `dy/dt = x(ρ − z) − y`, `dz/dt = xy − βz`
- **Brand Export Integration:** `σ = 10`, `ρ = 28`, `β = 8/3`, initial state `[0.1, 0, 0]`, RK4 step **`dt = 0.004`**, warmup **`4,000` steps**, total **`220,000` steps**.
- **Signature Projection:** Front **`x-z` butterfly plane** (`yaw = 0°`, `pitch = 0°`, vertical axis `−(z − 25)`), matching the original GitHub profile mark.
- **Note on Live Hero Canvas ([`src/assets/app.js`](./src/assets/app.js)):** Runs the same ODE live with lighter real-time budget (`dt = 0.006`, `warmup = 5,600`, `620` sampled points at stride `3`, centered on `z − 25`) with subtle pointer-driven `yaw`/`pitch` tilt, opening before shuffling 11 interactive math animations.

### Density Tiers & Verified Symmetry / Periodicity Metrics

| Tier | Used For | Window (`st`, `len`, `stride`, `pts`) | Lobes (`L/R`) | `xSym` / `topSym` / `botSym` | Extra Symmetry / Closure |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Silk** (`innerEnds`, `antiWhisker`) | Avatars, master SVGs, X banner, NFC card, Substack cover/welcome/OG/email header, GIF backdrop | `74400`, `16500`, `7`, `2358` | `24 / 24` (`47` cross.) | `0.0264` / `0.0242` / `0.0518` | `ptBal=0.0072`, `centSym=0.0044`, `radialSym=0.0099`, `whiskerGap=0.1172` |
| **Print** (`innerEnds`, `antiWhisker`) | Mono SVGs & `2000px` print PNGs | `74200`, `9600`, `6`, `1600` | `15 / 15` (`29` cross.) | `0.0063` / `0.0138` / `0.0138` | `ptBal=0.0313`, `centSym=0.0155`, `radialSym=0.0220`, `whiskerGap=0.0588` |
| **OG** (`balancedThirds`, `innerEnds`) | `FINE_SEGS` in [`lorenz-path.js`](./scripts/lib/lorenz-path.js) (for `build.js` `og-card.png`) | `46200`, `2800`, `5`, `560` | `5 / 5` (`11` cross.) | `0.0048` / `0.0101` / `0.0136` | `ptBal=0.0179`, `centSym=0.0048`, `radialSym=0.0096` |
| **Icon / Comet** (closed periodic `Z`) | `favicon.svg`, app/Substack icons, wordmarks, animated GIF twin comets | `44500`, `770`, `2`, `385` | `2 / 2` (`4` cross.) | `0.0015` / `0.0035` / `0.0040` | `dist=1.5744`, `cos=0.96552`, `ptBal=0.0182`, `whiskerGap=0.0059` |
| **Engrave** (closed periodic `Z`) | `40mm` laser / CNC engraving SVG | `46200`, `2320`, `4`, `580` | `4 / 4` (`8` cross.) | `0.0051` / `0.0102` / `0.0136` | `dist=0.2353`, `cos=0.99993`, `ptBal=0.0069`, `centSym=0.0002` |

### Optical Bloom, Taper, L/R Luminance Balance & Safe-Zone Rules

- **Multi-layer optical bloom (`buildSilkLayers`):** `92–108` overlapping quadratic chunks per silk mark, `mix-blend-mode: screen` on dark canvases (`normal` on stone Day), two Gaussian blur passes (`Haze` `stdDeviation="20"` at `opacity="0.62"` + `Glow` `stdDeviation="5.2"` at `opacity="0.82"`), crisp core filament (`baseWidth 2.05–2.55`), and bright hot-core highlight pass (`0.62 × baseWidth` where `depth > 0.52`).
- **Tapered endpoints (zero blunt cutoff stubs):** `silk` / `print` windows constrain both start and end inside the dense central saddle bridge (`innerEnds`) and apply a smoothstep fade across the first and last **`9%`** (`env < 0.02` skipped). `icon` and `engrave` tiers are **closed quadratic loops (`Z`)** so zero open end-caps exist anywhere.
- **L/R-symmetric energy shading:** Signed `y` correlates ~`+0.88` with `x` in the Lorenz system (previously making the right wing ~`31%` brighter). Final shading uses **L/R-symmetric radial proximity (`|x − 500| / 400`) + vertical position + harmonic shimmer** (`sin(16πu + 0.4)`). Verified 512px pixel mass balance: dark avatars `0.18%–0.43%`, icon `0.38%`, light avatar `4.18%`.
- **Safe-zone scaling:**
  - [`src/assets/favicon.svg`](./src/assets/favicon.svg) keeps **3 exact squircle `<rect x="1.5" .../>` layers** and starts the mark directly with `<path` (never `<g>`) so `toFullBleedIconSvg()` in [`scripts/build.js`](./scripts/build.js) cleanly wraps it in `scale(0.82)` for `apple-touch-icon.png`, `icon-192.png`, and `icon-512.png`.
  - `avatar-icon-512.png` / `substack-logo-*` use `scale(0.84)` (`0.88` on transparent variants) for circle-safe cropping.
- **Animated GIF pipeline (`renderAnimatedGif`):** Twin `180°`-phase comets gliding along the periodic `2L/2R` orbit over the dim (`opMul=0.56`) silk backdrop, wrap-chord guard (`idx < prevIdx` splits path), **`90` frames**, **`30 fps` ffmpeg input** (GIF centisecond delay `30 ms` / `loop=0`), `palettegen=max_colors=256:stats_mode=full` + `paletteuse=dither=sierra2_4a:diff_mode=rectangle`. Verified wrap-seam MAD (`89→0` vs `0→1`): `0.156/0.121` (emerald 512), `0.146/0.115` (gold 512), `0.224/0.166` (substack 256).

### Regeneration Command

```bash
# Requires node, sharp (optionalDependencies), and ffmpeg on PATH for GIFs
BRAND_OUT_DIR=./brand_kit node scripts/generate-lorenz.js && npm run build
```

---

## 5. Animated GIF Support Matrix

| Platform / Surface | Animates as Avatar / Icon? | Recommended Asset |
| :--- | :--- | :--- |
| **Substack** *(Publication Icon & Profile)* | **Yes** *(animates in web, app & Notes)* | [`substack-logo-animated-256.gif`](./brand_kit/substack/substack-logo-animated-256.gif) (`256×256`, `276 KB`) |
| **Discord** *(Avatar)* | **Yes** *(Nitro required)* | [`lorenz-xz-animated-512.gif`](./brand_kit/lorenz-xz-animated-512.gif) *(or [`gold-512`](./brand_kit/lorenz-xz-gold-animated-512.gif))* |
| **GitHub** *(Profile `README.md` Markdown)* | **Yes** *(inside Markdown only)* | [`lorenz-xz-animated-512.gif`](./brand_kit/lorenz-xz-animated-512.gif) *(or [`gold-256`](./brand_kit/lorenz-xz-gold-animated-256.gif))* |
| **GitHub** *(Account Avatar)* | **No** *(flattened to static frame)* | [`avatar-emerald-1024.png`](./brand_kit/avatar-emerald-1024.png) *(or [`avatar-emerald-gold-1024.png`](./brand_kit/avatar-emerald-gold-1024.png) / [`avatar-gold-1024.png`](./brand_kit/avatar-gold-1024.png))* |
| **X (Twitter)** *(Avatar & Header)* | **No** *(rejected/flattened as GIF)* | [`avatar-emerald-1024.png`](./brand_kit/avatar-emerald-1024.png) + [`x-banner-xz-1500x500.png`](./brand_kit/x-banner-xz-1500x500.png) |
| **LinkedIn** *(Avatar)* | **No** *(static only; feed posts allow GIF)* | [`avatar-emerald-1024.png`](./brand_kit/avatar-emerald-1024.png) |
| **Browser Favicon** *(Site Tabs)* | Technically possible, **not recommended** *(throttled in background tabs, distracting, hurts Safari/Google Search crispness)* | Static [`favicon.svg`](./public/favicon.svg) + [`favicon.ico`](./public/favicon.ico) + [`icon-192.png`](./public/icon-192.png) / [`icon-512.png`](./public/icon-512.png) *(live motion lives in the hero 3D canvas)* |

---

## 6. Verified Asset Inventory (Exact Dimensions & File Sizes)

### A. Site Icons & Web Outputs (Repo — rebuilt by `npm run build`)

| File | Dimensions | Size | Notes |
| :--- | :--- | :--- | :--- |
| [`src/assets/favicon.svg`](./src/assets/favicon.svg) | `viewBox 0 0 64 64` | `24 KB` (`24,103 B`) | Source squircle SVG; closed 2L/2R orbit |
| [`public/favicon.svg`](./public/favicon.svg) | `viewBox 0 0 64 64` | `24 KB` (`24,103 B`) | Built browser tab SVG icon |
| [`public/favicon.ico`](./public/favicon.ico) | `16 / 32 / 48` multi-res | `8.0 KB` (`8,183 B`) | PNG-in-ICO container |
| [`public/apple-touch-icon.png`](./public/apple-touch-icon.png) | `180×180` | `30 KB` (`31,182 B`) | Full-bleed `0.82` safe-zone crop |
| [`public/icon-192.png`](./public/icon-192.png) | `192×192` | `34 KB` (`34,516 B`) | PWA `any maskable` |
| [`public/icon-512.png`](./public/icon-512.png) | `512×512` | `132 KB` (`135,210 B`) | PWA `any maskable` |
| [`public/og-card.png`](./public/og-card.png) | `1200×630` | `101 KB` (`102,906 B`) | Built from `FINE_SEGS` in `scripts/build.js`\* |

*\*Follow-up note: `scripts/build.js` `generateOgCard()` currently renders `FINE_SEGS` with fixed flat strokes (`7.2/8/9`) rather than the multi-layer Gaussian bloom silk renderer used in `substack-og-1200x630.png`.*

### B. Common Brand Kit (`brand_kit/` — 21 Active Approved Files)

| Asset | Dimensions / Format | Size | Role |
| :--- | :--- | :--- | :--- |
| [`avatar-emerald-1024.png`](./brand_kit/avatar-emerald-1024.png) | `1024×1024` PNG | `809 KB` (`828,362 B`) | Primary dark emerald/mint avatar (`massDiff=0.43%`) |
| [`avatar-emerald-400.png`](./brand_kit/avatar-emerald-400.png) | `400×400` PNG | `154 KB` (`157,837 B`) | Web-sized emerald avatar |
| [`avatar-gold-1024.png`](./brand_kit/avatar-gold-1024.png) | `1024×1024` PNG | `818 KB` (`837,394 B`) | Amber-gold silk variant (`massDiff=0.24%`) |
| [`avatar-emerald-gold-1024.png`](./brand_kit/avatar-emerald-gold-1024.png) | `1024×1024` PNG | `872 KB` (`892,566 B`) | Emerald+gold weave honoring original mark (`massDiff=0.18%`) |
| [`avatar-light-1024.png`](./brand_kit/avatar-light-1024.png) | `1024×1024` PNG | `579 KB` (`593,344 B`) | Architectural stone Day avatar (`massDiff=4.18%`) |
| [`avatar-icon-512.png`](./brand_kit/avatar-icon-512.png) | `512×512` PNG | `133 KB` (`136,338 B`) | Bold closed-loop circle-safe avatar (`massDiff=0.38%`) |
| [`lorenz-xz-animated-512.gif`](./brand_kit/lorenz-xz-animated-512.gif) | `512×512` GIF (`90f`, `30ms`, `loop=0`) | `746 KB` (`764,165 B`) | Seamless emerald twin-comet loop |
| [`lorenz-xz-gold-animated-512.gif`](./brand_kit/lorenz-xz-gold-animated-512.gif) | `512×512` GIF (`90f`, `30ms`, `loop=0`) | `681 KB` (`697,473 B`) | Seamless amber-gold twin-comet loop |
| [`lorenz-xz-gold-animated-256.gif`](./brand_kit/lorenz-xz-gold-animated-256.gif) | `256×256` GIF (`90f`, `30ms`, `loop=0`) | `242 KB` (`247,512 B`) | Compact amber-gold GIF (README / Substack alt) |
| [`x-banner-xz-1500x500.png`](./brand_kit/x-banner-xz-1500x500.png) | `1500×500` PNG | `281 KB` (`287,779 B`) | X header (lower-left avatar safe zone) |
| [`x-banner-xz-1500x500.svg`](./brand_kit/x-banner-xz-1500x500.svg) | `1500×500` SVG | `198 KB` (`203,000 B`) | Editable vector master for X banner |
| [`lorenz-xz-mark-dark.svg`](./brand_kit/lorenz-xz-mark-dark.svg) | `1000×1000` SVG | `206 KB` (`210,562 B`) | Emerald silk master vector |
| [`lorenz-xz-mark-gold.svg`](./brand_kit/lorenz-xz-mark-gold.svg) | `1000×1000` SVG | `206 KB` (`210,550 B`) | Amber-gold silk master vector |
| [`lorenz-xz-mark-light.svg`](./brand_kit/lorenz-xz-mark-light.svg) | `1000×1000` SVG | `72 KB` (`73,885 B`) | Stone Day silk master vector |
| [`lorenz-xz-mark-mono-black.svg`](./brand_kit/lorenz-xz-mark-mono-black.svg) | `1000×1000` SVG | `37 KB` (`37,967 B`) | Transparent single-color black (`#090a0e`) |
| [`lorenz-xz-mark-mono-white.svg`](./brand_kit/lorenz-xz-mark-mono-white.svg) | `1000×1000` SVG | `37 KB` (`37,967 B`) | Transparent single-color white (`#f4f4f5`) |
| [`lorenz-xz-engraving-40mm.svg`](./brand_kit/lorenz-xz-engraving-40mm.svg) | `40mm×40mm` (`viewBox 1000`) SVG | `14 KB` (`13,905 B`) | Closed 4L/4R laser/CNC engraving path (`stroke 7.2`) |
| [`print-xz-black-2000.png`](./brand_kit/print-xz-black-2000.png) | `2000×2000` PNG | `538 KB` (`550,927 B`) | Transparent black print raster |
| [`print-xz-white-2000.png`](./brand_kit/print-xz-white-2000.png) | `2000×2000` PNG | `549 KB` (`561,908 B`) | Transparent white print raster |
| [`nfc-card-xz-front-cr80.svg`](./brand_kit/nfc-card-xz-front-cr80.svg) | `1070×675` SVG (`85.6×53.98mm` ratio) | `199 KB` (`203,432 B`) | CR80 metallic NFC card front artwork |
| [`nfc-card-xz-front-preview.png`](./brand_kit/nfc-card-xz-front-preview.png) | `1070×675` PNG | `326 KB` (`333,317 B`) | CR80 metallic NFC card proof |

> **Legacy files note:** Older pre-rebuild files (`avatar-dark-*`, `avatar-mark-1024.png`, `lorenz-animated-*`, `lorenz-mark-*`, `nfc-card-front-*`, `print-mark-*`, `x-banner-1500x500.*`) still sit in `brand_kit/` untouched for reference — **do not upload those**; always use the approved `avatar-emerald-*` / `avatar-gold-*` / `avatar-light-*` / `avatar-icon-*` / `*-xz-*` assets above.

### C. Substack Pack (`brand_kit/substack/` — 11 Active Approved Files)

| Asset | Dimensions / Format | Size | Substack Slot |
| :--- | :--- | :--- | :--- |
| [`substack-logo-animated-256.gif`](./brand_kit/substack/substack-logo-animated-256.gif) | `256×256` GIF (`90f`, `30ms`, `loop=0`) | `276 KB` (`282,470 B`) | Publication Icon (primary animated) |
| [`substack-logo-512.png`](./brand_kit/substack/substack-logo-512.png) | `512×512` PNG | `133 KB` (`136,338 B`) | Publication Icon (static high-res fallback) |
| [`substack-logo-256.png`](./brand_kit/substack/substack-logo-256.png) | `256×256` PNG | `50 KB` (`51,180 B`) | Publication Icon (exact minimum spec) |
| [`substack-logo-transparent-darkbg-512.png`](./brand_kit/substack/substack-logo-transparent-darkbg-512.png) | `512×512` PNG (alpha) | `91 KB` (`93,680 B`) | Transparent mark for dark headers |
| [`substack-logo-transparent-lightbg-512.png`](./brand_kit/substack/substack-logo-transparent-lightbg-512.png) | `512×512` PNG (alpha) | `20 KB` (`20,909 B`) | Transparent mark for light headers |
| [`substack-wordmark-darkbg-1344x256.png`](./brand_kit/substack/substack-wordmark-darkbg-1344x256.png) | `1344×256` PNG (alpha) | `45 KB` (`45,834 B`) | Dark-theme publication wordmark |
| [`substack-wordmark-lightbg-1344x256.png`](./brand_kit/substack/substack-wordmark-lightbg-1344x256.png) | `1344×256` PNG (alpha) | `24 KB` (`24,824 B`) | Light-theme publication wordmark |
| [`substack-email-header-1100x220.png`](./brand_kit/substack/substack-email-header-1100x220.png) | `1100×220` PNG | `80 KB` (`81,804 B`) | Email header banner (~27px top/bottom wing margin) |
| [`substack-cover-1600x480.png`](./brand_kit/substack/substack-cover-1600x480.png) | `1600×480` PNG | `287 KB` (`293,991 B`) | Classic cover photo |
| [`substack-welcome-1200x1200.png`](./brand_kit/substack/substack-welcome-1200x1200.png) | `1200×1200` PNG | `566 KB` (`579,344 B`) | Welcome / subscribe page cover |
| [`substack-og-1200x630.png`](./brand_kit/substack/substack-og-1200x630.png) | `1200×630` PNG | `235 KB` (`240,491 B`) | Social / Open Graph share card |

---

## 7. Complete Substack Custom Theme Compilation

> **Honest platform limitation:** Substack is strictly **no-code** and does **not** offer a native custom CSS box. Every setting below maps directly onto Substack's **Mini-Editor** (quick Branding/Theme screen) and **Full Editor** (`Dashboard → Settings → Website → Edit theme`) to mirror `dhruvbarochiya.com` as closely as the platform permits. Exact Substack toggle labels shift slightly across rollouts — match the closest equivalent if a label differs.

### A. Branding & Core Identity (`Settings → Basics` & `Settings → Branding`)

| Setting | Recommended Value / Upload |
| :--- | :--- |
| Publication Name | `Technical Glitch` *(or `Technical Glitch by Dhruv`)* |
| One-line Description (`81` chars) | `Notes on internal platforms, AI systems, tooling, and when software meets people.` |
| Publication Logo | [`substack-logo-animated-256.gif`](./brand_kit/substack/substack-logo-animated-256.gif) *(animated)* — static fallbacks: [`512`](./brand_kit/substack/substack-logo-512.png), [`256`](./brand_kit/substack/substack-logo-256.png) |
| Wordmark (`1344×256`) | Night: [`darkbg`](./brand_kit/substack/substack-wordmark-darkbg-1344x256.png) · Day: [`lightbg`](./brand_kit/substack/substack-wordmark-lightbg-1344x256.png) |
| Author Profile Photo | [`avatar-emerald-1024.png`](./brand_kit/avatar-emerald-1024.png) *(or [`avatar-emerald-gold-1024.png`](./brand_kit/avatar-emerald-gold-1024.png))* |
| Cover Photo *(Classic)* | [`substack-cover-1600x480.png`](./brand_kit/substack/substack-cover-1600x480.png) |
| Email Header (`1100×220`) | [`substack-email-header-1100x220.png`](./brand_kit/substack/substack-email-header-1100x220.png) |
| Social Share / OG Image | [`substack-og-1200x630.png`](./brand_kit/substack/substack-og-1200x630.png) |

### B. Mini-Editor (Quick Theme Controls)

| Control | Option A: Night (Site Default) | Option B: Day (Reading First) |
| :--- | :--- | :--- |
| Theme Preset | Custom / dark base | Minimal / Letter light base |
| Background | `#090A0E` | `#F6F6F2` |
| Accent | `#34D399` *(use `#047857` if button text stays `#FFFFFF`)* | `#047857` |
| Title Font / Body Font | Serif titles / Sans body | Serif titles / Sans body |
| Header Brand | Upload `wordmark-darkbg` PNG | Upload `wordmark-lightbg` PNG |

### C. Full Editor → Colors

| Slot | Option A: Night (Site Default) | Option B: Day (Reading First) |
| :--- | :--- | :--- |
| Web Background | `#090A0E` | `#F6F6F2` |
| Accent Color (Buttons / CTAs / Links) | `#34D399` *(switch to `#047857` wherever Substack forces white button text — `#090A0E` ink is `10.29:1`, `#FFFFFF` on `#047857` is `5.48:1`)* | `#047857` |
| Header Background | `#090A0E` | `#F6F6F2` |
| Welcome Page Background | `#090A0E` | `#F6F6F2` |
| Footer Background | `#090A0E` | `#ECECE6` *(matches stone avatar edge)* |

### D. Full Editor → Typography

| Slot | Choice | Mirrors on `dhruvbarochiya.com` |
| :--- | :--- | :--- |
| Logo / Wordmark | Uploaded `1344×256` PNG above | Bold sans + italic emerald serif |
| Post Titles | **Serif** *(closest to Iowan/Georgia: Newsreader / Lora / Georgia)* | `.nr-article-title` |
| Section Titles | **Sans-serif** *(or **Mono** if offered)* | `.nr-group-label` |
| Body Text | **Sans-serif** *(Inter / System Sans)* | `.nr-article-body` / stream summaries |

### E. Full Editor → Home, Post, Header, Welcome & Footer Layouts

- **Home Page:** Choose **Letter** or **Standard** layout; Hero = **Latest Post** (minimal, no crowded multi-card hero); Post Blocks = **List view** (echoes the single-column stream); Sidebar = **Off** (or compact Subscribe box only).
- **Post Page:** Centered reading column, **Drop cap: Off** (keeps technical code posts crisp), **Author byline: On**, **Link style: Underlined accent**, **Share / progress controls: Minimal**.
- **Header & Navigation (`Settings → Website → Navigation`):** Keep `Home` (archive), `About`, **`dhruvbarochiya.com`** *(external link back to primary site)*, and `Chat`. Hide unused tabs (`Podcasts`, `Videos`, `Leaderboard`).
- **Welcome Page:** Background `#090A0E` (Night) or `#F6F6F2` (Day); upload [`substack-welcome-1200x1200.png`](./brand_kit/substack/substack-welcome-1200x1200.png); subtitle/CTA copy: *"Short technical essays on platforms, AI systems, and developer tooling."*
- **Footer:** Minimal copyright + links to `dhruvbarochiya.com`, `GitHub` (`github.com/dbarochiya`), `X` (`x.com/dhruvbarochiya`), and `LinkedIn` (`linkedin.com/in/dbarochiya`).

### F. Welcome Email (`Settings → Welcome Email`)

- **Subject:** `Welcome to Technical Glitch — glad you're here`
- **Starter Body:**
  > Hey — thanks for subscribing.
  >
  > I write here occasionally about internal developer platforms, grounded AI / RAG systems, tooling experiments, and the messy places where technology meets people.
  >
  > You can also browse my projects, builds, and archived engineering guides anytime at https://dhruvbarochiya.com/.
  >
  > — Dhruv

### G. SEO, Testing & Sync Checklist

- Set `Settings → Website → SEO` OG image to [`substack-og-1200x630.png`](./brand_kit/substack/substack-og-1200x630.png) and meta description to `≤155` chars (use the `81`-char line above, **not** the full `206`-char `data/site.json` blurb).
- Send a test newsletter email and inspect [`substack-email-header-1100x220.png`](./brand_kit/substack/substack-email-header-1100x220.png) in both **Gmail Dark** and **Apple Mail Light**.
- **Automated RSS sync:** [`scripts/build.js`](./scripts/build.js) merges every `data/writing.json` entry that has a `pubDate` into `dhruvbarochiya.com/rss.xml`. [`.github/workflows/ci.yml`](./.github/workflows/ci.yml) runs `npm run sync-substack` on a semi-monthly cron (`0 3 1,15 * *`, 1st & 15th at `03:00 UTC`) and `workflow_dispatch`, firing `NETLIFY_BUILD_HOOK` only when `data/writing.json` actually changes.
