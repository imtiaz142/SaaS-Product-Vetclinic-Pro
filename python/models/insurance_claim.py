from typing import Optional, List
from datetime import datetime, date
from sqlmodel import SQLModel, Field, Relationship


class InsuranceClaim(SQLModel, table=True):
    __tablename__ = "insurance_claims"

    id: Optional[int] = Field(default=None, primary_key=True)
    claim_number: Optional[str] = Field(default=None, index=True)
    invoice_id: int = Field(foreign_key="invoices.id", index=True)
    client_id: int = Field(foreign_key="clients.id", index=True)
    pet_id: Optional[int] = Field(default=None, foreign_key="pets.id")
    insurance_company: str
    policy_number: Optional[str] = None
    date_submitted: Optional[date] = None
    date_resolved: Optional[date] = None
    claimed_amount: float = 0
    approved_amount: Optional[float] = None
    rejection_reason: Optional[str] = None
    status: str = "pending"  # pending, approved, partially_approved, rejected
    notes: Optional[str] = None
    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: datetime = Field(default_factory=datetime.utcnow)

    client: Optional["Client"] = Relationship(back_populates="insurance_claims")
    attachments: List["Attachment"] = Relationship(back_populates="insurance_claim")
