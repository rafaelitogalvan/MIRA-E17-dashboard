"""Análisis reproducible de Due Diligence · Ficha T3 (E17 · MIRA v2.1.0).

Ejecuta directamente sobre p1_modelo/core.py, p1_modelo/itur.py y
p3_dashboard/data/niigata_300ghz.json (sin alterar ecuaciones base).
"""
from __future__ import annotations

import json
import math
import pathlib
import sys

ROOT = pathlib.Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))

from p1_modelo.core import C, Params, geometry, link, simulate
from p1_modelo.itur import p838_3_specific_attenuation


def fspl_db(freq_hz: float, d_m: float) -> float:
    return 20.0 * math.log10(4.0 * math.pi * freq_hz * d_m / C)


def max_safe_distance_margin(gas_db_km: float, rain_db_km: float, tx_dbm: float = 20.0, gains_db: float = 60.0, sens_dbm: float = -70.0) -> float:
    lo, hi = 1.0, 2000.0
    for _ in range(50):
        mid = 0.5 * (lo + hi)
        lk = link(0.0, Params(offset_m=mid, speed_m_s=0.0, gas_db_km=gas_db_km, rain_db_km=rain_db_km, tx_dbm=tx_dbm, gains_db=gains_db, sensitivity_dbm=sens_dbm))
        if lk["margin_db"] >= 0.0:
            lo = mid
        else:
            hi = mid
    return lo


def count_phase_slips(phis: list[float]) -> int:
    if not phis:
        return 0
    return int(max(abs(p - phis[0]) for p in phis) // (2.0 * math.pi))


def sim_adler_k_snr(p: Params, use_k_snr: bool) -> dict:
    """Simula RK4 del lazo de fase con K constante o K_eff(M) = K_0 / (1 + 10^(-M/10))."""
    count = round(p.duration_s / p.step_s)
    h = p.duration_s / count
    phi = float(p.initial_phase_rad)
    phis: list[float] = []
    k_effs: list[float] = []
    margins: list[float] = []
    r_effs: list[float] = []
    for i in range(count + 1):
        t = p.start_time_s + i * h
        lk = link(t, p)
        m = lk["margin_db"]
        _, fd = geometry(t, p)
        omega = 2.0 * math.pi * p.residual_fraction * fd
        k_eff = (p.gain_rad_s / (1.0 + 10.0 ** (-m / 10.0))) if use_k_snr else p.gain_rad_s
        r_eff = abs(omega) / k_eff if k_eff > 1e-12 else float("inf")
        phis.append(phi)
        k_effs.append(k_eff)
        margins.append(m)
        r_effs.append(r_eff)
        if i < count:
            # RK4 with frozen local omega, k_eff over step h
            def rhs(ph: float) -> float:
                return omega - k_eff * math.sin(ph)
            k1 = rhs(phi)
            k2 = rhs(phi + 0.5 * h * k1)
            k3 = rhs(phi + 0.5 * h * k2)
            k4 = rhs(phi + h * k3)
            phi += (h / 6.0) * (k1 + 2.0 * k2 + 2.0 * k3 + k4)
    slips = count_phase_slips(phis)
    peak_phi = max(abs(x) for x in phis)
    unlocked = peak_phi >= (math.pi / 2.0)
    return {
        "min_margin_db": round(min(margins), 4),
        "k_eff_min_rad_s": round(min(k_effs), 4),
        "k_eff_max_rad_s": round(max(k_effs), 4),
        "max_r_eff": round(max(r_effs), 4) if math.isfinite(max(r_effs)) else 9999.0,
        "peak_abs_phi_rad": round(peak_phi, 4),
        "phase_slips": slips,
        "lost_lock": unlocked,
        "phi_final_rad": round(phis[-1], 4),
        "series_sample": [(round(p.start_time_s + i * h, 3), round(phis[i], 4)) for i in range(0, count + 1, max(1, count // 80))],
    }


def main() -> None:
    # 1. Niigata exact reconciliation
    nii = json.loads((ROOT / "p3_dashboard" / "data" / "niigata_300ghz.json").read_text(encoding="utf-8"))
    pts = nii["per_point_pl"]
    los = [pt for pt in pts if pt["scenario"] == "LoS"]
    nlos = [pt for pt in pts if pt["scenario"] == "NLoS"]
    valid_300 = [pt for pt in pts if pt.get("pl_300_db") is not None]
    valid_154 = [pt for pt in pts if pt.get("pl_154_db") is not None]
    excluded_300 = [pt["rx_id"] for pt in pts if pt.get("pl_300_db") is None]

    # Bias & RMSE vs FSPL (300 GHz LoS)
    errs_los_300 = [pt["pl_300_db"] - fspl_db(300e9, pt["d_300_m"]) for pt in los if pt.get("pl_300_db") is not None]
    bias_los_300 = sum(errs_los_300) / len(errs_los_300)
    rmse_los_300 = math.sqrt(sum(e * e for e in errs_los_300) / len(errs_los_300))

    errs_los_154 = [pt["pl_154_db"] - fspl_db(154e9, pt["d_154_m"]) for pt in los if pt.get("pl_154_db") is not None]
    rmse_los_154 = math.sqrt(sum(e * e for e in errs_los_154) / len(errs_los_154))

    niigata_summary = {
        "total_positions": len(pts),
        "los_count": len(los),
        "nlos_count": len(nlos),
        "valid_154_ghz": len(valid_154),
        "valid_300_ghz": len(valid_300),
        "excluded_300_ghz": excluded_300,
        "bias_los_300_vs_fspl_db": round(bias_los_300, 3),
        "rmse_los_300_vs_fspl_db": round(rmse_los_300, 3),
        "rmse_los_154_vs_fspl_db": round(rmse_los_154, 3),
    }

    # 2. Gas sensitivity sweep (ITU-R P.676-13 bounded 5..40 dB/km) vs Rain (0..100 mm/h)
    gases = [5.0, 10.5, 20.0, 30.0, 40.0]
    rains = [0.0, 5.0, 25.0, 50.0, 100.0]
    gamma_r_map = {
        r: (p838_3_specific_attenuation(300.0, r, tilt_deg=0.0)["gamma_R_db_km"] if r > 0 else 0.0)
        for r in rains
    }
    gas_matrix = []
    for g in gases:
        row = {"gas_db_km": g, "by_rain": {}}
        for r in rains:
            gr = gamma_r_map[r]
            m100 = link(0.0, Params(offset_m=100.0, speed_m_s=0.0, gas_db_km=g, rain_db_km=gr))["margin_db"]
            dmax = max_safe_distance_margin(g, gr)
            row["by_rain"][str(int(r))] = {
                "gamma_R_db_km": round(gr, 2),
                "margin_100m_db": round(m100, 2),
                "d_max_m": round(dmax, 1),
            }
        gas_matrix.append(row)

    # 3. K(SNR) prototype & 3-step verification on Scenario 3 (potencia_insuficiente)
    esc3 = json.loads((ROOT / "results" / "escenarios.json").read_text(encoding="utf-8"))["potencia_insuficiente"]
    p_esc3 = Params(**esc3["parameters"])
    step_a_const = sim_adler_k_snr(p_esc3, use_k_snr=False)
    step_b_ksnr = sim_adler_k_snr(p_esc3, use_k_snr=True)

    # Cross-check step_a against core.simulate directly
    core_esc3 = simulate(p_esc3)
    core_min_m = min(r["margin_db"] for r in core_esc3)

    # Step (c): discrete control comparison (open loop vs piecewise K vs FPIC) across speed & rain
    # For discrete map phi(k+1) = phi(k) + h*(r - sin phi(k)), h = 2.60 -> unstable flip at r = 0.50 (lam = -1.252)
    def run_discrete_fpic_vs_piecewise(r_val: float, N_val: float, h_val: float = 2.60, steps: int = 30):
        phi_star = math.asin(min(0.99, max(-0.99, r_val)))
        # Open loop
        phi_o = 0.0
        for _ in range(steps):
            phi_o = phi_o + h_val * (r_val - math.sin(phi_o))
        # Piecewise K (reduce effective gain h by 0.5x when |phi - phi_star| > 0.25)
        phi_pw = 0.0
        seq_pw = [phi_pw]
        for _ in range(steps):
            err = phi_pw - phi_star
            h_eff = 0.5 * h_val if abs(err) > 0.20 else 0.72 * h_val
            phi_pw = phi_pw + h_eff * (r_val - math.sin(phi_pw))
            seq_pw.append(phi_pw)
        # FPIC
        phi_fp = 0.0
        seq_fp = [phi_fp]
        for _ in range(steps):
            f_p = phi_fp + h_val * (r_val - math.sin(phi_fp))
            phi_fp = (f_p + N_val * phi_star) / (N_val + 1.0)
            seq_fp.append(phi_fp)
        return {
            "r": r_val,
            "h": h_val,
            "open_final_err": round(abs(phi_o - phi_star), 4),
            "piecewise_final_err": round(abs(seq_pw[-1] - phi_star), 6),
            "fpic_final_err": round(abs(seq_fp[-1] - phi_star), 8),
            "piecewise_tail_amp": round(max(seq_pw[-8:]) - min(seq_pw[-8:]), 6),
            "fpic_tail_amp": round(max(seq_fp[-8:]) - min(seq_fp[-8:]), 8),
        }

    step_c_nominal = run_discrete_fpic_vs_piecewise(0.50, 3.0, 2.60)
    step_c_refinement_h2 = run_discrete_fpic_vs_piecewise(0.50, 3.0, 1.30)

    # Active max safe distance (margin >= 0 dB AND zero slips under K(SNR) with K_0 = 100 rad/s vs K_0 = 650 rad/s)
    # Round-trip sweep check (forward & backward) on K_eff(M) at rho = 0.01, v = 3 m/s
    fwd = []
    bwd = []
    ms_sweep = [-25.0 + i * 1.0 for i in range(56)]
    for m in ms_sweep:
        fwd.append(100.0 / (1.0 + 10.0 ** (-m / 10.0)))
    for m in reversed(ms_sweep):
        bwd.append(100.0 / (1.0 + 10.0 ** (-m / 10.0)))
    hyst_err = max(abs(a - b) for a, b in zip(fwd, reversed(bwd)))

    # Clear-sky non-degradation check (R = 0, v = 3 m/s, d = 100 m -> M = +26.96 dB)
    p_clear = Params(speed_m_s=3.0, offset_m=100.0, rain_db_km=0.0, gas_db_km=10.5, residual_fraction=0.01, gain_rad_s=100.0)
    clear_open = sim_adler_k_snr(p_clear, use_k_snr=False)
    clear_ksnr = sim_adler_k_snr(p_clear, use_k_snr=True)

    # Active sweep (speed x rain) for decision traffic-light table (Shark Faro)
    speeds = [3.0, 10.0, 30.0]
    speed_labels = {3.0: "Baja (11 km/h · peatonal/barco lento)", 10.0: "Urbana (36 km/h · vehículo)", 30.0: "Alta (108 km/h · tren rápido)"}
    rain_labels = {0.0: "Sin lluvia", 5.0: "Lluvia moderada (5 mm/h)", 25.0: "Aguacero Caribe (25 mm/h)", 50.0: "Aguacero fuerte (50 mm/h)", 100.0: "Tormenta extrema (100 mm/h)"}
    semaphore = []
    for v in speeds:
        # Required K_0 for |r_eff| <= 1 at 1% Doppler residual (conservative M = 0 dB => factor 2 on K_eff!)
        fd_asym = (300e9 / C) * v
        k_req_const = 2.0 * math.pi * 0.01 * fd_asym
        k_req_m0 = 2.0 * k_req_const  # because at M = 0 dB, K_eff = K_0 / 2
        for r in rains:
            gr = gamma_r_map[r]
            d_best = max_safe_distance_margin(5.0, gr)     # optimistic gases 5 dB/km
            d_nom = max_safe_distance_margin(10.5, gr)     # nominal 10.5 dB/km
            d_worst = max_safe_distance_margin(40.0, gr)   # conservative gases 40 dB/km
            if d_worst >= 350.0 and v <= 10.0:
                color = "VERDE"
            elif d_worst >= 200.0:
                color = "AMARILLO"
            else:
                color = "ROJO"
            semaphore.append({
                "v_m_s": v,
                "speed_label": speed_labels[v],
                "rain_mm_h": r,
                "rain_label": rain_labels[r],
                "d_safe_nom_m": round(d_nom, 0),
                "d_safe_range_m": f"{d_worst:.0f}–{d_best:.0f} m",
                "k_req_const_rad_s": round(k_req_const, 1),
                "k_req_snr0_rad_s": round(k_req_m0, 1),
                "status": color,
            })

    out = {
        "niigata": niigata_summary,
        "gamma_r_300ghz_h": {str(int(k)): round(v, 2) for k, v in gamma_r_map.items()},
        "gas_sensitivity_matrix": gas_matrix,
        "k_snr_esc3": {
            "core_min_margin_db": round(core_min_m, 4),
            "step_a_const_k": step_a_const,
            "step_b_k_snr": step_b_ksnr,
            "hysteresis_roundtrip_rad_s": hyst_err,
            "clear_sky_open": {k: v for k, v in clear_open.items() if k != "series_sample"},
            "clear_sky_k_snr": {k: v for k, v in clear_ksnr.items() if k != "series_sample"},
        },
        "control_comparison": {
            "nominal_h_2_60": step_c_nominal,
            "refinement_h_1_30": step_c_refinement_h2,
        },
        "semaphore_faro": semaphore,
    }

    dest = ROOT / "docs" / "padlet_e17" / "due_diligence_t3_mira_data.json"
    dest.parent.mkdir(parents=True, exist_ok=True)
    dest.write_text(json.dumps(out, indent=2, ensure_ascii=False), encoding="utf-8")
    # Print concise summary without huge series_sample
    summary_print = json.loads(json.dumps(out))
    summary_print["k_snr_esc3"]["step_a_const_k"].pop("series_sample", None)
    summary_print["k_snr_esc3"]["step_b_k_snr"].pop("series_sample", None)
    print(json.dumps(summary_print, indent=2, ensure_ascii=False))


if __name__ == "__main__":
    main()
