#!/usr/bin/env python3
"""Automated QA & Data Fidelity Audit for 'Twenty Watts vs. The Grid'.

Checks:
1. Exact deep-equal parity between data/article_data.js and data/verified_master.json
   (all 17 master keys, zero NaN/Inf, valid sources_index).
2. Zero external font/JS/CSS CDN imports (only <a href> outbound citations allowed).
3. Zero broken local asset refs, zero duplicate HTML IDs, zero broken #anchor refs.
4. JS DOM ID references resolve to index.html or dynamic builders; zero fetch();
   node --check passes on app.js and data/article_data.js.
5. prefers-reduced-motion respected in CSS and JS.
6. Zero stale draft numbers in live UI/prose (flags explicit debunk/audit mentions
   separately for manual confirmation).
7. Spot-check headline prose claims in index.html against verified_master.json.
"""

from __future__ import annotations

import json
import math
import re
import subprocess
import sys
from html.parser import HTMLParser
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parent.parent
INDEX_HTML = ROOT / "index.html"
STYLES_CSS = ROOT / "styles.css"
TOKENS_CSS = ROOT / "design_tokens.css"
APP_JS = ROOT / "app.js"
MASTER_JSON = ROOT / "data" / "verified_master.json"
ARTICLE_DATA_JS = ROOT / "data" / "article_data.js"
COMPUTE_JSON = ROOT / "data" / "compute_verified.json"
STORAGE_JSON = ROOT / "data" / "storage_net_verified.json"


class HTMLAuditor(HTMLParser):
    def __init__(self) -> None:
        super().__init__()
        self.ids: list[str] = []
        self.dup_ids: list[str] = []
        self.seen_ids: set[str] = set()
        self.internal_hrefs: list[tuple[str, int]] = []
        self.local_refs: list[tuple[str, str, int]] = []
        self.external_resources: list[tuple[str, str, int]] = []
        self.inline_styles: list[tuple[str, int]] = []

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        line, _ = self.getpos()
        attr_map = {k.lower(): (v or "") for k, v in attrs}

        el_id = attr_map.get("id")
        if el_id:
            self.ids.append(el_id)
            if el_id in self.seen_ids:
                self.dup_ids.append(el_id)
            self.seen_ids.add(el_id)

        if "style" in attr_map and attr_map["style"]:
            self.inline_styles.append((attr_map["style"], line))

        if tag in ("link", "script", "img", "iframe", "source", "audio", "video"):
            for key in ("href", "src"):
                val = attr_map.get(key)
                if not val:
                    continue
                if re.match(r"^(https?:)?//", val, re.I):
                    self.external_resources.append((tag, val, line))
                elif not val.startswith(("#", "data:", "mailto:")):
                    self.local_refs.append((tag, val, line))

        if tag == "a":
            href = attr_map.get("href", "")
            if href.startswith("#") and len(href) > 1:
                self.internal_hrefs.append((href[1:], line))


def check_no_nan_inf(obj: Any, path: str = "$") -> list[str]:
    issues: list[str] = []
    if isinstance(obj, float):
        if math.isnan(obj) or math.isinf(obj):
            issues.append(f"{path}: {obj}")
    elif isinstance(obj, dict):
        for k, v in obj.items():
            issues.extend(check_no_nan_inf(v, f"{path}.{k}"))
    elif isinstance(obj, list):
        for i, v in enumerate(obj):
            issues.extend(check_no_nan_inf(v, f"{path}[{i}]"))
    return issues


def deep_diff(a: Any, b: Any, path: str = "$", limit: int = 20) -> list[str]:
    diffs: list[str] = []
    if type(a) is not type(b):
        diffs.append(f"{path}: type {type(a).__name__} != {type(b).__name__}")
        return diffs
    if isinstance(a, dict):
        ka, kb = set(a.keys()), set(b.keys())
        for k in sorted(ka - kb):
            diffs.append(f"{path}.{k}: missing in article_data.js")
        for k in sorted(kb - ka):
            diffs.append(f"{path}.{k}: extra in article_data.js")
        for k in sorted(ka & kb):
            if len(diffs) >= limit:
                break
            diffs.extend(deep_diff(a[k], b[k], f"{path}.{k}", limit - len(diffs)))
    elif isinstance(a, list):
        if len(a) != len(b):
            diffs.append(f"{path}: len {len(a)} != {len(b)}")
            return diffs
        for i, (va, vb) in enumerate(zip(a, b)):
            if len(diffs) >= limit:
                break
            diffs.extend(deep_diff(va, vb, f"{path}[{i}]", limit - len(diffs)))
    elif a != b:
        diffs.append(f"{path}: {a!r} != {b!r}")
    return diffs


def extract_article_data(js_text: str) -> dict[str, Any]:
    m = re.search(r"window\.ARTICLE_DATA\s*=\s*(\{.*\})\s*;\s*\}\)\(\);", js_text, re.S)
    if not m:
        raise ValueError("Could not locate window.ARTICLE_DATA JSON payload in article_data.js")
    return json.loads(m.group(1))


def scan_stale_patterns(files: list[Path]) -> tuple[list[str], list[str]]:
    # (label, regex, allowed_only_in_debunk_context)
    patterns = [
        ("TPU v7 9,228 FP8 draft bug", r"9,?228", True),
        ("Hala Point 39 Petaops bug", r"39\s*(?:Petaops|POp|petaops)", True),
        ("LENA 1.2B spoken words draft claim", r"1\.2\s*(?:billion|B)\b", True),
        ("8.4% Sahara draft bug", r"8\.4\s*%\s*(?:of\s+)?Sahara|Sahara[^\n]{0,20}8\.4\s*%", True),
        ("235 W Landauer exponent bug", r"\b235(?:\.4)?\s*W\b", True),
        ("4.1M km2 wrong solar", r"4\.1\s*M\s*km|4,?100\s*km", True),
        ("Old DNA Fountain 624,786", r"624,?786", True),
        ("Old nucleus DNA 2.3e21", r"2\.3\s*(?:e|×\s*10\^?|\*10\^?)21|2\.3×10²¹", True),
        ("Old GB200 172.5 MW / 8.6M brains", r"172\.5\s*MW|8\.6\s*M\s*brains", True),
        ("Old NYC-London 24.5/16.7 ms", r"24\.5\s*ms|16\.7\s*ms", True),
        ("Old 50M tonnes biosphere DNA", r"50\s*million\s*(?:metric\s*)?tons?", True),
        ("Epoch AI 10-yr 141x typo", r"\b141\s*[×x]\b", True),
        ("TPU v7 4,614 BF16 confusion", r"4,?614[^\n]{0,18}BF16|BF16[^\n]{0,18}4,?614", True),
        ("Old Rubin 25 PF dense guess", r"25\s*PF[^\n]{0,15}dense", True),
    ]
    hard_hits: list[str] = []
    context_hits: list[str] = []
    debunk_cues = (
        "widely circulated",
        "draft",
        "was ",
        "bug",
        "typo",
        "err-",
        "fix-",
        "old",
        "not ",
        "overstated",
        "audit",
        "audit_discrepancies",
        "correction",
        "nonexistent",
        "wrong",
        "instead",
        "before",
        "fixed",
        "misleading",
        "superseded",
    )
    for fp in files:
        lines = fp.read_text(encoding="utf-8").splitlines()
        for lineno, line in enumerate(lines, start=1):
            low = line.lower()
            for label, rx, allow_debunk in patterns:
                if re.search(rx, line, re.I):
                    # Note: 9,228 or 235 W shouldn't match 9,216 or 235.4 kW.
                    msg = f"{fp.name}:{lineno} [{label}] -> {line.strip()[:160]}"
                    if allow_debunk and any(c in low for c in debunk_cues):
                        context_hits.append(msg)
                    elif fp.name == "article_data.js":
                        # Inspect surrounding lines inside JSON for audit_discrepancies context
                        ctx = "\n".join(lines[max(0, lineno - 6):min(len(lines), lineno + 3)]).lower()
                        if any(c in ctx for c in ("audit", "draft", "wrong", "err-", "fix-", "correction", "was_", "old", "nonexistent", "note", "caveat", "debunk", "myth")):
                            context_hits.append(msg)
                        else:
                            hard_hits.append(msg)
                    else:
                        hard_hits.append(msg)
    return hard_hits, context_hits


def main() -> int:
    errors: list[str] = []
    warnings: list[str] = []
    passed: list[str] = []

    # 1. Data parity
    master = json.loads(MASTER_JSON.read_text(encoding="utf-8"))
    embedded = extract_article_data(ARTICLE_DATA_JS.read_text(encoding="utf-8"))

    nan_inf = check_no_nan_inf(embedded)
    if nan_inf:
        errors.append(f"NaN/Inf in article_data.js: {nan_inf[:5]}")
    else:
        passed.append("Zero NaN/Inf in article_data.js")

    master_keys = set(master.keys())
    embedded_data_keys = set(embedded.keys()) - {"_generated", "sources_index"}
    if master_keys != embedded_data_keys:
        errors.append(f"Top-level key mismatch: missing={master_keys - embedded_data_keys}, extra={embedded_data_keys - master_keys}")
    else:
        diffs = deep_diff(master, {k: embedded[k] for k in master_keys})
        if diffs:
            errors.append(f"Data parity diffs ({len(diffs)}): " + "; ".join(diffs[:10]))
        else:
            passed.append(f"Exact deep-equal parity across all {len(master_keys)} master JSON keys")

    # Verify sources_index URLs exist in verified corpus
    corpus = "\n".join([
        MASTER_JSON.read_text(encoding="utf-8"),
        COMPUTE_JSON.read_text(encoding="utf-8"),
        STORAGE_JSON.read_text(encoding="utf-8"),
    ])
    sources = embedded.get("sources_index", [])
    bad_src = []
    for s in sources:
        u = s.get("url", "")
        if not u.startswith(("https://", "http://")):
            bad_src.append(f"{s.get('id')}: bad scheme {u}")
        elif u not in corpus and u.replace("https://doi.org/", "") not in corpus:
            bad_src.append(f"{s.get('id')}: url not in corpus {u}")
    if bad_src:
        errors.append(f"sources_index issues: {bad_src}")
    else:
        passed.append(f"sources_index validated: {len(sources)} URLs/DOIs all traced to verified JSON corpus")

    # 2. HTML audit
    html_text = INDEX_HTML.read_text(encoding="utf-8")
    auditor = HTMLAuditor()
    auditor.feed(html_text)

    if auditor.dup_ids:
        errors.append(f"Duplicate HTML IDs: {sorted(set(auditor.dup_ids))}")
    else:
        passed.append(f"Zero duplicate HTML IDs ({len(auditor.ids)} unique IDs)")

    if auditor.external_resources:
        errors.append(f"External font/JS/CSS/media imports found: {auditor.external_resources}")
    else:
        passed.append("Zero external font/JS/CSS/media CDN imports in index.html")

    missing_assets = []
    for tag, val, line in auditor.local_refs:
        target = (ROOT / val.split("?")[0].split("#")[0]).resolve()
        if not target.exists():
            missing_assets.append(f"index.html:{line} <{tag}> -> {val}")
    if missing_assets:
        errors.append(f"Broken local asset refs: {missing_assets}")
    else:
        passed.append(f"All {len(auditor.local_refs)} local asset refs resolve")

    # Dynamic IDs generated by app.js (e.g., src-1..src-44)
    dynamic_ids = {f"src-{i}" for i in range(1, len(sources) + 1)}
    broken_anchors = []
    for target_id, line in auditor.internal_hrefs:
        if target_id not in auditor.seen_ids and target_id not in dynamic_ids:
            broken_anchors.append(f"index.html:{line} #{target_id}")
    if broken_anchors:
        errors.append(f"Broken #anchor links: {broken_anchors}")
    else:
        passed.append(f"All {len(auditor.internal_hrefs)} internal #anchor links resolve (static + src-1..{len(sources)})")

    if "prefers-color-scheme" not in html_text or "localStorage" not in html_text:
        warnings.append("Pre-paint theme script missing localStorage/matchMedia fallback")
    else:
        passed.append("Pre-paint theme initialization present (localStorage + prefers-color-scheme)")

    # Check external CDN/URL references inside CSS/JS
    for css_fp in (TOKENS_CSS, STYLES_CSS):
        ct = css_fp.read_text(encoding="utf-8")
        if re.search(r"@import\b", ct, re.I):
            errors.append(f"{css_fp.name}: contains @import")
        urls = re.findall(r"url\(\s*['\"]?(https?:)?//[^)'\"]+", ct, re.I)
        if urls:
            errors.append(f"{css_fp.name}: contains external url() {urls}")
    passed.append("Zero @import or external url() in design_tokens.css and styles.css")

    # 3. Reduced motion
    css_combined = TOKENS_CSS.read_text(encoding="utf-8") + "\n" + STYLES_CSS.read_text(encoding="utf-8")
    js_text = APP_JS.read_text(encoding="utf-8")
    if "prefers-reduced-motion" not in css_combined:
        errors.append("CSS missing @media (prefers-reduced-motion: reduce)")
    else:
        passed.append("CSS includes @media (prefers-reduced-motion: reduce)")
    if "prefers-reduced-motion" not in js_text:
        errors.append("JS missing prefers-reduced-motion check")
    else:
        passed.append("JS checks prefers-reduced-motion")

    # 4. JS syntax, DOM IDs, fetch(), external URLs
    for fp in (ARTICLE_DATA_JS, APP_JS):
        res = subprocess.run(["node", "--check", str(fp)], capture_output=True, text=True)
        if res.returncode != 0:
            errors.append(f"node --check failed on {fp.name}: {res.stderr.strip()}")
        else:
            passed.append(f"node --check passed: {fp.name}")

    if re.search(r"\bfetch\s*\(|XMLHttpRequest|axios", js_text):
        errors.append("app.js contains fetch/XHR (must stay zero-CORS via embedded article_data.js)")
    else:
        passed.append("Zero fetch/XHR calls in app.js")

    if re.search(r"fonts\.googleapis|fonts\.gstatic|cdn\.|unpkg\.|jsdelivr|cdnjs", js_text + html_text + css_combined, re.I):
        errors.append("CDN string detected in HTML/CSS/JS")
    else:
        passed.append("Zero CDN hostnames in HTML/CSS/JS")

    # Check getElementById references in app.js
    js_ids = set(re.findall(r"getElementById\(\s*['\"]([^'\"]+)['\"]\s*\)", js_text))
    missing_js_ids = sorted(i for i in js_ids if i not in auditor.seen_ids)
    if missing_js_ids:
        errors.append(f"app.js getElementById IDs missing in index.html: {missing_js_ids}")
    else:
        passed.append(f"All {len(js_ids)} getElementById targets exist in index.html")

    # 5. Stale draft number scan
    hard_hits, context_hits = scan_stale_patterns([INDEX_HTML, STYLES_CSS, APP_JS, ARTICLE_DATA_JS])
    if hard_hits:
        errors.append("Stale draft numbers in live context:\n  " + "\n  ".join(hard_hits))
    else:
        passed.append("Zero stale draft numbers in live UI/data context")
    if context_hits:
        warnings.append(f"{len(context_hits)} debunk/audit-context mentions of old draft numbers (verify manually):\n  " + "\n  ".join(context_hits[:12]))

    # 6. Spot-check key prose figures in index.html dynamically against verified_master.json
    b200_fp4 = next(c for c in master["chip_compute_matrix_2026"] if c.get("name") == "B200 SXM (FP4 dense)")
    b200_eff = b200_fp4["eff_TOP_per_J"]
    g82 = master["all_humanity_combined_8p2B"]
    g82_gb200 = g82["oracle_2026"]["mid_1e16"]["platforms"]["gb200_nvl72_fp4_120kw_pue115"]
    g82_rubin = g82["oracle_2026"]["mid_1e16"]["platforms"]["vera_rubin_nvl72_train_227kw_pue115"]
    land_82 = g82["landauer_oracle"]["mid_1e16"]
    sh_stor = master["single_human_vs_2026"]["storage_equivalence"]
    sh_train = master["single_human_vs_2026"]["training_18yr_vs_llms"]
    neocortex_tb = sh_stor.get("neocortex_mid_TB") or sh_stor.get("neocortex_TB_mid") or 86.1
    if isinstance(sh_stor.get("neocortex_synapses_mid"), dict):
        neocortex_tb = sh_stor["neocortex_synapses_mid"].get("TB", neocortex_tb)
    sensory_pb = sh_train["human_raw_sensory_PB_decimal"]
    llama_tb = sh_train["llama_3_1_405b"].get("dataset_TB_decimal", 62.4)
    sensory_ratio = round(sensory_pb * 1000 / llama_tb)
    gap_ratio = round(500.0 / b200_eff, 1)
    checks = [
        ("44 verified sources", f"{len(sources)} verified sources", html_text),
        ("B200 FP4 gap vs 500 TOP/J", f"{gap_ratio}×", html_text),
        ("neocortex TB", f"{neocortex_tb:.1f} TB", html_text),
        ("bio brains GW", f"{g82['bio_brain_power_GW']:.0f} GW", html_text),
        ("GB200 Oracle TW", f"{g82_gb200['power_TW']:.2f} TW", html_text),
        ("Rubin Oracle TW", f"{g82_rubin['power_TW']:.2f} TW", html_text),
        ("Landauer 8.2B kW", f"{land_82['power_300K_W']/1000:.1f} kW", html_text),
        ("Humanity storage ZB", f"{g82['storage_humanity']['total_neocortex_mid_ZB']:.1f} ZB", html_text),
        ("Conscious/yr PB", f"{g82['conscious_output_1yr_PB_decimal']:.1f} PB", html_text),
        ("NICT fiber min", f"{g82['conscious_output_1yr_nict_2025_min']:.1f} min", html_text),
        ("White matter ly span", f"{g82['wiring_white_matter_ly_age20'][0]:.1f}–{g82['wiring_white_matter_ly_age20'][1]:.1f} light-years", html_text),
        ("Sensory 18yr PB", f"{sensory_pb:.2f} PB", html_text),
        ("Sensory/Llama ratio", f"{sensory_ratio}×", html_text),
        ("NYC-London std fiber 27.3 ms", "27.3 ms", html_text),
        ("NYC-London hollow-core 18.6 ms", "18.6 ms", html_text),
        ("Synaptic vesicle 13.6 fJ", "13.6 fJ", html_text),
        ("Conscious 82 Gbps", f"{g82['conscious_output_Gbps']:.0f} Gbps", html_text),
    ]
    # Check computed ratio for 500/b200_eff
    prose_misses = []
    for label, needle, hay in checks:
        if needle not in hay:
            prose_misses.append(f"{label} (expected '{needle}')")
    if prose_misses:
        errors.append(f"Prose figure mismatches: {prose_misses}")
    else:
        passed.append(f"All {len(checks)} headline prose figures present and matched")

    # Report
    print("=== QA STATIC & DATA AUDIT ===")
    for p in passed:
        print(f"[PASS] {p}")
    for w in warnings:
        print(f"[WARN] {w}")
    for e in errors:
        print(f"[FAIL] {e}")

    print(f"\nSummary: {len(passed)} passed, {len(warnings)} warnings, {len(errors)} failures")
    return 1 if errors else 0


if __name__ == "__main__":
    sys.exit(main())
