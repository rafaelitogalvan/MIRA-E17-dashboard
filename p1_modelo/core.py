"""Núcleo científico MIRA E17.

Unidades SI; aproximación atmosférica y de obstáculos explícita sin tablas ITU-R completas.
Mantiene separadas la física de propagación (potencia/margen) y la dinámica auxiliar de fase (Adler).
"""
from __future__ import annotations

from dataclasses import dataclass, asdict, replace
from math import asin, cos, isfinite, log10, pi, sin, sqrt
from typing import Any, Dict, List, Optional, Tuple

C = 299792458.0


@dataclass(frozen=True)
class Params:
    """Parámetros físicos y numéricos de un escenario MIRA."""

    frequency_hz: float = 300e9
    speed_m_s: float = 3.0
    offset_m: float = 100.0
    gain_rad_s: float = 100.0
    residual_fraction: float = 1.0
    tx_dbm: float = 20.0
    gains_db: float = 60.0
    sensitivity_dbm: float = -70.0
    gas_db_km: float = 10.5
    rain_db_km: float = 0.0
    obstacle_db: float = 0.0
    other_loss_db: float = 0.0
    duration_s: float = 10.0
    step_s: float = 0.001
    start_time_s: float = 0.0
    initial_phase_rad: float = 0.0
    obstacle_mode: str = "constant"  # "constant" | "geometric_segment"
    obstacle_x_m: float = 0.0
    obstacle_y_m: float = 50.0
    obstacle_half_width_m: float = 2.0
    obstacle_half_depth_m: float = 8.0


def validate(p: Params) -> None:
    """Valida que los parámetros pertenezcan al dominio físico y numérico declarado."""
    numeric_vals = (
        p.frequency_hz,
        p.speed_m_s,
        p.offset_m,
        p.gain_rad_s,
        p.residual_fraction,
        p.tx_dbm,
        p.gains_db,
        p.sensitivity_dbm,
        p.gas_db_km,
        p.rain_db_km,
        p.obstacle_db,
        p.other_loss_db,
        p.duration_s,
        p.step_s,
        p.start_time_s,
        p.initial_phase_rad,
        p.obstacle_x_m,
        p.obstacle_y_m,
        p.obstacle_half_width_m,
        p.obstacle_half_depth_m,
    )
    if not all(isfinite(v) for v in numeric_vals):
        raise ValueError("Todos los parámetros numéricos deben ser finitos")
    if p.obstacle_mode not in ("constant", "geometric_segment"):
        raise ValueError("obstacle_mode debe ser 'constant' o 'geometric_segment'")
    if not (
        p.frequency_hz > 0
        and p.offset_m > 0
        and p.speed_m_s >= 0
        and p.gain_rad_s >= 0
        and 0 <= p.residual_fraction <= 1
        and p.duration_s > 0
        and 0 < p.step_s <= p.duration_s
        and p.gas_db_km >= 0
        and p.rain_db_km >= 0
        and p.obstacle_db >= 0
        and p.other_loss_db >= 0
        and p.obstacle_half_width_m > 0
        and p.obstacle_half_depth_m > 0
    ):
        raise ValueError("Parámetros fuera del dominio físico declarado")


def geometry(t: float, p: Params) -> Tuple[float, float]:
    """Calcula distancia d(t) [m] y Doppler f_D(t) [Hz] para Tx=(0,0), Rx=(v*t, b)."""
    d = sqrt((p.speed_m_s * t) ** 2 + p.offset_m ** 2)
    doppler = -(p.frequency_hz / C) * (p.speed_m_s ** 2) * t / d
    return d, doppler


def _segment_intersects_box(
    x1: float, y1: float, x2: float, y2: float,
    xmin: float, xmax: float, ymin: float, ymax: float,
) -> bool:
    """Algoritmo de Liang-Barsky para intersección exacta segmento-rectángulo en 2D."""
    dx = x2 - x1
    dy = y2 - y1
    p_vals = [-dx, dx, -dy, dy]
    q_vals = [x1 - xmin, xmax - x1, y1 - ymin, ymax - y1]
    u1, u2 = 0.0, 1.0
    for pk, qk in zip(p_vals, q_vals):
        if pk == 0.0:
            if qk < 0.0:
                return False
        else:
            r = qk / pk
            if pk < 0.0:
                if r > u2:
                    return False
                if r > u1:
                    u1 = r
            else:
                if r < u1:
                    return False
                if r < u2:
                    u2 = r
    return u1 <= u2


def obstacle_geometry_state(t: float, p: Params) -> Tuple[bool, float]:
    """Evalúa si el segmento LoS Tx->Rx intercepta el obstáculo y estima despeje lateral [m]."""
    rx_x = p.speed_m_s * t
    rx_y = p.offset_m
    if p.obstacle_mode == "constant":
        blocked = p.obstacle_db > 0.0
        return blocked, (0.0 if blocked else p.offset_m)

    xmin = p.obstacle_x_m - p.obstacle_half_width_m
    xmax = p.obstacle_x_m + p.obstacle_half_width_m
    ymin = p.obstacle_y_m - p.obstacle_half_depth_m
    ymax = p.obstacle_y_m + p.obstacle_half_depth_m
    blocked = _segment_intersects_box(0.0, 0.0, rx_x, rx_y, xmin, xmax, ymin, ymax)

    # Distancia transversal aproximada del centro del obstáculo al segmento Tx-Rx
    seg_len = sqrt(rx_x ** 2 + rx_y ** 2)
    if seg_len <= 0:
        return blocked, 0.0
    # Proyección del centro (ox, oy) sobre Tx->Rx
    dot = (p.obstacle_x_m * rx_x + p.obstacle_y_m * rx_y) / (seg_len ** 2)
    if dot < 0.0 or dot > 1.0:
        return blocked, p.obstacle_half_width_m
    proj_x = dot * rx_x
    proj_y = dot * rx_y
    perp_dist = sqrt((p.obstacle_x_m - proj_x) ** 2 + (p.obstacle_y_m - proj_y) ** 2)
    clearance = (-1.0 if blocked else 1.0) * abs(perp_dist - p.obstacle_half_width_m)
    return blocked, clearance


def link(t: float, p: Params, los_blocked: Optional[bool] = None) -> Dict[str, float]:
    """Balance de pérdidas y potencia recibida: L_tot = L_FS + A_gases + A_lluvia + L_obs + L_otros."""
    d, _ = geometry(t, p)
    fspl = 20.0 * log10(4.0 * pi * p.frequency_hz * d / C)
    gas_loss = p.gas_db_km * (d / 1000.0)
    rain_loss = p.rain_db_km * (d / 1000.0)
    if los_blocked is None:
        los_blocked, _ = obstacle_geometry_state(t, p)
    obs_loss = p.obstacle_db if (p.obstacle_mode == "constant" or los_blocked) else 0.0
    loss = fspl + gas_loss + rain_loss + obs_loss + p.other_loss_db
    rx = p.tx_dbm + p.gains_db - loss
    return {
        "distance_m": d,
        "fspl_db": fspl,
        "gas_loss_db": gas_loss,
        "rain_loss_db": rain_loss,
        "obstacle_loss_db": obs_loss,
        "other_loss_db": p.other_loss_db,
        "total_loss_db": loss,
        "rx_dbm": rx,
        "margin_db": rx - p.sensitivity_dbm,
    }


def adler_equilibrium(delta_f_hz: float, gain_rad_s: float) -> Optional[float]:
    """Equilibrio estable phi_s = arcsin(2*pi*Delta_f / K) para Delta_f constante."""
    if gain_rad_s <= 0 or abs(2.0 * pi * delta_f_hz) > gain_rad_s:
        return None
    return asin(2.0 * pi * delta_f_hz / gain_rad_s)


def wrap_phase(phi: float) -> float:
    """Envuelve la fase continua al intervalo [-pi, pi)."""
    return (phi + pi) % (2.0 * pi) - pi


def simulate(p: Params) -> List[Dict[str, Any]]:
    """Integra dphi/dt = 2*pi*rho*f_D(t) - K*sin(phi) con RK4 sobre [start_time_s, start_time_s + duration_s]."""
    validate(p)
    if p.gain_rad_s * p.step_s > 0.2:
        raise ValueError("Paso demasiado grande para la ganancia K; reduzca step_s")
    count = round(p.duration_s / p.step_s)
    if count > 200000:
        raise ValueError("Demasiados pasos (máximo 200000)")
    h = p.duration_s / count
    phi = float(p.initial_phase_rad)
    rows: List[Dict[str, Any]] = []

    def rhs(t_val: float, y_val: float) -> float:
        _, fd_val = geometry(t_val, p)
        return 2.0 * pi * p.residual_fraction * fd_val - p.gain_rad_s * sin(y_val)

    for i in range(count + 1):
        t = p.start_time_s + i * h
        d, fd = geometry(t, p)
        res_fd = p.residual_fraction * fd
        blocked, clearance = obstacle_geometry_state(t, p)
        power = link(t, p, los_blocked=blocked)
        slope = rhs(t, phi)
        threshold = abs(2.0 * pi * res_fd) <= p.gain_rad_s
        radial_speed = (p.speed_m_s ** 2) * t / d if d > 0 else 0.0
        direction = (
            "Estacionario"
            if p.speed_m_s == 0.0
            else "Mínima aproximación"
            if abs(radial_speed) < 1e-9
            else "Acercamiento"
            if radial_speed < 0.0
            else "Alejamiento"
        )
        rows.append(
            {
                "time_s": t,
                "rx_x_m": p.speed_m_s * t,
                "rx_y_m": p.offset_m,
                "radial_speed_m_s": radial_speed,
                "direction_label": direction,
                "doppler_hz": fd,
                "residual_doppler_hz": res_fd,
                "phase_rad": phi,
                "phase_wrapped_rad": wrap_phase(phi),
                "phase_slope_rad_s": slope,
                "inside_static_threshold": threshold,
                "equilibrium_rad": adler_equilibrium(res_fd, p.gain_rad_s),
                "los_blocked": blocked,
                "clearance_m": clearance,
                **power,
            }
        )
        if i < count:
            k1 = rhs(t, phi)
            k2 = rhs(t + h / 2.0, phi + h * k1 / 2.0)
            k3 = rhs(t + h / 2.0, phi + h * k2 / 2.0)
            k4 = rhs(t + h, phi + h * k3)
            phi += h * (k1 + 2.0 * k2 + 2.0 * k3 + k4) / 6.0
    return rows


def _extract_intervals(rows: List[Dict[str, Any]], flag_fn) -> List[Dict[str, float]]:
    """Extrae intervalos continuos [start_s, end_s] donde flag_fn(row) es True."""
    intervals: List[Dict[str, float]] = []
    start_t: Optional[float] = None
    last_t: Optional[float] = None
    for row in rows:
        active = bool(flag_fn(row))
        t_val = float(row["time_s"])
        if active and start_t is None:
            start_t = t_val
        elif not active and start_t is not None and last_t is not None:
            intervals.append(
                {
                    "start_s": start_t,
                    "end_s": last_t,
                    "duration_s": max(0.0, last_t - start_t),
                }
            )
            start_t = None
        last_t = t_val
    if start_t is not None and last_t is not None:
        intervals.append(
            {
                "start_s": start_t,
                "end_s": last_t,
                "duration_s": max(0.0, last_t - start_t),
            }
        )
    return intervals


def summarize_service(
    rows: List[Dict[str, Any]],
    slope_tolerance_rad_s: float = 1.0,
    params: Optional[Params] = None,
) -> Dict[str, Any]:
    """Criterio operativo exploratorio que separa potencia suficiente de sincronización dinámica.

    No equivale a garantía de enganche de un PLL físico real ni a disponibilidad de campo.
    """
    if not rows:
        raise ValueError("Trayectoria vacía")

    n_rows = len(rows)
    tail_start = max(0, int(0.8 * n_rows))
    tail = rows[tail_start:]

    all_turns = [int((r["phase_rad"] + pi) // (2.0 * pi)) for r in rows]
    slips_total = sum(a != b for a, b in zip(all_turns, all_turns[1:]))

    tail_turns = [int((r["phase_rad"] + pi) // (2.0 * pi)) for r in tail]
    slips_tail = sum(a != b for a, b in zip(tail_turns, tail_turns[1:]))

    max_slope_tail = max(abs(r["phase_slope_rad_s"]) for r in tail)
    max_abs_res_fd = max(abs(r["residual_doppler_hz"]) for r in rows)
    critical_gain_static = 2.0 * pi * max_abs_res_fd

    min_margin = min(r["margin_db"] for r in rows)
    max_margin = max(r["margin_db"] for r in rows)
    power_ok = all(r["margin_db"] >= 0.0 for r in rows)
    static_ok_all = all(bool(r["inside_static_threshold"]) for r in rows)
    sync_ok = slips_tail == 0 and max_slope_tail <= slope_tolerance_rad_s

    power_outage_intervals = _extract_intervals(rows, lambda r: r["margin_db"] < 0.0)
    static_outage_intervals = _extract_intervals(rows, lambda r: not r["inside_static_threshold"])
    los_blocked_intervals = _extract_intervals(rows, lambda r: bool(r.get("los_blocked", False)))
    dynamic_slip_intervals = _extract_intervals(
        rows, lambda r: abs(r["phase_slope_rad_s"]) > slope_tolerance_rad_s
    )

    total_horizon = max(1e-12, float(rows[-1]["time_s"]) - float(rows[0]["time_s"]))
    power_outage_pct = 100.0 * sum(iv["duration_s"] for iv in power_outage_intervals) / total_horizon
    static_outage_pct = 100.0 * sum(iv["duration_s"] for iv in static_outage_intervals) / total_horizon

    # Diagnóstico explícito de separación entre umbral estático y dinámica
    if static_ok_all and sync_ok:
        dynamic_regime = "Enganche sostenido dentro del umbral estático"
    elif static_ok_all and not sync_ok:
        dynamic_regime = "Dentro del umbral estático pero con relajación lenta o deslizamiento transitorio"
    elif (not static_ok_all) and sync_ok:
        dynamic_regime = "Excursión transitoria fuera del umbral estático con recuperación en cola"
    else:
        dynamic_regime = "Pérdida dinámica de sincronización (fuera de umbral y/o deslizamientos)"

    recommendations: List[Dict[str, str]] = []
    if not power_ok:
        deficit = abs(min_margin)
        recommendations.append(
            {
                "eje": "Potencia y pérdidas",
                "accion": f"Aumentar presupuesto en al menos {deficit:.2f} dB (P_tx, G_tx+G_rx) o reducir distancia/obstáculo.",
                "limitacion": "Subir la ganancia K del sincronizador NO recupera potencia recibida; además, el modelo atmosférico actual usa coeficientes ilustrativos, no tablas ITU-R completas.",
            }
        )
    if not sync_ok or not static_ok_all:
        k_req = critical_gain_static
        recommendations.append(
            {
                "eje": "Sincronización y movilidad",
                "accion": f"Incrementar ganancia del lazo K por encima de {k_req:.1f} rad/s, reducir velocidad v, aumentar despeje b o reducir Doppler residual ρ.",
                "limitacion": "K_c = 2π·max|Δf_res| solo garantiza existencia de equilibrio para Δf constante; con Doppler variable un cruce breve puede o no producir deslizamientos según la fase previa y el modelo de Adler de primer orden no representa filtros de lazo reales de orden superior.",
            }
        )
    if not recommendations:
        recommendations.append(
            {
                "eje": "Operación nominal en el horizonte",
                "accion": f"Margen mínimo +{min_margin:.2f} dB y sin deslizamientos en el último 20 % (|dφ/dt| ≤ {max_slope_tail:.3f} rad/s).",
                "limitacion": "Validez condicionada a los supuestos del escenario (trayectoria rectilínea, coeficientes atmosféricos ilustrativos y ausencia de mediciones propias de Santa Marta).",
            }
        )

    k_val = params.gain_rad_s if params is not None else None
    locking_margin_hz = (k_val / (2.0 * pi) - max_abs_res_fd) if k_val is not None else None

    return {
        "power_ok_all_horizon": power_ok,
        "sync_ok_last_20_percent": sync_ok,
        "static_threshold_ok_all": static_ok_all,
        "phase_slips_total": slips_total,
        "phase_slips_last_20_percent": slips_tail,
        "max_phase_slope_last_20_percent_rad_s": max_slope_tail,
        "min_margin_db": min_margin,
        "max_margin_db": max_margin,
        "max_abs_residual_doppler_hz": max_abs_res_fd,
        "critical_gain_static_rad_s": critical_gain_static,
        "locking_margin_hz": locking_margin_hz,
        "power_outage_intervals": power_outage_intervals,
        "power_outage_pct": power_outage_pct,
        "static_outage_intervals": static_outage_intervals,
        "static_outage_pct": static_outage_pct,
        "los_blocked_intervals": los_blocked_intervals,
        "dynamic_slip_intervals": dynamic_slip_intervals,
        "dynamic_regime": dynamic_regime,
        "recommendations": recommendations,
        "service_exploratory": power_ok and sync_ok,
        "criterion": "potencia >= umbral todo el horizonte; sin deslizamientos y |dphi/dt|<=tolerancia en ultimo 20 %",
    }


def params_to_dict(p: Params) -> Dict[str, Any]:
    return asdict(p)


def sweep_atmosphere_and_geometry(p: Params) -> Dict[str, Any]:
    """Barridos paramétricos reales de lluvia supuesta γ_R y despeje lateral b (fuente única Core)."""
    validate(p)
    t_eval = p.start_time_s + p.duration_s
    t_ref = 0.0 if p.start_time_s <= 0.0 <= t_eval else p.start_time_s

    rain_rates = [float(i * 5) for i in range(17)]  # 0..80 dB/km
    rain_sweep = []
    for gr in rain_rates:
        pr = replace(p, rain_db_km=gr)
        lk0 = link(t_ref, pr)
        lke = link(t_eval, pr)
        rain_sweep.append(
            {
                "rain_db_km": gr,
                "margin_closest_db": lk0["margin_db"],
                "margin_end_db": lke["margin_db"],
                "rain_loss_closest_db": lk0["rain_loss_db"],
                "total_loss_closest_db": lk0["total_loss_db"],
            }
        )

    b_min = max(10.0, p.offset_m * 0.2)
    b_max = max(600.0, p.offset_m * 2.0)
    n_b = 25
    b_sweep = []
    for idx in range(n_b):
        b_val = b_min + (b_max - b_min) * (idx / (n_b - 1))
        pb = replace(p, offset_m=b_val)
        lk = link(t_ref, pb)
        # Máximo Doppler residual en los extremos o horizonte muestreado
        max_abs_res_fd = 0.0
        for s_idx in range(41):
            ts = pb.start_time_s + pb.duration_s * (s_idx / 40.0)
            _, fd = geometry(ts, pb)
            max_abs_res_fd = max(max_abs_res_fd, abs(pb.residual_fraction * fd))
        k_crit = 2.0 * pi * max_abs_res_fd
        b_sweep.append(
            {
                "offset_m": b_val,
                "fspl_db": lk["fspl_db"],
                "gas_loss_db": lk["gas_loss_db"],
                "rain_loss_db": lk["rain_loss_db"],
                "margin_closest_db": lk["margin_db"],
                "critical_gain_rad_s": k_crit,
                "max_residual_doppler_hz": max_abs_res_fd,
            }
        )

    return {
        "t_ref_s": t_ref,
        "t_end_s": t_eval,
        "rain_sweep": rain_sweep,
        "offset_sweep": b_sweep,
    }
