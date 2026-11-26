from fastapi import APIRouter, Response

from ..schemas import ContactIn, ContactPatch
from ..services import contacts as service
from ..services import timeline
from .deps import Conn

router = APIRouter(prefix="/contacts")


@router.get("")
def list_contacts(conn: Conn):
    return service.list_all(conn)


@router.post("", status_code=201)
def create_contact(body: ContactIn, conn: Conn):
    return service.create(conn, body.model_dump())


@router.get("/{contact_id}")
def get_contact(contact_id: int, conn: Conn):
    return service.get(conn, contact_id)


@router.patch("/{contact_id}")
def patch_contact(contact_id: int, body: ContactPatch, conn: Conn):
    return service.patch(conn, contact_id, body.model_dump(exclude_unset=True))


@router.delete("/{contact_id}", status_code=204)
def delete_contact(contact_id: int, conn: Conn):
    service.delete_one(conn, contact_id)
    return Response(status_code=204)


@router.get("/{contact_id}/delete-impact")
def contact_delete_impact(contact_id: int, conn: Conn):
    return service.delete_impact(conn, contact_id)


@router.get("/{contact_id}/timeline")
def contact_timeline(contact_id: int, conn: Conn):
    service.get_row(conn, contact_id)
    return timeline.contact_timeline(conn, contact_id)
