from fastapi.testclient import TestClient

from backend.app.main import create_app


def test_data_survives_a_restart(db_file):
    first = TestClient(create_app(db_file))
    created = first.post("/api/organizations", json={"name": "Survivor Ltd"}).json()
    first.app.state.engine.dispose()

    second = TestClient(create_app(db_file))  # same file, new app: the equivalent of a restart
    names = [o["name"] for o in second.get("/api/organizations").json()]
    assert "Survivor Ltd" in names
    assert second.get(f"/api/organizations/{created['id']}").status_code == 200


def test_new_file_is_seeded_and_existing_file_never_is(db_file):
    first = TestClient(create_app(db_file))
    assert len(first.get("/api/organizations").json()) > 0
    for org in first.get("/api/organizations").json():
        first.delete(f"/api/organizations/{org['id']}")
    first.app.state.engine.dispose()

    second = TestClient(create_app(db_file))
    assert second.get("/api/organizations").json() == []
