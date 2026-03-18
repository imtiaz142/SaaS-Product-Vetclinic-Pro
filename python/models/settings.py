from typing import Optional
from datetime import datetime
from sqlmodel import SQLModel, Field


class Settings(SQLModel, table=True):
    __tablename__ = "settings"

    id: Optional[int] = Field(default=None, primary_key=True)
    clinic_name: str = "VetClinic Pro"
    clinic_address: Optional[str] = None
    clinic_phone: Optional[str] = None
    clinic_email: Optional[str] = None
    logo_path: Optional[str] = None
    tax_rate: float = 0  # percentage
    currency_symbol: str = "$"
    default_low_stock_threshold: float = 10
    updated_at: datetime = Field(default_factory=datetime.utcnow)
