from typing import Optional, List
from datetime import datetime, date
from sqlmodel import SQLModel, Field, Relationship


class MedicinePurchaseItem(SQLModel, table=True):
    __tablename__ = "medicine_purchase_items"

    id: Optional[int] = Field(default=None, primary_key=True)
    purchase_id: int = Field(foreign_key="medicine_purchases.id", index=True)
    medicine_id: int = Field(foreign_key="medicines.id")
    quantity: float
    unit_cost: float
    total_cost: float = 0
    batch_number: Optional[str] = None
    expiry_date: Optional[date] = None
    created_at: datetime = Field(default_factory=datetime.utcnow)

    purchase: Optional["MedicinePurchase"] = Relationship(back_populates="items")


class MedicinePurchase(SQLModel, table=True):
    __tablename__ = "medicine_purchases"

    id: Optional[int] = Field(default=None, primary_key=True)
    supplier_id: int = Field(foreign_key="suppliers.id", index=True)
    purchase_date: date = Field(default_factory=date.today)
    total_cost: float = 0
    notes: Optional[str] = None
    created_at: datetime = Field(default_factory=datetime.utcnow)

    items: List[MedicinePurchaseItem] = Relationship(back_populates="purchase")
