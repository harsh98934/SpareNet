from datetime import datetime

from pydantic import Field

from app.schemas.common import CamelModel
from app.utils.enums import PartVisibility, VerificationStatus


class OrganizationOut(CamelModel):
    """Organization summary returned in supplier lists/maps."""

    id: str
    name: str
    type: str
    contact_person: str
    email: str
    phone: str
    address: str
    city: str
    industrial_area: str
    lat: float
    lng: float
    verification_status: VerificationStatus | str
    is_active: bool
    role: str
    default_visibility: str
    created_at: datetime
    available_parts_count: int = 0
    distance_km: float | None = None


class ProfileUpdateRequest(CamelModel):
    name: str | None = Field(default=None, min_length=1, max_length=255)
    contact_person: str | None = Field(default=None, min_length=1, max_length=255)
    phone: str | None = Field(default=None, min_length=5, max_length=50)
    address: str | None = Field(default=None, min_length=1, max_length=500)
    city: str | None = Field(default=None, min_length=1, max_length=120)
    industrial_area: str | None = Field(default=None, min_length=1, max_length=255)
    lat: float | None = Field(default=None, ge=-90, le=90)
    lng: float | None = Field(default=None, ge=-180, le=180)
    default_visibility: PartVisibility | None = None


class DashboardStats(CamelModel):
    total_inventory: int
    available_parts: int
    incoming_requests: int
    outgoing_requests: int
    pending_requests: int
    completed_requests: int


class NearbySupplierOut(CamelModel):
    id: str
    name: str
    type: str
    industrial_area: str
    distance_km: float | None = None
    available_parts_count: int = 0


class CategoryDistributionItem(CamelModel):
    name: str
    value: int


class RequestActivityItem(CamelModel):
    day: str
    incoming: int
    outgoing: int


class DashboardPartItem(CamelModel):
    id: str
    name: str
    part_number: str
    category: str
    brand: str
    quantity: int
    reserved_quantity: int = 0
    available_quantity: int = 0
    price: float
    availability: str
    visibility: str
    created_at: datetime
    updated_at: datetime


class DashboardRequestItem(CamelModel):
    id: str
    part_name: str
    quantity: int
    urgency: str
    status: str
    created_at: datetime
    requester_name: str | None = None
    supplier_name: str | None = None


class DashboardResponse(CamelModel):
    stats: DashboardStats
    recent_added: list[DashboardPartItem]
    recent_updated: list[DashboardPartItem]
    recent_incoming: list[DashboardRequestItem]
    recent_outgoing: list[DashboardRequestItem]
    nearby_suppliers: list[NearbySupplierOut]
    category_distribution: list[CategoryDistributionItem]
    request_activity: list[RequestActivityItem]
