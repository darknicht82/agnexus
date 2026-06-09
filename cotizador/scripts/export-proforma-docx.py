#!/usr/bin/env python3
"""Genera proforma .docx con estilos Word nativos desde cotizaciones/*.json."""

from __future__ import annotations

import argparse
import json
import sys
from datetime import datetime
from pathlib import Path

from docx import Document
from docx.enum.table import WD_TABLE_ALIGNMENT
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.shared import Cm, Inches, Pt, RGBColor
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
COTIZACIONES = ROOT / "cotizaciones"
OUTPUTS = ROOT / "outputs"
LOGO_CACHE = OUTPUTS / "_cache" / "logo-header-navy.png"
# Misma fuente que el HTML (.pf-logo-img { filter: brightness(0) invert(1) })
LOGO_SOURCE_CANDIDATES = [
    ROOT / "imgs" / "logosag.png",
    ROOT / "imgs" / "logohorizontalblancoAGDEVELOP.png",
    ROOT / "imgs" / "logohorizontalblanco.png",
]


def resolve_logo_source() -> Path | None:
    for p in LOGO_SOURCE_CANDIDATES:
        if p.exists():
            return p
    return None


def prepare_navy_header_logo(force: bool = False) -> Path | None:
    """Silueta blanca sobre transparente (equivalente a invert en CSS)."""
    src = resolve_logo_source()
    if not src:
        return None
    if LOGO_CACHE.exists() and not force:
        if LOGO_CACHE.stat().st_mtime >= src.stat().st_mtime:
            return LOGO_CACHE
    im = Image.open(src).convert("RGBA")
    out = Image.new("RGBA", im.size, (0, 0, 0, 0))
    px_in = im.load()
    px_out = out.load()
    for y in range(im.height):
        for x in range(im.width):
            r, g, b, a = px_in[x, y]
            if a < 40:
                continue
            px_out[x, y] = (255, 255, 255, min(255, a))
    LOGO_CACHE.parent.mkdir(parents=True, exist_ok=True)
    out.save(LOGO_CACHE, format="PNG")
    return LOGO_CACHE


def set_paragraph_shading(paragraph, fill_hex: str) -> None:
    p_pr = paragraph._p.get_or_add_pPr()
    shd = OxmlElement("w:shd")
    shd.set(qn("w:fill"), fill_hex)
    shd.set(qn("w:val"), "clear")
    p_pr.append(shd)

# Paleta alineada al HTML (sin gradientes — Word los ignora mal)
NAVY = "0F172A"
NAVY_MID = "1E3A5F"
SLATE = "334155"
SLATE_LIGHT = "64748B"
BLUE = "3B82F6"
BLUE_PALE = "EFF6FF"
GREEN = "166534"
GREEN_BG = "F0FDF4"
AMBER = "92400E"
AMBER_BG = "FFFBEB"
WHITE = "FFFFFF"
ROW_ALT = "F8FAFC"
BORDER = "E2E8F0"


def fmt_money(n: float | int) -> str:
    return f"{int(round(n)):,}"


def fmt_fecha(iso: str | None) -> str:
    if not iso:
        return "—"
    d = datetime.strptime(iso, "%Y-%m-%d")
    months = [
        "enero",
        "febrero",
        "marzo",
        "abril",
        "mayo",
        "junio",
        "julio",
        "agosto",
        "septiembre",
        "octubre",
        "noviembre",
        "diciembre",
    ]
    return f"{d.day} de {months[d.month - 1]} de {d.year}"


def set_cell_shading(cell, fill_hex: str) -> None:
    tc_pr = cell._tc.get_or_add_tcPr()
    shd = OxmlElement("w:shd")
    shd.set(qn("w:fill"), fill_hex)
    shd.set(qn("w:val"), "clear")
    tc_pr.append(shd)


def set_cell_margins(cell, top=80, bottom=80, start=120, end=120) -> None:
    tc = cell._tc
    tc_pr = tc.get_or_add_tcPr()
    mar = OxmlElement("w:tcMar")
    for tag, val in (("top", top), ("bottom", bottom), ("start", start), ("end", end)):
        node = OxmlElement(f"w:{tag}")
        node.set(qn("w:w"), str(val))
        node.set(qn("w:type"), "dxa")
        mar.append(node)
    tc_pr.append(mar)


def remove_table_borders(table) -> None:
    tbl = table._tbl
    tbl_pr = tbl.tblPr
    borders = OxmlElement("w:tblBorders")
    for edge in ("top", "left", "bottom", "right", "insideH", "insideV"):
        el = OxmlElement(f"w:{edge}")
        el.set(qn("w:val"), "nil")
        borders.append(el)
    tbl_pr.append(borders)


def style_table_borders(table, color: str = BORDER) -> None:
    tbl = table._tbl
    tbl_pr = tbl.tblPr
    borders = OxmlElement("w:tblBorders")
    for edge in ("top", "left", "bottom", "right", "insideH", "insideV"):
        el = OxmlElement(f"w:{edge}")
        el.set(qn("w:val"), "single")
        el.set(qn("w:sz"), "4")
        el.set(qn("w:color"), color)
        borders.append(el)
    tbl_pr.append(borders)


def add_run(paragraph, text: str, *, bold=False, size=10, color: RGBColor | None = None, italic=False):
    run = paragraph.add_run(text)
    run.bold = bold
    run.italic = italic
    run.font.name = "Calibri"
    run.font.size = Pt(size)
    if color:
        run.font.color.rgb = color
    return run


def add_paragraph(doc, text: str = "", *, size=10, bold=False, color=None, space_after=6, alignment=None):
    p = doc.add_paragraph()
    if alignment is not None:
        p.alignment = alignment
    p.paragraph_format.space_after = Pt(space_after)
    p.paragraph_format.line_spacing = 1.15
    if text:
        add_run(p, text, bold=bold, size=size, color=color)
    return p


def add_section_title(doc, title: str) -> None:
    p = doc.add_paragraph()
    p.paragraph_format.space_before = Pt(14)
    p.paragraph_format.space_after = Pt(8)
    add_run(p, title.upper(), bold=True, size=10, color=RGBColor.from_string(BLUE))
    p_pr = p._p.get_or_add_pPr()
    p_bdr = OxmlElement("w:pBdr")
    bottom = OxmlElement("w:bottom")
    bottom.set(qn("w:val"), "single")
    bottom.set(qn("w:sz"), "6")
    bottom.set(qn("w:color"), BLUE_PALE)
    p_bdr.append(bottom)
    p_pr.append(p_bdr)


def add_bullet_list(doc, items: list[str], *, size=10, color: RGBColor | None = None) -> None:
    for item in items:
        if not str(item).strip():
            continue
        p = doc.add_paragraph(style="List Bullet")
        p.paragraph_format.space_after = Pt(3)
        p.paragraph_format.line_spacing = 1.15
        add_run(p, str(item).strip(), size=size, color=color or RGBColor.from_string(SLATE))


def add_callout_box(doc, title: str, intro: str | None, bullets: list[str], bg: str, accent: str) -> None:
    table = doc.add_table(rows=1, cols=1)
    table.alignment = WD_TABLE_ALIGNMENT.CENTER
    style_table_borders(table, accent)
    cell = table.rows[0].cells[0]
    set_cell_shading(cell, bg)
    set_cell_margins(cell, 100, 100, 160, 160)
    p0 = cell.paragraphs[0]
    if title:
        add_run(p0, title, bold=True, size=9, color=RGBColor.from_string(accent))
    if intro:
        p_intro = cell.add_paragraph() if title else p0
        p_intro.paragraph_format.space_after = Pt(4)
        add_run(p_intro, intro, size=10, color=RGBColor.from_string(SLATE))
    for item in bullets:
        p = cell.add_paragraph(style="List Bullet")
        add_run(p, item, size=10, color=RGBColor.from_string(SLATE))


def parse_proyecto_desc(text: str) -> list[tuple[str, list[str] | None]]:
    """Returns list of (paragraph text | None, bullet items | None)."""
    blocks: list[tuple[str, list[str] | None]] = []
    if not text:
        return blocks
    for block in text.replace("\\n", "\n").strip().split("\n\n"):
        lines = [ln.strip() for ln in block.split("\n") if ln.strip()]
        if not lines:
            continue
        if all(ln.startswith(("-", "•", "*")) for ln in lines):
            blocks.append((None, [ln.lstrip("-•* ").strip() for ln in lines]))
        elif len(lines) == 1:
            blocks.append((lines[0], None))
        else:
            for ln in lines:
                if ln.startswith(("-", "•", "*")):
                    blocks.append((None, [ln.lstrip("-•* ").strip()]))
                else:
                    blocks.append((ln, None))
    return blocks


def add_header(doc, data: dict) -> None:
    table = doc.add_table(rows=2, cols=2)
    table.autofit = False
    remove_table_borders(table)

    left, right = table.rows[0].cells
    set_cell_shading(left, NAVY)
    set_cell_shading(right, NAVY_MID)
    set_cell_margins(left, 140, 100, 180, 120)
    set_cell_margins(right, 140, 100, 120, 180)
    logo_path = prepare_navy_header_logo()
    if logo_path:
        p_logo = left.paragraphs[0]
        set_paragraph_shading(p_logo, NAVY)
        p_logo.paragraph_format.space_before = Pt(0)
        p_logo.paragraph_format.space_after = Pt(0)
        # Misma proporción que HTML (~44px alto → ~1.35" ancho)
        p_logo.add_run().add_picture(str(logo_path), width=Inches(1.75))
    else:
        add_paragraph_in_cell(left, "A&G Develop", bold=True, size=14, color=RGBColor(255, 255, 255))
    p_ref_label = right.paragraphs[0]
    p_ref_label.alignment = WD_ALIGN_PARAGRAPH.RIGHT
    add_run(p_ref_label, "N° REFERENCIA", bold=True, size=8, color=RGBColor(148, 163, 184))
    p_ref = right.add_paragraph()
    p_ref.alignment = WD_ALIGN_PARAGRAPH.RIGHT
    add_run(p_ref, data.get("ref", ""), bold=True, size=11, color=RGBColor(226, 232, 240))

    title_cell = table.rows[1].cells[0].merge(table.rows[1].cells[1])
    set_cell_shading(title_cell, NAVY)
    set_cell_margins(title_cell, 80, 140, 180, 180)
    p_title = title_cell.paragraphs[0]
    add_run(p_title, "Proforma de Servicios", bold=True, size=22, color=RGBColor(255, 255, 255))
    subtitle = data.get("proyectoNombre", "")
    if data.get("proyectoSubtitulo"):
        subtitle += " — " + data["proyectoSubtitulo"]
    p_sub = title_cell.add_paragraph()
    p_sub.paragraph_format.space_before = Pt(4)
    add_run(p_sub, subtitle, size=11, color=RGBColor(125, 211, 252))

    doc.add_paragraph().paragraph_format.space_after = Pt(6)


def add_paragraph_in_cell(cell, text, *, bold=False, size=10, color=None):
    p = cell.paragraphs[0]
    add_run(p, text, bold=bold, size=size, color=color)


def add_parties(doc, data: dict) -> None:
    table = doc.add_table(rows=2, cols=2)
    table.autofit = False
    style_table_borders(table)
    widths = (Cm(8.5), Cm(8.5))
    for row in table.rows:
        for idx, cell in enumerate(row.cells):
            cell.width = widths[idx]

    headers = ("PROVEEDOR", "CLIENTE")
    values = [
        (
            "Christian Aguirre",
            "A&G Develop — Web Developer & Webmaster",
            "christian.david.aguire@gmail.com\n0984761825",
        ),
        (
            data.get("clienteNombre") or "—",
            data.get("clienteEmpresa") or "",
            data.get("clienteEmail") or "",
        ),
    ]
    for col, (hdr, (name, company, contact)) in enumerate(zip(headers, values)):
        hc = table.rows[0].cells[col]
        vc = table.rows[1].cells[col]
        set_cell_shading(hc, ROW_ALT)
        set_cell_margins(hc)
        set_cell_margins(vc)
        add_paragraph_in_cell(hc, hdr, bold=True, size=8, color=RGBColor.from_string(SLATE_LIGHT))
        p = vc.paragraphs[0]
        add_run(p, name, bold=True, size=12, color=RGBColor.from_string(NAVY))
        if company:
            p2 = vc.add_paragraph()
            add_run(p2, company, size=10, color=RGBColor.from_string(SLATE))
        if contact:
            p3 = vc.add_paragraph()
            add_run(p3, contact, size=9, color=RGBColor.from_string(SLATE_LIGHT))


def add_meta_row(doc, data: dict) -> None:
    semanas = data.get("semanas") or []
    plazo = data.get("plazoEntrega") or f"{len(semanas)} semanas"
    labels = ("Fecha de emisión", "Válida hasta", "Plazo de entrega", "Moneda")
    values = (
        fmt_fecha(data.get("fecha")),
        fmt_fecha(data.get("validez")),
        plazo,
        data.get("moneda", "USD"),
    )
    table = doc.add_table(rows=2, cols=4)
    table.alignment = WD_TABLE_ALIGNMENT.CENTER
    style_table_borders(table, NAVY)
    for i, label in enumerate(labels):
        hc = table.rows[0].cells[i]
        vc = table.rows[1].cells[i]
        set_cell_shading(hc, NAVY)
        set_cell_shading(vc, NAVY_MID)
        set_cell_margins(hc, 60, 60, 80, 80)
        set_cell_margins(vc, 60, 60, 80, 80)
        p_h = hc.paragraphs[0]
        p_h.alignment = WD_ALIGN_PARAGRAPH.CENTER
        add_run(p_h, label.upper(), bold=True, size=7, color=RGBColor(255, 255, 255))
        p_v = vc.paragraphs[0]
        p_v.alignment = WD_ALIGN_PARAGRAPH.CENTER
        val_color = RGBColor(52, 211, 153) if i == 1 else RGBColor(226, 232, 240)
        add_run(p_v, values[i], bold=True, size=10, color=val_color)
    doc.add_paragraph().paragraph_format.space_after = Pt(4)


def add_table_with_header(doc, headers: list[str], rows: list[list[str]], col_widths=None):
    table = doc.add_table(rows=1 + len(rows), cols=len(headers))
    table.alignment = WD_TABLE_ALIGNMENT.CENTER
    style_table_borders(table)
    hdr_row = table.rows[0]
    for i, h in enumerate(headers):
        cell = hdr_row.cells[i]
        set_cell_shading(cell, NAVY)
        set_cell_margins(cell, 70, 70, 100, 100)
        p = cell.paragraphs[0]
        add_run(p, h.upper(), bold=True, size=8, color=RGBColor(148, 163, 184))
    for r_idx, row in enumerate(rows):
        for c_idx, val in enumerate(row):
            cell = table.rows[r_idx + 1].cells[c_idx]
            if r_idx % 2 == 1:
                set_cell_shading(cell, ROW_ALT)
            set_cell_margins(cell, 60, 60, 100, 100)
            p = cell.paragraphs[0]
            bold = c_idx == 0 and len(headers) > 2
            add_run(p, val, bold=bold, size=10, color=RGBColor.from_string(SLATE))
    if col_widths:
        for row in table.rows:
            for i, w in enumerate(col_widths):
                row.cells[i].width = w
    return table


def add_escenarios(doc, data: dict) -> None:
    rows_data = data.get("escenariosImplementacion") or []
    if not rows_data:
        return
    add_section_title(doc, "Escenarios de implementación (A / B / C)")
    add_paragraph(
        doc,
        "Tres formas de implementar Joma Ecuador según definición con TI en la reunión de arranque. "
        "El alcance de esta proforma aplica a los tres escenarios; cambia dónde se ejecuta el trabajo y el plazo.",
        size=10,
        space_after=8,
    )
    for esc in rows_data:
        p = doc.add_paragraph()
        p.paragraph_format.space_after = Pt(2)
        add_run(p, f"Esc. {esc.get('id', '')} — ", bold=True, size=10, color=RGBColor.from_string(NAVY))
        add_run(p, esc.get("nombre", ""), bold=True, size=10)
        if esc.get("resumen"):
            p2 = doc.add_paragraph()
            add_run(p2, esc["resumen"], size=10, color=RGBColor.from_string(SLATE))
        p3 = doc.add_paragraph()
        add_run(
            p3,
            f"Inversión: USD {fmt_money(esc.get('precioUsd', 0))}  ·  Plazo: {esc.get('semanas', '')}",
            bold=True,
            size=10,
            color=RGBColor.from_string(BLUE),
        )
        if esc.get("nota"):
            p4 = doc.add_paragraph()
            add_run(p4, esc["nota"], size=9, italic=True, color=RGBColor.from_string(SLATE_LIGHT))
        doc.add_paragraph().paragraph_format.space_after = Pt(4)
    add_paragraph(
        doc,
        "Precio base de la proforma = Escenario A. Esc. B/C se confirman en la reunión de arranque con TI; "
        "el total y los hitos se ajustan antes de firmar.",
        size=9,
        color=RGBColor.from_string(SLATE_LIGHT),
        space_after=10,
    )


def add_inversion(doc, data: dict) -> None:
    add_section_title(doc, "Inversión")
    moneda = data.get("moneda", "USD")
    label = data.get("precioEtiqueta") or "Inversión total del proyecto"
    concept = data.get("precioMensualConcepto") or data.get("proyectoSubtitulo") or ""
    core = data.get("precioCore")

    box = doc.add_table(rows=1, cols=2)
    remove_table_borders(box)
    left, right = box.rows[0].cells
    set_cell_shading(left, NAVY)
    set_cell_shading(right, NAVY_MID)
    set_cell_margins(left, 120, 120, 160, 120)
    set_cell_margins(right, 120, 120, 120, 160)
    pl = left.paragraphs[0]
    add_run(pl, label.upper(), bold=True, size=9, color=RGBColor(148, 163, 184))
    pl2 = left.add_paragraph()
    add_run(pl2, concept, size=11, color=RGBColor(226, 232, 240))
    pr = right.paragraphs[0]
    pr.alignment = WD_ALIGN_PARAGRAPH.RIGHT
    if core is not None:
        add_run(pr, f"{moneda} ", size=11, color=RGBColor(125, 211, 252))
        add_run(pr, fmt_money(core), bold=True, size=26, color=RGBColor(255, 255, 255))

    desglose = data.get("desglosePrecio") or []
    if desglose:
        doc.add_paragraph().paragraph_format.space_after = Pt(6)
        rows = []
        for d in desglose:
            cant = d.get("cantidad") or 1
            det = d.get("detalle") or ""
            if d.get("unidad") == "mes" and cant > 1:
                det = f"{det} · durante {cant} meses" if det else f"durante {cant} meses"
            sub = d.get("subtotal")
            if sub is None:
                sub = d.get("monto", 0) * cant if d.get("unidad") == "mes" else d.get("monto", 0)
            rows.append([d.get("partida", ""), det, f"${fmt_money(d.get('monto', 0))}", f"${fmt_money(sub)}"])
        add_table_with_header(
            doc,
            ["Partida", "Detalle", "Tarifa", "Subtotal"],
            rows,
            col_widths=(Cm(4.2), Cm(7.5), Cm(2.5), Cm(2.8)),
        )
        total_label = data.get("desgloseTotalLabel") or "Total"
        p = doc.add_paragraph()
        p.alignment = WD_ALIGN_PARAGRAPH.RIGHT
        add_run(p, f"{total_label}: ", bold=True, size=10)
        add_run(p, f"${fmt_money(core or 0)} {moneda}", bold=True, size=11, color=RGBColor.from_string(BLUE))

    hitos = data.get("hitos") or []
    pagos = data.get("pagosMensuales") or []
    if pagos:
        rows = [[p.get("periodo", ""), f"${fmt_money(p.get('monto', 0))} {moneda}", p.get("condicion", "")] for p in pagos]
        doc.add_paragraph().paragraph_format.space_after = Pt(6)
        add_table_with_header(doc, ["Pago", "Monto", "Condición"], rows)
    elif hitos and core:
        doc.add_paragraph().paragraph_format.space_after = Pt(6)
        if data.get("hitosIntro"):
            add_paragraph(doc, data["hitosIntro"], size=9, color=RGBColor.from_string(SLATE_LIGHT), space_after=6)
        rows = []
        for h in hitos:
            monto = (core * h.get("porcentaje", 0)) / 100
            rows.append(
                [
                    h.get("nombre", ""),
                    f"{h.get('porcentaje', 0)}%",
                    f"${fmt_money(monto)} {moneda}",
                    h.get("condicion", ""),
                ]
            )
        add_table_with_header(
            doc,
            ["Hito de pago", "%", "Monto", "Condición"],
            rows,
            col_widths=(Cm(4.5), Cm(1.2), Cm(2.5), Cm(8.8)),
        )


def build_document(data: dict) -> Document:
    doc = Document()
    section = doc.sections[0]
    section.top_margin = Cm(1.5)
    section.bottom_margin = Cm(1.5)
    section.left_margin = Cm(2)
    section.right_margin = Cm(2)

    normal = doc.styles["Normal"]
    normal.font.name = "Calibri"
    normal.font.size = Pt(10)

    add_header(doc, data)
    add_parties(doc, data)
    add_meta_row(doc, data)

    if data.get("proyectoDesc"):
        add_section_title(doc, "Descripción del Proyecto")
        for para, bullets in parse_proyecto_desc(data["proyectoDesc"]):
            if bullets:
                add_bullet_list(doc, bullets)
            elif para:
                bold = para.endswith(":") and len(para) < 80
                add_paragraph(doc, para, bold=bold, size=10, space_after=6)

    add_escenarios(doc, data)

    add_section_title(doc, "Alcance y Entregables")
    entregables = data.get("entregablesCore") or []
    if entregables:
        rows = [[str(i + 1), e.get("nombre", ""), e.get("desc", "")] for i, e in enumerate(entregables)]
        add_table_with_header(
            doc,
            ["#", "Entregable", "Descripción"],
            rows,
            col_widths=(Cm(1), Cm(5), Cm(11)),
        )
    no_incluye = [x for x in (data.get("noIncluye") or []) if str(x).strip()]
    if no_incluye:
        doc.add_paragraph().paragraph_format.space_after = Pt(4)
        add_paragraph(doc, "NO INCLUYE", bold=True, size=9, color=RGBColor.from_string(SLATE_LIGHT), space_after=4)
        add_bullet_list(doc, no_incluye, size=10)

    condiciones = [x for x in (data.get("condiciones") or []) if str(x).strip()]
    if condiciones:
        add_section_title(doc, "Condición de Inicio")
        add_callout_box(
            doc,
            "Requisito previo obligatorio",
            "Para iniciar el desarrollo y respetar el plazo acordado, se requiere:",
            condiciones,
            AMBER_BG,
            AMBER,
        )

    add_inversion(doc, data)

    semanas = data.get("semanas") or []
    if semanas:
        plazo_t = data.get("plazoTitulo") or f"{len(semanas)} semanas"
        add_section_title(doc, f"Cronograma — {plazo_t}")
        rows = [[f"Semana {i + 1}", sw.get("desc", "")] for i, sw in enumerate(semanas)]
        add_table_with_header(doc, ["Fase", "Actividad"], rows, col_widths=(Cm(2.2), Cm(14.8)))
        if data.get("plazoNota"):
            add_paragraph(
                doc,
                data["plazoNota"],
                size=9,
                color=RGBColor.from_string(SLATE_LIGHT),
                space_after=8,
            )

    garantia = [x for x in (data.get("garantia") or []) if str(x).strip()]
    if garantia:
        add_section_title(doc, "Garantía y Soporte Post-Entrega")
        add_callout_box(doc, "", None, garantia, GREEN_BG, GREEN)

    notas = [x for x in (data.get("notas") or []) if str(x).strip()]
    if notas:
        title = data.get("notasTitulo") or "Notas"
        add_section_title(doc, title)
        add_bullet_list(doc, notas)

    doc.add_paragraph()
    footer = doc.add_table(rows=1, cols=2)
    remove_table_borders(footer)
    fl, fr = footer.rows[0].cells
    set_cell_shading(fl, ROW_ALT)
    set_cell_shading(fr, ROW_ALT)
    set_cell_margins(fl)
    set_cell_margins(fr)
    p_note = fl.paragraphs[0]
    add_run(
        p_note,
        "Esta proforma tiene carácter informativo. Para proceder, confirmar por escrito "
        "la aceptación del alcance, precio y condiciones de pago.",
        italic=True,
        size=9,
        color=RGBColor.from_string(SLATE_LIGHT),
    )
    p_sig = fr.paragraphs[0]
    p_sig.alignment = WD_ALIGN_PARAGRAPH.RIGHT
    add_run(p_sig, "A&G Develop\n", size=9, color=RGBColor.from_string(SLATE_LIGHT))
    add_run(p_sig, "Christian Aguirre\n", bold=True, size=11, color=RGBColor.from_string(NAVY))
    add_run(
        p_sig,
        "christian.david.aguire@gmail.com\n0984761825",
        size=9,
        color=RGBColor.from_string(BLUE),
    )

    return doc


def export_ref(ref: str, out_path: Path | None = None) -> Path:
    json_path = COTIZACIONES / f"{ref}.json"
    if not json_path.exists():
        raise FileNotFoundError(f"Cotización no encontrada: {ref}")
    data = json.loads(json_path.read_text(encoding="utf-8"))
    doc = build_document(data)
    OUTPUTS.mkdir(parents=True, exist_ok=True)
    dest = out_path or (OUTPUTS / f"PROFORMA-{ref}.docx")
    doc.save(str(dest))
    return dest


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="Exportar proforma JSON a DOCX (estilos Word nativos)")
    parser.add_argument("ref", help="Referencia, ej. JOMA-EC-2026-MVP-CLIENTE")
    parser.add_argument("-o", "--output", help="Ruta .docx de salida")
    args = parser.parse_args(argv)
    out = Path(args.output) if args.output else None
    try:
        dest = export_ref(args.ref, out)
        print(f"OK: {dest}")
        return 0
    except Exception as exc:
        print(f"Error: {exc}", file=sys.stderr)
        return 1


if __name__ == "__main__":
    sys.exit(main())
