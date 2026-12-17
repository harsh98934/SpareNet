from uuid import uuid4

from fastapi import HTTPException, status
from sqlalchemy import func, select, update
from sqlalchemy.orm import Session

from app.models.notification import Notification
from app.models.organization import Organization
from app.schemas.notification import (
    NotificationListResponse,
    NotificationOut,
    SuccessResponse,
)


def create_notification(
    db: Session,
    *,
    organization_id: str,
    type: str,
    title: str,
    description: str,
    related_id: str | None = None,
    deduplicate: bool = True,
    commit: bool = False,
) -> Notification:
    """
    Create an in-app notification for an organization.
    By default, leaves commit=False so callers can commit atomically in their own transaction.
    """
    if deduplicate and related_id is not None:
        existing = db.scalar(
            select(Notification).where(
                Notification.organization_id == organization_id,
                Notification.type == type,
                Notification.related_id == related_id,
            )
        )
        if existing is not None:
            return existing

    notification = Notification(
        id=f"notif-{uuid4().hex[:12]}",
        organization_id=organization_id,
        type=type,
        title=title[:255],
        description=description,
        related_id=related_id,
        is_read=False,
    )
    db.add(notification)

    if commit:
        db.commit()
        db.refresh(notification)

    return notification


def list_notifications(
    db: Session,
    current_org: Organization,
    *,
    filter_by: str = "all",
) -> NotificationListResponse:
    if filter_by not in {"all", "unread", "read"}:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
            detail="Query parameter 'filter' must be 'all', 'unread', or 'read'.",
        )

    unread_count = db.scalar(
        select(func.count(Notification.id)).where(
            Notification.organization_id == current_org.id,
            Notification.is_read.is_(False),
        )
    ) or 0

    stmt = (
        select(Notification)
        .where(Notification.organization_id == current_org.id)
        .order_by(Notification.created_at.desc())
    )
    if filter_by == "unread":
        stmt = stmt.where(Notification.is_read.is_(False))
    elif filter_by == "read":
        stmt = stmt.where(Notification.is_read.is_(True))

    items = list(db.scalars(stmt).all())
    return NotificationListResponse(
        items=[NotificationOut.model_validate(n) for n in items],
        unread_count=int(unread_count),
    )


def mark_notification_read(
    db: Session,
    current_org: Organization,
    notification_id: str,
) -> NotificationOut:
    notification = db.get(Notification, notification_id)
    if not notification:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Notification not found.",
        )
    if notification.organization_id != current_org.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You do not have permission to modify this notification.",
        )

    if not notification.is_read:
        notification.is_read = True
        db.commit()
        db.refresh(notification)

    return NotificationOut.model_validate(notification)


def mark_all_notifications_read(
    db: Session,
    current_org: Organization,
) -> SuccessResponse:
    db.execute(
        update(Notification)
        .where(
            Notification.organization_id == current_org.id,
            Notification.is_read.is_(False),
        )
        .values(is_read=True)
    )
    db.commit()
    return SuccessResponse(success=True)
