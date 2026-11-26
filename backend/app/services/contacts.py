from sqlalchemy import Connection, delete, func, insert, select, update

from .. import rules
from ..db import activities, contacts, deals, organizations
from ..errors import invalid, not_found

CONTACT = "contact"


def _query():
    return select(contacts, organizations.c.name.label("organization_name")).select_from(
        contacts.outerjoin(organizations, organizations.c.id == contacts.c.organization_id)
    )


def list_all(conn: Connection, organization_id: int | None = None) -> list[dict]:
    query = _query().order_by(func.lower(contacts.c.name), contacts.c.id)
    if organization_id is not None:
        query = query.where(contacts.c.organization_id == organization_id)
    return [dict(r._mapping) for r in conn.execute(query)]


def get_row(conn: Connection, contact_id: int) -> dict:
    row = conn.execute(_query().where(contacts.c.id == contact_id)).first()
    if row is None:
        raise not_found(CONTACT)
    return dict(row._mapping)


def get(conn: Connection, contact_id: int) -> dict:
    from . import deals as deals_service

    row = get_row(conn, contact_id)
    organization = (
        {"id": row["organization_id"], "name": row["organization_name"]} if row["organization_id"] else None
    )
    return {**row, "organization": organization, "deals": deals_service.list_all(conn, contact_id=contact_id)}


def _check_organization(conn: Connection, organization_id: int | None) -> None:
    if organization_id is None:
        return
    if conn.execute(select(organizations.c.id).where(organizations.c.id == organization_id)).first() is None:
        raise invalid("organization_id", "Choose an existing organization")


def create(conn: Connection, data: dict) -> dict:
    _check_organization(conn, data.get("organization_id"))
    result = conn.execute(insert(contacts).values(**data, created_at=rules.now()))
    return get(conn, result.inserted_primary_key[0])


def patch(conn: Connection, contact_id: int, data: dict) -> dict:
    get_row(conn, contact_id)
    _check_organization(conn, data.get("organization_id"))
    if data:
        conn.execute(update(contacts).where(contacts.c.id == contact_id).values(**data))
    return get(conn, contact_id)


def delete_one(conn: Connection, contact_id: int) -> None:
    get_row(conn, contact_id)
    conn.execute(delete(contacts).where(contacts.c.id == contact_id))


def delete_impact(conn: Connection, contact_id: int) -> dict:
    get_row(conn, contact_id)
    return {
        "activities": conn.execute(
            select(func.count()).select_from(activities).where(activities.c.contact_id == contact_id)
        ).scalar_one(),
        "deals": conn.execute(
            select(func.count()).select_from(deals).where(deals.c.contact_id == contact_id)
        ).scalar_one(),
    }
