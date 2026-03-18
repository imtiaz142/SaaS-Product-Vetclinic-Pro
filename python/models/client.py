from typing import Optional, List
from datetime import datetime, date
from sqlmodel import SQLModel, Field, Relationship


class Client(SQLModel, table=True):
    __tablename__ = "clients"

    id: Optional[int] = Field(default=None, primary_key=True)
    full_name: str = Field(index=True)
    phone: Optional[str] = Field(default=None, index=True)
    email: Optional[str] = Field(default=None, index=True)
    address: Optional[str] = None
    notes: Optional[str] = None
    client_since: date = Field(default_factory=date.today)
    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: datetime = Field(default_factory=datetime.utcnow)

    pets: List["Pet"] = Relationship(back_populates="owner")
    invoices: List["Invoice"] = Relationship(back_populates="client")
    insurance_claims: List["InsuranceClaim"] = Relationship(back_populates="client")
