"""Compila REPORTE_TECNICO.md en PDF local legible."""
import html
from pathlib import Path

from reportlab.lib import colors
from reportlab.lib.enums import TA_LEFT
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer

ROOT = Path(__file__).parent
FONT = Path(r"C:\Windows\Fonts\arial.ttf")
if FONT.exists():
    pdfmetrics.registerFont(TTFont("ArialLocal", str(FONT)))
    FACE = "ArialLocal"
else:
    FACE = "Helvetica"

styles = {
    "title": ParagraphStyle("title", fontName=FACE, fontSize=20, leading=25, textColor=colors.HexColor("#0a5262"), spaceAfter=12),
    "head": ParagraphStyle("head", fontName=FACE, fontSize=12, leading=17, textColor=colors.HexColor("#0a5262"), spaceBefore=13, spaceAfter=6),
    "body": ParagraphStyle("body", fontName=FACE, fontSize=9.5, leading=15, alignment=TA_LEFT, spaceAfter=8),
}

story = []
for raw in (ROOT / "REPORTE_TECNICO.md").read_text(encoding="utf-8").splitlines():
    line = raw.strip()
    if not line:
        story.append(Spacer(1, 4))
        continue
    kind = "title" if line.startswith("# ") else "head" if line.startswith("## ") else "body"
    line = line.lstrip("# ") if kind != "body" else line
    line = html.escape(line).replace("`", "")
    story.append(Paragraph(line, styles[kind]))

target = ROOT / "REPORTE_TECNICO_MIRA_E17.pdf"
doc = SimpleDocTemplate(str(target), pagesize=A4, leftMargin=50, rightMargin=50,
                        topMargin=48, bottomMargin=48,
                        title="Reporte tecnico MIRA E17")
doc.build(story)
print(target)

