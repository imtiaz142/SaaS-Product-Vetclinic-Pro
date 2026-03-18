from typing import Optional
from datetime import datetime, date
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlmodel import Session, select, func
from pydantic import BaseModel

from db.database import get_session
from models import InsuranceClaim, Attachment

router = APIRouter(prefix="/api/insurance-claims", tags=["insurance"])


# ── Pydantic schemas ──────────────────────────────────────────────

class ClaimCreate(BaseModel):
    claim_number: Optional[str] = None
    invoice_id: int
    client_id: int
    pet_id: Optional[int] = None
    insurance_company: str
    policy_number: Optional[str] = None
    date_submitted: Optional[date] = None
    claimed_amount: float = 0
    notes: Optional[str] = None


class ClaimUpdate(BaseModel):
    claim_number: Optional[str] = None
    insurance_company: Optional[str] = None
    policy_number: Optional[str] = None
    date_submitted: Optional[date] = None
    date_resolved: Optional[date] = None
    claimed_amount: Optional[float] = None
    approved_amount: Optional[float] = None
    rejection_reason: Optional[str] = None
    status: Optional[str] = None
    notes: Optional[str] = None


# ── Endpoints ─────────────────────────────────────────────────────

@router.get("/summary")
def claims_summary(session: Session = Depends(get_session)):
    claims = session.exec(select(InsuranceClaim)).all()
    total_claimed = sum(c.claimed_amount for c in claims)
    total_approved = sum(c.approved_amount or 0 for c in claims if c.status in ("approved", "partially_approved"))
    pending_count = sum(1 for c in claims if c.status == "pending")
    approved_count = sum(1 for c in claims if c.status in ("approved", "partially_approved"))
    rejected_count = sum(1 for c in claims if c.status == "rejected")
    return {
        "total_claims": len(claims),
        "total_claimed": total_claimed,
        "total_approved": total_approved,
        "pending": pending_count,
        "approved": approved_count,
        "rejected": rejected_count,
    }


@router.get("")
def list_claims(
    status: Optional[str] = None,
    insurance_company: Optional[str] = None,
    date_from: Optional[date] = None,
    date_to: Optional[date] = None,
    skip: int = 0,
    limit: int = 50,
    session: Session = Depends(get_session),
):
    stmt = select(InsuranceClaim)
    if status:
        stmt = stmt.where(InsuranceClaim.status == status)
    if insurance_company:
        stmt = stmt.where(InsuranceClaim.insurance_company.contains(insurance_company))  # type: ignore
    if date_from:
        stmt = stmt.where(InsuranceClaim.date_submitted >= date_from)
    if date_to:
        stmt = stmt.where(InsuranceClaim.date_submitted <= date_to)
    stmt = stmt.order_by(InsuranceClaim.created_at.desc()).offset(skip).limit(limit)  # type: ignore
    return session.exec(stmt).all()


@router.get("/{claim_id}")
def get_claim(claim_id: int, session: Session = Depends(get_session)):
    claim = session.get(InsuranceClaim, claim_id)
    if not claim:
        raise HTTPException(status_code=404, detail="Insurance claim not found")
    attachments = session.exec(
        select(Attachment).where(Attachment.insurance_claim_id == claim_id)
    ).all()
    return {
        **claim.model_dump(),
        "attachments": [a.model_dump() for a in attachments],
    }


@router.post("", status_code=201)
def create_claim(data: ClaimCreate, session: Session = Depends(get_session)):
    claim = InsuranceClaim(**data.model_dump())
    session.add(claim)
    session.commit()
    session.refresh(claim)
    return claim


@router.put("/{claim_id}")
def update_claim(claim_id: int, data: ClaimUpdate, session: Session = Depends(get_session)):
    claim = session.get(InsuranceClaim, claim_id)
    if not claim:
        raise HTTPException(status_code=404, detail="Insurance claim not found")
    for key, value in data.model_dump(exclude_unset=True).items():
        setattr(claim, key, value)
    claim.updated_at = datetime.utcnow()
    session.add(claim)
    session.commit()
    session.refresh(claim)
    return claim


@router.delete("/{claim_id}")
def delete_claim(claim_id: int, session: Session = Depends(get_session)):
    claim = session.get(InsuranceClaim, claim_id)
    if not claim:
        raise HTTPException(status_code=404, detail="Insurance claim not found")
    # Delete related attachments
    attachments = session.exec(
        select(Attachment).where(Attachment.insurance_claim_id == claim_id)
    ).all()
    for att in attachments:
        session.delete(att)
    session.delete(claim)
    session.commit()
    return {"ok": True}
