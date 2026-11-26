def column(client, stage):
    deals = [d for d in client.get("/api/deals").json() if d["stage"] == stage]
    assert [d["position"] for d in deals] == list(range(len(deals))), "positions must be 0..n-1"
    return [d["name"] for d in deals]


def move(client, deal, stage, index):
    r = client.post(f"/api/deals/{deal['id']}/move", json={"stage": stage, "index": index})
    assert r.status_code == 200, r.text
    return r.json()


def setup(make):
    org = make.org()
    # each new deal goes to the top, so create in reverse to get A, B, C, D
    d = {n: make.deal(org, n, stage="qualified") for n in "DCBA"}
    return org, d


def test_new_deal_goes_to_top(client, make):
    org, _ = setup(make)
    assert column(client, "qualified") == ["A", "B", "C", "D"]
    make.deal(org, "Z", stage="qualified")
    assert column(client, "qualified") == ["Z", "A", "B", "C", "D"]


def test_reorder_within_column(client, make):
    _, d = setup(make)
    move(client, d["A"], "qualified", 2)
    assert column(client, "qualified") == ["B", "C", "A", "D"]
    move(client, d["D"], "qualified", 0)
    assert column(client, "qualified") == ["D", "B", "C", "A"]


def test_move_between_columns(client, make, count):
    org, d = setup(make)
    make.deal(org, "P1", stage="proposal")
    moved = move(client, d["B"], "proposal", 1)
    assert moved["stage"] == "proposal" and moved["probability"] == 50
    assert column(client, "qualified") == ["A", "C", "D"]
    assert column(client, "proposal") == ["P1", "B"]
    history = client.get(f"/api/deals/{d['B']['id']}/timeline").json()
    assert (history[0]["from_stage"], history[0]["to_stage"]) == ("qualified", "proposal")
    assert count("stage_changes") == 6


def test_index_past_end_is_clamped(client, make):
    _, d = setup(make)
    move(client, d["A"], "qualified", 99)
    assert column(client, "qualified") == ["B", "C", "D", "A"]
    move(client, d["B"], "negotiation", 50)
    assert column(client, "negotiation") == ["B"]


def test_move_to_own_place_changes_nothing(client, make, count):
    _, d = setup(make)
    move(client, d["B"], "qualified", 1)
    assert column(client, "qualified") == ["A", "B", "C", "D"]
    assert count("stage_changes") == 4


def test_move_to_won_sets_close_date_and_back_out_keeps_it(client, make):
    org, d = setup(make)
    won = move(client, d["A"], "won", 0)
    assert won["close_date"] == "2026-11-25" and won["probability"] == 100
    back = move(client, d["A"], "qualified", 0)
    assert back["close_date"] == "2026-11-25" and back["probability"] == 25


def test_positions_stay_gap_free_after_any_delete(client, make):
    org, d = setup(make)
    other = make.org("Other")
    make.deal(other, "X", stage="qualified")
    client.delete(f"/api/deals/{d['B']['id']}")
    column(client, "qualified")
    client.delete(f"/api/organizations/{other['id']}")
    assert column(client, "qualified") == ["A", "C", "D"]


def test_unknown_deal_or_stage(client, make):
    assert client.post("/api/deals/99/move", json={"stage": "won", "index": 0}).status_code == 404
    deal = make.deal(make.org())
    assert client.post(f"/api/deals/{deal['id']}/move", json={"stage": "bogus", "index": 0}).status_code == 422
    assert client.post(f"/api/deals/{deal['id']}/move", json={"stage": "won", "index": -1}).status_code == 422
