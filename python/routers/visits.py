from typing import Optional
from datetime import datetime, date
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlmodel import Session, select, col
from db.database import get_session
from models import VisitRecord, Pet, Client, Attachment, Prescription, PrescriptionItem, WeightRecord

router = APIRouter(prefix="/api/visits", tags=["visits"])


@router.get("")
def list_visits(
    pet_id: Optional[int] = None,
    date_from: Optional[date] = None,
    date_to: Optional[date] = None,
    search: Optional[str] = Query(None),
    visit_type: Optional[str] = Query(None),
    skip: int = 0,
    limit: int = 50,
    session: Session = Depends(get_session),
):
    statement = select(VisitRecord)
    if pet_id is not None:
        statement = statement.where(VisitRecord.pet_id == pet_id)
    if date_from:
        statement = statement.where(VisitRecord.visit_date >= date_from)
    if date_to:
        statement = statement.where(VisitRecord.visit_date <= date_to)
    if visit_type and visit_type != "all":
        statement = statement.where(VisitRecord.visit_type == visit_type)
    if search:
        statement = statement.where(
            VisitRecord.diagnosis.icontains(search)
            | VisitRecord.chief_complaint.icontains(search)
        )
    statement = statement.order_by(VisitRecord.visit_date.desc()).offset(skip).limit(limit)
    visits = session.exec(statement).all()

    results = []
    for v in visits:
        d = v.model_dump()
        pet = session.get(Pet, v.pet_id)
        if pet:
            d["pet_name"] = pet.name
            d["species"] = pet.species
            owner = session.get(Client, pet.owner_id)
            d["client_name"] = owner.full_name if owner else None
        else:
            d["pet_name"] = None
            d["client_name"] = None
            d["species"] = None
        results.append(d)
    return results


@router.get("/{visit_id}")
def get_visit(visit_id: int, session: Session = Depends(get_session)):
    visit = session.get(VisitRecord, visit_id)
    if not visit:
        raise HTTPException(status_code=404, detail="Visit not found")

    attachments = session.exec(
        select(Attachment).where(Attachment.visit_record_id == visit_id)
    ).all()

    prescriptions_raw = session.exec(
        select(Prescription).where(Prescription.visit_record_id == visit_id)
    ).all()

    prescriptions = []
    for p in prescriptions_raw:
        items = session.exec(
            select(PrescriptionItem).where(PrescriptionItem.prescription_id == p.id)
        ).all()
        prescriptions.append({
            **p.model_dump(),
            "items": [i.model_dump() for i in items],
        })

    return {
        **visit.model_dump(),
        "attachments": [a.model_dump() for a in attachments],
        "prescriptions": prescriptions,
    }


@router.post("", status_code=201)
def create_visit(visit: VisitRecord, session: Session = Depends(get_session)):
    # Verify pet exists
    pet = session.get(Pet, visit.pet_id)
    if not pet:
        raise HTTPException(status_code=404, detail="Pet not found")

    visit.id = None
    visit.created_at = datetime.utcnow()
    visit.updated_at = datetime.utcnow()
    session.add(visit)
    session.commit()
    session.refresh(visit)

    # Create weight record if weight_at_visit is provided
    if visit.weight_at_visit is not None:
        weight_record = WeightRecord(
            pet_id=visit.pet_id,
            weight=visit.weight_at_visit,
            recorded_date=visit.visit_date,
            visit_id=visit.id,
        )
        session.add(weight_record)

        # Update pet's current weight
        pet.weight = visit.weight_at_visit
        pet.updated_at = datetime.utcnow()
        session.add(pet)

        session.commit()
        session.refresh(visit)

    return visit


@router.put("/{visit_id}")
def update_visit(visit_id: int, data: VisitRecord, session: Session = Depends(get_session)):
    visit = session.get(VisitRecord, visit_id)
    if not visit:
        raise HTTPException(status_code=404, detail="Visit not found")

    update_data = data.model_dump(exclude_unset=True, exclude={"id", "created_at"})
    for key, value in update_data.items():
        setattr(visit, key, value)
    visit.updated_at = datetime.utcnow()

    session.add(visit)
    session.commit()
    session.refresh(visit)
    return visit


@router.delete("/{visit_id}", status_code=204)
def delete_visit(visit_id: int, session: Session = Depends(get_session)):
    visit = session.get(VisitRecord, visit_id)
    if not visit:
        raise HTTPException(status_code=404, detail="Visit not found")
    session.delete(visit)
    session.commit()
    return None
