#!/usr/bin/env python3
"""Bespoke editorial vector asset exporter for 'The Scale of AI vs. Humanity' (Substack v9).

Rebuilt around EXPLAINER_V9.md:
  - 10 calm, borderless, uncrowded #090a0e obsidian PNGs (1320 px wide)
  - 2 intact full-frame looping GIFs (anim_hero_dial.gif, anim_fiber_pulse.gif)
  - Pulls verified numbers from verified_master.json, frontier_2026_addendum.json,
    and claims_verification_2026.json
  - +80px vertical overscan + Pillow crop prevents Chrome headless raster clipping
  - Pillow per-frame 256-color FASTOCTREE + disposal=2 + 24/24 footer-span assertions
"""

from __future__ import annotations

import concurrent.futures
import json
import math
import subprocess
import sys
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
MASTER_JSON = ROOT / "data" / "verified_master.json"
FRONTIER_JSON = ROOT / "data" / "frontier_2026_addendum.json"
CLAIMS_JSON = ROOT / "data" / "claims_verification_2026.json"
ASSETS_DIR = Path(__file__).resolve().parent / "assets"
CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
WATERMARK = "The Scale of AI vs. Humanity"


def rhu(val: float) -> int:
    return int(math.floor(val + 0.5))


BASE_CSS = """
* { box-sizing: border-box; margin: 0; padding: 0; }
html, body {
  background: #090a0e;
  color: #f4f4f5;
  font-family: -apple-system, BlinkMacSystemFont, 'Inter', 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
  -webkit-font-smoothing: antialiased;
  text-rendering: optimizeLegibility;
  overflow: hidden;
}
svg, canvas { display: block; }
.serif-em {
  font-family: 'Iowan Old Style', 'Palatino Linotype', Palatino, Georgia, serif;
  font-style: italic;
  font-weight: 500;
}
.canvas {
  position: relative;
  width: 100vw;
  height: 100vh;
  background: #090a0e;
  overflow: hidden;
}
"""


def footer_svg(w: int, h: int, left_text: str) -> str:
    y = h - 30
    return (
        f'<text x="48" y="{y}" fill="rgba(255,255,255,0.40)" font-family="ui-monospace, Menlo, monospace" '
        f'font-size="12.5" letter-spacing="0.06em">{left_text}</text>'
        f'<text x="{w - 48}" y="{y}" fill="rgba(255,255,255,0.38)" font-family="ui-monospace, Menlo, monospace" '
        f'font-size="12.5" letter-spacing="0.04em" text-anchor="end">{WATERMARK}</text>'
    )


def build_vis01_efficiency_heat(D: dict) -> str:
    """Visual 1 (1320x520): Efficiency & heat — 4 diverging comparisons vs. 1x Human Brain."""
    b200 = next(c for c in D["chip_compute_matrix_2026"] if "B200 SXM (FP4" in c["name"])
    density_mult = b200["compute_density_OP_s_cm3"] / (1e16 / 1400.0)
    elec_mult = b200["gap_eff_vs_brain_1e16"]
    heat_mult = b200["power_density_W_cm3"] / (20.0 / 1400.0)

    cx, max_arm, max_log = 660.0, 410.0, 4.1

    def lx(m: float) -> float:
        return math.log10(max(1.0, m)) / max_log * max_arm

    grid = []
    for e, lbl in [(1, "10×"), (2, "100×"), (3, "1,000×"), (4, "10,000×")]:
        dx = e / max_log * max_arm
        for sgn in (-1, 1):
            grid.append(f'<line x1="{cx + sgn * dx:.1f}" y1="118" x2="{cx + sgn * dx:.1f}" y2="424" stroke="rgba(255,255,255,0.045)"/>')
            grid.append(f'<text x="{cx + sgn * dx:.1f}" y="106" fill="rgba(255,255,255,0.30)" font-family="ui-monospace, Menlo, monospace" font-size="11.5" text-anchor="middle">{lbl}</text>')

    rows = [
        (166, "R", density_mult, "Raw arithmetic density (per cm³)", f"~{rhu(density_mult)}× ahead", "Blackwell B200 vs. mid-range brain tissue", "#34d399"),
        (246, "C", 1.0, "Energy / spoken word (batched)", "~1× (on par)", "Catch: 20 W also keeps the body alive", "#e4e4e7"),
        (326, "L", elec_mult, "Wall electricity (real-world)", f"{elec_mult:.1f}× more", "20 W bulb vs. 3,750 W (two hairdryers)", "#fbbf24"),
        (406, "L", heat_mult, "Heat density (per cm³)", f"~{rhu(heat_mult):,}× hotter", "Warm blood vs. chilled liquid plate", "#fbbf24"),
    ]

    parts = []
    for i, (y, side, val, lbl, vtxt, sub, col) in enumerate(rows):
        if i > 0:
            parts.append(f'<line x1="82" y1="{y - 40}" x2="1238" y2="{y - 40}" stroke="rgba(255,255,255,0.06)"/>')
        if side == "R":
            x1 = cx + lx(val)
            parts.append(f'<line x1="{cx}" y1="{y}" x2="{x1:.1f}" y2="{y}" stroke="{col}" stroke-opacity="0.48" stroke-width="3.2" stroke-linecap="round"/>')
            parts.append(f'<circle cx="{x1:.1f}" cy="{y}" r="11" fill="{col}" fill-opacity="0.18"/><circle cx="{x1:.1f}" cy="{y}" r="5" fill="{col}"/>')
            parts.append(f'<text x="{x1 + 18:.1f}" y="{y + 5}" fill="{col}" font-family="ui-monospace, Menlo, monospace" font-size="16" font-weight="600">{vtxt}</text>')
            parts.append(f'<text x="{cx - 20}" y="{y - 1}" fill="#f4f4f5" font-family="-apple-system, Inter, sans-serif" font-size="15.5" font-weight="500" text-anchor="end">{lbl}</text>')
            parts.append(f'<text x="{cx - 20}" y="{y + 20}" fill="#a1a1aa" font-family="-apple-system, Inter, sans-serif" font-size="13" text-anchor="end">{sub}</text>')
        elif side == "C":
            parts.append(f'<circle cx="{cx}" cy="{y}" r="12" fill="rgba(255,255,255,0.14)"/><circle cx="{cx}" cy="{y}" r="5" fill="#f4f4f5"/>')
            parts.append(f'<text x="{cx - 22}" y="{y + 5}" fill="#e4e4e7" font-family="ui-monospace, Menlo, monospace" font-size="15" font-weight="600" text-anchor="end">{vtxt}</text>')
            parts.append(f'<text x="{cx + 22}" y="{y - 1}" fill="#f4f4f5" font-family="-apple-system, Inter, sans-serif" font-size="15.5" font-weight="500">{lbl}</text>')
            parts.append(f'<text x="{cx + 22}" y="{y + 20}" fill="#a1a1aa" font-family="-apple-system, Inter, sans-serif" font-size="13">{sub}</text>')
        else:
            x1 = cx - lx(val)
            parts.append(f'<line x1="{cx}" y1="{y}" x2="{x1:.1f}" y2="{y}" stroke="{col}" stroke-opacity="0.48" stroke-width="3.2" stroke-linecap="round"/>')
            parts.append(f'<circle cx="{x1:.1f}" cy="{y}" r="11" fill="{col}" fill-opacity="0.18"/><circle cx="{x1:.1f}" cy="{y}" r="5" fill="{col}"/>')
            parts.append(f'<text x="{x1 - 18:.1f}" y="{y + 5}" fill="{col}" font-family="ui-monospace, Menlo, monospace" font-size="16" font-weight="600" text-anchor="end">{vtxt}</text>')
            parts.append(f'<text x="{cx + 20}" y="{y - 1}" fill="#f4f4f5" font-family="-apple-system, Inter, sans-serif" font-size="15.5" font-weight="500">{lbl}</text>')
            parts.append(f'<text x="{cx + 20}" y="{y + 20}" fill="#a1a1aa" font-family="-apple-system, Inter, sans-serif" font-size="13">{sub}</text>')

    return f"""<!DOCTYPE html><html><head><meta charset="utf-8"><style>{BASE_CSS}</style></head><body>
<div class="canvas"><svg viewBox="0 0 1320 520" width="1320" height="520">
  <text x="{cx - 210}" y="54" fill="#fbbf24" font-family="ui-monospace, Menlo, monospace" font-size="13.5" font-weight="600" letter-spacing="0.08em" text-anchor="middle">← WORSE THAN HUMAN BRAIN</text>
  <text x="{cx + 210}" y="54" fill="#34d399" font-family="ui-monospace, Menlo, monospace" font-size="13.5" font-weight="600" letter-spacing="0.08em" text-anchor="middle">AHEAD OF HUMAN BRAIN →</text>
  <text x="{cx}" y="84" fill="#f4f4f5" font-family="ui-monospace, Menlo, monospace" font-size="13.5" font-weight="600" text-anchor="middle">1× Human Brain (20 W · 1.4 L)</text>
  {''.join(grid)}
  <line x1="{cx}" y1="96" x2="{cx}" y2="438" stroke="rgba(255,255,255,0.30)" stroke-width="1.5"/>
  {''.join(parts)}
  {footer_svg(1320, 520, "VISUAL 1 · EFFICIENCY & HEAT · LOG SCALE VS. 1× HUMAN BRAIN")}
</svg></div></body></html>"""


def build_vis02_memory_storage(D: dict) -> str:
    """Visual 2 (1320x740): 3-part hardware explainer row + 3 separate storage tests for 86.1 TB."""
    S = D["single_human_vs_2026"]
    b200_mid = S["silicon_equivalence_2026"]["mid_1e16"]["b200_fp4_sys"]["units_exact"]
    st = S["storage_equivalence"]["for_86p1_TB"]
    hbm_gpus = round(st["hbm3e_b200_180GB_gpus"])
    dna_mg = st["dna_fountain_mg"]

    # Top row: 3 plain hardware icons explaining Flash vs. Chip vs. Built-in RAM
    explainer = f"""
    <text x="72" y="48" fill="#f4f4f5" font-family="ui-monospace, Menlo, monospace" font-size="13" font-weight="600" letter-spacing="0.08em">FIRST: THREE DIFFERENT PARTS OF A COMPUTER</text>
    <!-- 1. Flash storage -->
    <g transform="translate(72, 72)">
      <rect x="0" y="6" width="52" height="34" rx="5" fill="rgba(52,211,153,0.10)" stroke="#34d399" stroke-width="1.6"/>
      <circle cx="11" cy="23" r="2.8" fill="#34d399"/>
      <line x1="20" y1="23" x2="42" y2="23" stroke="#34d399" stroke-opacity="0.6" stroke-width="1.6"/>
      <text x="68" y="18" fill="#34d399" font-family="-apple-system, Inter, sans-serif" font-size="15.5" font-weight="600">Flash storage</text>
      <text x="68" y="38" fill="#a1a1aa" font-family="-apple-system, Inter, sans-serif" font-size="13">Big · slower · keeps files unplugged</text>
      <text x="68" y="54" fill="#71717a" font-family="ui-monospace, Menlo, monospace" font-size="11.5">like a phone or laptop drive</text>
    </g>
    <!-- 2. Processor chip -->
    <g transform="translate(476, 72)">
      <rect x="8" y="6" width="36" height="34" rx="4" fill="rgba(228,228,231,0.10)" stroke="#e4e4e7" stroke-width="1.6"/>
      <rect x="17" y="14" width="18" height="18" rx="2" fill="rgba(228,228,231,0.22)"/>
      <line x1="16" y1="1" x2="16" y2="6"/><line x1="26" y1="1" x2="26" y2="6"/><line x1="36" y1="1" x2="36" y2="6"/>
      <path d="M16 0 V6 M26 0 V6 M36 0 V6 M16 40 V46 M26 40 V46 M36 40 V46 M2 16 H8 M2 23 H8 M2 30 H8 M44 16 H50 M44 23 H50 M44 30 H50" stroke="#e4e4e7" stroke-opacity="0.55" stroke-width="1.4"/>
      <text x="68" y="18" fill="#f4f4f5" font-family="-apple-system, Inter, sans-serif" font-size="15.5" font-weight="600">Processor chip</text>
      <text x="68" y="38" fill="#a1a1aa" font-family="-apple-system, Inter, sans-serif" font-size="13">Small silicon square doing math</text>
      <text x="68" y="54" fill="#71717a" font-family="ui-monospace, Menlo, monospace" font-size="11.5">~{b200_mid:.1f} B200s match brain speed</text>
    </g>
    <!-- 3. Built-in working RAM -->
    <g transform="translate(876, 72)">
      <rect x="0" y="6" width="52" height="34" rx="4" fill="rgba(56,189,248,0.10)" stroke="#38bdf8" stroke-width="1.6"/>
      <rect x="6" y="12" width="11" height="22" rx="1.5" fill="#38bdf8" fill-opacity="0.42"/>
      <rect x="21" y="12" width="11" height="22" rx="1.5" fill="#38bdf8" fill-opacity="0.42"/>
      <rect x="36" y="12" width="10" height="22" rx="1.5" fill="#e4e4e7" fill-opacity="0.55"/>
      <text x="68" y="18" fill="#38bdf8" font-family="-apple-system, Inter, sans-serif" font-size="15.5" font-weight="600">Built-in working RAM</text>
      <text x="68" y="38" fill="#a1a1aa" font-family="-apple-system, Inter, sans-serif" font-size="13">Tiny · ultra-fast · welded beside math</text>
      <text x="68" y="54" fill="#71717a" font-family="ui-monospace, Menlo, monospace" font-size="11.5">only 180 GB per B200 (180–192 GB)</text>
    </g>
    """

    # Vertical offset for the 3 tests block
    dy = 122
    ax0, aw = 530.0, 440.0

    def px_a(v: float) -> float:
        return ax0 + (math.log10(v) / math.log10(2000.0)) * aw

    def px_b(yr: float) -> float:
        return ax0 + (math.log10(yr) / math.log10(15000.0)) * aw

    dots = []
    for i in range(hbm_gpus):
        r, c = i // 48, i % 48
        col = "#34d399" if i < 3 else "#38bdf8"
        op = "1" if i < 3 else "0.62"
        dots.append(f'<rect x="{ax0 + c * 9.8:.1f}" y="{438 + dy + r * 9.8:.1f}" width="7.2" height="6.8" rx="1.4" fill="{col}" fill-opacity="{op}"/>')

    return f"""<!DOCTYPE html><html><head><meta charset="utf-8"><style>{BASE_CSS}</style></head><body>
<div class="canvas"><svg viewBox="0 0 1320 740" width="1320" height="740">
  {explainer}
  <line x1="72" y1="158" x2="1248" y2="158" stroke="rgba(255,255,255,0.12)"/>
  <text x="72" y="188" fill="#f4f4f5" font-family="ui-monospace, Menlo, monospace" font-size="13" font-weight="600" letter-spacing="0.08em">THEN: THREE SEPARATE STORAGE TESTS · ONE HUMAN CORTEX (86.1 TB OF LEARNED WEIGHTS)</text>

  <!-- TEST A -->
  <line x1="72" y1="{86 + dy}" x2="1248" y2="{86 + dy}" stroke="rgba(255,255,255,0.09)"/>
  <text x="72" y="{122 + dy}" fill="#34d399" font-family="ui-monospace, Menlo, monospace" font-size="12.5" font-weight="600" letter-spacing="0.08em">TEST A · SPACE PACKING</text>
  <text x="72" y="{148 + dy}" fill="#f4f4f5" font-family="-apple-system, Inter, sans-serif" font-size="17" font-weight="500">Data squeezed into 1 cm³</text>
  <text x="72" y="{172 + dy}" fill="#a1a1aa" font-family="-apple-system, Inter, sans-serif" font-size="13.5">Shelf density alone · flash wins</text>

  <text x="{ax0 - 18}" y="{128 + dy}" fill="#a1a1aa" font-family="-apple-system, Inter, sans-serif" font-size="14" text-anchor="end">Cortical synapses</text>
  <circle cx="{ax0 + 5}" cy="{123 + dy}" r="5" fill="#e4e4e7"/>
  <text x="{ax0 + 20}" y="{128 + dy}" fill="#e4e4e7" font-family="ui-monospace, Menlo, monospace" font-size="14">1× baseline</text>

  <text x="{ax0 - 18}" y="{170 + dy}" fill="#f4f4f5" font-family="-apple-system, Inter, sans-serif" font-size="14" text-anchor="end">Bare flash memory</text>
  <line x1="{ax0}" y1="{165 + dy}" x2="{px_a(1040):.1f}" y2="{165 + dy}" stroke="#34d399" stroke-opacity="0.34" stroke-width="3" stroke-linecap="round"/>
  <line x1="{px_a(910):.1f}" y1="{165 + dy}" x2="{px_a(1040):.1f}" y2="{165 + dy}" stroke="#34d399" stroke-width="11" stroke-linecap="round"/>
  <text x="{px_a(1040) + 18:.1f}" y="{170 + dy}" fill="#34d399" font-family="ui-monospace, Menlo, monospace" font-size="16" font-weight="600">910–1,040× denser</text>
  <text x="{ax0}" y="{196 + dy}" fill="#a1a1aa" font-family="ui-monospace, Menlo, monospace" font-size="12">One cortex fits on 1 enterprise flash drive with room to spare</text>

  <!-- TEST B -->
  <line x1="72" y1="{234 + dy}" x2="1248" y2="{234 + dy}" stroke="rgba(255,255,255,0.09)"/>
  <text x="72" y="{274 + dy}" fill="#c4b5fd" font-family="ui-monospace, Menlo, monospace" font-size="12.5" font-weight="600" letter-spacing="0.08em">TEST B · UNPLUGGED LIFESPAN</text>
  <text x="72" y="{300 + dy}" fill="#f4f4f5" font-family="-apple-system, Inter, sans-serif" font-size="17" font-weight="500">Years kept with zero power</text>
  <text x="72" y="{324 + dy}" fill="#a1a1aa" font-family="-apple-system, Inter, sans-serif" font-size="13.5">No power or recopying · DNA wins</text>

  <text x="{ax0 - 18}" y="{280 + dy}" fill="#fbbf24" font-family="-apple-system, Inter, sans-serif" font-size="14" text-anchor="end">Flash drive (unplugged)</text>
  <line x1="{ax0}" y1="{275 + dy}" x2="{px_b(10):.1f}" y2="{275 + dy}" stroke="#fbbf24" stroke-width="9" stroke-linecap="round"/>
  <text x="{px_b(10) + 16:.1f}" y="{280 + dy}" fill="#fbbf24" font-family="ui-monospace, Menlo, monospace" font-size="14.5" font-weight="600">~1–10 years (fades)</text>

  <text x="{ax0 - 18}" y="{326 + dy}" fill="#f4f4f5" font-family="-apple-system, Inter, sans-serif" font-size="14" text-anchor="end">Laboratory DNA</text>
  <line x1="{ax0}" y1="{321 + dy}" x2="{px_b(1000):.1f}" y2="{321 + dy}" stroke="#c4b5fd" stroke-opacity="0.72" stroke-width="9" stroke-linecap="round"/>
  <line x1="{px_b(1000):.1f}" y1="{321 + dy}" x2="{px_b(10000):.1f}" y2="{321 + dy}" stroke="#c4b5fd" stroke-opacity="0.34" stroke-width="3" stroke-dasharray="5 6"/>
  <circle cx="{px_b(1000):.1f}" cy="{321 + dy}" r="6" fill="#c4b5fd"/>
  <text x="{px_b(1000):.1f}" y="{302 + dy}" fill="#c4b5fd" font-family="ui-monospace, Menlo, monospace" font-size="15" font-weight="600" text-anchor="middle">1,000+ yr · 0 W</text>
  <circle cx="1056" cy="{316 + dy}" r="16" fill="rgba(196,181,253,0.06)" stroke="rgba(196,181,253,0.34)" stroke-width="1.2" stroke-dasharray="2 3"/>
  <rect x="1053.5" y="{313.5 + dy}" width="5" height="5" rx="1" fill="#f4f4f5"/>
  <text x="1082" y="{313 + dy}" fill="#f4f4f5" font-family="ui-monospace, Menlo, monospace" font-size="14" font-weight="600">{dna_mg:.2f} mg</text>
  <text x="1082" y="{331 + dy}" fill="#a1a1aa" font-family="-apple-system, Inter, sans-serif" font-size="12.5">smaller than 1 salt grain</text>
  <text x="{ax0}" y="{356 + dy}" fill="#a1a1aa" font-family="ui-monospace, Menlo, monospace" font-size="12">Catch: factory chemical DNA writing still uses large reagents &amp; power</text>

  <!-- TEST C -->
  <line x1="72" y1="{392 + dy}" x2="1248" y2="{392 + dy}" stroke="rgba(255,255,255,0.09)"/>
  <text x="72" y="{432 + dy}" fill="#38bdf8" font-family="ui-monospace, Menlo, monospace" font-size="12.5" font-weight="600" letter-spacing="0.08em">TEST C · LIVE WORKING RAM</text>
  <text x="72" y="{458 + dy}" fill="#f4f4f5" font-family="-apple-system, Inter, sans-serif" font-size="17" font-weight="500">Chips needed for 86.1 TB live</text>
  <text x="72" y="{482 + dy}" fill="#a1a1aa" font-family="-apple-system, Inter, sans-serif" font-size="13.5">86,060 GB ÷ 180 GB RAM per chip</text>
  <text x="72" y="{514 + dy}" fill="#34d399" font-family="ui-monospace, Menlo, monospace" font-size="13">■ 3 chips = raw math speed (~{b200_mid:.1f})</text>
  <text x="72" y="{536 + dy}" fill="#38bdf8" font-family="ui-monospace, Menlo, monospace" font-size="13">■ {hbm_gpus - 3} more = borrowed RAM shelves</text>

  {''.join(dots)}
  <text x="{ax0 + 48 * 9.8 + 26:.1f}" y="{484 + dy}" fill="#38bdf8" font-family="ui-monospace, Menlo, monospace" font-size="34" font-weight="600">{hbm_gpus} chips</text>
  <text x="{ax0 + 48 * 9.8 + 26:.1f}" y="{512 + dy}" fill="#f4f4f5" font-family="-apple-system, Inter, sans-serif" font-size="15">instead of ~{b200_mid:.1f}</text>
  <text x="{ax0 + 48 * 9.8 + 26:.1f}" y="{534 + dy}" fill="#a1a1aa" font-family="ui-monospace, Menlo, monospace" font-size="13">~172× chip bloat</text>

  {footer_svg(1320, 740, "VISUAL 2 · FLASH, CHIP & WORKING RAM · 86.1 TB CORTEX")}
</svg></div></body></html>"""


def build_vis03_comm_short_long(C: dict) -> str:
    """Visual 3 (1320x580): Audited communication ranges & apples-to-oranges caveats."""
    c1 = C["claim_1_synapse_vs_ucie_and_pluggable"]["ratio_comparison_matrix"]
    cx, max_arm, max_log = 660.0, 430.0, 15.0

    def lx(m: float) -> float:
        return math.log10(max(1.0, m)) / max_log * max_arm

    grid = []
    for e in [3, 6, 9, 12, 15]:
        dx = e / max_log * max_arm
        sup = str(e).translate(str.maketrans("0123456789", "⁰¹²³⁴⁵⁶⁷⁸⁹"))
        if e <= 4:
            grid.append(f'<line x1="{cx - dx:.1f}" y1="112" x2="{cx - dx:.1f}" y2="496" stroke="rgba(255,255,255,0.045)"/>')
            grid.append(f'<text x="{cx - dx:.1f}" y="100" fill="rgba(255,255,255,0.30)" font-family="ui-monospace, Menlo, monospace" font-size="11.5" text-anchor="middle">10{sup}×</text>')
        grid.append(f'<line x1="{cx + dx:.1f}" y1="112" x2="{cx + dx:.1f}" y2="496" stroke="rgba(255,255,255,0.045)"/>')
        grid.append(f'<text x="{cx + dx:.1f}" y="100" fill="rgba(255,255,255,0.30)" font-family="ui-monospace, Menlo, monospace" font-size="11.5" text-anchor="middle">10{sup}×</text>')

    def short_row(y: int, v0: float, v1: float, label: str, sub: str, rtxt: str, col: str, extra_dots=()) -> str:
        x0, x1 = cx - lx(v0), cx - lx(v1)
        ed = "".join(f'<circle cx="{cx - lx(dv):.1f}" cy="{y}" r="4.2" fill="#fef3c7"/>' for dv in extra_dots)
        return (
            f'<line x1="{cx}" y1="{y}" x2="{x1:.1f}" y2="{y}" stroke="{col}" stroke-opacity="0.30" stroke-width="2.5" stroke-linecap="round"/>'
            f'<line x1="{x0:.1f}" y1="{y}" x2="{x1:.1f}" y2="{y}" stroke="{col}" stroke-opacity="0.88" stroke-width="10" stroke-linecap="round"/>'
            f'{ed}'
            f'<text x="{x1 - 16:.1f}" y="{y + 5}" fill="{col}" font-family="ui-monospace, Menlo, monospace" font-size="15.5" font-weight="600" text-anchor="end">{rtxt}</text>'
            f'<text x="{cx + 20}" y="{y}" fill="#f4f4f5" font-family="-apple-system, Inter, sans-serif" font-size="14.5" font-weight="500">{label}</text>'
            f'<text x="{cx + 20}" y="{y + 18}" fill="#a1a1aa" font-family="-apple-system, Inter, sans-serif" font-size="12.5">{sub}</text>'
        )

    x_lo, x_hi = cx + lx(6.15e12), cx + lx(6.78e14)
    x_base, x_mid = cx + lx(9.22e12), cx + lx(9.22e13)

    return f"""<!DOCTYPE html><html><head><meta charset="utf-8"><style>{BASE_CSS}</style></head><body>
<div class="canvas"><svg viewBox="0 0 1320 580" width="1320" height="580">
  <text x="{cx - 215}" y="52" fill="#fbbf24" font-family="ui-monospace, Menlo, monospace" font-size="13.5" font-weight="600" letter-spacing="0.08em" text-anchor="middle">← BIOLOGY WINS (LOWER ENERGY)</text>
  <text x="{cx + 215}" y="52" fill="#38bdf8" font-family="ui-monospace, Menlo, monospace" font-size="13.5" font-weight="600" letter-spacing="0.08em" text-anchor="middle">GLASS FIBER WINS (BANDWIDTH × DISTANCE) →</text>
  <text x="{cx}" y="82" fill="#f4f4f5" font-family="ui-monospace, Menlo, monospace" font-size="13.5" font-weight="600" text-anchor="middle">1× Human Brain</text>
  {''.join(grid)}
  <line x1="{cx}" y1="94" x2="{cx}" y2="504" stroke="rgba(255,255,255,0.30)" stroke-width="1.5"/>

  <text x="76" y="138" fill="#fbbf24" font-family="ui-monospace, Menlo, monospace" font-size="12" font-weight="600" letter-spacing="0.09em">SHORT HOPS · MM TO SERVER AISLE (SYNAPTIC VESICLE VS. SILICON LINK)</text>
  {short_row(178, 9.5, 36.7, "Chiplet copper bridges (UCIe-A / UCIe-S)", "≤2 mm silicon (~18× bare) · ≤25 mm organic (~37× bare)", "10–37× cheaper", "#fbbf24", [18.4, 36.7])}
  {short_row(234, 118.4, 413.1, "Co-packaged optics (5–9 W / 1.6T equiv.)", "Lasers moved beside processor package", "120–410× cheaper", "#f59e0b")}
  {short_row(290, 591.9, 1377.0, "1.6T plug-in DSP fiber (25–30 W)", "Server-aisle optical transceiver module", "600–1,400× cheaper", "#fbbf24")}
  <text x="76" y="336" fill="#a1a1aa" font-family="-apple-system, Inter, sans-serif" font-size="12.5">Fairness caveat: a synapse fires probabilistically (~25% chance), not as a guaranteed bit, and one unamortized cortical spike costs 10–32 pJ (≈ plug-in fiber).</text>

  <line x1="76" y1="364" x2="1244" y2="364" stroke="rgba(255,255,255,0.08)"/>

  <text x="76" y="398" fill="#38bdf8" font-family="ui-monospace, Menlo, monospace" font-size="12" font-weight="600" letter-spacing="0.09em">LONG HAUL · BANDWIDTH × DISTANCE (NOT RAW SIGNAL SPEED)</text>
  <line x1="{cx}" y1="444" x2="{x_hi:.1f}" y2="444" stroke="#38bdf8" stroke-opacity="0.32" stroke-width="3"/>
  <line x1="{x_lo:.1f}" y1="444" x2="{x_hi:.1f}" y2="444" stroke="#38bdf8" stroke-opacity="0.82" stroke-width="11" stroke-linecap="round"/>
  <circle cx="{x_base:.1f}" cy="444" r="6" fill="#e0f2fe"/>
  <circle cx="{x_mid:.1f}" cy="444" r="4.5" fill="#38bdf8"/>
  <text x="{x_hi:.1f}" y="418" fill="#38bdf8" font-family="ui-monospace, Menlo, monospace" font-size="18.5" font-weight="600" text-anchor="end">6T–678T× ahead</text>
  <text x="{x_base - 10:.1f}" y="476" fill="#d4d4d8" font-family="ui-monospace, Menlo, monospace" font-size="12" text-anchor="end">9.22T× base (10 bps/axon)</text>
  <text x="{x_mid + 12:.1f}" y="476" fill="#7dd3fc" font-family="ui-monospace, Menlo, monospace" font-size="12">~92T× at ~1 Hz avg</text>
  <text x="{cx - 22}" y="440" fill="#f4f4f5" font-family="-apple-system, Inter, sans-serif" font-size="15.5" font-weight="500" text-anchor="end">Corpus callosum bridge</text>
  <text x="{cx - 22}" y="460" fill="#a1a1aa" font-family="-apple-system, Inter, sans-serif" font-size="12.5" text-anchor="end">~200M axons · ~10 cm · self-powered</text>
  <text x="76" y="516" fill="#a1a1aa" font-family="-apple-system, Inter, sans-serif" font-size="12.5">Power caveat: NICT’s May 2025 0.125 mm 19-core fiber (1.02 Pbps × 1,808 km) used 21 active optical-amplifier spans + undisclosed kilowatt-scale lasers/DSPs.</text>

  {footer_svg(1320, 580, "VISUAL 3 · AUDITED COMMUNICATION RANGES · SHORT VS. LONG HAUL")}
</svg></div></body></html>"""


def build_vis04_learning_frontier(F: dict) -> str:
    """Visual 4 (1320x740): 2024–2026 frontier models log-scale training energy + token bar."""
    # Exact verified entries sorted ascending by midpoint/upper energy multiple vs. 18-yr brain (3.156 MWh)
    rows = [
        ("DeepSeek-V4-Flash", "Jun 2026", 470, 940, "6nd", "1.5–3.0 GWh · 470–940×"),
        ("Kimi K2", "Jul 2025", 561, 1121, "6nd", "1.8–3.5 GWh · 561–1,121×"),
        ("Llama 4 Maverick*", "Apr 2025", 1106, 1106, "disc", "3.49 GWh · 1,106×"),
        ("DeepSeek-V3", "Dec 2024", 1295, 1295, "disc", "4.09 GWh · 1,295×"),
        ("Qwen3-235B-A22B", "May 2025", 895, 1790, "6nd", "2.8–5.7 GWh · 895–1,790×"),
        ("Llama 4 Scout*", "Apr 2025", 2323, 2323, "disc", "7.33 GWh · 2,323×"),
        ("DeepSeek-V4-Pro", "Jun 2026", 1828, 3655, "6nd", "5.8–11.5 GWh · 1,828–3,655×"),
        ("Llama 3.1 405B", "Jul 2024", 14329, 14329, "disc", "45.2 GWh · 14,329×"),
        ("GPT-5", "2025", 9418, 24865, "ep", "29.7–78.5 GWh · ~9.4k–24.9k×"),
        ("Grok 3", "Feb 2025", 75291, 75291, "ep", "237.6 GWh · ~75,291×"),
        ("Grok 4", "Jul 2025", 98233, 98233, "ep", "310 GWh · ~98,233×"),
        ("GPT-4.5", "Feb 2025", 71580, 143160, "ep", "226–452 GWh · ~71.6k–143k×"),
    ]
    colors = {"disc": "#34d399", "6nd": "#38bdf8", "ep": "#fbbf24"}
    bx0, bw = 278.0, 680.0
    lmin, lmax = 2.0, 5.4  # 100× .. 251,188×

    def xp(val: float) -> float:
        return bx0 + ((math.log10(val) - lmin) / (lmax - lmin)) * bw

    grid = []
    for v, lbl in [(100, "100×"), (1000, "1,000×"), (10000, "10,000×"), (100000, "100,000×")]:
        gx = xp(v)
        grid.append(f'<line x1="{gx:.1f}" y1="112" x2="{gx:.1f}" y2="546" stroke="rgba(255,255,255,0.06)"/>')
        grid.append(f'<text x="{gx:.1f}" y="102" fill="rgba(255,255,255,0.34)" font-family="ui-monospace, Menlo, monospace" font-size="11.5" text-anchor="middle">{lbl}</text>')

    bars = []
    for i, (name, date, lo, hi, kind, lbl) in enumerate(rows):
        y = 132 + i * 35
        col = colors[kind]
        bars.append(f'<text x="{bx0 - 16}" y="{y + 4}" fill="#f4f4f5" font-family="-apple-system, Inter, sans-serif" font-size="13.5" font-weight="500" text-anchor="end">{name} <tspan fill="#71717a" font-family="ui-monospace, Menlo, monospace" font-size="11">{date}</tspan></text>')
        bars.append(f'<line x1="{bx0}" y1="{y}" x2="{xp(lo):.1f}" y2="{y}" stroke="{col}" stroke-opacity="0.24" stroke-width="2.2"/>')
        if hi > lo:
            bars.append(f'<line x1="{xp(lo):.1f}" y1="{y}" x2="{xp(hi):.1f}" y2="{y}" stroke="{col}" stroke-opacity="0.88" stroke-width="10" stroke-linecap="round"/>')
        else:
            bars.append(f'<circle cx="{xp(lo):.1f}" cy="{y}" r="5.5" fill="{col}"/>')
        bars.append(f'<text x="{xp(hi) + 14:.1f}" y="{y + 4}" fill="{col}" font-family="ui-monospace, Menlo, monospace" font-size="12.5" font-weight="600">{lbl}</text>')

    # Bottom compact strip (b): Words/tokens seen
    tx0, tw = 278.0, 680.0
    def txp(w: float) -> float:
        return tx0 + ((math.log10(w) - 7.5) / (math.log10(6e13) - 7.5)) * tw

    return f"""<!DOCTYPE html><html><head><meta charset="utf-8"><style>{BASE_CSS}</style></head><body>
<div class="canvas"><svg viewBox="0 0 1320 740" width="1320" height="740">
  <text x="72" y="48" fill="#f4f4f5" font-family="ui-monospace, Menlo, monospace" font-size="13" font-weight="600" letter-spacing="0.08em">A · TRAINING ELECTRICITY VS. ONE 18-YEAR BRAIN (3.16 MWH · LOG SCALE)</text>
  <!-- Compact 3-dot legend -->
  <circle cx="80" cy="76" r="4.5" fill="#34d399"/><text x="92" y="80" fill="#d4d4d8" font-family="-apple-system, Inter, sans-serif" font-size="12.5">Disclosed GPU-hrs (*codistilled, teacher excl.)</text>
  <circle cx="430" cy="76" r="4.5" fill="#38bdf8"/><text x="442" y="80" fill="#d4d4d8" font-family="-apple-system, Inter, sans-serif" font-size="12.5">6ND lower-bound (2.14–4.28 pJ/FLOP)</text>
  <circle cx="728" cy="76" r="4.5" fill="#fbbf24"/><text x="740" y="80" fill="#d4d4d8" font-family="-apple-system, Inter, sans-serif" font-size="12.5">Epoch AI estimate (closed labs — not metered)</text>

  {''.join(grid)}
  <line x1="{bx0}" y1="112" x2="{bx0}" y2="546" stroke="rgba(255,255,255,0.18)"/>
  {''.join(bars)}

  <line x1="72" y1="572" x2="1248" y2="572" stroke="rgba(255,255,255,0.09)"/>
  <text x="72" y="598" fill="#c4b5fd" font-family="ui-monospace, Menlo, monospace" font-size="12" font-weight="600" letter-spacing="0.08em">B · WORDS / TOKENS SEEN (LOG SCALE)</text>
  <text x="{tx0 - 16}" y="628" fill="#d4d4d8" font-family="-apple-system, Inter, sans-serif" font-size="13" text-anchor="end">Human (age 0–18)</text>
  <line x1="{txp(1e8):.1f}" y1="623" x2="{txp(5e8):.1f}" y2="623" stroke="#34d399" stroke-width="10" stroke-linecap="round"/>
  <text x="{txp(5e8) + 14:.1f}" y="628" fill="#34d399" font-family="ui-monospace, Menlo, monospace" font-size="13" font-weight="600">100M–500M words</text>

  <text x="{tx0 - 16}" y="658" fill="#d4d4d8" font-family="-apple-system, Inter, sans-serif" font-size="13" text-anchor="end">2024–2026 open AI</text>
  <line x1="{tx0}" y1="653" x2="{txp(14.8e12):.1f}" y2="653" stroke="#c4b5fd" stroke-opacity="0.28" stroke-width="2.5"/>
  <line x1="{txp(14.8e12):.1f}" y1="653" x2="{txp(40e12):.1f}" y2="653" stroke="#c4b5fd" stroke-width="10" stroke-linecap="round"/>
  <text x="{txp(40e12) + 14:.1f}" y="658" fill="#c4b5fd" font-family="ui-monospace, Menlo, monospace" font-size="13" font-weight="600">14.8T–40T tokens (30k–400k×)</text>

  <text x="660" y="688" fill="#a1a1aa" font-family="-apple-system, Inter, sans-serif" font-size="12" text-anchor="middle">Why 47.3 PB raw senses ≠ 62.4 TB text: uncompressed video dwarfs text in bytes without carrying more meaning. The real lesson is pruning noise to ~10 bits/s.</text>
  {footer_svg(1320, 740, "VISUAL 4 · 2024–2026 FRONTIER TRAINING ENERGY & TOKENS")}
</svg></div></body></html>"""


def build_vis05_scorecard(D: dict) -> str:
    """Visual 5 (1320x740): Overall 4-yardstick scorecard updated with 2026 audited ranges."""
    cx, max_arm, max_log = 660.0, 430.0, 15.0

    def lx(m: float) -> float:
        return math.log10(max(1.0, m)) / max_log * max_arm

    groups = [
        ("1 · EFFICIENCY & HEAT", 134, [
            (168, "R", 78.75, 78.75, "Raw math density (per cm³)", "~79× ahead", "#34d399"),
            (208, "C", 1.0, 1.0, "Batched energy / spoken word", "~1× (20 W catch)", "#e4e4e7"),
            (248, "L", 187.5, 264.0, "Wall electricity (chip / GB200 rack)", "187.5–264× behind", "#fbbf24"),
            (288, "L", 4375.0, 4375.0, "Heat density (per cm³)", "~4,375× behind", "#fbbf24"),
        ]),
        ("2 · MEMORY & STORAGE", 326, [
            (360, "R", 910.0, 1040.0, "Flash density vs. synapses", "~910–1,040× ahead", "#34d399"),
        ]),
        ("3 · COMMUNICATION & SPEED", 398, [
            (432, "R", 6.15e12, 6.78e14, "Long-haul fiber (bw × distance)", "6T–678T× (9.22T× base)", "#38bdf8"),
            (472, "L", 10.0, 37.0, "Short copper hops (UCIe-A / S)", "10–37× behind", "#fbbf24"),
        ]),
        ("4 · LEARNING (2024–2026)", 510, [
            (544, "L", 470.0, 14329.0, "Open-model training energy", "470–14,329× behind", "#34d399"),
            (584, "L", 9418.0, 143160.0, "Closed-frontier estimates (Epoch)", "~9k–143k× behind", "#fbbf24"),
            (624, "L", 29600.0, 400000.0, "Words / tokens to learn", "30k–400k× more", "#c4b5fd"),
        ]),
    ]

    grid = []
    for e in [3, 6, 9, 12, 15]:
        dx = e / max_log * max_arm
        sup = str(e).translate(str.maketrans("0123456789", "⁰¹²³⁴⁵⁶⁷⁸⁹"))
        if e <= 6:
            grid.append(f'<line x1="{cx - dx:.1f}" y1="116" x2="{cx - dx:.1f}" y2="648" stroke="rgba(255,255,255,0.045)"/>')
            grid.append(f'<text x="{cx - dx:.1f}" y="106" fill="rgba(255,255,255,0.30)" font-family="ui-monospace, Menlo, monospace" font-size="11.5" text-anchor="middle">10{sup}×</text>')
        grid.append(f'<line x1="{cx + dx:.1f}" y1="116" x2="{cx + dx:.1f}" y2="648" stroke="rgba(255,255,255,0.045)"/>')
        grid.append(f'<text x="{cx + dx:.1f}" y="106" fill="rgba(255,255,255,0.30)" font-family="ui-monospace, Menlo, monospace" font-size="11.5" text-anchor="middle">10{sup}×</text>')

    parts = []
    for gname, gy, rows in groups:
        parts.append(f'<line x1="76" y1="{gy - 12}" x2="1244" y2="{gy - 12}" stroke="rgba(255,255,255,0.07)"/>')
        parts.append(f'<text x="76" y="{gy + 7}" fill="rgba(255,255,255,0.44)" font-family="ui-monospace, Menlo, monospace" font-size="11.5" font-weight="600" letter-spacing="0.08em">{gname}</text>')
        for y, side, v0, v1, lbl, vtxt, col in rows:
            if side == "L":
                x1, x0 = cx - lx(v1), cx - lx(v0)
                parts.append(f'<line x1="{cx}" y1="{y}" x2="{x1:.1f}" y2="{y}" stroke="{col}" stroke-opacity="0.32" stroke-width="2.4" stroke-linecap="round"/>')
                if v1 > v0:
                    parts.append(f'<line x1="{x0:.1f}" y1="{y}" x2="{x1:.1f}" y2="{y}" stroke="{col}" stroke-opacity="0.82" stroke-width="7.5" stroke-linecap="round"/>')
                else:
                    parts.append(f'<circle cx="{x1:.1f}" cy="{y}" r="8.5" fill="{col}" fill-opacity="0.18"/><circle cx="{x1:.1f}" cy="{y}" r="4.2" fill="{col}"/>')
                parts.append(f'<text x="{x1 - 14:.1f}" y="{y + 5}" fill="{col}" font-family="ui-monospace, Menlo, monospace" font-size="13.5" font-weight="600" text-anchor="end">{vtxt}</text>')
                parts.append(f'<text x="{cx + 16}" y="{y + 5}" fill="#d4d4d8" font-family="-apple-system, Inter, sans-serif" font-size="14.5">{lbl}</text>')
            elif side == "C":
                parts.append(f'<circle cx="{cx}" cy="{y}" r="10" fill="rgba(255,255,255,0.14)"/><circle cx="{cx}" cy="{y}" r="4.2" fill="#f4f4f5"/>')
                parts.append(f'<text x="{cx - 16}" y="{y + 5}" fill="#a1a1aa" font-family="ui-monospace, Menlo, monospace" font-size="13.5" text-anchor="end">{vtxt}</text>')
                parts.append(f'<text x="{cx + 16}" y="{y + 5}" fill="#f4f4f5" font-family="-apple-system, Inter, sans-serif" font-size="14.5">{lbl}</text>')
            else:
                x1, x0 = cx + lx(v1), cx + lx(v0)
                parts.append(f'<line x1="{cx}" y1="{y}" x2="{x1:.1f}" y2="{y}" stroke="{col}" stroke-opacity="0.34" stroke-width="2.4" stroke-linecap="round"/>')
                if v1 > v0:
                    parts.append(f'<line x1="{x0:.1f}" y1="{y}" x2="{x1:.1f}" y2="{y}" stroke="{col}" stroke-opacity="0.82" stroke-width="7.5" stroke-linecap="round"/>')
                else:
                    parts.append(f'<circle cx="{x1:.1f}" cy="{y}" r="8.5" fill="{col}" fill-opacity="0.18"/><circle cx="{x1:.1f}" cy="{y}" r="4.2" fill="{col}"/>')
                if v1 > 1e9:
                    parts.append(f'<circle cx="{cx + lx(9.22e12):.1f}" cy="{y}" r="4.2" fill="#e0f2fe"/>')
                    parts.append(f'<text x="{x1:.1f}" y="{y - 14}" fill="{col}" font-family="ui-monospace, Menlo, monospace" font-size="13.5" font-weight="600" text-anchor="end">{vtxt}</text>')
                else:
                    parts.append(f'<text x="{x1 + 14:.1f}" y="{y + 5}" fill="{col}" font-family="ui-monospace, Menlo, monospace" font-size="13.5" font-weight="600">{vtxt}</text>')
                parts.append(f'<text x="{cx - 16}" y="{y + 5}" fill="#d4d4d8" font-family="-apple-system, Inter, sans-serif" font-size="14.5" text-anchor="end">{lbl}</text>')

    return f"""<!DOCTYPE html><html><head><meta charset="utf-8"><style>{BASE_CSS}</style></head><body>
<div class="canvas"><svg viewBox="0 0 1320 740" width="1320" height="740">
  <text x="{cx - 185}" y="58" fill="#fbbf24" font-family="ui-monospace, Menlo, monospace" font-size="13.5" font-weight="600" letter-spacing="0.08em" text-anchor="middle">← BEHIND HUMAN BRAIN</text>
  <text x="{cx + 185}" y="58" fill="#34d399" font-family="ui-monospace, Menlo, monospace" font-size="13.5" font-weight="600" letter-spacing="0.08em" text-anchor="middle">AHEAD OF HUMAN BRAIN →</text>
  <text x="{cx}" y="86" fill="#f4f4f5" font-family="ui-monospace, Menlo, monospace" font-size="13.5" font-weight="600" text-anchor="middle">1× Human Brain</text>
  {''.join(grid)}
  <line x1="{cx}" y1="98" x2="{cx}" y2="652" stroke="rgba(255,255,255,0.28)" stroke-width="1.4"/>
  {''.join(parts)}
  {footer_svg(1320, 740, "VISUAL 5 · OVERALL FOUR-YARDSTICK SCORECARD · 2026 AUDITED RANGES")}
</svg></div></body></html>"""


def build_vis06_match_one_brain(D: dict) -> str:
    """Visual 6 (1320x760): Bespoke 1-on-1 'To match X -> you need Y' recipe diagram."""
    S = D["single_human_vs_2026"]
    b200_mid = S["silicon_equivalence_2026"]["mid_1e16"]["b200_fp4_sys"]
    hbm_gpus = round(S["storage_equivalence"]["for_86p1_TB"]["hbm3e_b200_180GB_gpus"])
    dna_mg = S["storage_equivalence"]["for_86p1_TB"]["dna_fountain_mg"]

    mini_grid = []
    for i in range(hbm_gpus):
        r, c = i // 24, i % 24
        col = "#34d399" if i < 3 else "#38bdf8"
        op = "1" if i < 3 else "0.58"
        mini_grid.append(f'<rect x="{c * 4.4:.1f}" y="{r * 3.6:.1f}" width="3.0" height="2.4" rx="0.6" fill="{col}" fill-opacity="{op}"/>')

    def row_frame(y: int, label_k: str, left_icon: str, left_big: str, left_sub: str, right_icon: str, right_big: str, right_sub: str, col: str) -> str:
        return f"""
        <line x1="72" y1="{y - 54}" x2="1248" y2="{y - 54}" stroke="rgba(255,255,255,0.08)"/>
        <text x="72" y="{y - 26}" fill="rgba(255,255,255,0.44)" font-family="ui-monospace, Menlo, monospace" font-size="11.5" font-weight="600" letter-spacing="0.09em">{label_k}</text>
        <g transform="translate(82, {y - 12})">{left_icon}</g>
        <text x="172" y="{y + 18}" fill="#f4f4f5" font-family="ui-monospace, Menlo, monospace" font-size="22" font-weight="600">{left_big}</text>
        <text x="172" y="{y + 42}" fill="#a1a1aa" font-family="-apple-system, Inter, sans-serif" font-size="14.5">{left_sub}</text>
        <line x1="518" y1="{y + 20}" x2="646" y2="{y + 20}" stroke="{col}" stroke-opacity="0.45" stroke-width="1.6"/>
        <path d="M 638 14 L 648 20 L 638 26" transform="translate(0, {y})" fill="none" stroke="{col}" stroke-opacity="0.75" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>
        <g transform="translate(684, {y - 12})">{right_icon}</g>
        <text x="808" y="{y + 18}" fill="{col}" font-family="ui-monospace, Menlo, monospace" font-size="22" font-weight="600">{right_big}</text>
        <text x="808" y="{y + 42}" fill="#d4d4d8" font-family="-apple-system, Inter, sans-serif" font-size="14.5">{right_sub}</text>
        """

    icon_brain = '<path d="M32 10 C15 10 8 24 10 38 C12 49 20 56 32 56 C44 56 52 49 54 38 C56 24 49 10 32 10 Z" fill="rgba(52,211,153,0.12)" stroke="#34d399" stroke-width="1.8"/><path d="M32 10 L32 56 M20 26 C24 22 28 24 32 22 M44 26 C40 22 36 24 32 22 M19 39 C24 42 28 40 32 42 M45 39 C40 42 36 40 32 42" fill="none" stroke="#34d399" stroke-opacity="0.55" stroke-width="1.3"/>'
    icon_chips3 = '<rect x="14" y="10" width="44" height="12" rx="3" fill="rgba(56,189,248,0.22)" stroke="#38bdf8" stroke-width="1.6"/><rect x="14" y="27" width="44" height="12" rx="3" fill="rgba(56,189,248,0.22)" stroke="#38bdf8" stroke-width="1.6"/><rect x="14" y="44" width="44" height="12" rx="3" fill="rgba(56,189,248,0.22)" stroke="#38bdf8" stroke-width="1.6"/>'
    icon_bulb = '<circle cx="32" cy="24" r="14" fill="rgba(52,211,153,0.12)" stroke="#34d399" stroke-width="1.8"/><path d="M25 36 L25 46 L39 46 L39 36 M27 52 L37 52" fill="none" stroke="#34d399" stroke-width="1.8" stroke-linecap="round"/><line x1="32" y1="3" x2="32" y2="6" stroke="#34d399" stroke-width="1.5" stroke-linecap="round"/>'
    icon_dryers = (
        '<g transform="translate(-4,4)"><path d="M6 16 L30 12 L30 28 L6 24 Z" fill="rgba(251,191,36,0.16)" stroke="#fbbf24" stroke-width="1.6" stroke-linejoin="round"/><path d="M18 26 L14 44 L20 44 L24 27" fill="none" stroke="#fbbf24" stroke-width="1.6"/><path d="M35 16 L43 16 M35 20 L46 20 M35 24 L43 24" stroke="#fbbf24" stroke-opacity="0.7" stroke-width="1.3" stroke-linecap="round"/></g>'
        '<g transform="translate(46,16)"><path d="M6 16 L30 12 L30 28 L6 24 Z" fill="rgba(251,191,36,0.16)" stroke="#fbbf24" stroke-width="1.6" stroke-linejoin="round"/><path d="M18 26 L14 44 L20 44 L24 27" fill="none" stroke="#fbbf24" stroke-width="1.6"/><path d="M35 16 L43 16 M35 20 L46 20 M35 24 L43 24" stroke="#fbbf24" stroke-opacity="0.7" stroke-width="1.3" stroke-linecap="round"/></g>'
    )
    icon_drop = '<path d="M32 10 C32 10 14 30 14 42 C14 52 22 58 32 58 C42 58 50 52 50 42 C50 30 32 10 32 10 Z" fill="rgba(52,211,153,0.12)" stroke="#34d399" stroke-width="1.8"/>'
    icon_cool = '<rect x="10" y="14" width="66" height="36" rx="6" fill="rgba(251,191,36,0.08)" stroke="#fbbf24" stroke-width="1.6"/><path d="M10 26 C26 26 26 38 43 38 C60 38 60 26 76 26" fill="none" stroke="#38bdf8" stroke-width="2.2"/><path d="M22 10 L22 4 M43 10 L43 3 M64 10 L64 4" stroke="#fbbf24" stroke-width="1.6" stroke-linecap="round"/>'
    icon_drive = '<rect x="10" y="20" width="44" height="28" rx="4" fill="rgba(52,211,153,0.10)" stroke="#34d399" stroke-width="1.6"/><circle cx="20" cy="34" r="2.5" fill="#34d399"/><line x1="29" y1="34" x2="46" y2="34" stroke="#34d399" stroke-opacity="0.6" stroke-width="1.6"/>'
    icon_478 = f'<g transform="translate(-8, -2)">{"".join(mini_grid)}</g>'
    icon_bolt_bio = '<path d="M36 8 L16 36 L30 36 L26 56 L48 26 L34 26 Z" fill="rgba(52,211,153,0.12)" stroke="#34d399" stroke-width="1.7" stroke-linejoin="round"/>'
    icon_bolt_ai = '<g transform="translate(0,0)"><path d="M24 8 L8 36 L20 36 L16 56 L34 26 L22 26 Z" fill="rgba(196,181,253,0.16)" stroke="#c4b5fd" stroke-width="1.5" stroke-linejoin="round"/><path d="M58 8 L42 36 L54 36 L50 56 L68 26 L56 26 Z" fill="rgba(196,181,253,0.16)" stroke="#c4b5fd" stroke-width="1.5" stroke-linejoin="round"/></g>'

    rows = (
        row_frame(148, "1 · RAW ARITHMETIC SPEED", icon_brain, "10 quadrillion ops/s", "One mid-range human brain", icon_chips3, f"~{b200_mid['units_exact']:.1f} Blackwell chips", "Tiny die footprint for pure math", "#38bdf8")
        + row_frame(266, "2 · ELECTRICITY AT THE WALL", icon_bulb, "20 watts", "Dim bedroom lightbulb", icon_dryers, "3,750 watts · 187.5× more", "Two roaring hairdryers blasting nonstop", "#fbbf24")
        + row_frame(384, "3 · HEAT DENSITY (PER CM³)", icon_drop, "0.014 W / cm³", "Cooled by warm blood flow", icon_cool, "62.5 W / cm³ · 4,375× hotter", "Needs pumps & chilled liquid plates", "#fbbf24")
        + row_frame(502, "4 · LIVE WORKING RAM", icon_drive, "86.1 TB", f"1 flash drive · {dna_mg:.2f} mg DNA speck", icon_478, f"{hbm_gpus} chips", "Just for 180 GB RAM shelves each", "#38bdf8")
        + row_frame(620, "5 · 18-YEAR LEARNING ENERGY", icon_bolt_bio, "3.16 MWh", "100M–500M words · age 0–18", icon_bolt_ai, "~500–14,300× open", "Closed frontier est. up to ~143,000× (GPT-4.5)", "#c4b5fd")
    )

    return f"""<!DOCTYPE html><html><head><meta charset="utf-8"><style>{BASE_CSS}</style></head><body>
<div class="canvas"><svg viewBox="0 0 1320 760" width="1320" height="760">
  <text x="72" y="58" fill="#34d399" font-family="ui-monospace, Menlo, monospace" font-size="13.5" font-weight="600" letter-spacing="0.08em">TO MATCH ONE HUMAN BRAIN</text>
  <text x="684" y="58" fill="#38bdf8" font-family="ui-monospace, Menlo, monospace" font-size="13.5" font-weight="600" letter-spacing="0.08em">YOU NEED (LATE-2026 SILICON)</text>
  {rows}
  <line x1="72" y1="686" x2="1248" y2="686" stroke="rgba(255,255,255,0.08)"/>
  <text x="660" y="705" fill="#a1a1aa" font-family="-apple-system, Inter, sans-serif" font-size="13.5" text-anchor="middle">Raw hardware speed does not automatically produce a child’s common sense or continual physical learning.</text>
  {footer_svg(1320, 760, "VISUAL 6 · ONE HUMAN BRAIN RECIPE")}
</svg></div></body></html>"""


def build_vis07_two_clocks(D: dict) -> str:
    """Visual 7 (1320x590): Two-clock timeline (2026->2060) — zero overlap, clean label placement."""
    T = D["timelines_2026_2050"]
    start = T["baseline_2026_b200_fp4_eff_TOP_J"]
    yr_mod = T["hardware_only_post_dennard"]["moderate_1p40x_yr"]["year_500_TOP_J"]
    yr_cons = T["hardware_only_post_dennard"]["conservative_1p25x_yr"]["year_500_TOP_J"]
    kw_floor = D["all_humanity_combined_8p2B"]["landauer_oracle"]["mid_1e16"]["power_300K_W"] / 1000.0

    pl, pr, pt, pb_y = 112, 96, 74, 466
    pw, ph = 1320 - pl - pr, pb_y - pt
    y0_yr, y1_yr = 2026, 2062
    lmin, lmax = 0.25, 4.05

    def px(yr: float) -> float:
        return pl + (yr - y0_yr) / (y1_yr - y0_yr) * pw

    def py(val: float) -> float:
        lv = max(lmin, min(lmax, math.log10(max(val, 1e-6))))
        return pt + (1.0 - (lv - lmin) / (lmax - lmin)) * ph

    def path_of(pts):
        return " ".join(("M" if i == 0 else "L") + f" {x:.1f} {y:.1f}" for i, (x, y) in enumerate(pts))

    raw_top, bot_pts = [], []
    for k in range(0, (y1_yr - y0_yr) * 8 + 1):
        yr = y0_yr + k * 0.125
        vh, vl = start * (1.40 ** (yr - y0_yr)), start * (1.25 ** (yr - y0_yr))
        if vh <= 10 ** lmax:
            raw_top.append((px(yr), py(vh)))
        if vl <= 10 ** lmax:
            bot_pts.append((px(yr), py(vl)))
    band = path_of(list(raw_top) + [(px(y1_yr), pt)]) + " " + " ".join(f"L {x:.1f} {y:.1f}" for x, y in reversed(bot_pts)) + " Z"

    st_pts = []
    for k in range(0, 140):
        yr = y0_yr + k * 0.2
        if yr > 2046:
            break
        t = yr - y0_yr
        v = start * (3.68 ** t) if t <= 4.0 else 500.0 * (1.30 ** ((t - 4.0) * 0.72))
        if math.log10(v) > lmax - 0.05:
            break
        st_pts.append((px(yr), py(v)))

    xt = "".join(
        f'<text x="{px(yr):.1f}" y="{pb_y + 26}" fill="rgba(255,255,255,0.42)" font-family="ui-monospace, Menlo, monospace" font-size="13" text-anchor="middle">{yr}</text>'
        for yr in [2026, 2030, 2040, 2050, 2060]
    )
    yy50, yy500, yy5000 = py(50), py(500), py(5000)
    lag_x0, lag_x1 = px(yr_mod), px(yr_mod + 10)

    return f"""<!DOCTYPE html><html><head><meta charset="utf-8"><style>{BASE_CSS}</style></head><body>
<div class="canvas"><svg viewBox="0 0 1320 590" width="1320" height="590">
  <text x="72" y="46" fill="#f4f4f5" font-family="ui-monospace, Menlo, monospace" font-size="13.5" font-weight="600" letter-spacing="0.08em">TWO CLOCKS TO HUMAN-BRAIN EFFICIENCY (50 – 5,000 TOPS / W UNCERTAINTY BAND)</text>

  <line x1="{pl}" y1="{pb_y}" x2="{1320 - pr}" y2="{pb_y}" stroke="rgba(255,255,255,0.14)"/>
  <line x1="{pl}" y1="{pt}" x2="{pl}" y2="{pb_y}" stroke="rgba(255,255,255,0.08)"/>
  <text x="{pl - 14}" y="{yy50 + 4:.1f}" fill="#a1a1aa" font-family="ui-monospace, Menlo, monospace" font-size="11.5" text-anchor="end">50</text>
  <text x="{pl - 14}" y="{yy500 + 4:.1f}" fill="#34d399" font-family="ui-monospace, Menlo, monospace" font-size="12" font-weight="600" text-anchor="end">500</text>
  <text x="{pl - 14}" y="{yy5000 + 4:.1f}" fill="#a1a1aa" font-family="ui-monospace, Menlo, monospace" font-size="11.5" text-anchor="end">5,000</text>
  <text x="36" y="{(pt + pb_y) / 2:.1f}" fill="rgba(255,255,255,0.36)" font-family="ui-monospace, Menlo, monospace" font-size="11" text-anchor="middle" transform="rotate(-90 36 {(pt + pb_y) / 2:.1f})">TRILLION OPS / JOULE (LOG)</text>
  {xt}

  <line x1="{pl}" y1="{yy50:.1f}" x2="{1320 - pr}" y2="{yy50:.1f}" stroke="rgba(52,211,153,0.22)" stroke-dasharray="3 6"/>
  <text x="{1320 - pr}" y="{yy50 + 18:.1f}" fill="rgba(52,211,153,0.82)" font-family="ui-monospace, Menlo, monospace" font-size="11.5" text-anchor="end">Low brain (10¹⁵ ops/s) · ~2035–2039</text>

  <line x1="{pl}" y1="{yy5000:.1f}" x2="{1320 - pr}" y2="{yy5000:.1f}" stroke="rgba(52,211,153,0.22)" stroke-dasharray="3 6"/>
  <text x="{pl + 16}" y="{yy5000 - 11:.1f}" fill="rgba(52,211,153,0.82)" font-family="ui-monospace, Menlo, monospace" font-size="11.5">High brain (10¹⁷ ops/s) · past 2060</text>

  <rect x="{lag_x0:.1f}" y="{yy500:.1f}" width="{lag_x1 - lag_x0:.1f}" height="{pb_y - yy500:.1f}" fill="rgba(251,191,36,0.06)"/>
  <line x1="{lag_x0:.1f}" y1="{yy500:.1f}" x2="{lag_x0:.1f}" y2="{pb_y}" stroke="rgba(251,191,36,0.24)" stroke-dasharray="3 5"/>
  <line x1="{lag_x1:.1f}" y1="{yy500:.1f}" x2="{lag_x1:.1f}" y2="{pb_y}" stroke="rgba(251,191,36,0.24)" stroke-dasharray="3 5"/>
  <text x="{(lag_x0 + lag_x1) / 2:.1f}" y="{pb_y - 16}" fill="#fbbf24" fill-opacity="0.88" font-family="ui-monospace, Menlo, monospace" font-size="12.5" text-anchor="middle">5–15 yr factory lag</text>

  <line x1="{pl}" y1="{yy500:.1f}" x2="{1320 - pr}" y2="{yy500:.1f}" stroke="#34d399" stroke-opacity="0.62" stroke-width="1.5" stroke-dasharray="6 6"/>
  <text x="{1320 - pr}" y="{yy500 - 10:.1f}" fill="#34d399" font-family="ui-monospace, Menlo, monospace" font-size="13" font-weight="600" text-anchor="end">Mid brain assumption (10¹⁶ ops/s)</text>

  <path d="{band}" fill="rgba(56,189,248,0.14)"/>
  <path d="{path_of(raw_top)}" fill="none" stroke="#38bdf8" stroke-width="2.5" stroke-linecap="round"/>
  <path d="{path_of(bot_pts)}" fill="none" stroke="#38bdf8" stroke-opacity="0.64" stroke-width="1.9" stroke-linecap="round"/>
  <path d="{path_of(st_pts)}" fill="none" stroke="#c4b5fd" stroke-opacity="0.78" stroke-width="2.2" stroke-dasharray="6 6" stroke-linecap="round"/>

  <circle cx="{px(2026):.1f}" cy="{py(start):.1f}" r="5" fill="#38bdf8"/>
  <text x="{px(2026) + 16:.1f}" y="{py(start) + 5:.1f}" fill="#d4d4d8" font-family="ui-monospace, Menlo, monospace" font-size="12.5">2026 Blackwell (2.7)</text>

  <circle cx="{px(2030):.1f}" cy="{yy500:.1f}" r="11" fill="#c4b5fd" fill-opacity="0.18"/><circle cx="{px(2030):.1f}" cy="{yy500:.1f}" r="5" fill="#c4b5fd"/>
  <text x="{px(2030):.1f}" y="{yy500 - 20:.1f}" fill="#c4b5fd" font-family="ui-monospace, Menlo, monospace" font-size="15.5" font-weight="600" text-anchor="middle">~2030</text>
  <text x="{px(2030):.1f}" y="{yy500 - 39:.1f}" fill="#a1a1aa" font-family="-apple-system, Inter, sans-serif" font-size="12.5" text-anchor="middle">fast clock · 1-bit bend</text>

  <circle cx="{px(yr_mod):.1f}" cy="{yy500:.1f}" r="5" fill="#38bdf8"/>
  <circle cx="{px(yr_cons):.1f}" cy="{yy500:.1f}" r="5" fill="#7dd3fc"/>
  <line x1="{px(yr_mod):.1f}" y1="{yy500 + 8:.1f}" x2="{px(yr_mod):.1f}" y2="{yy500 + 136:.1f}" stroke="rgba(56,189,248,0.28)" stroke-dasharray="2 4"/>
  <text x="{px(yr_mod) + 12:.1f}" y="{yy500 + 118:.1f}" fill="#38bdf8" font-family="ui-monospace, Menlo, monospace" font-size="15.5" font-weight="600">~{rhu(yr_mod)}–{rhu(yr_cons)}</text>
  <text x="{px(yr_mod) + 12:.1f}" y="{yy500 + 138:.1f}" fill="#d4d4d8" font-family="-apple-system, Inter, sans-serif" font-size="12.5">slow clock · raw hardware (25–40%/yr)</text>

  <text x="660" y="528" fill="#a1a1aa" font-family="-apple-system, Inter, sans-serif" font-size="13" text-anchor="middle">Lab chips normally wait 5–15 years to replace deployed fleets. Landauer’s floor ({kw_floor:.1f} kW ≈ 1 rack for 8.2B minds) sits far above this chart.</text>
  {footer_svg(1320, 590, "VISUAL 7 · TWO-CLOCK TIMELINE (2026–2060)")}
</svg></div></body></html>"""


def build_vis08_readiness_ladder(D: dict) -> str:
    """Visual 8 (1320x680): 5 calm horizontal swimlanes plotting all 7 technologies."""
    lanes = [
        (92, 92, "SHIPPING NOW", "#34d399", [
            (300, 948, "1 · Lower-precision math & sparse routing", "FP8 / FP4 / ternary + MoE  |  Catch: precision halving stops at 1 bit · 2026–2029"),
        ]),
        (194, 92, "EARLY DEPLOYMENT", "#38bdf8", [
            (300, 948, "2 · Optical links on chip edges", "Co-packaged optics & silicon photonics  |  Catch: laser yield ramp · 2026–2038"),
        ]),
        (296, 114, "PILOT", "#2dd4bf", [
            (300, 462, "3 · 3D stacking & compute-in-memory", "Early Deploy → Pilot · HBM4 / analog arrays\nCatch: 50–70% ADC overhead · 2028–2042"),
            (786, 462, "4 · Event-driven neuromorphic chips", "Pilot → Research · Intel Hala Point / Loihi 2\nCatch: hard for mainstream LLMs · to 2040"),
        ]),
        (420, 114, "LAB RESEARCH", "#c4b5fd", [
            (300, 462, "5 · Quartz glass & enzymatic DNA", "Pilot → Lab · Silica 10,000+ yr / TdT enzymes\nCatch: write speed & $/GB · 2028–2045"),
            (786, 462, "6 · Photonic cores & thermal circuits", "Lab Research · laser interference & jitter\nCatch: 4 K cryo burns 300–1,000× wall power"),
        ]),
        (544, 86, "FAR / NO DATE", "#a1a1aa", [
            (300, 948, "7 · Sample-efficient continual learning", "Learn from sparse physical experience without wiping old skills  |  Catch: no calendar roadmap"),
        ]),
    ]

    svg_lanes = []
    for y, h_lane, stage, col, items in lanes:
        svg_lanes.append(f'<line x1="72" y1="{y}" x2="1248" y2="{y}" stroke="rgba(255,255,255,0.09)"/>')
        svg_lanes.append(f'<rect x="72" y="{y + 18}" width="3.5" height="{h_lane - 36}" rx="2" fill="{col}" fill-opacity="0.78"/>')
        svg_lanes.append(f'<text x="90" y="{y + h_lane / 2 + 5:.1f}" fill="{col}" font-family="ui-monospace, Menlo, monospace" font-size="13" font-weight="600" letter-spacing="0.08em">{stage}</text>')
        for ix, iw, title, body in items:
            cy = y + h_lane / 2
            lines = body.split("\n")
            svg_lanes.append(f'<line x1="{ix}" y1="{y + 16}" x2="{ix}" y2="{y + h_lane - 16}" stroke="rgba(255,255,255,0.06)"/>')
            if len(lines) == 1:
                svg_lanes.append(f'<text x="{ix + 18}" y="{cy - 6:.1f}" fill="#f4f4f5" font-family="-apple-system, Inter, sans-serif" font-size="16.5" font-weight="600">{title}</text>')
                svg_lanes.append(f'<text x="{ix + 18}" y="{cy + 18:.1f}" fill="#a1a1aa" font-family="-apple-system, Inter, sans-serif" font-size="13.5">{lines[0]}</text>')
            else:
                svg_lanes.append(f'<text x="{ix + 18}" y="{cy - 18:.1f}" fill="#f4f4f5" font-family="-apple-system, Inter, sans-serif" font-size="15.5" font-weight="600">{title}</text>')
                svg_lanes.append(f'<text x="{ix + 18}" y="{cy + 6:.1f}" fill="#d4d4d8" font-family="-apple-system, Inter, sans-serif" font-size="13">{lines[0]}</text>')
                svg_lanes.append(f'<text x="{ix + 18}" y="{cy + 27:.1f}" fill="#a1a1aa" font-family="-apple-system, Inter, sans-serif" font-size="12.5">{lines[1]}</text>')

    return f"""<!DOCTYPE html><html><head><meta charset="utf-8"><style>{BASE_CSS}</style></head><body>
<div class="canvas"><svg viewBox="0 0 1320 680" width="1320" height="680">
  <text x="72" y="54" fill="#f4f4f5" font-family="ui-monospace, Menlo, monospace" font-size="13.5" font-weight="600" letter-spacing="0.08em">PRODUCTION-READINESS LADDER · SEVEN TECHNOLOGIES CLOSING THE GAP (LATE 2026)</text>
  {"".join(svg_lanes)}
  <line x1="72" y1="630" x2="1248" y2="630" stroke="rgba(255,255,255,0.09)"/>
  {footer_svg(1320, 680, "VISUAL 8 · SEVEN-TECHNOLOGY READINESS LADDER")}
</svg></div></body></html>"""


def build_vis09_multiplier_ladder(D: dict) -> str:
    """Visual 9 (1320x790): Killer log Multiplier Ladder (GB200 NVL72 rack vs Vera Rubin) + 705.7 ZB."""
    H82 = D["all_humanity_combined_8p2B"]
    p = H82["oracle_2026"]["mid_1e16"]["platforms"]
    sh = H82["storage_humanity"]
    tw_gb = p["gb200_nvl72_fp4_120kw_pue115"]["power_TW"]
    tw_vr = p["vera_rubin_nvl72_train_227kw_pue115"]["power_TW"]
    sah_gb = p["gb200_nvl72_fp4_120kw_pue115"]["solar_farm_pct_sahara"]
    sah_vr = p["vera_rubin_nvl72_train_227kw_pue115"]["solar_farm_pct_sahara"]
    sah_bio = H82["bio_efficient_oracle"]["mid_500_TOP_J"]["mid_1e16"]["solar_farm_mid_7Wm2_km2"] / D["global_civilization_anchors"]["reference_areas_km2"]["sahara_desert"] * 100.0
    land_w = H82["landauer_oracle"]["mid_1e16"]["power_300K_W"]
    grid_tw = D["global_civilization_anchors"]["electricity_2025_gen_TW_avg"]

    # Log scale: power from 100 kW (1e5 W) to 100 TW (1e14 W) = 9 decades
    bx0, bw = 438.0, 500.0
    lmin, lmax = 5.0, 14.0

    def xp(watts: float) -> float:
        return bx0 + ((math.log10(watts) - lmin) / (lmax - lmin)) * bw

    grid = []
    for pw, lbl in [(1e5, "100 kW"), (1e7, "10 MW"), (1e9, "1 GW"), (1e11, "100 GW"), (1e13, "10 TW")]:
        gx = xp(pw)
        grid.append(f'<line x1="{gx:.1f}" y1="108" x2="{gx:.1f}" y2="492" stroke="rgba(255,255,255,0.055)"/>')
        grid.append(f'<text x="{gx:.1f}" y="98" fill="rgba(255,255,255,0.34)" font-family="ui-monospace, Menlo, monospace" font-size="11.5" text-anchor="middle">{lbl}</text>')

    rungs = [
        (136, "GB200 NVL72 racks (baseline)", "1× today · Vera Rubin 21.24 TW (1.85×)", tw_gb * 1e12, "39.29 TW", "rack-level PUE 1.15", "#fbbf24"),
        (198, "Earth’s entire electricity grid", "Average global generation (2025)", grid_tw * 1e12, "10.8× (5.9× Rubin)", "3.63 TW total grid", "#f59e0b"),
        (260, "Human-brain efficiency", "8.2B living brains · 4.5% of grid", 164e9, "240× (130× Rubin)", "164 GW continuous", "#34d399"),
        (322, "All global data centers (2026 est.)", "2.6× more efficient than biology", 62.5e9, "629× (340× Rubin)", "~62.5 GW IEA mid", "#2dd4bf"),
        (384, "One single 1-GW data center", "164× past bio · 4,248× above Landauer", 1e9, "39,290× (21,240×)", "1.0 GW building", "#38bdf8"),
        (446, "Landauer’s limit (physics floor)", "Minimum bit-erasure heat @ 300 K", land_w, "167M× (90M× Rubin)", "235.4 kW ≈ 1 Rubin rack", "#c4b5fd"),
    ]

    r_svg = []
    for y, title, sub, watts, mult, pnote, col in rungs:
        xw = max(8.0, xp(watts) - bx0)
        r_svg.append(f'<text x="{bx0 - 18}" y="{y - 1}" fill="#f4f4f5" font-family="-apple-system, Inter, sans-serif" font-size="15" font-weight="500" text-anchor="end">{title}</text>')
        r_svg.append(f'<text x="{bx0 - 18}" y="{y + 18}" fill="#a1a1aa" font-family="-apple-system, Inter, sans-serif" font-size="12.5" text-anchor="end">{sub}</text>')
        r_svg.append(f'<rect x="{bx0}" y="{y - 10}" width="{bw}" height="22" rx="4" fill="rgba(255,255,255,0.03)"/>')
        r_svg.append(f'<rect x="{bx0}" y="{y - 10}" width="{xw:.1f}" height="22" rx="4" fill="{col}" fill-opacity="0.86"/>')
        r_svg.append(f'<text x="{bx0 + bw + 22}" y="{y}" fill="{col}" font-family="ui-monospace, Menlo, monospace" font-size="15" font-weight="600">{mult}</text>')
        r_svg.append(f'<text x="{bx0 + bw + 22}" y="{y + 18}" fill="#a1a1aa" font-family="ui-monospace, Menlo, monospace" font-size="12">{pnote}</text>')

    chip_wall = "".join(
        f'<rect x="{c * 9}" y="{r * 9}" width="6.5" height="6.5" rx="1.2" fill="#38bdf8" fill-opacity="{0.35 + ((r + c) % 3) * 0.2}"/>'
        for r in range(6) for c in range(10)
    )

    return f"""<!DOCTYPE html><html><head><meta charset="utf-8"><style>{BASE_CSS}</style></head><body>
<div class="canvas"><svg viewBox="0 0 1320 790" width="1320" height="790">
  <text x="72" y="48" fill="#f4f4f5" font-family="ui-monospace, Menlo, monospace" font-size="13" font-weight="600" letter-spacing="0.08em">MULTIPLIER LADDER · ALL 8.2B MINDS VS. GB200 NVL72 RACK (39.29 TW) &amp; VERA RUBIN (21.24 TW)</text>
  <text x="72" y="70" fill="#a1a1aa" font-family="-apple-system, Inter, sans-serif" font-size="12.5">Note: 240× is vs. full GB200 NVL72 rack (PUE 1.15); single B200 chip vs. brain is 187.5×. Logarithmic power scale.</text>

  {''.join(grid)}
  <line x1="{bx0}" y1="108" x2="{bx0}" y2="484" stroke="rgba(255,255,255,0.22)"/>
  {''.join(r_svg)}

  <line x1="72" y1="510" x2="1248" y2="510" stroke="rgba(255,255,255,0.09)"/>
  <text x="72" y="542" fill="rgba(255,255,255,0.46)" font-family="ui-monospace, Menlo, monospace" font-size="12" font-weight="600" letter-spacing="0.09em">ALL 8.2B MINDS’ MEMORY · {sh['total_neocortex_mid_ZB']:.1f} ZB ({sh['x_idc_installed_storagesphere_13ZB']:.0f}× ALL INSTALLED STORAGE ON EARTH)</text>

  <g transform="translate(186, 568)">{chip_wall}
    <text x="44" y="88" fill="#38bdf8" font-family="ui-monospace, Menlo, monospace" font-size="22" font-weight="600" text-anchor="middle">3.92T chips</text>
    <text x="44" y="112" fill="#a1a1aa" font-family="-apple-system, Inter, sans-serif" font-size="13.5" text-anchor="middle">idling in built-in RAM</text>
  </g>
  <g transform="translate(594, 566)">
    <path d="M6 52 L6 34 L54 34 L62 18 L96 18 L108 34 L126 36 L126 52 Z" fill="rgba(52,211,153,0.12)" stroke="#34d399" stroke-width="1.8" stroke-linejoin="round"/>
    <path d="M66 24 L92 24 L100 34 L66 34 Z" fill="rgba(52,211,153,0.18)" stroke="#34d399" stroke-opacity="0.7" stroke-width="1.2"/>
    <circle cx="30" cy="54" r="11" fill="#090a0e" stroke="#34d399" stroke-width="1.8"/><circle cx="30" cy="54" r="4" fill="#34d399"/>
    <circle cx="102" cy="54" r="11" fill="#090a0e" stroke="#34d399" stroke-width="1.8"/><circle cx="102" cy="54" r="4" fill="#34d399"/>
    <rect x="12" y="24" width="38" height="10" rx="2" fill="rgba(52,211,153,0.34)" stroke="#34d399" stroke-width="1.2"/>
    <text x="66" y="90" fill="#34d399" font-family="ui-monospace, Menlo, monospace" font-size="22" font-weight="600" text-anchor="middle">{sh['dna_fountain_mass_kg'] / 1000:.2f} t DNA</text>
    <text x="66" y="114" fill="#a1a1aa" font-family="-apple-system, Inter, sans-serif" font-size="13.5" text-anchor="middle">1 pickup truck (lab archive)</text>
  </g>
  <g transform="translate(1038, 552)">
    <rect x="26" y="4" width="16" height="8" rx="2" fill="rgba(196,181,253,0.28)" stroke="#c4b5fd" stroke-width="1.5"/>
    <path d="M26 12 L18 24 L18 70 C18 74 21 76 25 76 L43 76 C47 76 50 74 50 70 L50 24 L42 12 Z" fill="rgba(196,181,253,0.08)" stroke="#c4b5fd" stroke-width="1.8"/>
    <rect x="20" y="30" width="28" height="44" rx="3" fill="rgba(196,181,253,0.28)"/>
    <text x="34" y="104" fill="#c4b5fd" font-family="ui-monospace, Menlo, monospace" font-size="22" font-weight="600" text-anchor="middle">{sh['dry_ssdna_mass_kg']:.2f} kg</text>
    <text x="34" y="128" fill="#a1a1aa" font-family="-apple-system, Inter, sans-serif" font-size="13.5" text-anchor="middle">fits in 1-L bottle ({sh['dry_ssdna_vol_liters']:.2f} L)</text>
  </g>

  <text x="660" y="722" fill="#a1a1aa" font-family="-apple-system, Inter, sans-serif" font-size="12.5" text-anchor="middle">Footprint footnote · realistic solar farms (7 W/m² avg): {sah_gb:.0f}% Sahara (Blackwell 39.29 TW) · {sah_vr:.0f}% (Vera Rubin 21.24 TW) · {sah_bio:.2f}% (164 GW).</text>
  {footer_svg(1320, 790, "VISUAL 9 · MULTIPLIER LADDER · ALL 8.2 BILLION MINDS")}
</svg></div></body></html>"""


def build_vis10_dual_scale_unlock(D: dict) -> str:
    """Visual 10 (1320x560): Dual-scale impact — One 1-GW Building vs. All Global DCs + 20 W probes."""
    return f"""<!DOCTYPE html><html><head><meta charset="utf-8"><style>{BASE_CSS}</style></head><body>
<div class="canvas"><svg viewBox="0 0 1320 560" width="1320" height="560">
  <text x="72" y="50" fill="#f4f4f5" font-family="ui-monospace, Menlo, monospace" font-size="13.5" font-weight="600" letter-spacing="0.08em">WHAT BOTH SCALES UNLOCK · ONE 1-GW BUILDING VS. ALL GLOBAL DATA CENTERS</text>
  <line x1="72" y1="78" x2="1248" y2="78" stroke="rgba(255,255,255,0.10)"/>

  <!-- Vertical center divider -->
  <line x1="660" y1="98" x2="660" y2="356" stroke="rgba(255,255,255,0.10)"/>

  <!-- LEFT: ONE 1-GW BUILDING -->
  <g transform="translate(88, 108)">
    <!-- Minimal building hairline icon -->
    <rect x="0" y="0" width="38" height="44" rx="3" fill="rgba(56,189,248,0.12)" stroke="#38bdf8" stroke-width="1.6"/>
    <path d="M9 11 H15 M23 11 H29 M9 21 H15 M23 21 H29 M9 31 H15 M23 31 H29" stroke="#38bdf8" stroke-opacity="0.7" stroke-width="1.8"/>
    <text x="54" y="18" fill="#38bdf8" font-family="ui-monospace, Menlo, monospace" font-size="13" font-weight="600" letter-spacing="0.08em">ONE 1-GW DATA CENTER</text>
    <text x="54" y="38" fill="#a1a1aa" font-family="-apple-system, Inter, sans-serif" font-size="13.5">Matching one large power station</text>

    <line x1="0" y1="68" x2="520" y2="68" stroke="rgba(255,255,255,0.06)"/>
    <text x="0" y="102" fill="#34d399" font-family="ui-monospace, Menlo, monospace" font-size="12.5" font-weight="600">AT 240× (HUMAN-BRAIN EFFICIENCY)</text>
    <text x="0" y="132" fill="#f4f4f5" font-family="ui-monospace, Menlo, monospace" font-size="27" font-weight="600">50M minds</text>
    <text x="196" y="132" fill="#a1a1aa" font-family="-apple-system, Inter, sans-serif" font-size="14.5">or 50,000 at 1,000× speed</text>
    <text x="0" y="156" fill="#a1a1aa" font-family="-apple-system, Inter, sans-serif" font-size="13">1 year of virtual cell biology or battery chemistry in 1 workday</text>

    <line x1="0" y1="180" x2="520" y2="180" stroke="rgba(255,255,255,0.06)"/>
    <text x="0" y="210" fill="#38bdf8" font-family="ui-monospace, Menlo, monospace" font-size="12.5" font-weight="600">AT 39,290× (164× PAST BIOLOGY)</text>
    <text x="0" y="238" fill="#f4f4f5" font-family="ui-monospace, Menlo, monospace" font-size="24" font-weight="600">All 8.2B minds · 1 building</text>
    <text x="0" y="260" fill="#a1a1aa" font-family="-apple-system, Inter, sans-serif" font-size="13">Medicine, climate, grids &amp; math linked past 10 bits/s</text>
  </g>

  <!-- RIGHT: ALL GLOBAL DATA CENTERS -->
  <g transform="translate(708, 108)">
    <!-- Minimal planet/grid icon -->
    <circle cx="20" cy="22" r="19" fill="rgba(45,212,191,0.10)" stroke="#2dd4bf" stroke-width="1.6"/>
    <ellipse cx="20" cy="22" rx="9" ry="19" fill="none" stroke="#2dd4bf" stroke-opacity="0.55" stroke-width="1.2"/>
    <line x1="2" y1="22" x2="38" y2="22" stroke="#2dd4bf" stroke-opacity="0.55" stroke-width="1.2"/>
    <text x="54" y="18" fill="#2dd4bf" font-family="ui-monospace, Menlo, monospace" font-size="13" font-weight="600" letter-spacing="0.08em">ALL GLOBAL DATA CENTERS</text>
    <text x="54" y="38" fill="#a1a1aa" font-family="-apple-system, Inter, sans-serif" font-size="13.5">~62.5 GW operating today (IEA 2026 mid)</text>

    <line x1="0" y1="68" x2="520" y2="68" stroke="rgba(255,255,255,0.06)"/>
    <text x="0" y="102" fill="#2dd4bf" font-family="ui-monospace, Menlo, monospace" font-size="12.5" font-weight="600">AT 629× (2.6× PAST BIOLOGY)</text>
    <text x="0" y="136" fill="#f4f4f5" font-family="ui-monospace, Menlo, monospace" font-size="31" font-weight="600">All 8.2B minds</text>
    <text x="0" y="164" fill="#d4d4d8" font-family="-apple-system, Inter, sans-serif" font-size="14.5">running continuously inside today’s footprint</text>
    <text x="0" y="196" fill="#a1a1aa" font-family="-apple-system, Inter, sans-serif" font-size="13">Humanity-scale continuous reasoning without waiting on</text>
    <text x="0" y="216" fill="#a1a1aa" font-family="-apple-system, Inter, sans-serif" font-size="13">10.8 Earth grids — still ~265,000× above physics’ floor</text>
    <text x="0" y="250" fill="#c4b5fd" font-family="ui-monospace, Menlo, monospace" font-size="12">Vs. 167M× floor: 235.4 kW (1 Vera Rubin rack)</text>
  </g>

  <!-- Bottom strip: 20 W autonomous off-grid probes + 4 limits note -->
  <line x1="72" y1="382" x2="1248" y2="382" stroke="rgba(255,255,255,0.09)"/>
  <g transform="translate(88, 404)">
    <circle cx="20" cy="24" r="14" fill="rgba(196,181,253,0.10)" stroke="#c4b5fd" stroke-width="1.6"/>
    <line x1="34" y1="16" x2="48" y2="10" stroke="#c4b5fd" stroke-width="1.6" stroke-linecap="round"/>
    <line x1="34" y1="32" x2="48" y2="38" stroke="#c4b5fd" stroke-width="1.6" stroke-linecap="round"/>
    <text x="68" y="19" fill="#c4b5fd" font-family="ui-monospace, Menlo, monospace" font-size="12.5" font-weight="600" letter-spacing="0.08em">20 W AUTONOMOUS OFF-GRID PROBES</text>
    <text x="68" y="42" fill="#d4d4d8" font-family="-apple-system, Inter, sans-serif" font-size="14">Past Mars (&gt;20 min radio lag) and deep ocean (no radio): solar- or isotope-powered craft navigate canyons, thermal plumes &amp; faults solo.</text>
  </g>
  <text x="660" y="492" fill="#a1a1aa" font-family="-apple-system, Inter, sans-serif" font-size="12.5" text-anchor="middle">Four limits persist: rebound demand · physical trial clocks · verification &amp; continual learning · human judgment over what matters.</text>

  {footer_svg(1320, 560, "VISUAL 10 · DUAL-SCALE IMPACT · 1 GW, GLOBAL DCS & 20 W PROBES")}
</svg></div></body></html>"""


def build_speech_gif_html(D: dict, frame_idx: int = 0, total_frames: int = 24) -> str:
    """anim_fiber_pulse.gif (900x360): 2-step speech bottleneck — ZERO 129-153 light-years."""
    H82 = D["all_humanity_combined_8p2B"]
    fmin = H82["conscious_output_1yr_nict_2025_min"]
    pct = H82["conscious_output_pct_intl_bw_2259Tbps"]
    gbps = rhu(H82["conscious_output_Gbps"])
    w, h = 900, 360

    return f"""<!DOCTYPE html><html><head><meta charset="utf-8"><style>{BASE_CSS}</style></head><body>
<div class="canvas"><canvas id="c" width="{w}" height="{h}" style="width:{w}px;height:{h}px;"></canvas></div>
<script>
const u = {frame_idx} / {total_frames};
const cv = document.getElementById('c'), ctx = cv.getContext('2d');
const w = cv.width, h = cv.height;
const midY = h * 0.50, pinX = w * 0.49, leftX = w * 0.085, rightX = w * 0.915, spread = h * 0.21;

for (let i = 0; i < 7; i++) {{
  const norm = (i / 6) * 2 - 1, y0 = midY + norm * spread;
  ctx.beginPath(); ctx.moveTo(leftX, y0);
  ctx.bezierCurveTo(leftX + (pinX - leftX) * 0.45, y0, leftX + (pinX - leftX) * 0.72, midY + norm * 3, pinX, midY);
  ctx.strokeStyle = 'rgba(52,211,153,' + (0.16 + (1 - Math.abs(norm)) * 0.22).toFixed(3) + ')';
  ctx.lineWidth = i === 3 ? 2.2 : 1.2; ctx.stroke();

  const t = (u + i * 0.143) % 1, mt = 1 - t;
  const cx1 = leftX + (pinX - leftX) * 0.45, cx2 = leftX + (pinX - leftX) * 0.72;
  const px = mt*mt*mt*leftX + 3*mt*mt*t*cx1 + 3*mt*t*t*cx2 + t*t*t*pinX;
  const py = mt*mt*mt*y0 + 3*mt*mt*t*y0 + 3*mt*t*t*(midY + norm * 3) + t*t*t*midY;
  ctx.beginPath(); ctx.arc(px, py, 5.5, 0, Math.PI * 2); ctx.fillStyle = 'rgba(52,211,153,0.18)'; ctx.fill();
  ctx.beginPath(); ctx.arc(px, py, 2.4, 0, Math.PI * 2); ctx.fillStyle = '#6ee7b7'; ctx.fill();
}}
ctx.beginPath(); ctx.ellipse(pinX, midY, 5.5, 22, 0, 0, Math.PI * 2);
ctx.strokeStyle = 'rgba(52,211,153,0.78)'; ctx.lineWidth = 1.7; ctx.stroke();
ctx.beginPath(); ctx.moveTo(pinX + 6, midY); ctx.lineTo(rightX, midY);
ctx.strokeStyle = 'rgba(56,189,248,0.18)'; ctx.lineWidth = 10; ctx.stroke();
ctx.strokeStyle = 'rgba(56,189,248,0.90)'; ctx.lineWidth = 1.9; ctx.stroke();
for (let k = 0; k < 7; k++) {{
  const t = ((u * 2) + k / 7) % 1;
  const x = pinX + 10 + t * (rightX - pinX - 20), len = 32;
  const g = ctx.createLinearGradient(x - len, midY, x + 4, midY);
  g.addColorStop(0, 'rgba(56,189,248,0)'); g.addColorStop(0.75, 'rgba(56,189,248,0.92)'); g.addColorStop(1, '#e0f2fe');
  ctx.beginPath(); ctx.moveTo(Math.max(pinX + 10, x - len), midY); ctx.lineTo(x + 4, midY);
  ctx.strokeStyle = g; ctx.lineWidth = 3.2; ctx.lineCap = 'round'; ctx.stroke();
}}
ctx.textAlign = 'left';
ctx.fillStyle = 'rgba(255,255,255,0.44)'; ctx.font = '600 10.5px ui-monospace, Menlo, monospace';
ctx.fillText('8.2 BILLION HUMANS', leftX, midY - spread - 50);
ctx.fillStyle = '#34d399'; ctx.font = '600 17px ui-monospace, Menlo, monospace';
ctx.fillText('10 bits/s per person', leftX, midY - spread - 29);
ctx.fillStyle = '#a1a1aa'; ctx.font = '400 12.5px -apple-system, Inter, sans-serif';
ctx.fillText('speaking, typing, conscious choices', leftX, midY - spread - 11);

ctx.textAlign = 'center';
ctx.fillStyle = '#e4e4e7'; ctx.font = '600 15px ui-monospace, Menlo, monospace';
ctx.fillText('{gbps} Gbps total', pinX, midY + 46);
ctx.fillStyle = '#a1a1aa'; ctx.font = '400 12.5px -apple-system, Inter, sans-serif';
ctx.fillText('{pct:.4f}% of ocean cables (~1/27,500th)', pinX, midY + 64);

ctx.textAlign = 'right';
ctx.fillStyle = 'rgba(255,255,255,0.44)'; ctx.font = '600 10.5px ui-monospace, Menlo, monospace';
ctx.fillText('ONE 0.125 MM NICT FIBER', rightX, midY - 54);
ctx.fillStyle = '#38bdf8'; ctx.font = '600 17px ui-monospace, Menlo, monospace';
ctx.fillText('{fmin:.1f} minutes', rightX, midY - 33);
ctx.fillStyle = '#a1a1aa'; ctx.font = '400 12.5px -apple-system, Inter, sans-serif';
ctx.fillText('clears 1 full year of conscious output', rightX, midY - 15);

ctx.font = '400 11.5px ui-monospace, Menlo, monospace';
ctx.textAlign = 'left'; ctx.fillStyle = 'rgba(255,255,255,0.42)';
ctx.fillText('CH. IV · THE 10 BITS/S SPEECH BOTTLENECK', 34, h - 26);
ctx.textAlign = 'right'; ctx.fillStyle = 'rgba(255,255,255,0.40)';
ctx.fillText('{WATERMARK}', w - 34, h - 26);
</script></body></html>"""


def build_anim_hero_dial(frame_idx: int = 0, total_frames: int = 24) -> str:
    return f"""<!DOCTYPE html><html><head><meta charset="utf-8"><style>
{BASE_CSS}
.hero-wrap {{
  display: grid; grid-template-columns: 1.08fr 0.92fr; gap: 24px;
  align-items: center; height: 100%; padding: 0 56px;
}}
.t {{ font-size: 48px; font-weight: 650; letter-spacing: -0.028em; line-height: 1.06; color: #f4f4f5; }}
.s {{
  margin-top: 16px; font-family: 'Iowan Old Style', Palatino, Georgia, serif;
  font-style: italic; font-size: 16.5px; line-height: 1.5; color: #a1a1aa; max-width: 404px;
}}
</style></head><body>
<div class="canvas"><div class="hero-wrap">
  <div>
    <div class="t">The Scale of AI<br><span class="serif-em" style="color:#34d399;">vs.</span> Humanity</div>
    <div class="s">A plain-English comparison of late-2026 AI, one human brain, all 8.2 billion of us combined, the 2025–2026 frontier models, and the limits of physics.</div>
  </div>
  <div style="display:flex;justify-content:center;align-items:center;">
    <canvas id="c" width="320" height="320" style="width:320px;height:320px;"></canvas>
  </div>
</div></div>
<script>
const frame = {frame_idx}, total = {total_frames}, theta = (frame/total)*Math.PI*2;
const cv = document.getElementById('c'), ctx = cv.getContext('2d'), cx = 160, cy = 160, R = 122;
[0.54, 0.78, 1.0].forEach(m => {{ ctx.beginPath(); ctx.arc(cx, cy, R*m, 0, Math.PI*2); ctx.strokeStyle = 'rgba(255,255,255,0.08)'; ctx.lineWidth = 1; ctx.stroke(); }});
const ticks = 24, ai = frame % ticks;
for (let i = 0; i < ticks; i++) {{
  const a = (i/ticks)*Math.PI*2 - Math.PI/2, d = Math.min(Math.abs(i-ai), ticks-Math.abs(i-ai));
  const len = d===0?15:d===1?11:(i%6===0?9:6);
  ctx.beginPath(); ctx.moveTo(cx+Math.cos(a)*(R+8), cy+Math.sin(a)*(R+8)); ctx.lineTo(cx+Math.cos(a)*(R+8+len), cy+Math.sin(a)*(R+8+len));
  ctx.strokeStyle = d===0?'#34d399':d<=2?'rgba(52,211,153,0.48)':'rgba(255,255,255,0.18)'; ctx.lineWidth = d===0?2.2:1.2; ctx.lineCap='round'; ctx.stroke();
}}
const N = 220, pts = [];
for (let i = 0; i < N; i++) {{ const t = (i/N)*Math.PI*2; pts.push([cx+Math.sin(t*2+0.4)*Math.cos(t+0.25)*R*0.76, cy+Math.sin(t*3)*R*0.56]); }}
ctx.beginPath(); pts.forEach(([x,y],i)=>i===0?ctx.moveTo(x,y):ctx.lineTo(x,y));
ctx.strokeStyle='rgba(52,211,153,0.16)'; ctx.lineWidth=4.5; ctx.lineJoin='round'; ctx.stroke();
ctx.strokeStyle='rgba(52,211,153,0.62)'; ctx.lineWidth=1.3; ctx.stroke();
ctx.beginPath();
for (let i = 0; i <= 120; i++) {{ const u=i/120, x=cx-R*0.92+u*R*1.84, e=Math.sin(u*Math.PI), y=cy+Math.sin(u*Math.PI*6-theta)*R*0.24*e*e; i===0?ctx.moveTo(x,y):ctx.lineTo(x,y); }}
ctx.strokeStyle='rgba(56,189,248,0.55)'; ctx.lineWidth=1.4; ctx.stroke();
const hd = Math.floor((frame/total)*N);
for (let k = 0; k < 30; k++) {{
  const i0=(hd-k-1+N)%N, i1=(hd-k+N)%N, f=1-k/30;
  ctx.beginPath(); ctx.moveTo(pts[i0][0],pts[i0][1]); ctx.lineTo(pts[i1][0],pts[i1][1]);
  ctx.strokeStyle='rgba(110,231,183,'+(f*0.88).toFixed(2)+')'; ctx.lineWidth=1.2+f*2.8; ctx.lineCap='round'; ctx.stroke();
}}
ctx.beginPath(); ctx.arc(pts[hd][0],pts[hd][1],3.8,0,Math.PI*2); ctx.fillStyle='#d1fae5'; ctx.fill();
ctx.beginPath(); ctx.arc(pts[hd][0],pts[hd][1],9.5,0,Math.PI*2); ctx.fillStyle='rgba(52,211,153,0.22)'; ctx.fill();
</script></body></html>"""


def render_html_to_png(html: str, out_png: Path, width: int, height: int, tmp_dir: Path, stem: str) -> None:
    """Capture with +80px vertical overscan and crop cleanly to exact (width, height)."""
    from PIL import Image

    hp = tmp_dir / f"{stem}.html"
    hp.write_text(html, encoding="utf-8")
    pd = tmp_dir / f"prof_{stem}"
    pd.mkdir(parents=True, exist_ok=True)
    raw_png = tmp_dir / f"{stem}_raw.png"
    res = subprocess.run([
        CHROME, "--headless=new", "--disable-gpu", "--no-sandbox", "--hide-scrollbars",
        f"--user-data-dir={pd}", f"--window-size={width},{height + 80}",
        f"--screenshot={raw_png}", f"file://{hp}",
    ], capture_output=True, text=True)
    if res.returncode != 0 or not raw_png.exists():
        raise RuntimeError(f"Chrome failed for {stem}: {res.stderr[-400:]}")
    Image.open(raw_png).crop((0, 0, width, height)).save(out_png)


def make_gif(frames_dir: Path, out_gif: Path, fps: int = 10, check_footer: bool = False) -> None:
    """Save 24 full independent frames via Pillow (per-frame 256-color FASTOCTREE, disposal=2)."""
    from PIL import Image
    import numpy as np

    paths = sorted(frames_dir.glob("f_*.png"))
    if not paths:
        raise RuntimeError(f"No frames in {frames_dir}")
    rgbs = [Image.open(p).convert("RGB") for p in paths]

    if check_footer:
        raw_spans = set()
        for fi, im in enumerate(rgbs):
            a = np.array(im)
            yl = np.where(a[315:, 20:420].max(axis=2) > 40)[0] + 315
            yr = np.where(a[315:, 600:880].max(axis=2) > 40)[0] + 315
            if yl.size == 0 or yr.size == 0:
                raise RuntimeError(f"Raw Chrome PNG missing footer on frame {fi}")
            raw_spans.add((int(yl.min()), int(yl.max()), int(yr.min()), int(yr.max())))
        print(f"    raw Chrome PNG footer spans: {raw_spans}")
        if len(raw_spans) != 1:
            raise RuntimeError(f"Inconsistent raw PNG footer spans: {raw_spans}")

    q_frames = [im.quantize(colors=256, method=Image.Quantize.FASTOCTREE, dither=Image.Dither.NONE) for im in rgbs]
    dur_ms = int(round(1000.0 / fps))
    q_frames[0].save(
        out_gif,
        format="GIF",
        save_all=True,
        append_images=q_frames[1:],
        duration=dur_ms,
        loop=0,
        disposal=2,
        optimize=False,
    )

    if check_footer:
        g = Image.open(out_gif)
        spans = []
        for fi in range(g.n_frames):
            g.seek(fi)
            a = np.array(g.convert("RGB"))
            yl = np.where(a[315:, 20:420].max(axis=2) > 40)[0] + 315
            yr = np.where(a[315:, 600:880].max(axis=2) > 40)[0] + 315
            if yl.size == 0 or yr.size == 0:
                raise RuntimeError(f"Saved GIF footer missing on frame {fi}")
            spans.append((int(yl.min()), int(yl.max()), int(yr.min()), int(yr.max())))
        if len(set(spans)) != 1:
            raise RuntimeError(f"Inconsistent footer spans across frames: {set(spans)}")
        print(f"    verified identical GIF footer span across {len(spans)}/{len(spans)} frames: {spans[0]}")


def main() -> int:
    D = json.loads(MASTER_JSON.read_text(encoding="utf-8"))
    F = json.loads(FRONTIER_JSON.read_text(encoding="utf-8"))
    C = json.loads(CLAIMS_JSON.read_text(encoding="utf-8"))
    ASSETS_DIR.mkdir(parents=True, exist_ok=True)

    static_jobs = [
        ("vis01_efficiency_heat.png", build_vis01_efficiency_heat(D), 1320, 520),
        ("vis02_memory_storage.png", build_vis02_memory_storage(D), 1320, 740),
        ("vis03_comm_short_long.png", build_vis03_comm_short_long(C), 1320, 580),
        ("vis04_learning_frontier.png", build_vis04_learning_frontier(F), 1320, 740),
        ("vis05_scorecard.png", build_vis05_scorecard(D), 1320, 740),
        ("vis06_match_one_brain.png", build_vis06_match_one_brain(D), 1320, 760),
        ("vis07_two_clocks.png", build_vis07_two_clocks(D), 1320, 590),
        ("vis08_readiness_ladder.png", build_vis08_readiness_ladder(D), 1320, 680),
        ("vis09_multiplier_ladder.png", build_vis09_multiplier_ladder(D), 1320, 790),
        ("vis10_dual_scale_unlock.png", build_vis10_dual_scale_unlock(D), 1320, 560),
    ]

    only_args = [a for a in sys.argv[1:] if a.startswith("--only=")]
    skip_gifs = "--no-gifs" in sys.argv[1:]
    only_gifs = "--only-gifs" in sys.argv[1:]

    if only_args:
        keys = set(only_args[0].split("=", 1)[1].split(","))
        static_jobs = [j for j in static_jobs if any(j[0].startswith(k) for k in keys)]
        skip_gifs = True

    with tempfile.TemporaryDirectory(prefix="aibio_v9_") as td:
        tmp_dir = Path(td)
        if not only_gifs:
            print(f"Rendering {len(static_jobs)} static obsidian PNGs (+80px overscan)...")
            with concurrent.futures.ThreadPoolExecutor(max_workers=4) as ex:
                futs = {
                    ex.submit(render_html_to_png, html, ASSETS_DIR / name, w, h, tmp_dir, name.replace(".png", "")): (name, w, h)
                    for name, html, w, h in static_jobs
                }
                for fut in concurrent.futures.as_completed(futs):
                    name, w, h = futs[fut]
                    fut.result()
                    kb = (ASSETS_DIR / name).stat().st_size / 1024
                    print(f"  OK {name} ({w}x{h}, {kb:.1f} KB)")

        if not skip_gifs:
            n_frames = 24
            for gname, w, h, builder, check_footer in [
                ("anim_hero_dial.gif", 860, 460, lambda i: build_anim_hero_dial(i, n_frames), False),
                ("anim_fiber_pulse.gif", 900, 360, lambda i: build_speech_gif_html(D, i, n_frames), True),
            ]:
                print(f"Rendering {gname} ({w}x{h}, {n_frames} frames)...")
                fdir = tmp_dir / gname.replace(".gif", "")
                fdir.mkdir(parents=True, exist_ok=True)
                with concurrent.futures.ThreadPoolExecutor(max_workers=4) as ex:
                    futs = [
                        ex.submit(render_html_to_png, builder(i), fdir / f"f_{i:02d}.png", w, h, tmp_dir, f"{gname}_{i:02d}")
                        for i in range(n_frames)
                    ]
                    for fut in concurrent.futures.as_completed(futs):
                        fut.result()
                make_gif(fdir, ASSETS_DIR / gname, fps=10, check_footer=check_footer)
                kb = (ASSETS_DIR / gname).stat().st_size / 1024
                print(f"  OK {gname} ({kb:.1f} KB)")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
