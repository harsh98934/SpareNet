from uuid import uuid4

from fastapi import HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session, joinedload

from app.models.organization import Organization
from app.models.part import Part
from app.models.request import PartRequest, RequestStatusHistory
from app.schemas.request import (
    RequestCreate,
    RequestHistoryOut,
    RequestOut,
    RequestStatusUpdate,
)
from app.services.notification_service import create_notification
from app.utils.enums import (
    ACTIVE_REQUEST_STATUSES,
    INACTIVE_REQUEST_STATUSES,
    PART_CATEGORIES,
    PartAvailability,
    PartVisibility,
    REQUESTER_CANCELLABLE_STATUSES,
    RequestStatus,
    SUPPLIER_NEXT_STATUSES,
    UserRole,
    compute_part_availability,
)


def _enrich_request(req: PartRequest) -> RequestOut:
    requester = req.requester
    supplier = req.supplier

    return RequestOut(
        id=req.id,
        part_id=req.part_id,
        part_name=req.part_name,
        part_number=req.part_number,
        category=req.category,
        quantity=req.quantity,
        preferred_brand=req.preferred_brand,
        specifications=req.specifications,
        urgency=req.urgency,
        required_date=req.required_date,
        description=req.description,
        requester_org_id=req.requester_org_id,
        supplier_org_id=req.supplier_org_id,
        status=req.status,
        supplier_response=req.supplier_response,
        alternative_suggestion=req.alternative_suggestion,
        created_at=req.created_at,
        updated_at=req.updated_at,
        history=[RequestHistoryOut.model_validate(h) for h in (req.history or [])],
        requester_name=requester.name if requester else "Unknown Organization",
        requester_phone=requester.phone if requester else "",
        requester_email=requester.email if requester else "",
        requester_area=requester.industrial_area if requester else "",
        supplier_name=supplier.name if supplier else "Network Broadcast",
        supplier_phone=supplier.phone if supplier else "",
        supplier_email=supplier.email if supplier else "",
        supplier_area=supplier.industrial_area if supplier else "",
    )


def list_requests(
    db: Session,
    current_org: Organization,
    *,
    tab: str = "incoming",
    view: str = "active",
) -> list[RequestOut]:
    if tab not in {"incoming", "outgoing"}:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
            detail="Query parameter 'tab' must be 'incoming' or 'outgoing'.",
        )
    if view not in {"active", "history", "all"}:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
            detail="Query parameter 'view' must be 'active', 'history', or 'all'.",
        )

    stmt = (
        select(PartRequest)
        .options(
            joinedload(PartRequest.requester),
            joinedload(PartRequest.supplier),
            joinedload(PartRequest.history),
        )
        .order_by(PartRequest.created_at.desc())
    )

    if tab == "incoming":
        stmt = stmt.where(PartRequest.supplier_org_id == current_org.id)
    else:
        stmt = stmt.where(PartRequest.requester_org_id == current_org.id)

    if view == "active":
        stmt = stmt.where(PartRequest.status.in_([s.value for s in ACTIVE_REQUEST_STATUSES]))
    elif view == "history":
        stmt = stmt.where(PartRequest.status.in_([s.value for s in INACTIVE_REQUEST_STATUSES]))

    rows = list(db.scalars(stmt).unique().all())
    return [_enrich_request(r) for r in rows]


def get_request_by_id(
    db: Session,
    current_org: Organization,
    request_id: str,
) -> RequestOut:
    req = db.scalar(
        select(PartRequest)
        .options(
            joinedload(PartRequest.requester),
            joinedload(PartRequest.supplier),
            joinedload(PartRequest.history),
        )
        .where(PartRequest.id == request_id)
    )
    if not req:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Request not found.",
        )

    if current_org.id not in {req.requester_org_id, req.supplier_org_id}:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You do not have permission to view this request.",
        )

    return _enrich_request(req)


def create_request(
    db: Session,
    current_org: Organization,
    payload: RequestCreate,
) -> RequestOut:
    if payload.category.strip() not in PART_CATEGORIES:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
            detail=f"Invalid category '{payload.category}'.",
        )

    supplier_org_id: str | None = None
    part: Part | None = None

    if payload.part_id:
        part = db.scalar(
            select(Part)
            .options(joinedload(Part.organization))
            .where(Part.id == payload.part_id)
        )
        if not part:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Referenced part not found.",
            )

        if part.organization_id == current_org.id:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
                detail="You cannot submit a request for your own inventory listing.",
            )

        if part.visibility == PartVisibility.PRIVATE.value:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Cannot request a private inventory listing.",
            )

        if not part.organization or not part.organization.is_active:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
                detail="Supplier organization is inactive.",
            )

        if (
            part.availability == PartAvailability.OUT_OF_STOCK.value
            or part.available_quantity <= 0
        ):
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="This part is currently out of stock.",
            )

        if payload.quantity > part.available_quantity:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
                detail=(
                    f"Requested quantity ({payload.quantity}) exceeds available stock "
                    f"({part.available_quantity})."
                ),
            )

        # Derive supplier exclusively from the selected part
        supplier_org_id = part.organization_id

    elif payload.supplier_org_id:
        if payload.supplier_org_id == current_org.id:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
                detail="You cannot send a request to your own organization.",
            )
        supplier = db.get(Organization, payload.supplier_org_id)
        if not supplier or not supplier.is_active or supplier.role != UserRole.ORGANIZATION.value:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Selected supplier organization not found or inactive.",
            )
        supplier_org_id = supplier.id

    request_id = f"REQ-{uuid4().hex[:8].upper()}"
    new_req = PartRequest(
        id=request_id,
        part_id=part.id if part else None,
        requester_org_id=current_org.id,
        supplier_org_id=supplier_org_id,
        part_name=payload.part_name.strip(),
        part_number=payload.part_number.strip(),
        category=payload.category.strip(),
        quantity=payload.quantity,
        preferred_brand=payload.preferred_brand.strip(),
        specifications=payload.specifications.strip(),
        urgency=payload.urgency.value,
        required_date=payload.required_date.strip(),
        description=payload.description.strip(),
        status=RequestStatus.PENDING.value,
        supplier_response="",
        alternative_suggestion=None,
    )
    initial_history = RequestStatusHistory(
        request_id=request_id,
        status=RequestStatus.PENDING.value,
        note=f"Request submitted by {current_org.name}.",
    )

    db.add(new_req)
    db.add(initial_history)

    if supplier_org_id:
        create_notification(
            db,
            organization_id=supplier_org_id,
            type="INCOMING_REQUEST",
            title=f"New {new_req.urgency} Request ({new_req.id})",
            description=(
                f"{current_org.name} requested {new_req.quantity}x {new_req.part_name}."
            ),
            related_id=new_req.id,
            deduplicate=True,
            commit=False,
        )

    db.commit()

    return get_request_by_id(db, current_org, request_id)


def _lock_part_for_update(db: Session, part_id: str) -> Part | None:
    """Fetch a Part row with SELECT ... FOR UPDATE on PostgreSQL."""
    stmt = select(Part).where(Part.id == part_id)
    if db.bind is not None and db.bind.dialect.name == "postgresql":
        stmt = stmt.with_for_update()
    return db.scalar(stmt)


def update_request_status(
    db: Session,
    current_org: Organization,
    request_id: str,
    payload: RequestStatusUpdate,
) -> RequestOut:
    stmt = select(PartRequest).where(PartRequest.id == request_id)
    # Lock row on PostgreSQL to prevent concurrent transition races
    if db.bind is not None and db.bind.dialect.name == "postgresql":
        stmt = stmt.with_for_update()

    req = db.scalar(stmt)
    if not req:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Request not found.",
        )

    if current_org.id not in {req.requester_org_id, req.supplier_org_id}:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You do not have permission to modify this request.",
        )

    current_status = RequestStatus(req.status)
    next_status = payload.status

    if next_status == RequestStatus.CANCELLED:
        if req.requester_org_id != current_org.id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Only the requesting organization can cancel this request.",
            )
        if current_status not in REQUESTER_CANCELLABLE_STATUSES:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail=f"Cannot cancel a request in {current_status.value} state.",
            )
    else:
        if req.supplier_org_id != current_org.id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Only the supplier organization can advance this request status.",
            )
        allowed_next = SUPPLIER_NEXT_STATUSES.get(current_status, [])
        if next_status not in allowed_next:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail=f"Invalid status transition from {current_status.value} to {next_status.value}.",
            )

    # Automatic inventory reservation, release, and fulfillment deduction
    if next_status == RequestStatus.RESERVED and req.part_id is not None:
        if req.has_active_reservation:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="Stock is already reserved for this request.",
            )
        part = _lock_part_for_update(db, req.part_id)
        if not part:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="Associated inventory part no longer exists.",
            )
        if part.available_quantity < req.quantity:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail=(
                    f"Insufficient available stock to reserve: requested {req.quantity}, "
                    f"available {part.available_quantity}."
                ),
            )
        part.reserved_quantity += req.quantity
        part.availability = compute_part_availability(part.available_quantity)
        req.has_active_reservation = True

    elif next_status == RequestStatus.CANCELLED and req.has_active_reservation:
        if req.part_id is not None:
            part = _lock_part_for_update(db, req.part_id)
            if part:
                part.reserved_quantity = max(0, part.reserved_quantity - req.quantity)
                part.availability = compute_part_availability(part.available_quantity)
        req.has_active_reservation = False

    elif next_status == RequestStatus.FULFILLED and req.part_id is not None:
        if not req.has_active_reservation:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="Cannot fulfill request without an active stock reservation.",
            )
        part = _lock_part_for_update(db, req.part_id)
        if not part:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="Associated inventory part no longer exists.",
            )
        if part.reserved_quantity < req.quantity or part.quantity < req.quantity:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="Inventory state inconsistent with active reservation.",
            )
        part.quantity -= req.quantity
        part.reserved_quantity -= req.quantity
        part.availability = compute_part_availability(part.available_quantity)
        req.has_active_reservation = False

    req.status = next_status.value
    if payload.supplier_response is not None:
        req.supplier_response = payload.supplier_response.strip()
    if payload.alternative_suggestion is not None:
        req.alternative_suggestion = payload.alternative_suggestion.strip() or None

    note = (
        (payload.supplier_response.strip() if payload.supplier_response else "")
        or (payload.alternative_suggestion.strip() if payload.alternative_suggestion else "")
        or f"Status updated to {next_status.value} by {current_org.name}."
    )
    history_entry = RequestStatusHistory(
        request_id=req.id,
        status=next_status.value,
        note=note,
    )
    db.add(history_entry)

    target_org_id = (
        req.supplier_org_id
        if next_status == RequestStatus.CANCELLED
        else req.requester_org_id
    )
    if target_org_id and target_org_id != current_org.id:
        status_label = next_status.value.replace("_", " ")
        detail_msg = (
            (payload.supplier_response.strip() if payload.supplier_response else "")
            or (payload.alternative_suggestion.strip() if payload.alternative_suggestion else "")
            or f"Status changed to {next_status.value}."
        )
        create_notification(
            db,
            organization_id=target_org_id,
            type=f"REQUEST_{next_status.value}",
            title=f"Request {req.id} marked {status_label}",
            description=f"{req.part_name} ({req.quantity} units): {detail_msg}",
            related_id=req.id,
            deduplicate=True,
            commit=False,
        )

    db.commit()

    return get_request_by_id(db, current_org, req.id)
