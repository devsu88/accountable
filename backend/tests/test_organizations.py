def test_name_is_required(client):
    r = client.post("/api/organizations", json={"name": "   "})
    assert r.status_code == 422
    assert r.json()["field"] == "name"
    r = client.post("/api/organizations", json={})
    assert r.status_code == 422 and r.json() == {"field": "name", "message": "Enter a name"}


def test_website_gets_a_scheme(client, make):
    assert make.org(website="acme.example")["website"] == "https://acme.example"
    assert make.org("B", website="http://b.example")["website"] == "http://b.example"


def test_list_has_counts_and_open_value(client, make):
    org = make.org()
    make.contact(organization_id=org["id"])
    make.contact("Bo", organization_id=org["id"])
    make.deal(org, "Open", stage="proposal", value=1000)
    make.deal(org, "Won", stage="won", value=5000)
    make.org("Empty")
    rows = {o["name"]: o for o in client.get("/api/organizations").json()}
    assert rows["Acme"]["contact_count"] == 2
    assert rows["Acme"]["open_deal_count"] == 1
    assert rows["Acme"]["open_value"] == 1000
    assert rows["Empty"]["contact_count"] == 0 and rows["Empty"]["open_value"] == 0


def test_get_includes_contacts_and_deals(client, make):
    org = make.org()
    make.contact(organization_id=org["id"])
    make.deal(org)
    body = client.get(f"/api/organizations/{org['id']}").json()
    assert len(body["contacts"]) == 1 and len(body["deals"]) == 1


def test_patch_and_unknown_id(client, make):
    org = make.org()
    r = client.patch(f"/api/organizations/{org['id']}", json={"industry": "Retail"})
    assert r.status_code == 200 and r.json()["industry"] == "Retail" and r.json()["name"] == "Acme"
    assert client.patch("/api/organizations/999", json={"name": "x"}).status_code == 404
    assert client.get("/api/organizations/999").status_code == 404
    assert "message" in client.get("/api/organizations/999").json()
    assert client.patch(f"/api/organizations/{org['id']}", json={"name": ""}).status_code == 422


def test_delete_cascades_and_keeps_contacts(client, make, count):
    org = make.org()
    other = make.org("Other")
    contact = make.contact(organization_id=org["id"])
    deal = make.deal(org, stage="negotiation")
    make.deal(other, "Keep")
    make.activity(deal_id=deal["id"])
    make.activity(contact_id=contact["id"])

    impact = client.get(f"/api/organizations/{org['id']}/delete-impact").json()
    before = {t: count(t) for t in ("deals", "activities", "stage_changes", "contacts")}
    assert client.delete(f"/api/organizations/{org['id']}").status_code == 204
    after = {t: count(t) for t in before}

    assert impact == {"deals": 1, "activities": 1, "stage_changes": 1, "contacts": 1}
    assert before["deals"] - after["deals"] == impact["deals"]
    assert before["activities"] - after["activities"] == impact["activities"]
    assert before["stage_changes"] - after["stage_changes"] == impact["stage_changes"]
    assert after["contacts"] == before["contacts"]  # kept
    kept = client.get(f"/api/contacts/{contact['id']}").json()
    assert kept["organization_id"] is None and kept["organization"] is None
    assert client.get(f"/api/organizations/{org['id']}").status_code == 404
