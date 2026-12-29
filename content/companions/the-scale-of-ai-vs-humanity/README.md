# The Scale of AI vs. Humanity — Companion Archive

Source drafts, verified datasets, audit notes, social copy, and generation scripts for the standalone interactive essay deployed at `https://dhruvbarochiya.com/the-scale-of-ai-vs-humanity/` (Substack companion: `https://dbarochiya.substack.com/p/the-scale-of-ai-vs-humanity`).

`scripts/build.js` only reads `content/posts/` and copies `src/interactive/` into `public/`, so nothing in this folder is published to Netlify.

## Layout

- **Deployed web app & visual assets:** `src/interactive/the-scale-of-ai-vs-humanity/`
  - `index.html`, `design_tokens.css`, `styles.css`, `app.js`, `data/article_data.js`, `og-card.png`
  - `assets/` — 10 PNG charts (`vis01`–`vis10`) and 2 animated GIFs (`anim_hero_dial.gif`, `anim_fiber_pulse.gif`), served publicly under `/the-scale-of-ai-vs-humanity/assets/` without loading on `index.html`
- **Canonical copy & design spec (here):**
  - `EXPLAINER_V11.md` — canonical prose source (50 paragraphs, 10 captions)
  - `design_system.md` — Nocturne Ruler design spec snapshot
- **Substack & social (here):**
  - `substack/substack_article.md` — humanized Substack edition
  - `substack/publish_checklist.md` — publish checklist and asset pairing
  - `substack/export_assets.py` — Chrome headless + Pillow exporter (writes to `substack/assets/` relative to itself; copy regenerated files into `src/interactive/the-scale-of-ai-vs-humanity/assets/` and keep `og-card.png` synced with `vis06_match_one_brain.png`)
  - `social/linkedin_post.md` — humanized LinkedIn post
  - `social/x_thread.md` — humanized 6-post X thread
- **Verified datasets & scripts (here):**
  - `data/verified_master.json`, `data/compute_verified.json`, `data/storage_net_verified.json`, `data/frontier_2026_addendum.json`, `data/claims_verification_2026.json`
  - `data/compute_audit.md`, `data/storage_net_audit.md`
  - `data/master_verify.py` — regenerates and asserts `verified_master.json`
  - `scripts/embed_data.py` — bundles the JSON datasets into `data/article_data.js`
  - `scripts/qa_check.py` — verification harness
