import os
import uuid
import shutil
from typing import Optional
from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File
from sqlmodel import Session, select, col
from db.database import get_session, UPLOAD_DIR
from models import Pet, Client, WeightRecord, Vaccination, VisitRecord

router = APIRouter(prefix="/api/pets", tags=["pets"])


@router.get("")
def list_pets(
    search: Optional[str] = None,
    species: Optional[str] = None,
    breed: Optional[str] = None,
    owner_id: Optional[int] = None,
    skip: int = 0,
    limit: int = 50,
    session: Session = Depends(get_session),
):
    statement = select(Pet)
    if search:
        pattern = f"%{search}%"
        statement = statement.where(
            (col(Pet.name).ilike(pattern))
            | (col(Pet.species).ilike(pattern))
            | (col(Pet.breed).ilike(pattern))
        )
    if species:
        statement = statement.where(col(Pet.species).ilike(f"%{species}%"))
    if breed:
        statement = statement.where(col(Pet.breed).ilike(f"%{breed}%"))
    if owner_id is not None:
        statement = statement.where(Pet.owner_id == owner_id)
    statement = statement.offset(skip).limit(limit)
    return session.exec(statement).all()


@router.get("/{pet_id}")
def get_pet(pet_id: int, session: Session = Depends(get_session)):
    pet = session.get(Pet, pet_id)
    if not pet:
        raise HTTPException(status_code=404, detail="Pet not found")

    owner = session.get(Client, pet.owner_id)
    weight_records = session.exec(
        select(WeightRecord).where(WeightRecord.pet_id == pet_id).order_by(WeightRecord.recorded_date)
    ).all()
    vaccinations = session.exec(
        select(Vaccination).where(Vaccination.pet_id == pet_id).order_by(Vaccination.date_given)
    ).all()
    visits = session.exec(
        select(VisitRecord).where(VisitRecord.pet_id == pet_id).order_by(VisitRecord.visit_date.desc())
    ).all()

    return {
        **pet.model_dump(),
        "owner": owner.model_dump() if owner else None,
        "weight_records": [w.model_dump() for w in weight_records],
        "vaccination_history": [v.model_dump() for v in vaccinations],
        "visit_history": [v.model_dump() for v in visits],
    }


@router.post("", status_code=201)
def create_pet(pet: Pet, session: Session = Depends(get_session)):
    # Verify owner exists
    owner = session.get(Client, pet.owner_id)
    if not owner:
        raise HTTPException(status_code=404, detail="Owner (client) not found")

    pet.id = None
    pet.created_at = datetime.utcnow()
    pet.updated_at = datetime.utcnow()
    session.add(pet)
    session.commit()
    session.refresh(pet)
    return pet


@router.put("/{pet_id}")
def update_pet(pet_id: int, data: Pet, session: Session = Depends(get_session)):
    pet = session.get(Pet, pet_id)
    if not pet:
        raise HTTPException(status_code=404, detail="Pet not found")

    update_data = data.model_dump(exclude_unset=True, exclude={"id", "created_at"})
    for key, value in update_data.items():
        setattr(pet, key, value)
    pet.updated_at = datetime.utcnow()

    session.add(pet)
    session.commit()
    session.refresh(pet)
    return pet


@router.delete("/{pet_id}", status_code=204)
def delete_pet(pet_id: int, session: Session = Depends(get_session)):
    pet = session.get(Pet, pet_id)
    if not pet:
        raise HTTPException(status_code=404, detail="Pet not found")
    session.delete(pet)
    session.commit()
    return None


@router.post("/{pet_id}/photo")
def upload_pet_photo(
    pet_id: int,
    file: UploadFile = File(...),
    session: Session = Depends(get_session),
):
    pet = session.get(Pet, pet_id)
    if not pet:
        raise HTTPException(status_code=404, detail="Pet not found")

    ext = os.path.splitext(file.filename or "photo.jpg")[1]
    filename = f"pet_{pet_id}_{uuid.uuid4().hex}{ext}"
    filepath = os.path.join(UPLOAD_DIR, filename)

    with open(filepath, "wb") as buf:
        shutil.copyfileobj(file.file, buf)

    # Remove old photo file if it exists
    if pet.photo_path and os.path.isfile(pet.photo_path):
        try:
            os.remove(pet.photo_path)
        except OSError:
            pass

    pet.photo_path = filepath
    pet.updated_at = datetime.utcnow()
    session.add(pet)
    session.commit()
    session.refresh(pet)

    return {"photo_path": filepath}


@router.get("/{pet_id}/weight-history")
def get_weight_history(pet_id: int, session: Session = Depends(get_session)):
    pet = session.get(Pet, pet_id)
    if not pet:
        raise HTTPException(status_code=404, detail="Pet not found")

    records = session.exec(
        select(WeightRecord)
        .where(WeightRecord.pet_id == pet_id)
        .order_by(WeightRecord.recorded_date)
    ).all()
    return records
