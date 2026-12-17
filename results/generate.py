"""Métricas, robustez y escenarios reproducibles de MIRA; sin validación experimental."""
from __future__ import annotations

import csv
import json
import platform
import statistics
import sys
import time
from dataclasses import replace
from datetime import datetime, timezone
from math import asin, pi, sin
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))

from p1_modelo.core import Params, adler_equilibrium, simulate, summarize_service, wrap_phase  # noqa: E402
from p2_atlas.adler_reference import curve as adler_curve  # noqa: E402

SCENARIOS = {
    "nominal": {
        "title": "Nominal",
        "question": "¿Mantiene el enlace margen de potencia y enganche continuo en desplazamiento moderado despejado?",
        "expected": "Margen > +26 dB todo el horizonte; dentro del umbral estático y sin deslizamientos (con ρ = 0,05 residual).",
        "limit": "Coeficientes atmosféricos ilustrativos, ρ = 0,05 supuesto y trayectoria recta sin obstáculos.",
        "overrides": {
            "start_time_s": -2.0,
            "duration_s": 4.0,
            "speed_m_s": 3.0,
            "offset_m": 100.0,
            "gain_rad_s": 100.0,
            "residual_fraction": 0.05,
            "tx_dbm": 20.0,
            "gains_db": 60.0,
            "sensitivity_dbm": -70.0,
            "gas_db_km": 10.5,
            "rain_db_km": 0.0,
            "obstacle_db": 0.0,
            "obstacle_mode": "constant",
        },
    },
    "alta_movilidad": {
        "title": "Alta movilidad",
        "question": "¿Qué ocurre cuando la velocidad sube a 12 m/s pero el margen de potencia sigue siendo positivo?",
        "expected": "El margen sigue > +26 dB, pero el Doppler supera el umbral estático y provoca pérdida de sincronización.",
        "limit": "Asume fracción Doppler residual ρ = 0,05 sin reajuste adaptativo de K.",
        "overrides": {
            "start_time_s": -2.0,
            "duration_s": 4.0,
            "speed_m_s": 12.0,
            "offset_m": 100.0,
            "gain_rad_s": 100.0,
            "residual_fraction": 0.05,
            "tx_dbm": 20.0,
            "gains_db": 60.0,
            "sensitivity_dbm": -70.0,
            "gas_db_km": 10.5,
            "rain_db_km": 0.0,
            "obstacle_db": 0.0,
            "obstacle_mode": "constant",
        },
    },
    "potencia_insuficiente": {
        "title": "Potencia insuficiente",
        "question": "¿Puede el sincronizador mantenerse estable mientras el enlace fracasa por falta de potencia?",
        "expected": "Sincronización dentro de umbral (0 deslizamientos), pero margen de potencia negativo (~ −23 dB).",
        "limit": "El modelo de Adler no acopla SNR al término K; en un receptor real menor SNR degrada el lazo.",
        "overrides": {
            "start_time_s": -2.0,
            "duration_s": 4.0,
            "speed_m_s": 3.0,
            "offset_m": 100.0,
            "gain_rad_s": 100.0,
            "residual_fraction": 0.05,
            "tx_dbm": -30.0,
            "gains_db": 60.0,
            "sensitivity_dbm": -70.0,
            "gas_db_km": 10.5,
            "rain_db_km": 0.0,
            "obstacle_db": 0.0,
            "obstacle_mode": "constant",
        },
    },
    "bloqueo": {
        "title": "Bloqueo geométrico",
        "question": "¿Cómo se ve la entrada y salida de un intervalo de sombra LoS durante el desplazamiento?",
        "expected": "Intervalo de pérdida de potencia al cruzar el obstáculo y recuperación de margen al recuperar LoS, manteniendo enganche.",
        "limit": "Intersección geométrica 2D binaria sin difracción de Fresnel ni multitrayecto.",
        "overrides": {
            "start_time_s": -2.0,
            "duration_s": 4.0,
            "speed_m_s": 3.0,
            "offset_m": 100.0,
            "gain_rad_s": 100.0,
            "residual_fraction": 0.05,
            "tx_dbm": 20.0,
            "gains_db": 60.0,
            "sensitivity_dbm": -70.0,
            "gas_db_km": 10.5,
            "rain_db_km": 0.0,
            "obstacle_db": 30.0,
            "obstacle_mode": "geometric_segment",
            "obstacle_x_m": 0.0,
            "obstacle_y_m": 50.0,
            "obstacle_half_width_m": 2.0,
            "obstacle_half_depth_m": 8.0,
        },
    },
    "lluvia_intensa_supuesta": {
        "title": "Lluvia intensa supuesta",
        "question": "¿En qué condiciones una lluvia intensa supuesta (25 dB/km) agota un enlace que sin lluvia tendría margen positivo?",
        "expected": "A 450 m con P_tx = 18 dBm (margen +8,2 dB despejado), la lluvia adicional (~11,25 dB) cae a −3,0 dB manteniendo sincronización.",
        "limit": "Coeficiente 25 dB/km es un supuesto ilustrativo; no reemplaza ITU-R P.838 completo ni datos pluviométricos.",
        "overrides": {
            "start_time_s": -2.0,
            "duration_s": 4.0,
            "speed_m_s": 3.0,
            "offset_m": 450.0,
            "gain_rad_s": 100.0,
            "residual_fraction": 0.05,
            "tx_dbm": 18.0,
            "gains_db": 60.0,
            "sensitivity_dbm": -70.0,
            "gas_db_km": 10.5,
            "rain_db_km": 25.0,
            "obstacle_db": 0.0,
            "obstacle_mode": "constant",
        },
    },
    "perdida_umbral_estatico": {
        "title": "Pérdida del umbral estático",
        "question": "¿Qué diferencia existe entre cruzar el umbral estático |2πΔf| ≤ K y la evolución dinámica de fase?",
        "expected": "Con K = 35 rad/s, el enlace inicia fuera del umbral estático, entra al pasar por t=0 y vuelve a salir al alejarse.",
        "limit": "Adler de primer orden es modelo auxiliar; no representa filtros de orden superior de un PLL comercial.",
        "overrides": {
            "start_time_s": -4.0,
            "duration_s": 8.0,
            "speed_m_s": 3.0,
            "offset_m": 100.0,
            "gain_rad_s": 35.0,
            "residual_fraction": 0.05,
            "tx_dbm": 20.0,
            "gains_db": 60.0,
            "sensitivity_dbm": -70.0,
            "gas_db_km": 10.5,
            "rain_db_km": 0.0,
            "obstacle_db": 0.0,
            "obstacle_mode": "constant",
        },
    },
}


def compute_robustness_suite() -> dict:
    """Ejecuta batería reproducible de robustez (paso h/2, 3 CI, ida/vuelta y ±20%)."""
    base = Params(start_time_s=-2.0, duration_s=4.0, step_s=0.001, gain_rad_s=100.0)
    base_sum = summarize_service(simulate(base), params=base)
    base_ok = base_sum["service_exploratory"]

    cases = []
    # 1. Refinamiento de paso h -> h/2
    r_half = summarize_service(simulate(replace(base, step_s=0.0005)), params=base)
    cases.append(("step_h_over_2", r_half["service_exploratory"] == base_ok))

    # 2. Tres condiciones iniciales
    for phi0 in (-1.5, 0.0, 1.5):
        r_ci = summarize_service(simulate(replace(base, initial_phase_rad=phi0)), params=base)
        cases.append((f"ci_{phi0}", r_ci["service_exploratory"] == base_ok))

    # 3. Barrido de ida y vuelta en r (sin histéresis en zona enganchada)
    rr = [-0.8 + 0.1 * i for i in range(17)]
    y0 = 0.0
    ida = []
    for r in rr:
        for _ in range(1200):
            y0 += 0.05 * (r - sin(y0))
        ida.append(wrap_phase(y0))
    y0 = 0.0
    vuelta = [0.0] * len(rr)
    for i in range(len(rr) - 1, -1, -1):
        for _ in range(1200):
            y0 += 0.05 * (rr[i] - sin(y0))
        vuelta[i] = wrap_phase(y0)
    hyst_ok = max(abs(a - b) for a, b in zip(ida, vuelta)) < 1e-4
    cases.append(("ida_vuelta_sin_histeresis", hyst_ok))

    # 4. Perturbaciones ±20% en parámetros clave alrededor de nominal
    for field, factor in [
        ("speed_m_s", 0.8), ("speed_m_s", 1.2),
        ("offset_m", 0.8), ("offset_m", 1.2),
        ("gain_rad_s", 0.8), ("gain_rad_s", 1.2),
        ("gas_db_km", 0.8), ("gas_db_km", 1.2),
    ]:
        val = getattr(base, field) * factor
        res = summarize_service(simulate(replace(base, **{field: val})), params=replace(base, **{field: val}))
        cases.append((f"{field}_{factor}", res["service_exploratory"] == base_ok))

    passed = sum(1 for _, ok in cases if ok)
    total = len(cases)
    return {
        "R": passed / total,
        "passed": passed,
        "total": total,
        "threshold_green": 0.9,
        "step_comparison_s": [0.001, 0.0005],
        "cases": [{"name": n, "consistent": ok} for n, ok in cases],
    }


def compute_metrics() -> dict:
    base = Params(duration_s=1.0, step_s=0.001, gain_rad_s=100.0)
    timings = []
    v0_timings = []
    for _ in range(20):
        start = time.perf_counter()
        for offset_hz in range(-10, 11):
            adler_equilibrium(offset_hz, base.gain_rad_s)
        v0_timings.append(1000.0 * (time.perf_counter() - start))

        start = time.perf_counter()
        simulate(base)
        timings.append(1000.0 * (time.perf_counter() - start))

    a = simulate(base)
    b = simulate(replace(base, step_s=0.0005))[::2]
    step_diff = max(abs(x["phase_rad"] - y["phase_rad"]) for x, y in zip(a, b))
    aa_diff = max(abs(x["phase_rad"] - y["phase_rad"]) for x, y in zip(a, simulate(base)))
    adler_max_err = max(row["abs_error_rad"] for row in adler_curve())
    rob = compute_robustness_suite()
    rob["max_abs_phase_rad"] = step_diff

    return {
        "generated_at": datetime.now(timezone.utc).isoformat(),
        "machine": platform.platform(),
        "python": platform.python_version(),
        "script": "results/generate.py",
        "error": {
            "reference": "A=A",
            "max_abs_rad": aa_diff,
            "adler_analytic_max_abs_rad": adler_max_err,
            "step_refinement_max_abs_rad": step_diff,
            "experimental": "pendiente (mediciones.xlsx no verificado)",
        },
        "compute_time_v0": {
            "median_ms": statistics.median(v0_timings),
            "p95_ms": sorted(v0_timings)[18],
            "runs": 20,
            "task": "21 soluciones analíticas para Doppler constante",
        },
        "compute_time_v1": {
            "median_ms": statistics.median(timings),
            "p95_ms": sorted(timings)[18],
            "runs": 20,
            "task": "1001 muestras temporales con RK4 + balance de potencia",
        },
        "robustness": rob,
        "utility": {
            "status": "pendiente de prueba real con usuario",
            "exploratory_comparison": "v0 evalúa solo sincronización de fase; v1 agrega margen de potencia e intervalos de pérdida, cambiando la decisión cuando falla el presupuesto RF.",
        },
    }


def run() -> None:
    base = Params(duration_s=1.0, step_s=0.001, gain_rad_s=100.0)
    scenarios = {}
    for name, cfg in SCENARIOS.items():
        p = replace(base, **cfg["overrides"])
        rows = simulate(p)
        summary = summarize_service(rows, params=p)
        csv_path = ROOT / "results" / f"{name}.csv"
        with csv_path.open("w", newline="", encoding="utf-8") as f:
            writer = csv.DictWriter(f, fieldnames=rows[0].keys())
            writer.writeheader()
            writer.writerows(rows)
        scenarios[name] = {
            "title": cfg["title"],
            "question": cfg["question"],
            "expected": cfg["expected"],
            "limit": cfg["limit"],
            "parameters": p.__dict__,
            "source": "Escenario ilustrativo MIRA; no es medición",
            "csv": f"results/{name}.csv",
            "min_margin_db": summary["min_margin_db"],
            "power_ok_all_horizon": summary["power_ok_all_horizon"],
            "sync_ok_last_20_percent": summary["sync_ok_last_20_percent"],
            "static_threshold_ok_all": summary["static_threshold_ok_all"],
            "phase_slips_total": summary["phase_slips_total"],
            "service_exploratory": summary["service_exploratory"],
            "dynamic_regime": summary["dynamic_regime"],
        }

    metrics = compute_metrics()
    (ROOT / "results" / "metricas.json").write_text(json.dumps(metrics, indent=2, ensure_ascii=False), encoding="utf-8")
    (ROOT / "results" / "escenarios.json").write_text(json.dumps(scenarios, indent=2, ensure_ascii=False), encoding="utf-8")
    print(json.dumps({"scenarios": len(scenarios), "metrics": metrics}, indent=2, ensure_ascii=False))


if __name__ == "__main__":
    run()
