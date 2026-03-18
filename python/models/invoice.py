from typing import Optional, List
from datetime import datetime, date
from sqlmodel import SQLModel, Field, Relationship


class InvoiceItem(SQLModel, table=True):
    __tablename__ = "invoice_items"

    id: Optional[int] = Field(default=None, primary_key=True)
    invoice_id: int = Field(foreign_key="invoices.id", index=True)
    item_type: str  # service, medicine, product
    item_name: str
    medicine_id: Optional[int] = Field(default=None, foreign_key="medicines.id")
    product_id: Optional[int] = Field(default=None, foreign_key="products.id")
    quantity: float = 1
    unit_price: float = 0
    discount: float = 0
    subtotal: float = 0
    created_at: datetime = Field(default_factory=datetime.utcnow)

    invoice: Optional["Invoice"] = Relationship(back_populates="items")


class Invoice(SQLModel, table=True):
    __tablename__ = "invoices"

    id: Optional[int] = Field(default=None, primary_key=True)
    invoice_number: str = Field(index=True, unique=True)
    invoice_date: date = Field(default_factory=date.today, index=True)
    client_id: int = Field(foreign_key="clients.id", index=True)
    pet_id: Optional[int] = Field(default=None, foreign_key="pets.id")
    subtotal: float = 0
    discount: float = 0
    tax_rate: float = 0
    tax_amount: float = 0
    grand_total: float = 0
    status: str = "unpaid"  # unpaid, partially_paid, paid
    notes: Optional[str] = None
    payment_terms: Optional[str] = None
    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: datetime = Field(default_factory=datetime.utcnow)

    client: Optional["Client"] = Relationship(back_populates="invoices")
    items: List[InvoiceItem] = Relationship(back_populates="invoice")
    payments: List["Payment"] = Relationship(back_populates="invoice")
