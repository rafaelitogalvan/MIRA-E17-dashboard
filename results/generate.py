"""Métricas y escenarios reproducibles de MIRA; sin validación experimental."""
import csv
import json
import platform
import statistics
import sys
import time
from dataclasses import replace
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
from p1_modelo.core import Params, simulate, adler_equilibrium  # noqa: E402

SCENARIOS = {
    "nominal": {},
    "alta_movilidad": {"speed_m_s": 15},
    "potencia_insuficiente": {"tx_dbm": -30},
    "bloqueo": {"obstacle_db": 30},
    "lluvia_intensa_supuesta": {"rain_db_km": 25},
    "perdida_umbral_estatico": {"gain_rad_s": 1},
}


def run():
    base = Params(duration_s=1, step_s=.001, gain_rad_s=100)
    scenarios = {}
    for name, changes in SCENARIOS.items():
        p = replace(base, **changes)
        rows = simulate(p)
        with (ROOT / "results" / f"{name}.csv").open("w", newline="", encoding="utf-8") as f:
            writer = csv.DictWriter(f, fieldnames=rows[0])
            writer.writeheader()
            writer.writerows(rows)
        scenarios[name] = {
            "parameters": p.__dict__,
            "source": "Escenario ilustrativo MIRA; no es medición",
            "csv": f"results/{name}.csv",
            "min_margin_db": min(row["margin_db"] for row in rows),
        }
    timings = []
    v0_timings = []
    for _ in range(20):
        start = time.perf_counter()
        for offset_hz in range(-10, 11):
            adler_equilibrium(offset_hz, base.gain_rad_s)
        v0_timings.append(1000 * (time.perf_counter() - start))
        start = time.perf_counter()
        simulate(base)
        timings.append(1000 * (time.perf_counter() - start))
    a = simulate(base)
    b = simulate(replace(base, step_s=.0005))[::2]
    metrics = {
        "generated_at": datetime.now(timezone.utc).isoformat(),
        "machine": platform.platform(),
        "python": platform.python_version(),
        "script": "results/generate.py",
        "error": {"reference": "A=A", "max_abs_rad": max(abs(x["phase_rad"]-y["phase_rad"]) for x,y in zip(a,simulate(base))), "experimental": "pendiente"},
        "compute_time_v0": {"median_ms": statistics.median(v0_timings), "p95_ms": sorted(v0_timings)[18], "runs": 20, "task": "21 soluciones analíticas para Doppler constante"},
        "compute_time_v1": {"median_ms": statistics.median(timings), "p95_ms": sorted(timings)[18], "runs": 20, "task": "1001 muestras temporales con RK4; tareas distintas a v0"},
        "robustness": {"step_comparison_s": [0.001, 0.0005], "max_abs_phase_rad": max(abs(x["phase_rad"]-y["phase_rad"]) for x,y in zip(a,b))},
        "utility": {"status": "pendiente de prueba real con usuario"},
    }
    (ROOT / "results" / "metricas.json").write_text(json.dumps(metrics, indent=2, ensure_ascii=False), encoding="utf-8")
    (ROOT / "results" / "escenarios.json").write_text(json.dumps(scenarios, indent=2, ensure_ascii=False), encoding="utf-8")
    print(json.dumps({"scenarios": len(scenarios), "metrics": metrics}, indent=2, ensure_ascii=False))


if __name__ == "__main__":
    run()

