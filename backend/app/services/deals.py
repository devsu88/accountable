"""Deals: creating and editing with the stage-change rules, and board moves."""

from sqlalchemy import Connection, delete, func, insert, select, update

from .. import rules
from ..db import activities, contacts, deals, organizations, stage_changes
from ..errors import invalid, not_found

DEAL = "deal"


def _query():
    return select(
        deals,
        organizations.c.name.label("organization_name"),
        contacts.c.name.label("contact_name"),
    ).select_from(
        deals.join(organizations, organizations.c.id == deals.c.organization_id).outerjoin(
            contacts, contacts.c.id == deals.c.contact_id
        )
    )


def _item(row) -> dict:
    item = dict(row._mapping)
    item["expected_revenue"] = item["value"] * item["probability"] / 100
    return item


def list_all(conn: Connection, organization_id: int | None = None, contact_id: int | None = None) -> list[dict]:
    query = _query().order_by(deals.c.position, deals.c.id)
    if organization_id is not None:
        query = query.where(deals.c.organization_id == organization_id)
    if contact_id is not None:
        query = query.where(deals.c.contact_id == contact_id)
    return [_item(r) for r in conn.execute(query)]


def get(conn: Connection, deal_id: int) -> dict:
    row = conn.execute(_query().where(deals.c.id == deal_id)).first()
    if row is None:
        raise not_found(DEAL)
    return _item(row)


def _check_refs(conn: Connection, organization_id: int | None, contact_id: int | None) -> None:
    if (
        organization_id is not None
        and conn.execute(select(organizations.c.id).where(organizations.c.id == organization_id)).first() is None
    ):
        raise invalid("organization_id", "Choose an existing organization")
    if (
        contact_id is not None
        and conn.execute(select(contacts.c.id).where(contacts.c.id == contact_id)).first() is None
    ):
        raise invalid("contact_id", "Choose an existing contact")


def _record_stage_change(conn: Connection, deal_id: int, from_stage: str | None, to_stage: str) -> None:
    conn.execute(
        insert(stage_changes).values(deal_id=deal_id, from_stage=from_stage, to_stage=to_stage, changed_at=rules.now())
    )


def _column_ids(conn: Connection, stage: str, exclude: int) -> list[int]:
    query = (
        select(deals.c.id).where(deals.c.stage == stage, deals.c.id != exclude).order_by(deals.c.position, deals.c.id)
    )
    return list(conn.execute(query).scalars())


def _renumber(conn: Connection, ids: list[int]) -> None:
    for position, deal_id in enumerate(ids):
        conn.execute(update(deals).where(deals.c.id == deal_id, deals.c.position != position).values(position=position))


def _place(conn: Connection, deal_id: int, source: str, target: str, index: int) -> None:
    """Put the deal at `index` in its target column and close the gap in the source column.
    The deal row must already carry the target stage."""
    ids = _column_ids(conn, target, exclude=deal_id)
    ids.insert(max(0, min(index, len(ids))), deal_id)
    _renumber(conn, ids)
    if source != target:
        _renumber(conn, _column_ids(conn, source, exclude=deal_id))


def _stage_change_values(new_stage: str, sent: dict) -> dict:
    """What a change of stage sets, unless the same save also typed a probability or a close date."""
    values = {"stage": new_stage}
    if sent.get("probability") is None:
        values["probability"] = rules.USUAL_PROBABILITY[new_stage]
    if new_stage in rules.CLOSED_STAGES and sent.get("close_date") is None:
        values["close_date"] = rules.today()
    return values


def create(conn: Connection, data: dict) -> dict:
    _check_refs(conn, data["organization_id"], data.get("contact_id"))
    stage = data["stage"]
    values = {**data, **_stage_change_values(stage, data)}
    deal_id = conn.execute(
        insert(deals).values(**values, position=0, created_at=rules.now()).returning(deals.c.id)
    ).scalar_one()
    _place(conn, deal_id, stage, stage, 0)
    _record_stage_change(conn, deal_id, None, stage)
    return get(conn, deal_id)


def patch(conn: Connection, deal_id: int, data: dict) -> dict:
    current = get(conn, deal_id)
    _check_refs(conn, data.get("organization_id"), data.get("contact_id"))
    values = dict(data)
    new_stage = data.get("stage")
    changing = new_stage is not None and new_stage != current["stage"]
    if changing:
        values.update(_stage_change_values(new_stage, data))
    else:
        values.pop("stage", None)
    if values:
        conn.execute(update(deals).where(deals.c.id == deal_id).values(**values))
    if changing:
        _record_stage_change(conn, deal_id, current["stage"], new_stage)
        _place(conn, deal_id, current["stage"], new_stage, 0)
    return get(conn, deal_id)


def move(conn: Connection, deal_id: int, stage: str, index: int) -> dict:
    current = get(conn, deal_id)
    if stage != current["stage"]:
        conn.execute(update(deals).where(deals.c.id == deal_id).values(**_stage_change_values(stage, {})))
        _record_stage_change(conn, deal_id, current["stage"], stage)
    _place(conn, deal_id, current["stage"], stage, index)
    return get(conn, deal_id)


def renumber_columns(conn: Connection) -> None:
    """Close the gaps left by deletes that happened in the database, such as an organization's cascade."""
    for stage in rules.STAGE_KEYS:
        _renumber(conn, _column_ids(conn, stage, exclude=-1))


def delete_one(conn: Connection, deal_id: int) -> None:
    current = get(conn, deal_id)
    conn.execute(delete(deals).where(deals.c.id == deal_id))
    _renumber(conn, _column_ids(conn, current["stage"], exclude=deal_id))


def delete_impact(conn: Connection, deal_id: int) -> dict:
    get(conn, deal_id)
    return {
        "activities": conn.execute(
            select(func.count()).select_from(activities).where(activities.c.deal_id == deal_id)
        ).scalar_one(),
        "stage_changes": conn.execute(
            select(func.count()).select_from(stage_changes).where(stage_changes.c.deal_id == deal_id)
        ).scalar_one(),
    }
