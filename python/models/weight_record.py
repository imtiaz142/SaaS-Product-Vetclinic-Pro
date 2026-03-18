from typing import Optional
from datetime import datetime, date
from sqlmodel import SQLModel, Field, Relationship


class WeightRecord(SQLModel, table=True):
    __tablename__ = "weight_records"

    id: Optional[int] = Field(default=None, primary_key=True)
    pet_id: int = Field(foreign_key="pets.id", index=True)
    weight: float  # kg
    recorded_date: date = Field(default_factory=date.today)
    visit_id: Optional[int] = Field(default=None, foreign_key="visit_records.id")
    created_at: datetime = Field(default_factory=datetime.utcnow)

    pet: Optional["Pet"] = Relationship(back_populates="weight_records")
