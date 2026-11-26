from collections.abc import Iterator

from fastapi import Request
from sqlalchemy import Connection


def get_conn(request: Request) -> Iterator[Connection]:
    """One transaction per request: committed on success, rolled back on any error."""
    with request.app.state.engine.begin() as conn:
        yield conn
