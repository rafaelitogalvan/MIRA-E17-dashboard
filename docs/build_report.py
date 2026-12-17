"""Compila REPORTE_TECNICO_MIRA_E17.pdf con tablas trazables y figuras verificadas."""
from __future__ import annotations

import html
import json
import re
from pathlib import Path

from reportlab.lib import colors
from reportlab.lib.enums import TA_CENTER, TA_LEFT
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.units import cm
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.platypus import (
    Image,
    PageBreak,
    Paragraph,
    SimpleDocTemplate,
    Spacer,
    Table,
    TableStyle,
)

DOCS = Path(__file__).resolve().parent
ROOT = DOCS.parent

FONT_REG = Path(r"C:\Windows\Fonts\arial.ttf")
FONT_BD = Path(r"C:\Windows\Fonts\arialbd.ttf")
if FONT_REG.exists():
    pdfmetrics.registerFont(TTFont("ArialLocal", str(FONT_REG)))
    FACE = "ArialLocal"
else:
    FACE = "Helvetica"

if FONT_BD.exists():
    pdfmetrics.registerFont(TTFont("ArialLocal-Bold", str(FONT_BD)))
    FACE_BD = "ArialLocal-Bold"
else:
    FACE_BD = "Helvetica-Bold"

NAVY = colors.HexColor("#07131d")
TEAL = colors.HexColor("#0a5c6b")
SOFT_BG = colors.HexColor("#eef7f9")
BORDER = colors.HexColor("#b8cfd6")
TEXT = colors.HexColor("#102230")

STYLES = {
    "kicker": ParagraphStyle("kicker", fontName=FACE_BD, fontSize=8.5, leading=11, textColor=TEAL, spaceAfter=4),
    "title": ParagraphStyle("title", fontName=FACE_BD, fontSize=18, leading=22, textColor=NAVY, spaceAfter=6),
    "subtitle": ParagraphStyle("subtitle", fontName=FACE, fontSize=9.5, leading=13, textColor=colors.HexColor("#3a5568"), spaceAfter=10),
    "h2": ParagraphStyle("h2", fontName=FACE_BD, fontSize=11.5, leading=15, textColor=TEAL, spaceBefore=10, spaceAfter=5),
    "body": ParagraphStyle("body", fontName=FACE, fontSize=9.2, leading=13.5, alignment=TA_LEFT, textColor=TEXT, spaceAfter=5),
    "bullet": ParagraphStyle("bullet", fontName=FACE, fontSize=9.0, leading=13, leftIndent=12, firstLineIndent=-8, textColor=TEXT, spaceAfter=4),
    "caption": ParagraphStyle("caption", fontName=FACE, fontSize=8.0, leading=11, alignment=TA_CENTER, textColor=colors.HexColor("#475569"), spaceAfter=8),
    "faro": ParagraphStyle("faro", fontName=FACE, fontSize=9.3, leading=13.5, textColor=NAVY),
    "th": ParagraphStyle("th", fontName=FACE_BD, fontSize=8.1, leading=10.5, textColor=colors.white),
    "td": ParagraphStyle("td", fontName=FACE, fontSize=8.0, leading=10.8, textColor=TEXT),
}


def _md_to_rl(text: str) -> str:
    escaped = html.escape(text)
    escaped = re.sub(r"\*\*(.+?)\*\*", r"<b>\1</b>", escaped)
    escaped = re.sub(r"`(.+?)`", r'<font face="Courier" size="8.5">\1</font>', escaped)
    return escaped


def _load_json(path: Path) -> dict:
    if not path.exists():
        return {}
    return json.loads(path.read_text(encoding="utf-8"))


def _add_page_footer(canvas, doc) -> None:
    canvas.saveState()
    canvas.setStrokeColor(BORDER)
    canvas.setLineWidth(0.6)
    canvas.line(doc.leftMargin, 1.3 * cm, A4[0] - doc.rightMargin, 1.3 * cm)
    canvas.setFont(FACE, 8)
    canvas.setFillColor(colors.HexColor("#4a6272"))
    canvas.drawString(doc.leftMargin, 0.85 * cm, "MIRA E17 v1.0.0 · Universidad del Magdalena · Evidencia técnica y trazabilidad")
    canvas.drawRightString(A4[0] - doc.rightMargin, 0.85 * cm, f"Página {doc.page}")
    canvas.restoreState()


def _styled_table(rows: list[list[str]], col_widths: list[float]) -> Table:
    wrapped = []
    for r_idx, row in enumerate(rows):
        style = STYLES["th"] if r_idx == 0 else STYLES["td"]
        wrapped.append([Paragraph(html.escape(str(cell)), style) for cell in row])
    tbl = Table(wrapped, colWidths=col_widths, repeatRows=1)
    tbl.setStyle(
        TableStyle(
            [
                ("BACKGROUND", (0, 0), (-1, 0), NAVY),
                ("BACKGROUND", (0, 1), (-1, -1), colors.white),
                ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, SOFT_BG]),
                ("GRID", (0, 0), (-1, -1), 0.5, BORDER),
                ("VALIGN", (0, 0), (-1, -1), "TOP"),
                ("TOPPADDING", (0, 0), (-1, -1), 4),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 4),
                ("LEFTPADDING", (0, 0), (-1, -1), 5),
                ("RIGHTPADDING", (0, 0), (-1, -1), 5),
            ]
        )
    )
    return tbl


def build() -> Path:
    metrics = _load_json(ROOT / "results" / "metricas.json")
    trl = _load_json(ROOT / "results" / "trl.json")
    atlas = _load_json(ROOT / "p2_atlas" / "output" / "atlas_data.json")

    story = []
    story.append(Paragraph("REPORTE TÉCNICO CIENTÍFICO · CASO E17 · M&amp;S 2026-II", STYLES["kicker"]))
    story.append(Paragraph("MIRA — Modelado e Ingeniería de Radioenlaces Avanzados (v1.0.0)", STYLES["title"]))
    story.append(
        Paragraph(
            "Autora: Sheyla Castañeda Rubio (E17) · Bina E17 + E05 · Tríada T4 · Caso demostrativo 300 GHz "
            "(alcance conceptual mmWave, sub-THz y THz sin extrapolación automática).",
            STYLES["subtitle"],
        )
    )

    faro_box = Table(
        [[
            Paragraph(
                "<b>Pregunta Faro aprobada:</b> ¿Cómo podemos modelar y simular un radioenlace móvil de alta frecuencia "
                "para identificar en qué condiciones de movimiento, atmósfera y geometría se mantiene la sincronización "
                "y llega suficiente potencia al receptor?",
                STYLES["faro"],
            )
        ]],
        colWidths=[A4[0] - 3.6 * cm],
    )
    faro_box.setStyle(
        TableStyle(
            [
                ("BACKGROUND", (0, 0), (-1, -1), SOFT_BG),
                ("BOX", (0, 0), (-1, -1), 0.9, TEAL),
                ("LEFTPADDING", (0, 0), (-1, -1), 8),
                ("RIGHTPADDING", (0, 0), (-1, -1), 8),
                ("TOPPADDING", (0, 0), (-1, -1), 7),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 7),
            ]
        )
    )
    story.append(faro_box)
    story.append(Spacer(1, 8))

    for raw in (DOCS / "REPORTE_TECNICO.md").read_text(encoding="utf-8").splitlines():
        line = raw.strip()
        if not line or line.startswith("# "):
            continue
        if line.startswith("## "):
            story.append(Paragraph(_md_to_rl(line[3:]), STYLES["h2"]))
        elif line.startswith("- "):
            story.append(Paragraph("• " + _md_to_rl(line[2:]), STYLES["bullet"]))
        else:
            story.append(Paragraph(_md_to_rl(line), STYLES["body"]))

    story.append(Paragraph("6. Tablas de Métricas Calculadas y Estado TRL", STYLES["h2"]))

    err = metrics.get("error", {})
    tv0 = metrics.get("compute_time_v0", {})
    tv1 = metrics.get("compute_time_v1", {})
    rob = metrics.get("robustness", {})
    a01 = atlas.get("A01", {})
    metrics_rows = [
        ["Dimensión", "Versión / Fuente", "Valor medido", "Criterio / Observación"],
        ["Error numérico (A=A)", "v0 y v1", f"{err.get('max_abs_rad', 0.0):.1e} rad", "Comparación idéntica < 1e-12 rad"],
        ["Error Adler analítico vs RK4", "p2_atlas/adler_reference.py", f"{err.get('adler_analytic_max_abs_rad', 0.0):.3e} rad", "19 puntos r en [-0,9; 0,9]"],
        ["Convergencia paso h vs h/2", "p1_modelo/core.py (v1)", f"{err.get('step_refinement_max_abs_rad', 0.0):.3e} rad", "dt = 0,001 s frente a 0,0005 s"],
        ["Tiempo de cómputo (20 corridas)", "v0 (21 analíticas)", f"t50={tv0.get('median_ms', 0.0):.3f} ms · t95={tv0.get('p95_ms', 0.0):.3f} ms", "Tarea analítica estacionaria"],
        ["Tiempo de cómputo (20 corridas)", "v1 (1001 pasos RK4)", f"t50={tv1.get('median_ms', 0.0):.2f} ms · t95={tv1.get('p95_ms', 0.0):.2f} ms", "Trayectoria completa + balance RF"],
        ["Robustez (13 casos)", "results/generate.py", f"R = {rob.get('R', 0.0):.2f} ({rob.get('passed', 0)}/{rob.get('total', 0)})", "Umbral >= 0,90 · 3 CI, ida/vuelta y +-20 %"],
        [
            "Atlas A01 deriva / histéresis",
            "p2_atlas/atlas.py",
            f"{a01.get('max_drift_error', 0.0):.3e} / {a01.get('max_hysteresis_locked_rad', 0.0):.2e} rad",
            "Coincidencia ida y vuelta en |r| < 0,95",
        ],
        ["Error experimental (Niigata)", "Pendiente", "No verificado", "CSV legado es respaldo sintético FSPL − 3,02 dB"],
    ]
    w_avail = A4[0] - 3.6 * cm
    story.append(_styled_table(metrics_rows, [w_avail * 0.25, w_avail * 0.22, w_avail * 0.25, w_avail * 0.28]))
    story.append(Spacer(1, 8))

    trl_rows = [["TRL", "Nivel", "Estado", "Evidencia / Criterio"]]
    for item in trl.get("sustento", []):
        trl_rows.append([str(item["trl"]), item["nombre"], item["estado"].upper(), f"{item['evidencia']}: {item['detalle']}"])
    for hito in trl.get("hitos", []):
        trl_rows.append([f"{hito['nivel']} (Hito)", hito["fecha_propuesta"], "PENDIENTE", f"{hito['entregable']} — Criterio: {hito['criterio']}"])
    story.append(_styled_table(trl_rows, [w_avail * 0.13, w_avail * 0.20, w_avail * 0.14, w_avail * 0.53]))

    figs_dir = DOCS / "figuras"
    figs = [
        ("escena_2d.png", "Figura 1. Estación MIRA Explorador: vista geométrica 2D, retícula polar Adler y diagnóstico separado (1366×768)."),
        ("escena_3d.png", "Figura 2. Vista geométrica 3D interactiva (escala 1:10 m) bajo escenario de bloqueo geométrico."),
        ("temporal.png", "Figura 3. Análisis temporal sincronizado: Doppler, fase continua/envuelta y margen RF M(t)."),
        ("atlas.png", "Figura 4. Atlas dinámico P2 (láminas A01–A06) regenerado desde p2_atlas/atlas.py."),
    ]
    available = [(figs_dir / f, cap) for f, cap in figs if (figs_dir / f).exists()]
    if available:
        story.append(PageBreak())
        story.append(Paragraph("7. Evidencia Visual de la Estación MIRA Explorador", STYLES["h2"]))
        for path, cap in available:
            img = Image(str(path), width=w_avail * 0.96, height=w_avail * 0.96 * (768.0 / 1366.0))
            story.append(img)
            story.append(Paragraph(html.escape(cap), STYLES["caption"]))

    target = DOCS / "REPORTE_TECNICO_MIRA_E17.pdf"
    doc = SimpleDocTemplate(
        str(target),
        pagesize=A4,
        leftMargin=1.8 * cm,
        rightMargin=1.8 * cm,
        topMargin=1.6 * cm,
        bottomMargin=1.7 * cm,
        title="Reporte Técnico MIRA E17 v1.0.0",
        author="Sheyla Castañeda Rubio (E17)",
    )
    doc.build(story, onFirstPage=_add_page_footer, onLaterPages=_add_page_footer)
    print(target)
    return target


if __name__ == "__main__":
    build()
