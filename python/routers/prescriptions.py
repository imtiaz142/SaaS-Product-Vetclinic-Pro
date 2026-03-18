from typing import Optional, List
from datetime import datetime
from pydantic import BaseModel
from fastapi import APIRouter, Depends, HTTPException
from sqlmodel import Session, select
from db.database import get_session
from models import (
    Prescription,
    PrescriptionItem,
    VisitRecord,
    Pet,
    Client,
    Medicine,
    StockAdjustment,
)

router = APIRouter(prefix="/api/prescriptions", tags=["prescriptions"])


class PrescriptionItemCreate(BaseModel):
    medicine_id: Optional[int] = None
    medicine_name: str
    dosage: Optional[str] = None
    frequency: Optional[str] = None
    duration: Optional[str] = None
    instructions: Optional[str] = None
    quantity_dispensed: float = 0


class PrescriptionCreate(BaseModel):
    visit_record_id: int
    prescription_date: Optional[str] = None  # ISO date string
    notes: Optional[str] = None
    items: List[PrescriptionItemCreate] = []


@router.get("")
def list_prescriptions(
    visit_id: Optional[int] = None,
    skip: int = 0,
    limit: int = 50,
    session: Session = Depends(get_session),
):
    statement = select(Prescription)
    if visit_id is not None:
        statement = statement.where(Prescription.visit_record_id == visit_id)
    statement = statement.order_by(Prescription.prescription_date.desc()).offset(skip).limit(limit)

    prescriptions = session.exec(statement).all()
    results = []
    for p in prescriptions:
        items = session.exec(
            select(PrescriptionItem).where(PrescriptionItem.prescription_id == p.id)
        ).all()
        d = {**p.model_dump(), "items": [i.model_dump() for i in items]}
        # Join pet + client + vet info via visit record
        visit = session.get(VisitRecord, p.visit_record_id)
        if visit:
            d["vet_name"] = visit.vet_name
            d["visit_date"] = str(visit.visit_date)
            d["diagnosis"] = visit.diagnosis
            pet = session.get(Pet, visit.pet_id)
            if pet:
                d["pet_name"] = pet.name
                d["species"] = pet.species
                owner = session.get(Client, pet.owner_id)
                d["client_name"] = owner.full_name if owner else None
            else:
                d["pet_name"] = None
                d["client_name"] = None
        else:
            d["pet_name"] = None
            d["client_name"] = None
            d["vet_name"] = None
        results.append(d)
    return results


@router.get("/{prescription_id}")
def get_prescription(prescription_id: int, session: Session = Depends(get_session)):
    prescription = session.get(Prescription, prescription_id)
    if not prescription:
        raise HTTPException(status_code=404, detail="Prescription not found")

    items = session.exec(
        select(PrescriptionItem).where(PrescriptionItem.prescription_id == prescription_id)
    ).all()

    return {
        **prescription.model_dump(),
        "items": [i.model_dump() for i in items],
    }


@router.post("", status_code=201)
def create_prescription(data: PrescriptionCreate, session: Session = Depends(get_session)):
    # Verify visit exists
    visit = session.get(VisitRecord, data.visit_record_id)
    if not visit:
        raise HTTPException(status_code=404, detail="Visit record not found")

    from datetime import date as date_type

    prescription = Prescription(
        visit_record_id=data.visit_record_id,
        prescription_date=date_type.fromisoformat(data.prescription_date) if data.prescription_date else date_type.today(),
        notes=data.notes,
        created_at=datetime.utcnow(),
    )
    session.add(prescription)
    session.commit()
    session.refresh(prescription)

    created_items = []
    for item_data in data.items:
        item = PrescriptionItem(
            prescription_id=prescription.id,
            medicine_id=item_data.medicine_id,
            medicine_name=item_data.medicine_name,
            dosage=item_data.dosage,
            frequency=item_data.frequency,
            duration=item_data.duration,
            instructions=item_data.instructions,
            quantity_dispensed=item_data.quantity_dispensed,
            created_at=datetime.utcnow(),
        )
        session.add(item)

        # Auto-deduct medicine stock if medicine_id provided and quantity > 0
        if item_data.medicine_id and item_data.quantity_dispensed > 0:
            medicine = session.get(Medicine, item_data.medicine_id)
            if medicine:
                medicine.current_stock -= item_data.quantity_dispensed
                medicine.updated_at = datetime.utcnow()
                session.add(medicine)

                # Record stock adjustment
                adjustment = StockAdjustment(
                    medicine_id=medicine.id,
                    adjustment_type="dispensed",
                    quantity=-item_data.quantity_dispensed,
                    reason=f"Dispensed via prescription #{prescription.id}",
                    created_at=datetime.utcnow(),
                )
                session.add(adjustment)

        created_items.append(item)

    session.commit()
    session.refresh(prescription)
    for it in created_items:
        session.refresh(it)

    return {
        **prescription.model_dump(),
        "items": [i.model_dump() for i in created_items],
    }


@router.delete("/{prescription_id}", status_code=204)
def delete_prescription(prescription_id: int, session: Session = Depends(get_session)):
    prescription = session.get(Prescription, prescription_id)
    if not prescription:
        raise HTTPException(status_code=404, detail="Prescription not found")

    # Delete items first
    items = session.exec(
        select(PrescriptionItem).where(PrescriptionItem.prescription_id == prescription_id)
    ).all()
    for item in items:
        session.delete(item)

    session.delete(prescription)
    session.commit()
    return None
