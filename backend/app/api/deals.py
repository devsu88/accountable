from fastapi import APIRouter, Response

from ..schemas import DealIn, DealMove, DealPatch
from ..services import deals as service
from ..services import timeline
from .deps import Conn

router = APIRouter(prefix="/deals")


@router.get("")
def list_deals(conn: Conn):
    return service.list_all(conn)


@router.post("", status_code=201)
def create_deal(body: DealIn, conn: Conn):
    return service.create(conn, body.model_dump())


@router.get("/{deal_id}")
def get_deal(deal_id: int, conn: Conn):
    return service.get(conn, deal_id)


@router.patch("/{deal_id}")
def patch_deal(deal_id: int, body: DealPatch, conn: Conn):
    return service.patch(conn, deal_id, body.model_dump(exclude_unset=True))


@router.post("/{deal_id}/move")
def move_deal(deal_id: int, body: DealMove, conn: Conn):
    return service.move(conn, deal_id, body.stage, body.index)


@router.delete("/{deal_id}", status_code=204)
def delete_deal(deal_id: int, conn: Conn):
    service.delete_one(conn, deal_id)
    return Response(status_code=204)


@router.get("/{deal_id}/delete-impact")
def deal_delete_impact(deal_id: int, conn: Conn):
    return service.delete_impact(conn, deal_id)


@router.get("/{deal_id}/timeline")
def deal_timeline(deal_id: int, conn: Conn):
    service.get(conn, deal_id)
    return timeline.deal_timeline(conn, deal_id)
