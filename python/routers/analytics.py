"""
Analytics router — comprehensive KPI and chart-data endpoints for VetClinic Pro.
Every endpoint returns JSON arrays shaped for Recharts consumption.
"""

from datetime import date, datetime, timedelta
from typing import Optional

from fastapi import APIRouter, Depends, Query
from sqlmodel import Session, select, func, col, text
from sqlalchemy import text as sa_text

from db.database import get_session
from models import (
    Client, Pet, VisitRecord, Invoice, InvoiceItem, Payment,
    Medicine, MedicineBatch, StockAdjustment, Product, ProductBatch,
    Prescription, PrescriptionItem, Vaccination, InsuranceClaim, Settings,
)

router = APIRouter(prefix="/api/analytics", tags=["analytics"])


# ---------------------------------------------------------------------------
# helpers
# ---------------------------------------------------------------------------

def _date_trunc_expr(granularity: str, column: str) -> str:
    """Return a SQLite strftime expression that truncates *column* to the
    requested granularity (day / week / month)."""
    if granularity == "month":
        return f"strftime('%Y-%m-01', {column})"
    elif granularity == "week":
        # ISO week start (Monday). SQLite: %w gives 0=Sunday..6=Saturday.
        # julianday trick: subtract (weekday) days to get Monday.
        return f"date({column}, '-' || ((cast(strftime('%w', {column}) as int) + 6) % 7) || ' days')"
    else:  # day
        return f"date({column})"


def _prev_period(start: str, end: str):
    """Return (prev_start, prev_end) strings covering the same duration
    immediately before [start, end]."""
    s = datetime.strptime(start, "%Y-%m-%d").date()
    e = datetime.strptime(end, "%Y-%m-%d").date()
    duration = (e - s).days + 1
    prev_end = s - timedelta(days=1)
    prev_start = prev_end - timedelta(days=duration - 1)
    return prev_start.isoformat(), prev_end.isoformat()


def _pct_change(current: float, previous: float) -> float:
    if previous and previous > 0:
        return round((current - previous) / previous * 100, 1)
    return 0.0


def _scalar(result) -> float:
    """Safely pull a single numeric value from a scalar query result."""
    val = result
    if val is None:
        return 0.0
    return float(val)


# ---------------------------------------------------------------------------
# 1. Overview KPIs
# ---------------------------------------------------------------------------

@router.get("/overview")
def analytics_overview(
    start_date: str = Query(..., description="YYYY-MM-DD"),
    end_date: str = Query(..., description="YYYY-MM-DD"),
    granularity: str = Query("day"),
    session: Session = Depends(get_session),
):
    prev_start, prev_end = _prev_period(start_date, end_date)

    # total_revenue
    cur_rev = _scalar(session.exec(
        sa_text("SELECT COALESCE(SUM(grand_total), 0) FROM invoices WHERE invoice_date BETWEEN :s AND :e"),
        params={"s": start_date, "e": end_date},
    ).scalar_one())
    prev_rev = _scalar(session.exec(
        sa_text("SELECT COALESCE(SUM(grand_total), 0) FROM invoices WHERE invoice_date BETWEEN :s AND :e"),
        params={"s": prev_start, "e": prev_end},
    ).scalar_one())

    # total_invoices
    cur_inv = _scalar(session.exec(
        sa_text("SELECT COUNT(*) FROM invoices WHERE invoice_date BETWEEN :s AND :e"),
        params={"s": start_date, "e": end_date},
    ).scalar_one())
    prev_inv = _scalar(session.exec(
        sa_text("SELECT COUNT(*) FROM invoices WHERE invoice_date BETWEEN :s AND :e"),
        params={"s": prev_start, "e": prev_end},
    ).scalar_one())

    # new_clients
    cur_cli = _scalar(session.exec(
        sa_text("SELECT COUNT(*) FROM clients WHERE client_since BETWEEN :s AND :e"),
        params={"s": start_date, "e": end_date},
    ).scalar_one())
    prev_cli = _scalar(session.exec(
        sa_text("SELECT COUNT(*) FROM clients WHERE client_since BETWEEN :s AND :e"),
        params={"s": prev_start, "e": prev_end},
    ).scalar_one())

    # active_pets — pets that had a visit in the period
    cur_pets = _scalar(session.exec(
        sa_text("SELECT COUNT(DISTINCT pet_id) FROM visit_records WHERE visit_date BETWEEN :s AND :e"),
        params={"s": start_date, "e": end_date},
    ).scalar_one())
    prev_pets = _scalar(session.exec(
        sa_text("SELECT COUNT(DISTINCT pet_id) FROM visit_records WHERE visit_date BETWEEN :s AND :e"),
        params={"s": prev_start, "e": prev_end},
    ).scalar_one())

    # low_stock_count (medicines below threshold — current snapshot)
    low_stock = _scalar(session.exec(
        sa_text("SELECT COUNT(*) FROM medicines WHERE current_stock < min_stock_threshold"),
    ).scalar_one())

    # expiring_soon_count — batches expiring within 30 days of end_date
    exp_cutoff = (datetime.strptime(end_date, "%Y-%m-%d").date() + timedelta(days=30)).isoformat()
    expiring = _scalar(session.exec(
        sa_text(
            "SELECT COUNT(*) FROM medicine_batches WHERE expiry_date IS NOT NULL "
            "AND expiry_date <= :cutoff AND quantity > 0"
        ),
        params={"cutoff": exp_cutoff},
    ).scalar_one())

    return [
        {"metric": "total_revenue", "value": cur_rev, "percent_change": _pct_change(cur_rev, prev_rev)},
        {"metric": "total_invoices", "value": int(cur_inv), "percent_change": _pct_change(cur_inv, prev_inv)},
        {"metric": "new_clients", "value": int(cur_cli), "percent_change": _pct_change(cur_cli, prev_cli)},
        {"metric": "active_pets", "value": int(cur_pets), "percent_change": _pct_change(cur_pets, prev_pets)},
        {"metric": "low_stock_count", "value": int(low_stock), "percent_change": 0},
        {"metric": "expiring_soon_count", "value": int(expiring), "percent_change": 0},
    ]


# ---------------------------------------------------------------------------
# 2. Revenue Trend
# ---------------------------------------------------------------------------

@router.get("/revenue-trend")
def revenue_trend(
    start_date: str = Query(...),
    end_date: str = Query(...),
    granularity: str = Query("day"),
    session: Session = Depends(get_session),
):
    dt = _date_trunc_expr(granularity, "i.invoice_date")
    sql = sa_text(f"""
        SELECT {dt} AS date,
               COALESCE(SUM(ii.subtotal), 0) AS total_revenue,
               COALESCE(SUM(CASE WHEN ii.item_type = 'medicine' THEN ii.subtotal ELSE 0 END), 0) AS medicine_revenue,
               COALESCE(SUM(CASE WHEN ii.item_type = 'service' THEN ii.subtotal ELSE 0 END), 0) AS services_revenue,
               COALESCE(SUM(CASE WHEN ii.item_type = 'product' THEN ii.subtotal ELSE 0 END), 0) AS accessories_revenue
        FROM invoices i
        JOIN invoice_items ii ON ii.invoice_id = i.id
        WHERE i.invoice_date BETWEEN :s AND :e
        GROUP BY 1 ORDER BY 1
    """)
    rows = session.exec(sql, params={"s": start_date, "e": end_date}).all()
    return [
        {
            "date": r[0],
            "total_revenue": round(r[1], 2),
            "medicine_revenue": round(r[2], 2),
            "services_revenue": round(r[3], 2),
            "accessories_revenue": round(r[4], 2),
        }
        for r in rows
    ]


# ---------------------------------------------------------------------------
# 3. Revenue vs Cost
# ---------------------------------------------------------------------------

@router.get("/revenue-vs-cost")
def revenue_vs_cost(
    start_date: str = Query(...),
    end_date: str = Query(...),
    granularity: str = Query("day"),
    session: Session = Depends(get_session),
):
    dt = _date_trunc_expr(granularity, "i.invoice_date")
    sql = sa_text(f"""
        SELECT {dt} AS date,
               COALESCE(SUM(ii.subtotal), 0) AS revenue,
               COALESCE(SUM(
                   CASE WHEN ii.medicine_id IS NOT NULL THEN
                       (SELECT COALESCE(m.cost_price, 0) FROM medicines m WHERE m.id = ii.medicine_id) * ii.quantity
                   WHEN ii.product_id IS NOT NULL THEN
                       (SELECT COALESCE(p.cost_price, 0) FROM products p WHERE p.id = ii.product_id) * ii.quantity
                   ELSE 0 END
               ), 0) AS cogs
        FROM invoices i
        JOIN invoice_items ii ON ii.invoice_id = i.id
        WHERE i.invoice_date BETWEEN :s AND :e
        GROUP BY 1 ORDER BY 1
    """)
    rows = session.exec(sql, params={"s": start_date, "e": end_date}).all()
    return [
        {
            "date": r[0],
            "revenue": round(r[1], 2),
            "cogs": round(r[2], 2),
            "profit": round(r[1] - r[2], 2),
        }
        for r in rows
    ]


# ---------------------------------------------------------------------------
# 4. Revenue by Category
# ---------------------------------------------------------------------------

@router.get("/revenue-by-category")
def revenue_by_category(
    start_date: str = Query(...),
    end_date: str = Query(...),
    granularity: str = Query("day"),
    session: Session = Depends(get_session),
):
    dt = _date_trunc_expr(granularity, "i.invoice_date")
    sql = sa_text(f"""
        SELECT {dt} AS date,
               COALESCE(SUM(CASE WHEN ii.item_type = 'service' THEN ii.subtotal ELSE 0 END), 0) AS services,
               COALESCE(SUM(CASE WHEN ii.item_type = 'medicine' THEN ii.subtotal ELSE 0 END), 0) AS medicines,
               COALESCE(SUM(CASE WHEN ii.item_type = 'product' THEN ii.subtotal ELSE 0 END), 0) AS accessories
        FROM invoices i
        JOIN invoice_items ii ON ii.invoice_id = i.id
        WHERE i.invoice_date BETWEEN :s AND :e
        GROUP BY 1 ORDER BY 1
    """)
    rows = session.exec(sql, params={"s": start_date, "e": end_date}).all()
    return [
        {
            "date": r[0],
            "services": round(r[1], 2),
            "medicines": round(r[2], 2),
            "accessories": round(r[3], 2),
        }
        for r in rows
    ]


# ---------------------------------------------------------------------------
# 5. Top Clients
# ---------------------------------------------------------------------------

@router.get("/top-clients")
def top_clients(
    start_date: str = Query(...),
    end_date: str = Query(...),
    granularity: str = Query("day"),
    limit: int = Query(10),
    session: Session = Depends(get_session),
):
    sql = sa_text("""
        SELECT c.full_name AS client_name,
               COALESCE(SUM(i.grand_total), 0) AS total_spend,
               COUNT(i.id) AS invoice_count
        FROM invoices i
        JOIN clients c ON c.id = i.client_id
        WHERE i.invoice_date BETWEEN :s AND :e
        GROUP BY c.id
        ORDER BY total_spend DESC
        LIMIT :lim
    """)
    rows = session.exec(sql, params={"s": start_date, "e": end_date, "lim": limit}).all()
    return [
        {"client_name": r[0], "total_spend": round(r[1], 2), "invoice_count": int(r[2])}
        for r in rows
    ]


# ---------------------------------------------------------------------------
# 6. Payment Methods
# ---------------------------------------------------------------------------

@router.get("/payment-methods")
def payment_methods(
    start_date: str = Query(...),
    end_date: str = Query(...),
    granularity: str = Query("day"),
    session: Session = Depends(get_session),
):
    sql = sa_text("""
        SELECT p.payment_method AS method,
               COUNT(*) AS count,
               COALESCE(SUM(p.amount), 0) AS amount
        FROM payments p
        WHERE p.payment_date BETWEEN :s AND :e
        GROUP BY p.payment_method
        ORDER BY amount DESC
    """)
    rows = session.exec(sql, params={"s": start_date, "e": end_date}).all()
    total = sum(r[2] for r in rows) or 1
    return [
        {
            "method": r[0],
            "count": int(r[1]),
            "amount": round(r[2], 2),
            "percentage": round(r[2] / total * 100, 1),
        }
        for r in rows
    ]


# ---------------------------------------------------------------------------
# 7. Invoice Aging
# ---------------------------------------------------------------------------

@router.get("/invoice-aging")
def invoice_aging(
    start_date: str = Query(...),
    end_date: str = Query(...),
    granularity: str = Query("day"),
    session: Session = Depends(get_session),
):
    sql = sa_text("""
        SELECT
            CASE
                WHEN julianday('now') - julianday(invoice_date) <= 7 THEN '0-7'
                WHEN julianday('now') - julianday(invoice_date) <= 30 THEN '8-30'
                WHEN julianday('now') - julianday(invoice_date) <= 60 THEN '31-60'
                ELSE '60+'
            END AS bucket,
            COUNT(*) AS count,
            COALESCE(SUM(grand_total), 0) AS total_amount
        FROM invoices
        WHERE status != 'paid'
          AND invoice_date BETWEEN :s AND :e
        GROUP BY bucket
        ORDER BY
            CASE bucket
                WHEN '0-7' THEN 1
                WHEN '8-30' THEN 2
                WHEN '31-60' THEN 3
                ELSE 4
            END
    """)
    rows = session.exec(sql, params={"s": start_date, "e": end_date}).all()
    return [
        {"bucket": r[0], "count": int(r[1]), "total_amount": round(r[2], 2)}
        for r in rows
    ]


# ---------------------------------------------------------------------------
# 8. Monthly P&L
# ---------------------------------------------------------------------------

@router.get("/monthly-pl")
def monthly_pl(
    start_date: str = Query(...),
    end_date: str = Query(...),
    granularity: str = Query("day"),
    session: Session = Depends(get_session),
):
    sql = sa_text("""
        SELECT strftime('%Y-%m', i.invoice_date) AS month,
               COALESCE(SUM(ii.subtotal), 0) AS revenue,
               COALESCE(SUM(
                   CASE WHEN ii.medicine_id IS NOT NULL THEN
                       (SELECT COALESCE(m.cost_price, 0) FROM medicines m WHERE m.id = ii.medicine_id) * ii.quantity
                   WHEN ii.product_id IS NOT NULL THEN
                       (SELECT COALESCE(p.cost_price, 0) FROM products p WHERE p.id = ii.product_id) * ii.quantity
                   ELSE 0 END
               ), 0) AS cogs
        FROM invoices i
        JOIN invoice_items ii ON ii.invoice_id = i.id
        WHERE i.invoice_date BETWEEN :s AND :e
        GROUP BY 1 ORDER BY 1
    """)
    rows = session.exec(sql, params={"s": start_date, "e": end_date}).all()
    return [
        {
            "month": r[0],
            "revenue": round(r[1], 2),
            "cogs": round(r[2], 2),
            "gross_profit": round(r[1] - r[2], 2),
            "profit_margin_pct": round((r[1] - r[2]) / r[1] * 100, 1) if r[1] > 0 else 0,
        }
        for r in rows
    ]


# ---------------------------------------------------------------------------
# 9. Visit Trend
# ---------------------------------------------------------------------------

@router.get("/visit-trend")
def visit_trend(
    start_date: str = Query(...),
    end_date: str = Query(...),
    granularity: str = Query("day"),
    session: Session = Depends(get_session),
):
    dt = _date_trunc_expr(granularity, "visit_date")
    sql = sa_text(f"""
        SELECT {dt} AS date, COUNT(*) AS visit_count
        FROM visit_records
        WHERE visit_date BETWEEN :s AND :e
        GROUP BY 1 ORDER BY 1
    """)
    rows = session.exec(sql, params={"s": start_date, "e": end_date}).all()
    return [{"date": r[0], "visit_count": int(r[1])} for r in rows]


# ---------------------------------------------------------------------------
# 10. Species Distribution
# ---------------------------------------------------------------------------

@router.get("/species-distribution")
def species_distribution(
    start_date: str = Query(...),
    end_date: str = Query(...),
    granularity: str = Query("day"),
    session: Session = Depends(get_session),
):
    sql = sa_text("""
        SELECT species, COUNT(*) AS count
        FROM pets
        GROUP BY species
        ORDER BY count DESC
    """)
    rows = session.exec(sql).all()
    total = sum(r[1] for r in rows) or 1
    return [
        {
            "species": r[0],
            "count": int(r[1]),
            "percentage": round(r[1] / total * 100, 1),
        }
        for r in rows
    ]


# ---------------------------------------------------------------------------
# 11. Breed Distribution
# ---------------------------------------------------------------------------

@router.get("/breed-distribution")
def breed_distribution(
    start_date: str = Query(...),
    end_date: str = Query(...),
    granularity: str = Query("day"),
    limit: int = Query(10),
    session: Session = Depends(get_session),
):
    sql = sa_text("""
        SELECT COALESCE(breed, 'Unknown') AS breed, species, COUNT(*) AS count
        FROM pets
        GROUP BY breed, species
        ORDER BY count DESC
        LIMIT :lim
    """)
    rows = session.exec(sql, params={"lim": limit}).all()
    return [{"breed": r[0], "species": r[1], "count": int(r[2])} for r in rows]


# ---------------------------------------------------------------------------
# 12. Top Diagnoses
# ---------------------------------------------------------------------------

@router.get("/top-diagnoses")
def top_diagnoses(
    start_date: str = Query(...),
    end_date: str = Query(...),
    granularity: str = Query("day"),
    limit: int = Query(10),
    session: Session = Depends(get_session),
):
    sql = sa_text("""
        SELECT diagnosis, COUNT(*) AS count
        FROM visit_records
        WHERE diagnosis IS NOT NULL AND diagnosis != ''
          AND visit_date BETWEEN :s AND :e
        GROUP BY diagnosis
        ORDER BY count DESC
        LIMIT :lim
    """)
    rows = session.exec(sql, params={"s": start_date, "e": end_date, "lim": limit}).all()
    return [{"diagnosis": r[0], "count": int(r[1])} for r in rows]


# ---------------------------------------------------------------------------
# 13. Vaccination Calendar
# ---------------------------------------------------------------------------

@router.get("/vaccination-calendar")
def vaccination_calendar(
    start_date: str = Query(...),
    end_date: str = Query(...),
    granularity: str = Query("day"),
    session: Session = Depends(get_session),
):
    today = date.today().isoformat()
    cutoff = (date.today() + timedelta(days=90)).isoformat()
    sql = sa_text("""
        SELECT date(next_due_date, '-' || ((cast(strftime('%w', next_due_date) as int) + 6) % 7) || ' days') AS week_start,
               COUNT(*) AS due_count
        FROM vaccinations
        WHERE next_due_date IS NOT NULL
          AND next_due_date BETWEEN :today AND :cutoff
        GROUP BY 1 ORDER BY 1
    """)
    rows = session.exec(sql, params={"today": today, "cutoff": cutoff}).all()
    return [{"week_start": r[0], "due_count": int(r[1])} for r in rows]


# ---------------------------------------------------------------------------
# 14. Pet Age Distribution
# ---------------------------------------------------------------------------

@router.get("/pet-age-distribution")
def pet_age_distribution(
    start_date: str = Query(...),
    end_date: str = Query(...),
    granularity: str = Query("day"),
    session: Session = Depends(get_session),
):
    sql = sa_text("""
        SELECT
            CASE
                WHEN age_years < 1 THEN '<1'
                WHEN age_years < 3 THEN '1-2'
                WHEN age_years < 6 THEN '3-5'
                WHEN age_years < 10 THEN '6-9'
                ELSE '10+'
            END AS age_bucket,
            species,
            COUNT(*) AS count
        FROM (
            SELECT species,
                   (julianday('now') - julianday(date_of_birth)) / 365.25 AS age_years
            FROM pets
            WHERE date_of_birth IS NOT NULL
        ) sub
        GROUP BY age_bucket, species
        ORDER BY
            CASE age_bucket
                WHEN '<1' THEN 1
                WHEN '1-2' THEN 2
                WHEN '3-5' THEN 3
                WHEN '6-9' THEN 4
                ELSE 5
            END, species
    """)
    rows = session.exec(sql).all()
    return [{"age_bucket": r[0], "species": r[1], "count": int(r[2])} for r in rows]


# ---------------------------------------------------------------------------
# 15. Dispensing Trend (Top 5 medicines)
# ---------------------------------------------------------------------------

@router.get("/dispensing-trend")
def dispensing_trend(
    start_date: str = Query(...),
    end_date: str = Query(...),
    granularity: str = Query("day"),
    session: Session = Depends(get_session),
):
    # Step 1: find top 5 medicines by units dispensed in the period
    top_sql = sa_text("""
        SELECT ii.item_name, SUM(ii.quantity) AS total_qty
        FROM invoice_items ii
        JOIN invoices i ON i.id = ii.invoice_id
        WHERE ii.item_type = 'medicine'
          AND i.invoice_date BETWEEN :s AND :e
        GROUP BY ii.item_name
        ORDER BY total_qty DESC
        LIMIT 5
    """)
    top_rows = session.exec(top_sql, params={"s": start_date, "e": end_date}).all()
    top_names = [r[0] for r in top_rows]

    if not top_names:
        return []

    # Step 2: build time series for each
    dt = _date_trunc_expr(granularity, "i.invoice_date")
    # Build CASE expressions for each medicine
    cases = ", ".join(
        f"COALESCE(SUM(CASE WHEN ii.item_name = '{name}' THEN ii.quantity ELSE 0 END), 0) AS [{name}]"
        for name in top_names
    )
    sql = sa_text(f"""
        SELECT {dt} AS date, {cases}
        FROM invoices i
        JOIN invoice_items ii ON ii.invoice_id = i.id
        WHERE ii.item_type = 'medicine'
          AND i.invoice_date BETWEEN :s AND :e
        GROUP BY 1 ORDER BY 1
    """)
    rows = session.exec(sql, params={"s": start_date, "e": end_date}).all()
    result = []
    for r in rows:
        entry = {"date": r[0]}
        for idx, name in enumerate(top_names):
            entry[name] = round(float(r[idx + 1]), 2)
        result.append(entry)
    return result


# ---------------------------------------------------------------------------
# 16. Medicine Revenue
# ---------------------------------------------------------------------------

@router.get("/medicine-revenue")
def medicine_revenue(
    start_date: str = Query(...),
    end_date: str = Query(...),
    granularity: str = Query("day"),
    session: Session = Depends(get_session),
):
    sql = sa_text("""
        SELECT ii.item_name AS name,
               COALESCE(SUM(ii.subtotal), 0) AS revenue,
               COALESCE(SUM(ii.quantity), 0) AS units_dispensed
        FROM invoice_items ii
        JOIN invoices i ON i.id = ii.invoice_id
        WHERE ii.item_type = 'medicine'
          AND i.invoice_date BETWEEN :s AND :e
        GROUP BY ii.item_name
        ORDER BY revenue DESC
    """)
    rows = session.exec(sql, params={"s": start_date, "e": end_date}).all()
    return [
        {"name": r[0], "revenue": round(r[1], 2), "units_dispensed": round(r[2], 2)}
        for r in rows
    ]


# ---------------------------------------------------------------------------
# 17. Medicine Profitability
# ---------------------------------------------------------------------------

@router.get("/medicine-profitability")
def medicine_profitability(
    start_date: str = Query(...),
    end_date: str = Query(...),
    granularity: str = Query("day"),
    session: Session = Depends(get_session),
):
    sql = sa_text("""
        SELECT m.name,
               m.cost_price,
               m.selling_price,
               CASE WHEN m.selling_price > 0
                    THEN ROUND((m.selling_price - m.cost_price) / m.selling_price * 100, 1)
                    ELSE 0 END AS margin_pct
        FROM medicines m
        ORDER BY margin_pct DESC
    """)
    rows = session.exec(sql).all()
    return [
        {
            "name": r[0],
            "cost_price": round(r[1], 2),
            "selling_price": round(r[2], 2),
            "margin_pct": round(r[3], 1),
        }
        for r in rows
    ]


# ---------------------------------------------------------------------------
# 18. Stock Depletion Forecast
# ---------------------------------------------------------------------------

@router.get("/stock-depletion")
def stock_depletion(
    start_date: str = Query(...),
    end_date: str = Query(...),
    granularity: str = Query("day"),
    session: Session = Depends(get_session),
):
    sql = sa_text("""
        SELECT m.name,
               m.current_stock,
               COALESCE(SUM(ii.quantity), 0) AS total_dispensed,
               CAST(julianday(:e) - julianday(:s) + 1 AS REAL) AS period_days
        FROM medicines m
        LEFT JOIN invoice_items ii
            ON ii.medicine_id = m.id
            AND ii.item_type = 'medicine'
        LEFT JOIN invoices i
            ON i.id = ii.invoice_id
            AND i.invoice_date BETWEEN :s AND :e
        WHERE m.current_stock > 0
        GROUP BY m.id
        ORDER BY total_dispensed DESC
        LIMIT 20
    """)
    rows = session.exec(sql, params={"s": start_date, "e": end_date}).all()
    result = []
    today = date.today()
    for r in rows:
        name, stock, total_disp, period_days = r[0], r[1], r[2], r[3]
        avg_daily = total_disp / period_days if period_days > 0 else 0
        if avg_daily > 0:
            days_left = stock / avg_daily
            projected = (today + timedelta(days=int(days_left))).isoformat()
        else:
            projected = None
        result.append({
            "name": name,
            "current_stock": round(stock, 2),
            "avg_daily_usage": round(avg_daily, 2),
            "projected_zero_date": projected,
        })
    return result


# ---------------------------------------------------------------------------
# 19. Product Revenue
# ---------------------------------------------------------------------------

@router.get("/product-revenue")
def product_revenue(
    start_date: str = Query(...),
    end_date: str = Query(...),
    granularity: str = Query("day"),
    session: Session = Depends(get_session),
):
    sql = sa_text("""
        SELECT ii.item_name AS name,
               COALESCE(SUM(ii.subtotal), 0) AS revenue,
               COALESCE(SUM(ii.quantity), 0) AS units_sold
        FROM invoice_items ii
        JOIN invoices i ON i.id = ii.invoice_id
        WHERE ii.item_type = 'product'
          AND i.invoice_date BETWEEN :s AND :e
        GROUP BY ii.item_name
        ORDER BY revenue DESC
    """)
    rows = session.exec(sql, params={"s": start_date, "e": end_date}).all()
    return [
        {"name": r[0], "revenue": round(r[1], 2), "units_sold": round(r[2], 2)}
        for r in rows
    ]


# ---------------------------------------------------------------------------
# 20. Product Profitability
# ---------------------------------------------------------------------------

@router.get("/product-profitability")
def product_profitability(
    start_date: str = Query(...),
    end_date: str = Query(...),
    granularity: str = Query("day"),
    session: Session = Depends(get_session),
):
    sql = sa_text("""
        SELECT p.name,
               p.cost_price,
               p.selling_price,
               CASE WHEN p.selling_price > 0
                    THEN ROUND((p.selling_price - p.cost_price) / p.selling_price * 100, 1)
                    ELSE 0 END AS margin_pct
        FROM products p
        ORDER BY margin_pct DESC
    """)
    rows = session.exec(sql).all()
    return [
        {
            "name": r[0],
            "cost_price": round(r[1], 2),
            "selling_price": round(r[2], 2),
            "margin_pct": round(r[3], 1),
        }
        for r in rows
    ]


# ---------------------------------------------------------------------------
# 21. Expiry Calendar
# ---------------------------------------------------------------------------

@router.get("/expiry-calendar")
def expiry_calendar(
    start_date: str = Query(...),
    end_date: str = Query(...),
    granularity: str = Query("day"),
    session: Session = Depends(get_session),
):
    sql = sa_text("""
        SELECT strftime('%Y-%m', mb.expiry_date) AS month,
               COUNT(*) AS batch_count,
               GROUP_CONCAT(DISTINCT m.name) AS medicine_names
        FROM medicine_batches mb
        JOIN medicines m ON m.id = mb.medicine_id
        WHERE mb.expiry_date IS NOT NULL
          AND mb.quantity > 0
          AND mb.expiry_date BETWEEN :s AND :e
        GROUP BY 1 ORDER BY 1
    """)
    rows = session.exec(sql, params={"s": start_date, "e": end_date}).all()
    return [
        {
            "month": r[0],
            "batch_count": int(r[1]),
            "medicine_names": r[2].split(",") if r[2] else [],
        }
        for r in rows
    ]


# ---------------------------------------------------------------------------
# 22. Inventory Value Trend
# ---------------------------------------------------------------------------

@router.get("/inventory-value-trend")
def inventory_value_trend(
    start_date: str = Query(...),
    end_date: str = Query(...),
    granularity: str = Query("day"),
    session: Session = Depends(get_session),
):
    """Approximate inventory value over time using purchase and dispensing events.

    We compute a running total based on:
    - Medicine purchases adding value (purchase cost)
    - Invoice items of type 'medicine' subtracting value (at cost price)

    This is an approximation; for a fully accurate ledger you'd need
    stock-adjustment events with costs.
    """
    dt_p = _date_trunc_expr(granularity, "event_date")
    sql = sa_text(f"""
        WITH events AS (
            SELECT mpi.created_at AS event_date,
                   mpi.total_cost AS delta
            FROM medicine_purchase_items mpi
            JOIN medicine_purchases mp ON mp.id = mpi.purchase_id
            WHERE mp.purchase_date BETWEEN :s AND :e

            UNION ALL

            SELECT i.invoice_date AS event_date,
                   -(ii.quantity * (SELECT COALESCE(m.cost_price, 0) FROM medicines m WHERE m.id = ii.medicine_id)) AS delta
            FROM invoice_items ii
            JOIN invoices i ON i.id = ii.invoice_id
            WHERE ii.item_type = 'medicine' AND ii.medicine_id IS NOT NULL
              AND i.invoice_date BETWEEN :s AND :e
        ),
        grouped AS (
            SELECT {dt_p} AS date, SUM(delta) AS net_change
            FROM events
            GROUP BY 1
        )
        SELECT date, SUM(net_change) OVER (ORDER BY date) AS total_value
        FROM grouped
        ORDER BY date
    """)
    rows = session.exec(sql, params={"s": start_date, "e": end_date}).all()

    # If no purchase/dispensing events exist, fall back to current snapshot
    if not rows:
        snapshot = session.exec(
            sa_text("SELECT COALESCE(SUM(current_stock * cost_price), 0) FROM medicines")
        ).scalar_one()
        return [{"date": start_date, "total_value": round(float(snapshot or 0), 2)}]

    return [{"date": r[0], "total_value": round(r[1], 2)} for r in rows]
