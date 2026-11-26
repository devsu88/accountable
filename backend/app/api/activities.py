from fastapi import APIRouter, Depends, Response
from sqlalchemy import Connection

from ..schemas import ActivityIn, ActivityPatch
from ..services import activities as service
from .deps import get_conn

router = APIRouter(prefix="/activities")


@router.post("", status_code=201)
def create_activity(body: ActivityIn, conn: Connection = Depends(get_conn)):
    return service.create(conn, body.model_dump())


@router.patch("/{activity_id}")
def patch_activity(activity_id: int, body: ActivityPatch, conn: Connection = Depends(get_conn)):
    return service.patch(conn, activity_id, body.model_dump(exclude_unset=True))


@router.delete("/{activity_id}", status_code=204)
def delete_activity(activity_id: int, conn: Connection = Depends(get_conn)):
    service.delete_one(conn, activity_id)
    return Response(status_code=204)
