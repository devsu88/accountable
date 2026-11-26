import pytest


def test_validation(client, make):
    org = make.org()
    post = lambda **kw: client.post("/api/deals", json={"name": "D", "organization_id": org["id"], **kw})  # noqa: E731
    r = client.post("/api/deals", json={"name": "D"})
    assert r.status_code == 422 and r.json() == {"field": "organization_id", "message": "Choose an organization"}
    assert post(value=-1).json()["field"] == "value"
    assert post(probability=101).json()["field"] == "probability"
    assert post(probability=-1).json()["field"] == "probability"
    assert post(contact_id=99).json()["field"] == "contact_id"
    assert client.post("/api/deals", json={"name": "D", "organization_id": 99}).status_code == 422
    assert post(value=0, probability=0).status_code == 201


def test_new_deal_takes_usual_probability_and_writes_creation_history(client, make):
    deal = make.deal(make.org(), stage="proposal", value=1000)
    assert deal["probability"] == 50 and deal["expected_revenue"] == 500
    history = client.get(f"/api/deals/{deal['id']}/timeline").json()
    assert [(e["from_stage"], e["to_stage"]) for e in history] == [(None, "proposal")]
    assert make.deal(make.org("B"), stage="new")["probability"] == 10
    assert make.deal(make.org("C"), stage="new", probability=33)["probability"] == 33


def test_created_at_won_gets_todays_close_date(make):
    org = make.org()
    assert make.deal(org, stage="won")["close_date"] == "2026-11-25"
    assert make.deal(org, stage="lost", close_date="2026-11-01")["close_date"] == "2026-11-01"
    assert make.deal(org, stage="new")["close_date"] is None


def test_stage_patch_sets_usual_probability(client, make):
    deal = make.deal(make.org(), stage="new", probability=40)
    r = client.patch(f"/api/deals/{deal['id']}", json={"stage": "negotiation"}).json()
    assert r["stage"] == "negotiation" and r["probability"] == 75


def test_stage_patch_keeps_typed_probability_and_close_date(client, make):
    deal = make.deal(make.org())
    r = client.patch(f"/api/deals/{deal['id']}", json={"stage": "won", "probability": 90, "close_date": "2026-11-10"}).json()
    assert r["probability"] == 90 and r["close_date"] == "2026-11-10"


@pytest.mark.parametrize("stage", ["won", "lost"])
def test_stage_patch_into_closed_sets_close_date_to_today(client, make, stage):
    deal = make.deal(make.org(), close_date="2026-12-31")
    r = client.patch(f"/api/deals/{deal['id']}", json={"stage": stage}).json()
    assert r["close_date"] == "2026-11-25"
    assert r["probability"] == (100 if stage == "won" else 0)


def test_out_of_won_keeps_close_date_and_becomes_late(client, make):
    deal = make.deal(make.org(), stage="won", close_date="2026-10-01")
    r = client.patch(f"/api/deals/{deal['id']}", json={"stage": "proposal"}).json()
    assert r["close_date"] == "2026-10-01" and r["probability"] == 50


def test_stage_patch_writes_exactly_one_history_row(client, make, count):
    deal = make.deal(make.org())
    assert count("stage_changes") == 1
    client.patch(f"/api/deals/{deal['id']}", json={"stage": "qualified"})
    assert count("stage_changes") == 2
    client.patch(f"/api/deals/{deal['id']}", json={"stage": "qualified"})  # not a change
    assert count("stage_changes") == 2


def test_patch_without_stage_change_keeps_hand_set_probability(client, make, count):
    deal = make.deal(make.org(), stage="qualified")
    client.patch(f"/api/deals/{deal['id']}", json={"probability": 60})
    r = client.patch(f"/api/deals/{deal['id']}", json={"name": "Renamed", "value": 5, "stage": "qualified"}).json()
    assert r["probability"] == 60 and r["name"] == "Renamed" and r["value"] == 5
    assert count("stage_changes") == 1


def test_patch_can_clear_contact_and_rejects_nulls(client, make):
    org = make.org()
    deal = make.deal(org, contact_id=make.contact()["id"])
    assert client.patch(f"/api/deals/{deal['id']}", json={"contact_id": None}).json()["contact_id"] is None
    assert client.patch(f"/api/deals/{deal['id']}", json={"organization_id": None}).status_code == 422
    assert client.patch("/api/deals/999", json={"name": "x"}).status_code == 404


def test_delete_removes_activities_and_history(client, make, count):
    org = make.org()
    deal = make.deal(org)
    make.activity(deal_id=deal["id"])
    impact = client.get(f"/api/deals/{deal['id']}/delete-impact").json()
    assert impact == {"activities": 1, "stage_changes": 1}
    assert client.delete(f"/api/deals/{deal['id']}").status_code == 204
    assert count("activities") == 0 and count("stage_changes") == 0
    assert client.get(f"/api/deals/{deal['id']}").status_code == 404


def test_a_value_too_big_for_the_database_is_a_422_not_a_crash(client, make):
    org = make.org()
    r = client.post("/api/deals", json={"name": "D", "organization_id": org["id"], "value": 10**20})
    assert r.status_code == 422 and r.json()["field"] == "value"
    deal = make.deal(org)
    r = client.patch(f"/api/deals/{deal['id']}", json={"value": 10**20})
    assert r.status_code == 422 and r.json()["field"] == "value"
