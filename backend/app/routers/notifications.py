from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.core.dependencies import require_organization
from app.db.session import get_db
from app.models.organization import Organization
from app.schemas.notification import (
    NotificationListResponse,
    NotificationOut,
    SuccessResponse,
)
from app.services import notification_service

router = APIRouter(prefix="/notifications", tags=["Notifications"])


@router.get("", response_model=NotificationListResponse)
def get_notifications(
    filter: str = Query(default="all"),
    current_org: Organization = Depends(require_organization),
    db: Session = Depends(get_db),
):
    return notification_service.list_notifications(db, current_org, filter_by=filter)


@router.patch("/read-all", response_model=SuccessResponse)
def mark_all_read(
    current_org: Organization = Depends(require_organization),
    db: Session = Depends(get_db),
):
    return notification_service.mark_all_notifications_read(db, current_org)


@router.patch("/{notification_id}/read", response_model=NotificationOut)
def mark_read(
    notification_id: str,
    current_org: Organization = Depends(require_organization),
    db: Session = Depends(get_db),
):
    return notification_service.mark_notification_read(db, current_org, notification_id)
