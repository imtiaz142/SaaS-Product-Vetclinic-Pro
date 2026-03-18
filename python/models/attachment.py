from typing import Optional
from datetime import datetime
from sqlmodel import SQLModel, Field, Relationship


class Attachment(SQLModel, table=True):
    __tablename__ = "attachments"

    id: Optional[int] = Field(default=None, primary_key=True)
    file_name: str
    file_path: str
    file_type: Optional[str] = None  # pdf, jpg, png, etc.
    label: Optional[str] = None  # test name or description
    result_summary: Optional[str] = None
    visit_record_id: Optional[int] = Field(default=None, foreign_key="visit_records.id")
    insurance_claim_id: Optional[int] = Field(default=None, foreign_key="insurance_claims.id")
    created_at: datetime = Field(default_factory=datetime.utcnow)

    visit_record: Optional["VisitRecord"] = Relationship(back_populates="attachments")
    insurance_claim: Optional["InsuranceClaim"] = Relationship(back_populates="attachments")
