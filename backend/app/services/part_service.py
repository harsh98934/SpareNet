import math
from uuid import uuid4

from fastapi import HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session, joinedload

from app.models.organization import Organization
from app.models.part import Part
from app.models.report import Report
from app.schemas.part import DiscoverPartsResponse, EnrichedPartOut, SupplierSummaryOut
from app.schemas.report import ReportCreate, ReportOut
from app.utils.distance import calculate_distance_km
from app.utils.enums import PartVisibility, ReportStatus, UserRole


def _enrich_part(part: Part, current_user: Organization | None) -> EnrichedPartOut:
    supplier = part.organization
    distance_km = (
        calculate_distance_km(current_user.lat, current_user.lng, supplier.lat, supplier.lng)
        if current_user is not None and supplier is not None
        else None
    )

    supplier_summary = (
        SupplierSummaryOut(
            id=supplier.id,
            name=supplier.name,
            type=supplier.type,
            city=supplier.city,
            industrial_area=supplier.industrial_area,
            address=supplier.address,
            contact_person=supplier.contact_person,
            phone=supplier.phone,
            email=supplier.email,
            lat=supplier.lat,
            lng=supplier.lng,
            verification_status=supplier.verification_status,
        )
        if supplier is not None
        else None
    )

    return EnrichedPartOut(
        id=part.id,
        name=part.name,
        part_number=part.part_number,
        category=part.category,
        brand=part.brand,
        model=part.model,
        specifications=part.specifications,
        quantity=part.quantity,
        reserved_quantity=part.reserved_quantity,
        available_quantity=part.available_quantity,
        price=part.price,
        availability=part.availability,
        visibility=part.visibility,
        description=part.description,
        image_url=part.image_url,
        organization_id=part.organization_id,
        created_at=part.created_at,
        updated_at=part.updated_at,
        supplier=supplier_summary,
        distance_km=distance_km,
        is_own_listing=current_user is not None and current_user.id == part.organization_id,
    )


def discover_parts(
    db: Session,
    current_user: Organization | None,
    *,
    search: str = "",
    category: str = "",
    org_type: str = "",
    location: str = "",
    max_distance: float | None = None,
    availability: str = "",
    visibility: str = "",
    brand: str = "",
    min_qty: int | None = None,
    min_price: float | None = None,
    max_price: float | None = None,
    page: int = 1,
    limit: int = 12,
) -> DiscoverPartsResponse:
    # Private items never appear in discovery; inactive organizations are excluded
    stmt = (
        select(Part)
        .join(Organization, Part.organization_id == Organization.id)
        .options(joinedload(Part.organization))
        .where(
            Part.visibility != PartVisibility.PRIVATE.value,
            Organization.is_active.is_(True),
            Organization.role == UserRole.ORGANIZATION.value,
        )
    )
    all_parts = list(db.scalars(stmt).all())

    enriched = [_enrich_part(p, current_user) for p in all_parts]
    brands = sorted({p.brand for p in enriched if p.brand})
    locations = sorted({p.supplier.industrial_area for p in enriched if p.supplier and p.supplier.industrial_area})

    filtered = enriched

    if search.strip():
        q = search.strip().lower()
        filtered = [
            p
            for p in filtered
            if q in p.name.lower()
            or q in p.part_number.lower()
            or q in p.brand.lower()
            or (p.model and q in p.model.lower())
        ]

    if category.strip():
        filtered = [p for p in filtered if p.category == category.strip()]

    if org_type.strip():
        filtered = [p for p in filtered if p.supplier and p.supplier.type == org_type.strip()]

    if location.strip():
        loc = location.strip().lower()
        filtered = [
            p
            for p in filtered
            if p.supplier
            and (loc in p.supplier.industrial_area.lower() or loc in p.supplier.city.lower())
        ]

    if max_distance is not None:
        filtered = [
            p for p in filtered if p.distance_km is None or p.distance_km <= max_distance
        ]

    if availability.strip():
        filtered = [p for p in filtered if p.availability == availability.strip()]

    if visibility.strip() and visibility.strip() != PartVisibility.PRIVATE.value:
        filtered = [p for p in filtered if p.visibility == visibility.strip()]

    if brand.strip():
        filtered = [p for p in filtered if p.brand == brand.strip()]

    if min_qty is not None:
        filtered = [p for p in filtered if p.available_quantity >= min_qty]

    if min_price is not None:
        filtered = [p for p in filtered if p.price >= min_price]

    if max_price is not None:
        filtered = [p for p in filtered if p.price <= max_price]

    # Sort nearest first when distance is available, then newest updatedAt
    filtered.sort(
        key=lambda p: (
            p.distance_km is None,
            p.distance_km if p.distance_km is not None else 0.0,
            -p.updated_at.timestamp(),
        )
    )

    total = len(filtered)
    safe_limit = max(1, min(limit, 100))
    total_pages = max(1, math.ceil(total / safe_limit))
    safe_page = min(max(1, page), total_pages)
    start = (safe_page - 1) * safe_limit
    paged = filtered[start : start + safe_limit]

    return DiscoverPartsResponse(
        items=paged,
        total=total,
        page=safe_page,
        total_pages=total_pages,
        brands=brands,
        locations=locations,
    )


def get_part_details(
    db: Session,
    part_id: str,
    current_user: Organization | None,
) -> EnrichedPartOut:
    part = db.scalar(
        select(Part)
        .options(joinedload(Part.organization))
        .where(Part.id == part_id)
    )
    if not part:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Part not found.",
        )

    is_owner = current_user is not None and part.organization_id == current_user.id
    if part.visibility == PartVisibility.PRIVATE.value and not is_owner:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You do not have permission to view this private listing.",
        )

    if part.organization and not part.organization.is_active and not is_owner:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Part not found.",
        )

    return _enrich_part(part, current_user)


def report_part_listing(
    db: Session,
    part_id: str,
    current_org: Organization,
    payload: ReportCreate,
) -> ReportOut:
    part = db.get(Part, part_id)
    if not part:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Part not found.",
        )

    report = Report(
        id=f"REP-{uuid4().hex[:8].upper()}",
        part_id=part.id,
        part_name=part.name,
        part_number=part.part_number,
        supplier_org_id=part.organization_id,
        reported_by_org_id=current_org.id,
        reason=payload.reason.strip(),
        details=payload.details.strip(),
        status=ReportStatus.OPEN.value,
    )
    db.add(report)
    db.commit()
    db.refresh(report)
    return ReportOut.model_validate(report)
