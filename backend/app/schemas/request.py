from datetime import datetime

from pydantic import Field

from app.schemas.common import CamelModel
from app.utils.enums import RequestStatus, UrgencyLevel


class RequestHistoryOut(CamelModel):
    status: str
    timestamp: datetime
    note: str


class RequestCreate(CamelModel):
    part_id: str | None = None
    part_name: str = Field(min_length=1, max_length=255)
    part_number: str = Field(default="", max_length=120)
    category: str = Field(min_length=1, max_length=100)
    quantity: int = Field(ge=1)
    preferred_brand: str = Field(default="", max_length=120)
    specifications: str = Field(default="")
    urgency: UrgencyLevel = UrgencyLevel.NORMAL
    required_date: str = Field(min_length=1, max_length=32)
    description: str = Field(default="")
    supplier_org_id: str | None = None


class RequestStatusUpdate(CamelModel):
    status: RequestStatus
    supplier_response: str | None = None
    alternative_suggestion: str | None = None


class RequestOut(CamelModel):
    id: str
    part_id: str | None = None
    part_name: str
    part_number: str
    category: str
    quantity: int
    preferred_brand: str
    specifications: str
    urgency: str
    required_date: str
    description: str
    requester_org_id: str
    supplier_org_id: str | None = None
    status: str
    supplier_response: str
    alternative_suggestion: str | None = None
    created_at: datetime
    updated_at: datetime
    history: list[RequestHistoryOut] = []
    requester_name: str = "Unknown Organization"
    requester_phone: str = ""
    requester_email: str = ""
    requester_area: str = ""
    supplier_name: str = "Network Broadcast"
    supplier_phone: str = ""
    supplier_email: str = ""
    supplier_area: str = ""
