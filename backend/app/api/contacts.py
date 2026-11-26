from fastapi import APIRouter, Depends, Response
from sqlalchemy import Connection

from ..schemas import ContactIn, ContactPatch
from ..services import contacts as service, timeline
from .deps import get_conn

router = APIRouter(prefix="/contacts")


@router.get("")
def list_contacts(conn: Connection = Depends(get_conn)):
    return service.list_all(conn)


@router.post("", status_code=201)
def create_contact(body: ContactIn, conn: Connection = Depends(get_conn)):
    return service.create(conn, body.model_dump())


@router.get("/{contact_id}")
def get_contact(contact_id: int, conn: Connection = Depends(get_conn)):
    return service.get(conn, contact_id)


@router.patch("/{contact_id}")
def patch_contact(contact_id: int, body: ContactPatch, conn: Connection = Depends(get_conn)):
    return service.patch(conn, contact_id, body.model_dump(exclude_unset=True))


@router.delete("/{contact_id}", status_code=204)
def delete_contact(contact_id: int, conn: Connection = Depends(get_conn)):
    service.delete_one(conn, contact_id)
    return Response(status_code=204)


@router.get("/{contact_id}/delete-impact")
def contact_delete_impact(contact_id: int, conn: Connection = Depends(get_conn)):
    return service.delete_impact(conn, contact_id)


@router.get("/{contact_id}/timeline")
def contact_timeline(contact_id: int, conn: Connection = Depends(get_conn)):
    service.get_row(conn, contact_id)
    return timeline.contact_timeline(conn, contact_id)
