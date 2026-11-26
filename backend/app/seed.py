"""Sample data: fictional, repeatable, and dated relative to today.

Run `npm run seed` (or `python -m backend.app.seed`) to wipe the database and refill it.
Each deal's stage history is generated first, and its current stage comes from that history.
"""

import random
import re
from datetime import date, datetime, time, timedelta
from pathlib import Path
from typing import Any

from sqlalchemy import Engine, func, insert, select

from . import config, db, rules

ORGANIZATIONS = [
    ("Northwind Fabrication", "Manufacturing"),
    ("Ironbridge Components", "Manufacturing"),
    ("Halden Plastics", "Manufacturing"),
    ("Meridian Freight", "Logistics"),
    ("Bluewater Logistics", "Logistics"),
    ("Cartwheel Distribution", "Logistics"),
    ("Larkspur Clinics", "Healthcare"),
    ("Evergreen Care Group", "Healthcare"),
    ("Summit Dental Partners", "Healthcare"),
    ("Fernhill Market", "Retail"),
    ("Copperleaf Home Goods", "Retail"),
    ("Tidewater Outfitters", "Retail"),
    ("Granite Ridge Advisors", "Finance"),
    ("Oakmont Credit Union", "Finance"),
    ("Harbor Lane Insurance", "Finance"),
    ("Willow Creek Academy", "Education"),
    ("Brightpath Learning", "Education"),
    ("Ashford Technical College", "Education"),
    ("The Alder Hotel Group", "Hospitality"),
    ("Saltmarsh Catering", "Hospitality"),
    ("Juniper Table Restaurants", "Hospitality"),
    ("Stonecrest Builders", "Construction"),
    ("Redfern Civil Works", "Construction"),
    ("Pinegate Developments", "Construction"),
    ("Clearspan Roofing", "Construction"),
]
NOTES = [
    "Buys through a yearly budget cycle.",
    "Two sites, one shared back office.",
    "Growing quickly and short on admin time.",
    "Prefers email over phone.",
    "Referred by an existing customer.",
    "Replacing a system that is ten years old.",
    "Decisions are made by a small committee.",
    None,
]
FIRST = [
    "Alex",
    "Priya",
    "Marcus",
    "Elena",
    "Tom",
    "Grace",
    "Daniel",
    "Sofia",
    "Omar",
    "Hannah",
    "Luis",
    "Mei",
    "Callum",
    "Nadia",
    "Victor",
    "Aisha",
    "Ben",
    "Rosa",
    "Kofi",
    "Ingrid",
    "Jamal",
    "Clara",
    "Hugo",
    "Leila",
    "Sean",
    "Tara",
    "Felix",
    "Maya",
    "Ravi",
    "Julia",
]
LAST = [
    "Brennan",
    "Shah",
    "Okafor",
    "Lindqvist",
    "Hartley",
    "Moreno",
    "Chen",
    "Petrov",
    "Nguyen",
    "Walsh",
    "Castillo",
    "Abbott",
    "Fischer",
    "Rahman",
    "Dubois",
    "Kowalski",
    "Mensah",
    "Ferreira",
    "Sato",
    "Doyle",
]
TITLES = [
    "Operations Manager",
    "Finance Director",
    "Office Manager",
    "Head of IT",
    "Managing Director",
    "Procurement Lead",
    "Practice Manager",
    "Owner",
    "General Manager",
    "Project Manager",
]
DEAL_NAMES = [
    "booking system rollout",
    "annual support plan",
    "fleet tracking pilot",
    "invoicing upgrade",
    "stock management setup",
    "customer portal",
    "reporting dashboard",
    "staff scheduling tool",
    "payments integration",
    "training programme",
    "site analytics",
    "managed hosting",
    "data migration",
    "mobile ordering",
    "compliance audit tool",
]
NOTE_TEXT = [
    "Reviewed requirements with the team",
    "Budget confirmed for this quarter",
    "Waiting on legal review of the contract",
    "Decision maker is the operations director",
    "Noted concern about onboarding time",
    "Agreed a pilot with two sites first",
]
CALL_TEXT = [
    "Intro call, discussed current setup",
    "Walked through pricing options",
    "Checked in on the proposal",
    "Called to confirm the demo time",
    "Talked through security questions",
    "Spoke with finance about payment terms",
]
EMAIL_TEXT = [
    "Sent revised proposal with 3-year pricing",
    "Sent case study and references",
    "Shared the implementation timeline",
    "Sent contract for signature",
    "Followed up on the open questions",
    "Sent meeting notes and next steps",
]
TEXT_BY_TYPE = {"note": NOTE_TEXT, "call": CALL_TEXT, "email": EMAIL_TEXT}

WON_MONTHS_BACK = [0, 0, 0, 1, 2, 3, 4, 5, 6, 8, 9, 11]
LOST_MONTHS_BACK = [0, 2, 4, 6, 9, 11]
OPEN_COUNTS = {"new": 6, "qualified": 6, "proposal": 5, "negotiation": 5}
LATE_PER_STAGE = {"new": 1, "qualified": 1, "proposal": 1, "negotiation": 1}  # 4 late deals


def _slug(name: str) -> str:
    return re.sub(r"[^a-z0-9]+", "-", name.lower()).strip("-").removeprefix("the-")


def _at(day: date, hour: int, now: datetime) -> datetime:
    return min(datetime.combine(day, time(hour, 15)), now)


def _month_back(today: date, back: int) -> tuple[date, date]:
    """First day, and last usable day (never after today), of the month `back` months ago."""
    months = today.year * 12 + today.month - 1 - back
    first = date(months // 12, months % 12 + 1, 1)
    nxt = date((months + 1) // 12, (months + 1) % 12 + 1, 1)
    return first, min(nxt - timedelta(days=1), today)


def _value(rng: random.Random) -> int:
    return rng.randrange(10, 501) * 500  # $5,000 to $250,000


def _path(rng: random.Random, final: str, furthest_open: str | None) -> list[str]:
    """The stages a deal went through, in order. Some deals skip stages or start further along."""
    top = rules.OPEN_STAGES.index(furthest_open) if furthest_open else len(rules.OPEN_STAGES) - 1
    if final in rules.OPEN_STAGES:
        top = rules.OPEN_STAGES.index(final)
    steps = [rules.OPEN_STAGES[i] for i in range(top + 1)]
    if len(steps) > 1 and rng.random() < 0.3:
        steps = steps[rng.randrange(1, len(steps)) :]  # created further along
    middle = [s for s in steps[1:-1] if rng.random() < 0.8]  # some deals skip stages on the way
    kept = [steps[0], *middle, *steps[-1:]] if len(steps) > 1 else steps
    return kept + ([final] if final in rules.CLOSED_STAGES else [])


def _build_deals(rng, today, now, orgs, contacts_by_org):
    start = rules.window_start(today)
    specs = []  # (final stage, close date or None, furthest open stage for lost deals)
    for stage, n in OPEN_COUNTS.items():
        for i in range(n):
            late = i < LATE_PER_STAGE[stage]
            close = today - timedelta(days=rng.randint(3, 30)) if late else today + timedelta(days=rng.randint(3, 95))
            specs.append((stage, close, None))
    for back in WON_MONTHS_BACK:
        first, last = _month_back(today, back)
        specs.append(("won", first + timedelta(days=rng.randint(0, (last - first).days)), None))
    for back in LOST_MONTHS_BACK:
        first, last = _month_back(today, back)
        specs.append(
            ("lost", first + timedelta(days=rng.randint(0, (last - first).days)), rng.choice(rules.OPEN_STAGES))
        )
    rng.shuffle(specs)

    deals, changes = [], []
    for deal_id, (final, close, furthest) in enumerate(specs, start=1):
        org = rng.choice(orgs)
        choices = contacts_by_org.get(org["id"], [])
        contact_id = rng.choice(choices) if choices and rng.random() < 0.85 else None
        path = _path(rng, final, furthest)
        closing = final in rules.CLOSED_STAGES
        end_day = close if closing else today
        created_day = max(start, end_day - timedelta(days=rng.randint(12, 70 if closing else 60)))
        created_day = min(created_day, end_day)
        span = (end_day - created_day).days
        for i, stage in enumerate(path):
            day = created_day if i == 0 else created_day + timedelta(days=round(span * i / (len(path) - 1)))
            if closing and i == len(path) - 1:
                day = close
            changes.append(
                {
                    "deal_id": deal_id,
                    "from_stage": path[i - 1] if i else None,
                    "to_stage": stage,
                    "changed_at": _at(day, 9 + (i * 3) % 8, now),
                }
            )
        deals.append(
            {
                "id": deal_id,
                "name": f"{org['name'].removeprefix('The ').split()[0]} {rng.choice(DEAL_NAMES)}",
                "organization_id": org["id"],
                "contact_id": contact_id,
                "stage": final,
                "value": _value(rng),
                "probability": rules.USUAL_PROBABILITY[final],
                "close_date": close,
                "created_at": _at(created_day, 9, now),
            }
        )
    next_position: dict[str, int] = {}
    for deal in deals:
        deal["position"] = next_position.get(deal["stage"], 0)
        next_position[deal["stage"]] = deal["position"] + 1
    return deals, changes


def _build_activities(rng, today, now, contacts, deals):
    follow_dates = (
        [today - timedelta(days=d) for d in (1, 2, 3, 5, 8, 12)]  # overdue
        + [today + timedelta(days=d) for d in (0, 1, 2, 4, 6, 7)]  # next 7 days
        + [today + timedelta(days=d) for d in (10, 18, 30)]  # later
        + [today + timedelta(days=rng.randint(-25, 3)) for _ in range(10)]  # done
    )
    done_from = len(follow_dates) - 10
    open_deals = [d for d in deals if d["stage"] in rules.OPEN_STAGES]
    rows = []
    for i in range(112):
        kind = rng.choice(rules.ACTIVITY_TYPES)
        on_deal = rng.random() < 0.58
        parent = rng.choice(open_deals if rng.random() < 0.7 else deals) if on_deal else rng.choice(contacts)
        follow = follow_dates[i] if i < len(follow_dates) else None
        if follow:
            happened = datetime.combine(follow - timedelta(days=rng.randint(1, 9)), time(rng.randint(9, 16), 30))
        else:
            happened = datetime.combine(today - timedelta(days=rng.randint(0, 100)), time(rng.randint(9, 16), 30))
        if on_deal:
            happened = max(happened, parent["created_at"])
        rows.append(
            {
                "id": i + 1,
                "type": kind,
                "contact_id": None if on_deal else parent["id"],
                "deal_id": parent["id"] if on_deal else None,
                "description": rng.choice(TEXT_BY_TYPE[kind]),
                "happened_at": min(happened, now),
                "follow_up_date": follow,
                "done": bool(follow) and i >= done_from,
                "created_at": min(happened, now),
            }
        )
    return rows


def seed(engine: Engine) -> None:
    """Fill empty tables with the sample data."""
    rng = random.Random(42)
    today, now = rules.today(), rules.now()

    orgs: list[dict[str, Any]] = [
        {
            "id": i,
            "name": name,
            "website": f"https://{_slug(name)}.example",
            "industry": industry,
            "notes": rng.choice(NOTES),
            "created_at": datetime.combine(today - timedelta(days=rng.randint(60, 400)), time(9, 0)),
        }
        for i, (name, industry) in enumerate(ORGANIZATIONS, start=1)
    ]

    names = [(f, l) for f in FIRST for l in LAST]
    rng.shuffle(names)
    statuses = ["lead"] * 25 + ["qualified"] * 15 + ["customer"] * 20
    rng.shuffle(statuses)
    without_org = [i for i, s in enumerate(statuses) if s == "lead"][:5]  # a few leads have no organization yet
    contacts, contacts_by_org = [], {}
    for i, status in enumerate(statuses):
        first, last = names[i]
        org = None if i in without_org else rng.choice(orgs)
        domain = _slug(org["name"]) if org else "inbox"
        contacts.append(
            {
                "id": i + 1,
                "name": f"{first} {last}",
                "email": f"{first}.{last}@{domain}.example".lower(),
                "phone": f"+1 555 01{rng.randint(0, 99):02d} {rng.randint(1000, 9999)}",
                "job_title": rng.choice(TITLES),
                "organization_id": org["id"] if org else None,
                "status": status,
                "created_at": datetime.combine(today - timedelta(days=rng.randint(10, 380)), time(10, 0)),
            }
        )
        if org:
            contacts_by_org.setdefault(org["id"], []).append(i + 1)

    deals, changes = _build_deals(rng, today, now, orgs, contacts_by_org)
    activities = _build_activities(rng, today, now, contacts, deals)

    with engine.begin() as conn:
        for table, rows in (
            (db.organizations, orgs),
            (db.contacts, contacts),
            (db.deals, deals),
            (db.stage_changes, changes),
            (db.activities, activities),
        ):
            conn.execute(insert(table), rows)


def reset_and_seed(engine: Engine) -> None:
    db.reset_schema(engine)
    seed(engine)


def main() -> None:
    path = config.db_path()
    Path(path).parent.mkdir(parents=True, exist_ok=True)
    engine = db.make_engine(path)
    reset_and_seed(engine)
    with engine.connect() as conn:
        counts = {
            table.name: conn.execute(select(func.count()).select_from(table)).scalar_one()
            for table in db.metadata.sorted_tables
        }
    print(f"Reset {path} with sample data: " + ", ".join(f"{n} {name.replace('_', ' ')}" for name, n in counts.items()))


if __name__ == "__main__":
    main()
