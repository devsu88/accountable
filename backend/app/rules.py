"""Every date rule and every list of fixed values lives here and nowhere else."""

from datetime import date, datetime, timedelta
from typing import TypedDict

from . import config


class Stage(TypedDict):
    key: str
    name: str
    probability: int  # the usual probability


STAGES: list[Stage] = [
    {"key": "new", "name": "New", "probability": 10},
    {"key": "qualified", "name": "Qualified", "probability": 25},
    {"key": "proposal", "name": "Proposal", "probability": 50},
    {"key": "negotiation", "name": "Negotiation", "probability": 75},
    {"key": "won", "name": "Won", "probability": 100},
    {"key": "lost", "name": "Lost", "probability": 0},
]
STAGE_KEYS = [s["key"] for s in STAGES]
STAGE_NAMES = {s["key"]: s["name"] for s in STAGES}
USUAL_PROBABILITY = {s["key"]: s["probability"] for s in STAGES}
OPEN_STAGES = ["new", "qualified", "proposal", "negotiation"]
CLOSED_STAGES = ["won", "lost"]

CONTACT_STATUSES = ["lead", "qualified", "customer"]
ACTIVITY_TYPES = ["note", "call", "email"]

UPCOMING_DAYS = 7


def today() -> date:
    return config.fixed_today() or date.today()


def now() -> datetime:
    """Local time. With a fixed test date, the clock time is kept but the date is the fixed one."""
    current = datetime.now()
    fixed = config.fixed_today()
    return datetime.combine(fixed, current.time()) if fixed else current


def is_open(stage: str) -> bool:
    return stage in OPEN_STAGES


def is_late(stage: str, close_date: date | None, on: date | None = None) -> bool:
    """An open deal whose close date is before today."""
    return is_open(stage) and close_date is not None and close_date < (on or today())


def follow_up_state(follow_up_date: date | None, done: bool, on: date | None = None) -> str | None:
    """'overdue', 'upcoming' (today to today + 7) or None."""
    if follow_up_date is None or done:
        return None
    on = on or today()
    if follow_up_date < on:
        return "overdue"
    if follow_up_date <= on + timedelta(days=UPCOMING_DAYS):
        return "upcoming"
    return None


def window_start(on: date | None = None) -> date:
    """First day of the 12-month window that ends with the current month."""
    on = on or today()
    months = on.year * 12 + on.month - 1 - 11
    return date(months // 12, months % 12 + 1, 1)
