from typing import Optional, List
from datetime import datetime, date
from sqlmodel import SQLModel, Field, Relationship


class Medicine(SQLModel, table=True):
    __tablename__ = "medicines"

    id: Optional[int] = Field(default=None, primary_key=True)
    name: str = Field(index=True)
    generic_name: Optional[str] = None
    category: Optional[str] = None  # antibiotic, anti-inflammatory, vaccine, supplement, etc.
    form: Optional[str] = None  # tablet, injection, syrup, cream, etc.
    unit: Optional[str] = None  # tablet, vial, bottle, mg, ml, etc.
    current_stock: float = 0
    min_stock_threshold: float = 10
    selling_price: float = 0
    cost_price: float = 0
    supplier_id: Optional[int] = Field(default=None, foreign_key="suppliers.id")
    storage_instructions: Optional[str] = None
    notes: Optional[str] = None
    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: datetime = Field(default_factory=datetime.utcnow)

    batches: List["MedicineBatch"] = Relationship(back_populates="medicine")
    stock_adjustments: List["StockAdjustment"] = Relationship(back_populates="medicine")


class MedicineBatch(SQLModel, table=True):
    __tablename__ = "medicine_batches"

    id: Optional[int] = Field(default=None, primary_key=True)
    medicine_id: int = Field(foreign_key="medicines.id", index=True)
    batch_number: Optional[str] = None
    quantity: float = 0
    purchase_date: Optional[date] = None
    expiry_date: Optional[date] = None
    created_at: datetime = Field(default_factory=datetime.utcnow)

    medicine: Optional[Medicine] = Relationship(back_populates="batches")


class StockAdjustment(SQLModel, table=True):
    __tablename__ = "stock_adjustments"

    id: Optional[int] = Field(default=None, primary_key=True)
    medicine_id: int = Field(foreign_key="medicines.id", index=True)
    adjustment_type: str  # purchase, dispensed, correction, disposal
    quantity: float  # positive for addition, negative for deduction
    reason: Optional[str] = None
    adjustment_date: date = Field(default_factory=date.today)
    created_at: datetime = Field(default_factory=datetime.utcnow)

    medicine: Optional[Medicine] = Relationship(back_populates="stock_adjustments")
