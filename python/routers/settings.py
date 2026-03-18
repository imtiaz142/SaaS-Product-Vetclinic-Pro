import os
import shutil
from datetime import datetime
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File
from fastapi.responses import FileResponse
from sqlmodel import Session, select
from pydantic import BaseModel

from db.database import get_session, DB_PATH, UPLOAD_DIR
from models import Settings

router = APIRouter(prefix="/api/settings", tags=["settings"])


# ── Pydantic schemas ──────────────────────────────────────────────

class SettingsUpdate(BaseModel):
    clinic_name: Optional[str] = None
    clinic_address: Optional[str] = None
    clinic_phone: Optional[str] = None
    clinic_email: Optional[str] = None
    logo_path: Optional[str] = None
    tax_rate: Optional[float] = None
    currency_symbol: Optional[str] = None
    default_low_stock_threshold: Optional[float] = None


# ── Helpers ───────────────────────────────────────────────────────

def _get_or_create_settings(session: Session) -> Settings:
    settings = session.exec(select(Settings)).first()
    if not settings:
        settings = Settings()
        session.add(settings)
        session.commit()
        session.refresh(settings)
    return settings


# ── Endpoints ─────────────────────────────────────────────────────

@router.get("")
def get_settings(session: Session = Depends(get_session)):
    return _get_or_create_settings(session)


@router.put("")
def update_settings(data: SettingsUpdate, session: Session = Depends(get_session)):
    settings = _get_or_create_settings(session)
    for key, value in data.model_dump(exclude_unset=True).items():
        setattr(settings, key, value)
    settings.updated_at = datetime.utcnow()
    session.add(settings)
    session.commit()
    session.refresh(settings)
    return settings


@router.post("/logo")
async def upload_logo(file: UploadFile = File(...), session: Session = Depends(get_session)):
    if not file.filename:
        raise HTTPException(status_code=400, detail="No file provided")

    # Save file
    ext = os.path.splitext(file.filename)[1]
    filename = f"clinic_logo{ext}"
    logo_dir = os.path.join(UPLOAD_DIR, "logos")
    os.makedirs(logo_dir, exist_ok=True)
    file_path = os.path.join(logo_dir, filename)

    with open(file_path, "wb") as f:
        content = await file.read()
        f.write(content)

    # Update settings
    settings = _get_or_create_settings(session)
    settings.logo_path = file_path
    settings.updated_at = datetime.utcnow()
    session.add(settings)
    session.commit()
    session.refresh(settings)

    return {"logo_path": file_path, "message": "Logo uploaded successfully"}


@router.post("/backup")
def backup_database():
    if not os.path.exists(DB_PATH):
        raise HTTPException(status_code=404, detail="Database file not found")
    return FileResponse(
        path=DB_PATH,
        filename="vetclinic_backup.db",
        media_type="application/octet-stream",
    )


@router.post("/restore")
async def restore_database(file: UploadFile = File(...)):
    if not file.filename:
        raise HTTPException(status_code=400, detail="No file provided")

    # Save uploaded backup to a temp location, then overwrite
    backup_path = DB_PATH + ".restore_tmp"
    try:
        with open(backup_path, "wb") as f:
            content = await file.read()
            f.write(content)
        # Replace current DB with the restored one
        shutil.move(backup_path, DB_PATH)
    except Exception as e:
        # Cleanup temp file on failure
        if os.path.exists(backup_path):
            os.remove(backup_path)
        raise HTTPException(status_code=500, detail=f"Restore failed: {str(e)}")

    return {"message": "Database restored successfully. Please restart the application."}
