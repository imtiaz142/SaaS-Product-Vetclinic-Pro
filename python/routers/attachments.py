import os
import uuid
import shutil
from typing import Optional
from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form
from fastapi.responses import FileResponse
from sqlmodel import Session
from db.database import get_session, UPLOAD_DIR
from models import Attachment

router = APIRouter(prefix="/api/attachments", tags=["attachments"])


@router.post("/upload", status_code=201)
def upload_attachment(
    file: UploadFile = File(...),
    label: Optional[str] = Form(None),
    result_summary: Optional[str] = Form(None),
    visit_record_id: Optional[int] = Form(None),
    insurance_claim_id: Optional[int] = Form(None),
    session: Session = Depends(get_session),
):
    ext = os.path.splitext(file.filename or "file")[1]
    unique_name = f"{uuid.uuid4().hex}{ext}"
    filepath = os.path.join(UPLOAD_DIR, unique_name)

    with open(filepath, "wb") as buf:
        shutil.copyfileobj(file.file, buf)

    attachment = Attachment(
        file_name=file.filename or unique_name,
        file_path=filepath,
        file_type=ext.lstrip(".") if ext else None,
        label=label,
        result_summary=result_summary,
        visit_record_id=visit_record_id,
        insurance_claim_id=insurance_claim_id,
        created_at=datetime.utcnow(),
    )
    session.add(attachment)
    session.commit()
    session.refresh(attachment)
    return attachment


@router.get("/{attachment_id}/download")
def download_attachment(attachment_id: int, session: Session = Depends(get_session)):
    attachment = session.get(Attachment, attachment_id)
    if not attachment:
        raise HTTPException(status_code=404, detail="Attachment not found")

    if not os.path.isfile(attachment.file_path):
        raise HTTPException(status_code=404, detail="File not found on disk")

    return FileResponse(
        path=attachment.file_path,
        filename=attachment.file_name,
        media_type="application/octet-stream",
    )


@router.delete("/{attachment_id}", status_code=204)
def delete_attachment(attachment_id: int, session: Session = Depends(get_session)):
    attachment = session.get(Attachment, attachment_id)
    if not attachment:
        raise HTTPException(status_code=404, detail="Attachment not found")

    # Remove file from disk
    if os.path.isfile(attachment.file_path):
        try:
            os.remove(attachment.file_path)
        except OSError:
            pass

    session.delete(attachment)
    session.commit()
    return None
