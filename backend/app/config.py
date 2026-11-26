"""Settings from environment variables, read when asked so tests can change them."""

import os
from datetime import date


def db_path() -> str:
    return os.environ.get("ACCOUNTABLE_DB", "data/accountable.db")


def fixed_today() -> date | None:
    value = os.environ.get("ACCOUNTABLE_TODAY")
    return date.fromisoformat(value) if value else None


def test_mode() -> bool:
    return os.environ.get("ACCOUNTABLE_TEST_MODE") == "1"
