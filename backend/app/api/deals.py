from fastapi import APIRouter, Depends, Response
from sqlalchemy import Connection

from ..schemas import DealIn, DealMove, DealPatch
from ..services import deals as service, timeline
from .deps import get_conn

router = APIRouter(prefix="/deals")


@router.get("")
def list_deals(conn: Connection = Depends(get_conn)):
    return service.list_all(conn)


@router.post("", status_code=201)
def create_deal(body: DealIn, conn: Connection = Depends(get_conn)):
    return service.create(conn, body.model_dump())


@router.get("/{deal_id}")
def get_deal(deal_id: int, conn: Connection = Depends(get_conn)):
    return service.get(conn, deal_id)


@router.patch("/{deal_id}")
def patch_deal(deal_id: int, body: DealPatch, conn: Connection = Depends(get_conn)):
    return service.patch(conn, deal_id, body.model_dump(exclude_unset=True))


@router.post("/{deal_id}/move")
def move_deal(deal_id: int, body: DealMove, conn: Connection = Depends(get_conn)):
    return service.move(conn, deal_id, body.stage, body.index)


@router.delete("/{deal_id}", status_code=204)
def delete_deal(deal_id: int, conn: Connection = Depends(get_conn)):
    service.delete_one(conn, deal_id)
    return Response(status_code=204)


@router.get("/{deal_id}/delete-impact")
def deal_delete_impact(deal_id: int, conn: Connection = Depends(get_conn)):
    return service.delete_impact(conn, deal_id)


@router.get("/{deal_id}/timeline")
def deal_timeline(deal_id: int, conn: Connection = Depends(get_conn)):
    service.get(conn, deal_id)
    return timeline.deal_timeline(conn, deal_id)
