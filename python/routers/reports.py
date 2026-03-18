"""
Reports router — PDF and CSV generation endpoints for VetClinic Pro.
"""

import csv
import io
from datetime import date

from fastapi import APIRouter, Depends, HTTPException, Query
from fastapi.responses import Response, StreamingResponse
from sqlmodel import Session, select
from sqlalchemy import text as sa_text

from db.database import get_session
from models import (
    Client, Pet, Invoice, InvoiceItem, Payment, Medicine, MedicineBatch,
    Prescription, PrescriptionItem, VisitRecord, InsuranceClaim, Product,
    Settings,
)
from services.pdf_service import (
    generate_invoice_pdf,
    generate_prescription_pdf,
    generate_report_pdf,
)

router = APIRouter(prefix="/api/reports", tags=["reports"])


# ---------------------------------------------------------------------------
# helpers
# ---------------------------------------------------------------------------

def _get_settings(session: Session) -> dict:
    """Return clinic settings as a dict, with sensible defaults."""
    stmt = select(Settings)
    settings = session.exec(stmt).first()
    if settings:
        return {
            "clinic_name": settings.clinic_name,
            "clinic_address": settings.clinic_address,
            "clinic_phone": settings.clinic_phone,
            "clinic_email": settings.clinic_email,
            "currency_symbol": settings.currency_symbol,
            "tax_rate": settings.tax_rate,
        }
    return {
        "clinic_name": "VetClinic Pro",
        "clinic_address": None,
        "clinic_phone": None,
        "clinic_email": None,
        "currency_symbol": "$",
        "tax_rate": 0,
    }


def _pdf_response(pdf_bytes: bytes, filename: str) -> Response:
    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )


def _csv_response(content: str, filename: str) -> StreamingResponse:
    return StreamingResponse(
        io.StringIO(content),
        media_type="text/csv",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )


# ---------------------------------------------------------------------------
# Invoice PDF
# ---------------------------------------------------------------------------

@router.post("/invoice/{invoice_id}/pdf")
def invoice_pdf(invoice_id: int, session: Session = Depends(get_session)):
    invoice = session.get(Invoice, invoice_id)
    if not invoice:
        raise HTTPException(status_code=404, detail="Invoice not found")

    client = session.get(Client, invoice.client_id)
    pet_name = ""
    if invoice.pet_id:
        pet = session.get(Pet, invoice.pet_id)
        pet_name = pet.name if pet else ""

    items_stmt = select(InvoiceItem).where(InvoiceItem.invoice_id == invoice_id)
    items = session.exec(items_stmt).all()

    payments_stmt = select(Payment).where(Payment.invoice_id == invoice_id)
    payments = session.exec(payments_stmt).all()

    invoice_data = {
        "invoice_number": invoice.invoice_number,
        "invoice_date": invoice.invoice_date.isoformat() if invoice.invoice_date else "",
        "status": invoice.status,
        "subtotal": invoice.subtotal,
        "discount": invoice.discount,
        "tax_rate": invoice.tax_rate,
        "tax_amount": invoice.tax_amount,
        "grand_total": invoice.grand_total,
        "notes": invoice.notes,
        "pet_name": pet_name,
        "client": {
            "full_name": client.full_name if client else "",
            "phone": client.phone if client else "",
            "address": client.address if client else "",
        },
        "items": [
            {
                "item_type": it.item_type,
                "item_name": it.item_name,
                "quantity": it.quantity,
                "unit_price": it.unit_price,
                "discount": it.discount,
                "subtotal": it.subtotal,
            }
            for it in items
        ],
        "payments": [
            {
                "payment_date": p.payment_date.isoformat() if p.payment_date else "",
                "payment_method": p.payment_method,
                "amount": p.amount,
                "notes": p.notes,
            }
            for p in payments
        ],
    }

    settings = _get_settings(session)
    pdf_bytes = generate_invoice_pdf(invoice_data, settings)
    return _pdf_response(pdf_bytes, f"invoice_{invoice.invoice_number}.pdf")


# ---------------------------------------------------------------------------
# Prescription PDF
# ---------------------------------------------------------------------------

@router.post("/prescription/{prescription_id}/pdf")
def prescription_pdf(prescription_id: int, session: Session = Depends(get_session)):
    prescription = session.get(Prescription, prescription_id)
    if not prescription:
        raise HTTPException(status_code=404, detail="Prescription not found")

    visit = session.get(VisitRecord, prescription.visit_record_id)
    if not visit:
        raise HTTPException(status_code=404, detail="Visit record not found")

    pet = session.get(Pet, visit.pet_id)
    if not pet:
        raise HTTPException(status_code=404, detail="Pet not found")

    client = session.get(Client, pet.owner_id)

    items_stmt = select(PrescriptionItem).where(PrescriptionItem.prescription_id == prescription_id)
    items = session.exec(items_stmt).all()

    prescription_data = {
        "id": prescription.id,
        "prescription_date": prescription.prescription_date.isoformat() if prescription.prescription_date else "",
        "notes": prescription.notes,
        "items": [
            {
                "medicine_name": it.medicine_name,
                "dosage": it.dosage,
                "frequency": it.frequency,
                "duration": it.duration,
                "quantity_dispensed": it.quantity_dispensed,
                "instructions": it.instructions,
            }
            for it in items
        ],
    }
    visit_data = {
        "diagnosis": visit.diagnosis,
        "doctor_notes": visit.doctor_notes,
    }
    pet_data = {
        "name": pet.name,
        "species": pet.species,
        "breed": pet.breed,
        "weight": pet.weight,
    }
    client_data = {
        "full_name": client.full_name if client else "",
        "phone": client.phone if client else "",
    }

    settings = _get_settings(session)
    pdf_bytes = generate_prescription_pdf(prescription_data, visit_data, pet_data, client_data, settings)
    return _pdf_response(pdf_bytes, f"prescription_{prescription_id}.pdf")


# ---------------------------------------------------------------------------
# Revenue Report PDF
# ---------------------------------------------------------------------------

@router.post("/revenue")
def revenue_report_pdf(
    start_date: str = Query(...),
    end_date: str = Query(...),
    session: Session = Depends(get_session),
):
    sql = sa_text("""
        SELECT i.invoice_number, i.invoice_date, c.full_name,
               i.subtotal, i.discount, i.tax_amount, i.grand_total, i.status
        FROM invoices i
        JOIN clients c ON c.id = i.client_id
        WHERE i.invoice_date BETWEEN :s AND :e
        ORDER BY i.invoice_date
    """)
    rows_raw = session.exec(sql, params={"s": start_date, "e": end_date}).all()

    headers = ["Invoice #", "Date", "Client", "Subtotal", "Discount", "Tax", "Total", "Status"]
    rows = [[str(v) for v in r] for r in rows_raw]

    total_revenue = sum(float(r[6]) for r in rows_raw) if rows_raw else 0
    total_invoices = len(rows_raw)

    settings = _get_settings(session)
    currency = settings.get("currency_symbol", "$")
    summary = {
        "date_range": f"{start_date} to {end_date}",
        "total_invoices": str(total_invoices),
        "total_revenue": f"{currency}{total_revenue:,.2f}",
    }

    pdf_bytes = generate_report_pdf(
        title="Revenue Report",
        headers=headers,
        rows=rows,
        settings_data=settings,
        summary=summary,
    )
    return _pdf_response(pdf_bytes, f"revenue_report_{start_date}_{end_date}.pdf")


# ---------------------------------------------------------------------------
# Medicine Stock Report PDF
# ---------------------------------------------------------------------------

@router.post("/medicine-stock")
def medicine_stock_report_pdf(session: Session = Depends(get_session)):
    sql = sa_text("""
        SELECT m.name, m.category, m.form, m.current_stock, m.min_stock_threshold,
               m.cost_price, m.selling_price,
               CASE WHEN m.current_stock < m.min_stock_threshold THEN 'LOW' ELSE 'OK' END AS stock_status
        FROM medicines m
        ORDER BY m.name
    """)
    rows_raw = session.exec(sql).all()

    headers = ["Name", "Category", "Form", "Stock", "Min Threshold", "Cost", "Sell Price", "Status"]
    rows = [[str(v) if v is not None else "" for v in r] for r in rows_raw]

    total_items = len(rows_raw)
    low_stock = sum(1 for r in rows_raw if r[7] == "LOW")
    total_value = sum(r[3] * r[5] for r in rows_raw)

    settings = _get_settings(session)
    currency = settings.get("currency_symbol", "$")
    summary = {
        "total_medicines": str(total_items),
        "low_stock_items": str(low_stock),
        "total_inventory_value_at_cost": f"{currency}{total_value:,.2f}",
    }

    pdf_bytes = generate_report_pdf(
        title="Medicine Stock Report",
        headers=headers,
        rows=rows,
        settings_data=settings,
        summary=summary,
    )
    return _pdf_response(pdf_bytes, "medicine_stock_report.pdf")


# ---------------------------------------------------------------------------
# Visits Report PDF
# ---------------------------------------------------------------------------

@router.post("/visits")
def visits_report_pdf(
    start_date: str = Query(...),
    end_date: str = Query(...),
    session: Session = Depends(get_session),
):
    sql = sa_text("""
        SELECT v.visit_date, p.name AS pet_name, p.species, c.full_name AS owner,
               v.chief_complaint, v.diagnosis
        FROM visit_records v
        JOIN pets p ON p.id = v.pet_id
        JOIN clients c ON c.id = p.owner_id
        WHERE v.visit_date BETWEEN :s AND :e
        ORDER BY v.visit_date
    """)
    rows_raw = session.exec(sql, params={"s": start_date, "e": end_date}).all()

    headers = ["Date", "Pet", "Species", "Owner", "Complaint", "Diagnosis"]
    rows = [[str(v) if v is not None else "" for v in r] for r in rows_raw]

    settings = _get_settings(session)
    summary = {
        "date_range": f"{start_date} to {end_date}",
        "total_visits": str(len(rows_raw)),
    }

    pdf_bytes = generate_report_pdf(
        title="Visit History Report",
        headers=headers,
        rows=rows,
        settings_data=settings,
        summary=summary,
    )
    return _pdf_response(pdf_bytes, f"visits_report_{start_date}_{end_date}.pdf")


# ---------------------------------------------------------------------------
# Insurance Claims Report PDF
# ---------------------------------------------------------------------------

@router.post("/insurance-claims")
def insurance_claims_report_pdf(
    start_date: str = Query(...),
    end_date: str = Query(...),
    session: Session = Depends(get_session),
):
    sql = sa_text("""
        SELECT ic.claim_number, ic.insurance_company, c.full_name,
               ic.date_submitted, ic.claimed_amount, ic.approved_amount,
               ic.status, ic.date_resolved
        FROM insurance_claims ic
        JOIN clients c ON c.id = ic.client_id
        WHERE (ic.date_submitted BETWEEN :s AND :e)
           OR (ic.date_resolved BETWEEN :s AND :e)
        ORDER BY ic.date_submitted
    """)
    rows_raw = session.exec(sql, params={"s": start_date, "e": end_date}).all()

    headers = ["Claim #", "Company", "Client", "Submitted", "Claimed", "Approved", "Status", "Resolved"]
    rows = [[str(v) if v is not None else "" for v in r] for r in rows_raw]

    total_claimed = sum(r[4] for r in rows_raw if r[4]) if rows_raw else 0
    total_approved = sum(r[5] for r in rows_raw if r[5]) if rows_raw else 0

    settings = _get_settings(session)
    currency = settings.get("currency_symbol", "$")
    summary = {
        "date_range": f"{start_date} to {end_date}",
        "total_claims": str(len(rows_raw)),
        "total_claimed": f"{currency}{total_claimed:,.2f}",
        "total_approved": f"{currency}{total_approved:,.2f}",
    }

    pdf_bytes = generate_report_pdf(
        title="Insurance Claims Report",
        headers=headers,
        rows=rows,
        settings_data=settings,
        summary=summary,
    )
    return _pdf_response(pdf_bytes, f"insurance_claims_{start_date}_{end_date}.pdf")


# ---------------------------------------------------------------------------
# Product Sales Report PDF
# ---------------------------------------------------------------------------

@router.post("/product-sales")
def product_sales_report_pdf(
    start_date: str = Query(...),
    end_date: str = Query(...),
    session: Session = Depends(get_session),
):
    sql = sa_text("""
        SELECT ii.item_name, SUM(ii.quantity) AS units_sold,
               SUM(ii.subtotal) AS revenue,
               SUM(ii.quantity * (SELECT COALESCE(p.cost_price, 0) FROM products p WHERE p.id = ii.product_id)) AS cost
        FROM invoice_items ii
        JOIN invoices i ON i.id = ii.invoice_id
        WHERE ii.item_type = 'product'
          AND i.invoice_date BETWEEN :s AND :e
        GROUP BY ii.item_name
        ORDER BY revenue DESC
    """)
    rows_raw = session.exec(sql, params={"s": start_date, "e": end_date}).all()

    headers = ["Product", "Units Sold", "Revenue", "Cost", "Profit"]
    rows = []
    total_revenue = 0.0
    total_profit = 0.0
    for r in rows_raw:
        revenue = float(r[2] or 0)
        cost = float(r[3] or 0)
        profit = revenue - cost
        total_revenue += revenue
        total_profit += profit
        rows.append([
            str(r[0]),
            str(round(r[1], 2)),
            f"{revenue:.2f}",
            f"{cost:.2f}",
            f"{profit:.2f}",
        ])

    settings = _get_settings(session)
    currency = settings.get("currency_symbol", "$")
    summary = {
        "date_range": f"{start_date} to {end_date}",
        "total_products_sold": str(len(rows_raw)),
        "total_revenue": f"{currency}{total_revenue:,.2f}",
        "total_profit": f"{currency}{total_profit:,.2f}",
    }

    pdf_bytes = generate_report_pdf(
        title="Product Sales Report",
        headers=headers,
        rows=rows,
        settings_data=settings,
        summary=summary,
    )
    return _pdf_response(pdf_bytes, f"product_sales_{start_date}_{end_date}.pdf")


# ---------------------------------------------------------------------------
# JSON Data Endpoints (consumed by Reports page)
# ---------------------------------------------------------------------------

@router.get("/revenue")
def revenue_report_json(
    start_date: str = Query(None),
    end_date: str = Query(None),
    session: Session = Depends(get_session),
):
    today = date.today().isoformat()
    s = start_date or "2000-01-01"
    e = end_date or today

    # Summary totals
    summary_sql = sa_text("""
        SELECT
            COALESCE(SUM(grand_total), 0) AS total_revenue,
            COUNT(*) AS total_invoices,
            COALESCE(AVG(grand_total), 0) AS avg_invoice,
            COALESCE(SUM(CASE WHEN status IN ('pending', 'overdue', 'partially_paid') THEN grand_total - COALESCE(
                (SELECT SUM(p.amount) FROM payments p WHERE p.invoice_id = i.id), 0
            ) ELSE 0 END), 0) AS outstanding
        FROM invoices i
        WHERE i.invoice_date BETWEEN :s AND :e
    """)
    row = session.exec(summary_sql, params={"s": s, "e": e}).first()

    # Monthly breakdown
    breakdown_sql = sa_text("""
        SELECT
            strftime('%Y-%m', i.invoice_date) AS period,
            SUM(i.grand_total) AS revenue,
            COUNT(*) AS invoice_count,
            COALESCE(SUM(
                (SELECT COALESCE(SUM(p.amount), 0) FROM payments p WHERE p.invoice_id = i.id)
            ), 0) AS collected
        FROM invoices i
        WHERE i.invoice_date BETWEEN :s AND :e
        GROUP BY period
        ORDER BY period
    """)
    breakdown_rows = session.exec(breakdown_sql, params={"s": s, "e": e}).all()

    return {
        "total_revenue": float(row[0]) if row else 0,
        "total_invoices": int(row[1]) if row else 0,
        "avg_invoice": round(float(row[2]), 2) if row else 0,
        "outstanding": round(float(row[3]), 2) if row else 0,
        "breakdown": [
            {
                "period": r[0],
                "revenue": round(float(r[1]), 2),
                "invoice_count": int(r[2]),
                "collected": round(float(r[3]), 2),
            }
            for r in breakdown_rows
        ],
    }


@router.get("/clients")
def client_report_json(
    start_date: str = Query(None),
    end_date: str = Query(None),
    session: Session = Depends(get_session),
):
    today = date.today().isoformat()
    s = start_date or "2000-01-01"
    e = end_date or today

    sql = sa_text("""
        SELECT
            c.full_name AS name,
            (SELECT COUNT(*) FROM pets p WHERE p.owner_id = c.id) AS pet_count,
            (SELECT COUNT(*) FROM visit_records v
             JOIN pets p ON p.id = v.pet_id
             WHERE p.owner_id = c.id AND v.visit_date BETWEEN :s AND :e) AS visit_count,
            COALESCE((SELECT SUM(i.grand_total) FROM invoices i
             WHERE i.client_id = c.id AND i.invoice_date BETWEEN :s AND :e), 0) AS total_spent,
            (SELECT MAX(v.visit_date) FROM visit_records v
             JOIN pets p ON p.id = v.pet_id
             WHERE p.owner_id = c.id) AS last_visit
        FROM clients c
        ORDER BY total_spent DESC
    """)
    rows = session.exec(sql, params={"s": s, "e": e}).all()

    return [
        {
            "name": r[0],
            "pet_count": int(r[1]),
            "visit_count": int(r[2]),
            "total_spent": round(float(r[3]), 2),
            "last_visit": str(r[4]) if r[4] else None,
        }
        for r in rows
    ]


@router.get("/inventory")
def inventory_report_json(
    start_date: str = Query(None),
    end_date: str = Query(None),
    session: Session = Depends(get_session),
):
    # Medicines
    med_sql = sa_text("""
        SELECT m.name, 'medicine' AS type, m.category,
               m.current_stock, m.current_stock * m.cost_price AS stock_value,
               m.min_stock_threshold AS min_stock
        FROM medicines m
        ORDER BY m.name
    """)
    med_rows = session.exec(med_sql).all()

    # Products
    prod_sql = sa_text("""
        SELECT p.name, 'product' AS type, p.category,
               p.current_stock,
               p.current_stock * p.cost_price AS stock_value,
               p.min_stock_threshold AS min_stock
        FROM products p
        ORDER BY p.name
    """)
    prod_rows = session.exec(prod_sql).all()

    combined = []
    for r in list(med_rows) + list(prod_rows):
        combined.append({
            "name": r[0],
            "type": r[1],
            "category": r[2],
            "current_stock": round(float(r[3] or 0), 2),
            "stock_value": round(float(r[4] or 0), 2),
            "min_stock": round(float(r[5] or 0), 2),
        })
    return combined


@router.get("/medical")
def medical_report_json(
    start_date: str = Query(None),
    end_date: str = Query(None),
    session: Session = Depends(get_session),
):
    today = date.today().isoformat()
    s = start_date or "2000-01-01"
    e = end_date or today

    # Totals
    totals_sql = sa_text("""
        SELECT
            (SELECT COUNT(*) FROM visit_records WHERE visit_date BETWEEN :s AND :e) AS total_visits,
            (SELECT COUNT(*) FROM vaccinations WHERE date_given BETWEEN :s AND :e) AS total_vaccinations,
            (SELECT COUNT(*) FROM visit_records WHERE visit_type = 'surgery' AND visit_date BETWEEN :s AND :e) AS total_surgeries,
            (SELECT COUNT(*) FROM prescriptions WHERE prescription_date BETWEEN :s AND :e) AS total_prescriptions
    """)
    t = session.exec(totals_sql, params={"s": s, "e": e}).first()

    total_visits = int(t[0]) if t else 0

    # Visit breakdown by type
    breakdown_sql = sa_text("""
        SELECT COALESCE(visit_type, 'unknown') AS type, COUNT(*) AS count
        FROM visit_records
        WHERE visit_date BETWEEN :s AND :e
        GROUP BY visit_type
        ORDER BY count DESC
    """)
    breakdown_rows = session.exec(breakdown_sql, params={"s": s, "e": e}).all()

    visit_breakdown = []
    for r in breakdown_rows:
        count = int(r[1])
        visit_breakdown.append({
            "type": r[0] or "unknown",
            "count": count,
            "percentage": round((count / total_visits) * 100, 1) if total_visits > 0 else 0,
        })

    # Common diagnoses
    diag_sql = sa_text("""
        SELECT diagnosis, COUNT(*) AS count
        FROM visit_records
        WHERE visit_date BETWEEN :s AND :e AND diagnosis IS NOT NULL AND diagnosis != ''
        GROUP BY diagnosis
        ORDER BY count DESC
        LIMIT 15
    """)
    diag_rows = session.exec(diag_sql, params={"s": s, "e": e}).all()

    return {
        "total_visits": total_visits,
        "total_vaccinations": int(t[1]) if t else 0,
        "total_surgeries": int(t[2]) if t else 0,
        "total_prescriptions": int(t[3]) if t else 0,
        "visit_breakdown": visit_breakdown,
        "common_diagnoses": [
            {"diagnosis": r[0], "count": int(r[1])} for r in diag_rows
        ],
    }


# ---------------------------------------------------------------------------
# CSV Export
# ---------------------------------------------------------------------------

def _rows_to_csv(headers: list, rows: list) -> str:
    buf = io.StringIO()
    writer = csv.writer(buf)
    writer.writerow(headers)
    writer.writerows(rows)
    return buf.getvalue()


@router.get("/export/csv/{report_type}")
def export_csv(
    report_type: str,
    start_date: str = Query(None),
    end_date: str = Query(None),
    session: Session = Depends(get_session),
):
    today = date.today().isoformat()
    s = start_date or "2000-01-01"
    e = end_date or today

    if report_type == "revenue":
        sql = sa_text("""
            SELECT i.invoice_number, i.invoice_date, c.full_name,
                   i.subtotal, i.discount, i.tax_amount, i.grand_total, i.status
            FROM invoices i
            JOIN clients c ON c.id = i.client_id
            WHERE i.invoice_date BETWEEN :s AND :e
            ORDER BY i.invoice_date
        """)
        rows_raw = session.exec(sql, params={"s": s, "e": e}).all()
        headers = ["Invoice #", "Date", "Client", "Subtotal", "Discount", "Tax", "Total", "Status"]
        rows = [[str(v) if v is not None else "" for v in r] for r in rows_raw]
        content = _rows_to_csv(headers, rows)
        return _csv_response(content, f"revenue_{s}_{e}.csv")

    elif report_type == "medicine-stock":
        sql = sa_text("""
            SELECT m.name, m.category, m.form, m.current_stock, m.min_stock_threshold,
                   m.cost_price, m.selling_price,
                   CASE WHEN m.current_stock < m.min_stock_threshold THEN 'LOW' ELSE 'OK' END
            FROM medicines m ORDER BY m.name
        """)
        rows_raw = session.exec(sql).all()
        headers = ["Name", "Category", "Form", "Stock", "Min Threshold", "Cost Price", "Selling Price", "Status"]
        rows = [[str(v) if v is not None else "" for v in r] for r in rows_raw]
        content = _rows_to_csv(headers, rows)
        return _csv_response(content, "medicine_stock.csv")

    elif report_type == "visits":
        sql = sa_text("""
            SELECT v.visit_date, p.name, p.species, c.full_name,
                   v.chief_complaint, v.diagnosis
            FROM visit_records v
            JOIN pets p ON p.id = v.pet_id
            JOIN clients c ON c.id = p.owner_id
            WHERE v.visit_date BETWEEN :s AND :e
            ORDER BY v.visit_date
        """)
        rows_raw = session.exec(sql, params={"s": s, "e": e}).all()
        headers = ["Date", "Pet", "Species", "Owner", "Complaint", "Diagnosis"]
        rows = [[str(v) if v is not None else "" for v in r] for r in rows_raw]
        content = _rows_to_csv(headers, rows)
        return _csv_response(content, f"visits_{s}_{e}.csv")

    elif report_type == "insurance-claims":
        sql = sa_text("""
            SELECT ic.claim_number, ic.insurance_company, c.full_name,
                   ic.date_submitted, ic.claimed_amount, ic.approved_amount,
                   ic.status, ic.date_resolved
            FROM insurance_claims ic
            JOIN clients c ON c.id = ic.client_id
            WHERE (ic.date_submitted BETWEEN :s AND :e)
               OR (ic.date_resolved BETWEEN :s AND :e)
            ORDER BY ic.date_submitted
        """)
        rows_raw = session.exec(sql, params={"s": s, "e": e}).all()
        headers = ["Claim #", "Company", "Client", "Submitted", "Claimed", "Approved", "Status", "Resolved"]
        rows = [[str(v) if v is not None else "" for v in r] for r in rows_raw]
        content = _rows_to_csv(headers, rows)
        return _csv_response(content, f"insurance_claims_{s}_{e}.csv")

    elif report_type == "product-sales":
        sql = sa_text("""
            SELECT ii.item_name, SUM(ii.quantity), SUM(ii.subtotal)
            FROM invoice_items ii
            JOIN invoices i ON i.id = ii.invoice_id
            WHERE ii.item_type = 'product'
              AND i.invoice_date BETWEEN :s AND :e
            GROUP BY ii.item_name
            ORDER BY SUM(ii.subtotal) DESC
        """)
        rows_raw = session.exec(sql, params={"s": s, "e": e}).all()
        headers = ["Product", "Units Sold", "Revenue"]
        rows = [[str(v) if v is not None else "" for v in r] for r in rows_raw]
        content = _rows_to_csv(headers, rows)
        return _csv_response(content, f"product_sales_{s}_{e}.csv")

    else:
        raise HTTPException(status_code=400, detail=f"Unknown report type: {report_type}. Valid types: revenue, medicine-stock, visits, insurance-claims, product-sales")
