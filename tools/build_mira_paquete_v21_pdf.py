"""Genera MS26_E17_W3_Paquete_v2.1_2026-12-22.pdf (Due Diligence final W3-3 · E17 MIRA)."""
from __future__ import annotations

import json
import pathlib
import subprocess

ROOT = pathlib.Path(__file__).resolve().parents[1]
DD = json.loads((ROOT / "docs" / "padlet_e17" / "due_diligence_t3_mira_data.json").read_text(encoding="utf-8"))
OUT_PDF = ROOT / "docs" / "padlet_e17" / "MS26_E17_W3_Paquete_v2.1_2026-12-22.pdf"
OUT_DL = pathlib.Path(r"C:\Users\ESTUDIANTE\Downloads\MS26_E17_W3_Paquete_v2.1_2026-12-22.pdf")
OUT_UP = pathlib.Path(r"C:\Users\ESTUDIANTE\.gemini\antigravity\brain\a4ba2add-6193-4b60-b87a-8c05b8228388\browser_sandbox\uploads\MS26_E17_W3_Paquete_v2.1_2026-12-22.pdf")
ASSETS = pathlib.Path(r"C:\Users\ESTUDIANTE\.gemini\antigravity\brain\a4ba2add-6193-4b60-b87a-8c05b8228388\scratch\mira_v21_pdf")
ASSETS.mkdir(parents=True, exist_ok=True)
EDGE = r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"

PLUM = "#491E34"
COPPER = "#BF4C24"
MAUVE = "#A66B83"
INK = "#292229"
IVORY = "#F8F1E7"
PAPER = "#FFFCF8"
CARMINE = "#A82436"
GREEN = "#1D683F"
AMBER = "#A16207"


def svg_chart(w, h, xmin, xmax, ymin, ymax, title, xlabel, ylabel, series, hlines=None, leg_pos="tl"):
    pl, pr, pt, pb = 52, 16, 28, 35
    pw, ph = w - pl - pr, h - pt - pb
    sx = lambda x: pl + (x - xmin) / (xmax - xmin) * pw
    sy = lambda y: pt + ph - (y - ymin) / (ymax - ymin) * ph
    out = [
        f'<svg viewBox="0 0 {w} {h}" width="100%" xmlns="http://www.w3.org/2000/svg" style="background:{PAPER};font-family:Segoe UI,Arial,sans-serif;">',
        f'<text x="{w/2:.1f}" y="17" text-anchor="middle" font-size="11" font-weight="700" fill="{PLUM}">{title}</text>',
        f'<rect x="{pl}" y="{pt}" width="{pw}" height="{ph}" fill="#FFFFFF" stroke="{INK}" stroke-width="0.9"/>',
    ]
    for i in range(5):
        xv = xmin + i * (xmax - xmin) / 4.0
        xp = sx(xv)
        out.append(f'<line x1="{xp:.1f}" y1="{pt}" x2="{xp:.1f}" y2="{pt+ph}" stroke="#EAE1E4" stroke-width="0.8"/>')
        out.append(f'<text x="{xp:.1f}" y="{pt+ph+12}" text-anchor="middle" font-size="8.4" fill="{INK}">{xv:.2g}</text>')
        yv = ymin + i * (ymax - ymin) / 4.0
        yp = sy(yv)
        out.append(f'<line x1="{pl}" y1="{yp:.1f}" x2="{pl+pw}" y2="{yp:.1f}" stroke="#EAE1E4" stroke-width="0.8"/>')
        out.append(f'<text x="{pl-5}" y="{yp+3:.1f}" text-anchor="end" font-size="8.4" fill="{INK}">{yv:.2g}</text>')
    if hlines:
        for yv, col, dash in hlines:
            yp = sy(yv)
            if pt <= yp <= pt + ph:
                out.append(f'<line x1="{pl}" y1="{yp:.1f}" x2="{pl+pw}" y2="{yp:.1f}" stroke="{col}" stroke-width="1.1" stroke-dasharray="{dash}"/>')
    for s in series:
        pts = " ".join(f"{sx(x):.1f},{sy(max(ymin, min(ymax, y))):.1f}" for x, y in s["pts"])
        da = f' stroke-dasharray="{s["dash"]}"' if s.get("dash") else ""
        out.append(f'<polyline fill="none" stroke="{s["color"]}" stroke-width="{s.get("lw", 2.0)}"{da} points="{pts}"/>')
    out.append(f'<text x="{pl+pw/2:.1f}" y="{h-5}" text-anchor="middle" font-size="8.9" font-weight="600" fill="{INK}">{xlabel}</text>')
    out.append(f'<text x="13" y="{pt+ph/2:.1f}" text-anchor="middle" font-size="8.9" font-weight="600" fill="{INK}" transform="rotate(-90 13 {pt+ph/2:.1f})">{ylabel}</text>')
    max_lbl = max((len(s["label"]) for s in series), default=10)
    lw_box = min(pw - 14, max(125, int(max_lbl * 4.8 + 26)))
    lh_box = len(series) * 13 + 6
    lx = pl + pw - lw_box - 6 if leg_pos == "tr" else pl + 8
    ly = pt + 6
    out.append(f'<rect x="{lx}" y="{ly}" width="{lw_box}" height="{lh_box}" rx="3" fill="#FFFFFF" fill-opacity="0.93" stroke="#DFD2D7" stroke-width="0.7"/>')
    for i, s in enumerate(series):
        yy = ly + 9 + i * 13
        da = f' stroke-dasharray="{s["dash"]}"' if s.get("dash") else ""
        out.append(f'<line x1="{lx+5}" y1="{yy}" x2="{lx+19}" y2="{yy}" stroke="{s["color"]}" stroke-width="2"{da}/>')
        out.append(f'<text x="{lx+23}" y="{yy+3}" font-size="7.9" fill="{INK}">{s["label"]}</text>')
    out.append("</svg>")
    return "".join(out)


def main():
    nii = DD["niigata"]
    ks = DD["k_snr_esc3"]
    sa = ks["step_a_const_k"]
    sb = ks["step_b_k_snr"]
    cc = DD["control_comparison"]["nominal_h_2_60"]
    cc_h2 = DD["control_comparison"]["refinement_h_1_30"]
    co = ks["clear_sky_open"]
    ck = ks["clear_sky_k_snr"]

    # Chart 1: Escenario 3 K constant vs K(SNR) phase evolution
    svg_ksnr = svg_chart(
        435, 190, -2.0, 2.0, -2.0, 60.0,
        "Escenario 3 (M = −23,06 dB): K constante vs K(SNR)",
        "Tiempo t [s]",
        "Fase continua φ(t) [rad]",
        [
            {"pts": sa["series_sample"], "color": MAUVE, "dash": "5,3", "label": "K constante = 100 rad/s (0 slips, irreal)"},
            {"pts": sb["series_sample"], "color": CARMINE, "label": f"K(SNR) ≈ {sb['k_eff_min_rad_s']:.2f} rad/s ({sb['phase_slips']} slips)"},
        ],
        hlines=[(1.5708, INK, "3,3")],
        leg_pos="tl",
    )

    # Chart 2: Gas sensitivity sweep (d_max vs gas loss for rain = 0, 25, 100 mm/h)
    gm = DD["gas_sensitivity_matrix"]
    gas_pts = lambda rk: [(row["gas_db_km"], row["by_rain"][rk]["d_max_m"]) for row in gm]
    svg_gas = svg_chart(
        435, 190, 5.0, 40.0, 200.0, 1300.0,
        "Sensibilidad de gases P.676-13 (5–40 dB/km) a 300 GHz",
        "Atenuación por gases γ_g [dB/km]",
        "Distancia máxima d_max [m]",
        [
            {"pts": gas_pts("0"), "color": PLUM, "label": "R = 0 mm/h (despejado)"},
            {"pts": gas_pts("25"), "color": COPPER, "label": "R = 25 mm/h (aguacero Caribe)"},
            {"pts": gas_pts("100"), "color": CARMINE, "dash": "4,3", "label": "R = 100 mm/h (tormenta extrema)"},
        ],
        leg_pos="tr",
    )

    # Gas matrix compact table
    gas_rows = ""
    for row in gm:
        b = row["by_rain"]
        gas_rows += (
            f"<tr><td class='num'><b>{row['gas_db_km']:.1f} dB/km</b></td>"
            f"<td class='num'>{b['0']['d_max_m']:.0f} m</td>"
            f"<td class='num'>{b['5']['d_max_m']:.0f} m</td>"
            f"<td class='num'>{b['25']['d_max_m']:.0f} m</td>"
            f"<td class='num'>{b['50']['d_max_m']:.0f} m</td>"
            f"<td class='num'>{b['100']['d_max_m']:.0f} m</td></tr>"
        )

    # Traffic-light decision table (selected representative rows for readability — all 9 combos)
    def pill(st: str) -> str:
        if st == "VERDE":
            return f"<span style='background:#DCFCE7;color:{GREEN};border:1px solid #86EFAC;padding:1px 6px;border-radius:3px;font-weight:700;font-size:7pt;'>VERDE</span>"
        if st == "AMARILLO":
            return f"<span style='background:#FEF9C3;color:{AMBER};border:1px solid #FDE047;padding:1px 6px;border-radius:3px;font-weight:700;font-size:7pt;'>AMARILLO</span>"
        return f"<span style='background:#FEE2E2;color:{CARMINE};border:1px solid #FCA5A5;padding:1px 6px;border-radius:3px;font-weight:700;font-size:7pt;'>ROJO</span>"

    sem_rows = ""
    for r in DD["semaphore_faro"]:
        if r["rain_mm_h"] in (0.0, 25.0, 100.0):
            sem_rows += (
                f"<tr><td>{pill(r['status'])}</td>"
                f"<td>{r['speed_label'].split('·')[0].strip()})</td>"
                f"<td>{r['rain_label']}</td>"
                f"<td class='num'><b>{r['d_safe_range_m']}</b> (nom. {r['d_safe_nom_m']:.0f} m)</td>"
                f"<td class='num'>≥ {r['k_req_snr0_rad_s']:.0f} rad/s</td></tr>"
            )

    html = f"""<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="utf-8"/>
<title>MS26_E17_W3_Paquete_v2.1_2026-12-22</title>
<style>
  @page {{ size: A4; margin: 11mm 12mm 12mm 12mm; }}
  * {{ box-sizing: border-box; }}
  body {{ margin: 0; font-family: "Segoe UI", Arial, sans-serif; font-size: 8.5pt; line-height: 1.36; color: {INK}; }}
  .hdr {{ background: {PLUM}; color: #FFFFFF; padding: 10px 14px; border-bottom: 4px solid {COPPER}; display: flex; justify-content: space-between; align-items: flex-start; gap: 10px; margin-bottom: 8px; }}
  .kicker {{ font-size: 7.2pt; font-weight: 700; letter-spacing: 0.06em; color: #F5C7B3; text-transform: uppercase; }}
  h1 {{ margin: 2px 0; font-size: 13.5pt; line-height: 1.15; }}
  .sub {{ font-size: 8pt; color: #EADCE2; }}
  .badge {{ background: {COPPER}; color: #FFFFFF; font-weight: 700; font-size: 7.5pt; padding: 5px 9px; border-radius: 4px; white-space: nowrap; }}
  .kpis {{ display: grid; grid-template-columns: repeat(4, 1fr); gap: 6px; margin-bottom: 8px; }}
  .kpi {{ background: {PAPER}; border: 1px solid #DFD2D7; border-top: 2.5px solid {COPPER}; border-radius: 4px; padding: 5px 7px; }}
  .kpi .lbl {{ font-size: 6.9pt; font-weight: 700; color: #6B5762; }}
  .kpi .val {{ font-size: 10.4pt; font-weight: 700; color: {PLUM}; font-family: Consolas, monospace; }}
  .kpi .note {{ font-size: 6.8pt; color: #5C4E56; }}
  h2 {{ font-size: 9.7pt; color: {PLUM}; border-bottom: 1.5px solid #DFD2D7; padding-bottom: 2px; margin: 8px 0 4px 0; page-break-after: avoid; }}
  table {{ width: 100%; border-collapse: collapse; margin: 4px 0 7px 0; font-size: 7.6pt; page-break-inside: avoid; }}
  th {{ background: {PLUM}; color: #FFFFFF; padding: 3.8px 5px; text-align: left; font-weight: 600; }}
  td {{ border-bottom: 1px solid #E5D9DD; padding: 3.2px 5px; vertical-align: top; }}
  tr:nth-child(even) td {{ background: #FCF9F5; }}
  .num {{ font-family: Consolas, monospace; white-space: nowrap; }}
  .grid2 {{ display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin: 4px 0; page-break-inside: avoid; }}
  .fig {{ border: 1px solid #DFD2D7; padding: 4px; border-radius: 4px; background: {PAPER}; }}
  .cap {{ font-size: 7.1pt; color: #53444D; margin-top: 2px; }}
  .callout {{ background: {IVORY}; border-left: 3.5px solid {COPPER}; padding: 6px 9px; margin: 5px 0; font-size: 8pt; page-break-inside: avoid; }}
  .eq {{ font-family: Consolas, monospace; background: #F4ECEE; padding: 1px 4px; border-radius: 3px; font-size: 7.7pt; color: {PLUM}; }}
  .page-break {{ page-break-before: always; }}
  .ftr {{ margin-top: 7px; padding-top: 4px; border-top: 1px solid #DFD2D7; font-size: 7pt; color: #6B5762; display: flex; justify-content: space-between; }}
</style>
</head>
<body>
  <div class="hdr">
    <div>
      <div class="kicker">MIRA · E17 · Sheyla Margarita Castañeda Rubio · Maestría en Ingeniería (M&amp;S 2026-II · Unimagdalena)</div>
      <h1>Paquete Técnico-Científico v2.1.0 · Cierre Due Diligence (W3-3)</h1>
      <div class="sub">Respuesta verificada al LLM Council, Sharks (Axioma, Épsilon, Capital, Ágora, Faro) y Chair · 300 GHz</div>
    </div>
    <div class="badge">W3-3 · 22 DIC 2026</div>
  </div>

  <div class="kpis">
    <div class="kpi"><div class="lbl">Niigata conciliado</div><div class="val">{nii['los_count']} LoS / {nii['total_positions']} tot.</div><div class="note">{nii['valid_300_ghz']} válidos 300 GHz (Rx26 = Inf)</div></div>
    <div class="kpi"><div class="lbl">Escenario 3 con K(SNR)</div><div class="val">0 → {sb['phase_slips']} slips</div><div class="note">K_eff cae a {sb['k_eff_min_rad_s']:.2f} rad/s</div></div>
    <div class="kpi"><div class="lbl">Gases P.676-13 (acotado)</div><div class="val">5–40 dB/km</div><div class="note">25 mm/h: d_max 335–665 m</div></div>
    <div class="kpi"><div class="lbl">FPIC vs K por tramos</div><div class="val">0.00e+00 rad</div><div class="note">27/27 pruebas Python OK</div></div>
  </div>

  <h2>1. Conciliación de datos Niigata y análisis de sensibilidad de gases (P.676-13)</h2>
  <table>
    <thead><tr><th>Hallazgo conciliado</th><th>Valor exacto verificado</th><th>Nota de transparencia científica</th></tr></thead>
    <tbody>
      <tr><td>Posiciones de Niigata (<code>arXiv:2509.10752</code>)</td><td class="num"><b>30 totales</b> (23 LoS + 7 NLoS)</td><td><b>30 válidos a 154 GHz</b> y <b>29 válidos a 300 GHz</b> (<code>Rx26</code> excluido: <code>PL = Inf</code> bajo piso de ruido).</td></tr>
      <tr><td>Sesgo y RMSE LoS a 300 GHz vs FSPL</td><td class="num">Sesgo {nii['bias_los_300_vs_fspl_db']:.3f} dB · RMSE {nii['rmse_los_300_vs_fspl_db']:.3f} dB</td><td><code>154 GHz</code> LoS RMSE = <code>{nii['rmse_los_154_vs_fspl_db']:.3f} dB</code>. <b>Alcance:</b> Niigata valida pérdidas en dB, <u>no</u> deslizamientos de fase.</td></tr>
    </tbody>
  </table>

  <table>
    <thead><tr><th>Gases γ_g (acotado)</th><th>R = 0 mm/h</th><th>R = 5 mm/h</th><th>R = 25 mm/h (12,36 dB/km)</th><th>R = 50 mm/h (19,12 dB/km)</th><th>R = 100 mm/h (29,59 dB/km)</th></tr></thead>
    <tbody>{gas_rows}</tbody>
  </table>

  <h2>2. Prototipo K(SNR) y verificación en 3 pasos (Sección 8 de Ficha T3)</h2>
  <div class="callout">
    <b>Modelo en papel antes de codificar:</b> <span class="eq">K_eff(M) = K₀ / (1 + 10^(−M/10))</span> → frontera SNIC efectiva <span class="eq">|r_eff| = |r₀| · (1 + 10^(−M/10)) = 1</span>. Cuando hay gran margen (<i>M</i> ≫ 0 dB), <i>K_eff → K₀</i>; cuando el margen cae (<i>M</i> = −23,06 dB en Escenario 3), <i>K_eff</i> colapsa a ~0,49 % de <i>K₀</i> y el lazo pierde el enganche. <b>Criterio de parada:</b> si la ganancia efectiva medida en banco cae por debajo de lo exigido por el Doppler real aun con potencia nominal, el enlace requerirá control/asistencia de frecuencia externa o menor distancia.
  </div>

  <div class="grid2">
    <div class="fig">{svg_ksnr}<div class="cap"><b>Figura 1.</b> Escenario 3 (<code>M = −23,06 dB</code>): con <code>K</code> constante el modelo da 0 slips irreales; con <code>K(SNR)</code> pierde enganche (<b>{sb['phase_slips']} deslizamientos</b>, <code>|φ_max| = {sb['peak_abs_phi_rad']:.1f} rad</code>).</div></div>
    <div class="fig">{svg_gas}<div class="cap"><b>Figura 2.</b> Sensibilidad de distancia segura <code>d_max</code> frente a gases (5–40 dB/km) para cielo despejado, aguacero Caribe (25 mm/h) y tormenta extrema (100 mm/h).</div></div>
  </div>

  <table>
    <thead><tr><th>Verificación (Paso 3)</th><th>Configuración</th><th>Resultado medido</th></tr></thead>
    <tbody>
      <tr><td>Paso (a) → (b) Escenario 3</td><td class="num">M = −23,06 dB, K₀ = 100 rad/s</td><td><code>K</code> constante: <b>{sa['phase_slips']} slips</b> → <code>K(SNR)</code>: <b>{sb['phase_slips']} slips</b> (<code>lost_lock = True</code>).</td></tr>
      <tr><td>Paso (c) Lazo discreto (h = 2,60)</td><td class="num">r = 0,50, abierto vs tramos vs FPIC N=3</td><td>Abierto err <code>{cc['open_final_err']:.4f}</code> · Tramos err <code>{cc['piecewise_final_err']:.6f}</code> (amp <code>{cc['piecewise_tail_amp']:.1e}</code>) · <b>FPIC err <code>{cc['fpic_final_err']:.2e}</code></b>.</td></tr>
      <tr><td>Refinamiento, ida/vuelta y R=0</td><td class="num">h/2 = 1,30 · barrido M∈[−25,30] dB</td><td>Refinamiento <code>{cc_h2['fpic_final_err']:.1e}</code> · Histéresis ida/vuelta <code>{ks['hysteresis_roundtrip_rad_s']:.1f} rad/s</code> · R=0: <code>{ck['phase_slips']} slips</code> (K_eff = {ck['k_eff_min_rad_s']:.2f} vs {co['k_eff_min_rad_s']:.1f}).</td></tr>
    </tbody>
  </table>

  <div class="page-break"></div>

  <h2>3. Lámina de decisión sin ecuaciones para el planificador (respuesta a Shark Faro)</h2>
  <p style="font-size:8pt;margin:2px 0 4px 0;"><i>Regla práctica en lenguaje llano (300 GHz):</i> use esta tabla para definir hasta qué distancia instalar el enlace y qué capacidad mínima de seguimiento exigirle al proveedor del radio según velocidad y lluvia tropical (rango considerando incertidumbre de gases).</p>
  <table>
    <thead><tr><th>Estado</th><th>Velocidad del móvil</th><th>Clima / lluvia tropical</th><th>Distancia segura (rango conservador)</th><th>Ganancia mínima de lazo sugerida</th></tr></thead>
    <tbody>{sem_rows}</tbody>
  </table>
  <div class="callout" style="margin-top:3px;">
    <b>Lectura rápida:</b> <b>VERDE</b> = enlace cómodo con amplio margen aun en gases altos (≥ 350 m y baja/media velocidad). <b>AMARILLO</b> = acorte la distancia o exija mejor capacidad de seguimiento al proveedor ante aguaceros cortos (25–100 mm/h) o trenes rápidos.
  </div>

  <h2>4. Respuesta ejecutiva a los 5 Sharks, al Chair y al demonio más fuerte</h2>
  <table>
    <thead><tr><th>Shark / Rol</th><th>Condición / objeción principal</th><th>Evidencia cerrada hoy (22 dic 2026)</th></tr></thead>
    <tbody>
      <tr><td><b>Shark Épsilon</b> (Contraoferta)</td><td>−23,06 dB con 0 slips, aclarar 23 vs 30 Niigata y sensibilidad de gases.</td><td>Conciliado: 23 LoS / 30 tot. / 29 a 300 GHz; con <code>K(SNR)</code> el Esc. 3 pasa de 0 a <b>9 slips</b>; gases acotados 5–40 dB/km.</td></tr>
      <tr><td><b>Shark Axioma</b> (Contraoferta)</td><td>Derivar K(SNR) en papel antes de escalar y acotar gases fijos.</td><td>Derivado <code>K_eff(M)=K₀/(1+10^(−M/10))</code> y frontera SNIC efectiva; sensibilidad P.676-13 acotada y criterio de parada declarado.</td></tr>
      <tr><td><b>Shark Ágora</b> (Invierto)</td><td>Publicar DOI Zenodo de la versión y mantener honestidad sobre fase.</td><td>Metadatos <code>.zenodo.json</code> y <code>CITATION.cff</code> actualizados a <code>v2.1.0</code> (MIT); se declara que Niigata valida pérdidas, no fase.</td></tr>
      <tr><td><b>Shark Faro</b> (Contraoferta)</td><td>Una lámina de decisión sin ecuaciones con aguaceros fuertes.</td><td>Incluida Sección 3 (semáforo sin símbolos, incluyendo 50 y 100 mm/h y velocidad hasta 108 km/h).</td></tr>
      <tr><td><b>Shark Capital</b> (Contraoferta)</td><td>Honestidad TRL 3/4, acta cruzada E05 y tabla de gases.</td><td>TRL 3 sólido verificado (<code>27/27</code> pruebas); plantilla E05 lista sin firmas falsas; sensibilidad de gases y prototipo <code>K(SNR)</code> cerrados.</td></tr>
      <tr><td><b>Demonio más fuerte</b></td><td>¿Cómo garantizan fronteras reales sin validar saltos de fase?</td><td>Aceptado explícitamente: las fronteras de fase quedan en <b>TRL 3–4 (simulación/banco de ruido)</b>; validar saltos reales exige receptor piloto (TRL 5).</td></tr>
    </tbody>
  </table>

  <h2>5. Estado honesto de madurez (TRL 3 → 4) y enlaces oficiales</h2>
  <div class="grid2">
    <div class="callout" style="margin:0;">
      <b>Reproducibilidad verificada:</b><br/>
      Script <code>tools/due_diligence_t3_mira.py</code>, datos <code>docs/padlet_e17/due_diligence_t3_mira_data.json</code> y <code>python -m unittest discover -s tests -q</code> (<b>27/27 OK</b>). Código bajo licencia <b>MIT</b>.
    </div>
    <div class="callout" style="margin:0;">
      <b>Pendientes reales fuera de este equipo:</b><br/>
      1) Acuñar DOI público en Zenodo tras publicar el Release GitHub <code>v2.1.0</code>.<br/>
      2) Firma presencial del acta cruzada con <b>E05 · Geraldine Pomares</b> (plantilla ya publicada en <code>W2-3</code>).
    </div>
  </div>
  <ul>
    <li><b>Repositorio y Release GitHub:</b> <code>https://github.com/rafaelitogalvan/MIRA-E17-dashboard</code> (Tag <code>v2.1.0</code>)</li>
    <li><b>Dashboard en producción (Render):</b> <code>https://mira-e17-studio.onrender.com/</code> (<code>MIRA Explorador v2.0.0</code>)</li>
    <li><b>Release para acuñar DOI en Zenodo:</b> <code>https://github.com/rafaelitogalvan/MIRA-E17-dashboard/releases/new?tag=v2.1.0</code></li>
  </ul>

  <div class="ftr">
    <span>MIRA v2.1.0 · Cierre W3-3 · Sheyla Margarita Castañeda Rubio (E17)</span>
    <span>M&amp;S 2026-II · Maestría en Ingeniería · Universidad del Magdalena</span>
  </div>
</body>
</html>"""

    html_path = ASSETS / "mira_v21.html"
    html_path.write_text(html, encoding="utf-8")
    for dest in (OUT_PDF, OUT_DL, OUT_UP):
        dest.parent.mkdir(parents=True, exist_ok=True)
        cmd = [EDGE, "--headless", "--disable-gpu", "--no-pdf-header-footer", f"--print-to-pdf={dest}", html_path.as_uri()]
        res = subprocess.run(cmd, capture_output=True, text=True, timeout=60)
        if res.returncode != 0 or not dest.exists():
            raise RuntimeError(f"Edge failed for {dest}: {res.stderr}")
    print("Generated:", OUT_PDF, OUT_PDF.stat().st_size, "bytes")


if __name__ == "__main__":
    main()
