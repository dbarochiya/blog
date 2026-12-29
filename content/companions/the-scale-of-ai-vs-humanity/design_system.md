# Extracted Design Language: **Nocturne Ruler**

> Extracted from conversation `6f714126-aafe-477c-9af8-29bcf430ff29` on 2026-12-25.
> Canonical production source: **`dhruvbarochiya.com`** (`audit_project_codebase` worktree, commit `77e8172` — *"Quiet Engineering + Living Math"*).
> Companion CSS tokens file: [design_tokens.css](file:///Users/dhruvbarochiya/.gemini/antigravity/scratch/ai-vs-bio-article/design_tokens.css).

All values below are extracted verbatim from the live production files ([`src/assets/styles.css`](file:///Users/dhruvbarochiya/.gemini/antigravity/worktrees/blog/audit_project_codebase/src/assets/styles.css), [`src/assets/app.js`](file:///Users/dhruvbarochiya/.gemini/antigravity/worktrees/blog/audit_project_codebase/src/assets/app.js), [`scripts/build.js`](file:///Users/dhruvbarochiya/.gemini/antigravity/worktrees/blog/audit_project_codebase/scripts/build.js), [`scripts/lib/markdown.js`](file:///Users/dhruvbarochiya/.gemini/antigravity/worktrees/blog/audit_project_codebase/scripts/lib/markdown.js)), [`design_language.md`](file:///Users/dhruvbarochiya/.gemini/antigravity/brain/6f714126-aafe-477c-9af8-29bcf430ff29/design_language.md), and direct `USER_INPUT` messages in `transcript.jsonl`.

> **Minor drift reconciled (vs. `design_language.md`):**
> `design_language.md` was written just prior to commit `77e8172`. Production code supersedes it in 3 places:
> 1. **`--focus-halo`** was added to `src/assets/styles.css` (`rgba(52, 211, 153, 0.14)` Night / `rgba(5, 150, 105, 0.14)` Day) and replaces hardcoded `rgba()` in `.nr-search-bar:focus-within`.
> 2. **Live hero Lorenz canvas** in `src/assets/app.js` was upgraded from `dt=0.006`, `620` pts to **`dt=0.004`, `warmup=4000`, `900` sampled pts (stride `3`)**, plus a matching **`24`-tick orbital instrument dial** and multi-pass optical-bloom comet trail.
> 3. **OG cards** (`scripts/build.js`) now use `OG_SILK_DEFS` / `OG_SILK_MARKUP` silk optical-bloom rendering and expanded subtitle wrapping (`wrapLines(subtitle, 56, 3)`).
>
> Also note: [`nocturne_ruler_v2.html`](file:///Users/dhruvbarochiya/.gemini/antigravity/brain/6f714126-aafe-477c-9af8-29bcf430ff29/nocturne_ruler_v2.html) is an earlier prototype (Day `--accent: #059669`, Night `--faint: #71717a`, container `940px`). **Always use `src/assets/styles.css` values**, not the prototype.

---

## 1. Exact Color Palette

### Aesthetic Concept
- **Night Mode (`html[data-theme="night"]`, `color-scheme: dark`) — DEFAULT.** Deep obsidian canvas (`#090a0e`, never pure `#000`), hairline white alpha rules, crisp emerald/mint primary accent (`#34d399`), sky-cyan secondary (`#38bdf8`), warm amber tertiary (`#fbbf24`), and soft pointer-following radial ambient light.
- **Day Mode (`html[data-theme="day"]`, `color-scheme: light`) — ARCHITECTURAL STONE.** Warm off-white stone (`#f6f6f2`, never blinding `#fff`) with pure `#ffffff` elevated control surfaces + subtle tactile shadow, deep emerald accent (`#047857`) tuned to match Night mode's graphic punch, burnt-orange/amber (`#c2410c`), and **dark code islands** (`#11141a`) inside light mode.
- **No heavy card boxes.** Structure comes from `1px` hairline rules (`--rule`, `--rule-soft`), generous whitespace, and subtle translucent surface tints (`rgba(255,255,255,0.032)`).

### Night Mode Tokens (`:root, html[data-theme="night"]`)

| Token | Value | WCAG Contrast | Role |
| :--- | :--- | :--- | :--- |
| `--bg` | `#090a0e` | — | Page canvas (deep obsidian) |
| `--surface` | `rgba(255, 255, 255, 0.032)` | — | Quiet fills (nav pill, search, callouts, inline code) |
| `--surface-hover` | `rgba(255, 255, 255, 0.042)` | — | Row hover & clear button highlight |
| `--control-shadow` | `none` | — | Flat elevation in Night mode |
| `--bar-bg` | `rgba(9, 10, 14, 0.86)` | — | Sticky topbar glass fill (`blur(12px)`) |
| `--text` | `#ffffff` | `19.79:1` on `#090a0e` | Primary titles, `h1`–`h4`, `strong` |
| `--text-soft` | `#f4f4f5` | `18.00:1` on `#090a0e` | Body base, subpage headers, inline code ink |
| `--body` | `#d4d4d8` | `13.39:1` on `#090a0e` | Long-form article prose |
| `--muted` | `#a1a1aa` | `7.72:1` on `#090a0e` | Summaries, secondary nav, blockquotes, blog badges |
| `--faint` | `#8b8b96` | `5.87:1` on `#090a0e` | Dates, metadata, captions, placeholders (AA pass) |
| `--rule` | `rgba(255, 255, 255, 0.11)` | — | Primary section dividers, borders |
| `--rule-soft` | `rgba(255, 255, 255, 0.075)` | — | Row hairlines, progress track, signoff divider |
| `--accent` | `#34d399` | `10.29:1` on `#090a0e` | Active pill glider, CTAs, pulse dot, rule accents |
| `--accent-text` | `#34d399` | `10.29:1` on `#090a0e` | Links, eyebrows, build badges, italic serif tagline |
| `--accent-ink` | `#090a0e` | `10.29:1` on `#34d399` | Text on solid `--accent` buttons/pills (AAA pass) |
| `--accent-glow` | `rgba(52, 211, 153, 0.34)` | — | Active tick, glider, and CTA shadow glow |
| `--tick-base` | `rgba(255, 255, 255, 0.20)` | — | Resting ruler ticks |
| `--tick-near` | `rgba(52, 211, 153, 0.52)` | — | Adjacent ruler ticks |
| `--amber` | `#fbbf24` | `11.85:1` on `#090a0e` | External/Substack badge, callout/archive left border |
| `--shade-a` | `rgba(52, 211, 153, 0.095)` | — | Outer viewport pointer radial gradient (`620px`) |
| `--shade-b` | `rgba(56, 189, 248, 0.045)` | — | Inner viewport pointer radial gradient (`320px`) |
| `--code-bg` | `#07090d` | — | Code block & snippet background |
| `--code-head` | `rgba(255, 255, 255, 0.04)` | — | Code block header strip |
| `--code-text` | `#e5e7eb` | `16.09:1` on `#07090d` | Code block text |
| `--snip-text` | `#a7f3d0` | `15.54:1` on `#07090d` | Build snippet text |
| `--plot-ghost` | `rgba(52, 211, 153, 0.24)` | — | Ghost/trace curve, secondary fills |
| `--plot-line` | `rgba(52, 211, 153, 0.94)` | — | Primary series (emerald) |
| `--plot-alt` | `rgba(56, 189, 248, 0.72)` | `9.24:1` solid `#38bdf8` | Secondary series (sky-cyan) |
| `--plot-warm` | `rgba(251, 191, 36, 0.70)` | `11.85:1` solid `#fbbf24` | Tertiary series (amber) |
| `--plot-axis` | `rgba(255, 255, 255, 0.11)` | — | Chart crosshairs / grid axes |
| `--plot-ring` | `rgba(255, 255, 255, 0.08)` | — | Polar rings / subtle dial ticks |
| `--focus-ring` | `rgba(52, 211, 153, 0.55)` | — | `:focus-visible` `2px` outline |
| `--focus-halo` | `rgba(52, 211, 153, 0.14)` | — | Focus-within `0 0 0 3px` glow halo |

### Day Mode Tokens (`html[data-theme="day"]`)

| Token | Value | WCAG Contrast | Role |
| :--- | :--- | :--- | :--- |
| `--bg` | `#f6f6f2` | — | Warm architectural stone canvas |
| `--surface` | `#ffffff` | — | Elevated controls, search bar, callouts |
| `--surface-hover` | `rgba(9, 10, 14, 0.04)` | — | Row hover highlight |
| `--control-shadow` | `0 1px 3px rgba(9, 10, 14, 0.065), 0 1px 1px rgba(9, 10, 14, 0.04)` | — | Tactile light-mode control lift |
| `--bar-bg` | `rgba(246, 246, 242, 0.90)` | — | Sticky topbar glass fill |
| `--text` | `#090a0e` | `18.26:1` on `#f6f6f2` | Primary titles |
| `--text-soft` | `#111317` | `17.16:1` on `#f6f6f2` | Subpage headers, wordmarks |
| `--body` | `#27272a` | `13.75:1` on `#f6f6f2` | Long-form prose |
| `--muted` | `#52525b` | `7.13:1` on `#f6f6f2` | Summaries, secondary nav |
| `--faint` | `#686872` | `5.09:1` on `#f6f6f2` | Dates, metadata, placeholders (AA pass) |
| `--rule` | `rgba(9, 10, 14, 0.14)` | — | Primary dividers |
| `--rule-soft` | `rgba(9, 10, 14, 0.09)` | — | Row hairlines |
| `--accent` | `#047857` | `5.06:1` on `#f6f6f2` | Deep emerald buttons/glider fill |
| `--accent-text` | `#047857` | `5.06:1` on `#f6f6f2` | Links, eyebrows, badges, italic serif tagline |
| `--accent-ink` | `#ffffff` | `5.48:1` on `#047857` | Text on solid `#047857` buttons (AA pass) |
| `--accent-glow` | `rgba(4, 120, 87, 0.30)` | — | Active tick, glider, CTA shadow |
| `--tick-base` | `rgba(9, 10, 14, 0.22)` | — | Resting ruler ticks |
| `--tick-near` | `rgba(5, 150, 105, 0.58)` | — | Adjacent ruler ticks |
| `--amber` | `#c2410c` | `4.78:1` on `#f6f6f2` | External/archive accent (AA pass) |
| `--shade-a` | `rgba(16, 185, 129, 0.105)` | — | Outer pointer radial gradient |
| `--shade-b` | `rgba(255, 255, 255, 0.80)` | — | Inner specular pointer gradient |
| `--code-bg` | `#11141a` | — | Dark code island inside Day mode |
| `--code-head` | `rgba(255, 255, 255, 0.06)` | — | Code header bar |
| `--code-text` | `#f3f4f6` | `16.76:1` on `#11141a` | Code block text |
| `--snip-text` | `#6ee7b7` | `12.10:1` on `#11141a` | Snippet text |
| `--plot-ghost` | `rgba(5, 150, 105, 0.24)` | — | Ghost/trace curve |
| `--plot-line` | `#047857` | `5.06:1` on `#f6f6f2` | Primary series |
| `--plot-alt` | `rgba(2, 132, 199, 0.72)` | `3.78:1` solid `#0284c7` | Secondary series (non-text AA UI pass) |
| `--plot-warm` | `rgba(194, 65, 12, 0.68)` | `4.78:1` solid `#c2410c` | Tertiary series |
| `--plot-axis` | `rgba(9, 10, 14, 0.13)` | — | Axes / crosshairs |
| `--plot-ring` | `rgba(9, 10, 14, 0.09)` | — | Polar rings |
| `--focus-ring` | `rgba(5, 150, 105, 0.5)` | — | `:focus-visible` `2px` outline |
| `--focus-halo` | `rgba(5, 150, 105, 0.14)` | — | Focus-within glow halo |

### Syntax Highlighting Tokens (Always on dark `--code-bg`)
- `.tk-c`: `#7c8594` italic (`5.35:1` on `#07090d`) — comments
- `.tk-s`: `#6ee7b7` (`13.07:1`) — strings
- `.tk-k`: `#7dd3fc` (`11.95:1`) — keywords / flags / section headers
- `.tk-p`: `#fbbf24` (`11.94:1`) — prompts / property keys
- `.tk-n`: `#c4b5fd` (`10.79:1`) — numbers / variables

### Export-Only Brand Palette (Not `:root` CSS vars)
- **Emerald dark:** `#0b0e14 → #050608` (OG/GIF base `#07090d`), filament stops `#064e3b → #059669 → #10b981 → #34d399 → #6ee7b7 → #a7f3d0`, hot core `#d1fae5`, subtle sky-cyan `#38bdf8`.
- **Amber-Gold dark:** `#1a1405` / `#140f04 → #050608` / `#07090d`, stops `#713f12 → #a16207 → #ca8a04 → #eab308 → #fbbf24 → #fef08a`, hot core `#fef9c3`.
- **Day / Light export:** `#fafaf7 → #ecece6`, stops `#064e3b → #047857 → #059669 → #0f766e` + subtle `#0284c7`.

### Recommended Semantic Chart Series Mapping (Derived Strictly from Above)
- **Biology / Single Human:** `--accent` (`#34d399` Night / `#047857` Day)
- **AI / 2026 Silicon:** solid `--plot-alt` (`#38bdf8` Night / `#0284c7` Day)
- **All Humanity (8.2B):** `--amber` (`#fbbf24` Night / `#c2410c` Day)
- **Fundamental Physics / Landauer:** `--tk-n` (`#c4b5fd` Night / `#6d28d9` Day — darker violet added solely for Day-stone legibility)

---

## 2. Typography (Three-Voice System, Zero Webfont Imports)

> **No Google Fonts / external font CDNs.** Deliberately zero-network system stacks for instant load, Lighthouse `100/100`, and strict CSP (`font-src 'self'`).

- **Voice 1 — Geometric Sans (UI, headings, prose, controls):**
  `-apple-system, BlinkMacSystemFont, 'Inter', 'Segoe UI', Roboto, Helvetica, Arial, sans-serif`
  - `-webkit-font-smoothing: antialiased; text-rendering: optimizeLegibility;`
- **Voice 2 — Editorial Serif (Warmth, article titles, italic sub-lines, signoff):**
  `'Iowan Old Style', 'Palatino Linotype', Palatino, Georgia, serif`
- **Voice 3 — Precision Monospace (Eyebrows, dates, KPIs, badges, axes, code, math):**
  `ui-monospace, 'SFMono-Regular', Menlo, Monaco, Consolas, monospace`
  - **Mandatory:** `font-variant-numeric: tabular-nums;` on `.nr-mono` so numbers align cleanly in tables, sliders, counters, and indices.

### Exact Type Scale

| Element | Font Voice | Size | Weight | Line Height | Tracking |
| :--- | :--- | :--- | :--- | :--- | :--- |
| Hero `h1.nr-name-title` | Sans | `clamp(34px, 5.2vw, 52px)` | `700` | `1.07` | `-0.032em` |
| Hero italic tagline `.nr-serif-em` | Serif italic | inherit | `500` | inherit | `-0.01em` |
| Hero subtitle `.nr-hero-sub` | Sans | `18px` (`16px` mobile) | `400` | `1.66` (`1.6`) | `0` |
| Article `h1.nr-article-title` | Serif | `clamp(30px, 4.6vw, 44px)` | `500` | `1.15` | `-0.012em` |
| Article subtitle `.nr-article-sub` | Sans | `17px` | `400` | `1.62` | `0` |
| Article prose `.nr-article-body` | Sans | `17.5px` | `400` | `1.78` | `0` |
| Article `h2` | Sans | `22px` | `600` | `1.25` | `-0.02em` |
| Article `h3` / `h4` | Sans | `17.5px` | `600` | `1.3` | `0` |
| Stream title `.nr-title` | Sans | `16.5px` | `600` | `1.35` | `0` |
| Signoff name `.nr-signoff-name` | Serif italic | `16.5px` | `500` | inherit | `0` |
| Search input `.nr-search-input` | Sans | `14.5px` | `500` | inherit | `0` |
| Stream summary `.nr-sub` | Sans | `14px` | `400` | `1.54` | `0` |
| Archive / callout note `.nr-archive-note` | Mono | `13px` | `400` | `1.55` | `0` |
| Code block `pre` | Mono | `12.5px` | `400` | `1.65` | `0` |
| Inline code `.nr-inline-code` | Mono | `0.86em` | `400` | inherit | `0` |
| Topbar tab `.nr-tab` | Mono | `12.5px` (`12px` mobile) | `500` (`700` active) | inherit | `0` |
| Eyebrow `.nr-eyebrow` | Mono | `12px` (`11.5px` mob, `11px` `<360px`) | `500` | inherit | `0.06em` (`0.03em` `<360px`) |
| Group label `.nr-group-label` | Mono uppercase | `12px` | `600` | inherit | `0.09em` |
| Row date `.nr-when` / badge `.nr-badge` / meta | Mono | `12px` | `500` / `600` | inherit | `0` |
| Code lang pill `.nr-code-lang` / `.nr-kbd` | Mono uppercase | `10.5px` | `400` | inherit | `0.06em` |

*Note from user feedback:* The user explicitly requested bumping typography slightly larger and slightly heavier weight than the early prototype (`17.5px` body prose at `1.78` line-height, `16.5px` `600` row titles, `700` hero name, `500` italic serif accent). Do **not** shrink prose back to `14–15px`.

---

## 3. Layout & Grid Grammar

- **Outer shell:** `.nr-shell` (`min-height: 100vh; display: flex; flex-direction: column; position: relative; z-index: 1`) sitting above fixed `.nr-pointer-shade` (`z-index: 0`). `overflow-x: clip` on `html, body`.
- **Shell container (`.nr-container`):** `max-width: 980px`, centered, padding `36px 36px 72px` desktop (`18px max(18px, env(safe-area-inset-right)) 56px max(18px, env(safe-area-inset-left))` mobile).
- **Article reading column (`.nr-article`):** `max-width: 720px`, centered, padding `44px 24px 72px` desktop (`28px 16px 56px` mobile).
  - *For wide interactive charts / comparison tables in our AI vs. Bio article:* break out cleanly to `max-width: 980px` (matching `.nr-container`) while keeping body prose paragraphs constrained inside `720px`!
- **Two-rail layout (`.nr-body-grid`):** `grid-template-columns: 256px minmax(0, 1fr); column-gap: 44px; align-items: start;`. Left rail sticky at `top: 28px`, floating visualization canvas `height: 184px` (`146px` mobile). *(Works great for an article desktop rail with compact live Lorenz/scale visual + section TOC / active lens!)*
- **Unified Topbar (`.nr-topbar` / `.nr-topbar-sticky`):**
  - Sticky on article pages (`top: 0; z-index: 20; background: var(--bar-bg); backdrop-filter: blur(12px);`).
  - Bottom `1px solid var(--rule)` divider.
  - Left: `+ EYEBROW` mono label (Home: `+ PLATFORM · AI & TOOLING`; subpages: clickable `+ SITE NAME`).
  - Right: `16` vertical graduation ruler ticks (`#nr-ticks`, `height: 12px`, `7px` sticky mobile) sitting directly above the pill tab strip (`#tab-strip`, `border-radius: 999px; padding: 3px; border: 1px solid var(--rule)`) + circular `34×34px` (`32×32px` mobile) sun/moon theme toggle button.
  - Sticky article reading progress bar immediately under the sticky topbar: `height: 2px; background: var(--rule-soft)` with `.nr-progress-fill` (`background: var(--accent); transform-origin: left center; transform: scaleX(0)`).
- **Stream / index row rhythm (`.nr-row`):** `grid-template-columns: 56px minmax(0, 1fr) auto; column-gap: 18px; align-items: baseline; padding: 16px 12px; margin: 0 -12px; border-radius: 10px; border-bottom: 1px solid var(--rule-soft);`.
- **Section vertical rhythm:**
  - Topbar bottom margin: `38px` (`24px` mobile)
  - Hero bottom padding `32px`, margin `30px` (`22px` / `20px` mobile), `border-bottom: 1px solid var(--rule)`
  - Article `h2` margin: `2em 0 0.65em`; `h3`/`h4`: `1.7em 0 0.5em`; `p`: `0 0 1.25em`; `.nr-hr`: `2.2em 0`; `.nr-code-block`: `1.5em 0`; `.nr-figure`: `1.8em 0`
  - Group label `.nr-group-label`: `margin: 28px 0 10px`
  - Site footer: `max-width: 980px; padding: 20px 36px 36px; border-top: 1px solid var(--rule);`
- **Responsive Breakpoints:**
  - **`<= 820px`:** Single-column layout, hides `.nr-left`, shows mobile visualization & actions, stacks topbar vertically (`flex-direction: column; align-items: stretch;`), collapses `.nr-row-grid` to 1 column with `.nr-row-top-mob`, hides `.nr-kbd`, switches `.nr-adj-nav` to 1 column.
  - **`<= 359px`:** Tightens eyebrow font (`11px`, `0.03em` tracking) and hides `.nr-eyebrow-clock`.
  - **`@media print`:** Pure `#ffffff` bg, `#000000` titles, `#047857` labels/links, hides `.nr-pointer-shade` and `.no-print`, article `max-width: 100%; padding: 0`.
- **Border Radius Scale:** `4px` (`.nr-kbd`), `5px` (inline code, buttons), `6px` (focus outline), `8px` (CTAs, snippet boxes), `10px` (rows, search bar, callouts, code blocks, figures), `999px` (nav pills, glider, theme button).

---

## 4. Component Patterns

### A. Existing Verbatim Components (`src/assets/styles.css` + `scripts/build.js`)
1. **Ruler Tick Scale + Sliding Pill Tabs (`#nr-ticks` + `#tab-strip` + `#ruler-glider`):**
   - `16` vertical `1px` ticks above a pill strip; JS computes active button center % and applies `.is-hit` (`scaleY(1)`, `--accent`, glow) and `.is-near` (`±2` ticks, `scaleY(0.6667)`, `--tick-near`); resting ticks are `scaleY(0.3333)`.
   - Shared across desktop and mobile; uses `aria-pressed` (in-page filter) or `aria-current="page"` (navigation).
2. **Search Bar (`.nr-search-bar`):** `border: 1px solid var(--rule)`, `background: var(--surface)`, `border-radius: 10px`, leading `14px` stroke icon, inline live result count in mono emerald, optional `× Clear`, `/` keyboard badge (hidden on mobile). Focus lights border `--accent` + `0 0 0 3px var(--focus-halo)`.
3. **Stream Row + Inline Accordion (`.nr-row` + `.nr-acc`):** Hairline-separated rows (zero enclosed card box!). Smooth CSS grid height transition (`grid-template-rows: 0fr → 1fr`). Inside `.nr-acc-inner`: `.nr-why` (`border-left: 2px solid var(--accent); padding-left: 10px`), `.nr-pre-snip` (`--code-bg`, `--snip-text`), and underlined mono links.
4. **Live Status Kicker / Lens (`.nr-lens`):** Top hairline rule, `6×6px` pulsing emerald `.pulse-dot` + uppercase mono kicker (`NOW · ...`), `13.5px` body copy. On desktop stream hover, swaps cleanly to show hovered item's context preview.
5. **Callout / Archive Note (`.nr-archive-note`):** `padding: 12px 14px; border-radius: 10px; border: 1px solid var(--rule); border-left: 3px solid var(--amber); background: var(--surface); font-size: 13px; color: var(--muted);` (mono). For emerald/neutral scientific caveats, swap left border to `var(--accent)` or `var(--plot-alt)`.
6. **Blockquote (`.nr-quote`):** `border-left: 2px solid var(--accent); padding: 2px 0 2px 16px; color: var(--muted); font-style: italic;`.
7. **Code Block (`.nr-code-block`):** Always dark (`--code-bg`), `border: 1px solid var(--rule); border-radius: 10px; overflow: hidden;`. Header bar `.nr-code-head` with uppercase mono language label + `Copy` button (`min-height: 28px`). `pre` scrolls horizontally (`-webkit-overflow-scrolling: touch`).
8. **Inline Code (`.nr-inline-code`):** `font-size: 0.86em; padding: 2px 6px; border-radius: 5px; background: var(--surface); border: 1px solid var(--rule); color: var(--text-soft);`.
9. **Figures (`.nr-figure`):** `border-radius: 10px; border: 1px solid var(--rule); background: var(--surface);`. Night mode applies `filter: brightness(0.92) contrast(1.03);` to avoid harsh bright images on obsidian! Centered `12px` `--faint` `<figcaption>`.
10. **Badges (`.nr-badge`):** Bare colored mono text (`12px`, `600`) — **NO boxy colored background pills**. `--accent-text` for primary/build, `--amber` for external/Substack, `--muted` for article/blog. Trailing arrow (`↗`) or toggle sign (`+`/`−`).
11. **CTAs:**
    - Primary `.nr-pill-cta`: solid `--accent` fill, `--accent-ink` text, `border-radius: 8px; padding: 7px 13px; font-size: 11.5px; font-weight: 700; box-shadow: 0 2px 10px var(--accent-glow);`.
    - Secondary `.nr-ghost-cta`: `--surface`, `--accent-text`, `1px solid var(--rule)`, `box-shadow: var(--control-shadow)`. Hover shifts border to `--accent`.
12. **Article Signoff + Prev/Next Nav (`.nr-article-foot`):** Hairline divider, italic serif name + inline mono links + `Top ↑`, then 2-column `.nr-adj-nav` with directional hover nudge (`translateX(±3px)`).
13. **Interactive Canvas Visualization (`.nr-formula-canvas`):** **Borderless, zero background box, zero overlay tooltip text, zero progress bar.** DPR-capped at `2`, `touch-action: pan-y`, `cursor: crosshair`. Uses `--plot-axis`, `--plot-ring`, `--plot-ghost`, `--plot-line`, `--plot-alt`, `--plot-warm` read dynamically from CSS custom properties on theme switch!
14. **Accessibility chrome:** `.skip-link.sr-only`, `:focus-visible` (`2px solid var(--focus-ring); outline-offset: 2px`), `min-height: 24px` link hit targets (`32–36px` mobile CTAs).

### B. Derived Patterns for Our Interactive AI-vs-Bio Article
*(Not in the blog repo — build strictly from Nocturne Ruler tokens & hairline minimalism!)*
- **KPI Strip / Headline Counters:** Horizontal hairline-bounded band (`border-top`/`border-bottom: 1px solid var(--rule)`, internal vertical `1px solid var(--rule-soft)` dividers — zero thick card boxes). Big `tabular-nums` mono/sans figure (`clamp(26px, 3.8vw, 38px)`, `700`, `--text` or series color), small uppercase mono label (`11px`, `0.08em`, `--faint`), 1-line layman analogy (`13.5px`, `--muted`).
- **Comparison Tables:** Full-width horizontal scroll wrapper on mobile, `border-collapse: collapse`, top/bottom `1px solid var(--rule)`, row hairlines `1px solid var(--rule-soft)`, **zero vertical grid borders** and **zero zebra fills** (subtle `--surface-hover` on row hover). Numeric cells right-aligned `.nr-mono` (`tabular-nums`).
- **Interactive Controls (Sliders, Scenario Toggles, Tabs):** Reuse `#tab-strip` + `#ruler-glider` pill pattern (with optional mini tick scale!) for discrete toggles (e.g., *Low / Mid / High brain FLOPs*, *1 Human vs. 8.2B Humans*, *2026 vs. Bio-Efficient vs. Landauer*). Style `<input type="range">` with `2px` `--rule` track, filled `--accent` progress segment, and `14px` circular `--accent` thumb with `--accent-glow`.
- **Charts & Tooltips:** Clean SVG or DPR-scaled Canvas with `--plot-axis` hairlines, direct series labeling where possible, log-scale minor ticks echoing `#nr-ticks`. On hover/pointermove, floating tooltip uses `--bg` / `--code-bg` with `1px solid var(--rule)`, `border-radius: 8px`, `12px` mono `tabular-nums`, and crisp `4px` color swatch — **never** permanent clutter labels covering the canvas.
- **Confidence / Provenance Badges:** Follow `.nr-badge` bare mono style (`11px`, `600`, uppercase tracking `0.05em`): e.g. `OFFICIAL` (`--accent-text`), `PEER-REVIEWED` (`--plot-alt` solid), `EST.` (`--amber`), `PROJECTED` (`--muted`), optionally clickable to jump to Sources.
- **Footnotes & Sources:** Hairline-topped ordered list at article end (`13.5px` `--muted`), inline superscript mono refs `[1]` in `--accent-text` with smooth jump & `:target` subtle highlight (`--surface-hover`).
- **Math / Equation Display:** Clean centered or left-accented (`border-left: 2px solid var(--rule)`) display block on `--surface`, rendered with `--font-serif` italic variables or `--font-mono` `tabular-nums` (zero heavy MathJax CDN unless strictly necessary — keep load instant!).

---

## 5. Motion & Animation Language

All animations are **GPU-composited (`transform` / `opacity` only)** — zero layout thrashing:

| Pattern | Duration & Easing | Notes |
| :--- | :--- | :--- |
| Active pill glider (`.nr-pill-glider`) | `transform 380ms cubic-bezier(0.34, 1.32, 0.64, 1)` · `width 320ms cubic-bezier(0.22, 1, 0.36, 1)` | Springy slight overshoot |
| Tab press & arrow nudge | `200–220ms cubic-bezier(0.34, 1.56, 0.64, 1)` | `:active { scale(0.95) }`, arrow `translate(3px, -2px)` |
| Ruler ticks (`.nr-tick`) | `transform 280ms cubic-bezier(0.22, 1, 0.36, 1)` · `color 240ms ease` | `scaleY(0.3333 → 0.6667 → 1.0)` |
| Row hover slide & sibling dim | `220ms cubic-bezier(0.22, 1, 0.36, 1)` · `opacity 200ms ease` | `@media (hover: hover) and (pointer: fine)` only: hovered `translateX(5px)`, siblings `opacity: 0.46` |
| Accordion reveal (`.nr-acc`) | `grid-template-rows 280ms cubic-bezier(0.22, 1, 0.36, 1)` · `opacity 220ms ease` | Smooth height without JS measurement |
| Reading progress fill (`.nr-progress-fill`) | `transform 80ms linear` (`scaleX`) | Driven via `rAF`-throttled passive scroll listener |
| Live pulse dot (`pulseDot`) | `2.4s ease-in-out infinite` | `scale(1 → 1.65)`, `opacity(1 → 0.35)` |
| Pointer ambient shade (`.nr-pointer-shade`) | `rAF` lerp `0.14` (`finePointer` only) | Moves `--gx`, `--gy` CSS vars |
| Canvas chart cross-fade | `DWELL = 6.2s`, `TRANSITION = 1.0s`, `easeInOutCubic` | Freezes auto-cycle while hovering/touching; pauses via `IntersectionObserver` & `visibilitychange` |
| Theme switch | Instant CSS custom-property swap + canvas `themeListeners` | Zero flash: inline `<script>` in `<head>` reads `localStorage.theme` / `prefers-color-scheme` before paint |
| **Reduced motion** | `@media (prefers-reduced-motion: reduce)` | Sets `scroll-behavior: auto`, stops `pulseDot`, removes transitions (`transition: none !important`), stops auto-looping `rAF` |

*For scroll-reveals in our article:* If used, keep subtle (`opacity: 0 → 1; translateY(12px → 0)`, `420ms cubic-bezier(0.22, 1, 0.36, 1)`), `IntersectionObserver` once, immediately visible under `prefers-reduced-motion`.

---

## 6. Voice, Editorial Conventions & Explicit User Preferences

### Tone & Voice
- **Quiet, direct, human, zero hype.** Crisp engineering clarity; never buzzwordy or overly clever.
- **Concrete metaphors & first-principles grounding** — explain scale via tangible anchors (e.g., Manhattan, power grids, sunlight, years, household watts), always backed by exact numbers and citations.
- **No decorative fluff or cheesy taglines.** (User explicitly rejected *"crafting quiet software"* as *"too cheeky"* and preferred crisp descriptive framing: *"platforms, AI systems & tooling."*)

### Hard User Likes & Dislikes (Extracted Directly from `transcript.jsonl`)
- **DO:**
  - High-contrast **Night mode default** (`#090a0e` obsidian + emerald `#34d399`), paired with an **equally punchy high-contrast Day mode** (`#f6f6f2` stone + deep emerald `#047857`). *"Day mode looks a bit weird... it should have as similar impact"* (step 594).
  - **Minimal, unique, polished & blazingly fast** — Lighthouse `100/100` (zero heavy framework bloat, inline minified CSS, zero external fonts, instant load). Explicitly said *"we don't want gatsby if not needed"* (step 504).
  - **Ambient pointer shading across the whole viewport** — user explicitly asked to *"keep that shading animation of pointer applicable to all website"* (step 543).
  - **Mathematical / scientific living visualizations** — Lorenz `x-z` attractor (`σ=10, ρ=28, β=8/3`, `dt=0.004`, 24-tick orbital dial, optical bloom), complex-plane epicycles, Fourier, Julia, Lissajous, interference, conformal grids, phyllotaxis.
  - **Freeze interactive animations when user is interacting** (step 871).
  - **Slightly larger, slightly bolder typography** (steps 782).
  - **Consistent unified header/shell across every page** (steps 838, 900, 1445).
  - **Drop redundant sections** — *"if it is clean we drop it"* (step 1445).
  - **Inline links cleanly in prose** rather than orphan next-line links (step 1388).
- **DON'T:**
  - **No "studio-generated" generic template aesthetics** — rejected early mockups repeatedly (*"don't like anything studio generated"*, step 418; *"go beyond the normal regime"*, step 428; inspired instead by *Nocturne Editorial + First Principles + Monograph + Paco + subtle Rauno*, step 494).
  - **No tooltips like "click to change" or progress bars inside living visualizations** — *"remove the progress bar from there and remove maybe the border so it should look cohesive"* (step 782); *"don't show the tooltip like click to change and hover tooltip on animation"* (step 871).
  - **No personal photos** — explicitly stripped all personal photos from portfolio pages (steps 1299, 1388).
  - **No heavy card boxes / busy cluttered menus** — keep navigation minimal (3–4 tabs max).
  - **No raw flat/blunt-cap SVG strokes** — smooth optical bloom, closed periodic orbits or tapered endpoints, balanced L/R luminance.

---

## 7. Canonical Reference Files for the Article Builder

| File | Purpose / What to Mirror |
| :--- | :--- |
| [src/assets/styles.css](file:///Users/dhruvbarochiya/.gemini/antigravity/worktrees/blog/audit_project_codebase/src/assets/styles.css) | **Canonical stylesheet** (1,547 lines): exact tokens, topbar, ruler ticks, tabs, search, stream, article, code, print, reduced-motion. |
| [src/assets/app.js](file:///Users/dhruvbarochiya/.gemini/antigravity/worktrees/blog/audit_project_codebase/src/assets/app.js) | **Canonical JS patterns** (1,324 lines): zero-flash theme toggle, pointer shade lerp, `buildLorenz3d()` + 11 math canvases, glider positioning, `rAF` scroll progress, clipboard copy. |
| [scripts/build.js](file:///Users/dhruvbarochiya/.gemini/antigravity/worktrees/blog/audit_project_codebase/scripts/build.js) | **HTML shell & head contract**: `THEME_BOOT_SCRIPT`, CSP header, `renderUnifiedTopBar`, `renderPostPage`, OG card SVG template (`#07090d` + `#34d399` radial glow + `22px`-rx border frame). |
| [scripts/lib/markdown.js](file:///Users/dhruvbarochiya/.gemini/antigravity/worktrees/blog/audit_project_codebase/scripts/lib/markdown.js) | Syntax highlighting token classes (`.tk-c`, `.tk-s`, `.tk-k`, `.tk-p`, `.tk-n`), `.nr-code-block`, `.nr-figure`, `.nr-quote`, `.nr-hr`. |
| [design_language.md](file:///Users/dhruvbarochiya/.gemini/antigravity/brain/6f714126-aafe-477c-9af8-29bcf430ff29/design_language.md) | Full brand book including Lorenz density/symmetry specs, `brand_kit/` asset inventory, and Substack mapping. |
| [design_tokens.css](file:///Users/dhruvbarochiya/.gemini/antigravity/scratch/ai-vs-bio-article/design_tokens.css) | Ready-to-import distilled CSS custom properties + derived chart-series aliases for our standalone article. |
| [`brand_kit/`](file:///Users/dhruvbarochiya/.gemini/antigravity/brain/6f714126-aafe-477c-9af8-29bcf430ff29/brand_kit/) | Approved vector/raster Lorenz marks (`lorenz-xz-mark-dark.svg`, `lorenz-xz-mark-light.svg`, `avatar-emerald-1024.png`, etc.). *(Ignore legacy non-`-xz-` files.)* |

*Prototype note:* [`nocturne_ruler_v2.html`](file:///Users/dhruvbarochiya/.gemini/antigravity/brain/6f714126-aafe-477c-9af8-29bcf430ff29/nocturne_ruler_v2.html) may be skimmed for historical context only; prefer `src/assets/styles.css` for all production token values.
