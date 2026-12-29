#!/usr/bin/env python3
"""Generate data/article_data.js strictly from data/verified_master.json.

Produces a global `window.ARTICLE_DATA` object so the article works identically
over both `file://` and `http://` with zero fetch/CORS issues and zero number
drift. Also appends a read-only `sources_index` extracted strictly from the
two companion verified source files (labels, URLs/DOIs, confidence tags only —
no numeric fields are ever read or overridden from companion files).
"""

from __future__ import annotations

import json
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parent.parent
DATA_DIR = ROOT / "data"
MASTER_PATH = DATA_DIR / "verified_master.json"
COMPUTE_PATH = DATA_DIR / "compute_verified.json"
STORAGE_NET_PATH = DATA_DIR / "storage_net_verified.json"
FRONTIER_PATH = DATA_DIR / "frontier_2026_addendum.json"
CLAIMS_PATH = DATA_DIR / "claims_verification_2026.json"
OUT_PATH = DATA_DIR / "article_data.js"


def normalize_url(raw: str | None) -> str | None:
    if not raw or not isinstance(raw, str):
        return None
    raw = raw.strip()
    if raw.startswith("http://") or raw.startswith("https://"):
        return raw
    if raw.startswith("10."):
        return f"https://doi.org/{raw}"
    return None


def collect_sources() -> list[dict[str, str]]:
    """Collect deduplicated citation metadata from the verified source files."""
    seen: set[str] = set()
    sources: list[dict[str, str]] = []

    def add_source(category: str, label: str, url_or_doi: str | None, confidence: str) -> None:
        url = normalize_url(url_or_doi)
        if not url:
            return
        key = url.rstrip("/")
        if key in seen:
            return
        seen.add(key)
        clean_label = " ".join(label.split())
        if len(clean_label) > 150:
            clean_label = clean_label[:147].rstrip() + "..."
        sources.append(
            {
                "id": f"src-{len(sources) + 1}",
                "category": category,
                "label": clean_label,
                "url": url,
                "confidence": confidence or "official",
            }
        )

    # Curated primary citations strictly mapped from the verified JSON files
    curated: list[tuple[str, str, str, str]] = [
        ("AI Hardware", "NVIDIA H100 Tensor Core GPU Datasheet", "https://www.nvidia.com/en-us/data-center/h100/", "official"),
        ("AI Hardware", "NVIDIA Blackwell / DGX B200 Architecture", "https://www.nvidia.com/en-us/data-center/dgx-b200/", "official"),
        ("AI Hardware", "NVIDIA GB200 NVL72 Official Specifications", "https://www.nvidia.com/en-us/data-center/gb200-nvl72/", "official"),
        ("AI Hardware", "NVIDIA Vera Rubin NVL72 Platform (GTC 2026)", "https://www.nvidia.com/en-us/data-center/technologies/rubin/", "official"),
        ("AI Hardware", "Google Cloud TPU v7 (Ironwood) Documentation", "https://cloud.google.com/tpu/docs/tpu7x", "official"),
        ("AI Hardware", "Google Cloud TPU v6e (Trillium) Documentation", "https://cloud.google.com/tpu/docs/v6e", "official"),
        ("AI Hardware", "AMD Instinct MI355X Official Datasheet", "https://www.amd.com/en/products/accelerators/instinct/mi350/mi355x.html", "official"),
        ("AI Hardware", "AMD Instinct MI455X & Helios Rackscale Disclosures", "https://www.amd.com/en/products/accelerators/instinct.html", "official"),
        ("AI Hardware", "AWS Trainium Accelerators (Trn2 / Trn3)", "https://aws.amazon.com/machine-learning/trainium/", "official"),
        ("AI Hardware", "Cerebras WSE-3 / CS-3 Datasheet", "https://www.cerebras.ai/", "official"),
        ("AI Hardware", "Intel Hala Point Neuromorphic System Release (2024)", "https://newsroom.intel.com/", "official"),
        ("AI Hardware", "NVIDIA Groq 3 LPX Production Announcement (2026)", "https://nvidianews.nvidia.com/", "official"),
        ("AI Models & Efficiency", "Meta Llama 3 Herd of Models (arXiv:2407.21783)", "https://arxiv.org/abs/2407.21783", "official"),
        ("AI Models & Efficiency", "DeepSeek-V3 Technical Report (arXiv:2412.19437)", "https://arxiv.org/abs/2412.19437", "official"),
        ("AI Models & Efficiency", "Microsoft BitNet b1.58 2B4T (arXiv:2504.12285)", "https://arxiv.org/abs/2504.12285", "peer-reviewed"),
        ("AI Models & Efficiency", "Ho et al. (2024) — Algorithmic Progress in Language Models (Epoch AI)", "https://arxiv.org/abs/2403.05812", "peer-reviewed"),
        ("AI Models & Efficiency", "Gundlach, Thompson et al. (2025) — On the Origin of Algorithmic Progress", "https://arxiv.org/abs/2511.21622", "peer-reviewed"),
        ("AI Models & Efficiency", "ML.ENERGY Leaderboard v3.0 — Empirical Inference Energy", "https://ml.energy/", "peer-reviewed"),
        ("Storage & DNA", "JEDEC JESD270-4 HBM4 Standard (Apr 2025)", "https://www.jedec.org/news/pressreleases/jedec-publishes-hbm4-standard", "official"),
        ("Storage & DNA", "Micron HBM3E 12-Hi 36 GB Memory Disclosures", "https://www.micron.com/products/memory/hbm/hbm3e", "official"),
        ("Storage & DNA", "Kioxia BiCS8 3D NAND Flash Technology", "https://www.kioxia.com/en-jp/business/technology/bics.html", "official"),
        ("Storage & DNA", "Solidigm D5-P5336 122.88 TB U.2 SSD Datasheet", "https://www.solidigm.com/products/data-center/d5/p5336.html", "official"),
        ("Storage & DNA", "Seagate Mozaic 4+ HAMR HDD Platform", "https://www.seagate.com/innovation/mozaic/", "official"),
        ("Storage & DNA", "Microsoft Project Silica — Laser Writing in Glass (Nature, Feb 2026)", "https://doi.org/10.1038/s41586-025-10042-w", "peer-reviewed"),
        ("Storage & DNA", "Church, Gao & Kosuri (2012) — Digital Storage in DNA (Science)", "10.1126/science.1226355", "peer-reviewed"),
        ("Storage & DNA", "Erlich & Zielinski (2017) — DNA Fountain (Science)", "10.1126/science.aaj2038", "peer-reviewed"),
        ("Storage & DNA", "Lynch & Marinov (2015) — Bioenergetic Costs of a Gene (PNAS)", "10.1073/pnas.1514974112", "peer-reviewed"),
        ("Storage & DNA", "DNA Data Storage Alliance — Enzymatic Synthesis Outlook", "https://dnastoragealliance.org/", "third-party-est"),
        ("Storage & DNA", "Landenmark, Forgan & Cockell (2015) — Total DNA in Biosphere (PLOS Biology)", "10.1371/journal.pbio.1002168", "peer-reviewed"),
        ("Neuroscience", "Zheng & Meister (2025) — The Unbearable Slowness of Being (Neuron)", "10.1016/j.neuron.2024.11.008", "peer-reviewed"),
        ("Neuroscience", "Marner et al. (2003) — Myelinated Nerve Fibers in Human Brain (J Comp Neurol)", "10.1002/cne.10714", "peer-reviewed"),
        ("Neuroscience", "Bartol et al. (2015) — Nanoconnectomic Precision of Synapses (eLife)", "10.7554/eLife.10778", "peer-reviewed"),
        ("Networking & Optics", "UCIe Consortium Specifications 1.0–3.0", "https://www.uciexpress.org/", "official"),
        ("Networking & Optics", "NVIDIA NVLink 5 & NVLink 6 Interconnect Disclosures", "https://www.nvidia.com/en-us/data-center/technologies/nvlink/", "official"),
        ("Networking & Optics", "NVIDIA Quantum-X & Spectrum-X Photonics CPO Release", "https://nvidianews.nvidia.com/news/nvidia-announces-spectrum-x-photonics-co-packaged-optics-networking-switches-to-scale-ai-factories-to-millions-of-gpus", "official"),
        ("Networking & Optics", "NICT (May 2025) — 1.02 Pbps over 1,808 km 19-Core Fiber Record", "https://www.nict.go.jp/en/press/2025/05/29-1.html", "official"),
        ("Networking & Optics", "NICT (Dec 2023) — 22.9 Pbps Multi-Mode Fiber Capacity Record", "https://www.nict.go.jp/en/press/2023/12/04-1.html", "official"),
        ("Networking & Optics", "Microsoft Azure Hollow-Core Fiber (Nature Photonics 2025)", "https://azure.microsoft.com/en-us/blog/", "peer-reviewed"),
        ("Global Anchors", "UN World Population Prospects 2024 Revision", "https://population.un.org/wpp/", "official"),
        ("Global Anchors", "Ember Global Electricity Review 2026 (2025 Data)", "https://ember-energy.org/latest-insights/global-electricity-review-2026/", "official"),
        ("Global Anchors", "IEA Special Report: Energy and AI (2025/2026)", "https://www.iea.org/reports/energy-and-ai", "official"),
        ("Global Anchors", "Energy Institute Statistical Review of World Energy (2025–2026)", "https://www.energyinst.org/statistical-review", "official"),
        ("Global Anchors", "IDC Global DataSphere & StorageSphere Forecasts", "https://www.idc.com/", "official"),
        ("Global Anchors", "TeleGeography Global Internet Geography (2026)", "https://blog.telegeography.com/", "official"),
    ]
    for cat, label, url_or_doi, conf in curated:
        add_source(cat, label, url_or_doi, conf)

    # Confirm every curated URL actually appears in verified_master.json, compute_verified.json, or storage_net_verified.json
    corpus_parts = [MASTER_PATH.read_text(encoding="utf-8")]
    if COMPUTE_PATH.exists():
        corpus_parts.append(COMPUTE_PATH.read_text(encoding="utf-8"))
    if STORAGE_NET_PATH.exists():
        corpus_parts.append(STORAGE_NET_PATH.read_text(encoding="utf-8"))
    corpus = "\n".join(corpus_parts)

    verified_sources: list[dict[str, str]] = []
    for item in sources:
        url = item["url"]
        bare_doi = url.replace("https://doi.org/", "")
        if url in corpus or bare_doi in corpus:
            verified_sources.append(item)
        else:
            raise ValueError(f"Citation URL/DOI not found in verified JSON corpus: {url}")

    # Re-number cleanly
    for idx, item in enumerate(verified_sources, start=1):
        item["id"] = f"src-{idx}"
    return verified_sources


def main() -> None:
    if not MASTER_PATH.exists():
        raise FileNotFoundError(f"Missing required source file: {MASTER_PATH}")

    master: dict[str, Any] = json.loads(MASTER_PATH.read_text(encoding="utf-8"))
    if not master.get("metadata", {}).get("assertions_passed"):
        raise ValueError("verified_master.json assertions_passed is not true!")

    sources_index = collect_sources()
    payload = dict(master)
    payload["_generated"] = {
        "script": "scripts/embed_data.py",
        "source": "data/verified_master.json",
        "timestamp_utc": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "source_count": len(sources_index),
    }
    payload["sources_index"] = sources_index

    frontier_payload: dict[str, Any] | None = None
    if FRONTIER_PATH.exists():
        frontier_payload = json.loads(FRONTIER_PATH.read_text(encoding="utf-8"))

    claims_payload: dict[str, Any] | None = None
    if CLAIMS_PATH.exists():
        claims_payload = json.loads(CLAIMS_PATH.read_text(encoding="utf-8"))

    js = (
        "/* AUTO-GENERATED by scripts/embed_data.py from data/verified_master.json\n"
        " * plus read-only addenda frontier_2026_addendum.json & claims_verification_2026.json.\n"
        " * Do NOT edit by hand. Re-run `python3 scripts/embed_data.py` after any data update.\n"
        " */\n"
        "(function () {\n"
        "  'use strict';\n"
        "  window.ARTICLE_DATA = "
        + json.dumps(payload, indent=2, ensure_ascii=False)
        + ";\n"
        + (
            "  window.FRONTIER_2026 = "
            + json.dumps(frontier_payload, indent=2, ensure_ascii=False)
            + ";\n"
            if frontier_payload is not None
            else ""
        )
        + (
            "  window.CLAIMS_AUDIT_2026 = "
            + json.dumps(claims_payload, indent=2, ensure_ascii=False)
            + ";\n"
            if claims_payload is not None
            else ""
        )
        + "})();\n"
    )
    OUT_PATH.write_text(js, encoding="utf-8")

    # Sanity stats
    size_kb = OUT_PATH.stat().st_size / 1024.0
    print(
        f"Wrote {OUT_PATH} ({size_kb:.1f} KB, {len(sources_index)} verified primary sources, "
        f"frontier={frontier_payload is not None}, claims={claims_payload is not None})"
    )


if __name__ == "__main__":
    main()
