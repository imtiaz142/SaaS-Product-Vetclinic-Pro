from typing import Optional, List
from datetime import datetime, date
from sqlmodel import SQLModel, Field, Relationship


class Product(SQLModel, table=True):
    __tablename__ = "products"

    id: Optional[int] = Field(default=None, primary_key=True)
    name: str = Field(index=True)
    category: Optional[str] = None  # food, grooming, collar, toy, supplement, etc.
    brand: Optional[str] = None
    sku: Optional[str] = None
    current_stock: float = 0
    min_stock_threshold: float = 5
    selling_price: float = 0
    cost_price: float = 0
    supplier_id: Optional[int] = Field(default=None, foreign_key="suppliers.id")
    photo_path: Optional[str] = None
    notes: Optional[str] = None
    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: datetime = Field(default_factory=datetime.utcnow)

    batches: List["ProductBatch"] = Relationship(back_populates="product")


class ProductBatch(SQLModel, table=True):
    __tablename__ = "product_batches"

    id: Optional[int] = Field(default=None, primary_key=True)
    product_id: int = Field(foreign_key="products.id", index=True)
    batch_number: Optional[str] = None
    quantity: float = 0
    purchase_date: Optional[date] = None
    expiry_date: Optional[date] = None
    created_at: datetime = Field(default_factory=datetime.utcnow)

    product: Optional[Product] = Relationship(back_populates="batches")
