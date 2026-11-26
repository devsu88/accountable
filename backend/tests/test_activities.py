import pytest


def body(**kw):
    return {"type": "call", "description": "Called", "happened_at": "2026-11-20T09:30:00", **kw}


def test_exactly_one_parent(client, make):
    deal = make.deal(make.org())
    contact = make.contact()
    assert client.post("/api/activities", json=body()).status_code == 422
    both = client.post("/api/activities", json=body(deal_id=deal["id"], contact_id=contact["id"]))
    assert both.status_code == 422
    assert client.post("/api/activities", json=body(deal_id=deal["id"])).status_code == 201
    assert client.post("/api/activities", json=body(contact_id=contact["id"])).status_code == 201


def test_unknown_parent(client):
    assert client.post("/api/activities", json=body(deal_id=99)).status_code == 422


@pytest.mark.parametrize("missing", ["type", "description", "happened_at"])
def test_required_fields(client, make, missing):
    data = body(contact_id=make.contact()["id"])
    del data[missing]
    r = client.post("/api/activities", json=data)
    assert r.status_code == 422 and r.json()["field"] == missing


def test_blank_description(client, make):
    r = client.post("/api/activities", json=body(contact_id=make.contact()["id"], description="  "))
    assert r.status_code == 422 and r.json()["field"] == "description"


def test_future_date_is_rejected_but_today_is_fine(client, make):
    contact = make.contact()
    future = client.post("/api/activities", json=body(contact_id=contact["id"], happened_at="2026-11-27T09:00:00"))
    assert future.status_code == 422 and future.json()["field"] == "happened_at"
    earlier_today = client.post(
        "/api/activities", json=body(contact_id=contact["id"], happened_at="2026-11-25T00:01:00")
    )
    assert earlier_today.status_code == 201


def test_edit_done_and_delete(client, make):
    contact = make.contact()
    a = make.activity(contact_id=contact["id"], follow_up_date="2026-11-30")
    assert a["done"] is False
    r = client.patch(f"/api/activities/{a['id']}", json={"done": True})
    assert r.status_code == 200 and r.json()["done"] is True
    r = client.patch(f"/api/activities/{a['id']}", json={"done": False, "description": "Changed", "type": "email"})
    assert r.json()["done"] is False and r.json()["description"] == "Changed" and r.json()["type"] == "email"
    assert client.patch(f"/api/activities/{a['id']}", json={"happened_at": "2027-01-01T00:00:00"}).status_code == 422
    assert client.delete(f"/api/activities/{a['id']}").status_code == 204
    assert client.delete(f"/api/activities/{a['id']}").status_code == 404
    assert client.patch("/api/activities/999", json={"done": True}).status_code == 404
