from fastapi import APIRouter, Depends
from sqlalchemy import Connection

from ..services import dashboard as service
from .deps import get_conn

router = APIRouter()


@router.get("/dashboard")
def get_dashboard(conn: Connection = Depends(get_conn)):
    return service.build(conn)
