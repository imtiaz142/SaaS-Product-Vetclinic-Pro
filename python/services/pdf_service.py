"""
PDF generation service for VetClinic Pro.
Uses ReportLab to produce invoice, prescription, and generic report PDFs.
"""

import io
from datetime import datetime
from typing import List, Optional

from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.units import mm, inch
from reportlab.platypus import (
    SimpleDocTemplate, Table, TableStyle, Paragraph, Spacer, HRFlowable,
)


# ---------------------------------------------------------------------------
# shared helpers
# ---------------------------------------------------------------------------

_styles = getSampleStyleSheet()

HEADER_STYLE = ParagraphStyle(
    "ClinicHeader",
    parent=_styles["Heading1"],
    fontSize=18,
    spaceAfter=2,
    textColor=colors.HexColor("#1a5276"),
)
SUBHEADER_STYLE = ParagraphStyle(
    "ClinicSubHeader",
    parent=_styles["Normal"],
    fontSize=9,
    textColor=colors.grey,
    spaceAfter=6,
)
SECTION_TITLE = ParagraphStyle(
    "SectionTitle",
    parent=_styles["Heading2"],
    fontSize=12,
    spaceBefore=12,
    spaceAfter=6,
    textColor=colors.HexColor("#2c3e50"),
)
BODY = _styles["Normal"]
BODY_BOLD = ParagraphStyle("BodyBold", parent=BODY, fontName="Helvetica-Bold")


def _clinic_header(settings: dict) -> list:
    """Return flowable elements for the clinic header block."""
    elements = []
    clinic_name = settings.get("clinic_name", "VetClinic Pro")
    elements.append(Paragraph(clinic_name, HEADER_STYLE))
    parts = []
    if settings.get("clinic_address"):
        parts.append(settings["clinic_address"])
    if settings.get("clinic_phone"):
        parts.append(f"Phone: {settings['clinic_phone']}")
    if settings.get("clinic_email"):
        parts.append(f"Email: {settings['clinic_email']}")
    if parts:
        elements.append(Paragraph(" | ".join(parts), SUBHEADER_STYLE))
    elements.append(HRFlowable(width="100%", thickness=1, color=colors.HexColor("#bdc3c7")))
    elements.append(Spacer(1, 6 * mm))
    return elements


def _make_table(headers: list, rows: list, col_widths=None) -> Table:
    """Build a styled Table from header labels and row data."""
    data = [headers] + rows
    tbl = Table(data, colWidths=col_widths, repeatRows=1)
    style = TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#2c3e50")),
        ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
        ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
        ("FONTSIZE", (0, 0), (-1, 0), 9),
        ("FONTSIZE", (0, 1), (-1, -1), 8),
        ("ALIGN", (0, 0), (-1, -1), "LEFT"),
        ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
        ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#bdc3c7")),
        ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, colors.HexColor("#f2f4f4")]),
        ("TOPPADDING", (0, 0), (-1, -1), 4),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 4),
        ("LEFTPADDING", (0, 0), (-1, -1), 6),
        ("RIGHTPADDING", (0, 0), (-1, -1), 6),
    ])
    tbl.setStyle(style)
    return tbl


def _build_pdf(build_fn) -> bytes:
    """Create a PDF in memory using *build_fn(elements, doc)*."""
    buf = io.BytesIO()
    doc = SimpleDocTemplate(
        buf,
        pagesize=A4,
        leftMargin=15 * mm,
        rightMargin=15 * mm,
        topMargin=15 * mm,
        bottomMargin=15 * mm,
    )
    elements: list = []
    build_fn(elements, doc)
    doc.build(elements)
    buf.seek(0)
    return buf.read()


# ---------------------------------------------------------------------------
# 1. Invoice PDF
# ---------------------------------------------------------------------------

def generate_invoice_pdf(invoice_data: dict, settings_data: dict) -> bytes:
    """Generate a professional invoice PDF and return the raw bytes."""

    currency = settings_data.get("currency_symbol", "$")

    def _build(elements, doc):
        elements.extend(_clinic_header(settings_data))

        # Invoice title + meta
        elements.append(Paragraph(f"INVOICE #{invoice_data.get('invoice_number', '')}", SECTION_TITLE))

        meta_rows = [
            ["Invoice Date:", invoice_data.get("invoice_date", ""), "Status:", (invoice_data.get("status", "")).upper()],
        ]
        client = invoice_data.get("client", {})
        if client:
            meta_rows.append(["Client:", client.get("full_name", ""), "Phone:", client.get("phone", "")])
            if client.get("address"):
                meta_rows.append(["Address:", client["address"], "", ""])
        if invoice_data.get("pet_name"):
            meta_rows.append(["Pet:", invoice_data["pet_name"], "", ""])

        meta_table = Table(meta_rows, colWidths=[70, 200, 60, 150])
        meta_table.setStyle(TableStyle([
            ("FONTSIZE", (0, 0), (-1, -1), 9),
            ("FONTNAME", (0, 0), (0, -1), "Helvetica-Bold"),
            ("FONTNAME", (2, 0), (2, -1), "Helvetica-Bold"),
            ("VALIGN", (0, 0), (-1, -1), "TOP"),
            ("BOTTOMPADDING", (0, 0), (-1, -1), 2),
        ]))
        elements.append(meta_table)
        elements.append(Spacer(1, 6 * mm))

        # Line items
        headers = ["#", "Type", "Description", "Qty", "Unit Price", "Discount", "Subtotal"]
        rows = []
        for idx, item in enumerate(invoice_data.get("items", []), 1):
            rows.append([
                str(idx),
                item.get("item_type", ""),
                item.get("item_name", ""),
                str(item.get("quantity", 0)),
                f"{currency}{item.get('unit_price', 0):.2f}",
                f"{currency}{item.get('discount', 0):.2f}",
                f"{currency}{item.get('subtotal', 0):.2f}",
            ])
        col_widths = [25, 60, 170, 35, 65, 60, 65]
        elements.append(_make_table(headers, rows, col_widths))
        elements.append(Spacer(1, 4 * mm))

        # Totals
        totals_data = [
            ["", "", "", "", "", "Subtotal:", f"{currency}{invoice_data.get('subtotal', 0):.2f}"],
            ["", "", "", "", "", "Discount:", f"{currency}{invoice_data.get('discount', 0):.2f}"],
            ["", "", "", "", "", f"Tax ({invoice_data.get('tax_rate', 0)}%):", f"{currency}{invoice_data.get('tax_amount', 0):.2f}"],
            ["", "", "", "", "", "Grand Total:", f"{currency}{invoice_data.get('grand_total', 0):.2f}"],
        ]
        t = Table(totals_data, colWidths=col_widths)
        t.setStyle(TableStyle([
            ("FONTSIZE", (0, 0), (-1, -1), 9),
            ("FONTNAME", (5, -1), (6, -1), "Helvetica-Bold"),
            ("ALIGN", (5, 0), (6, -1), "RIGHT"),
            ("LINEABOVE", (5, -1), (6, -1), 1, colors.black),
        ]))
        elements.append(t)
        elements.append(Spacer(1, 6 * mm))

        # Payment history
        payments = invoice_data.get("payments", [])
        if payments:
            elements.append(Paragraph("Payment History", SECTION_TITLE))
            p_headers = ["Date", "Method", "Amount", "Notes"]
            p_rows = [
                [
                    p.get("payment_date", ""),
                    p.get("payment_method", ""),
                    f"{currency}{p.get('amount', 0):.2f}",
                    p.get("notes", "") or "",
                ]
                for p in payments
            ]
            elements.append(_make_table(p_headers, p_rows, [80, 100, 80, 220]))

        # Notes
        if invoice_data.get("notes"):
            elements.append(Spacer(1, 4 * mm))
            elements.append(Paragraph("Notes", SECTION_TITLE))
            elements.append(Paragraph(invoice_data["notes"], BODY))

    return _build_pdf(_build)


# ---------------------------------------------------------------------------
# 2. Prescription PDF
# ---------------------------------------------------------------------------

def generate_prescription_pdf(
    prescription_data: dict,
    visit_data: dict,
    pet_data: dict,
    client_data: dict,
    settings_data: dict,
) -> bytes:
    """Generate a veterinary prescription PDF."""

    def _build(elements, doc):
        elements.extend(_clinic_header(settings_data))

        elements.append(Paragraph("PRESCRIPTION", SECTION_TITLE))

        # Patient / visit info
        meta = [
            ["Date:", prescription_data.get("prescription_date", ""), "Rx #:", str(prescription_data.get("id", ""))],
            ["Patient:", pet_data.get("name", ""), "Species:", pet_data.get("species", "")],
            ["Breed:", pet_data.get("breed", "") or "N/A", "Weight:", f"{pet_data.get('weight', 'N/A')} kg"],
            ["Owner:", client_data.get("full_name", ""), "Phone:", client_data.get("phone", "") or ""],
        ]
        if visit_data.get("diagnosis"):
            meta.append(["Diagnosis:", visit_data["diagnosis"], "", ""])

        mt = Table(meta, colWidths=[65, 200, 60, 155])
        mt.setStyle(TableStyle([
            ("FONTSIZE", (0, 0), (-1, -1), 9),
            ("FONTNAME", (0, 0), (0, -1), "Helvetica-Bold"),
            ("FONTNAME", (2, 0), (2, -1), "Helvetica-Bold"),
            ("VALIGN", (0, 0), (-1, -1), "TOP"),
            ("BOTTOMPADDING", (0, 0), (-1, -1), 2),
        ]))
        elements.append(mt)
        elements.append(Spacer(1, 6 * mm))

        # Medicines table
        headers = ["#", "Medicine", "Dosage", "Frequency", "Duration", "Qty", "Instructions"]
        rows = []
        for idx, item in enumerate(prescription_data.get("items", []), 1):
            rows.append([
                str(idx),
                item.get("medicine_name", ""),
                item.get("dosage", "") or "",
                item.get("frequency", "") or "",
                item.get("duration", "") or "",
                str(item.get("quantity_dispensed", 0)),
                item.get("instructions", "") or "",
            ])
        col_widths = [20, 100, 60, 65, 55, 30, 150]
        elements.append(_make_table(headers, rows, col_widths))

        # Doctor notes
        notes = prescription_data.get("notes") or visit_data.get("doctor_notes")
        if notes:
            elements.append(Spacer(1, 6 * mm))
            elements.append(Paragraph("Doctor Notes", SECTION_TITLE))
            elements.append(Paragraph(notes, BODY))

        elements.append(Spacer(1, 10 * mm))
        elements.append(Paragraph("_________________________", BODY))
        elements.append(Paragraph("Veterinarian Signature", SUBHEADER_STYLE))

    return _build_pdf(_build)


# ---------------------------------------------------------------------------
# 3. Generic Report PDF
# ---------------------------------------------------------------------------

def generate_report_pdf(
    title: str,
    headers: list,
    rows: list,
    settings_data: dict,
    summary: Optional[dict] = None,
) -> bytes:
    """Generate a generic tabular report PDF."""

    def _build(elements, doc):
        elements.extend(_clinic_header(settings_data))

        elements.append(Paragraph(title, SECTION_TITLE))
        elements.append(Paragraph(f"Generated: {datetime.now().strftime('%Y-%m-%d %H:%M')}", SUBHEADER_STYLE))
        elements.append(Spacer(1, 4 * mm))

        if rows:
            # Auto-calculate column widths: distribute evenly across page
            avail_width = doc.width
            n_cols = len(headers)
            col_w = avail_width / n_cols
            col_widths = [col_w] * n_cols
            elements.append(_make_table(headers, rows, col_widths))
        else:
            elements.append(Paragraph("No data available for the selected criteria.", BODY))

        # Summary section
        if summary:
            elements.append(Spacer(1, 8 * mm))
            elements.append(Paragraph("Summary", SECTION_TITLE))
            for key, value in summary.items():
                label = key.replace("_", " ").title()
                elements.append(Paragraph(f"<b>{label}:</b> {value}", BODY))
                elements.append(Spacer(1, 1 * mm))

    return _build_pdf(_build)
