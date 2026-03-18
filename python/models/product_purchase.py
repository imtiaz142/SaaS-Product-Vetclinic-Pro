from typing import Optional, List
from datetime import datetime, date
from sqlmodel import SQLModel, Field, Relationship


class ProductPurchaseItem(SQLModel, table=True):
    __tablename__ = "product_purchase_items"

    id: Optional[int] = Field(default=None, primary_key=True)
    purchase_id: int = Field(foreign_key="product_purchases.id", index=True)
    product_id: int = Field(foreign_key="products.id")
    quantity: float
    unit_cost: float
    total_cost: float = 0
    created_at: datetime = Field(default_factory=datetime.utcnow)

    purchase: Optional["ProductPurchase"] = Relationship(back_populates="items")


class ProductPurchase(SQLModel, table=True):
    __tablename__ = "product_purchases"

    id: Optional[int] = Field(default=None, primary_key=True)
    supplier_id: int = Field(foreign_key="suppliers.id", index=True)
    purchase_date: date = Field(default_factory=date.today)
    total_cost: float = 0
    notes: Optional[str] = None
    created_at: datetime = Field(default_factory=datetime.utcnow)

    items: List[ProductPurchaseItem] = Relationship(back_populates="purchase")
