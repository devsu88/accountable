from collections.abc import Iterator
from typing import Annotated

from fastapi import Depends, Request
from sqlalchemy import Connection


def get_conn(request: Request) -> Iterator[Connection]:
    """One transaction per request: committed on success, rolled back on any error."""
    with request.app.state.engine.begin() as conn:
        yield conn


# The request's connection, for a route parameter: `conn: Conn`.
Conn = Annotated[Connection, Depends(get_conn)]
