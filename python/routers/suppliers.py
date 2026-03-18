from typing import Optional
from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException
from sqlmodel import Session, select
from pydantic import BaseModel

from db.database import get_session
from models import Supplier, MedicinePurchase, ProductPurchase

router = APIRouter(prefix="/api/suppliers", tags=["suppliers"])


# ── Pydantic schemas ──────────────────────────────────────────────

class SupplierCreate(BaseModel):
    company_name: str
    contact_person: Optional[str] = None
    phone: Optional[str] = None
    email: Optional[str] = None
    address: Optional[str] = None
    category: Optional[str] = None
    notes: Optional[str] = None


class SupplierUpdate(BaseModel):
    company_name: Optional[str] = None
    contact_person: Optional[str] = None
    phone: Optional[str] = None
    email: Optional[str] = None
    address: Optional[str] = None
    category: Optional[str] = None
    notes: Optional[str] = None


# ── Endpoints ─────────────────────────────────────────────────────

@router.get("")
def list_suppliers(
    search: Optional[str] = None,
    category: Optional[str] = None,
    skip: int = 0,
    limit: int = 50,
    session: Session = Depends(get_session),
):
    stmt = select(Supplier)
    if search:
        stmt = stmt.where(
            (Supplier.company_name.contains(search))  # type: ignore
            | (Supplier.contact_person.contains(search))  # type: ignore
        )
    if category:
        stmt = stmt.where(Supplier.category == category)
    stmt = stmt.offset(skip).limit(limit)
    return session.exec(stmt).all()


@router.get("/{supplier_id}")
def get_supplier(supplier_id: int, session: Session = Depends(get_session)):
    supplier = session.get(Supplier, supplier_id)
    if not supplier:
        raise HTTPException(status_code=404, detail="Supplier not found")

    med_purchases = session.exec(
        select(MedicinePurchase)
        .where(MedicinePurchase.supplier_id == supplier_id)
        .order_by(MedicinePurchase.purchase_date.desc())  # type: ignore
    ).all()

    prod_purchases = session.exec(
        select(ProductPurchase)
        .where(ProductPurchase.supplier_id == supplier_id)
        .order_by(ProductPurchase.purchase_date.desc())  # type: ignore
    ).all()

    return {
        **supplier.model_dump(),
        "medicine_purchases": [p.model_dump() for p in med_purchases],
        "product_purchases": [p.model_dump() for p in prod_purchases],
    }


@router.post("", status_code=201)
def create_supplier(data: SupplierCreate, session: Session = Depends(get_session)):
    supplier = Supplier(**data.model_dump())
    session.add(supplier)
    session.commit()
    session.refresh(supplier)
    return supplier


@router.put("/{supplier_id}")
def update_supplier(supplier_id: int, data: SupplierUpdate, session: Session = Depends(get_session)):
    supplier = session.get(Supplier, supplier_id)
    if not supplier:
        raise HTTPException(status_code=404, detail="Supplier not found")
    for key, value in data.model_dump(exclude_unset=True).items():
        setattr(supplier, key, value)
    supplier.updated_at = datetime.utcnow()
    session.add(supplier)
    session.commit()
    session.refresh(supplier)
    return supplier


@router.delete("/{supplier_id}")
def delete_supplier(supplier_id: int, session: Session = Depends(get_session)):
    supplier = session.get(Supplier, supplier_id)
    if not supplier:
        raise HTTPException(status_code=404, detail="Supplier not found")
    session.delete(supplier)
    session.commit()
    return {"ok": True}
