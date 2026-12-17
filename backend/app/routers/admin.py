from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.core.dependencies import require_admin
from app.db.session import get_db
from app.models.organization import Organization
from app.schemas.organization import OrganizationOut
from app.schemas.part import AdminPartOut, DeleteResponse
from app.schemas.report import (
    ActiveToggleRequest,
    AdminStatsOut,
    ReportOut,
    ReportResolveRequest,
    VerificationUpdateRequest,
)
from app.schemas.request import RequestOut
from app.services import admin_service

router = APIRouter(
    prefix="/admin",
    tags=["Admin"],
    dependencies=[Depends(require_admin)],
)


@router.get("/stats", response_model=AdminStatsOut)
def get_stats(db: Session = Depends(get_db)):
    return admin_service.get_admin_stats(db)


@router.get("/organizations", response_model=list[OrganizationOut])
def get_organizations(
    org_type: str = Query(default="", alias="type"),
    verification_status: str = Query(default="", alias="verificationStatus"),
    is_active: bool | None = Query(default=None, alias="isActive"),
    search: str = Query(default=""),
    db: Session = Depends(get_db),
):
    return admin_service.list_organizations(
        db,
        org_type=org_type,
        verification_status=verification_status,
        is_active=is_active,
        search=search,
    )


@router.patch("/organizations/{org_id}/verification", response_model=OrganizationOut)
def update_verification(
    org_id: str,
    payload: VerificationUpdateRequest,
    db: Session = Depends(get_db),
):
    return admin_service.update_organization_verification(db, org_id, payload.status)


@router.patch("/organizations/{org_id}/active", response_model=OrganizationOut)
def toggle_active(
    org_id: str,
    payload: ActiveToggleRequest,
    db: Session = Depends(get_db),
):
    return admin_service.toggle_organization_active(db, org_id, payload.is_active)


@router.get("/inventory", response_model=list[AdminPartOut])
def get_inventory(
    search: str = Query(default=""),
    category: str = Query(default=""),
    db: Session = Depends(get_db),
):
    return admin_service.list_all_inventory(db, search=search, category=category)


@router.delete("/inventory/{part_id}", response_model=DeleteResponse)
def remove_listing(
    part_id: str,
    db: Session = Depends(get_db),
):
    return admin_service.remove_listing(db, part_id)


@router.get("/requests", response_model=list[RequestOut])
def get_requests(
    status: str = Query(default=""),
    search: str = Query(default=""),
    db: Session = Depends(get_db),
):
    return admin_service.list_all_requests(db, status_filter=status, search=search)


@router.get("/reports", response_model=list[ReportOut])
def get_reports(
    status: str = Query(default=""),
    db: Session = Depends(get_db),
):
    return admin_service.list_all_reports(db, status_filter=status)


@router.patch("/reports/{report_id}", response_model=ReportOut)
def resolve_report(
    report_id: str,
    payload: ReportResolveRequest,
    db: Session = Depends(get_db),
):
    return admin_service.resolve_report(db, report_id, payload.status)
