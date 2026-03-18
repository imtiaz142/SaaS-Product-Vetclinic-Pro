from typing import Optional, List
from datetime import datetime, date
from sqlmodel import SQLModel, Field, Relationship


class Pet(SQLModel, table=True):
    __tablename__ = "pets"

    id: Optional[int] = Field(default=None, primary_key=True)
    name: str = Field(index=True)
    species: str = Field(index=True)  # dog, cat, bird, rabbit, etc.
    breed: Optional[str] = Field(default=None, index=True)
    color: Optional[str] = None
    date_of_birth: Optional[date] = None
    gender: Optional[str] = None  # male, female, unknown
    weight: Optional[float] = None  # current weight in kg
    photo_path: Optional[str] = None
    microchip_number: Optional[str] = None
    notes: Optional[str] = None
    owner_id: int = Field(foreign_key="clients.id", index=True)
    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: datetime = Field(default_factory=datetime.utcnow)

    owner: Optional["Client"] = Relationship(back_populates="pets")
    weight_records: List["WeightRecord"] = Relationship(back_populates="pet")
    visit_records: List["VisitRecord"] = Relationship(back_populates="pet")
    vaccinations: List["Vaccination"] = Relationship(back_populates="pet")
    dewormings: List["Deworming"] = Relationship(back_populates="pet")
