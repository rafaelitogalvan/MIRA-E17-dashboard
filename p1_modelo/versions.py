"""Registro único de versiones propias (v0, v1) y referencias externas (M0)."""
from __future__ import annotations

from copy import deepcopy
from math import pi, sin
from typing import Any, Dict, List

from p1_modelo.core import Params, adler_equilibrium, simulate, summarize_service

REGISTRY: Dict[str, Dict[str, Any]] = {
    "v0": {
        "kind": "own",
        "semver": "0.1.0",
        "title": "Sincronizador semilla (Adler + Doppler)",
        "outputs": ["doppler_hz", "phase_rad"],
        "all_outputs": [
            "doppler_hz",
            "residual_doppler_hz",
            "phase_rad",
            "phase_wrapped_rad",
            "phase_slope_rad_s",
            "inside_static_threshold",
        ],
        "equations_latex": [
            r"d(t) = \sqrt{(vt)^2 + b^2}, \quad f_D(t) = -\frac{f_c}{c}\frac{v^2 t}{d(t)}",
            r"\frac{d\phi}{dt} = 2\pi \rho f_D(t) - K \sin(\phi)",
        ],
        "reason": "Separar el fenómeno dinámico de fase y el umbral de sincronización ante movilidad",
        "changes": "Modelo semilla inicial: geometría recta y ecuación diferencial de Adler integrada por RK4.",
        "exclusive_params": [],
    },
    "v1": {
        "kind": "own",
        "semver": "1.0.0",
        "title": "Enlace integrado MIRA (Fase + Propagación + Bloqueo)",
        "outputs": ["doppler_hz", "phase_rad", "margin_db", "rx_dbm"],
        "all_outputs": [
            "doppler_hz",
            "residual_doppler_hz",
            "phase_rad",
            "phase_wrapped_rad",
            "phase_slope_rad_s",
            "inside_static_threshold",
            "distance_m",
            "fspl_db",
            "gas_loss_db",
            "rain_loss_db",
            "obstacle_loss_db",
            "total_loss_db",
            "rx_dbm",
            "margin_db",
        ],
        "equations_latex": [
            r"L_{\text{FS}}(t) = 20\log_{10}\!\left(\frac{4\pi f_c d(t)}{c}\right)",
            r"L_{\text{total}} = L_{\text{FS}} + A_{\text{gases}} + A_{\text{lluvia}} + L_{\text{obs}} + L_{\text{otros}}",
            r"P_{\text{rx}} = P_{\text{tx}} + G_{\text{tx+rx}} - L_{\text{total}}, \quad M = P_{\text{rx}} - S_{\text{rx}}",
            r"\frac{d\phi}{dt} = 2\pi \rho f_D(t) - K \sin(\phi)",
        ],
        "reason": "Añadir balance de potencia, pérdidas atmosféricas ilustrativas, geometría de bloqueo y decisión operativa separada",
        "changes": "Incorpora balance de pérdidas, margen de potencia, bloqueo geométrico 2D LoS/NLoS e intervalos de pérdida/recuperación.",
        "exclusive_params": [
            "tx_dbm",
            "gains_db",
            "sensitivity_dbm",
            "gas_db_km",
            "rain_db_km",
            "obstacle_db",
            "other_loss_db",
            "obstacle_mode",
        ],
    },
    "lit-Adler1946": {
        "kind": "external",
        "semver": "externa",
        "title": "Modelo analítico de Adler (1946)",
        "outputs": ["equilibrium_rad"],
        "all_outputs": ["equilibrium_rad", "phase_rad"],
        "doi": "10.1109/JRPROC.1946.229930",
        "citation_apa": "Adler, R. (1946). A study of locking phenomena in oscillators. Proceedings of the IRE, 34(6), 351–357. https://doi.org/10.1109/JRPROC.1946.229930",
        "equations_latex": [
            r"\frac{d\phi}{dt} = 2\pi \Delta f_0 - K \sin(\phi), \quad |2\pi \Delta f_0| \le K \Rightarrow \phi_s = \arcsin\!\left(\frac{2\pi \Delta f_0}{K}\right)",
        ],
        "reason": "Contraste analítico publicado con frecuencia de desajuste constante",
        "changes": "Referencia externa publicada con Δf constante (sin variación temporal ni propagación RF).",
        "exclusive_params": [],
    },
}


def register(version_id: str, record: Dict[str, Any]) -> None:
    if not version_id or version_id in REGISTRY:
        raise ValueError("ID vacío o ya registrado")
    if not isinstance(record, dict) or not record.get("title") or not record.get("outputs"):
        raise ValueError("Registro incompleto")
    REGISTRY[version_id] = deepcopy(record)


def unregister(version_id: str) -> None:
    REGISTRY.pop(version_id, None)


def list_versions() -> List[Dict[str, Any]]:
    return [{"id": k, **deepcopy(v)} for k, v in REGISTRY.items()]


def comparable_outputs(left: str, right: str) -> List[str]:
    return sorted(set(REGISTRY[left]["outputs"]) & set(REGISTRY[right]["outputs"]))


def _simulate_lit_adler(p: Params) -> List[Dict[str, Any]]:
    """Evalúa el modelo de Adler (1946) usando como Δf constante el máximo |Δf_res| o el valor en t_final."""
    rows_v1 = simulate(p)
    # Para comparación directa con Doppler constante equivalente, se usa el Δf residual en el extremo de referencia
    # (o el promedio si es simétrico, para evitar trivialidad en t=0; tomamos el último instante o promedio |Δf_res|)
    ref_row = rows_v1[-1]
    df_const = ref_row["residual_doppler_hz"]
    eq = adler_equilibrium(df_const, p.gain_rad_s)
    count = len(rows_v1) - 1
    h = p.duration_s / max(1, count)
    phi = float(p.initial_phase_rad)
    out_rows: List[Dict[str, Any]] = []
    for i, r_ref in enumerate(rows_v1):
        slope = 2.0 * pi * df_const - p.gain_rad_s * sin(phi)
        out_rows.append(
            {
                "time_s": r_ref["time_s"],
                "doppler_hz": df_const / max(1e-12, p.residual_fraction) if p.residual_fraction > 0 else 0.0,
                "residual_doppler_hz": df_const,
                "phase_rad": phi,
                "phase_wrapped_rad": (phi + pi) % (2.0 * pi) - pi,
                "phase_slope_rad_s": slope,
                "equilibrium_rad": eq,
                "inside_static_threshold": abs(2.0 * pi * df_const) <= p.gain_rad_s,
            }
        )
        if i < count:
            def rhs_c(z: float) -> float:
                return 2.0 * pi * df_const - p.gain_rad_s * sin(z)
            k1 = rhs_c(phi)
            k2 = rhs_c(phi + h * k1 / 2.0)
            k3 = rhs_c(phi + h * k2 / 2.0)
            k4 = rhs_c(phi + h * k3)
            phi += h * (k1 + 2.0 * k2 + 2.0 * k3 + k4) / 6.0
    return out_rows


def simulate_version(version_id: str, p: Params) -> Dict[str, Any]:
    if version_id not in REGISTRY:
        raise ValueError(f"Versión desconocida: {version_id}")
    meta = REGISTRY[version_id]
    if version_id == "lit-Adler1946":
        rows = _simulate_lit_adler(p)
        return {
            "version_id": version_id,
            "meta": meta,
            "rows": rows,
            "summary": None,
        }
    rows = simulate(p)
    if version_id == "v0":
        v0_rows = [
            {
                "time_s": r["time_s"],
                "rx_x_m": r["rx_x_m"],
                "rx_y_m": r["rx_y_m"],
                "distance_m": r["distance_m"],
                "doppler_hz": r["doppler_hz"],
                "residual_doppler_hz": r["residual_doppler_hz"],
                "phase_rad": r["phase_rad"],
                "phase_wrapped_rad": r["phase_wrapped_rad"],
                "phase_slope_rad_s": r["phase_slope_rad_s"],
                "inside_static_threshold": r["inside_static_threshold"],
            }
            for r in rows
        ]
        return {
            "version_id": version_id,
            "meta": meta,
            "rows": v0_rows,
            "summary": summarize_service(rows, params=p),
        }
    return {
        "version_id": version_id,
        "meta": meta,
        "rows": rows,
        "summary": summarize_service(rows, params=p),
    }


def compare_versions(left_id: str, right_id: str, p: Params) -> Dict[str, Any]:
    """Compara dos versiones del registro bajo exactamente las mismas entradas comunes."""
    left_res = simulate_version(left_id, p)
    right_res = simulate_version(right_id, p)
    left_meta = REGISTRY[left_id]
    right_meta = REGISTRY[right_id]

    common_declared = comparable_outputs(left_id, right_id)
    left_all = set(left_meta.get("all_outputs", left_meta["outputs"]))
    right_all = set(right_meta.get("all_outputs", right_meta["outputs"]))
    common_numeric = sorted(
        k for k in (left_all & right_all)
        if isinstance(left_res["rows"][0].get(k), (int, float))
        and isinstance(right_res["rows"][0].get(k), (int, float))
    )

    diffs: Dict[str, float] = {}
    for key in common_numeric:
        diffs[key] = max(
            abs(float(a[key]) - float(b[key]))
            for a, b in zip(left_res["rows"], right_res["rows"])
        )

    max_abs_common = max(diffs.values()) if diffs else 0.0

    # Subsample for responsive UI plotting (<= 501 pts)
    def downsample(rlist: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
        stride = max(1, len(rlist) // 500)
        sel = rlist[::stride]
        if sel[-1] is not rlist[-1]:
            sel.append(rlist[-1])
        return sel

    return {
        "left": {
            "id": left_id,
            "meta": left_meta,
            "only_outputs": sorted(left_all - right_all),
            "rows": downsample(left_res["rows"]),
        },
        "right": {
            "id": right_id,
            "meta": right_meta,
            "only_outputs": sorted(right_all - left_all),
            "rows": downsample(right_res["rows"]),
        },
        "common_declared_outputs": common_declared,
        "common_numeric_outputs": common_numeric,
        "max_abs_diff_by_output": diffs,
        "max_abs_common_diff": max_abs_common,
        "identical_inputs": True,
    }
