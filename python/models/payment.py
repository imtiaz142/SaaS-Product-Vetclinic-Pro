from typing import Optional
from datetime import datetime, date
from sqlmodel import SQLModel, Field, Relationship


class Payment(SQLModel, table=True):
    __tablename__ = "payments"

    id: Optional[int] = Field(default=None, primary_key=True)
    invoice_id: int = Field(foreign_key="invoices.id", index=True)
    amount: float
    payment_method: str = "cash"  # cash, credit_card, debit_card, bank_transfer, check, insurance, other
    payment_date: date = Field(default_factory=date.today)
    notes: Optional[str] = None
    created_at: datetime = Field(default_factory=datetime.utcnow)

    invoice: Optional["Invoice"] = Relationship(back_populates="payments")
