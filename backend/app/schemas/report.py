from datetime import datetime

from pydantic import Field

from app.schemas.common import CamelModel
from app.utils.enums import ReportStatus, VerificationStatus


class ReportCreate(CamelModel):
    reason: str = Field(min_length=1, max_length=255)
    details: str = Field(min_length=1)


class ReportOut(CamelModel):
    id: str
    part_id: str | None = None
    part_name: str
    part_number: str
    supplier_org_id: str
    reported_by_org_id: str
    reason: str
    details: str
    status: str
    created_at: datetime
    supplier_name: str | None = None
    reporter_name: str | None = None


class ReportResolveRequest(CamelModel):
    status: ReportStatus = ReportStatus.RESOLVED


class VerificationUpdateRequest(CamelModel):
    status: VerificationStatus


class ActiveToggleRequest(CamelModel):
    is_active: bool


class AdminStatsOut(CamelModel):
    total_organizations: int
    factories: int
    dealers: int
    repair_shops: int
    total_listings: int
    total_requests: int
    pending_verifications: int
    open_reports: int
