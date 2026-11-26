from fastapi import APIRouter

from ..services import dashboard as service
from .deps import Conn

router = APIRouter()


@router.get("/dashboard")
def get_dashboard(conn: Conn):
    return service.build(conn)
