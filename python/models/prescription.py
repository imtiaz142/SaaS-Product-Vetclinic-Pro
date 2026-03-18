from typing import Optional, List
from datetime import datetime, date
from sqlmodel import SQLModel, Field, Relationship


class PrescriptionItem(SQLModel, table=True):
    __tablename__ = "prescription_items"

    id: Optional[int] = Field(default=None, primary_key=True)
    prescription_id: int = Field(foreign_key="prescriptions.id", index=True)
    medicine_id: Optional[int] = Field(default=None, foreign_key="medicines.id")
    medicine_name: str
    dosage: Optional[str] = None
    frequency: Optional[str] = None
    duration: Optional[str] = None
    instructions: Optional[str] = None
    quantity_dispensed: float = 0
    created_at: datetime = Field(default_factory=datetime.utcnow)

    prescription: Optional["Prescription"] = Relationship(back_populates="items")


class Prescription(SQLModel, table=True):
    __tablename__ = "prescriptions"

    id: Optional[int] = Field(default=None, primary_key=True)
    visit_record_id: int = Field(foreign_key="visit_records.id", index=True)
    prescription_date: date = Field(default_factory=date.today)
    notes: Optional[str] = None
    created_at: datetime = Field(default_factory=datetime.utcnow)

    visit_record: Optional["VisitRecord"] = Relationship(back_populates="prescriptions")
    items: List[PrescriptionItem] = Relationship(back_populates="prescription")
