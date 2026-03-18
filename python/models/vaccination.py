from typing import Optional
from datetime import datetime, date
from sqlmodel import SQLModel, Field, Relationship


class Vaccination(SQLModel, table=True):
    __tablename__ = "vaccinations"

    id: Optional[int] = Field(default=None, primary_key=True)
    pet_id: int = Field(foreign_key="pets.id", index=True)
    vaccine_name: str
    date_given: date
    dose: Optional[str] = None
    batch_number: Optional[str] = None
    next_due_date: Optional[date] = None
    notes: Optional[str] = None
    created_at: datetime = Field(default_factory=datetime.utcnow)

    pet: Optional["Pet"] = Relationship(back_populates="vaccinations")
