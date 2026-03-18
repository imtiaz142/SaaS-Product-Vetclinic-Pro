from typing import Optional
from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlmodel import Session, select, func, col
from db.database import get_session
from models import Client, Pet, Invoice

router = APIRouter(prefix="/api/clients", tags=["clients"])


@router.get("")
def list_clients(
    search: Optional[str] = None,
    skip: int = 0,
    limit: int = 50,
    session: Session = Depends(get_session),
):
    statement = select(Client)
    if search:
        pattern = f"%{search}%"
        statement = statement.where(
            (col(Client.full_name).ilike(pattern))
            | (col(Client.phone).ilike(pattern))
            | (col(Client.email).ilike(pattern))
        )
    statement = statement.offset(skip).limit(limit)
    clients = session.exec(statement).all()
    return clients


@router.get("/{client_id}")
def get_client(client_id: int, session: Session = Depends(get_session)):
    client = session.get(Client, client_id)
    if not client:
        raise HTTPException(status_code=404, detail="Client not found")

    # Load pets
    pets = session.exec(select(Pet).where(Pet.owner_id == client_id)).all()

    # Calculate lifetime spend from invoices
    lifetime_spend = session.exec(
        select(func.coalesce(func.sum(Invoice.grand_total), 0)).where(
            Invoice.client_id == client_id
        )
    ).one()

    return {
        **client.model_dump(),
        "pets": [p.model_dump() for p in pets],
        "lifetime_spend": float(lifetime_spend),
    }


@router.post("", status_code=201)
def create_client(client: Client, session: Session = Depends(get_session)):
    client.id = None
    client.created_at = datetime.utcnow()
    client.updated_at = datetime.utcnow()
    session.add(client)
    session.commit()
    session.refresh(client)
    return client


@router.put("/{client_id}")
def update_client(client_id: int, data: Client, session: Session = Depends(get_session)):
    client = session.get(Client, client_id)
    if not client:
        raise HTTPException(status_code=404, detail="Client not found")

    update_data = data.model_dump(exclude_unset=True, exclude={"id", "created_at"})
    for key, value in update_data.items():
        setattr(client, key, value)
    client.updated_at = datetime.utcnow()

    session.add(client)
    session.commit()
    session.refresh(client)
    return client


@router.delete("/{client_id}", status_code=204)
def delete_client(client_id: int, session: Session = Depends(get_session)):
    client = session.get(Client, client_id)
    if not client:
        raise HTTPException(status_code=404, detail="Client not found")
    session.delete(client)
    session.commit()
    return None
