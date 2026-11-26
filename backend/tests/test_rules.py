from datetime import date

from backend.app import rules

TODAY = date(2026, 11, 25)


def test_late_rules():
    assert rules.is_late("proposal", date(2026, 11, 24), TODAY)
    assert not rules.is_late("proposal", TODAY, TODAY)
    assert not rules.is_late("proposal", None, TODAY)
    assert not rules.is_late("won", date(2026, 1, 1), TODAY)
    assert not rules.is_late("lost", date(2026, 1, 1), TODAY)


def test_follow_up_windows():
    state = lambda d, done=False: rules.follow_up_state(d, done, TODAY)  # noqa: E731
    assert state(date(2026, 11, 24)) == "overdue"
    assert state(date(2026, 11, 25)) == "upcoming"
    assert state(date(2026, 12, 2)) == "upcoming"
    assert state(date(2026, 12, 3)) is None
    assert state(date(2026, 11, 24), done=True) is None
    assert state(None) is None


def test_window_start_is_twelve_months_ending_this_month():
    assert rules.window_start(TODAY) == date(2025, 12, 1)
    assert rules.window_start(date(2026, 1, 31)) == date(2025, 2, 1)
