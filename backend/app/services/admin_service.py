from fastapi import HTTPException, status
from sqlalchemy import func, or_, select, update
from sqlalchemy.orm import Session, joinedload

from app.models.organization import Organization
from app.models.part import Part
from app.models.report import Report
from app.models.request import PartRequest
from app.schemas.organization import OrganizationOut
from app.schemas.part import AdminPartOut, DeleteResponse
from app.schemas.report import AdminStatsOut, ReportOut
from app.schemas.request import RequestHistoryOut, RequestOut
from app.services.inventory_service import _cleanup_local_image
from app.services.notification_service import create_notification
from app.utils.enums import (
    OrganizationType,
    ReportStatus,
    UserRole,
    VerificationStatus,
)


def get_admin_stats(db: Session) -> AdminStatsOut:
    org_filter = Organization.role == UserRole.ORGANIZATION.value

    total_orgs = db.scalar(select(func.count(Organization.id)).where(org_filter)) or 0
    factories = (
        db.scalar(
            select(func.count(Organization.id)).where(
                org_filter, Organization.type == OrganizationType.FACTORY.value
            )
        )
        or 0
    )
    dealers = (
        db.scalar(
            select(func.count(Organization.id)).where(
                org_filter, Organization.type == OrganizationType.DEALER.value
            )
        )
        or 0
    )
    repair_shops = (
        db.scalar(
            select(func.count(Organization.id)).where(
                org_filter, Organization.type == OrganizationType.REPAIR_SHOP.value
            )
        )
        or 0
    )
    pending_verifications = (
        db.scalar(
            select(func.count(Organization.id)).where(
                org_filter,
                Organization.verification_status == VerificationStatus.PENDING.value,
            )
        )
        or 0
    )

    total_listings = db.scalar(select(func.count(Part.id))) or 0
    total_requests = db.scalar(select(func.count(PartRequest.id))) or 0
    open_reports = (
        db.scalar(
            select(func.count(Report.id)).where(Report.status == ReportStatus.OPEN.value)
        )
        or 0
    )

    return AdminStatsOut(
        total_organizations=int(total_orgs),
        factories=int(factories),
        dealers=int(dealers),
        repair_shops=int(repair_shops),
        total_listings=int(total_listings),
        total_requests=int(total_requests),
        pending_verifications=int(pending_verifications),
        open_reports=int(open_reports),
    )


def list_organizations(
    db: Session,
    *,
    org_type: str = "",
    verification_status: str = "",
    is_active: bool | None = None,
    search: str = "",
) -> list[OrganizationOut]:
    stmt = (
        select(Organization)
        .where(Organization.role == UserRole.ORGANIZATION.value)
        .order_by(Organization.created_at.desc())
    )
    if org_type.strip():
        stmt = stmt.where(Organization.type == org_type.strip())
    if verification_status.strip():
        stmt = stmt.where(Organization.verification_status == verification_status.strip())
    if is_active is not None:
        stmt = stmt.where(Organization.is_active.is_(is_active))
    if search.strip():
        pattern = f"%{search.strip()}%"
        stmt = stmt.where(
            or_(
                Organization.name.ilike(pattern),
                Organization.email.ilike(pattern),
                Organization.industrial_area.ilike(pattern),
                Organization.city.ilike(pattern),
            )
        )

    orgs = list(db.scalars(stmt).all())
    return [OrganizationOut.model_validate(o) for o in orgs]


def update_organization_verification(
    db: Session,
    org_id: str,
    next_status: VerificationStatus,
) -> OrganizationOut:
    if next_status not in {VerificationStatus.VERIFIED, VerificationStatus.REJECTED}:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
            detail="Verification status must be VERIFIED or REJECTED.",
        )

    org = db.get(Organization, org_id)
    if not org or org.role != UserRole.ORGANIZATION.value:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Organization not found.",
        )

    org.verification_status = next_status.value
    approved = next_status == VerificationStatus.VERIFIED
    create_notification(
        db,
        organization_id=org.id,
        type="VERIFICATION_UPDATE",
        title=f"Organization Verification {'Approved' if approved else 'Rejected'}",
        description=(
            "Your organization has been verified by SpareLink Admin."
            if approved
            else "Your verification request was declined. Please update your organization details."
        ),
        related_id=None,
        deduplicate=False,
        commit=False,
    )
    db.commit()
    db.refresh(org)
    return OrganizationOut.model_validate(org)


def toggle_organization_active(
    db: Session,
    org_id: str,
    is_active: bool,
) -> OrganizationOut:
    org = db.get(Organization, org_id)
    if not org or org.role != UserRole.ORGANIZATION.value:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Organization not found.",
        )

    org.is_active = is_active
    db.commit()
    db.refresh(org)
    return OrganizationOut.model_validate(org)


def list_all_inventory(
    db: Session,
    *,
    search: str = "",
    category: str = "",
) -> list[AdminPartOut]:
    stmt = (
        select(Part)
        .options(joinedload(Part.organization))
        .order_by(Part.updated_at.desc())
    )
    if category.strip():
        stmt = stmt.where(Part.category == category.strip())

    parts = list(db.scalars(stmt).all())
    if search.strip():
        q = search.strip().lower()
        parts = [
            p
            for p in parts
            if q in p.name.lower()
            or q in p.part_number.lower()
            or (p.organization and q in p.organization.name.lower())
        ]

    result: list[AdminPartOut] = []
    for p in parts:
        out = AdminPartOut(
            id=p.id,
            name=p.name,
            part_number=p.part_number,
            category=p.category,
            brand=p.brand,
            model=p.model,
            specifications=p.specifications,
            quantity=p.quantity,
            reserved_quantity=p.reserved_quantity,
            available_quantity=p.available_quantity,
            price=p.price,
            availability=p.availability,
            visibility=p.visibility,
            description=p.description,
            image_url=p.image_url,
            organization_id=p.organization_id,
            created_at=p.created_at,
            updated_at=p.updated_at,
            organization_name=p.organization.name if p.organization else "Unknown",
        )
        result.append(out)
    return result


def remove_listing(db: Session, part_id: str) -> DeleteResponse:
    stmt = select(Part).where(Part.id == part_id)
    if db.bind is not None and db.bind.dialect.name == "postgresql":
        stmt = stmt.with_for_update()

    part = db.scalar(stmt)
    if not part:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Listing not found.",
        )
    if part.reserved_quantity > 0:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=(
                f"Cannot remove listing with active reservations "
                f"({part.reserved_quantity} units reserved)."
            ),
        )

    image_url = part.image_url

    # Mark open reports for this part as RESOLVED while preserving report & request history
    db.execute(
        update(Report)
        .where(Report.part_id == part_id, Report.status == ReportStatus.OPEN.value)
        .values(status=ReportStatus.RESOLVED.value)
    )
    db.delete(part)
    db.commit()
    _cleanup_local_image(image_url)
    return DeleteResponse(success=True, id=part_id)


def list_all_requests(
    db: Session,
    *,
    status_filter: str = "",
    search: str = "",
) -> list[RequestOut]:
    stmt = (
        select(PartRequest)
        .options(
            joinedload(PartRequest.requester),
            joinedload(PartRequest.supplier),
            joinedload(PartRequest.history),
        )
        .order_by(PartRequest.created_at.desc())
    )
    if status_filter.strip():
        stmt = stmt.where(PartRequest.status == status_filter.strip())

    reqs = list(db.scalars(stmt).unique().all())
    if search.strip():
        q = search.strip().lower()
        reqs = [
            r
            for r in reqs
            if q in r.id.lower()
            or q in r.part_name.lower()
            or (r.requester and q in r.requester.name.lower())
            or (r.supplier and q in r.supplier.name.lower())
        ]

    return [
        RequestOut(
            id=r.id,
            part_id=r.part_id,
            part_name=r.part_name,
            part_number=r.part_number,
            category=r.category,
            quantity=r.quantity,
            preferred_brand=r.preferred_brand,
            specifications=r.specifications,
            urgency=r.urgency,
            required_date=r.required_date,
            description=r.description,
            requester_org_id=r.requester_org_id,
            supplier_org_id=r.supplier_org_id,
            status=r.status,
            supplier_response=r.supplier_response,
            alternative_suggestion=r.alternative_suggestion,
            created_at=r.created_at,
            updated_at=r.updated_at,
            history=[RequestHistoryOut.model_validate(h) for h in (r.history or [])],
            requester_name=r.requester.name if r.requester else "Unknown",
            requester_phone=r.requester.phone if r.requester else "",
            requester_email=r.requester.email if r.requester else "",
            requester_area=r.requester.industrial_area if r.requester else "",
            supplier_name=r.supplier.name if r.supplier else "Network Broadcast",
            supplier_phone=r.supplier.phone if r.supplier else "",
            supplier_email=r.supplier.email if r.supplier else "",
            supplier_area=r.supplier.industrial_area if r.supplier else "",
        )
        for r in reqs
    ]


def list_all_reports(
    db: Session,
    *,
    status_filter: str = "",
) -> list[ReportOut]:
    stmt = (
        select(Report)
        .options(
            joinedload(Report.supplier_org),
            joinedload(Report.reporter_org),
        )
        .order_by(Report.created_at.desc())
    )
    if status_filter.strip():
        stmt = stmt.where(Report.status == status_filter.strip())

    reports = list(db.scalars(stmt).all())
    return [
        ReportOut(
            id=rep.id,
            part_id=rep.part_id,
            part_name=rep.part_name,
            part_number=rep.part_number,
            supplier_org_id=rep.supplier_org_id,
            reported_by_org_id=rep.reported_by_org_id,
            reason=rep.reason,
            details=rep.details,
            status=rep.status,
            created_at=rep.created_at,
            supplier_name=rep.supplier_org.name if rep.supplier_org else "Unknown",
            reporter_name=rep.reporter_org.name if rep.reporter_org else "Unknown",
        )
        for rep in reports
    ]


def resolve_report(
    db: Session,
    report_id: str,
    next_status: ReportStatus,
) -> ReportOut:
    if next_status not in {ReportStatus.RESOLVED, ReportStatus.DISMISSED}:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
            detail="Report status must be RESOLVED or DISMISSED.",
        )

    rep = db.scalar(
        select(Report)
        .options(
            joinedload(Report.supplier_org),
            joinedload(Report.reporter_org),
        )
        .where(Report.id == report_id)
    )
    if not rep:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Report not found.",
        )

    rep.status = next_status.value
    db.commit()
    db.refresh(rep)

    return ReportOut(
        id=rep.id,
        part_id=rep.part_id,
        part_name=rep.part_name,
        part_number=rep.part_number,
        supplier_org_id=rep.supplier_org_id,
        reported_by_org_id=rep.reported_by_org_id,
        reason=rep.reason,
        details=rep.details,
        status=rep.status,
        created_at=rep.created_at,
        supplier_name=rep.supplier_org.name if rep.supplier_org else "Unknown",
        reporter_name=rep.reporter_org.name if rep.reporter_org else "Unknown",
    )
