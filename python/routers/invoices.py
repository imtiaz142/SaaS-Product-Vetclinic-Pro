from typing import Optional, List
from datetime import datetime, date
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlmodel import Session, select, func
from pydantic import BaseModel

from db.database import get_session
from models import Invoice, InvoiceItem, Payment, Client, Medicine, Product

router = APIRouter(prefix="/api/invoices", tags=["invoices"])


# ── Pydantic schemas ──────────────────────────────────────────────

class InvoiceItemCreate(BaseModel):
    item_type: str  # service, medicine, product
    item_name: str
    medicine_id: Optional[int] = None
    product_id: Optional[int] = None
    quantity: float = 1
    unit_price: float = 0
    discount: float = 0


class InvoiceCreate(BaseModel):
    invoice_date: Optional[date] = None
    client_id: int
    pet_id: Optional[int] = None
    discount: float = 0
    tax_rate: float = 0
    notes: Optional[str] = None
    payment_terms: Optional[str] = None
    items: List[InvoiceItemCreate] = []


class InvoiceUpdate(BaseModel):
    invoice_date: Optional[date] = None
    client_id: Optional[int] = None
    pet_id: Optional[int] = None
    discount: Optional[float] = None
    tax_rate: Optional[float] = None
    notes: Optional[str] = None
    payment_terms: Optional[str] = None
    status: Optional[str] = None


class PaymentCreate(BaseModel):
    amount: float
    payment_method: str = "cash"
    payment_date: Optional[date] = None
    notes: Optional[str] = None


# ── Helpers ───────────────────────────────────────────────────────

def _generate_invoice_number(session: Session, invoice_date: date) -> str:
    date_str = invoice_date.strftime("%Y%m%d")
    prefix = f"INV-{date_str}-"
    stmt = (
        select(Invoice)
        .where(Invoice.invoice_number.startswith(prefix))  # type: ignore
        .order_by(Invoice.invoice_number.desc())  # type: ignore
    )
    last = session.exec(stmt).first()
    if last:
        last_seq = int(last.invoice_number.split("-")[-1])
        seq = last_seq + 1
    else:
        seq = 1
    return f"{prefix}{seq:03d}"


# ── Endpoints ─────────────────────────────────────────────────────

@router.get("/next-number")
def get_next_invoice_number(
    invoice_date: Optional[date] = Query(default=None),
    session: Session = Depends(get_session),
):
    d = invoice_date or date.today()
    return {"next_number": _generate_invoice_number(session, d)}


@router.get("")
def list_invoices(
    search: Optional[str] = None,
    status: Optional[str] = None,
    client_id: Optional[int] = None,
    payment_method: Optional[str] = None,
    date_from: Optional[date] = None,
    date_to: Optional[date] = None,
    skip: int = 0,
    limit: int = 50,
    session: Session = Depends(get_session),
):
    stmt = select(Invoice)
    if search:
        # Search by invoice number or join with client name
        client_ids_stmt = select(Client.id).where(Client.full_name.contains(search))  # type: ignore
        matching_client_ids = session.exec(client_ids_stmt).all()
        stmt = stmt.where(
            (Invoice.invoice_number.contains(search))  # type: ignore
            | (Invoice.client_id.in_(matching_client_ids))  # type: ignore
        )
    if status:
        stmt = stmt.where(Invoice.status == status)
    if client_id:
        stmt = stmt.where(Invoice.client_id == client_id)
    if date_from:
        stmt = stmt.where(Invoice.invoice_date >= date_from)
    if date_to:
        stmt = stmt.where(Invoice.invoice_date <= date_to)
    if payment_method:
        # Filter invoices that have at least one payment with this method
        payment_invoice_ids = session.exec(
            select(Payment.invoice_id).where(Payment.payment_method == payment_method)
        ).all()
        if payment_invoice_ids:
            stmt = stmt.where(Invoice.id.in_(payment_invoice_ids))  # type: ignore
        else:
            return []
    stmt = stmt.order_by(Invoice.invoice_date.desc()).offset(skip).limit(limit)  # type: ignore
    invoices = session.exec(stmt).all()

    results = []
    for inv in invoices:
        client = session.get(Client, inv.client_id)
        results.append({
            **inv.model_dump(),
            "client_name": client.full_name if client else None,
        })
    return results


@router.get("/{invoice_id}")
def get_invoice(invoice_id: int, session: Session = Depends(get_session)):
    invoice = session.get(Invoice, invoice_id)
    if not invoice:
        raise HTTPException(status_code=404, detail="Invoice not found")

    items = session.exec(
        select(InvoiceItem).where(InvoiceItem.invoice_id == invoice_id)
    ).all()
    payments = session.exec(
        select(Payment).where(Payment.invoice_id == invoice_id)
    ).all()
    client = session.get(Client, invoice.client_id)

    return {
        **invoice.model_dump(),
        "items": [i.model_dump() for i in items],
        "payments": [p.model_dump() for p in payments],
        "client": client.model_dump() if client else None,
    }


@router.post("", status_code=201)
def create_invoice(data: InvoiceCreate, session: Session = Depends(get_session)):
    # Verify client exists
    client = session.get(Client, data.client_id)
    if not client:
        raise HTTPException(status_code=404, detail="Client not found")

    inv_date = data.invoice_date or date.today()
    inv_number = _generate_invoice_number(session, inv_date)

    invoice = Invoice(
        invoice_number=inv_number,
        invoice_date=inv_date,
        client_id=data.client_id,
        pet_id=data.pet_id,
        discount=data.discount,
        tax_rate=data.tax_rate,
        notes=data.notes,
        payment_terms=data.payment_terms,
    )

    # Calculate totals and create items
    subtotal = 0.0
    item_records = []
    for item_data in data.items:
        item_subtotal = (item_data.unit_price * item_data.quantity) - item_data.discount
        subtotal += item_subtotal
        item_records.append(InvoiceItem(
            item_type=item_data.item_type,
            item_name=item_data.item_name,
            medicine_id=item_data.medicine_id,
            product_id=item_data.product_id,
            quantity=item_data.quantity,
            unit_price=item_data.unit_price,
            discount=item_data.discount,
            subtotal=item_subtotal,
        ))

        # Auto-deduct stock for medicine/product items
        if item_data.item_type == "medicine" and item_data.medicine_id:
            medicine = session.get(Medicine, item_data.medicine_id)
            if medicine:
                medicine.current_stock = max(0, medicine.current_stock - item_data.quantity)
                medicine.updated_at = datetime.utcnow()
                session.add(medicine)
        elif item_data.item_type == "product" and item_data.product_id:
            product = session.get(Product, item_data.product_id)
            if product:
                product.current_stock = max(0, product.current_stock - item_data.quantity)
                product.updated_at = datetime.utcnow()
                session.add(product)

    invoice.subtotal = subtotal
    invoice.tax_amount = (subtotal - data.discount) * (data.tax_rate / 100)
    invoice.grand_total = subtotal - data.discount + invoice.tax_amount

    session.add(invoice)
    session.commit()
    session.refresh(invoice)

    # Attach items to invoice
    for item in item_records:
        item.invoice_id = invoice.id  # type: ignore
        session.add(item)
    session.commit()
    session.refresh(invoice)

    return invoice


@router.put("/{invoice_id}")
def update_invoice(invoice_id: int, data: InvoiceUpdate, session: Session = Depends(get_session)):
    invoice = session.get(Invoice, invoice_id)
    if not invoice:
        raise HTTPException(status_code=404, detail="Invoice not found")
    for key, value in data.model_dump(exclude_unset=True).items():
        setattr(invoice, key, value)
    invoice.updated_at = datetime.utcnow()
    session.add(invoice)
    session.commit()
    session.refresh(invoice)
    return invoice


@router.delete("/{invoice_id}")
def delete_invoice(invoice_id: int, session: Session = Depends(get_session)):
    invoice = session.get(Invoice, invoice_id)
    if not invoice:
        raise HTTPException(status_code=404, detail="Invoice not found")
    # Delete related items and payments first
    items = session.exec(select(InvoiceItem).where(InvoiceItem.invoice_id == invoice_id)).all()
    for item in items:
        session.delete(item)
    payments = session.exec(select(Payment).where(Payment.invoice_id == invoice_id)).all()
    for payment in payments:
        session.delete(payment)
    session.delete(invoice)
    session.commit()
    return {"ok": True}


@router.post("/{invoice_id}/payments", status_code=201)
def record_payment(invoice_id: int, data: PaymentCreate, session: Session = Depends(get_session)):
    invoice = session.get(Invoice, invoice_id)
    if not invoice:
        raise HTTPException(status_code=404, detail="Invoice not found")

    payment = Payment(
        invoice_id=invoice_id,
        amount=data.amount,
        payment_method=data.payment_method,
        payment_date=data.payment_date or date.today(),
        notes=data.notes,
    )
    session.add(payment)

    # Calculate total paid
    existing_payments = session.exec(
        select(Payment).where(Payment.invoice_id == invoice_id)
    ).all()
    total_paid = sum(p.amount for p in existing_payments) + data.amount

    # Update invoice status
    if total_paid >= invoice.grand_total:
        invoice.status = "paid"
    elif total_paid > 0:
        invoice.status = "partially_paid"
    else:
        invoice.status = "unpaid"
    invoice.updated_at = datetime.utcnow()
    session.add(invoice)
    session.commit()
    session.refresh(payment)

    return {
        "payment": payment.model_dump(),
        "total_paid": total_paid,
        "grand_total": invoice.grand_total,
        "invoice_status": invoice.status,
    }
