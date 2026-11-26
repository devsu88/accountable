from fastapi import APIRouter, Response

from ..schemas import ActivityIn, ActivityPatch
from ..services import activities as service
from .deps import Conn

router = APIRouter(prefix="/activities")


@router.post("", status_code=201)
def create_activity(body: ActivityIn, conn: Conn):
    return service.create(conn, body.model_dump())


@router.patch("/{activity_id}")
def patch_activity(activity_id: int, body: ActivityPatch, conn: Conn):
    return service.patch(conn, activity_id, body.model_dump(exclude_unset=True))


@router.delete("/{activity_id}", status_code=204)
def delete_activity(activity_id: int, conn: Conn):
    service.delete_one(conn, activity_id)
    return Response(status_code=204)
