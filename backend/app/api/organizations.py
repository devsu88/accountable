from fastapi import APIRouter, Depends, Response
from sqlalchemy import Connection

from ..schemas import OrganizationIn, OrganizationPatch
from ..services import organizations as service
from .deps import get_conn

router = APIRouter(prefix="/organizations")


@router.get("")
def list_organizations(conn: Connection = Depends(get_conn)):
    return service.list_all(conn)


@router.post("", status_code=201)
def create_organization(body: OrganizationIn, conn: Connection = Depends(get_conn)):
    return service.create(conn, body.model_dump())


@router.get("/{org_id}")
def get_organization(org_id: int, conn: Connection = Depends(get_conn)):
    return service.get(conn, org_id)


@router.patch("/{org_id}")
def patch_organization(org_id: int, body: OrganizationPatch, conn: Connection = Depends(get_conn)):
    return service.patch(conn, org_id, body.model_dump(exclude_unset=True))


@router.delete("/{org_id}", status_code=204)
def delete_organization(org_id: int, conn: Connection = Depends(get_conn)):
    service.delete_one(conn, org_id)
    return Response(status_code=204)


@router.get("/{org_id}/delete-impact")
def organization_delete_impact(org_id: int, conn: Connection = Depends(get_conn)):
    return service.delete_impact(conn, org_id)
