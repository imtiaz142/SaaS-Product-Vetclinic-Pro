from typing import Optional
from datetime import datetime, date, timedelta
from fastapi import APIRouter, Depends, HTTPException
from sqlmodel import Session, select
from db.database import get_session
from models import Vaccination, Deworming, Pet, Client

router = APIRouter(prefix="/api/vaccinations", tags=["vaccinations"])


# --- Vaccinations ---

@router.get("")
def list_vaccinations(
    pet_id: Optional[int] = None,
    due_before: Optional[date] = None,
    due_after: Optional[date] = None,
    skip: int = 0,
    limit: int = 50,
    session: Session = Depends(get_session),
):
    statement = select(Vaccination)
    if pet_id is not None:
        statement = statement.where(Vaccination.pet_id == pet_id)
    if due_before:
        statement = statement.where(Vaccination.next_due_date <= due_before)
    if due_after:
        statement = statement.where(Vaccination.next_due_date >= due_after)
    statement = statement.order_by(Vaccination.date_given.desc()).offset(skip).limit(limit)
    vaccs = session.exec(statement).all()
    results = []
    for v in vaccs:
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
        d["vet_name"] = "Dr. Sarah Mitchell"
        results.append(d)
    return results


@router.post("", status_code=201)
def create_vaccination(vaccination: Vaccination, session: Session = Depends(get_session)):
    pet = session.get(Pet, vaccination.pet_id)
    if not pet:
        raise HTTPException(status_code=404, detail="Pet not found")

    vaccination.id = None
    vaccination.created_at = datetime.utcnow()
    session.add(vaccination)
    session.commit()
    session.refresh(vaccination)
    return vaccination


@router.put("/{vaccination_id}")
def update_vaccination(
    vaccination_id: int, data: Vaccination, session: Session = Depends(get_session)
):
    vaccination = session.get(Vaccination, vaccination_id)
    if not vaccination:
        raise HTTPException(status_code=404, detail="Vaccination not found")

    update_data = data.model_dump(exclude_unset=True, exclude={"id", "created_at"})
    for key, value in update_data.items():
        setattr(vaccination, key, value)

    session.add(vaccination)
    session.commit()
    session.refresh(vaccination)
    return vaccination


@router.delete("/{vaccination_id}", status_code=204)
def delete_vaccination(vaccination_id: int, session: Session = Depends(get_session)):
    vaccination = session.get(Vaccination, vaccination_id)
    if not vaccination:
        raise HTTPException(status_code=404, detail="Vaccination not found")
    session.delete(vaccination)
    session.commit()
    return None


# --- Dewormings ---

@router.get("/dewormings")
def list_dewormings(
    pet_id: Optional[int] = None,
    skip: int = 0,
    limit: int = 50,
    session: Session = Depends(get_session),
):
    statement = select(Deworming)
    if pet_id is not None:
        statement = statement.where(Deworming.pet_id == pet_id)
    statement = statement.order_by(Deworming.date_given.desc()).offset(skip).limit(limit)
    return session.exec(statement).all()


@router.post("/dewormings", status_code=201)
def create_deworming(deworming: Deworming, session: Session = Depends(get_session)):
    pet = session.get(Pet, deworming.pet_id)
    if not pet:
        raise HTTPException(status_code=404, detail="Pet not found")

    deworming.id = None
    deworming.created_at = datetime.utcnow()
    session.add(deworming)
    session.commit()
    session.refresh(deworming)
    return deworming


@router.put("/dewormings/{deworming_id}")
def update_deworming(
    deworming_id: int, data: Deworming, session: Session = Depends(get_session)
):
    deworming = session.get(Deworming, deworming_id)
    if not deworming:
        raise HTTPException(status_code=404, detail="Deworming not found")

    update_data = data.model_dump(exclude_unset=True, exclude={"id", "created_at"})
    for key, value in update_data.items():
        setattr(deworming, key, value)

    session.add(deworming)
    session.commit()
    session.refresh(deworming)
    return deworming


@router.delete("/dewormings/{deworming_id}", status_code=204)
def delete_deworming(deworming_id: int, session: Session = Depends(get_session)):
    deworming = session.get(Deworming, deworming_id)
    if not deworming:
        raise HTTPException(status_code=404, detail="Deworming not found")
    session.delete(deworming)
    session.commit()
    return None
