from datetime import datetime

from app.schemas.common import CamelModel


class NotificationOut(CamelModel):
    id: str
    organization_id: str
    type: str
    title: str
    description: str
    related_id: str | None = None
    is_read: bool
    created_at: datetime


class NotificationListResponse(CamelModel):
    items: list[NotificationOut]
    unread_count: int


class SuccessResponse(CamelModel):
    success: bool = True
