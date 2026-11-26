from sqlalchemy import Connection, delete, func, insert, select, update

from .. import rules
from ..db import activities, contacts, deals, organizations, stage_changes
from ..errors import not_found

ORG = "organization"


def _row(row):
    return dict(row._mapping)


def list_all(conn: Connection) -> list[dict]:
    contact_counts = (
        select(contacts.c.organization_id.label("oid"), func.count().label("contact_count"))
        .group_by(contacts.c.organization_id)
        .subquery()
    )
    open_deals = (
        select(
            deals.c.organization_id.label("oid"),
            func.count().label("open_deal_count"),
            func.sum(deals.c.value).label("open_value"),
        )
        .where(deals.c.stage.in_(rules.OPEN_STAGES))
        .group_by(deals.c.organization_id)
        .subquery()
    )
    query = (
        select(
            organizations,
            func.coalesce(contact_counts.c.contact_count, 0).label("contact_count"),
            func.coalesce(open_deals.c.open_deal_count, 0).label("open_deal_count"),
            func.coalesce(open_deals.c.open_value, 0).label("open_value"),
        )
        .select_from(
            organizations.outerjoin(contact_counts, contact_counts.c.oid == organizations.c.id).outerjoin(
                open_deals, open_deals.c.oid == organizations.c.id
            )
        )
        .order_by(func.lower(organizations.c.name), organizations.c.id)
    )
    return [_row(r) for r in conn.execute(query)]


def get(conn: Connection, org_id: int) -> dict:
    from . import contacts as contacts_service
    from . import deals as deals_service

    row = conn.execute(select(organizations).where(organizations.c.id == org_id)).first()
    if row is None:
        raise not_found(ORG)
    return {
        **_row(row),
        "contacts": contacts_service.list_all(conn, organization_id=org_id),
        "deals": deals_service.list_all(conn, organization_id=org_id),
    }


def create(conn: Connection, data: dict) -> dict:
    new_id = conn.execute(
        insert(organizations).values(**data, created_at=rules.now()).returning(organizations.c.id)
    ).scalar_one()
    return get(conn, new_id)


def patch(conn: Connection, org_id: int, data: dict) -> dict:
    get_row(conn, org_id)
    if data:
        conn.execute(update(organizations).where(organizations.c.id == org_id).values(**data))
    return get(conn, org_id)


def get_row(conn: Connection, org_id: int):
    row = conn.execute(select(organizations).where(organizations.c.id == org_id)).first()
    if row is None:
        raise not_found(ORG)
    return row


def delete_one(conn: Connection, org_id: int) -> None:
    get_row(conn, org_id)
    conn.execute(delete(organizations).where(organizations.c.id == org_id))
    from . import deals as deals_service

    deals_service.renumber_columns(conn)


def delete_impact(conn: Connection, org_id: int) -> dict:
    get_row(conn, org_id)
    deal_ids = select(deals.c.id).where(deals.c.organization_id == org_id)
    count = lambda query: conn.execute(query).scalar_one()
    return {
        "deals": count(select(func.count()).select_from(deals).where(deals.c.organization_id == org_id)),
        "activities": count(select(func.count()).select_from(activities).where(activities.c.deal_id.in_(deal_ids))),
        "stage_changes": count(
            select(func.count()).select_from(stage_changes).where(stage_changes.c.deal_id.in_(deal_ids))
        ),
        "contacts": count(select(func.count()).select_from(contacts).where(contacts.c.organization_id == org_id)),
    }
