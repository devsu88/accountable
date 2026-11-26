from collections import Counter

from fastapi.testclient import TestClient
from sqlalchemy import func, select

from backend.app import db, rules, seed
from backend.app.main import create_app


def seeded(db_file):
    return TestClient(create_app(db_file))  # a new file is seeded on first start


def rows(client, table):
    with client.app.state.engine.connect() as conn:
        return [dict(r._mapping) for r in conn.execute(select(db.metadata.tables[table]))]


def test_counts_and_mix(db_file):
    client = seeded(db_file)
    orgs, contacts, deals, activities = (rows(client, t) for t in ("organizations", "contacts", "deals", "activities"))
    assert 22 <= len(orgs) <= 28 and 55 <= len(contacts) <= 65 and 36 <= len(deals) <= 44 and len(activities) >= 100
    assert {d["stage"] for d in deals} == set(rules.STAGE_KEYS)
    assert {c["status"] for c in contacts} == set(rules.CONTACT_STATUSES)
    assert 3 <= sum(1 for c in contacts if c["organization_id"] is None) <= 8
    assert all(5000 <= d["value"] <= 250000 for d in deals)
    late = [d for d in deals if rules.is_late(d["stage"], d["close_date"])]
    assert 4 <= len(late) <= 5
    assert Counter(d["stage"] for d in deals)["won"] > Counter(d["stage"] for d in deals)["lost"]
    assert len({o["industry"] for o in orgs}) >= 8


def test_follow_ups_and_dashboard_figures_are_non_zero(db_file):
    client = seeded(db_file)
    body = client.get("/api/dashboard").json()
    assert len(body["follow_ups"]["overdue"]) >= 5 and len(body["follow_ups"]["upcoming"]) >= 5
    assert body["open_pipeline"]["count"] > 0 and body["expected_revenue"] > 0
    assert body["won_this_month"]["value"] > 0 and body["win_rate"]["percent"]
    assert all(f["count"] > 0 and f["value"] > 0 for f in body["funnel"])
    assert sum(1 for m in body["months"] if m["revenue"] > 0) >= 8
    assert len(body["recent_activity"]) == 10
    done = [a for a in rows(client, "activities") if a["done"]]
    assert done and all(a["follow_up_date"] for a in done)


def test_every_deals_history_ends_at_its_current_stage(db_file):
    client = seeded(db_file)
    last = {}
    for change in sorted(rows(client, "stage_changes"), key=lambda c: (c["changed_at"], c["id"])):
        last[change["deal_id"]] = change["to_stage"]
    for deal in rows(client, "deals"):
        assert last[deal["id"]] == deal["stage"], deal["name"]


def test_positions_are_gap_free(db_file):
    client = seeded(db_file)
    by_stage = {}
    for deal in rows(client, "deals"):
        by_stage.setdefault(deal["stage"], []).append(deal["position"])
    assert all(sorted(p) == list(range(len(p))) for p in by_stage.values())


def test_same_today_gives_same_data(tmp_path):
    def snapshot(name):
        client = seeded(str(tmp_path / name))
        skip = {"created_at", "changed_at", "happened_at"}
        return {
            t: [{k: v for k, v in r.items() if k not in skip} for r in rows(client, t)]
            for t in ("organizations", "contacts", "deals", "activities", "stage_changes")
        }

    assert snapshot("a.db") == snapshot("b.db")


def test_emails_and_websites_use_example(db_file):
    client = seeded(db_file)
    assert all(c["email"].endswith(".example") for c in rows(client, "contacts"))
    assert all(o["website"].endswith(".example") for o in rows(client, "organizations"))


def test_reset_brings_the_sample_data_back(db_file, count=None):
    client = seeded(db_file)
    engine = client.app.state.engine
    total = lambda t: len(rows(client, t))  # noqa: E731
    before = {t: total(t) for t in ("organizations", "contacts", "deals", "activities", "stage_changes")}
    client.delete("/api/organizations/1")
    client.post("/api/organizations", json={"name": "Mine"})
    assert total("organizations") == before["organizations"]
    seed.reset_and_seed(engine)
    assert {t: total(t) for t in before} == before
    assert "Mine" not in [o["name"] for o in rows(client, "organizations")]
    with engine.connect() as conn:
        assert conn.execute(select(func.count()).select_from(db.deals)).scalar_one() == before["deals"]
