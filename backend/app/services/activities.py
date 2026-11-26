from sqlalchemy import Connection, delete, insert, select, update

from .. import rules
from ..db import activities, contacts, deals
from ..errors import invalid, not_found
from .timeline import _activity_query, activity_entry

ACTIVITY = "activity"


def get(conn: Connection, activity_id: int) -> dict:
    row = conn.execute(_activity_query().where(activities.c.id == activity_id)).first()
    if row is None:
        raise not_found(ACTIVITY)
    return activity_entry(row)


def create(conn: Connection, data: dict) -> dict:
    if (
        data["contact_id"] is not None
        and conn.execute(select(contacts.c.id).where(contacts.c.id == data["contact_id"])).first() is None
    ):
        raise invalid("contact_id", "Choose an existing contact")
    if (
        data["deal_id"] is not None
        and conn.execute(select(deals.c.id).where(deals.c.id == data["deal_id"])).first() is None
    ):
        raise invalid("deal_id", "Choose an existing deal")
    new_id = conn.execute(
        insert(activities).values(**data, created_at=rules.now()).returning(activities.c.id)
    ).scalar_one()
    return get(conn, new_id)


def patch(conn: Connection, activity_id: int, data: dict) -> dict:
    get(conn, activity_id)
    if data:
        conn.execute(update(activities).where(activities.c.id == activity_id).values(**data))
    return get(conn, activity_id)


def delete_one(conn: Connection, activity_id: int) -> None:
    get(conn, activity_id)
    conn.execute(delete(activities).where(activities.c.id == activity_id))
