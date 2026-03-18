from typing import Optional, List
from datetime import datetime, date
from fastapi import APIRouter, Depends, HTTPException
from sqlmodel import Session, select
from pydantic import BaseModel

from db.database import get_session
from models import (
    MedicinePurchase, MedicinePurchaseItem, Medicine, MedicineBatch,
    ProductPurchase, ProductPurchaseItem, Product, ProductBatch,
)

router = APIRouter(prefix="/api/purchases", tags=["purchases"])


# ── Pydantic schemas ──────────────────────────────────────────────

class MedicinePurchaseItemCreate(BaseModel):
    medicine_id: int
    quantity: float
    unit_cost: float
    batch_number: Optional[str] = None
    expiry_date: Optional[date] = None


class MedicinePurchaseCreate(BaseModel):
    supplier_id: int
    purchase_date: Optional[date] = None
    notes: Optional[str] = None
    items: List[MedicinePurchaseItemCreate] = []


class ProductPurchaseItemCreate(BaseModel):
    product_id: int
    quantity: float
    unit_cost: float
    batch_number: Optional[str] = None
    expiry_date: Optional[date] = None


class ProductPurchaseCreate(BaseModel):
    supplier_id: int
    purchase_date: Optional[date] = None
    notes: Optional[str] = None
    items: List[ProductPurchaseItemCreate] = []


# ── Medicine Purchases ────────────────────────────────────────────

@router.get("/medicine-purchases")
def list_medicine_purchases(
    supplier_id: Optional[int] = None,
    date_from: Optional[date] = None,
    date_to: Optional[date] = None,
    skip: int = 0,
    limit: int = 50,
    session: Session = Depends(get_session),
):
    stmt = select(MedicinePurchase)
    if supplier_id:
        stmt = stmt.where(MedicinePurchase.supplier_id == supplier_id)
    if date_from:
        stmt = stmt.where(MedicinePurchase.purchase_date >= date_from)
    if date_to:
        stmt = stmt.where(MedicinePurchase.purchase_date <= date_to)
    stmt = stmt.order_by(MedicinePurchase.purchase_date.desc()).offset(skip).limit(limit)  # type: ignore
    purchases = session.exec(stmt).all()

    results = []
    for p in purchases:
        items = session.exec(
            select(MedicinePurchaseItem).where(MedicinePurchaseItem.purchase_id == p.id)
        ).all()
        results.append({**p.model_dump(), "items": [i.model_dump() for i in items]})
    return results


@router.post("/medicine-purchases", status_code=201)
def create_medicine_purchase(data: MedicinePurchaseCreate, session: Session = Depends(get_session)):
    purchase = MedicinePurchase(
        supplier_id=data.supplier_id,
        purchase_date=data.purchase_date or date.today(),
        notes=data.notes,
    )

    total_cost = 0.0
    item_records = []
    for item_data in data.items:
        item_total = item_data.quantity * item_data.unit_cost
        total_cost += item_total
        item_records.append((item_data, item_total))

    purchase.total_cost = total_cost
    session.add(purchase)
    session.commit()
    session.refresh(purchase)

    for item_data, item_total in item_records:
        item = MedicinePurchaseItem(
            purchase_id=purchase.id,  # type: ignore
            medicine_id=item_data.medicine_id,
            quantity=item_data.quantity,
            unit_cost=item_data.unit_cost,
            total_cost=item_total,
            batch_number=item_data.batch_number,
            expiry_date=item_data.expiry_date,
        )
        session.add(item)

        # Update medicine stock
        medicine = session.get(Medicine, item_data.medicine_id)
        if medicine:
            medicine.current_stock += item_data.quantity
            medicine.updated_at = datetime.utcnow()
            session.add(medicine)

        # Create medicine batch
        batch = MedicineBatch(
            medicine_id=item_data.medicine_id,
            batch_number=item_data.batch_number,
            quantity=item_data.quantity,
            purchase_date=data.purchase_date or date.today(),
            expiry_date=item_data.expiry_date,
        )
        session.add(batch)

    session.commit()
    session.refresh(purchase)
    return purchase


# ── Product Purchases ─────────────────────────────────────────────

@router.get("/product-purchases")
def list_product_purchases(
    supplier_id: Optional[int] = None,
    date_from: Optional[date] = None,
    date_to: Optional[date] = None,
    skip: int = 0,
    limit: int = 50,
    session: Session = Depends(get_session),
):
    stmt = select(ProductPurchase)
    if supplier_id:
        stmt = stmt.where(ProductPurchase.supplier_id == supplier_id)
    if date_from:
        stmt = stmt.where(ProductPurchase.purchase_date >= date_from)
    if date_to:
        stmt = stmt.where(ProductPurchase.purchase_date <= date_to)
    stmt = stmt.order_by(ProductPurchase.purchase_date.desc()).offset(skip).limit(limit)  # type: ignore
    purchases = session.exec(stmt).all()

    results = []
    for p in purchases:
        items = session.exec(
            select(ProductPurchaseItem).where(ProductPurchaseItem.purchase_id == p.id)
        ).all()
        results.append({**p.model_dump(), "items": [i.model_dump() for i in items]})
    return results


@router.post("/product-purchases", status_code=201)
def create_product_purchase(data: ProductPurchaseCreate, session: Session = Depends(get_session)):
    purchase = ProductPurchase(
        supplier_id=data.supplier_id,
        purchase_date=data.purchase_date or date.today(),
        notes=data.notes,
    )

    total_cost = 0.0
    item_records = []
    for item_data in data.items:
        item_total = item_data.quantity * item_data.unit_cost
        total_cost += item_total
        item_records.append((item_data, item_total))

    purchase.total_cost = total_cost
    session.add(purchase)
    session.commit()
    session.refresh(purchase)

    for item_data, item_total in item_records:
        item = ProductPurchaseItem(
            purchase_id=purchase.id,  # type: ignore
            product_id=item_data.product_id,
            quantity=item_data.quantity,
            unit_cost=item_data.unit_cost,
            total_cost=item_total,
        )
        session.add(item)

        # Update product stock
        product = session.get(Product, item_data.product_id)
        if product:
            product.current_stock += item_data.quantity
            product.updated_at = datetime.utcnow()
            session.add(product)

        # Create product batch
        batch = ProductBatch(
            product_id=item_data.product_id,
            batch_number=item_data.batch_number if hasattr(item_data, "batch_number") else None,
            quantity=item_data.quantity,
            purchase_date=data.purchase_date or date.today(),
            expiry_date=item_data.expiry_date if hasattr(item_data, "expiry_date") else None,
        )
        session.add(batch)

    session.commit()
    session.refresh(purchase)
    return purchase
