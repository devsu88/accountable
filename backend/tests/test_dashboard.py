import pytest


@pytest.fixture
def known(client, make):
    """A small dataset with today fixed at 2026-11-25."""
    org = make.org("Acme")
    d = {}
    d["d1"] = make.deal(org, "d1", stage="new", value=10000)
    d["d2"] = make.deal(org, "d2", stage="proposal", value=20000)
    d["d3"] = make.deal(org, "d3", stage="negotiation", value=30000)
    for name, value, close in [
        ("w1", 8000, "2026-11-03"),
        ("w2", 5000, "2026-11-20"),
        ("w3", 7000, "2026-10-15"),
        ("w4", 4000, "2025-12-10"),
        ("w5", 99999, "2025-11-30"),
    ]:
        d[name] = make.deal(org, name, stage="won", value=value, close_date=close)
    d["l1"] = make.deal(org, "l1", stage="lost", value=3000, close_date="2026-11-02")
    d["l2"] = make.deal(org, "l2", stage="new", value=6000)
    client.patch(f"/api/deals/{d['l2']['id']}", json={"stage": "proposal"})
    client.patch(f"/api/deals/{d['l2']['id']}", json={"stage": "lost"})  # close date: today
    return d


def dashboard(client):
    r = client.get("/api/dashboard")
    assert r.status_code == 200
    return r.json()


def test_the_four_figures(client, known):
    body = dashboard(client)
    assert body["today"] == "2026-11-25"
    assert body["open_pipeline"] == {"value": 60000, "count": 3}
    assert body["expected_revenue"] == 1000 + 10000 + 22500
    won = body["won_this_month"]
    assert (won["value"], won["count"], won["previous_value"], won["change_percent"]) == (13000, 2, 7000, 86)
    assert body["win_rate"] == {"percent": 67, "won": 4, "lost": 2}  # w5 closed before the window


def test_months_run_dec_2025_to_nov_2026_with_zero_months(client, known):
    months = dashboard(client)["months"]
    assert months[0]["month"] == "2025-12" and months[-1]["month"] == "2026-11"
    assert [m["label"] for m in months] == [
        "Dec",
        "Jan",
        "Feb",
        "Mar",
        "Apr",
        "May",
        "Jun",
        "Jul",
        "Aug",
        "Sep",
        "Oct",
        "Nov",
    ]
    by_month = {m["month"]: m for m in months}
    assert by_month["2025-12"]["revenue"] == 4000 and by_month["2025-12"]["won_count"] == 1
    assert by_month["2026-01"]["revenue"] == 0 and by_month["2026-01"]["won_count"] == 0
    assert by_month["2026-10"]["revenue"] == 7000
    assert (by_month["2026-11"]["revenue"], by_month["2026-11"]["won_count"], by_month["2026-11"]["lost_count"]) == (
        13000,
        2,
        2,
    )
    assert sum(m["revenue"] for m in months) == 24000  # w5 is outside the window


def test_funnel_counts_from_history_including_a_lost_deal_that_reached_proposal(client, known):
    funnel = {f["stage"]: (f["value"], f["count"]) for f in dashboard(client)["funnel"]}
    assert list(funnel) == ["new", "qualified", "proposal", "negotiation", "won"]
    assert funnel["new"] == (189999, 9)
    assert funnel["qualified"] == (179999, 8)  # everything except d1, which never moved on
    assert funnel["proposal"] == (179999, 8)  # l2 reached it before it was lost
    assert funnel["negotiation"] == (153999, 6)  # d2 and l2 stopped at proposal; l1 never reached any stage
    assert funnel["won"] == (123999, 5)


def test_open_value_by_stage(client, known):
    rows = {r["stage"]: r for r in dashboard(client)["open_by_stage"]}
    assert list(rows) == ["new", "qualified", "proposal", "negotiation"]
    assert (rows["new"]["value"], rows["new"]["count"], rows["new"]["expected"]) == (10000, 1, 1000)
    assert (rows["qualified"]["value"], rows["qualified"]["count"]) == (0, 0)
    assert rows["proposal"]["expected"] == 10000 and rows["negotiation"]["expected"] == 22500


def test_follow_ups_split_into_overdue_and_upcoming(client, known, make):
    deal = known["d2"]
    for description, due, done in [
        ("late", "2026-11-24", False),
        ("today", "2026-11-25", False),
        ("in a week", "2026-12-02", False),
        ("too far", "2026-12-03", False),
        ("ticked off", "2026-11-20", True),
        ("early done", "2026-11-26", True),
    ]:
        make.activity(deal_id=deal["id"], description=description, follow_up_date=due, done=done)
    follow_ups = dashboard(client)["follow_ups"]
    assert [f["description"] for f in follow_ups["overdue"]] == ["late"]
    assert [f["description"] for f in follow_ups["upcoming"]] == ["today", "in a week"]
    assert follow_ups["overdue"][0]["deal_name"] == "d2"


def test_recent_activity_holds_ten_newest_mixing_both_kinds(client, make):
    deal = make.deal(make.org(), "Only", stage="new")
    for day in range(1, 13):
        make.activity(deal_id=deal["id"], description=f"A{day}", happened_at=f"2026-11-{day:02d}T09:00:00")
    recent = dashboard(client)["recent_activity"]
    assert len(recent) == 10
    assert recent[0]["kind"] == "stage_change"  # created just now
    assert [e["description"] for e in recent[1:]] == [f"A{day}" for day in range(12, 3, -1)]
    assert [e["at"] for e in recent] == sorted((e["at"] for e in recent), reverse=True)


def test_empty_database(client):
    body = dashboard(client)
    assert body["open_pipeline"] == {"value": 0, "count": 0}
    assert body["win_rate"]["percent"] is None
    assert len(body["months"]) == 12 and body["recent_activity"] == []


def test_won_this_month_ignores_a_close_date_in_a_later_month(client, make):
    org = make.org("Acme")
    make.deal(org, "now", stage="won", value=1000, close_date="2026-11-10")
    make.deal(org, "later", stage="won", value=5000, close_date="2027-03-01")
    won = dashboard(client)["won_this_month"]
    assert (won["value"], won["count"]) == (1000, 1)
