#!/usr/bin/env python3
"""
master_verify.py — Independent Quantitative Verifier & Consolidator
Reads compute_verified.json and storage_net_verified.json (read-only!),
validates every raw input & cross-file invariant, recomputes ALL derived
comparison metrics from scratch using SI constants, and emits:
  /Users/dhruvbarochiya/.gemini/antigravity/scratch/ai-vs-bio-article/data/verified_master.json
"""

from __future__ import annotations
import json
import math
from pathlib import Path
from typing import Any

DATA_DIR = Path("/Users/dhruvbarochiya/.gemini/antigravity/scratch/ai-vs-bio-article/data")
COMPUTE_PATH = DATA_DIR / "compute_verified.json"
STORAGE_NET_PATH = DATA_DIR / "storage_net_verified.json"
OUT_PATH = DATA_DIR / "verified_master.json"


def assert_close(actual: float, expected: float, rel_tol: float, label: str) -> None:
    if expected == 0:
        assert abs(actual) <= 1e-12, f"ASSERT FAIL [{label}]: {actual} vs {expected}"
        return
    err = abs(actual - expected) / abs(expected)
    if err > rel_tol:
        raise AssertionError(
            f"ASSERT FAIL [{label}]: actual={actual:.6g}, expected={expected:.6g}, rel_err={err:.4%} > {rel_tol:.4%}"
        )


def round_sig(x: float, sig: int = 4) -> float:
    if x == 0 or not math.isfinite(x):
        return x
    return round(x, sig - int(math.floor(math.log10(abs(x)))) - 1)


def main() -> None:
    with COMPUTE_PATH.open("r", encoding="utf-8") as f:
        comp = json.load(f)
    with STORAGE_NET_PATH.open("r", encoding="utf-8") as f:
        sn = json.load(f)

    # ================================================================
    # 1. FUNDAMENTAL SI CONSTANTS & CROSS-FILE CONSISTENCY CHECKS
    # ================================================================
    kB = 1.380649e-23
    h = 6.62607015e-34
    hbar = h / (2.0 * math.pi)
    c = 299792458.0
    NA = 6.02214076e23
    G = 6.67430e-11
    T_room = 300.0
    T_body = 310.15
    sec_yr_julian = 365.25 * 86400.0   # 31,557,600 s
    sec_yr_std = 365.0 * 86400.0       # 31,536,000 s (8,760 h)

    E_land_300 = kB * T_room * math.log(2.0)
    E_land_310 = kB * T_body * math.log(2.0)
    land_ops_per_W_300 = 1.0 / E_land_300
    land_ops_per_W_310 = 1.0 / E_land_310
    E_ATP = 50_000.0 / NA
    lam_1550 = 1550e-9
    E_photon_1550 = h * c / lam_1550

    # Cross-check constants between both JSON files
    assert_close(comp["meta"]["constants"]["E_landauer_300K_J"], E_land_300, 1e-6, "comp.Landauer300")
    assert_close(sn["physics_and_quantum_limits"]["landauer_300K"]["J_per_bit"], E_land_300, 5e-4, "sn.Landauer300")
    assert_close(comp["meta"]["constants"]["E_landauer_310K_J"], E_land_310, 1e-6, "comp.Landauer310")
    assert_close(sn["physics_and_quantum_limits"]["landauer_310K"]["J_per_bit"], E_land_310, 5e-4, "sn.Landauer310")
    assert_close(comp["meta"]["constants"]["E_ATP_50kJ_mol_J"], E_ATP, 1e-6, "comp.ATP")
    assert_close(sn["constants"]["dG_ATP_physiological_J"], E_ATP, 1e-6, "sn.ATP")
    assert_close(sn["physics_and_quantum_limits"]["photon_1550nm"]["J_per_photon"], E_photon_1550, 5e-4, "sn.photon1550")

    # Bremermann, Margolus-Levitin, Bekenstein
    brem_classic = (c ** 2) / h
    brem_shannon = (c ** 2) / (h * math.log(2.0))
    ml_per_J = 2.0 / (math.pi * hbar)  # == 4 / h
    assert_close(ml_per_J, 4.0 / h, 1e-12, "ML_equivalence")
    bekenstein_brain = (2.0 * math.pi * 0.07 * (1.4 * c ** 2)) / (hbar * c * math.log(2.0))
    assert_close(sn["physics_and_quantum_limits"]["bremermann_limit"]["classic_c2_over_h_bits_s_kg"], brem_classic, 1e-3, "brem_classic")
    assert_close(sn["physics_and_quantum_limits"]["bremermann_limit"]["shannon_c2_over_h_ln2_bits_s_kg"], brem_shannon, 1e-3, "brem_shannon")
    assert_close(sn["physics_and_quantum_limits"]["margolus_levitin"]["ops_per_s_per_J"], ml_per_J, 1e-3, "ML_per_J")
    assert_close(sn["physics_and_quantum_limits"]["bekenstein_bound"]["brain_1p4kg_R_0p07m_bits"], bekenstein_brain, 1e-3, "bekenstein")

    # Cross-check key shared specs across compute_verified and storage_net_verified
    assert_close(comp["chips"]["nvidia_rubin_r100"]["hbm_bw_tb_s"],
                 sn["networking_and_interconnects"]["hbm4_io_interposer"]["bw_per_gpu_TB_per_s_rubin_era"],
                 1e-6, "cross.rubin_hbm4_bw")
    assert_close(comp["chips"]["nvidia_rubin_r100"]["nvlink_per_gpu_tb_s_bidir"],
                 sn["networking_and_interconnects"]["nvlink_5_and_6"]["nvlink_6_vera_rubin"]["bw_per_gpu_bidir_TB_per_s"],
                 1e-6, "cross.nvlink6_bw")
    assert_close(comp["chips"]["nvidia_gb200_nvl72"]["nvlink_per_gpu_tb_s_bidir"],
                 sn["networking_and_interconnects"]["nvlink_5_and_6"]["nvlink_5_blackwell"]["bw_per_gpu_bidir_TB_per_s"],
                 1e-6, "cross.nvlink5_bw")
    assert_close(comp["human_brain_baseline"]["zheng_meister_2025_bandwidth"]["conscious_output_bps"],
                 sn["networking_and_interconnects"]["biological_wiring_and_signaling"]["human_sensory_and_conscious_bandwidth"]["conscious_output_bps"],
                 1e-6, "cross.zm_conscious_bps")
    assert_close(comp["human_brain_baseline"]["zheng_meister_2025_bandwidth"]["sensory_input_bps"],
                 sn["networking_and_interconnects"]["biological_wiring_and_signaling"]["human_sensory_and_conscious_bandwidth"]["raw_peripheral_sensory_bps"],
                 1e-6, "cross.zm_sensory_bps")

    # Verify our previous audit catches are genuinely fixed in both source JSONs
    assert "380" in comp["algorithmic_and_software_efficiency"]["caveat"], "Epoch 10yr CI caveat fix missing!"
    assert "141" not in comp["algorithmic_and_software_efficiency"]["caveat"], "Old 141x bug still present!"
    assert_close(2 ** (120.0 / 14.0), 380.4145, 1e-4, "epoch_10yr_low")
    assert_close(2 ** (120.0 / 5.0), 16777216.0, 1e-6, "epoch_10yr_high")
    assert_close(2 ** (120.0 / 8.0), 32768.0, 1e-6, "epoch_10yr_mid")
    assert_close(2 ** (60.0 / 8.0), 181.0193, 1e-4, "epoch_5yr_mid")

    # ================================================================
    # 2. RECOMPUTE & VERIFY CHIP / SYSTEM COMPUTE TABLE
    # ================================================================
    MFU_DEFAULT = 0.40
    SYS_OVERHEAD_DEFAULT = 1.35

    def eval_compute(ops_s: float, pwr_w: float, vol_cm3: float | None, mfu: float = MFU_DEFAULT, sys_mult: float = SYS_OVERHEAD_DEFAULT) -> dict[str, Any]:
        peak_top_j = (ops_s / pwr_w) / 1e12
        peak_fj_op = (pwr_w / ops_s) * 1e15
        eff_ops = ops_s * mfu
        eff_pwr = pwr_w * sys_mult
        eff_top_j = (eff_ops / eff_pwr) / 1e12
        eff_fj_op = (eff_pwr / eff_ops) * 1e15
        return {
            "peak_ops_s": ops_s,
            "power_W": pwr_w,
            "vol_cm3": vol_cm3,
            "peak_TOP_per_J": round(peak_top_j, 3),
            "peak_fJ_per_op": round(peak_fj_op, 2),
            "peak_x_Landauer_300K": round_sig(peak_fj_op * 1e-15 / E_land_300, 4),
            "eff_TOP_per_J": round(eff_top_j, 3),
            "eff_fJ_per_op": round(eff_fj_op, 2),
            "eff_x_Landauer_300K": round_sig(eff_fj_op * 1e-15 / E_land_300, 4),
            "compute_density_OP_s_cm3": round_sig(ops_s / vol_cm3, 4) if vol_cm3 else None,
            "power_density_W_cm3": round(pwr_w / vol_cm3, 3) if vol_cm3 else None,
            "gap_eff_vs_brain_1e15": round(50.0 / eff_top_j, 2),
            "gap_eff_vs_brain_1e16": round(500.0 / eff_top_j, 2),
            "gap_eff_vs_brain_1e17": round(5000.0 / eff_top_j, 2),
        }

    # Verify every chip mode in compute_verified.json against fresh calculation
    verified_chip_modes: list[dict[str, Any]] = []
    for chip_key, chip_data in comp["chips"].items():
        if "modes" not in chip_data:
            continue
        for mode_key, mode in chip_data["modes"].items():
            ops = mode.get("peak_ops_s")
            if ops is None:
                continue
            d = mode["derived"]
            # Infer power from peak_ops_s / peak_top_per_j
            if "tdp_w" in chip_data and chip_data["tdp_w"] is not None:
                pwr = float(chip_data["tdp_w"])
            elif "system_power_w" in chip_data:
                pwr = float(chip_data["system_power_w"])
            else:
                pwr = ops / (d["peak_top_per_j"] * 1e12)
            # Overrides for multi-SKU / range entries
            if mode_key == "nvfp4_train_1800w" or mode_key == "nvfp4_inf_1800w":
                pwr = 1800.0
            elif mode_key == "nvfp4_train_2300w" or mode_key == "nvfp4_inf_2300w":
                pwr = 2300.0
            elif chip_key == "nvidia_rubin_r100" and mode_key in ("bf16_train", "fp8_train"):
                pwr = 2050.0
            elif chip_key == "nvidia_gb200_nvl72":
                pwr = 1200.0 if mode_key == "gpu_fp4_dense_1200w" else 120_000.0
            elif chip_key == "nvidia_vera_rubin_nvl72":
                pwr = 190_000.0 if "190kw" in mode_key else 227_000.0
            elif chip_key == "google_tpu_v7_ironwood":
                if "600w" in mode_key: pwr = 600.0
                elif "800w" in mode_key: pwr = 800.0
                elif "960w" in mode_key: pwr = 960.0
                elif "1085w" in mode_key: pwr = 1085.07
            elif chip_key == "amd_mi455x_and_helios" and mode_key == "helios_rack_fp4":
                pwr = 256_000.0
            elif chip_key == "cerebras_wse3_cs3" and mode_key == "fp16_sparse_wafer":
                pwr = 15_000.0

            vol = chip_data.get("est_pkg_vol_cm3") or chip_data.get("est_sys_vol_cm3") or (
                chip_data.get("rack_volume_m3") * 1e6 if chip_data.get("rack_volume_m3") else None
            )
            mfu = d["real_world_mfu"]
            sys_m = d["real_world_sys_overhead"]
            recomp = eval_compute(ops, pwr, vol, mfu, sys_m)
            # Cross-assert against compute_verified.json
            assert_close(recomp["peak_TOP_per_J"], d["peak_top_per_j"], 0.01, f"{chip_key}.{mode_key}.peak_TOP_J")
            assert_close(recomp["eff_TOP_per_J"], d["real_world_top_per_j"], 0.01, f"{chip_key}.{mode_key}.eff_TOP_J")
            assert_close(recomp["eff_x_Landauer_300K"], d["real_world_x_landauer_300k"], 0.01, f"{chip_key}.{mode_key}.eff_Land")

    # Curated headline chip matrix (dense-primary, explicit sparse/est flags)
    headline_chips = [
        ("H100 SXM5 (BF16 dense)", 989.4e12, 700, 8.0, 0.40, 1.35, "official", "deployed 2022"),
        ("H100 SXM5 (FP8 dense)", 1978.9e12, 700, 8.0, 0.40, 1.35, "official", "deployed 2022"),
        ("B200 SXM (BF16 dense)", 2250e12, 1000, 16.0, 0.40, 1.35, "official", "deployed 2024/25"),
        ("B200 SXM (FP8 dense)", 4500e12, 1000, 16.0, 0.40, 1.35, "official", "deployed 2024/25"),
        ("B200 SXM (FP4 dense)", 9000e12, 1000, 16.0, 0.40, 1.35, "official", "deployed 2024/25"),
        ("GB200 NVL72 rack (FP4 dense, 120 kW)", 720e15, 120_000, 1.433e6, 0.40, 1.15, "official", "PUE 1.15 on rack power"),
        ("GB200 NVL72 rack (FP4 dense, 132 kW)", 720e15, 132_000, 1.433e6, 0.40, 1.15, "official", "PUE 1.15 Max-P OEM"),
        ("TPU v6e Trillium (BF16 dense, ~350 W est.)", 918e12, 350, 6.0, 0.40, 1.35, "third-party-est", "TDP est."),
        ("TPU v7 Ironwood (BF16 dense, 600–960 W est.)", 2307e12, 800, 10.0, 0.40, 1.35, "third-party-est", "official FLOPs; TDP est."),
        ("TPU v7 Ironwood (FP8 dense, 600 W low TDP)", 4614e12, 600, 10.0, 0.40, 1.35, "third-party-est", "official FLOPs; low TDP est."),
        ("TPU v7 Ironwood (FP8 dense, 800 W mid TDP)", 4614e12, 800, 10.0, 0.40, 1.35, "third-party-est", "official FLOPs; mid TDP est."),
        ("TPU v7 Ironwood (FP8 dense, 960 W high TDP)", 4614e12, 960, 10.0, 0.40, 1.35, "third-party-est", "official FLOPs; high TDP est."),
        ("TPU v7 Superpod (FP8, 1,085 W/chip sys)", 4614e12, 1085.07, 10.0, 0.40, 1.15, "third-party-est", "9,216 chips ~10 MW IT + PUE 1.15"),
        ("AMD MI355X (FP8 dense)", 5033.2e12, 1400, 16.0, 0.40, 1.35, "official", "CDNA 4 official"),
        ("AMD MI355X (MXFP4 dense)", 10066.3e12, 1400, 16.0, 0.40, 1.35, "official", "CDNA 4 official"),
        ("AMD MI455X (MXFP4 dense)", 40.3e15, 2500, 24.0, 0.40, 1.35, "official", "CDNA 5, 432 GB HBM4"),
        ("AMD Helios rack (FP4, 256 kW AC)", 2.9016e18, 256_000, None, 0.40, 1.15, "official", "72x MI455X, PUE 1.15"),
        ("Rubin R100 (FP8 train, 2,050 W mid est.)", 17.5e15, 2050, 20.0, 0.40, 1.35, "third-party-est", "official FLOPs; TDP est."),
        ("Rubin R100 (NVFP4 train, 1,800 W Max-Q est.)", 35.0e15, 1800, 20.0, 0.40, 1.35, "third-party-est", "2x FP8 dense"),
        ("Rubin R100 (NVFP4 train, 2,300 W Max-P est.)", 35.0e15, 2300, 20.0, 0.40, 1.35, "third-party-est", "2x FP8 dense"),
        ("Rubin R100 (NVFP4 inf, 1,800 W Max-Q est.)", 50.0e15, 1800, 20.0, 0.40, 1.35, "third-party-est", "1.43x train; sparsity footnote dispute"),
        ("Vera Rubin NVL72 rack (NVFP4 train, 227 kW)", 2.52e18, 227_000, None, 0.40, 1.15, "official", "72x R100, PUE 1.15"),
        ("Vera Rubin NVL72 rack (NVFP4 inf, 190 kW)", 3.60e18, 190_000, None, 0.40, 1.15, "official", "Max-Q rack, PUE 1.15"),
        ("Cerebras WSE-3 / CS-3 (FP16 dense est.)", 62.5e15, 23_000, 70_000, 0.40, 1.15, "third-party-est", "15U chassis; 21 PB/s SRAM"),
        ("Cerebras WSE-3 / CS-3 (FP16 sparse)", 125e15, 23_000, 70_000, 0.40, 1.15, "official", "sparse peak; 15U chassis"),
        ("Intel Hala Point (peak 20 POp/s sys)", 20e15, 2_600, 100_000, 1.0, 1.0, "official", "6U chassis; >15 TOPS/W DNN at lower W"),
        ("AWS Trainium2 (FP8 dense, ~500 W est.)", 1299e12, 500, 10.0, 0.40, 1.35, "third-party-est", "TDP est."),
        ("AWS Trainium3 (FP8/MXFP4 dense, ~700 W est.)", 2517e12, 700, 12.0, 0.40, 1.35, "third-party-est", "TDP est."),
    ]
    chip_matrix = []
    for name, ops, pwr, vol, mfu, sm, conf, note in headline_chips:
        row = eval_compute(ops, pwr, vol, mfu, sm)
        row.update({"name": name, "mfu": mfu, "sys_overhead_mult": sm, "confidence": conf, "note": note})
        chip_matrix.append(row)

    # Human brain baseline tiers
    brain_vol_cm3 = 1400.0
    brain_mass_kg = 1.4
    brain_power_W = 20.0
    brain_tiers = {}
    for tier_key, ops_s, desc in [
        ("low", 1e15, "Carlsmith (2020) >50% median functional anchor"),
        ("mid", 1e16, "Synaptic + analog dendritic/receptor nonlinearity (~10–100 equiv ops/event)"),
        ("high", 1e17, "Upper biophysical operational estimate (pre-molecular simulation)"),
    ]:
        brain_tiers[tier_key] = {
            "ops_s": ops_s,
            "power_W": brain_power_W,
            "vol_cm3": brain_vol_cm3,
            "mass_kg": brain_mass_kg,
            "TOP_per_J": ops_s / brain_power_W / 1e12,
            "fJ_per_op": brain_power_W / ops_s * 1e15,
            "x_Landauer_300K": round_sig((brain_power_W / ops_s) / E_land_300, 4),
            "x_Landauer_310K": round_sig((brain_power_W / ops_s) / E_land_310, 4),
            "compute_density_OP_s_cm3": round_sig(ops_s / brain_vol_cm3, 4),
            "power_density_W_cm3": round(brain_power_W / brain_vol_cm3, 5),
            "description": desc,
            "confidence": "third-party-est",
        }

    # Check 100k B200 macro cluster
    n_100k = 100_000
    b200_100k_120kw_it_MW = (n_100k / 72.0) * 0.120
    b200_100k_132kw_it_MW = (n_100k / 72.0) * 0.132
    assert_close(b200_100k_120kw_it_MW, comp["macro_cluster_100k_b200"]["gb200_nvl72_120kw_it_mw"], 1e-3, "100k_b200_120_it")
    assert_close(b200_100k_132kw_it_MW * 1.15, comp["macro_cluster_100k_b200"]["gb200_nvl72_132kw_dc_mw_pue_115"], 1e-3, "100k_b200_132_dc")

    # ================================================================
    # 3. STORAGE & DNA VERIFICATION (WITH CORRECTED DENSITIES & FoMs)
    # ================================================================
    dry_dna_rho_g_cm3 = 1.7
    ssdna_bits_per_g = (NA / 330.0) * 2.0        # 3.6498e21 bits/g = 456.2 EB/g
    ssdna_bits_per_cm3 = ssdna_bits_per_g * dry_dna_rho_g_cm3  # 6.205e21
    dsdna_bits_per_g = (NA / 650.0) * 2.0        # 1.8530e21 bits/g = 231.6 EB/g
    dsdna_bits_per_g_157 = (NA / 650.0) * 1.57   # 1.4546e21 bits/g = 181.8 EB/g
    fountain_B_per_g = 215e15                    # 215 PB/g decimal
    fountain_bits_per_g = fountain_B_per_g * 8.0 # 1.720e18 bits/g
    fountain_bits_per_cm3 = fountain_bits_per_g * dry_dna_rho_g_cm3  # 2.924e18

    assert_close(ssdna_bits_per_g / 8 / 1e18, 456.2, 1e-3, "ssdna_EB_g")
    assert_close(dsdna_bits_per_g, 1.853e21, 1e-3, "dsdna_bits_g")
    assert_close(dsdna_bits_per_g_157 / 8 / 1e18, 181.8, 1e-3, "dsdna_157_EB_g")
    assert_close(dsdna_bits_per_g_157 / fountain_bits_per_g, 845.7, 1e-3, "fountain_redundancy_157")
    assert_close(dsdna_bits_per_g / fountain_bits_per_g, 1077.3, 1e-3, "fountain_redundancy_2bit")

    # Verify in vivo DNA ATP regimes
    dna_atp_regimes = {
        "poly_only_1_0_ATP_bit": (1.0 * E_ATP, 1.0 * E_ATP / E_land_310),
        "poly_plus_helicase_1_25_ATP_bit": (1.25 * E_ATP, 1.25 * E_ATP / E_land_310),
        "poly_plus_full_helicase_1_5_ATP_bit": (1.5 * E_ATP, 1.5 * E_ATP / E_land_310),
        "full_fork_chromatin_5_5_ATP_bit": (5.5 * E_ATP, 5.5 * E_ATP / E_land_310),
        "de_novo_dntp_25_ATP_bit": (25.0 * E_ATP, 25.0 * E_ATP / E_land_310),
    }
    assert_close(dna_atp_regimes["poly_only_1_0_ATP_bit"][1], 27.97, 1e-3, "dna_28x")
    assert_close(dna_atp_regimes["poly_plus_helicase_1_25_ATP_bit"][1], 34.97, 1e-3, "dna_35x")
    assert_close(dna_atp_regimes["full_fork_chromatin_5_5_ATP_bit"][1], 153.85, 1e-3, "dna_154x")
    assert_close(dna_atp_regimes["de_novo_dntp_25_ATP_bit"][1], 699.3, 1e-3, "dna_699x")

    # Verify storage device densities
    v_hbm3e = 1.1 * 1.1 * 0.072  # 0.08712 cm3
    rho_hbm3e = (36e9 * 8) / v_hbm3e
    v_hbm4_16hi = 1.1 * 1.1 * 0.0775  # 0.093775 cm3
    rho_hbm4_64 = (64e9 * 8) / v_hbm4_16hi
    rho_bics8_qlc = (22.9e9 * 100.0) / (1.0 * 0.005)  # 22.9 Gb/mm2 = 2.29e12 b/cm2 / 0.005 cm = 4.58e14 b/cm3
    v_u2 = 10.045 * 6.985 * 1.5  # 105.246 cm3
    rho_u2_61 = (61.44e12 * 8) / v_u2
    rho_u2_122 = (122.88e12 * 8) / v_u2
    v_e3l_2t = 14.22 * 7.60 * 1.68  # 181.561 cm3
    rho_e3l_245 = (245.76e12 * 8) / v_e3l_2t
    v_hdd = 14.7 * 10.185 * 2.61  # 390.77 cm3
    rho_hdd_36 = (36e12 * 8) / v_hdd
    rho_hdd_40 = (40e12 * 8) / v_hdd
    v_silica = 12.0 * 12.0 * 0.2  # 28.8 cm3
    rho_silica_fused_gross = (4.84e12 * 8) / v_silica
    rho_silica_fused_active = 1.59e12
    rho_silica_boro_gross = (2.02e12 * 8) / v_silica

    assert_close(rho_hbm3e, 3.306e12, 5e-3, "rho_hbm3e")
    assert_close(rho_hbm4_64, 5.46e12, 5e-3, "rho_hbm4_64")
    assert_close(rho_bics8_qlc, 4.58e14, 1e-3, "rho_bics8_qlc")
    assert_close(rho_u2_122, 9.34e12, 5e-3, "rho_u2_122")
    assert_close(rho_e3l_245, 1.083e13, 5e-3, "rho_e3l_245")
    assert_close(rho_silica_fused_gross, 1.344e12, 5e-3, "rho_silica_fused_gross")
    assert_close(rho_silica_boro_gross, 5.611e11, 5e-3, "rho_silica_boro_gross")

    # Verify DNA Fountain multiples (aligned in #11)
    assert_close(fountain_bits_per_cm3 / rho_bics8_qlc, 6384.0, 2e-3, "fountain_vs_bics8")
    assert_close(fountain_bits_per_cm3 / rho_u2_61, 626124.0, 2e-3, "fountain_vs_u2_61")
    assert_close(fountain_bits_per_cm3 / rho_u2_122, 313062.0, 2e-3, "fountain_vs_u2_122")
    assert_close(fountain_bits_per_cm3 / rho_e3l_245, 270029.0, 5e-3, "fountain_vs_e3l_245")

    # Human body DNA
    diploid_bp = 6.4e9
    diploid_bits = diploid_bp * 2.0
    diploid_mass_pg = (diploid_bp / NA) * 650.0 * 1e12  # 6.9078 pg
    nuc_v_6um = (4.0 / 3.0) * math.pi * (3e-4) ** 3
    nuc_v_8um = (4.0 / 3.0) * math.pi * (4e-4) ** 3
    nuc_v_10um = (4.0 / 3.0) * math.pi * (5e-4) ** 3
    assert_close(diploid_mass_pg, 6.91, 1e-3, "diploid_mass_pg")
    assert_close(diploid_bits / nuc_v_6um, 1.132e20, 5e-3, "nuc_6um_density")
    assert_close(diploid_bits / nuc_v_8um, 4.775e19, 5e-3, "nuc_8um_density")
    assert_close(diploid_bits / nuc_v_10um, 2.445e19, 5e-3, "nuc_10um_density")

    # Biosphere DNA check (Landenmark 2015: 5.3e37 bp)
    bio_bp = 5.3e37
    bio_tonnes = (bio_bp / NA) * 650.0 / 1e6  # g -> metric tonnes
    bio_ZB = (bio_bp * 2.0) / 8.0 / 1e21
    assert_close(bio_tonnes, 5.721e10, 1e-3, "biosphere_tonnes")
    assert_close(bio_ZB, 1.325e16, 1e-3, "biosphere_ZB")

    # Consistent Archival FoM helper: rho_V * T / (E_write + P_ret * T)
    def archival_fom(rho_v: float, T_s: float, E_w: float, P_ret: float, unpowered_life_s: float | None = None) -> float | None:
        if unpowered_life_s is not None and unpowered_life_s == 0 and P_ret == 0:
            return None
        return (rho_v * T_s) / (E_w + P_ret * T_s)

    T_10yr = 10.0 * sec_yr_std
    T_1000yr = 1000.0 * sec_yr_std
    storage_table = [
        {"name": "SRAM (N3 macro, 50 µm die)", "rho_V_b_cm3": 6.36e11, "rho_m_b_g": 2.73e11, "E_write_J": 2e-12, "E_read_J": 1e-12, "P_ret_W_b": 1.0e-10, "life": "0 s (volatile)", "ber": "~1e-15", "fom_10yr_bits2_s_cm3_J": round_sig(archival_fom(6.36e11, T_10yr, 2e-12, 1.0e-10), 3), "fom_1000yr_no_refresh": None},
        {"name": "HBM3e (12-Hi 36 GB cube)", "rho_V_b_cm3": round_sig(rho_hbm3e, 3), "rho_m_b_g": 1.0e12, "E_write_J": 25e-12, "E_read_J": 20e-12, "P_ret_W_b": 1.04e-11, "life": "0 s (volatile)", "ber": "~1e-15", "fom_10yr_bits2_s_cm3_J": round_sig(archival_fom(rho_hbm3e, T_10yr, 25e-12, 1.04e-11), 3), "fom_1000yr_no_refresh": None},
        {"name": "HBM4 (16-Hi 64 GB cube, est.)", "rho_V_b_cm3": round_sig(rho_hbm4_64, 3), "rho_m_b_g": 1.6e12, "E_write_J": 18e-12, "E_read_J": 14e-12, "P_ret_W_b": 8.0e-12, "life": "0 s (volatile)", "ber": "~1e-15", "fom_10yr_bits2_s_cm3_J": round_sig(archival_fom(rho_hbm4_64, T_10yr, 18e-12, 8e-12), 3), "fom_1000yr_no_refresh": None},
        {"name": "DDR5 (32 Gb 50 µm die est.)", "rho_V_b_cm3": 8.31e12, "rho_m_b_g": 3.57e12, "E_write_J": 100e-12, "E_read_J": 100e-12, "P_ret_W_b": 1.5e-11, "life": "0 s (volatile)", "ber": "~1e-15", "fom_10yr_bits2_s_cm3_J": round_sig(archival_fom(8.31e12, T_10yr, 100e-12, 1.5e-11), 3), "fom_1000yr_no_refresh": None},
        {"name": "3D NAND BiCS8 2Tb QLC (bare die, 50 µm)", "rho_V_b_cm3": round_sig(rho_bics8_qlc, 3), "rho_m_b_g": 1.97e14, "E_write_J": 5e-9, "E_read_J": 25e-12, "P_ret_W_b": 0.0, "life": "JEDEC >=3 mo max-T; ~1–3 yr cycled QLC cool; ~5–10 yr fresh", "ber": "1e-15–1e-17 UBER", "fom_10yr_bits2_s_cm3_J": round_sig(archival_fom(rho_bics8_qlc, T_10yr, 5e-9, 0.0), 3), "fom_1000yr_no_refresh": None},
        {"name": "Enterprise SSD U.2 122.88 TB (D5-P5336)", "rho_V_b_cm3": round_sig(rho_u2_122, 3), "rho_m_b_g": 6.1e12, "E_write_J": 5e-9, "E_read_J": 30e-12, "P_ret_W_b": 5.09e-15, "life": "~1–10 yr (cold) / powered", "ber": "1e-17 UBER", "fom_10yr_bits2_s_cm3_J": round_sig(archival_fom(rho_u2_122, T_10yr, 5e-9, 5.09e-15), 3), "fom_1000yr_no_refresh": None},
        {"name": "Enterprise SSD E3.L 245.76 TB (LC9)", "rho_V_b_cm3": round_sig(rho_e3l_245, 3), "rho_m_b_g": None, "E_write_J": 5e-9, "E_read_J": 30e-12, "P_ret_W_b": 2.54e-15, "life": "~1–10 yr", "ber": "1e-17 UBER", "fom_10yr_bits2_s_cm3_J": round_sig(archival_fom(rho_e3l_245, T_10yr, 5e-9, 2.54e-15), 3), "fom_1000yr_no_refresh": None},
        {"name": "HDD 40 TB HAMR (Mozaic 4+, seq. write)", "rho_V_b_cm3": round_sig(rho_hdd_40, 3), "rho_m_b_g": 4.60e11, "E_write_J": 3.94e-9, "E_read_J": 3.94e-9, "P_ret_W_b": 1.56e-14, "life": "~5–10 yr", "ber": "~1e-15", "fom_10yr_bits2_s_cm3_J": round_sig(archival_fom(rho_hdd_40, T_10yr, 3.94e-9, 1.56e-14), 3), "fom_1000yr_no_refresh": None, "note": "Random 4KB write is ~3.24 µJ/bit (~820x worse than sequential!)"},
        {"name": "Project Silica (Fused Silica, active/gross)", "rho_V_b_cm3": round_sig(rho_silica_fused_active, 3), "rho_V_gross_b_cm3": round_sig(rho_silica_fused_gross, 3), "rho_m_b_g": 6.11e11, "E_write_J": 10.1e-9, "E_read_J": 1e-9, "P_ret_W_b": 0.0, "life": ">10,000 yr (Arrhenius)", "ber": "<1e-15", "fom_10yr_bits2_s_cm3_J": round_sig(archival_fom(rho_silica_fused_active, T_10yr, 10.1e-9, 0.0), 3), "fom_1000yr_no_refresh": round_sig(archival_fom(rho_silica_fused_active, T_1000yr, 10.1e-9, 0.0), 3), "fom_10000yr_native": round_sig(archival_fom(rho_silica_fused_active, 10000 * sec_yr_std, 10.1e-9, 0.0), 3)},
        {"name": "Project Silica (Borosilicate, gross)", "rho_V_b_cm3": round_sig(rho_silica_boro_gross, 3), "rho_m_b_g": 2.52e11, "E_write_J": 8.85e-9, "E_read_J": 1e-9, "P_ret_W_b": 0.0, "life": ">10,000 yr (Arrhenius)", "ber": "<1e-15", "fom_10yr_bits2_s_cm3_J": round_sig(archival_fom(rho_silica_boro_gross, T_10yr, 8.85e-9, 0.0), 3), "fom_1000yr_no_refresh": round_sig(archival_fom(rho_silica_boro_gross, T_1000yr, 8.85e-9, 0.0), 3)},
        {"name": "Human Synapses (neocortex 1.5e14 × 4.59 b)", "rho_V_b_cm3": round_sig(1.5e14 * 4.59 / 1400, 3), "rho_m_b_g": round_sig(1.5e14 * 4.59 / 1400, 3), "E_write_J": 1e-13, "E_read_J": 1e-14, "P_ret_W_b": 1e-14, "life": "~80 yr (living)", "ber": "analog/plastic", "fom_10yr_bits2_s_cm3_J": round_sig(archival_fom(1.5e14 * 4.59 / 1400, T_10yr, 1e-13, 1e-14), 3), "fom_1000yr_no_refresh": None},
        {"name": "DNA Fountain (215 PB/g, chem. synth.)", "rho_V_b_cm3": round_sig(fountain_bits_per_cm3, 3), "rho_m_b_g": round_sig(fountain_bits_per_g, 3), "E_write_J": 1e-3, "E_read_J": 1e-6, "P_ret_W_b": 0.0, "life": "1,000+ yr (dry/cold)", "ber": "~1e-2 raw -> lossless ECC", "fom_10yr_bits2_s_cm3_J": round_sig(archival_fom(fountain_bits_per_cm3, T_10yr, 1e-3, 0.0), 3), "fom_1000yr_no_refresh": round_sig(archival_fom(fountain_bits_per_cm3, T_1000yr, 1e-3, 0.0), 3)},
        {"name": "Cell Nucleus DNA (in vivo, 6 µm, 1.25 ATP/b)", "rho_V_b_cm3": round_sig(diploid_bits / nuc_v_6um, 3), "rho_m_b_g": round_sig(dsdna_bits_per_g, 3), "E_write_J": round_sig(1.25 * E_ATP, 3), "E_read_J": 1e-18, "P_ret_W_b": 0.0, "life": "centuries (+ active repair)", "ber": "1e-9–1e-11/bp", "fom_10yr_bits2_s_cm3_J": round_sig(archival_fom(diploid_bits / nuc_v_6um, T_10yr, 1.25 * E_ATP, 0.0), 3), "fom_1000yr_no_refresh": round_sig(archival_fom(diploid_bits / nuc_v_6um, T_1000yr, 1.25 * E_ATP, 0.0), 3)},
        {"name": "Dry ssDNA Theoretical (Church 2012, 456 EB/g)", "rho_V_b_cm3": round_sig(ssdna_bits_per_cm3, 3), "rho_m_b_g": round_sig(ssdna_bits_per_g, 3), "E_write_J": round_sig(1.25 * E_ATP, 3), "E_read_J": 1e-18, "P_ret_W_b": 0.0, "life": "millennia (dry/cold)", "ber": "theoretical limit", "fom_10yr_bits2_s_cm3_J": round_sig(archival_fom(ssdna_bits_per_cm3, T_10yr, 1.25 * E_ATP, 0.0), 3), "fom_1000yr_no_refresh": round_sig(archival_fom(ssdna_bits_per_cm3, T_1000yr, 1.25 * E_ATP, 0.0), 3)},
    ]

    # ================================================================
    # 4. SINGLE HUMAN VS. 2026 HARDWARE (COMPUTE, POWER, VOL, STORAGE,
    #    WIRING, OUTPUT BW, 18-YR TRAINING, EDP)
    # ================================================================
    # Synaptic storage sizes
    syn_neo_low_TB = (1.5e14 * 4.1) / 8.0 / 1e12       # 76.875 TB
    syn_neo_mid_TB = (1.5e14 * 4.59) / 8.0 / 1e12      # 86.0625 TB (Samavat 2024 upper)
    syn_neo_bartol_TB = (1.5e14 * 4.7) / 8.0 / 1e12    # 88.125 TB (Bartol 2015)
    syn_whole_high_TB = (1.0e15 * 4.59) / 8.0 / 1e12   # 573.75 TB (whole-brain upper)
    syn_mid_bytes = syn_neo_mid_TB * 1e12
    syn_mid_bits = syn_mid_bytes * 8.0

    # Single-human silicon compute equivalence across Low/Mid/High OP/s
    def equiv_silicon_for_ops(target_ops: float) -> dict[str, Any]:
        # Real-world system basis: MFU=40%
        systems = {
            "b200_fp4_sys": {
                "eff_ops_per_unit": 9.0e15 * 0.40,         # 3.6 PF/GPU
                "sys_power_per_unit_W": 1000.0 * 1.35,     # 1,350 W/GPU
                "pkg_vol_cm3": 16.0,
                "unit_label": "B200 SXM GPU",
            },
            "gb200_nvl72_fp4_rack": {
                "eff_ops_per_unit": 720e15 * 0.40,         # 288 PF/rack
                "sys_power_per_unit_W": 120_000.0 * 1.15,  # 138 kW DC/rack (nominal)
                "rack_tile_m2": 0.6408,
                "dc_floor_m2_3p5x": 0.6408 * 3.5,          # 2.24 m2 incl aisles/cooling
                "rack_vol_m3": 1.433,
                "unit_label": "GB200 NVL72 rack (120 kW × PUE 1.15)",
            },
            "vera_rubin_nvl72_train_rack": {
                "eff_ops_per_unit": 2.52e18 * 0.40,        # 1.008 EF/rack
                "sys_power_per_unit_W": 227_000.0 * 1.15,  # 261.05 kW DC/rack (Max-P)
                "rack_tile_m2": 0.6408,
                "dc_floor_m2_3p5x": 0.6408 * 3.5,
                "rack_vol_m3": 1.433,
                "unit_label": "Vera Rubin NVL72 rack (NVFP4 train, 227 kW × PUE 1.15)",
            },
            "vera_rubin_nvl72_inf_rack": {
                "eff_ops_per_unit": 3.60e18 * 0.40,        # 1.44 EF/rack
                "sys_power_per_unit_W": 190_000.0 * 1.15,  # 218.5 kW DC/rack (Max-Q)
                "rack_tile_m2": 0.6408,
                "dc_floor_m2_3p5x": 0.6408 * 3.5,
                "rack_vol_m3": 1.433,
                "unit_label": "Vera Rubin NVL72 rack (NVFP4 inf, 190 kW × PUE 1.15)",
            },
        }
        out = {}
        for k, s in systems.items():
            units = target_ops / s["eff_ops_per_unit"]
            pwr_W = units * s["sys_power_per_unit_W"]
            entry: dict[str, Any] = {
                "units_exact": round_sig(units, 4),
                "power_W": round_sig(pwr_W, 4),
                "unit_label": s["unit_label"],
            }
            if "pkg_vol_cm3" in s:
                entry["die_pkg_vol_cm3"] = round_sig(units * s["pkg_vol_cm3"], 4)
            if "rack_tile_m2" in s:
                entry["rack_tile_m2"] = round_sig(units * s["rack_tile_m2"], 4)
                entry["dc_floor_m2_3p5x"] = round_sig(units * s["dc_floor_m2_3p5x"], 4)
                entry["rack_vol_m3"] = round_sig(units * s["rack_vol_m3"], 4)
            out[k] = entry
        return out

    single_human_storage_equiv = {
        "basis_neocortex_mid_TB": round(syn_neo_mid_TB, 2),
        "basis_range_TB": [round(syn_neo_low_TB, 2), round(syn_neo_bartol_TB, 2)],
        "whole_brain_upper_TB": round(syn_whole_high_TB, 2),
        "for_86p1_TB": {
            "u2_61TB_ssds": round(syn_neo_mid_TB / 61.44, 3),
            "u2_122TB_ssds": round(syn_neo_mid_TB / 122.88, 3),
            "e3l_245TB_ssds": round(syn_neo_mid_TB / 245.76, 3),
            "bare_bics8_nand_cm3": round(syn_mid_bits / rho_bics8_qlc, 3),
            "hbm3e_36GB_cubes": round(syn_mid_bytes / 36e9, 1),
            "hbm3e_b200_180GB_gpus": round(syn_mid_bytes / 180e9, 1),
            "hbm4_64GB_cubes": round(syn_mid_bytes / 64e9, 1),
            "hbm4_rubin_288GB_gpus": round(syn_mid_bytes / 288e9, 1),
            "silica_fused_4p84TB_plates": round(syn_neo_mid_TB / 4.84, 2),
            "silica_fused_vol_cm3": round((syn_neo_mid_TB / 4.84) * 28.8, 1),
            "dna_fountain_mg": round((syn_mid_bytes / fountain_B_per_g) * 1e3, 4),
            "dna_fountain_ug": round((syn_mid_bytes / fountain_B_per_g) * 1e6, 2),
            "dna_fountain_vol_mm3": round((syn_mid_bits / fountain_bits_per_cm3) * 1e3, 5),
            "dry_ssdna_ng": round((syn_mid_bytes / (ssdna_bits_per_g / 8.0)) * 1e9, 2),
            "dry_ssdna_vol_nL": round((syn_mid_bits / ssdna_bits_per_cm3) * 1e6, 4),
        },
        "human_body_dna_context": {
            "unique_diploid_genome_GB": 1.6,
            "diploid_mass_pg": round(diploid_mass_pg, 2),
            "nucleated_cells_T_range": [3.5, 5.0],
            "total_nuclear_dna_g_range": [round(3.5e12 * diploid_mass_pg * 1e-12, 1), round(5.0e12 * diploid_mass_pg * 1e-12, 1)],
            "total_redundant_ZB_range": [round(3.5e12 * diploid_bits / 8 / 1e21, 2), round(5.0e12 * diploid_bits / 8 / 1e21, 2)],
        },
    }

    # 18-year human vs frontier LLMs
    human_18yr_J = 20.0 * 18.0 * sec_yr_julian
    human_18yr_MWh = human_18yr_J / 3.6e9
    body_18yr_MWh = (100.0 * 18.0 * sec_yr_julian) / 3.6e9
    human_18yr_sensory_bits = 1e9 * (16.0 / 24.0) * 18.0 * sec_yr_julian
    human_18yr_sensory_PB = human_18yr_sensory_bits / 8.0 / 1e15
    human_18yr_sensory_PiB = human_18yr_sensory_bits / 8.0 / (1024.0 ** 5)

    assert_close(human_18yr_MWh, comp["training_and_learning"]["human_18yr"]["brain_energy_mwh"], 1e-3, "human_18yr_MWh")
    assert_close(human_18yr_sensory_PB, comp["training_and_learning"]["human_18yr"]["raw_sensory_pb_decimal"], 1e-3, "human_18yr_PB")
    assert_close(human_18yr_sensory_PiB, comp["training_and_learning"]["human_18yr"]["raw_sensory_pib_binary"], 1e-3, "human_18yr_PiB")

    # DeepSeek-V3 pretrain vs total check
    ds_pre_hr = 2.664e6
    ds_tot_hr = 2.788e6
    ds_flops = 6.0 * 37e9 * 14.8e12
    ds_pre_chip_GWh = ds_pre_hr * 0.65 / 1e6
    ds_pre_dc_GWh = ds_pre_hr * 1.275 * 1.15 / 1e6
    ds_tot_chip_GWh = ds_tot_hr * 0.65 / 1e6
    ds_tot_dc_GWh = ds_tot_hr * 1.275 * 1.15 / 1e6
    llama_hr = 30.84e6
    llama_chip_GWh = llama_hr * 0.65 / 1e6
    llama_dc_GWh = llama_hr * 1.275 * 1.15 / 1e6
    llama_flops = 3.8e25
    llama_text_TB = 15.6e12 * 4.0 / 1e12
    ds_text_TB = 14.8e12 * 4.0 / 1e12

    assert_close(ds_pre_dc_GWh * 3.6e12 / ds_flops * 1e12, 4.28, 5e-3, "dsv3_pre_pJ_FLOP")
    assert_close(llama_dc_GWh * 3.6e12 / llama_flops * 1e12, 4.284, 5e-3, "llama_pJ_FLOP")

    single_human_18yr = {
        "human_brain_18yr_J": round_sig(human_18yr_J, 4),
        "human_brain_18yr_MWh": round(human_18yr_MWh, 3),
        "human_body_18yr_MWh": round(body_18yr_MWh, 2),
        "human_18yr_ops_band": {"low": round_sig(1e15 * 18 * sec_yr_julian, 3), "mid": round_sig(1e16 * 18 * sec_yr_julian, 3), "high": round_sig(1e17 * 18 * sec_yr_julian, 3)},
        "human_linguistic_tokens_LENA_spoken": [102_562_200, 136_749_600],
        "human_linguistic_tokens_realistic_incl_media": [100_000_000, 500_000_000],
        "human_linguistic_tokens_draft_ceiling": 1_230_746_400,
        "human_raw_sensory_bits": round_sig(human_18yr_sensory_bits, 4),
        "human_raw_sensory_PB_decimal": round(human_18yr_sensory_PB, 2),
        "human_raw_sensory_PiB_binary": round(human_18yr_sensory_PiB, 2),
        "llama_3_1_405b": {
            "flops_reported": llama_flops,
            "gpu_hours": llama_hr,
            "energy_chip_GWh": round(llama_chip_GWh, 2),
            "energy_dc_GWh_pue115": round(llama_dc_GWh, 2),
            "dc_pJ_per_FLOP": round(llama_dc_GWh * 3.6e12 / llama_flops * 1e12, 2),
            "ratio_energy_vs_brain_chip": round(llama_chip_GWh * 1e3 / human_18yr_MWh),
            "ratio_energy_vs_brain_dc": round(llama_dc_GWh * 1e3 / human_18yr_MWh),
            "ratio_energy_vs_body_dc": round(llama_dc_GWh * 1e3 / body_18yr_MWh),
            "tokens_T": 15.6,
            "text_TB_decimal_at_4B_tok": round(llama_text_TB, 1),
            "ratio_tokens_vs_LENA_120M": round(15.6e12 / 120e6),
            "ratio_tokens_vs_realistic_100M_500M": [round(15.6e12 / 500e6), round(15.6e12 / 100e6)],
            "ratio_tokens_vs_draft_1p23B_ceiling": round(15.6e12 / 1_230_746_400),
            "ratio_sensory_human_over_ai_text": round(human_18yr_sensory_bits / (llama_text_TB * 1e12 * 8.0)),
        },
        "deepseek_v3": {
            "flops_6nd_active": round_sig(ds_flops, 4),
            "pretrain_gpu_hours": ds_pre_hr,
            "total_gpu_hours": ds_tot_hr,
            "pretrain_energy_chip_GWh": round(ds_pre_chip_GWh, 2),
            "pretrain_energy_dc_GWh_pue115": round(ds_pre_dc_GWh, 2),
            "pretrain_dc_pJ_per_FLOP_6nd": round(ds_pre_dc_GWh * 3.6e12 / ds_flops * 1e12, 2),
            "total_energy_chip_GWh": round(ds_tot_chip_GWh, 2),
            "total_energy_dc_GWh_pue115": round(ds_tot_dc_GWh, 2),
            "ratio_pretrain_dc_vs_brain": round(ds_pre_dc_GWh * 1e3 / human_18yr_MWh),
            "ratio_total_dc_vs_brain": round(ds_tot_dc_GWh * 1e3 / human_18yr_MWh),
            "ratio_total_dc_vs_body": round(ds_tot_dc_GWh * 1e3 / body_18yr_MWh),
            "ratio_vs_llama31_energy_total": round(llama_dc_GWh / ds_tot_dc_GWh, 2),
            "ratio_vs_llama31_energy_pretrain": round(llama_dc_GWh / ds_pre_dc_GWh, 2),
            "tokens_T": 14.8,
            "text_TB_decimal_at_4B_tok": round(ds_text_TB, 1),
            "ratio_tokens_vs_realistic_100M_500M": [round(14.8e12 / 500e6), round(14.8e12 / 100e6)],
        },
        "llama_4_models_2025": {
            "scout_109B_17B_act_40T_tok": {"h100_hr": 5.0e6, "energy_dc_GWh": round(5.0e6 * 1.275 * 1.15 / 1e6, 2), "flops_6nd": 4.08e24},
            "maverick_400B_17B_act_22T_tok": {"h100_hr": 2.38e6, "energy_dc_GWh": round(2.38e6 * 1.275 * 1.15 / 1e6, 2), "flops_6nd": 2.244e24},
        },
    }

    # EDP check (fixed 1e18 ops)
    edp_verified = []
    N_task = 1e18
    for label, eff_ops, eff_pwr in [
        ("H100 FP8 eff. (MFU 40%, 1.35×)", 1978.9e12 * 0.40, 700 * 1.35),
        ("TPU v7 FP8 eff. (800 W mid est.)", 4614e12 * 0.40, 800 * 1.35),
        ("B200 FP4 eff. (MFU 40%, 1.35×)", 9000e12 * 0.40, 1000 * 1.35),
        ("AMD MI455X FP4 eff. (2,500 W)", 40.3e15 * 0.40, 2500 * 1.35),
        ("Rubin R100 NVFP4 train eff. (2,300 W Max-P)", 35.0e15 * 0.40, 2300 * 1.35),
        ("Rubin R100 NVFP4 train eff. (1,800 W Max-Q)", 35.0e15 * 0.40, 1800 * 1.35),
        ("Rubin R100 NVFP4 inf eff. (2,300 W Max-P)", 50.0e15 * 0.40, 2300 * 1.35),
        ("Human Brain (1e15 OP/s)", 1e15, 20.0),
        ("Human Brain (1e16 OP/s)", 1e16, 20.0),
        ("Human Brain (1e17 OP/s)", 1e17, 20.0),
    ]:
        t = N_task / eff_ops
        E = eff_pwr * t
        edp = E * t
        edp_verified.append({
            "label": label,
            "time_s": round(t, 2),
            "energy_J": round(E, 1),
            "edp_J_s": round_sig(edp, 4),
            "OP2_per_W": round_sig((eff_ops ** 2) / eff_pwr, 4),
        })

    # Assert Rubin 1800W beats Brain 1e15 on EDP!
    rubin_q_edp = next(r["edp_J_s"] for r in edp_verified if "1,800 W" in r["label"])
    brain_low_edp = next(r["edp_J_s"] for r in edp_verified if "1e15" in r["label"])
    brain_mid_edp = next(r["edp_J_s"] for r in edp_verified if "1e16" in r["label"])
    assert rubin_q_edp < brain_low_edp, "Expected Rubin Max-Q to beat Brain 1e15 EDP"
    assert brain_mid_edp < rubin_q_edp, "Expected Brain 1e16 to beat Rubin Max-Q EDP"

    single_human = {
        "compute_tiers": brain_tiers,
        "silicon_equivalence_2026": {
            "low_1e15": equiv_silicon_for_ops(1e15),
            "mid_1e16": equiv_silicon_for_ops(1e16),
            "high_1e17": equiv_silicon_for_ops(1e17),
        },
        "storage_equivalence": single_human_storage_equiv,
        "wiring_and_comms": {
            "white_matter_age20_km": {"female": 149_000, "male": 176_000, "earth_equator_multiples": [round(149_000 / 40_075, 2), round(176_000 / 40_075, 2)]},
            "white_matter_age80_km": {"female": 82_000, "male": 97_200},
            "white_matter_vol_cm3": [500, 600],
            "wiring_density_km_cm3": [248, 320],
            "corpus_callosum_Gbps": 2.0,
            "corpus_callosum_bw_dist_bit_m_s": 2.0e8,
            "nict_2025_bw_dist_bit_m_s": round_sig(1.02e15 * 1.808e6, 4),
            "nict_2025_over_corpus_callosum": round_sig((1.02e15 * 1.808e6) / 2.0e8, 3),
            "synaptic_vesicle_fJ": round(1.64e5 * E_ATP * 1e15, 2),
            "ucie_a_pJ_bit": 0.25,
            "ucie_s_pJ_bit": 0.5,
            "nvlink_5_pJ_bit_range": [4.0, 10.0],
            "cpo_pJ_bit_range": [3.12, 5.62],
            "lpo_pJ_bit_range": [7.5, 10.0],
            "pluggable_1p6T_pJ_bit_range": [15.62, 18.75],
            "photon_1550nm_aJ": round(E_photon_1550 * 1e18, 4),
            "photon_1550nm_x_Landauer_300K": round(E_photon_1550 / E_land_300, 2),
            "pluggable_17pJ_x_1photon": round_sig(17e-12 / E_photon_1550, 3),
            "cpo_6pJ_x_1photon": round_sig(6e-12 / E_photon_1550, 3),
            "synapse_vs_ucie_s_ratio": round(0.5e-12 / (1.64e5 * E_ATP), 1),
            "synapse_vs_pluggable_17pJ_ratio": round(17e-12 / (1.64e5 * E_ATP), 0),
        },
        "output_bandwidth": {
            "raw_sensory_bps": 1e9,
            "conscious_output_bps": 10.0,
            "compression_ratio": 1e8,
            "energy_per_conscious_bit_J": 2.0,
            "speech_reading_tok_s": [3, 5],
            "speech_reading_J_per_tok": [4.0, 6.67],
        },
        "training_18yr_vs_llms": single_human_18yr,
        "edp_fixed_1e18_ops": edp_verified,
    }

    # ================================================================
    # 5. ALL 8.2B HUMANS COMBINED (WITH 8.30B UN WPP MID-2026 SENSITIVITY)
    # ================================================================
    # Global Earth anchors
    elec_gen_2025_TWh = 31_779.0
    elec_gen_2025_TW = elec_gen_2025_TWh / 8760.0       # 3.6277 TW
    elec_dem_2025_TWh = 28_400.0
    elec_dem_2025_TW = elec_dem_2025_TWh / 8760.0       # 3.2420 TW
    primary_ei_2025_EJ = 602.0
    primary_ei_2025_TW_std = primary_ei_2025_EJ * 1e18 / sec_yr_std / 1e12     # 19.089 TW
    primary_ei_2025_TW_julian = primary_ei_2025_EJ * 1e18 / sec_yr_julian / 1e12  # 19.076 TW
    primary_iea_TES_TW = 650.0 * 1e18 / sec_yr_std / 1e12                      # 20.612 TW
    dc_2025_TWh = 485.0
    dc_2025_GW = dc_2025_TWh * 1e3 / 8760.0             # 55.365 GW
    dc_2026_GW_range = [530.0 * 1e3 / 8760.0, 565.0 * 1e3 / 8760.0]  # 60.5–64.5 GW
    toa_sun_TW = 1361.0 * math.pi * (6.371e6 ** 2) / 1e12  # 173,549 TW
    surf_sun_TW = 120_000.0
    solar_W_m2_mid = 7.0
    solar_W_m2_band = [4.9, 12.4]

    # Reference geography (km^2)
    area_refs_km2 = {
        "vatican_city": 0.49,
        "monaco": 2.02,
        "manhattan": 59.1,
        "singapore": 735.0,
        "nyc": 783.8,
        "hong_kong": 1114.0,
        "luxembourg": 2586.0,
        "rhode_island": 4001.0,
        "switzerland": 41_285.0,
        "uk": 242_495.0,
        "california": 423_970.0,
        "france_metro": 551_695.0,
        "sahara_desert": 9_200_000.0,
        "earth_land_excl_antarctica": 135_000_000.0,
    }
    olympic_pool_m3 = 2500.0
    ly_km = 9.4607304725808e12

    def build_humanity_block(pop_B: float) -> dict[str, Any]:
        pop = pop_B * 1e9
        brain_pwr_GW = pop * 20.0 / 1e9
        body_pwr_GW = pop * 100.0 / 1e9

        # Storage: neocortex mid (86.06 TB), Bartol (88.13 TB), whole-brain high (573.75 TB)
        total_neo_mid_ZB = (pop * syn_neo_mid_TB * 1e12) / 1e21
        total_neo_mid_B = pop * syn_neo_mid_TB * 1e12
        total_neo_mid_bits = total_neo_mid_B * 8.0
        total_whole_high_ZB = (pop * syn_whole_high_TB * 1e12) / 1e21

        # Wiring (Marner 2003 age 20 peak 149k–176k km; age-80 82k–97.2k km)
        wm_age20_ly = [round(pop * 149_000 / ly_km, 1), round(pop * 176_000 / ly_km, 1)]
        wm_age80_ly = [round(pop * 82_000 / ly_km, 1), round(pop * 97_200 / ly_km, 1)]

        # Conscious output (10 bps/human)
        out_Gbps = pop * 10.0 / 1e9
        out_1yr_bits = pop * 10.0 * sec_yr_julian
        out_1yr_PB = out_1yr_bits / 8.0 / 1e15
        out_1yr_PiB = out_1yr_bits / 8.0 / (1024.0 ** 5)
        nict_time_s = out_1yr_bits / 1.02e15
        link_1p6T_days = (out_1yr_bits / 1.6e12) / 86400.0

        # 18-yr cumulative energy
        cum_18yr_brain_TWh = pop * human_18yr_MWh / 1e6
        cum_18yr_body_TWh = pop * body_18yr_MWh / 1e6

        # 2026 Oracle for Low / Mid / High OP/s
        oracle_2026 = {}
        for tkey, ops_per_human in [("low_1e15", 1e15), ("mid_1e16", 1e16), ("high_1e17", 1e17)]:
            tot_ops = pop * ops_per_human
            # Compare three representative 2026 rack-scale / GPU platforms:
            # 1) GB200 NVL72 (FP4 dense, MFU=40%, 120 kW × PUE 1.15 = 138 kW DC -> 2.087 TOP/J DC!)
            # 2) B200 SXM GPU (FP4 dense, MFU=40%, 1,000 W × 1.35 = 1,350 W -> 2.667 TOP/J)
            # 3) Vera Rubin NVL72 (NVFP4 train, MFU=40%, 227 kW × PUE 1.15 = 261.05 kW DC -> 3.861 TOP/J DC!)
            tiers_plat = {}
            for pkey, eff_ops_rack, pwr_dc_rack_W, tile_m2, floor_mult in [
                ("gb200_nvl72_fp4_120kw_pue115", 720e15 * 0.40, 120_000.0 * 1.15, 0.6408, 3.5),
                ("b200_sxm_fp4_chip135x", 9.0e15 * 0.40, 1000.0 * 1.35, 0.6408 / 72.0, 3.5),
                ("vera_rubin_nvl72_train_227kw_pue115", 2.52e18 * 0.40, 227_000.0 * 1.15, 0.6408, 3.5),
                ("vera_rubin_nvl72_inf_190kw_pue115", 3.60e18 * 0.40, 190_000.0 * 1.15, 0.6408, 3.5),
            ]:
                units = tot_ops / eff_ops_rack
                pwr_TW = units * pwr_dc_rack_W / 1e12
                tile_km2 = units * tile_m2 / 1e6
                floor_km2 = tile_km2 * floor_mult
                solar_mid_km2 = (pwr_TW * 1e12 / solar_W_m2_mid) / 1e6
                solar_band_km2 = [
                    round_sig((pwr_TW * 1e12 / solar_W_m2_band[1]) / 1e6, 3),
                    round_sig((pwr_TW * 1e12 / solar_W_m2_band[0]) / 1e6, 3),
                ]
                tiers_plat[pkey] = {
                    "units": round_sig(units, 4),
                    "power_TW": round_sig(pwr_TW, 4),
                    "power_GW": round_sig(pwr_TW * 1e3, 4),
                    "x_earth_elec_gen_2025": round_sig(pwr_TW / elec_gen_2025_TW, 3),
                    "x_earth_primary_ei_2025": round_sig(pwr_TW / primary_ei_2025_TW_std, 3),
                    "pct_earth_toa_sunlight": round_sig(100.0 * pwr_TW / toa_sun_TW, 3),
                    "pct_earth_surface_sunlight": round_sig(100.0 * pwr_TW / surf_sun_TW, 3),
                    "rack_tile_km2": round_sig(tile_km2, 4),
                    "dc_floor_km2_3p5x": round_sig(floor_km2, 4),
                    "dc_floor_in_manhattans": round_sig(floor_km2 / area_refs_km2["manhattan"], 3),
                    "rack_tile_in_manhattans": round_sig(tile_km2 / area_refs_km2["manhattan"], 3),
                    "solar_farm_mid_7Wm2_km2": round_sig(solar_mid_km2, 4),
                    "solar_farm_band_km2": solar_band_km2,
                    "solar_farm_pct_sahara": round_sig(100.0 * solar_mid_km2 / area_refs_km2["sahara_desert"], 3),
                }
            oracle_2026[tkey] = {"total_ops_s": tot_ops, "platforms": tiers_plat}

        # Future Bio-Efficient Oracle (50 / 500 / 5,000 TOP/J)
        bio_oracle = {}
        for eff_label, top_j in [("low_50_TOP_J", 50.0), ("mid_500_TOP_J", 500.0), ("high_5000_TOP_J", 5000.0)]:
            row = {}
            for tkey, oph in [("low_1e15", 1e15), ("mid_1e16", 1e16), ("high_1e17", 1e17)]:
                pwr_W = (pop * oph) / (top_j * 1e12)
                pwr_GW = pwr_W / 1e9
                solar_km2 = (pwr_W / solar_W_m2_mid) / 1e6
                row[tkey] = {
                    "power_GW": round_sig(pwr_GW, 4),
                    "power_TW": round_sig(pwr_GW / 1e3, 4),
                    "pct_earth_elec_gen_2025": round_sig(100.0 * (pwr_GW / 1e3) / elec_gen_2025_TW, 3),
                    "x_2025_global_DC_55p4GW": round_sig(pwr_GW / dc_2025_GW, 3),
                    "solar_farm_mid_7Wm2_km2": round_sig(solar_km2, 3),
                }
            bio_oracle[eff_label] = row

        # Landauer-Limit Oracle (300 K & 310.15 K)
        landauer_oracle = {}
        for tkey, oph in [("low_1e15", 1e15), ("mid_1e16", 1e16), ("high_1e17", 1e17)]:
            tot_ops = pop * oph
            landauer_oracle[tkey] = {
                "power_300K_W": round(tot_ops * E_land_300, 2),
                "power_310K_W": round(tot_ops * E_land_310, 2),
                "ratio_vs_bio_164GW_300K": round_sig((brain_pwr_GW * 1e9) / (tot_ops * E_land_300), 3),
            }

        # Humanity storage physicalization (neocortex mid 86.06 TB/person)
        storage_humanity = {
            "total_neocortex_mid_ZB": round(total_neo_mid_ZB, 2),
            "total_neocortex_bartol_ZB": round((pop * syn_neo_bartol_TB * 1e12) / 1e21, 2),
            "total_whole_brain_upper_ZB": round(total_whole_high_ZB, 1),
            "x_idc_installed_storagesphere_13ZB": round(total_neo_mid_ZB / 13.0, 1),
            "x_idc_created_2026_datasphere_274ZB": round(total_neo_mid_ZB / 274.4, 2),
            "hbm3e_b200_180GB_gpus": round_sig(total_neo_mid_B / 180e9, 4),
            "hbm3e_refresh_power_GW_at_1p04e_11_W_b": round_sig(total_neo_mid_bits * 1.04e-11 / 1e9, 3),
            "hbm4_rubin_288GB_gpus": round_sig(total_neo_mid_B / 288e9, 4),
            "ssd_61p44TB_u2_drives": round_sig(total_neo_mid_B / 61.44e12, 4),
            "ssd_61p44TB_olympic_pools": round_sig((total_neo_mid_B / 61.44e12) * (v_u2 / 1e6) / olympic_pool_m3, 3),
            "ssd_122p88TB_u2_drives": round_sig(total_neo_mid_B / 122.88e12, 4),
            "ssd_122p88TB_vol_m3": round_sig((total_neo_mid_B / 122.88e12) * (v_u2 / 1e6), 4),
            "ssd_122p88TB_olympic_pools": round_sig((total_neo_mid_B / 122.88e12) * (v_u2 / 1e6) / olympic_pool_m3, 3),
            "ssd_122p88TB_idle_powered_GW": round_sig((total_neo_mid_B / 122.88e12) * 5.0 / 1e9, 3),
            "ssd_245p76TB_e3l_drives": round_sig(total_neo_mid_B / 245.76e12, 4),
            "ssd_245p76TB_olympic_pools": round_sig((total_neo_mid_B / 245.76e12) * (v_e3l_2t / 1e6) / olympic_pool_m3, 3),
            "bare_bics8_nand_vol_m3": round_sig((total_neo_mid_bits / rho_bics8_qlc) / 1e6, 4),
            "bare_bics8_nand_olympic_pools": round_sig((total_neo_mid_bits / rho_bics8_qlc) / 1e6 / olympic_pool_m3, 3),
            "silica_fused_4p84TB_plates": round_sig(total_neo_mid_B / 4.84e12, 4),
            "silica_fused_olympic_pools": round_sig((total_neo_mid_B / 4.84e12) * (v_silica / 1e6) / olympic_pool_m3, 3),
            "dna_fountain_mass_kg": round_sig((total_neo_mid_B / fountain_B_per_g) / 1e3, 4),
            "dna_fountain_vol_m3": round_sig((total_neo_mid_bits / fountain_bits_per_cm3) / 1e6, 3),
            "dry_ssdna_mass_kg": round_sig((total_neo_mid_B / (ssdna_bits_per_g / 8.0)) / 1e3, 4),
            "dry_ssdna_vol_liters": round_sig((total_neo_mid_bits / ssdna_bits_per_cm3) / 1e3, 3),
        }

        return {
            "population_B": pop_B,
            "bio_brain_power_GW": round(brain_pwr_GW, 1),
            "bio_body_power_GW": round(body_pwr_GW, 1),
            "bio_brain_pct_earth_elec_gen_2025": round(100.0 * (brain_pwr_GW / 1e3) / elec_gen_2025_TW, 2),
            "bio_brain_pct_earth_elec_dem_2025": round(100.0 * (brain_pwr_GW / 1e3) / elec_dem_2025_TW, 2),
            "bio_brain_x_2025_global_DC_55p4GW": round(brain_pwr_GW / dc_2025_GW, 2),
            "bio_brain_x_2026_global_DC_est": [round(brain_pwr_GW / dc_2026_GW_range[1], 2), round(brain_pwr_GW / dc_2026_GW_range[0], 2)],
            "bio_brain_pct_earth_primary_ei_2025": round(100.0 * (brain_pwr_GW / 1e3) / primary_ei_2025_TW_std, 2),
            "bio_brain_pct_earth_toa_sunlight": round_sig(100.0 * (brain_pwr_GW / 1e3) / toa_sun_TW, 3),
            "oracle_2026": oracle_2026,
            "bio_efficient_oracle": bio_oracle,
            "landauer_oracle": landauer_oracle,
            "storage_humanity": storage_humanity,
            "wiring_white_matter_ly_age20": wm_age20_ly,
            "wiring_white_matter_ly_age80": wm_age80_ly,
            "wiring_age20_x_proxima_centauri_4p24ly": [round(wm_age20_ly[0] / 4.244, 1), round(wm_age20_ly[1] / 4.244, 1)],
            "conscious_output_Gbps": round(out_Gbps, 1),
            "conscious_output_1yr_PB_decimal": round(out_1yr_PB, 2),
            "conscious_output_1yr_PiB_binary": round(out_1yr_PiB, 2),
            "conscious_output_1yr_nict_2025_min": round(nict_time_s / 60.0, 2),
            "conscious_output_1yr_1p6T_link_days": round(link_1p6T_days, 2),
            "conscious_output_pct_intl_bw_2259Tbps": round_sig(100.0 * (out_Gbps / 1e3) / 2259.0, 3),
            "cumulative_18yr_brain_TWh": round(cum_18yr_brain_TWh, 0),
            "cumulative_18yr_brain_yr_of_2025_elec_gen": round(cum_18yr_brain_TWh / elec_gen_2025_TWh, 3),
            "cumulative_18yr_body_TWh": round(cum_18yr_body_TWh, 0),
            "cumulative_18yr_body_yr_of_2025_elec_gen": round(cum_18yr_body_TWh / elec_gen_2025_TWh, 2),
        }

    humanity_8p2B = build_humanity_block(8.2)
    humanity_8p3B = build_humanity_block(8.3)

    # Single-human Landauer & Bio-Efficient sensitivity
    single_human_oracles = {
        "bio_efficient_500_TOP_J": {"low_1e15_W": 2.0, "mid_1e16_W": 20.0, "high_1e17_W": 200.0},
        "bio_efficient_50_TOP_J": {"low_1e15_W": 20.0, "mid_1e16_W": 200.0, "high_1e17_W": 2000.0},
        "bio_efficient_5000_TOP_J": {"low_1e15_W": 0.2, "mid_1e16_W": 2.0, "high_1e17_W": 20.0},
        "landauer_300K": {
            "low_1e15_uW": round(1e15 * E_land_300 * 1e6, 2),
            "mid_1e16_uW": round(1e16 * E_land_300 * 1e6, 2),
            "high_1e17_uW": round(1e17 * E_land_300 * 1e6, 2),
        },
        "landauer_310K": {
            "low_1e15_uW": round(1e15 * E_land_310 * 1e6, 2),
            "mid_1e16_uW": round(1e16 * E_land_310 * 1e6, 2),
            "high_1e17_uW": round(1e17 * E_land_310 * 1e6, 2),
        },
    }

    # Verify humanity_8p2B Landauer sanity (10^16 * 8.2e9 * 2.871e-21 = 235,420 W = 235.4 kW!)
    assert_close(humanity_8p2B["landauer_oracle"]["mid_1e16"]["power_300K_W"], 235420.0, 1e-3, "8p2B_landauer_mid")
    assert_close(humanity_8p2B["conscious_output_1yr_nict_2025_min"], 42.28, 2e-3, "8p2B_nict_min")
    assert_close(humanity_8p2B["storage_humanity"]["dna_fountain_mass_kg"], 3282.0, 2e-3, "8p2B_dna_fountain_kg")
    assert_close(humanity_8p2B["storage_humanity"]["dry_ssdna_mass_kg"], 1.547, 2e-3, "8p2B_ssdna_kg")
    assert_close(humanity_8p2B["conscious_output_pct_intl_bw_2259Tbps"], 0.00363, 2e-3, "8p2B_pct_intl_bw")
    assert_close(humanity_8p3B["conscious_output_pct_intl_bw_2259Tbps"], 0.00367, 2e-3, "8p3B_pct_intl_bw")

    # ================================================================
    # 6. TIMELINE MATH (2026 -> 2050+): REALISTIC BANDS + BREAKDOWN FLAGS
    # ================================================================
    # Starting baseline: B200 FP4 real-world (2.667 TOP/J) -> target 500 TOP/J (187.5x) & 5,000 TOP/J (1,875x) & Landauer (1.306e8x)
    base_top_j = 9.0e15 * 0.40 / (1000.0 * 1.35) / 1e12  # 2.6667 TOP/J
    rubin_train_eff_top_j = 35e15 * 0.40 / (2300.0 * 1.35) / 1e12  # 4.5089 TOP/J
    gap_500 = 500.0 / base_top_j          # 187.5x
    gap_5000 = 5000.0 / base_top_j        # 1875x
    gap_land = (land_ops_per_W_300 / 1e12) / base_top_j  # 1.306e8x

    def yrs_to(mult: float, annual_rate: float) -> float:
        return math.log(mult) / math.log(annual_rate)

    timelines = {
        "baseline_2026_b200_fp4_eff_TOP_J": round(base_top_j, 3),
        "baseline_2026_rubin_train_maxp_eff_TOP_J": round(rubin_train_eff_top_j, 3),
        "multiples_from_b200_fp4_eff": {
            "to_brain_1e15_50_TOP_J": round(50.0 / base_top_j, 2),
            "to_brain_1e16_500_TOP_J": round(gap_500, 1),
            "to_brain_1e17_5000_TOP_J": round(gap_5000, 1),
            "to_landauer_300K": round_sig(gap_land, 4),
        },
        "hardware_only_post_dennard": {
            "conservative_1p25x_yr": {
                "yrs_to_500_TOP_J": round(yrs_to(gap_500, 1.25), 1),
                "year_500_TOP_J": round(2026 + yrs_to(gap_500, 1.25), 1),
                "yrs_to_5000_TOP_J": round(yrs_to(gap_5000, 1.25), 1),
                "yrs_to_landauer_smooth_BREAKS": round(yrs_to(gap_land, 1.25), 1),
            },
            "moderate_1p40x_yr": {
                "yrs_to_500_TOP_J": round(yrs_to(gap_500, 1.40), 1),
                "year_500_TOP_J": round(2026 + yrs_to(gap_500, 1.40), 1),
                "yrs_to_5000_TOP_J": round(yrs_to(gap_5000, 1.40), 1),
            },
            "recent_precision_sprint_2p0x_yr_ONE_TIME": {
                "note": "H100 BF16 (0.42) -> B200 FP4 (2.67) = 6.37x in ~2.5 yr (~2.1x/yr), BUT precision halving (FP32->BF16->FP8->FP4->1.58b) is a finite one-time bonus that saturates!",
                "yrs_if_miraculously_sustained_to_500": round(yrs_to(gap_500, 2.0), 1),
            },
        },
        "algorithmic_only_epoch_ai": {
            "halving_months_mid": 8.0,
            "halving_months_95ci": [5.0, 14.0],
            "annual_gain_mid": round(2 ** (12.0 / 8.0), 3),
            "annual_gain_95ci": [round(2 ** (12.0 / 14.0), 3), round(2 ** (12.0 / 5.0), 3)],
            "ten_yr_mult_mid": 32_768,
            "ten_yr_mult_95ci": [round(2 ** (120.0 / 14.0), 1), 16_777_216],
            "yrs_to_187p5x_eff_compute_mid": round(yrs_to(gap_500, 2 ** (12.0 / 8.0)), 1),
            "yrs_to_187p5x_95ci": [round(yrs_to(gap_500, 2 ** (12.0 / 5.0)), 1), round(yrs_to(gap_500, 2 ** (12.0 / 14.0)), 1)],
            "breakdown_warning": "Smooth extrapolation BREAKS DOWN because (1) algorithmic efficiency reduces ops-needed-for-task rather than Joules-per-transistor-toggle, (2) gains conflate data quality/curation (data wall!), (3) Gundlach et al. (2025, arXiv:2511.21622) show scale-dependence, and (4) post-2024 reasoning models trade pre-training FLOPs for RL & test-time inference tokens.",
        },
        "stacked_hw_plus_algo_effective_capability_per_W": {
            "conservative_1p20_x_1p81": {
                "annual_mult": round(1.20 * (2 ** (12.0 / 14.0)), 2),
                "yrs_to_187p5x": round(yrs_to(gap_500, 1.20 * (2 ** (12.0 / 14.0))), 1),
                "yrs_to_10000x": round(yrs_to(10_000, 1.20 * (2 ** (12.0 / 14.0))), 1),
            },
            "mid_1p30_x_2p83": {
                "annual_mult": round(1.30 * (2 ** (12.0 / 8.0)), 2),
                "yrs_to_187p5x": round(yrs_to(gap_500, 1.30 * (2 ** (12.0 / 8.0))), 1),
                "yrs_to_10000x": round(yrs_to(10_000, 1.30 * (2 ** (12.0 / 8.0))), 1),
            },
            "optimistic_1p40_x_5p28": {
                "annual_mult": round(1.40 * (2 ** (12.0 / 5.0)), 2),
                "yrs_to_187p5x": round(yrs_to(gap_500, 1.40 * (2 ** (12.0 / 5.0))), 1),
                "yrs_to_10000x": round(yrs_to(10_000, 1.40 * (2 ** (12.0 / 5.0))), 1),
            },
            "caveat": "Applies to task-level capability per watt, NOT raw transistor fJ/op; real deployments lag lab records by 5–15 years.",
        },
        "engineering_lag_paradigm_windows": [
            {"paradigm": "FP4 / Ternary BitNet b1.58 + HBM4 + Rack Liquid", "lab_to_prod_lag_yr": "1–3", "deployment_window": "2026–2029", "realistic_ceiling_TOP_J": "5–20 (sys)"},
            {"paradigm": "CPO / Optical Interposers (<1 pJ/bit)", "lab_to_prod_lag_yr": "3–8", "deployment_window": "2026–2038", "realistic_ceiling": "0.5–1 pJ/bit chiplet shoreline (~10^6× above 1 photon/bit)"},
            {"paradigm": "Project Silica & Borosilicate Cold Glass", "lab_to_prod_lag_yr": "3–7", "deployment_window": "2028–2035", "realistic_ceiling": "10,000+ yr WORM, 8.85–10.1 nJ/bit optical write"},
            {"paradigm": "Wafer-Scale / Monolithic 3D / Digital SRAM CIM", "lab_to_prod_lag_yr": "4–10", "deployment_window": "2028–2036", "realistic_ceiling_TOP_J": "20–100 (chip)"},
            {"paradigm": "Analog In-Memory Computing (RRAM / PCM)", "lab_to_prod_lag_yr": "6–12", "deployment_window": "2030–2042", "realistic_ceiling_TOP_J": "60–150 macro / ~15–60 full chip (ADC/DAC overhead)"},
            {"paradigm": "Enzymatic DNA Synthesis Archive (TdT + CMOS)", "lab_to_prod_lag_yr": "5–15", "deployment_window": "2030–2045", "realistic_ceiling": "$1–10/GB target, 10^3–10^4× SSD density"},
            {"paradigm": "Photonic Tensor Cores (MZI / Microring)", "lab_to_prod_lag_yr": "8–15", "deployment_window": "2032–2045", "realistic_ceiling_TOP_J": "100–1,000 optical core (excl. DAC/ADC & laser WPE)"},
            {"paradigm": "Thermodynamic / Probabilistic (TSU, narrow workloads)", "lab_to_prod_lag_yr": "3–10", "deployment_window": "2027–2040", "realistic_ceiling": "sampling/diffusion specialty, not general GEMM"},
            {"paradigm": "Reversible / Adiabatic CMOS", "lab_to_prod_lag_yr": "12–25+", "deployment_window": "2035–2055+", "realistic_ceiling_TOP_J": "500–10,000+ (only path past Landauer)"},
            {"paradigm": "Superconducting RSFQ / AQFP (4 K)", "lab_to_prod_lag_yr": "10–25+", "deployment_window": "2035–2055+", "realistic_ceiling_TOP_J": "10,000 chip -> 10–33 wall-plug (300–1,000× Carnot penalty!)"},
        ],
    }

    # ================================================================
    # 7. MISSING FRONTIERS & AUDIT RECONCILIATION LEDGER
    # ================================================================
    discrepancies_caught_and_fixed = [
        {"id": "FIX-01", "source": "verify_calcs.py L59-60", "severity": "critical", "summary": "TPU v7 Ironwood FLOPs doubled (4,614 BF16 / 9,228 FP8 vs official 2,307 BF16 / 4,614 FP8); fixed + Superpod ~10 MW / 9,216 chips anchor added."},
        {"id": "FIX-02", "source": "draft .md L131,137", "severity": "critical", "summary": "Human 18-yr linguistic tokens overstated 5–10× (1.2B = 144k words/day nonstop); corrected to 103M–137M LENA spoken / 100M–500M w/ reading & media -> LLMs use 30,000×–150,000× more tokens."},
        {"id": "FIX-03", "source": "verify_calcs.py L68", "severity": "critical", "summary": "Intel Hala Point '39 Petaops' (15 TOPS/W × 2,600 W) does not exist; peak is 20 POp/s @ 2,600 W max, >15 TOPS/W DNN at lower draw."},
        {"id": "FIX-04", "source": "draft .md L207 & script L182", "severity": "critical", "summary": "Cell nucleus DNA gravimetric density (2.3e21 bits/g) exceeded dry dsDNA physical ceiling (1.853e21 bits/g = 231.6 EB/g); corrected + diploid mass = 6.91 pg."},
        {"id": "FIX-05", "source": "verify_calcs.py L191-192", "severity": "critical", "summary": "Archival FoM script computed e_10yr and never used it, mixing 1 s / 10 yr / 80 yr / 100 yr / 10,000 yr lifetimes under a '10-yr eval' header; replaced with consistent 10-yr and 1,000-yr windows."},
        {"id": "FIX-06", "source": "compute_verified.json L1985 (pre-fix)", "severity": "moderate", "summary": "Verifier caught Epoch AI 10-yr 95% CI typo ('141×' instead of 2^(120/14) = 380.4×); fixed in source JSON + master."},
        {"id": "FIX-07", "source": "draft .md L83,90,122", "severity": "moderate", "summary": "Rubin R100 NVFP4 train is 35 PF dense (2× FP8 17.5 PF), NOT 25 PF; Vera Rubin NVL72 rack spans 187–230 kW (~1,800–2,300 W/GPU)."},
        {"id": "FIX-08", "source": "draft .md L125", "severity": "moderate", "summary": "100k B200 cluster in GB200 NVL72 racks (120–132 kW/72 GPUs) draws 166.7–183.3 MW IT / 191.7–210.8 MW DC @ PUE 1.15 (9.6M–10.5M brains, vs draft 172.5 MW / 8.6M)."},
        {"id": "FIX-09", "source": "draft .md L132,136 + compute_verified (pre-fix)", "severity": "moderate", "summary": "DeepSeek-V3 pre-train (2.664M H800-hr -> 1.73 GWh chip / 3.91 GWh DC = 4.28 pJ/FLOP, exact match to Llama 3.1!) separated from total incl. ctx/post (2.788M hr -> 4.09 GWh DC); pure 6·N_act·D MFU = 17.3% SXM FP8 (~20–23% w/ attn+MTP)."},
        {"id": "FIX-10", "source": "draft .md L84,145,318", "severity": "moderate", "summary": "Cerebras WSE-3 125 PF is sparse (dense ~62.5 PF, 2.72 TOP/J); multi-GPU b=1 405B floor @ 60% TP eff = ~228 J/tok BF16 / ~114 J/tok FP8; ISSCC 2024–26 multibit analog CIM macros = 60–150+ TOPS/W (not 100–500)."},
        {"id": "FIX-11", "source": "verify_calcs.py L174", "severity": "moderate", "summary": "SRAM static leakage script had 1e-9 W/bit vs table 1e-10 W/bit (0.8–1 mW/MB); fixed + N2 GAA added."},
        {"id": "FIX-12", "source": "draft .md L201,203,204,277", "severity": "moderate", "summary": "BiCS8 2Tb QLC ~22.9 Gb/mm² -> ~4.58e14 b/cm³ (beats neocortex synapses ~930–1,040×, whole-brain upper ~140×!); HDD write split (3.94 nJ/b seq vs 3.24 µJ/b rand 4KB); Silica Nature Feb 2026 split fused (4.84 TB, 10.1 nJ/b) vs borosilicate (2.02 TB, 8.85 nJ/b); NYC–London hollow-core GC 5,570 km = 27.3->18.6 ms (draft 24.5->16.7 used 5,000 km)."},
        {"id": "FIX-13", "source": "storage_net_verified (pre-fix)", "severity": "minor", "summary": "Aligned DNA Fountain multiples (626,124× vs 61.44 TB, 313,062× vs 122.88 TB), clarified $30/Gb commercial vs reagent-only sequencing, aligned neocortex vs whole-brain synapse upper bound (573.75 TB), and separated 8,760 h vs 365.25 d TW basis on EI 602 EJ."},
        {"id": "FIX-14", "source": "Biosphere DNA / Bremermann", "severity": "trap-prevented", "summary": "Biosphere DNA mass = 5.72e10 metric tons (57 BILLION, not million!). Both Bremermann conventions documented (c²/h = 1.356e50 vs c²/(h ln 2) = 1.957e50 b/s/kg)."},
    ]

    plain_english_analogies = {
        "single_human_landauer_vs_b200": "If a single brain at 10¹⁶ OP/s hit Landauer's absolute physics floor (28.7 µW), one AAA alkaline battery (~1.5 Wh) could power it continuously for nearly 6 years (5.96 yr)!",
        "humanity_landauer_235kW": "All 8.2 billion human brains combined (164 GW today — ~3× every data center on Earth) running at the 300 K Landauer floor would take just 235.4 kW — virtually the exact power draw of ONE single Vera Rubin NVL72 rack (227 kW Max-P) today!",
        "humanity_dna_fountain_3p3t": "All 8.2 billion people's neocortical synaptic memories (~706 ZB, 54× all persistent digital storage ever installed) packed into DNA Fountain molecules would weigh 3.28 metric tons — about the weight of one pickup truck — fitting in 1.93 m³ (a small hot tub).",
        "humanity_dry_ssdna_1p55kg": "At the theoretical dry ssDNA limit (456 EB/g), all of humanity's neocortical weights fit in 1.55 kg (~0.91 L) — literally less than a single 1-liter Nalgene water bottle.",
        "humanity_1yr_conscious_in_nict_fiber": "Every conscious bit generated by all 8.2 billion humans for an ENTIRE YEAR (~323.5 PB at 10 bits/s each) travels through ONE hair-thin 0.125 mm NICT 2025 19-core optical fiber in 42.3 minutes — less time than a sitcom binge.",
        "humanity_130ly_wiring": "Unspooling the myelinated white-matter wiring of 8.2 billion young-adult brains end-to-end stretches 129–153 light-years (~30× the distance to Proxima Centauri, our nearest star beyond the Sun).",
        "evolutionary_convergence_30_45x": "One ATP molecule (83 zJ, ~28× Landauer at 37 °C) and one 1550 nm telecom photon (128 zJ, ~45× Landauer at 27 °C) converged independently on the exact same room-temperature stability threshold above thermal noise!",
        "b200_vs_brain_heat_flux": "A single B200 die packs ~79× more ops/s per cm³ than brain tissue (mid 10¹⁶), but dumps ~4,375× more heat per cm³ (62.5 W/cm³ vs 0.014 W/cm³) — that's why GPUs boil without liquid cooling while your skull gets by on blood flow.",
        "cryo_carnot_reality_check": "A superconducting 4 K chip hits 10,000 TOPS/W on-chip — 20× ahead of your brain — until the 300–1,000× refrigerator wall-plug penalty pulls it down to 10–33 TOPS/W, losing badly to an ordinary brain at room temperature.",
    }

    # Verify the AAA battery analogy math! (1.5 Wh = 5400 J; 5400 / 28.71e-6 / 31557600 = 5.96 yr)
    assert_close((1.5 * 3600.0) / (1e16 * E_land_300) / sec_yr_julian, 5.96, 5e-3, "aaa_battery_analogy")
    # Verify B200 vs brain heat flux & compute density analogies
    assert_close(62.5 / (20.0 / 1400.0), 4375.0, 1e-3, "b200_heat_flux_ratio")
    assert_close((9e15 / 16.0) / (1e16 / 1400.0), 78.75, 1e-3, "b200_compute_density_ratio")

    # ================================================================
    # 8. ASSEMBLE & WRITE verified_master.json
    # ================================================================
    master = {
        "metadata": {
            "schema_version": "1.0.0",
            "title": "Silicon vs. Biology vs. Physics — Verified Master Quantitative Dataset (Late 2026)",
            "generated_by": "verifier (master_verify.py)",
            "baseline_date": "2026-12",
            "population_baseline_note": "Primary humanity scaling uses 8.2B (prompt baseline, ~2025); UN WPP 2024 mid-2026 is 8.30B (+1.22%) and included in full sensitivity block.",
            "source_files_read_only": [
                str(COMPUTE_PATH),
                str(STORAGE_NET_PATH),
            ],
            "assertions_passed": True,
            "confidence_legend": sn["metadata"]["confidence_tags_legend"],
        },
        "physical_constants_and_limits": {
            "kB_J_K": kB,
            "h_J_s": h,
            "hbar_J_s": hbar,
            "c_m_s": c,
            "NA_mol": NA,
            "T_room_K": T_room,
            "T_body_K": T_body,
            "Landauer_300K_J_bit": E_land_300,
            "Landauer_300K_zJ": round(E_land_300 * 1e21, 3),
            "Landauer_300K_ops_s_W": land_ops_per_W_300,
            "Landauer_310K_J_bit": E_land_310,
            "Landauer_310K_zJ": round(E_land_310 * 1e21, 3),
            "Landauer_310K_ops_s_20W": round_sig(20.0 / E_land_310, 4),
            "ATP_50kJ_mol_J": E_ATP,
            "ATP_zJ": round(E_ATP * 1e21, 2),
            "ATP_x_Landauer_310K": round(E_ATP / E_land_310, 2),
            "photon_1550nm_J": E_photon_1550,
            "photon_1550nm_aJ": round(E_photon_1550 * 1e18, 4),
            "photon_1550nm_x_Landauer_300K": round(E_photon_1550 / E_land_300, 2),
            "photon_1p6Tbps_1ph_bit_uW": round(1.6e12 * E_photon_1550 * 1e6, 4),
            "bremermann_classic_c2_h_bits_s_kg": round_sig(brem_classic, 4),
            "bremermann_shannon_c2_h_ln2_bits_s_kg": round_sig(brem_shannon, 4),
            "bremermann_1p4kg_classic_bits_s": round_sig(brem_classic * 1.4, 4),
            "bremermann_1p4kg_shannon_bits_s": round_sig(brem_shannon * 1.4, 4),
            "margolus_levitin_ops_s_J": round_sig(ml_per_J, 4),
            "margolus_levitin_20J_ops_s": round_sig(ml_per_J * 20.0, 4),
            "bekenstein_1p4kg_7cm_bits": round_sig(bekenstein_brain, 4),
            "quantum_comms_theorems": sn["physics_and_quantum_limits"]["quantum_comms_theorems"],
        },
        "global_civilization_anchors": {
            "world_pop_un_wpp_2024": sn["global_civilization_and_earth_anchors"]["world_population_2026"],
            "electricity_2025_gen_TWh_Ember": elec_gen_2025_TWh,
            "electricity_2025_gen_TW_avg": round(elec_gen_2025_TW, 3),
            "electricity_2025_dem_TWh_IEA": elec_dem_2025_TWh,
            "electricity_2025_dem_TW_avg": round(elec_dem_2025_TW, 3),
            "electricity_2026_proj_dem_TWh_IEA": [29300, 30700],
            "primary_energy_EI_2025_EJ_approx": primary_ei_2025_EJ,
            "primary_energy_EI_2025_TW_8760h": round(primary_ei_2025_TW_std, 2),
            "primary_energy_EI_2025_TW_julian": round(primary_ei_2025_TW_julian, 3),
            "primary_energy_IEA_TES_EJ": 650,
            "primary_energy_IEA_TES_TW": round(primary_iea_TES_TW, 2),
            "data_centers_IEA": {
                "2024_TWh": 415, "2024_avg_GW": 47.4, "2024_share_pct": 1.5,
                "2025_TWh": 485, "2025_avg_GW": round(dc_2025_GW, 1),
                "2026_est_TWh": [530, 565], "2026_est_avg_GW": [round(dc_2026_GW_range[0], 1), round(dc_2026_GW_range[1], 1)],
                "2026_nameplate_GW_note": "~132 GW peak/provisioned capacity (~2× avg continuous draw)",
                "2030_base_TWh": 945, "2030_base_avg_GW": 107.9,
            },
            "macro_100k_b200_cluster": {
                "gb200_nvl72_120_132kw_it_MW": [round(b200_100k_120kw_it_MW, 1), round(b200_100k_132kw_it_MW, 1)],
                "dc_MW_pue115": [round(b200_100k_120kw_it_MW * 1.15, 1), round(b200_100k_132kw_it_MW * 1.15, 1)],
                "human_brains_equiv_M": [round(b200_100k_120kw_it_MW * 1.15 * 1e6 / 20.0 / 1e6, 2), round(b200_100k_132kw_it_MW * 1.15 * 1e6 / 20.0 / 1e6, 2)],
            },
            "earth_sunlight_and_solar": {
                "toa_sunlight_TW": round(toa_sun_TW, 0),
                "surface_sunlight_TW": surf_sun_TW,
                "utility_solar_nameplate_W_m2": [24.7, 49.4],
                "utility_solar_cf_avg_W_m2": {"low": 4.9, "mid": 7.0, "high": 12.4},
            },
            "earth_biosphere_dna_landenmark_2015": {
                "total_bp": 5.3e37,
                "total_ZB": round_sig(bio_ZB, 4),
                "mass_metric_tonnes_dsdna": round_sig(bio_tonnes, 3),
                "mass_warning": "57 BILLION metric tons (NOT million!)",
            },
            "idc_datasphere_vs_storagesphere": sn["global_civilization_and_earth_anchors"]["idc_global_datasphere_and_storagesphere"],
            "internet_bandwidth_and_traffic": sn["global_civilization_and_earth_anchors"]["global_internet_bandwidth_and_traffic"],
            "reference_areas_km2": area_refs_km2,
            "olympic_pool_m3": olympic_pool_m3,
            "light_year_km": ly_km,
        },
        "chip_compute_matrix_2026": chip_matrix,
        "inference_and_agentic_efficiency": comp["inference_j_per_token"],
        "storage_comparison_matrix": storage_table,
        "dna_replication_atp_regimes": sn["biological_storage"]["in_vivo_dna_replication_energetics"],
        "networking_and_interconnects": sn["networking_and_interconnects"],
        "single_human_vs_2026": single_human,
        "single_human_oracles": single_human_oracles,
        "all_humanity_combined_8p2B": humanity_8p2B,
        "all_humanity_combined_8p3B_un_wpp_2026": humanity_8p3B,
        "timelines_2026_2050": timelines,
        "missing_frontiers_verified": {
            "new_chips_and_models_2025_2026": {
                "amd_mi455x_helios": "432 GB HBM4, 23.3 TB/s, 40.3 PF MXFP4, 2,500 W TBP; Helios 72-GPU rack 248–256 kW",
                "nvidia_groq3_lpx": "Dec 2025 ~$20B non-exclusive IP license; Aug 2026 prod; 500 MB SRAM/chip, 1,200 TF FP8, 256 LPUs/rack",
                "etched_sohu": "Hardwired Transformer ASIC (vendor claim >500k tok/s Llama 70B/8-chip — NO independent MLPerf/ML.ENERGY verification)",
                "frontier_models": comp["training_and_learning"]["newer_2025_2026_models"],
                "bitnet_b158_2b4t": comp["algorithmic_and_software_efficiency"]["bitnet_b158_2b4t_2025"],
            },
            "new_storage_2025_2026": {
                "solidigm_122TB_u2": "D5-P5336 122.88 TB U.2 (9.34e12 b/cm³)",
                "kioxia_245TB_e3l": "LC9 245.76 TB E3.L 2T (1.08e13 b/cm³)",
                "seagate_mozaic4_40TB": "40 TB+ HAMR 3.5-inch (8.19e11 b/cm³)",
                "hbm4_jesd270_4": "Apr 2025 JEDEC standard: 2,048-bit, 36/48/64 GB, 2.0–3.3 TB/s/stack",
                "project_silica_nature_2026": "Feb 2026 Nature (10.1038/s41586-025-10042-w): 4.84 TB fused silica (10.1 nJ/b) + 2.02 TB borosilicate (8.85 nJ/b), >10,000 yr",
                "enzymatic_dna_2026": sn["biological_storage"]["synthetic_dna_writing_and_reading_2025_2026"]["enzymatic_dna_synthesis_2025_2026"],
            },
            "new_networking_2025_2026": {
                "nvlink_6": "3.6 TB/s/GPU, 259.2 TB/s (2.074 Pbps) rack agg bidir on VR200 NVL72",
                "lpo_and_cpo": "1.6T LPO (7.5–10 pJ/bit); NVIDIA Quantum-X/Spectrum-X Photonics CPO (~3.1–5.6 pJ/bit); TSMC COUPE 3.2 -> 6.4 -> 51.2 Tbps",
                "hollow_core_fiber": "Azure DNANF 0.091 dB/km, 0.997c, 15,000 km deployed; NYC–London GC 5,570 km: 27.3 -> 18.6 ms one-way",
            },
            "biological_mechanisms_beyond_dna": sn["biological_storage"]["other_biological_storage"],
            "compute_frontiers_incl_thermodynamic_photonic_cryo": comp["frontiers_2026_2050"],
        },
        "plain_english_analogies": plain_english_analogies,
        "audit_discrepancies_caught_and_fixed": discrepancies_caught_and_fixed,
        "open_uncertainties": [
            "Rubin R100 standalone TDP (1,800–2,300 W OEM range) & 50 PF NVFP4 inference sparsity footnote (50/35 = 1.43×).",
            "Google TPU v7 Ironwood standalone chip TDP (600–960 W inferred; Superpod ceiling 1,085 W/chip).",
            "Closed 2025/2026 frontier model FLOPs (GPT-4.5/5, Grok 3/4, Gemini 2.5/3, Claude 4).",
            "Whole-brain human synapse count (1.5e14 neocortex vs 1e14–1e15 incl. cerebellum) & Carlsmith (2020) FLOP/s band (10^13–10^17).",
            "Exact BiCS8 2Tb QLC die mm² & absolute NAND pJ/bit program energy.",
            "NICT 2023/2025 fiber EDFA/DSP wall-plug system power (50–200 pJ/bit est.) & Project Silica full laser wall-plug overhead.",
            "Chemical phosphoramidite DNA synthesis J/bit (0.1–10 mJ/bit hardware est.) & rejection of unverified '$0.05/MB' claim.",
            "Cell nucleus diameter (6–10 µm -> 2.4e19–1.13e20 bits/cm³) & population-average white matter (age 20 vs age 80).",
            "No independent MLPerf/ML.ENERGY benchmarks yet for Etched Sohu or thermodynamic ASICs (Extropic Z1, Normal CN101).",
        ],
    }

    with OUT_PATH.open("w", encoding="utf-8") as f:
        json.dump(master, f, indent=2, ensure_ascii=False)

    # Print crisp verification summary
    print(f"ALL ASSERTIONS PASSED! Wrote {OUT_PATH} ({OUT_PATH.stat().st_size:,} bytes)")
    print("\n--- KEY VERIFIED NUMBERS ---")
    print(f"Single human (1e16 OP/s @ 20W): 500 TOP/J, 2.0 fJ/op, {brain_tiers['mid']['x_Landauer_300K']:.2e}× Landauer@300K")
    print(f"B200 FP4 real-world (MFU 40%, 1.35×): {base_top_j:.3f} TOP/J ({1000*1.35/(9e15*0.4)*1e15:.1f} fJ/op) -> {500/base_top_j:.1f}× behind 1e16 brain")
    print(f"1 human (1e16) in B200 FP4 eff: {single_human['silicon_equivalence_2026']['mid_1e16']['b200_fp4_sys']['units_exact']} GPUs, {single_human['silicon_equivalence_2026']['mid_1e16']['b200_fp4_sys']['power_W']} W")
    print(f"1 human (1e16) in GB200 NVL72 (120 kW×1.15): {single_human['silicon_equivalence_2026']['mid_1e16']['gb200_nvl72_fp4_rack']['units_exact']:.4f} racks, {single_human['silicon_equivalence_2026']['mid_1e16']['gb200_nvl72_fp4_rack']['power_W']} W")
    print(f"1 human (1e16) in Vera Rubin NVL72 train (227 kW×1.15): {single_human['silicon_equivalence_2026']['mid_1e16']['vera_rubin_nvl72_train_rack']['units_exact']:.5f} racks, {single_human['silicon_equivalence_2026']['mid_1e16']['vera_rubin_nvl72_train_rack']['power_W']} W")
    print(f"1 human storage (neocortex 86.1 TB): {single_human_storage_equiv['for_86p1_TB']['dna_fountain_mg']:.3f} mg DNA Fountain | {single_human_storage_equiv['for_86p1_TB']['dry_ssdna_ng']:.1f} ng ssDNA | {single_human_storage_equiv['for_86p1_TB']['bare_bics8_nand_cm3']:.2f} cm3 BiCS8 | {single_human_storage_equiv['for_86p1_TB']['u2_122TB_ssds']:.2f}× 122TB SSD")
    print(f"8.2B humans combined brain power: {humanity_8p2B['bio_brain_power_GW']} GW ({humanity_8p2B['bio_brain_pct_earth_elec_gen_2025']}% Earth 2025 elec gen, {humanity_8p2B['bio_brain_x_2025_global_DC_55p4GW']}× 2025 global DCs)")
    o_mid_gb = humanity_8p2B["oracle_2026"]["mid_1e16"]["platforms"]["gb200_nvl72_fp4_120kw_pue115"]
    o_mid_vr = humanity_8p2B["oracle_2026"]["mid_1e16"]["platforms"]["vera_rubin_nvl72_train_227kw_pue115"]
    print(f"8.2B Oracle (1e16) GB200 NVL72: {o_mid_gb['power_TW']} TW ({o_mid_gb['x_earth_elec_gen_2025']}× Earth elec, {o_mid_gb['x_earth_primary_ei_2025']}× primary, {o_mid_gb['pct_earth_toa_sunlight']}% TOA sun), {o_mid_gb['dc_floor_km2_3p5x']} km² DC floor ({o_mid_gb['dc_floor_in_manhattans']}× Manhattan)")
    print(f"8.2B Oracle (1e16) Vera Rubin NVL72 train: {o_mid_vr['power_TW']} TW ({o_mid_vr['x_earth_elec_gen_2025']}× Earth elec, {o_mid_vr['x_earth_primary_ei_2025']}× primary), {o_mid_vr['dc_floor_km2_3p5x']} km² DC floor ({o_mid_vr['dc_floor_in_manhattans']}× Manhattan)")
    print(f"8.2B Bio-Eff Oracle (500 TOP/J, 1e16): {humanity_8p2B['bio_efficient_oracle']['mid_500_TOP_J']['mid_1e16']['power_GW']} GW | Solar @ 7W/m²: {humanity_8p2B['bio_efficient_oracle']['mid_500_TOP_J']['mid_1e16']['solar_farm_mid_7Wm2_km2']} km²")
    print(f"8.2B Landauer 300K Oracle: low={humanity_8p2B['landauer_oracle']['low_1e15']['power_300K_W']} W | mid={humanity_8p2B['landauer_oracle']['mid_1e16']['power_300K_W']} W | high={humanity_8p2B['landauer_oracle']['high_1e17']['power_300K_W']} W")
    sh = humanity_8p2B["storage_humanity"]
    print(f"8.2B Storage ({sh['total_neocortex_mid_ZB']} ZB = {sh['x_idc_installed_storagesphere_13ZB']}× installed 13 ZB): {sh['ssd_122p88TB_olympic_pools']} pools 122TB SSD | {sh['bare_bics8_nand_olympic_pools']} pools BiCS8 | {sh['dna_fountain_mass_kg']} kg DNA Fountain ({sh['dna_fountain_vol_m3']} m³) | {sh['dry_ssdna_mass_kg']} kg ssDNA ({sh['dry_ssdna_vol_liters']} L)")
    print(f"8.2B Wiring (age 20): {humanity_8p2B['wiring_white_matter_ly_age20']} ly (8.3B: {humanity_8p3B['wiring_white_matter_ly_age20']} ly) | age 80: {humanity_8p2B['wiring_white_matter_ly_age80']} ly")
    print(f"8.2B Conscious output (1 yr): {humanity_8p2B['conscious_output_1yr_PB_decimal']} PB -> {humanity_8p2B['conscious_output_1yr_nict_2025_min']} min in 1 NICT 2025 fiber")
    print(f"8.2B 18-yr energy: brain={humanity_8p2B['cumulative_18yr_brain_TWh']:,.0f} TWh ({humanity_8p2B['cumulative_18yr_brain_yr_of_2025_elec_gen']} yr Earth elec), body={humanity_8p2B['cumulative_18yr_body_TWh']:,.0f} TWh")
    print(f"Timeline HW-only (1.25–1.40×/yr) to 500 TOP/J: {timelines['hardware_only_post_dennard']['moderate_1p40x_yr']['yrs_to_500_TOP_J']}–{timelines['hardware_only_post_dennard']['conservative_1p25x_yr']['yrs_to_500_TOP_J']} yr")
    print(f"Timeline Stacked (mid 3.68×/yr) to 187.5×: {timelines['stacked_hw_plus_algo_effective_capability_per_W']['mid_1p30_x_2p83']['yrs_to_187p5x']} yr (95% CI range: {timelines['stacked_hw_plus_algo_effective_capability_per_W']['optimistic_1p40_x_5p28']['yrs_to_187p5x']}–{timelines['stacked_hw_plus_algo_effective_capability_per_W']['conservative_1p20_x_1p81']['yrs_to_187p5x']} yr)")


if __name__ == "__main__":
    main()
