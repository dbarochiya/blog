# Storage, Networking, Physics & Global-Scale Fact-Check Audit

**Owner:** `fact-storage-net` | **Dataset:** [`storage_net_verified.json`](file:///Users/dhruvbarochiya/.gemini/antigravity/scratch/ai-vs-bio-article/data/storage_net_verified.json) | **Baseline:** Late 2026

All numeric derivations were verified in Python (`verify_storage_net.py`). Below are every bug, subtlety, outdated figure, and major addition caught relative to the draft report (`efficiency_compute_storage_networking.md` and `verify_calcs.py`).

## Critical Errors & Script Bugs Caught

1. **Cell Nucleus DNA Gravimetric Density Exceeded Physics:** Draft table and `verify_calcs.py` line 182 reported **`2.3×10²¹ bits/g`** for human cell nucleus DNA. True dry dsDNA (650 g/mol, 2 bits/bp) cannot exceed **`1.853×10²¹ bits/g` (`231.6 EB/g`)**. Correct diploid mass = `6.91 pg` (`1.28×10¹⁰ bits`).
2. **Archival FoM Script Bug (Apples-to-Oranges Window):** `verify_calcs.py` line 191 computed `e_10yr` and **never used it**; line 192 divided by `native_life` (`1 s` volatile, `10 yr` NAND/SSD/HDD, `80 yr` brain, `100 yr` nucleus, `10,000 yr` Silica), yet the table labeled the column `"10-yr eval*"`. Fixed with consistent **10-year** and **1,000-year** windows in JSON.
3. **SRAM Static Leakage Mismatch:** `verify_calcs.py` line 174 used `1e-9 W/bit`, while the markdown table and inline comment cited `0.8–1 mW/MB` = **`1.0–1.25×10⁻¹⁰ W/bit`** (10× mismatch). Fixed.
4. **Biosphere DNA Mass Unit Trap:** Verify secondary summaries never drop 3 orders of magnitude: `Landenmark et al. (2015)` `5.3×10³⁷ bp` equals **`~5.72×10¹⁰ tonnes` (`57 billion metric tons`)**, *not* 50 million tons (`1.325×10¹⁶ ZB`).

## Major Updates & Corrections (2025–2026 Primary Sources)

- **Microsoft Project Silica (*Nature*, Feb 2026, `10.1038/s41586-025-10042-w`):** Draft said generic `"quartz glass"` and mixed active voxel density (`1.59 Gbit/mm³`) with gross plate density (`4.84 TB / 28.8 cm³ = 1.34×10¹² bits/cm³`, 15.4% margin). Now cleanly split into:
  - **Fused silica:** `4.84 TB`, `1.59 Gbit/mm³` active, `10.1 nJ/bit` *laser pulse write efficiency* (note: wall-plug system power is higher!), `25.6 Mbit/s/beam`, `>10,000 yr`.
  - **Borosilicate glass (Pyrex-class breakthrough):** `2.02 TB`, `8.85 nJ/bit`, `>10,000 yr`.
- **3D NAND BiCS8/BiCS9 & Enterprise SSDs:** Draft assumed `120 mm²` die (`16.7 Gb/mm²` → `3.33×10¹⁴ bits/cm³`). Kioxia BiCS8 1Tb TLC is `18.3 Gb/mm²`; 2Tb QLC is `~22.9 Gb/mm²` (`~87 mm²` die → **`~4.58×10¹⁴ bits/cm³`** at 50 µm). Thus bare-die NAND beats synapses by **`~910×–1,040×`** (not 670×!). Also added **122.88 TB U.2** (Solidigm D5-P5336 → `9.34×10¹² bits/cm³`) and **245.76 TB E3.L** (Kioxia LC9 → `1.08×10¹³ bits/cm³`). Added JEDEC QLC unpowered retention caveat (`≥3 mo` at max temp, ~1–3 yr cool cycled vs 10 yr fresh SLC/TLC).
- **HDD HAMR:** Added **Seagate Mozaic 4+ (40 TB+, 2026)** alongside 36 TB (`101.85 mm` width, `390.8 cm³`). Clarified HDD write energy: sequential (`8.5 W / 270 MB/s`) ≈ **`3.9 nJ/bit`** vs random 4 KB (`80 IOPS`) ≈ **`3.2 µJ/bit`** (draft listed generic `~100 nJ/bit`).
- **HBM4 & SRAM N2:** Added JEDEC **JESD270-4 (Apr 2025)** HBM4 specs (2,048-bit, 36/48/64 GB, `2.0–3.3 TB/s/stack`, 20–40% better pJ/bit than HBM3e) and **TSMC N2** GAA SRAM (`0.0175 µm²`, `38 Mb/mm²`) vs **N3E** macro density (`31.8–33.55 Mb/mm²`, not raw `4.76e9 bits/cm²`).
- **DNA Replication ATP Regimes (*Lynch & Marinov 2015 PNAS*):** Separated **polymerization bond cleavage only** (`2 ATP/nt = 1 ATP/bit = 0.083 aJ/bit = 28× Landauer@310K`), **draft poly+helicase** (`1.25 ATP/bit = 0.104 aJ/bit = 35×`), **full fork w/ chromatin** (`5.5 ATP/bit = 0.46 aJ/bit = 154×`), and **de novo dNTP biosynthesis** (`50 ATP/nt = 25 ATP/bit = 2.08 aJ/bit = 699× Landauer@310K`).
- **Synapses & Epigenetics:** Updated Bartol et al. (2015) `4.7 bits/synapse` with **Samavat et al. (2024) *Neural Computation*** (**`4.1–4.59 bits/synapse`**, 24 bins via Shannon info theory). Updated CpG count from `~28M` (older GRCh38) to **`32–34M` (T2T-CHM13)** vs `29.4M` (GRCh38). Clarified V(D)J theoretical (`10¹¹–10¹³`) vs circulating (`10⁷–10⁸`).
- **Cell Count:** Added **Hatton et al. (2023) *PNAS*** (`3.6×10¹³` adult male / `2.8×10¹³` female total cells; ~3.5–5T nucleated → `24–35 g` DNA, `5.6–8.0 ZB` redundant).
- **Networking Additions & Fixes:** Added **NVLink 6 / VR200 NVL72** (`3.6 TB/s/GPU`, `259.2 TB/s = 2.074 Pbps` rack agg), **LPO 1.6T** (`12–16 W`, `7.5–10 pJ/bit`), **NVIDIA Quantum-X/Spectrum-X Photonics CPO** (`3.5×–5×`, `~5–9 W/1.6T equiv`), and **TSMC COUPE** (`3.2` → `6.4` → `51.2 Tbps`). Fixed **Hollow-Core NYC–London** caveat (`24.5 → 16.7 ms` is a 5,000 km ref span; actual great-circle 5,570 km = `27.3 → 18.6 ms`; routed cable 6,000 km = `29.4 → 20.1 ms`; Azure `0.091 dB/km`, `15,000 km` deployed). Noted **Attwell & Laughlin (2001)** `3.84×10⁸ ATP/AP` vs **Alle et al. (2009)** `1.2×10⁸ ATP/AP` (~1.3× overlap). Updated **Zheng & Meister** publication to ***Neuron*, Jan 2025**. Noted **Marner et al. (2003)** exact lengths (`149,000 km` F, `176,000 km` M at age 20; ~45% decline by age 80).
- **Bremermann Convention:** Documented both **`c²/h = 1.356×10⁵⁰ bits/s/kg`** (classic Lloyd/Wikipedia) and **`c²/(h ln 2) = 1.957×10⁵⁰ bits/s/kg`** (draft/Shannon).
- **Global / Civilization 2025–2026 Anchors:**
  - **Population (UN WPP 2024):** `8.16B` (2024) → `8.23B` (2025) → **`8.30B` (mid-2026)** (`8.2B` prompt baseline is 1.2% lower).
  - **Electricity:** Ember 2025 *generation* **`31,779 TWh` (`3.63 TW` avg)** vs IEA *demand* `~28,400 TWh` (`3.24 TW` avg).
  - **Primary Energy / TES:** Energy Institute 74th ed. (2024 data) `592 EJ` (`18.77 TW`); 75th ed. (2025 data, Physical Energy Content) **`~600+ EJ` (`~19.1 TW`)**; IEA TES `~650 EJ` (`20.6 TW`).
  - **Data Centers (IEA *Energy and AI*, Apr 2025):** `415 TWh` (2024, `47.4 GW` avg, 1.5%), **`485 TWh` (2025, `55.4 GW` avg)**, `~530–565 TWh` (2026 est., `60–65 GW` avg vs `~132 GW` installed nameplate!), `945 TWh` (2030 base).
  - **IDC DataSphere vs StorageSphere:** **`218.4 ZB` (2025) / `274.4 ZB` (2026)** *created/yr* vs **`~13 ZB`** *installed persistent base*.
  - **Solar Farm Density (NREL):** `25–49 W/m²` *nameplate* vs **`5–12 W/m²` (`~7 W/m²` mid)** *capacity-factor-adjusted continuous avg*.
  - **TeleGeography / ITU:** `2,259 Tbps` international internet bandwidth; `~7.3 ZB/yr` fixed broadband traffic.

## Open Uncertainties Flagged for Verifier
- Exact commercial die footprint (`mm²`) of Kioxia BiCS8 2Tb QLC (proprietary; `87–110 mm²` inferred from areal density) and absolute `pJ/bit` NAND program energy (only relative generational % gains disclosed).
- System-level wall-plug power for **NICT 2023/2025** fiber records (EDFA + DSP not published; `50–200 pJ/bit` remains third-party est.) and **Project Silica** wall-plug laser overhead above `10.1 nJ/bit` optical write energy.
- System-level **chemical phosphoramidite DNA synthesis** `J/bit` (`0.1–10 mJ/bit` hardware estimate; Ceze et al. 2019 does not tabulate explicit J/bit). Rejected unverified journal claim of `$0.05/MB` enzymatic synthesis.
- Nucleus diameter range (`6–10 µm` → `2.4×10¹⁹` to `1.13×10²⁰ bits/cm³`) and global population white-matter average (age-20 `149–176k km` vs age-80 `82–97k km`).
