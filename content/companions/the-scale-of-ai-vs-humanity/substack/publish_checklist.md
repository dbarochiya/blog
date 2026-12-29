# Substack Publish Checklist — *The Scale of AI vs. Humanity* (v10)

Unified conversational edition matching `EXPLAINER_V10.md` verbatim: leads with the `40,000 brains` vs. `9.6M–10.5M brains power` (`240×–264×`) thesis, places `vis06` first in Chapter III, and places `vis09` first in Chapter IV.

---

## 1. Title, Subtitle & Email Preview

- **Title:** `The Scale of AI vs. Humanity`
- **Subtitle:** `We already know how to match the scale of human brains with silicon. The hard part is doing it without burning hundreds of times more power.`
- **Email Subject:** `The Scale of AI vs. Humanity`
- **Email Preview Text:** `One 100k-chip cluster matches 40,000 brains in math—while burning the power of 10 million brains.`
- **Slug:** `the-scale-of-ai-vs-humanity`
- **SEO Description:** `Late-2026 AI compared fairly against one 20-watt human brain, 2025–2026 frontier training budgets, all 8.2 billion minds on a multiplier ladder, and Landauer's limit.`
- **Closing link:** Replace `[INTERACTIVE_LINK: Open the interactive lab, 2025–2026 model table, audit notes, and sources]` with the live companion URL pointing to `#appendix`.

---

## 2. Visual Assets (10 Bespoke PNGs + 2 Intact Looping GIFs)

Every asset renders directly on solid `#090a0e` obsidian with generous negative space, zero dashboard boxes, `+80px` vertical overscan cropping, and embedded vector/canvas footers.

| Placement | Static PNG | Optional GIF | Alt Text |
| :--- | :--- | :--- | :--- |
| Opening header *(optional)* | — | `anim_hero_dial.gif` *(860×460)* | Quiet 24-tick orbital dial beside the title The Scale of AI vs. Humanity and its v9 plain-English subtitle on deep obsidian. |
| Visual 1 (Ch. II · Efficiency & heat) | `vis01_efficiency_heat.png` *(1320×520)* | — | Four diverging comparisons against one human brain: ~79× denser raw math, ~1× batched energy per spoken word with a 20 W full-body catch, 187.5× more wall electricity, and ~4,375× higher heat density. |
| Visual 2 (Ch. II · Memory & storage) | `vis02_memory_storage.png` *(1320×740)* | — | Three hardware icons defining flash storage, processor chip, and built-in working RAM (180 GB per B200), followed by three tests for one 86.1 TB cortex: packing density (910–1,040×), unplugged DNA lifespan (0.40 mg, 0 W, 1,000+ yr), and live RAM (478 chips vs. ~2.8). |
| Visual 3 (Ch. II · Communication) | `vis03_comm_short_long.png` *(1320×580)* | — | Audited distance split centered on 1× human brain: short hops show brain cells 10–37× cheaper than chiplet copper (UCIe-A/S), 120–410× vs. co-packaged optics, and 600–1,400× vs. 1.6T plug-in fiber with probabilistic-synapse and 10–32 pJ spike caveats; long haul shows NICT 2025 fiber 6T–678T× ahead (9.22T× base) in bandwidth × distance with 21 active amplifier spans. |
| Visual 4 (Ch. II · Frontier learning) | `vis04_learning_frontier.png` *(1320×740)* | — | Log-scale 2024–2026 training energy bar chart tagged Disclosed GPU-hrs, 6ND lower-bound, and Epoch AI estimate (470× DeepSeek-V4-Flash up to ~143k× GPT-4.5), plus tokens seen (100M–500M human vs. 14.8T–40T AI, 30k–400k×) and a note explaining why 47.3 PB raw senses are not byte-equivalent to text. |
| Visual 5 (Ch. II · Scorecard) | `vis05_scorecard.png` *(1320×740)* | — | Diverging scorecard centered on 1× human brain with audited 2026 ranges across all four yardsticks (187.5× chip / 240–264× rack, 30k–400k× tokens). |
| Visual 6 (**Leads Ch. III** · One brain recipe) | `vis06_match_one_brain.png` *(1320×760)* | — | Side-by-side To match X you need Y recipe diagram for one mid-range human brain covering ~2.8 B200 chips, 3,750 W two hairdryers, chilled liquid plate heat (4,375×), 478 chips for 180 GB RAM shelves, and ~500–14,300× open (up to ~143,000× closed est.) learning energy. |
| Visual 7 (Ch. III · Two clocks) | `vis07_two_clocks.png` *(1320×590)* | — | Calm 2026–2060 two-clock horizon showing the fast task-level curve bending near ~2030 at the 1-bit limit, the slow raw-hardware band crossing mid-brain efficiency around ~2042–2050 (~2035–2039 low, 2060+ high), and a 5–15 year factory lag band. |
| Visual 8 (Ch. III · Readiness ladder) | `vis08_readiness_ladder.png` *(1320×680)* | — | Five horizontal swimlanes from Shipping Now to Far / No Date plotting all seven efficiency technologies with concise stage tags and honest catches. |
| Visual 9 (**Leads Ch. IV** · Multiplier ladder) | `vis09_multiplier_ladder.png` *(1320×790)* | — | Logarithmic power multiplier ladder from GB200 NVL72 racks (39.29 TW) and Vera Rubin (21.24 TW) down through Earth's 3.63 TW grid (10.8× / 5.9×), 164 GW bio parity (240× / 130×), ~62.5 GW global 2026 data centers (629× / 340×), one 1-GW building (39,290× / 21,240×), and Landauer's 235.4 kW limit (167M× / 90M×), plus 705.7 ZB memory silhouettes and a quiet Sahara footnote. |
| Visual 10 (Ch. IV · Dual-scale impact) | `vis10_dual_scale_unlock.png` *(1320×560)* | — | Side-by-side impact view for One 1-GW Data Center (50M minds or 50k at 1,000× speed at 240×; all 8.2B minds at 39,290×) and All Global Data Centers (~62.5 GW at 629×), plus 20 W autonomous deep-space/ocean probes. |
| Chapter IV *(optional animation)* | — | `anim_fiber_pulse.gif` *(900×360)* | Animated 2-step speech bottleneck: 8.2 billion people at 10 bits/s equals 82 Gbps (0.0036% of global ocean cables), cleared in 42.3 minutes down one 0.125 mm NICT fiber. |

---

## 3. Pre-Publish Quick Check

- [ ] Confirm no literal `[INTERACTIVE_LINK:` text remains before sending.
- [ ] Test-send to Gmail (light & mobile dark) and Apple Mail; confirm crisp obsidian framing and zero clipping.
- [ ] Leave each visual caption as the exact single italic line directly underneath the image.
- [ ] Confirm exact 12 files in `assets/` (`vis01`–`vis10` PNGs + `anim_hero_dial.gif` + `anim_fiber_pulse.gif`) with zero legacy `fig*` or old `vis*` leftovers.
