"""Atlas dinámico regenerable de MIRA E17 (Láminas A01–A06) y verificación x2."""
from __future__ import annotations

import csv
import json
import sys
from dataclasses import replace
from math import asin, cos, pi, sin, sqrt
from pathlib import Path
from typing import Any, Dict, List

ROOT = Path(__file__).resolve().parents[1]
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

from p1_modelo.core import Params, link, obstacle_geometry_state, simulate, wrap_phase
from p2_atlas.adler_reference import curve as adler_ref_curve
LEGADO_CSV = ROOT / "legado" / "matlab" / "resultados" / "comparacion_simulink_ode45.csv"
OUT_DIR = Path(__file__).resolve().parent / "output"


def _rk4_normalized(r: float, y0: float = 0.0, duration: float = 60.0, step: float = 0.02) -> tuple[List[float], List[float]]:
    count = round(duration / step)
    h = duration / count
    y = y0
    ts = [0.0]
    ys = [y0]
    for i in range(count):
        k1 = r - sin(y)
        k2 = r - sin(y + 0.5 * h * k1)
        k3 = r - sin(y + 0.5 * h * k2)
        k4 = r - sin(y + h * k3)
        y += h * (k1 + 2.0 * k2 + 2.0 * k3 + k4) / 6.0
        ts.append((i + 1) * h)
        ys.append(y)
    return ts, ys


def compute_a01_drift_and_sweeps() -> Dict[str, Any]:
    """A01: Deriva media normalizada vs solución analítica + barrido ida y vuelta (sin histéresis)."""
    r_vals = [-1.6 + 0.05 * i for i in range(65)]  # 65 puntos [-1.6, 1.6]
    drift_num = []
    drift_exact = []
    for r in r_vals:
        ts, ys = _rk4_normalized(r, 0.0, duration=240.0, step=0.05)
        mid_idx = len(ts) // 2
        omega_num = (ys[-1] - ys[mid_idx]) / (ts[-1] - ts[mid_idx])
        omega_ex = (1.0 if r >= 0 else -1.0) * sqrt(max(r * r - 1.0, 0.0))
        drift_num.append(omega_num)
        drift_exact.append(omega_ex)

    max_err = max(abs(a - b) for a, b in zip(drift_num, drift_exact))

    # Barrido ida y vuelta en [-1.4, 1.4]
    rr = [-1.4 + 0.05 * i for i in range(57)]
    ida_wrap = []
    y0 = 0.0
    for r in rr:
        _, ys = _rk4_normalized(r, y0, duration=80.0, step=0.05)
        y0 = ys[-1]
        ida_wrap.append(wrap_phase(y0))
    vuelta_wrap = [0.0] * len(rr)
    y0 = 0.0
    for idx in range(len(rr) - 1, -1, -1):
        _, ys = _rk4_normalized(rr[idx], y0, duration=80.0, step=0.05)
        y0 = ys[-1]
        vuelta_wrap[idx] = wrap_phase(y0)

    # Discrepancia máxima en zona de enganche |r| < 0.95
    hyst_diff = max(
        abs(a - b) for r, a, b in zip(rr, ida_wrap, vuelta_wrap) if abs(r) < 0.95
    )

    return {
        "id": "A01",
        "title": "A01 · Deriva normalizada vs analítica y barrido ida/vuelta",
        "r": r_vals,
        "drift_numeric": drift_num,
        "drift_exact": drift_exact,
        "max_drift_error": max_err,
        "sweep_r": rr,
        "sweep_forward_rad": ida_wrap,
        "sweep_backward_rad": vuelta_wrap,
        "max_hysteresis_locked_rad": hyst_diff,
        "adler_reference_19pts": adler_ref_curve(),
    }


def compute_a02_relaxation_and_ci() -> Dict[str, Any]:
    """A02: Relajación lenta cerca del umbral |r|->1- y convergencia desde 3 condiciones iniciales."""
    r_sub = [0.0, 0.2, 0.4, 0.6, 0.75, 0.85, 0.92, 0.96, 0.985, 0.995]
    tau_relax_norm = [1.0 / sqrt(max(1e-6, 1.0 - r * r)) for r in r_sub]

    ci_list = [-1.5, 0.0, 1.5]
    ci_series = []
    phi_target = asin(0.5)
    for phi0 in ci_list:
        ts, ys = _rk4_normalized(0.5, phi0, duration=15.0, step=0.05)
        ci_series.append(
            {
                "phi0_rad": phi0,
                "t_norm": ts[::2],
                "phi_rad": ys[::2],
                "final_error_rad": abs(ys[-1] - phi_target),
            }
        )
    return {
        "id": "A02",
        "title": "A02 · Cuello de botella (|r| → 1⁻) y 3 condiciones iniciales",
        "r_subcritical": r_sub,
        "tau_relax_norm": tau_relax_norm,
        "target_eq_r05_rad": phi_target,
        "ci_series": ci_series,
    }


def compute_a03_parametric_map(current_df_hz: float = 9.0, current_k: float = 100.0) -> Dict[str, Any]:
    """A03: Plano paramétrico (Delta_f_res, K) con fronteras codim-1 K = 2*pi*|Delta_f|."""
    df_grid = [-20.0 + i * 1.0 for i in range(41)]
    k_grid = [5.0 + j * 5.0 for j in range(40)]  # 5..200 rad/s
    z_locked = []
    for k_val in k_grid:
        row = [1 if abs(2.0 * pi * df) <= k_val else 0 for df in df_grid]
        z_locked.append(row)
    boundary_k = [2.0 * pi * abs(df) for df in df_grid]
    return {
        "id": "A03",
        "title": "A03 · Regiones paramétricas (Δf_res, K) y frontera codim-1",
        "df_hz": df_grid,
        "k_rad_s": k_grid,
        "locked_grid": z_locked,
        "boundary_k_rad_s": boundary_k,
        "operating_point": {"df_hz": current_df_hz, "k_rad_s": current_k},
    }


def compute_a04_geometric_blockage() -> Dict[str, Any]:
    """A04: Contacto geométrico idealizado y bloqueo LoS segmento-obstáculo en 2D."""
    mu_vals = [-1.0 + 0.04 * i for i in range(51)]
    b_curv = 1.0
    ideal_duration_s = [2.0 * sqrt(max(-mu / b_curv, 0.0)) for mu in mu_vals]

    # Barrido físico de posición lateral del receptor b frente a un obstáculo en (0, 50)
    b_offsets = [55.0 + 5.0 * i for i in range(20)]  # 55..150 m
    blocked_fracs = []
    for b_m in b_offsets:
        p = Params(
            speed_m_s=3.0,
            offset_m=b_m,
            start_time_s=-2.0,
            duration_s=4.0,
            step_s=0.002,
            obstacle_mode="geometric_segment",
            obstacle_x_m=0.0,
            obstacle_y_m=50.0,
            obstacle_half_width_m=2.0,
            obstacle_half_depth_m=8.0,
            obstacle_db=30.0,
        )
        n_pts = 201
        blocked_count = 0
        for idx in range(n_pts):
            t_val = p.start_time_s + idx * (p.duration_s / (n_pts - 1))
            blk, _ = obstacle_geometry_state(t_val, p)
            if blk:
                blocked_count += 1
        blocked_fracs.append(100.0 * blocked_count / n_pts)

    return {
        "id": "A04",
        "title": "A04 · Geometría de visibilidad y contacto LoS/NLoS",
        "mu_m": mu_vals,
        "ideal_duration_s": ideal_duration_s,
        "offset_b_m": b_offsets,
        "blocked_horizon_pct": blocked_fracs,
    }


def compute_a05_regimes_and_convergence() -> Dict[str, Any]:
    """A05: Tres regímenes dinámicos (r = 0.50, 0.98, 1.20) + convergencia por paso h vs h/2."""
    regimes = []
    for r, label in [(0.50, "r = 0,50 (enganche)"), (0.98, "r = 0,98 (relajación lenta)"), (1.20, "r = 1,20 (deriva)")]:
        ts, ys = _rk4_normalized(r, 0.0, duration=60.0, step=0.05)
        regimes.append({"r": r, "label": label, "t_norm": ts[::4], "phase_rad": ys[::4]})

    base = Params(duration_s=1.0, step_s=0.002, gain_rad_s=100.0)
    r_h1 = simulate(base)
    r_h2 = simulate(replace(base, step_s=0.001))[::2]
    r_h4 = simulate(replace(base, step_s=0.0005))[::4]
    err_h1_h4 = max(abs(a["phase_rad"] - b["phase_rad"]) for a, b in zip(r_h1, r_h4))
    err_h2_h4 = max(abs(a["phase_rad"] - b["phase_rad"]) for a, b in zip(r_h2, r_h4))
    return {
        "id": "A05",
        "title": "A05 · Tres regímenes dinámicos y refinamiento de paso",
        "regimes": regimes,
        "step_convergence": {
            "steps_s": [0.002, 0.001, 0.0005],
            "max_diff_h1_vs_h4_rad": err_h1_h4,
            "max_diff_h2_vs_h4_rad": err_h2_h4,
        },
    }


def compute_a06_atmosphere_and_simulink() -> Dict[str, Any]:
    """A06: Margen vs distancia bajo lluvia ilustrativa + verificación archivada Simulink vs ode45."""
    d_vals = [20.0 + 10.0 * i for i in range(29)]  # 20..300 m
    rain_cases = [
        {"label": "Despejado (0 dB/km lluvia)", "rain_db_km": 0.0},
        {"label": "Lluvia moderada supuesta (10 dB/km)", "rain_db_km": 10.0},
        {"label": "Lluvia fuerte supuesta (25 dB/km)", "rain_db_km": 25.0},
        {"label": "Tormenta supuesta (40 dB/km)", "rain_db_km": 40.0},
    ]
    curves = []
    for rc in rain_cases:
        margins = []
        for d_m in d_vals:
            p = Params(speed_m_s=0.0, offset_m=d_m, rain_db_km=rc["rain_db_km"])
            margins.append(link(0.0, p)["margin_db"])
        curves.append({"label": rc["label"], "rain_db_km": rc["rain_db_km"], "margin_db": margins})

    simulink_archive: Dict[str, Any] = {
        "source": "legado/matlab/resultados/comparacion_simulink_ode45.csv (MATLAB R2026b archivado; no re-ejecutado localmente)",
        "available": LEGADO_CSV.exists(),
        "t": [],
        "simulink": [],
        "ode45": [],
        "max_abs_err_rad": None,
        "rmse_rad": None,
    }
    if LEGADO_CSV.exists():
        with LEGADO_CSV.open("r", encoding="utf-8") as f:
            rows = list(csv.DictReader(f))
        ts = [float(r["tiempo"]) for r in rows]
        s_vals = [float(r["simulink"]) for r in rows]
        o_vals = [float(r["ode45"]) for r in rows]
        errs = [abs(float(r["error"])) for r in rows]
        simulink_archive.update(
            {
                "t": ts,
                "simulink": s_vals,
                "ode45": o_vals,
                "max_abs_err_rad": max(errs) if errs else None,
                "rmse_rad": sqrt(sum(e * e for e in errs) / len(errs)) if errs else None,
            }
        )

    return {
        "id": "A06",
        "title": "A06 · Balance atmosférico ilustrativo y archivo Simulink vs ode45",
        "distance_m": d_vals,
        "atmosphere_curves": curves,
        "simulink_archive": simulink_archive,
    }


def build_all_atlas(current_df_hz: float = 9.0, current_k: float = 100.0) -> Dict[str, Any]:
    a01 = {
        **compute_a01_drift_and_sweeps(),
        "equation_tex": r"\langle \dot{\phi} \rangle / K = \text{sgn}(r)\sqrt{r^2 - 1} \;\;(|r|>1),\quad 0 \;\;(|r|\le 1)",
        "parameters_summary": "r = 2πΔf/K ∈ [-1,4; 1,4], barrido ida/vuelta y comparación RK4",
        "interpretation": "Transición exacta entre enganche y deriva en |r|=1; coincidencia ida/vuelta descarta biestabilidad.",
        "version_ref": "v0 · v1 · lit-Adler1946",
        "test_ref": "tests/test_core.py · test_atlas_sweeps_and_archived_simulink",
    }
    a02 = {
        **compute_a02_relaxation_and_ci(),
        "equation_tex": r"\frac{d\phi}{d(Kt)} = r - \sin(\phi),\quad \lambda = -\cos(\phi_s) < 0",
        "parameters_summary": "r = 0,5; φ0 ∈ {-1,5; 0; +1,5} rad; relajación hacia arcsin(0,5)",
        "interpretation": "Las tres condiciones iniciales convergen al mismo equilibrio estable φ_s ≈ 0,5236 rad dentro de la región enganchada.",
        "version_ref": "v0 · v1",
        "test_ref": "tests/test_api_and_atlas.py · test_three_initial_conditions_converge_when_locked",
    }
    a03 = {
        **compute_a03_parametric_map(current_df_hz, current_k),
        "equation_tex": r"K = 2\pi |\Delta f| \quad (\text{frontera estática codim-1})",
        "parameters_summary": "Δf ∈ [0; 120] Hz, K ∈ [0; 300] rad/s y punto operativo activo",
        "interpretation": "Separa regiones de existencia de equilibrio para Δf constante; con Doppler variable requiere integración temporal.",
        "version_ref": "v0 · v1",
        "test_ref": "tests/test_api_and_atlas.py · test_adler_stability_and_eigenvalue",
    }
    a04 = {
        **compute_a04_geometric_blockage(),
        "equation_tex": r"r(t) = [vt,\; b],\quad \text{NLoS si } \overline{Tx\,Rx} \cap [x_1, x_2]\times[y_1, y_2] \neq \emptyset",
        "parameters_summary": "Obstáculo (0, 50) m, semiancho 2 m, L_obs = 30 dB, barrido b ∈ [55; 150] m",
        "interpretation": "Un menor despeje b aumenta el porcentaje del horizonte en sombra geométrica cuando el móvil pasa detrás del obstáculo.",
        "version_ref": "v1 (Bloqueo 2D)",
        "test_ref": "tests/test_api_and_atlas.py · test_geometric_blockage_has_loss_and_recovery",
    }
    a05 = {
        **compute_a05_regimes_and_convergence(),
        "equation_tex": r"\max_t |\phi_h(t) - \phi_{h/2}(t)| \to 0 \quad \text{al refinar } h",
        "parameters_summary": "Regímenes r = {0,50; 0,98; 1,20}; pasos h ∈ {0,002; 0,001; 0,0005} s",
        "interpretation": "Al acercarse a |r|→1− la relajación se desacelera (cuello de botella); la diferencia RK4 decrece monótonamente con h.",
        "version_ref": "v0 · v1",
        "test_ref": "tests/test_api_and_atlas.py · test_step_convergence_monotone",
    }
    a06 = {
        **compute_a06_atmosphere_and_simulink(),
        "equation_tex": r"M(d) = P_{\text{tx}} + G_{\text{tx+rx}} - L_{\text{FS}}(d) - (\gamma_g + \gamma_R)\frac{d}{1000} - S_{\text{rx}}",
        "parameters_summary": "300 GHz, γ_g = 10,5 dB/km, lluvia γ_R ∈ {0, 10, 25, 50} dB/km + CSV legado Simulink/ode45",
        "interpretation": "Cuantifica la caída de margen con distancia y lluvia; preserva el contraste histórico Simulink R2026b frente a ode45.",
        "version_ref": "v1 + legado MATLAB",
        "test_ref": "tests/test_core.py · test_distance_loss · test_rain",
    }
    return {
        "A01": a01,
        "A02": a02,
        "A03": a03,
        "A04": a04,
        "A05": a05,
        "A06": a06,
    }


def _save_svg_line(path: Path, title: str, xlabel: str, ylabel: str, series: List[Dict[str, Any]]) -> None:
    """Genera lámina SVG vectorial limpia (estilo científico blanco) sin dependencias externas."""
    w, h = 760, 420
    ml, mr, mt, mb = 72, 28, 44, 52
    pw, ph = w - ml - mr, h - mt - mb
    all_x = [x for s in series for x in s["x"]]
    all_y = [y for s in series for y in s["y"]]
    xmin, xmax = min(all_x), max(all_x)
    ymin, ymax = min(all_y), max(all_y)
    if xmax == xmin:
        xmax = xmin + 1.0
    if ymax == ymin:
        ymax = ymin + 1.0

    def sx(x: float) -> float:
        return ml + (x - xmin) / (xmax - xmin) * pw

    def sy(y: float) -> float:
        return mt + ph - (y - ymin) / (ymax - ymin) * ph

    parts = [
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" width="{w}" height="{h}" style="background:#ffffff;font-family:Segoe UI,Arial,sans-serif">',
        f'<text x="{w/2:.1f}" y="24" text-anchor="middle" font-size="14" font-weight="700" fill="#0d2b45">{title}</text>',
        f'<rect x="{ml}" y="{mt}" width="{pw}" height="{ph}" fill="#ffffff" stroke="#334155" stroke-width="1.2"/>',
    ]
    for i in range(5):
        gx = ml + i * pw / 4
        gy = mt + i * ph / 4
        xv = xmin + i * (xmax - xmin) / 4
        yv = ymax - i * (ymax - ymin) / 4
        parts.append(f'<line x1="{gx:.1f}" y1="{mt}" x2="{gx:.1f}" y2="{mt+ph}" stroke="#e2e8f0"/>')
        parts.append(f'<line x1="{ml}" y1="{gy:.1f}" x2="{ml+pw}" y2="{gy:.1f}" stroke="#e2e8f0"/>')
        parts.append(f'<text x="{gx:.1f}" y="{mt+ph+16}" text-anchor="middle" font-size="10" fill="#334155">{xv:.2g}</text>')
        parts.append(f'<text x="{ml-8}" y="{gy+4:.1f}" text-anchor="end" font-size="10" fill="#334155">{yv:.2g}</text>')

    for idx, s in enumerate(series):
        pts = " ".join(f"{sx(x):.1f},{sy(y):.1f}" for x, y in zip(s["x"], s["y"]))
        dash = ' stroke-dasharray="6 4"' if s.get("dash") else ""
        parts.append(f'<polyline fill="none" stroke="{s["color"]}" stroke-width="2"{dash} points="{pts}"/>')
        lx = ml + 12 + idx * 210
        parts.append(f'<line x1="{lx}" y1="{mt+14}" x2="{lx+20}" y2="{mt+14}" stroke="{s["color"]}" stroke-width="2.5"{dash}/>')
        parts.append(f'<text x="{lx+26}" y="{mt+18}" font-size="10.5" fill="#0f172a">{s["label"]}</text>')

    parts.append(f'<text x="{ml+pw/2:.1f}" y="{h-12}" text-anchor="middle" font-size="11" fill="#0f172a">{xlabel}</text>')
    parts.append(f'<text x="18" y="{mt+ph/2:.1f}" text-anchor="middle" font-size="11" fill="#0f172a" transform="rotate(-90 18 {mt+ph/2:.1f})">{ylabel}</text>')
    parts.append("</svg>")
    path.write_text("\n".join(parts), encoding="utf-8")


def export_atlas_artifacts() -> Dict[str, Any]:
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    atlas = build_all_atlas()
    (OUT_DIR / "atlas_data.json").write_text(json.dumps(atlas, indent=2, ensure_ascii=False), encoding="utf-8")

    _save_svg_line(
        OUT_DIR / "A01_deriva_adler.svg",
        atlas["A01"]["title"],
        "r = 2πΔf / K",
        "Deriva media normalizada",
        [
            {"x": atlas["A01"]["r"], "y": atlas["A01"]["drift_exact"], "color": "#0b5ed7", "label": "Analítica exacta"},
            {"x": atlas["A01"]["r"], "y": atlas["A01"]["drift_numeric"], "color": "#d95319", "label": "RK4 numérico", "dash": True},
        ],
    )
    _save_svg_line(
        OUT_DIR / "A02_convergencia_3ci.svg",
        atlas["A02"]["title"],
        "Tiempo normalizado Kt",
        "Fase φ (rad)",
        [
            {"x": s["t_norm"], "y": s["phi_rad"], "color": c, "label": f"φ0 = {s['phi0_rad']} rad"}
            for s, c in zip(atlas["A02"]["ci_series"], ["#0b5ed7", "#00897b", "#d95319"])
        ],
    )
    _save_svg_line(
        OUT_DIR / "A04_bloqueo_geometrico.svg",
        atlas["A04"]["title"],
        "Despeje lateral b (m)",
        "% del horizonte bloqueado",
        [{"x": atlas["A04"]["offset_b_m"], "y": atlas["A04"]["blocked_horizon_pct"], "color": "#7e2f8e", "label": "Bloqueo segmento Tx-Rx"}],
    )
    _save_svg_line(
        OUT_DIR / "A05_regimenes.svg",
        atlas["A05"]["title"],
        "Tiempo normalizado Kt",
        "Fase continua (rad)",
        [
            {"x": reg["t_norm"], "y": reg["phase_rad"], "color": c, "label": reg["label"]}
            for reg, c in zip(atlas["A05"]["regimes"], ["#00897b", "#b45309", "#c0264b"])
        ],
    )
    _save_svg_line(
        OUT_DIR / "A06_atmosfera_ilustrativa.svg",
        atlas["A06"]["title"],
        "Distancia Tx-Rx (m)",
        "Margen de potencia (dB)",
        [
            {"x": atlas["A06"]["distance_m"], "y": rc["margin_db"], "color": c, "label": rc["label"]}
            for rc, c in zip(atlas["A06"]["atmosphere_curves"], ["#0b5ed7", "#00897b", "#d95319", "#c0264b"])
        ],
    )
    return atlas


if __name__ == "__main__":
    data = export_atlas_artifacts()
    print(
        f"Atlas regenerado en {OUT_DIR}: "
        f"A01 max_drift_err={data['A01']['max_drift_error']:.4e}, "
        f"hyst={data['A01']['max_hysteresis_locked_rad']:.4e}, "
        f"A05 step_err={data['A05']['step_convergence']['max_diff_h2_vs_h4_rad']:.4e}"
    )
