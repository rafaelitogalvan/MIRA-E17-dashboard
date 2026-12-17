"""Contraste analítico-numérico del umbral de Adler con forcing constante.

Reproduce la curva teórica de equilibrio estable, no una figura digitalizada
del artículo de 1946.
"""
import csv
from math import asin, pi, sin
from pathlib import Path


def integrate_constant(r, step=0.01, duration=50):
    """dphi/dtau = r - sin(phi), con K normalizado a 1."""
    if step <= 0 or duration <= 0:
        raise ValueError("Paso y duración positivos requeridos")
    count = round(duration / step)
    h = duration / count
    y = 0.0
    def rhs(z): return r - sin(z)
    for _ in range(count):
        a = rhs(y)
        b = rhs(y + h*a/2)
        c = rhs(y + h*b/2)
        d = rhs(y + h*c)
        y += h*(a+2*b+2*c+d)/6
    return y


def curve():
    data = []
    for j in range(-9, 10):
        r = j/10
        exact = asin(r)
        numeric = integrate_constant(r)
        data.append({"r": r, "equilibrium_rad": exact,
                     "rk4_final_rad": numeric, "abs_error_rad": abs(exact-numeric)})
    return data


if __name__ == "__main__":
    rows = curve()
    path = Path(__file__).resolve().parents[1] / "results" / "adler_reference.csv"
    with path.open("w", newline="", encoding="utf-8") as f:
        writer = csv.DictWriter(f, fieldnames=rows[0])
        writer.writeheader()
        writer.writerows(rows)
    print(f"{len(rows)} puntos, error máximo {max(row['abs_error_rad'] for row in rows):.6g} rad")

