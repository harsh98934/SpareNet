from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from app.core.dependencies import get_current_user, require_organization
from app.db.session import get_db
from app.models.organization import Organization
from app.schemas.part import DiscoverPartsResponse, EnrichedPartOut
from app.schemas.report import ReportCreate, ReportOut
from app.services import part_service

router = APIRouter(prefix="/parts", tags=["Parts Discovery"])


def _optional_float(val: str | None) -> float | None:
    if val is None or val == "":
        return None
    try:
        return float(val)
    except ValueError:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Invalid numeric filter parameter.",
        )


def _optional_int(val: str | None) -> int | None:
    if val is None or val == "":
        return None
    try:
        return int(val)
    except ValueError:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Invalid integer filter parameter.",
        )


@router.get("/discover", response_model=DiscoverPartsResponse)
def discover_parts(
    search: str = Query(default=""),
    category: str = Query(default=""),
    org_type: str = Query(default="", alias="orgType"),
    location: str = Query(default=""),
    max_distance: str | None = Query(default=None, alias="maxDistance"),
    availability: str = Query(default=""),
    visibility: str = Query(default=""),
    brand: str = Query(default=""),
    min_qty: str | None = Query(default=None, alias="minQty"),
    min_price: str | None = Query(default=None, alias="minPrice"),
    max_price: str | None = Query(default=None, alias="maxPrice"),
    page: int = Query(default=1, ge=1),
    limit: int = Query(default=12, ge=1, le=100),
    current_user: Organization = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return part_service.discover_parts(
        db,
        current_user,
        search=search,
        category=category,
        org_type=org_type,
        location=location,
        max_distance=_optional_float(max_distance),
        availability=availability,
        visibility=visibility,
        brand=brand,
        min_qty=_optional_int(min_qty),
        min_price=_optional_float(min_price),
        max_price=_optional_float(max_price),
        page=page,
        limit=limit,
    )


@router.get("/{part_id}", response_model=EnrichedPartOut)
def get_part_details(
    part_id: str,
    current_user: Organization = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return part_service.get_part_details(db, part_id, current_user)


@router.post("/{part_id}/report", response_model=ReportOut, status_code=status.HTTP_201_CREATED)
def report_part_listing(
    part_id: str,
    payload: ReportCreate,
    current_org: Organization = Depends(require_organization),
    db: Session = Depends(get_db),
):
    return part_service.report_part_listing(db, part_id, current_org, payload)
