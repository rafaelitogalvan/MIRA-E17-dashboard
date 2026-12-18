"""Servidor científico FastAPI + SPA local de MIRA E17.

Sirve la API tipada sobre p1_modelo/p2_atlas y el bundle compilado en dashboard/dist/ (sin CDN).
Uso: python server.py [--port 8765]
"""
from __future__ import annotations

import argparse
import json
import math
import os
import socket
import sys
from dataclasses import fields, replace
from pathlib import Path
from typing import Any, Dict, Optional

import uvicorn
from fastapi import FastAPI, Query
from fastapi.responses import FileResponse, HTMLResponse, JSONResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, ConfigDict

ROOT = Path(__file__).resolve().parent
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

from p1_modelo.core import Params, params_to_dict, simulate, summarize_service, sweep_atmosphere_and_geometry  # noqa: E402
from p1_modelo.itur import p838_3_analysis  # noqa: E402
from p1_modelo.versions import (  # noqa: E402
    REGISTRY,
    comparable_outputs,
    compare_versions,
    list_versions,
    simulate_version,
)
from p2_atlas.adler_reference import curve as adler_curve  # noqa: E402
from p2_atlas.atlas import build_all_atlas  # noqa: E402
from results.generate import SCENARIOS, compute_metrics  # noqa: E402

ALLOWED_PARAMS = {f.name for f in fields(Params)}
DIST_DIR = ROOT / "dashboard" / "dist"
LEGACY_HTML = ROOT / "dashboard" / "index.html"
DATA_DIR = ROOT / "p3_dashboard" / "data"
RESULTS_DIR = ROOT / "results"


class CompareBody(BaseModel):
    model_config = ConfigDict(extra="forbid")
    left_id: str = "v0"
    right_id: str = "v1"
    parameters: Dict[str, Any] = {}


def _build_params(raw: Dict[str, Any]) -> Params:
    unknown = set(raw.keys()) - ALLOWED_PARAMS
    if unknown:
        raise ValueError(f"Parámetros desconocidos: {', '.join(sorted(unknown))}")
    cleaned: Dict[str, Any] = {}
    for k, v in raw.items():
        if k == "obstacle_mode":
            cleaned[k] = str(v)
        else:
            cleaned[k] = float(v)
    p = replace(Params(), **cleaned)
    # Validación temprana y guardia de paso
    if p.gain_rad_s * p.step_s > 0.2:
        raise ValueError("Paso demasiado grande para la ganancia K (K * step_s > 0.2); reduzca step_s")
    return p


def _downsample(rows: list, max_pts: int = 500) -> list:
    if not rows:
        return rows
    stride = max(1, len(rows) // max_pts)
    selected = rows[::stride]
    if selected[-1] is not rows[-1]:
        selected.append(rows[-1])
    return selected


app = FastAPI(title="MIRA E17 Scientific API", version="1.0.0")


@app.get("/api/health")
def api_health() -> Dict[str, Any]:
    return {
        "status": "ok",
        "model": "MIRA Enlace v1.1.0",
        "dashboard": "MIRA Explorador v2.0.0",
        "spa_built": (DIST_DIR / "index.html").exists(),
        "niigata_dataset": (DATA_DIR / "niigata_300ghz.json").exists(),
    }


@app.get("/api/identity")
def api_identity() -> Dict[str, Any]:
    return json.loads((DATA_DIR / "identidad.json").read_text(encoding="utf-8"))


@app.get("/api/evidence")
def api_evidence() -> Dict[str, Any]:
    return {
        key: json.loads((RESULTS_DIR / f"{key}.json").read_text(encoding="utf-8"))
        for key in ("metricas", "trl", "escenarios")
    }


@app.get("/api/versions")
def api_versions() -> Dict[str, Any]:
    return {
        "registry": REGISTRY,
        "versions": list_versions(),
        "comparable_v0_v1": comparable_outputs("v0", "v1"),
    }


@app.post("/api/simulate")
def api_simulate(body: Dict[str, Any]):
    try:
        version_id = str(body.get("version_id", "v1"))
        raw_params = {k: v for k, v in body.items() if k != "version_id"}
        p = _build_params(raw_params)
        if version_id == "v1":
            rows = simulate(p)
            summary = summarize_service(rows, params=p)
        else:
            sim_res = simulate_version(version_id, p)
            rows = sim_res["rows"]
            summary = sim_res["summary"]
        return {
            "version_id": version_id,
            "parameters": params_to_dict(p),
            "sample_count": len(rows),
            "summary": summary,
            "rows": _downsample(rows, 500),
            "scenario_presets": {
                k: {
                    "title": v["title"],
                    "question": v["question"],
                    "expected": v["expected"],
                    "limit": v["limit"],
                }
                for k, v in SCENARIOS.items()
            },
        }
    except (ValueError, TypeError, OverflowError, KeyError) as exc:
        return JSONResponse(status_code=400, content={"error": str(exc)})


@app.post("/api/compare")
def api_compare(body: CompareBody):
    try:
        p = _build_params(body.parameters)
        return compare_versions(body.left_id, body.right_id, p)
    except (ValueError, TypeError, OverflowError, KeyError) as exc:
        return JSONResponse(status_code=400, content={"error": str(exc)})


@app.post("/api/sweep")
def api_sweep(body: Dict[str, Any]):
    try:
        raw_params = {k: v for k, v in body.items() if k != "version_id"}
        p = _build_params(raw_params)
        return sweep_atmosphere_and_geometry(p)
    except (ValueError, TypeError, OverflowError, KeyError) as exc:
        return JSONResponse(status_code=400, content={"error": str(exc)})


@app.post("/api/itur/p838")
def api_itur_p838(body: Dict[str, Any]):
    try:
        freq_ghz = float(body.get("frequency_ghz", 300.0))
        rain_mm_h = float(body.get("rain_rate_mm_h", 25.0))
        tilt_deg = float(body.get("tilt_deg", 0.0))
        elevation_deg = float(body.get("elevation_deg", 0.0))
        return p838_3_analysis(freq_ghz, rain_mm_h, tilt_deg=tilt_deg, elevation_deg=elevation_deg)
    except (ValueError, TypeError, OverflowError) as exc:
        return JSONResponse(status_code=400, content={"error": str(exc)})


@app.get("/api/laboratory")
def api_laboratory() -> Dict[str, Any]:
    results = []
    for key, spec in SCENARIOS.items():
        p = _build_params(spec["overrides"])
        rows = simulate(p)
        summary = summarize_service(rows, params=p)
        sampled = _downsample(rows, 160)
        results.append(
            {
                "id": key,
                "title": spec["title"],
                "question": spec["question"],
                "expected": spec["expected"],
                "limit": spec["limit"],
                "parameters": params_to_dict(p),
                "summary": summary,
                "rows": sampled,
            }
        )
    return {"scenarios": results}


@app.get("/api/ciencia-abierta")
def api_ciencia_abierta() -> Dict[str, Any]:
    return {
        "credits": {
            "author": "Sheyla Castañeda Rubio (E17)",
            "group": "Bina E17 + E05 · Tríada T4 · Maestría en Ingeniería (M&S 2026-II)",
            "institution": "Universidad del Magdalena",
            "case": "MIRA — Modelado e Ingeniería de Radioenlaces Avanzados (300 GHz)",
        },
        "licenses": [
            {"component": "Código fuente propio MIRA", "license": "MIT (ver archivo LICENSE)"},
            {"component": "Metadatos académicos y documentación", "license": "CC BY 4.0"},
            {"component": "Material histórico preservado (legado/)", "license": "Archivo docente E17 v0.4 preservado sin modificación"},
        ],
        "ai_disclosure": (
            "Se empleó asistencia de modelos de lenguaje para refactorización arquitectónica, pruebas automatizadas "
            "y diseño de interfaz científica; todas las ecuaciones, dominios SI, auditoría de datos y pruebas unitarias "
            "fueron verificados localmente."
        ),
        "commands": {
            "run_server": "python server.py",
            "run_tests": "python -m unittest discover -s tests -v",
            "regen_atlas": "python p2_atlas/atlas.py",
            "regen_metrics": "python results/generate.py",
            "build_pdf": "python docs/build_report.py",
        },
        "limitations": [
            "Trayectoria rectilínea uniforme r(t) = [vt, b] sin curvatura de terreno ni multitrayecto.",
            "Lluvia ITU-R P.838-3 verificada en 1–1000 GHz; atenuación por gases P.676-13 usa tasa configurable hasta importar tablas espectroscópicas completas.",
            "Validación experimental de pérdidas de trayectoria realizada con los 30 puntos reales de Niigata University (154 y 300 GHz, arXiv:2509.10752; Rx26 a 300 GHz NLoS excluido por PL = Inf en fuente). El submodelo de fase Adler sigue siendo auxiliar de primer orden.",
            "Modelo de fase auxiliar Adler de primer orden; no equivale directamente a un PLL real de orden superior.",
        ],
    }


_ATLAS_CACHE: Optional[Dict[str, Any]] = None


@app.get("/api/atlas")
def api_atlas(
    df_hz: float = Query(9.0),
    k_rad_s: float = Query(100.0),
) -> Dict[str, Any]:
    global _ATLAS_CACHE
    if _ATLAS_CACHE is None:
        _ATLAS_CACHE = build_all_atlas(current_df_hz=df_hz, current_k=k_rad_s)
        return _ATLAS_CACHE
    # Actualiza solo el punto operativo en A03 sin recomputar las 6 láminas pesadas
    out = dict(_ATLAS_CACHE)
    out["A03"] = {**out["A03"], "operating_point": {"df_hz": df_hz, "k_rad_s": k_rad_s}}
    return out


C_LIGHT = 299_792_458.0


def _build_niigata_validation(gas_db_km: float = 10.5) -> Dict[str, Any]:
    niigata_path = DATA_DIR / "niigata_300ghz.json"
    raw = json.loads(niigata_path.read_text(encoding="utf-8"))
    pts = raw["per_point_pl"]
    table_ii = {(r["scenario"], int(r["freq_ghz"])): r for r in raw["pl_model_table_ii"]}
    abg_ref = raw["itur_p1411_abg"]

    def fspl_db(d_m: float, freq_ghz: float) -> float:
        return 20.0 * math.log10(4.0 * math.pi * d_m * (freq_ghz * 1e9) / C_LIGHT)

    def summarize_band(freq_ghz: int, scenario: str) -> Dict[str, Any]:
        d_key = "d_300_m" if freq_ghz == 300 else "d_154_m"
        pl_key = "pl_300_db" if freq_ghz == 300 else "pl_154_db"
        mod = table_ii[(scenario, freq_ghz)]
        abg = abg_ref[scenario]
        rows = []
        err_fspl, err_mira, err_ci, err_fi, err_abg = [], [], [], [], []
        for p in pts:
            if p["scenario"] != scenario:
                continue
            d_m = float(p[d_key])
            pl_meas = p[pl_key]
            fspl = fspl_db(d_m, freq_ghz)
            mira_pl = fspl + (gas_db_km if freq_ghz == 300 else 1.8) * (d_m / 1000.0)
            ci_pl = 10.0 * mod["ci_n"] * math.log10(d_m) + fspl_db(1.0, freq_ghz)
            fi_pl = 10.0 * mod["fi_alpha"] * math.log10(d_m) + mod["fi_beta_db"]
            abg_pl = 10.0 * abg["alpha"] * math.log10(d_m) + abg["beta_db"] + 10.0 * abg["gamma"] * math.log10(freq_ghz)
            row = {
                "rx_id": p["rx_id"],
                "tx_id": p["tx_id"],
                "scenario": scenario,
                "distance_m": d_m,
                "pl_meas_db": pl_meas,
                "fspl_db": round(fspl, 3),
                "mira_pl_db": round(mira_pl, 3),
                "ci_pl_db": round(ci_pl, 3),
                "fi_pl_db": round(fi_pl, 3),
                "abg_pl_db": round(abg_pl, 3),
                "excess_vs_fspl_db": round(pl_meas - fspl, 3) if pl_meas is not None else None,
            }
            rows.append(row)
            if pl_meas is not None:
                err_fspl.append(pl_meas - fspl)
                err_mira.append(pl_meas - mira_pl)
                err_ci.append(pl_meas - ci_pl)
                err_fi.append(pl_meas - fi_pl)
                err_abg.append(pl_meas - abg_pl)

        def stats(errs: list[float]) -> Dict[str, float]:
            n = max(1, len(errs))
            rmse = math.sqrt(sum(e * e for e in errs) / n)
            mae = sum(abs(e) for e in errs) / n
            bias = sum(errs) / n
            return {"rmse_db": round(rmse, 3), "mae_db": round(mae, 3), "bias_db": round(bias, 3)}

        return {
            "freq_ghz": freq_ghz,
            "scenario": scenario,
            "valid_points": len(err_fspl),
            "total_points": len(rows),
            "metrics": {
                "fspl": stats(err_fspl),
                "mira_fspl_gas": stats(err_mira),
                "ci_model": stats(err_ci),
                "fi_model": stats(err_fi),
                "itur_p1411_abg": stats(err_abg),
            },
            "rows": rows,
        }

    return {
        "dataset_name": raw["dataset_name"],
        "paper": raw["paper"],
        "arxiv_id": raw["arxiv_id"],
        "url": raw["url"],
        "scenario": raw["scenario"],
        "gas_db_km_300": gas_db_km,
        "bands": {
            "los_300": summarize_band(300, "LoS"),
            "nlos_300": summarize_band(300, "NLoS"),
            "los_154": summarize_band(154, "LoS"),
            "nlos_154": summarize_band(154, "NLoS"),
        },
        "pl_model_table_ii": raw["pl_model_table_ii"],
        "itur_p1411_abg": abg_ref,
        "lsp_summary_table_iii": raw["lsp_summary_table_iii"],
    }


@app.get("/api/niigata")
def api_niigata(gas_db_km: float = Query(10.5)) -> Dict[str, Any]:
    return _build_niigata_validation(gas_db_km=gas_db_km)


@app.get("/api/literature")
def api_literature() -> Dict[str, Any]:
    adler_pts = adler_curve()
    max_err = max(row["abs_error_rad"] for row in adler_pts)
    niigata = _build_niigata_validation(gas_db_km=10.5)
    los300 = niigata["bands"]["los_300"]["metrics"]
    return {
        "primary_model": {
            "id": "lit-Adler1946",
            "citation_apa": "Adler, R. (1946). A study of locking phenomena in oscillators. Proceedings of the IRE, 34(6), 351–357. https://doi.org/10.1109/JRPROC.1946.229930",
            "doi": "10.1109/JRPROC.1946.229930",
            "reproduction_test": {
                "description": "Reproducción de la curva analítica de equilibrio estable φ_s = arcsin(r) frente a integración numérica RK4 para r ∈ [-0,9; 0,9] (19 puntos).",
                "points_count": len(adler_pts),
                "max_abs_error_rad": max_err,
                "tolerance_rad": 1e-8,
                "passed": max_err < 1e-8,
                "rows": adler_pts,
            },
            "equivalence_table": [
                {"lit_var": "Δω0 (2πΔf0)", "lit_unit": "rad/s", "mira_var": "2π·ρ·f_D(t)", "mira_unit": "rad/s", "assumption": "En Adler (1946) Δf0 es constante; en MIRA varía con la trayectoria r(t)=[vt, b] y fracción residual ρ."},
                {"lit_var": "B (ancho de enganche / ganancia)", "lit_unit": "rad/s", "mira_var": "K", "mira_unit": "rad/s", "assumption": "Capacidad de corrección del lazo de fase auxiliar de primer orden."},
                {"lit_var": "α (diferencia de fase)", "lit_unit": "rad", "mira_var": "φ(t)", "mira_unit": "rad", "assumption": "MIRA separa fase continua φ y fase envuelta [-π, π)."},
            ],
        },
        "secondary_references": [
            {
                "id": "ITU-R-P.676-13",
                "citation": "ITU-R Recommendation P.676-13 (2022). Attenuation by atmospheric gases and related effects.",
                "status": "Aproximación ilustrativa: MIRA usa γ_g configurable (10,5 dB/km por defecto a 300 GHz) marcado como supuesto sin implementar las líneas espectrales completas de P.676.",
            },
            {
                "id": "ITU-R-P.838-3",
                "citation": "ITU-R Recommendation P.838-3 (2005). Specific attenuation model for rain for use in prediction methods.",
                "status": "Implementado de forma exacta en p1_modelo/itur.py (Tablas 1–4 para k_H, k_V, α_H, α_V, válido de 1 a 1000 GHz) en la vista Atmósfera y potencia.",
            },
            {
                "id": "Niigata-SubTHz-2025",
                "citation": niigata["paper"],
                "status": f"Validado con 30 posiciones reales medidas (23 LoS + 7 NLoS) a 154 y 300 GHz. En LoS 300 GHz: RMSE FSPL = {los300['fspl']['rmse_db']:.2f} dB (sesgo {los300['fspl']['bias_db']:+.2f} dB por guía de ondas en cañón urbano), RMSE FI = {los300['fi_model']['rmse_db']:.2f} dB.",
            },
        ],
        "experimental_audit": {
            "source_name": niigata["dataset_name"],
            "url": niigata["url"],
            "status": "Validado con mediciones experimentales reales (Niigata 154 / 300 GHz)",
            "reason": f"Dataset oficial mediciones.xlsx (arXiv:2509.10752) integrado en p3_dashboard/data/niigata_300ghz.json: 23 puntos LoS (11,3–77,1 m) y 7 NLoS (11–41 m; Rx26 300 GHz excluido por PL = Inf). En LoS 300 GHz, las mediciones reales presentan sesgo de {los300['fspl']['bias_db']:+.2f} dB frente a FSPL (RMSE {los300['fspl']['rmse_db']:.2f} dB) debido a reflexiones constructivas en cañón urbano, y el ajuste FI alcanza RMSE = {los300['fi_model']['rmse_db']:.2f} dB.",
        },
        "niigata_validation": niigata,
    }


@app.post("/api/metrics/recompute")
def api_recompute_metrics() -> Dict[str, Any]:
    metrics = compute_metrics()
    (RESULTS_DIR / "metricas.json").write_text(json.dumps(metrics, indent=2, ensure_ascii=False), encoding="utf-8")
    return metrics


if (DIST_DIR / "assets").exists():
    app.mount("/assets", StaticFiles(directory=str(DIST_DIR / "assets")), name="assets")


@app.get("/{full_path:path}", response_class=HTMLResponse)
def serve_spa(full_path: str = ""):
    if full_path.startswith("api/"):
        return JSONResponse(status_code=404, content={"error": "Ruta API desconocida"})
    if full_path:
        candidate = (DIST_DIR / full_path).resolve()
        if candidate.is_file() and str(candidate).startswith(str(DIST_DIR.resolve())):
            return FileResponse(str(candidate))
    if (DIST_DIR / "index.html").exists():
        return HTMLResponse((DIST_DIR / "index.html").read_text(encoding="utf-8"))
    if LEGACY_HTML.exists():
        return HTMLResponse(LEGACY_HTML.read_text(encoding="utf-8"))
    return HTMLResponse("<h1>MIRA E17 · Frontend no compilado</h1>", status_code=500)


def _find_port(preferred: int) -> int:
    if preferred == 0:
        return 0
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
        if s.connect_ex(("127.0.0.1", preferred)) != 0:
            return preferred
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
        s.bind(("127.0.0.1", 0))
        return int(s.getsockname()[1])


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Servidor científico MIRA E17")
    default_host = os.environ.get("MIRA_HOST", "0.0.0.0" if os.environ.get("PORT") else "127.0.0.1")
    default_port = int(os.environ.get("PORT", os.environ.get("MIRA_PORT", "8765")))
    parser.add_argument("--host", default=default_host)
    parser.add_argument("--port", type=int, default=default_port)
    args = parser.parse_args()
    chosen_port = args.port if os.environ.get("PORT") else _find_port(args.port)
    if chosen_port == 0:
        with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
            s.bind((args.host, 0))
            chosen_port = int(s.getsockname()[1])
    print(f"MIRA: http://{args.host}:{chosen_port}/", flush=True)
    uvicorn.run(app, host=args.host, port=chosen_port, log_level="warning")
