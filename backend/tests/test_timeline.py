def test_deal_timeline_merges_newest_first(client, make):
    deal = make.deal(make.org(), stage="new")
    make.activity(deal_id=deal["id"], description="First", happened_at="2026-11-10T09:00:00")
    client.patch(f"/api/deals/{deal['id']}", json={"stage": "qualified"})  # now: newest
    make.activity(deal_id=deal["id"], description="Later", happened_at="2026-11-20T09:00:00")
    entries = client.get(f"/api/deals/{deal['id']}/timeline").json()
    kinds = [(e["kind"], e.get("description") or e["to_stage"]) for e in entries]
    # both stage changes happen "now", which is after the two dated activities
    assert kinds == [
        ("stage_change", "qualified"),
        ("stage_change", "new"),
        ("activity", "Later"),
        ("activity", "First"),
    ]
    assert [e["at"] for e in entries] == sorted((e["at"] for e in entries), reverse=True)


def test_contact_timeline_includes_main_contact_deals_only(client, make):
    org = make.org("Acme")
    ann, bob = make.contact("Ann"), make.contact("Bob")
    ann_deal = make.deal(org, "Ann deal", contact_id=ann["id"])
    bob_deal = make.deal(org, "Bob deal", contact_id=bob["id"])
    make.activity(contact_id=ann["id"], description="Own", happened_at="2026-11-01T09:00:00")
    make.activity(deal_id=ann_deal["id"], description="On her deal", happened_at="2026-11-02T09:00:00")
    make.activity(deal_id=bob_deal["id"], description="On his deal", happened_at="2026-11-03T09:00:00")
    client.patch(f"/api/deals/{ann_deal['id']}", json={"stage": "proposal"})

    entries = client.get(f"/api/contacts/{ann['id']}/timeline").json()
    descriptions = [e.get("description") for e in entries if e["kind"] == "activity"]
    assert sorted(descriptions) == ["On her deal", "Own"]
    assert "On his deal" not in descriptions
    stage_changes = [e for e in entries if e["kind"] == "stage_change"]
    assert len(stage_changes) == 2 and {e["deal_name"] for e in stage_changes} == {"Ann deal"}
    on_deal = next(e for e in entries if e.get("description") == "On her deal")
    assert on_deal["deal_name"] == "Ann deal"
    assert client.get("/api/contacts/99/timeline").status_code == 404
    assert client.get("/api/deals/99/timeline").status_code == 404
