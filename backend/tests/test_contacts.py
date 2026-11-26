def test_name_and_status_rules(client):
    assert client.post("/api/contacts", json={"name": " "}).json()["field"] == "name"
    r = client.post("/api/contacts", json={"name": "Ann", "status": "vip"})
    assert r.status_code == 422 and r.json()["field"] == "status"


def test_status_defaults_to_lead_and_no_organization_is_fine(make):
    c = make.contact()
    assert c["status"] == "lead" and c["organization_id"] is None and c["organization"] is None


def test_bad_email_is_rejected(client, make):
    r = client.post("/api/contacts", json={"name": "Ann", "email": "nope"})
    assert r.status_code == 422 and r.json()["field"] == "email"
    assert make.contact("Ok", email="ok@firm.example")["email"] == "ok@firm.example"
    assert make.contact("Blank", email="")["email"] is None


def test_unknown_organization_is_a_422(client):
    r = client.post("/api/contacts", json={"name": "Ann", "organization_id": 99})
    assert r.status_code == 422 and r.json()["field"] == "organization_id"


def test_get_includes_organization_and_deals(client, make):
    org = make.org()
    c = make.contact(organization_id=org["id"])
    make.deal(org, contact_id=c["id"])
    body = client.get(f"/api/contacts/{c['id']}").json()
    assert body["organization"] == {"id": org["id"], "name": "Acme"}
    assert len(body["deals"]) == 1


def test_delete_removes_their_activities_and_unlinks_deals(client, make, count):
    org = make.org()
    c = make.contact(organization_id=org["id"])
    deal = make.deal(org, contact_id=c["id"])
    make.activity(contact_id=c["id"])
    make.activity(contact_id=c["id"], description="Another")
    make.activity(deal_id=deal["id"])

    impact = client.get(f"/api/contacts/{c['id']}/delete-impact").json()
    assert impact == {"activities": 2, "deals": 1}
    before = count("activities")
    assert client.delete(f"/api/contacts/{c['id']}").status_code == 204
    assert before - count("activities") == impact["activities"]
    kept = client.get(f"/api/deals/{deal['id']}").json()
    assert kept["contact_id"] is None and kept["contact_name"] is None
    assert len(client.get(f"/api/deals/{deal['id']}/timeline").json()) == 2  # activity + creation


def test_status_cannot_be_cleared(client, make):
    contact = make.contact()
    r = client.patch(f"/api/contacts/{contact['id']}", json={"status": None})
    assert r.status_code == 422 and r.json()["field"] == "status"
