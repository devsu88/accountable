import pytest
from fastapi.testclient import TestClient

from backend.app.main import create_app

TODAY = "2026-11-25"


@pytest.fixture(autouse=True)
def fixed_today(monkeypatch):
    monkeypatch.setenv("ACCOUNTABLE_TODAY", TODAY)
    monkeypatch.delenv("ACCOUNTABLE_TEST_MODE", raising=False)


@pytest.fixture
def db_file(tmp_path):
    return str(tmp_path / "test.db")


@pytest.fixture
def client(db_file):
    """A client on an empty, fresh database."""
    with TestClient(create_app(db_file, seed_new=False)) as c:
        yield c


@pytest.fixture
def make(client):
    """Small helpers that create records through the API and return them."""

    class Make:
        def org(self, name="Acme", **kw):
            r = client.post("/api/organizations", json={"name": name, **kw})
            assert r.status_code == 201, r.text
            return r.json()

        def contact(self, name="Ann Lee", **kw):
            r = client.post("/api/contacts", json={"name": name, **kw})
            assert r.status_code == 201, r.text
            return r.json()

        def deal(self, org, name="Deal", **kw):
            r = client.post("/api/deals", json={"name": name, "organization_id": org["id"], **kw})
            assert r.status_code == 201, r.text
            return r.json()

        def activity(self, **kw):
            body = {"type": "note", "description": "Spoke", "happened_at": "2026-11-20T10:00:00", **kw}
            r = client.post("/api/activities", json=body)
            assert r.status_code == 201, r.text
            return r.json()

    return Make()


@pytest.fixture
def count(client):
    """Number of rows in a table, read straight from the database."""
    from sqlalchemy import func, select

    from backend.app import db

    def _count(table):
        with client.app.state.engine.connect() as conn:
            return conn.execute(select(func.count()).select_from(db.metadata.tables[table])).scalar_one()

    return _count
