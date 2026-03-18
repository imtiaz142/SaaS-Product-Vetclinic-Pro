from typing import Optional, List
from datetime import datetime, date
from sqlmodel import SQLModel, Field, Relationship


class VisitRecord(SQLModel, table=True):
    __tablename__ = "visit_records"

    id: Optional[int] = Field(default=None, primary_key=True)
    pet_id: int = Field(foreign_key="pets.id", index=True)
    visit_date: date = Field(default_factory=date.today, index=True)
    visit_type: Optional[str] = None  # checkup, vaccination, surgery, emergency, follow_up, dental, grooming, lab_work
    vet_name: Optional[str] = None
    chief_complaint: Optional[str] = None
    examination_findings: Optional[str] = None
    diagnosis: Optional[str] = None
    treatment_plan: Optional[str] = None
    doctor_notes: Optional[str] = None
    follow_up_instructions: Optional[str] = None
    weight_at_visit: Optional[float] = None
    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: datetime = Field(default_factory=datetime.utcnow)

    pet: Optional["Pet"] = Relationship(back_populates="visit_records")
    attachments: List["Attachment"] = Relationship(back_populates="visit_record")
    prescriptions: List["Prescription"] = Relationship(back_populates="visit_record")
