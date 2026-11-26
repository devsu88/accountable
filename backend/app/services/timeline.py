"""Activities and stage changes merged newest first, for timelines and the dashboard's recent activity."""

from sqlalchemy import Connection, select

from ..db import activities, contacts, deals, organizations, stage_changes


def _activity_query():
    return select(
        activities,
        deals.c.name.label("deal_name"),
        contacts.c.name.label("contact_name"),
    ).select_from(
        activities.outerjoin(deals, deals.c.id == activities.c.deal_id).outerjoin(
            contacts, contacts.c.id == activities.c.contact_id
        )
    )


def _stage_change_query():
    return select(
        stage_changes,
        deals.c.name.label("deal_name"),
        organizations.c.name.label("organization_name"),
    ).select_from(
        stage_changes.join(deals, deals.c.id == stage_changes.c.deal_id).join(
            organizations, organizations.c.id == deals.c.organization_id
        )
    )


def activity_entry(row) -> dict:
    entry = dict(row._mapping)
    return {"kind": "activity", "at": entry["happened_at"], **entry}


def stage_change_entry(row) -> dict:
    entry = dict(row._mapping)
    return {"kind": "stage_change", "at": entry["changed_at"], **entry}


def merge(entries: list[dict], limit: int | None = None) -> list[dict]:
    entries.sort(key=lambda e: (e["at"], e["id"] if e["kind"] == "activity" else -e["id"]), reverse=True)
    return entries[:limit]


def deal_timeline(conn: Connection, deal_id: int) -> list[dict]:
    entries = [activity_entry(r) for r in conn.execute(_activity_query().where(activities.c.deal_id == deal_id))]
    entries += [
        stage_change_entry(r) for r in conn.execute(_stage_change_query().where(stage_changes.c.deal_id == deal_id))
    ]
    return merge(entries)


def contact_timeline(conn: Connection, contact_id: int) -> list[dict]:
    """Their own activities, plus the activities and stage changes of deals where they're the main contact."""
    deal_ids = select(deals.c.id).where(deals.c.contact_id == contact_id)
    own_or_deals = (activities.c.contact_id == contact_id) | activities.c.deal_id.in_(deal_ids)
    entries = [activity_entry(r) for r in conn.execute(_activity_query().where(own_or_deals))]
    entries += [
        stage_change_entry(r) for r in conn.execute(_stage_change_query().where(stage_changes.c.deal_id.in_(deal_ids)))
    ]
    return merge(entries)
