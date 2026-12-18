"""Cálculos atmosféricos verificados ITU-R P.838-3 y estado documentado de ITU-R P.676-13.

Implementa de forma exacta las Tablas 1 a 4 de la Recomendación ITU-R P.838-3 (2005)
para atenuación específica por lluvia (γ_R = k · R^α, válida para 1 a 1000 GHz).
Para gases atmosféricos (ITU-R P.676-13), expone el alcance metodológico y mantiene la tasa
de gases configurable como aproximación explícita hasta importar las tablas espectroscópicas completas.
"""
from __future__ import annotations

from math import cos, exp, log10, radians
from typing import Any, Dict, List

# ITU-R P.838-3 (2005) · Tabla 1: Coeficientes para k_H (Polarización horizontal)
_KH_TERMS = (
    (-5.33980, -0.10008, 1.13098),
    (-0.35351, 1.26970, 0.45400),
    (-0.23789, 0.86036, 0.15354),
    (-0.94158, 0.64552, 0.16817),
)
_KH_LIN = (-0.18961, 0.71147)

# ITU-R P.838-3 (2005) · Tabla 2: Coeficientes para k_V (Polarización vertical)
_KV_TERMS = (
    (-3.80595, 0.56934, 0.81061),
    (-3.44965, -0.22911, 0.51059),
    (-0.39902, 0.73042, 0.11899),
    (0.50167, 1.07319, 0.27195),
)
_KV_LIN = (-0.16398, 0.63297)

# ITU-R P.838-3 (2005) · Tabla 3: Coeficientes para alpha_H (Polarización horizontal)
_AH_TERMS = (
    (-0.14318, 1.82442, -0.55187),
    (0.29591, 0.77564, 0.19822),
    (0.32177, 0.63773, 0.13164),
    (-5.37610, -0.96230, 1.47828),
    (16.1721, -3.29980, 3.43990),
)
_AH_LIN = (0.67849, -1.95537)

# ITU-R P.838-3 (2005) · Tabla 4: Coeficientes para alpha_V (Polarización vertical)
_AV_TERMS = (
    (-0.07771, 2.33840, -0.76284),
    (0.56727, 0.95545, 0.54039),
    (-0.20238, 1.14520, 0.26809),
    (-48.2991, 0.791669, 0.116226),
    (48.5833, 0.791459, 0.116479),
)
_AV_LIN = (-0.053739, 0.83433)


def _eval_log10_k(logf: float, terms: tuple, lin: tuple) -> float:
    total = sum(a * exp(-(((logf - b) / c) ** 2)) for a, b, c in terms)
    return 10.0 ** (total + lin[0] * logf + lin[1])


def _eval_alpha(logf: float, terms: tuple, lin: tuple) -> float:
    total = sum(a * exp(-(((logf - b) / c) ** 2)) for a, b, c in terms)
    return total + lin[0] * logf + lin[1]


def p838_3_coeffs(
    frequency_ghz: float,
    tilt_deg: float = 0.0,
    elevation_deg: float = 0.0,
) -> Dict[str, float]:
    """Calcula k y alpha según ITU-R P.838-3 (1 <= f <= 1000 GHz).

    tilt_deg: 0° = horizontal, 90° = vertical, 45° = circular.
    """
    if not (1.0 <= frequency_ghz <= 1000.0):
        raise ValueError("ITU-R P.838-3 solo es válido entre 1 GHz y 1000 GHz")
    if not (0.0 <= abs(elevation_deg) <= 90.0):
        raise ValueError("El ángulo de elevación debe estar en [-90°, 90°]")

    logf = log10(frequency_ghz)
    kh = _eval_log10_k(logf, _KH_TERMS, _KH_LIN)
    kv = _eval_log10_k(logf, _KV_TERMS, _KV_LIN)
    ah = _eval_alpha(logf, _AH_TERMS, _AH_LIN)
    av = _eval_alpha(logf, _AV_TERMS, _AV_LIN)

    c_th2 = cos(radians(elevation_deg)) ** 2
    c_2tau = cos(radians(2.0 * tilt_deg))
    k = (kh + kv + (kh - kv) * c_th2 * c_2tau) / 2.0
    alpha = (kh * ah + kv * av + (kh * ah - kv * av) * c_th2 * c_2tau) / (2.0 * k)

    return {
        "frequency_ghz": frequency_ghz,
        "tilt_deg": tilt_deg,
        "elevation_deg": elevation_deg,
        "k_H": kh,
        "k_V": kv,
        "alpha_H": ah,
        "alpha_V": av,
        "k": k,
        "alpha": alpha,
    }


def p838_3_specific_attenuation(
    frequency_ghz: float,
    rain_rate_mm_h: float,
    tilt_deg: float = 0.0,
    elevation_deg: float = 0.0,
) -> Dict[str, Any]:
    """Calcula γ_R = k · R^α [dB/km] según ITU-R P.838-3 (2005)."""
    if rain_rate_mm_h < 0.0:
        raise ValueError("La intensidad de lluvia R (mm/h) no puede ser negativa")
    coeffs = p838_3_coeffs(frequency_ghz, tilt_deg=tilt_deg, elevation_deg=elevation_deg)
    gamma_r = coeffs["k"] * (rain_rate_mm_h ** coeffs["alpha"]) if rain_rate_mm_h > 0.0 else 0.0
    gamma_h = coeffs["k_H"] * (rain_rate_mm_h ** coeffs["alpha_H"]) if rain_rate_mm_h > 0.0 else 0.0
    gamma_v = coeffs["k_V"] * (rain_rate_mm_h ** coeffs["alpha_V"]) if rain_rate_mm_h > 0.0 else 0.0
    return {
        **coeffs,
        "rain_rate_mm_h": rain_rate_mm_h,
        "gamma_R_db_km": gamma_r,
        "gamma_H_db_km": gamma_h,
        "gamma_V_db_km": gamma_v,
    }


def p838_3_analysis(
    frequency_ghz: float,
    rain_rate_mm_h: float = 25.0,
    tilt_deg: float = 0.0,
    elevation_deg: float = 0.0,
) -> Dict[str, Any]:
    """Devuelve evaluación puntual + curvas γ_R(R) y γ_R(f) para Atmósfera y Potencia."""
    point = p838_3_specific_attenuation(
        frequency_ghz, rain_rate_mm_h, tilt_deg=tilt_deg, elevation_deg=elevation_deg
    )

    # Curva vs intensidad de lluvia R (0..100 mm/h)
    rain_grid = [float(r) for r in range(0, 105, 5)]
    by_rain: List[Dict[str, float]] = []
    for r_val in rain_grid:
        ev = p838_3_specific_attenuation(frequency_ghz, r_val, tilt_deg=tilt_deg, elevation_deg=elevation_deg)
        by_rain.append(
            {
                "rain_rate_mm_h": r_val,
                "gamma_R_db_km": ev["gamma_R_db_km"],
                "gamma_H_db_km": ev["gamma_H_db_km"],
                "gamma_V_db_km": ev["gamma_V_db_km"],
            }
        )

    # Curva vs frecuencia (10..400 GHz) para R fija
    freq_grid = [10, 20, 28, 38, 60, 73, 100, 140, 154, 200, 240, 300, 350, 400]
    if 1.0 <= frequency_ghz <= 1000.0 and int(round(frequency_ghz)) not in freq_grid:
        freq_grid = sorted([*freq_grid, float(frequency_ghz)])
    by_freq: List[Dict[str, float]] = []
    for f_val in freq_grid:
        ev = p838_3_specific_attenuation(float(f_val), rain_rate_mm_h, tilt_deg=tilt_deg, elevation_deg=elevation_deg)
        by_freq.append(
            {
                "frequency_ghz": float(f_val),
                "gamma_R_db_km": ev["gamma_R_db_km"],
                "gamma_H_db_km": ev["gamma_H_db_km"],
                "gamma_V_db_km": ev["gamma_V_db_km"],
            }
        )

    return {
        "standard": "ITU-R P.838-3 (2005)",
        "method": "Tablas 1–4 de ajuste logarítmico gaussiano (1–1000 GHz): γ_R = k · R^α",
        "units": {"frequency": "GHz", "rain_rate": "mm/h", "gamma_R": "dB/km"},
        "point": point,
        "by_rain": by_rain,
        "by_freq": by_freq,
        "p676_note": {
            "standard": "ITU-R P.676-13 (2022)",
            "implemented": False,
            "reason": (
                "El método Anexo 1 (línea a línea, 1–1000 GHz) requiere 44 líneas de O2 y 35 líneas de H2O "
                "no incluidas como tabla oficial en el paquete legado; MIRA conserva γ_g configurable "
                "(10,5 dB/km ilustrativo a 300 GHz) con transparencia metodológica."
            ),
        },
    }
