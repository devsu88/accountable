import time

from fastapi.testclient import TestClient
from sqlalchemy import insert

from backend.app import db, rules
from backend.app.main import create_app


def test_meta_has_stages_with_usual_probabilities(client):
    body = client.get("/api/meta").json()
    assert [(s["key"], s["name"], s["probability"]) for s in body["stages"]] == [
        ("new", "New", 10),
        ("qualified", "Qualified", 25),
        ("proposal", "Proposal", 50),
        ("negotiation", "Negotiation", 75),
        ("won", "Won", 100),
        ("lost", "Lost", 0),
    ]
    assert body["contact_statuses"] == ["lead", "qualified", "customer"]
    assert body["activity_types"] == ["note", "call", "email"]
    assert body["today"] == "2026-11-25"


def test_reset_route_is_missing_unless_test_mode_is_on(client, db_file, monkeypatch):
    assert client.post("/api/test/reset").status_code == 404
    monkeypatch.setenv("ACCOUNTABLE_TEST_MODE", "1")
    with TestClient(create_app(db_file, seed_new=False)) as on:
        assert on.get("/api/organizations").json() == []
        assert on.post("/api/test/reset").status_code == 200
        assert len(on.get("/api/organizations").json()) > 0


def test_lists_and_dashboard_answer_within_a_second_with_3000_deals(client):
    now = rules.now()
    with client.app.state.engine.begin() as conn:
        conn.execute(
            insert(db.organizations), [{"id": i, "name": f"Org {i}", "created_at": now} for i in range(1, 201)]
        )
        conn.execute(
            insert(db.contacts),
            [
                {"id": i, "name": f"Contact {i}", "organization_id": i % 200 + 1, "status": "lead", "created_at": now}
                for i in range(1, 1001)
            ],
        )
        stages = rules.STAGE_KEYS
        conn.execute(
            insert(db.deals),
            [
                {
                    "id": i,
                    "name": f"Deal {i}",
                    "organization_id": i % 200 + 1,
                    "contact_id": i % 1000 + 1,
                    "stage": stages[i % 6],
                    "value": 1000 + i,
                    "probability": 50,
                    "position": i // 6,
                    "close_date": rules.today(),
                    "created_at": now,
                }
                for i in range(1, 3001)
            ],
        )
        conn.execute(
            insert(db.stage_changes),
            [{"deal_id": i, "from_stage": None, "to_stage": stages[i % 6], "changed_at": now} for i in range(1, 3001)],
        )
        conn.execute(
            insert(db.activities),
            [
                {
                    "id": i,
                    "type": "note",
                    "deal_id": i,
                    "description": "x",
                    "happened_at": now,
                    "follow_up_date": rules.today(),
                    "done": False,
                    "created_at": now,
                }
                for i in range(1, 3001)
            ],
        )
    for path in ("/api/organizations", "/api/contacts", "/api/deals", "/api/dashboard"):
        started = time.perf_counter()
        assert client.get(path).status_code == 200
        assert time.perf_counter() - started < 1, path
