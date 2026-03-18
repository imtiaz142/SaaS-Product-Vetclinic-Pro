from typing import Optional
from datetime import datetime, date, timedelta
from pydantic import BaseModel
from fastapi import APIRouter, Depends, HTTPException
from sqlmodel import Session, select, col
from db.database import get_session
from models import Medicine, MedicineBatch, StockAdjustment

router = APIRouter(prefix="/api/medicines", tags=["medicines"])


class StockAdjustmentCreate(BaseModel):
    adjustment_type: str  # purchase, dispensed, correction, disposal
    quantity: float
    reason: Optional[str] = None


@router.get("/low-stock")
def get_low_stock_medicines(session: Session = Depends(get_session)):
    statement = select(Medicine).where(Medicine.current_stock <= Medicine.min_stock_threshold)
    return session.exec(statement).all()


@router.get("/expiring-soon")
def get_expiring_soon(
    days: int = 30,
    session: Session = Depends(get_session),
):
    cutoff = date.today() + timedelta(days=days)
    statement = (
        select(MedicineBatch)
        .where(MedicineBatch.expiry_date != None)
        .where(MedicineBatch.expiry_date <= cutoff)
        .where(MedicineBatch.quantity > 0)
        .order_by(MedicineBatch.expiry_date)
    )
    return session.exec(statement).all()


@router.get("")
def list_medicines(
    search: Optional[str] = None,
    category: Optional[str] = None,
    low_stock: Optional[bool] = None,
    skip: int = 0,
    limit: int = 50,
    session: Session = Depends(get_session),
):
    statement = select(Medicine)
    if search:
        pattern = f"%{search}%"
        statement = statement.where(
            (col(Medicine.name).ilike(pattern))
            | (col(Medicine.generic_name).ilike(pattern))
        )
    if category:
        statement = statement.where(col(Medicine.category).ilike(f"%{category}%"))
    if low_stock is True:
        statement = statement.where(Medicine.current_stock <= Medicine.min_stock_threshold)
    statement = statement.offset(skip).limit(limit)
    return session.exec(statement).all()


@router.get("/{medicine_id}")
def get_medicine(medicine_id: int, session: Session = Depends(get_session)):
    medicine = session.get(Medicine, medicine_id)
    if not medicine:
        raise HTTPException(status_code=404, detail="Medicine not found")

    batches = session.exec(
        select(MedicineBatch).where(MedicineBatch.medicine_id == medicine_id)
    ).all()
    adjustments = session.exec(
        select(StockAdjustment)
        .where(StockAdjustment.medicine_id == medicine_id)
        .order_by(StockAdjustment.adjustment_date.desc())
    ).all()

    return {
        **medicine.model_dump(),
        "batches": [b.model_dump() for b in batches],
        "stock_adjustments": [a.model_dump() for a in adjustments],
    }


@router.post("", status_code=201)
def create_medicine(medicine: Medicine, session: Session = Depends(get_session)):
    medicine.id = None
    medicine.created_at = datetime.utcnow()
    medicine.updated_at = datetime.utcnow()
    session.add(medicine)
    session.commit()
    session.refresh(medicine)
    return medicine


@router.put("/{medicine_id}")
def update_medicine(medicine_id: int, data: Medicine, session: Session = Depends(get_session)):
    medicine = session.get(Medicine, medicine_id)
    if not medicine:
        raise HTTPException(status_code=404, detail="Medicine not found")

    update_data = data.model_dump(exclude_unset=True, exclude={"id", "created_at"})
    for key, value in update_data.items():
        setattr(medicine, key, value)
    medicine.updated_at = datetime.utcnow()

    session.add(medicine)
    session.commit()
    session.refresh(medicine)
    return medicine


@router.delete("/{medicine_id}", status_code=204)
def delete_medicine(medicine_id: int, session: Session = Depends(get_session)):
    medicine = session.get(Medicine, medicine_id)
    if not medicine:
        raise HTTPException(status_code=404, detail="Medicine not found")
    session.delete(medicine)
    session.commit()
    return None


@router.post("/{medicine_id}/batches", status_code=201)
def add_batch(medicine_id: int, batch: MedicineBatch, session: Session = Depends(get_session)):
    medicine = session.get(Medicine, medicine_id)
    if not medicine:
        raise HTTPException(status_code=404, detail="Medicine not found")

    batch.id = None
    batch.medicine_id = medicine_id
    batch.created_at = datetime.utcnow()
    session.add(batch)

    # Update medicine stock
    medicine.current_stock += batch.quantity
    medicine.updated_at = datetime.utcnow()
    session.add(medicine)

    # Record stock adjustment
    adjustment = StockAdjustment(
        medicine_id=medicine_id,
        adjustment_type="purchase",
        quantity=batch.quantity,
        reason=f"Batch {batch.batch_number or 'N/A'} added",
        created_at=datetime.utcnow(),
    )
    session.add(adjustment)

    session.commit()
    session.refresh(batch)
    return batch


@router.post("/{medicine_id}/adjust-stock")
def adjust_stock(
    medicine_id: int,
    data: StockAdjustmentCreate,
    session: Session = Depends(get_session),
):
    medicine = session.get(Medicine, medicine_id)
    if not medicine:
        raise HTTPException(status_code=404, detail="Medicine not found")

    adjustment = StockAdjustment(
        medicine_id=medicine_id,
        adjustment_type=data.adjustment_type,
        quantity=data.quantity,
        reason=data.reason,
        created_at=datetime.utcnow(),
    )
    session.add(adjustment)

    medicine.current_stock += data.quantity
    medicine.updated_at = datetime.utcnow()
    session.add(medicine)

    session.commit()
    session.refresh(adjustment)
    return adjustment
