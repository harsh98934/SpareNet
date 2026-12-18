from collections import Counter
from datetime import datetime, timedelta, timezone

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.models.organization import Organization
from app.models.part import Part
from app.models.request import PartRequest
from app.schemas.auth import UserOut
from app.schemas.organization import (
    CategoryDistributionItem,
    DashboardPartItem,
    DashboardRequestItem,
    DashboardResponse,
    DashboardStats,
    NearbySupplierOut,
    OrganizationOut,
    ProfileUpdateRequest,
    RequestActivityItem,
)
from app.utils.distance import calculate_distance_km, is_valid_coordinate_pair
from app.utils.enums import PartAvailability, PartVisibility, RequestStatus, UserRole


_ACTIVE_REQUEST_STATUSES = {
    RequestStatus.PENDING.value,
    RequestStatus.ACCEPTED.value,
    RequestStatus.RESERVED.value,
    RequestStatus.IN_PROGRESS.value,
}


def get_organization_profile(current_org: Organization) -> UserOut:
    """Return the authenticated organization's own profile."""
    return UserOut.model_validate(current_org)


def update_organization_profile(
    db: Session,
    current_org: Organization,
    payload: ProfileUpdateRequest,
) -> UserOut:
    """Update mutable profile fields for the authenticated organization."""
    updates = payload.model_dump(exclude_unset=True)
    for field, value in updates.items():
        if value is None:
            continue
        if field == "default_visibility":
            setattr(current_org, field, value.value if hasattr(value, "value") else str(value))
        elif isinstance(value, str):
            setattr(current_org, field, value.strip())
        else:
            setattr(current_org, field, value)

    db.commit()
    db.refresh(current_org)
    return UserOut.model_validate(current_org)


def get_organization_dashboard(db: Session, current_org: Organization) -> DashboardResponse:
    """Compute dashboard statistics, recent activity, and nearby suppliers from DB."""
    org_id = current_org.id

    own_parts = list(
        db.scalars(select(Part).where(Part.organization_id == org_id)).all()
    )
    available_parts_count = sum(
        1 for p in own_parts if p.availability == PartAvailability.AVAILABLE.value
    )

    incoming = list(
        db.scalars(
            select(PartRequest)
            .where(PartRequest.supplier_org_id == org_id)
            .order_by(PartRequest.created_at.desc())
        ).all()
    )
    outgoing = list(
        db.scalars(
            select(PartRequest)
            .where(PartRequest.requester_org_id == org_id)
            .order_by(PartRequest.created_at.desc())
        ).all()
    )

    all_requests = incoming + outgoing
    pending_count = sum(1 for r in all_requests if r.status in _ACTIVE_REQUEST_STATUSES)
    completed_count = sum(
        1 for r in all_requests if r.status == RequestStatus.FULFILLED.value
    )

    stats = DashboardStats(
        total_inventory=len(own_parts),
        available_parts=available_parts_count,
        incoming_requests=len(incoming),
        outgoing_requests=len(outgoing),
        pending_requests=pending_count,
        completed_requests=completed_count,
    )

    recent_added = [
        DashboardPartItem.model_validate(p)
        for p in sorted(own_parts, key=lambda x: x.created_at, reverse=True)[:4]
    ]
    recent_updated = [
        DashboardPartItem.model_validate(p)
        for p in sorted(own_parts, key=lambda x: x.updated_at, reverse=True)[:4]
    ]

    # Lookup organization names for recent incoming/outgoing requests
    related_org_ids = {
        r.requester_org_id for r in incoming[:4] if r.requester_org_id
    } | {r.supplier_org_id for r in outgoing[:4] if r.supplier_org_id}

    org_name_map: dict[str, str] = {}
    if related_org_ids:
        rows = db.execute(
            select(Organization.id, Organization.name).where(
                Organization.id.in_(related_org_ids)
            )
        ).all()
        org_name_map = {row.id: row.name for row in rows}

    recent_incoming = [
        DashboardRequestItem(
            id=r.id,
            part_name=r.part_name,
            quantity=r.quantity,
            urgency=r.urgency,
            status=r.status,
            created_at=r.created_at,
            requester_name=org_name_map.get(r.requester_org_id, "Unknown"),
        )
        for r in incoming[:4]
    ]

    recent_outgoing = [
        DashboardRequestItem(
            id=r.id,
            part_name=r.part_name,
            quantity=r.quantity,
            urgency=r.urgency,
            status=r.status,
            created_at=r.created_at,
            supplier_name=(
                org_name_map.get(r.supplier_org_id, "Unknown")
                if r.supplier_org_id
                else "Network Broadcast"
            ),
        )
        for r in outgoing[:4]
    ]

    # Category distribution from own inventory
    cat_counts = Counter(p.category for p in own_parts)
    category_distribution = [
        CategoryDistributionItem(name=cat, value=count)
        for cat, count in sorted(cat_counts.items())
    ]

    # Request activity over the last 6 days (including today) from actual DB records
    today = datetime.now(timezone.utc).date()
    day_buckets = [today - timedelta(days=offset) for offset in range(5, -1, -1)]
    incoming_by_date = Counter(
        r.created_at.astimezone(timezone.utc).date()
        if r.created_at.tzinfo
        else r.created_at.date()
        for r in incoming
    )
    outgoing_by_date = Counter(
        r.created_at.astimezone(timezone.utc).date()
        if r.created_at.tzinfo
        else r.created_at.date()
        for r in outgoing
    )
    request_activity = [
        RequestActivityItem(
            day=d.strftime("%a"),
            incoming=incoming_by_date.get(d, 0),
            outgoing=outgoing_by_date.get(d, 0),
        )
        for d in day_buckets
    ]

    # Nearby active organizations (excluding self and admin)
    other_orgs = list(
        db.scalars(
            select(Organization).where(
                Organization.id != org_id,
                Organization.is_active.is_(True),
                Organization.role == UserRole.ORGANIZATION.value,
            )
        ).all()
    )

    parts_count_map: dict[str, int] = {}
    if other_orgs:
        count_rows = db.execute(
            select(Part.organization_id, func.count(Part.id))
            .where(Part.visibility != PartVisibility.PRIVATE.value)
            .group_by(Part.organization_id)
        ).all()
        parts_count_map = {row[0]: int(row[1]) for row in count_rows}

    nearby_suppliers = sorted(
        [
            NearbySupplierOut(
                id=org.id,
                name=org.name,
                type=org.type,
                industrial_area=org.industrial_area,
                distance_km=calculate_distance_km(
                    current_org.lat, current_org.lng, org.lat, org.lng
                ),
                available_parts_count=parts_count_map.get(org.id, 0),
            )
            for org in other_orgs
        ],
        key=lambda s: s.distance_km if s.distance_km is not None else 9999.0,
    )[:4]

    return DashboardResponse(
        stats=stats,
        recent_added=recent_added,
        recent_updated=recent_updated,
        recent_incoming=recent_incoming,
        recent_outgoing=recent_outgoing,
        nearby_suppliers=nearby_suppliers,
        category_distribution=category_distribution,
        request_activity=request_activity,
    )


def list_organizations(
    db: Session,
    current_user: Organization | None,
    *,
    org_type: str = "",
    search: str = "",
    radius_km: float | None = None,
) -> list[OrganizationOut]:
    """List active organizations with available non-private part counts and distance."""
    if radius_km is not None:
        if current_user is None or not is_valid_coordinate_pair(current_user.lat, current_user.lng):
            return []

    stmt = select(Organization).where(
        Organization.is_active.is_(True),
        Organization.role == UserRole.ORGANIZATION.value,
    )
    if radius_km is not None and current_user is not None:
        stmt = stmt.where(Organization.id != current_user.id)
    if org_type.strip():
        stmt = stmt.where(Organization.type == org_type.strip())

    orgs = list(db.scalars(stmt).all())

    if search.strip():
        q = search.strip().lower()
        orgs = [
            o
            for o in orgs
            if q in o.name.lower()
            or q in o.industrial_area.lower()
            or q in o.city.lower()
        ]

    count_rows = db.execute(
        select(Part.organization_id, func.count(Part.id))
        .where(
            Part.visibility != PartVisibility.PRIVATE.value,
            Part.availability != PartAvailability.OUT_OF_STOCK.value,
        )
        .group_by(Part.organization_id)
    ).all()
    parts_count_map = {row[0]: int(row[1]) for row in count_rows}

    result: list[OrganizationOut] = []
    for org in orgs:
        out = OrganizationOut.model_validate(org)
        out.available_parts_count = parts_count_map.get(org.id, 0)
        out.distance_km = (
            calculate_distance_km(current_user.lat, current_user.lng, org.lat, org.lng)
            if current_user is not None
            else None
        )
        if radius_km is not None:
            if out.distance_km is None or out.distance_km > radius_km:
                continue
        result.append(out)

    result.sort(key=lambda o: o.distance_km if o.distance_km is not None else 9999.0)
    return result
