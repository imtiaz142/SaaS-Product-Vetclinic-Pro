from typing import Optional
from datetime import datetime, date, timedelta
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlmodel import Session, select, func
from pydantic import BaseModel

from db.database import get_session
from models import Product, ProductBatch

router = APIRouter(prefix="/api/products", tags=["products"])


# ── Pydantic schemas ──────────────────────────────────────────────

class ProductCreate(BaseModel):
    name: str
    category: Optional[str] = None
    brand: Optional[str] = None
    sku: Optional[str] = None
    current_stock: float = 0
    min_stock_threshold: float = 5
    selling_price: float = 0
    cost_price: float = 0
    supplier_id: Optional[int] = None
    photo_path: Optional[str] = None
    notes: Optional[str] = None


class ProductUpdate(BaseModel):
    name: Optional[str] = None
    category: Optional[str] = None
    brand: Optional[str] = None
    sku: Optional[str] = None
    current_stock: Optional[float] = None
    min_stock_threshold: Optional[float] = None
    selling_price: Optional[float] = None
    cost_price: Optional[float] = None
    supplier_id: Optional[int] = None
    photo_path: Optional[str] = None
    notes: Optional[str] = None


class BatchCreate(BaseModel):
    batch_number: Optional[str] = None
    quantity: float
    purchase_date: Optional[date] = None
    expiry_date: Optional[date] = None


class StockAdjustment(BaseModel):
    quantity: float  # positive to add, negative to deduct
    reason: Optional[str] = None


# ── Endpoints ─────────────────────────────────────────────────────

@router.get("/low-stock")
def get_low_stock_products(session: Session = Depends(get_session)):
    stmt = select(Product).where(Product.current_stock <= Product.min_stock_threshold)
    products = session.exec(stmt).all()
    return products


@router.get("/expiring-soon")
def get_expiring_soon(
    days: int = Query(30, description="Days until expiry threshold"),
    session: Session = Depends(get_session),
):
    threshold_date = date.today() + timedelta(days=days)
    stmt = (
        select(ProductBatch)
        .where(ProductBatch.expiry_date != None)  # noqa: E711
        .where(ProductBatch.expiry_date <= threshold_date)
        .where(ProductBatch.expiry_date >= date.today())
    )
    batches = session.exec(stmt).all()
    results = []
    for batch in batches:
        product = session.get(Product, batch.product_id)
        results.append({
            "batch_id": batch.id,
            "batch_number": batch.batch_number,
            "product_id": batch.product_id,
            "product_name": product.name if product else None,
            "quantity": batch.quantity,
            "expiry_date": batch.expiry_date,
            "days_until_expiry": (batch.expiry_date - date.today()).days,
        })
    return results


@router.get("")
def list_products(
    search: Optional[str] = None,
    category: Optional[str] = None,
    low_stock: Optional[bool] = None,
    skip: int = 0,
    limit: int = 50,
    session: Session = Depends(get_session),
):
    stmt = select(Product)
    if search:
        stmt = stmt.where(
            (Product.name.contains(search))  # type: ignore
            | (Product.brand.contains(search))  # type: ignore
            | (Product.sku.contains(search))  # type: ignore
        )
    if category:
        stmt = stmt.where(Product.category == category)
    if low_stock:
        stmt = stmt.where(Product.current_stock <= Product.min_stock_threshold)
    stmt = stmt.offset(skip).limit(limit)
    products = session.exec(stmt).all()
    return products


@router.get("/{product_id}")
def get_product(product_id: int, session: Session = Depends(get_session)):
    product = session.get(Product, product_id)
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")
    # Eager-load batches
    batches_stmt = select(ProductBatch).where(ProductBatch.product_id == product_id)
    batches = session.exec(batches_stmt).all()
    return {**product.model_dump(), "batches": [b.model_dump() for b in batches]}


@router.post("", status_code=201)
def create_product(data: ProductCreate, session: Session = Depends(get_session)):
    product = Product(**data.model_dump())
    session.add(product)
    session.commit()
    session.refresh(product)
    return product


@router.put("/{product_id}")
def update_product(product_id: int, data: ProductUpdate, session: Session = Depends(get_session)):
    product = session.get(Product, product_id)
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")
    update_data = data.model_dump(exclude_unset=True)
    for key, value in update_data.items():
        setattr(product, key, value)
    product.updated_at = datetime.utcnow()
    session.add(product)
    session.commit()
    session.refresh(product)
    return product


@router.delete("/{product_id}")
def delete_product(product_id: int, session: Session = Depends(get_session)):
    product = session.get(Product, product_id)
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")
    session.delete(product)
    session.commit()
    return {"ok": True}


@router.post("/{product_id}/batches", status_code=201)
def add_batch(product_id: int, data: BatchCreate, session: Session = Depends(get_session)):
    product = session.get(Product, product_id)
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")
    batch = ProductBatch(product_id=product_id, **data.model_dump())
    session.add(batch)
    # Update stock
    product.current_stock += data.quantity
    product.updated_at = datetime.utcnow()
    session.add(product)
    session.commit()
    session.refresh(batch)
    return batch


@router.post("/{product_id}/adjust-stock")
def adjust_stock(product_id: int, data: StockAdjustment, session: Session = Depends(get_session)):
    product = session.get(Product, product_id)
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")
    product.current_stock += data.quantity
    if product.current_stock < 0:
        product.current_stock = 0
    product.updated_at = datetime.utcnow()
    session.add(product)
    session.commit()
    session.refresh(product)
    return {
        "product_id": product.id,
        "new_stock": product.current_stock,
        "adjustment": data.quantity,
        "reason": data.reason,
    }
