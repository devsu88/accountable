"""The dashboard's figures, worked out in one place so the definitions can be tested."""

from calendar import month_abbr
from datetime import date
from typing import Any

from sqlalchemy import Connection, select

from .. import rules
from ..db import activities, deals, stage_changes
from . import timeline

FUNNEL_STAGES = [*rules.OPEN_STAGES, "won"]


def _month_start(d: date, back: int = 0) -> date:
    months = d.year * 12 + d.month - 1 - back
    return date(months // 12, months % 12 + 1, 1)


def _months(today: date) -> list[date]:
    return [_month_start(today, back) for back in range(11, -1, -1)]


def _funnel(conn: Connection, all_deals: list[dict], start: date) -> list[dict]:
    """A deal counts at every stage up to the furthest one it ever reached, and at Won if it was won."""
    recent = {d["id"]: d for d in all_deals if d["created_at"].date() >= start}
    reached: dict[int, set[str]] = {deal_id: {d["stage"]} for deal_id, d in recent.items()}
    for deal_id, to_stage in conn.execute(select(stage_changes.c.deal_id, stage_changes.c.to_stage)):
        if deal_id in reached:
            reached[deal_id].add(to_stage)
    totals: dict[str, dict[str, Any]] = {stage: {"stage": stage, "value": 0, "count": 0} for stage in FUNNEL_STAGES}
    for deal_id, stages in reached.items():
        furthest = max((FUNNEL_STAGES.index(s) for s in stages if s in FUNNEL_STAGES), default=-1)
        for stage in FUNNEL_STAGES[: furthest + 1]:
            totals[stage]["value"] += recent[deal_id]["value"]
            totals[stage]["count"] += 1
    return list(totals.values())


def _follow_ups(conn: Connection, today: date) -> dict:
    query = (
        timeline._activity_query()
        .where(activities.c.follow_up_date.is_not(None), activities.c.done.is_(False))
        .order_by(activities.c.follow_up_date, activities.c.id)
    )
    groups = {"overdue": [], "upcoming": []}
    for row in conn.execute(query):
        entry = timeline.activity_entry(row)
        state = rules.follow_up_state(entry["follow_up_date"], False, today)
        if state:
            groups[state].append(entry)
    return groups


def _recent_activity(conn: Connection, limit: int = 10) -> list[dict]:
    recent_activities = conn.execute(
        timeline._activity_query().order_by(activities.c.happened_at.desc(), activities.c.id.desc()).limit(limit)
    )
    recent_changes = conn.execute(
        timeline._stage_change_query()
        .order_by(stage_changes.c.changed_at.desc(), stage_changes.c.id.desc())
        .limit(limit)
    )
    entries = [timeline.activity_entry(r) for r in recent_activities]
    entries += [timeline.stage_change_entry(r) for r in recent_changes]
    return timeline.merge(entries, limit)


def build(conn: Connection) -> dict:
    today = rules.today()
    start = rules.window_start(today)
    all_deals = [dict(r._mapping) for r in conn.execute(select(deals))]
    open_deals = [d for d in all_deals if d["stage"] in rules.OPEN_STAGES]
    expected = lambda items: sum(d["value"] * d["probability"] for d in items) / 100

    this_month, last_month, next_month = _month_start(today), _month_start(today, 1), _month_start(today, -1)
    won = [d for d in all_deals if d["stage"] == "won" and d["close_date"]]
    won_now = [d for d in won if this_month <= d["close_date"] < next_month]
    won_prev = [d for d in won if last_month <= d["close_date"] < this_month]
    prev_value = sum(d["value"] for d in won_prev)
    now_value = sum(d["value"] for d in won_now)

    closed = [
        d for d in all_deals if d["stage"] in rules.CLOSED_STAGES and d["close_date"] and d["close_date"] >= start
    ]
    won_12 = sum(1 for d in closed if d["stage"] == "won")
    lost_12 = len(closed) - won_12

    months: list[dict[str, Any]] = []
    for first in _months(today):
        in_month = lambda d, first=first: (
            d["close_date"] and (d["close_date"].year, d["close_date"].month) == (first.year, first.month)
        )
        won_here = [d for d in won if in_month(d)]
        months.append(
            {
                "month": first.strftime("%Y-%m"),
                "label": month_abbr[first.month],
                "revenue": sum(d["value"] for d in won_here),
                "won_count": len(won_here),
                "lost_count": sum(1 for d in all_deals if d["stage"] == "lost" and in_month(d)),
            }
        )

    return {
        "today": today,
        "open_pipeline": {"value": sum(d["value"] for d in open_deals), "count": len(open_deals)},
        "expected_revenue": expected(open_deals),
        "won_this_month": {
            "value": now_value,
            "count": len(won_now),
            "previous_value": prev_value,
            "change_percent": round((now_value - prev_value) / prev_value * 100) if prev_value else None,
        },
        "win_rate": {
            "percent": round(won_12 / len(closed) * 100) if closed else None,
            "won": won_12,
            "lost": lost_12,
        },
        "months": months,
        "revenue_12_months": sum(m["revenue"] for m in months),
        "funnel": _funnel(conn, all_deals, start),
        "open_by_stage": [
            {
                "stage": stage,
                "value": sum(d["value"] for d in in_stage),
                "count": len(in_stage),
                "expected": expected(in_stage),
            }
            for stage in rules.OPEN_STAGES
            for in_stage in [[d for d in open_deals if d["stage"] == stage]]
        ],
        "follow_ups": _follow_ups(conn, today),
        "recent_activity": _recent_activity(conn),
    }
