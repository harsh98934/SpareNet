from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.core.dependencies import get_current_user, require_organization
from app.db.session import get_db
from app.models.organization import Organization
from app.schemas.auth import UserOut
from app.schemas.organization import DashboardResponse, OrganizationOut, ProfileUpdateRequest
from app.services import organization_service

router = APIRouter(prefix="/organizations", tags=["Organizations"])


@router.get("", response_model=list[OrganizationOut])
def list_organizations(
    org_type: str = Query(default="", alias="type"),
    search: str = Query(default=""),
    radius_km: float | None = Query(default=None, alias="radiusKm", ge=1, le=5000),
    current_user: Organization = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return organization_service.list_organizations(
        db, current_user, org_type=org_type, search=search, radius_km=radius_km
    )


@router.get("/dashboard", response_model=DashboardResponse)
def get_dashboard(
    current_org: Organization = Depends(require_organization),
    db: Session = Depends(get_db),
):
    return organization_service.get_organization_dashboard(db, current_org)


@router.get("/profile", response_model=UserOut)
def get_profile(current_org: Organization = Depends(require_organization)):
    return organization_service.get_organization_profile(current_org)


@router.put("/profile", response_model=UserOut)
def update_profile(
    payload: ProfileUpdateRequest,
    current_org: Organization = Depends(require_organization),
    db: Session = Depends(get_db),
):
    return organization_service.update_organization_profile(db, current_org, payload)
