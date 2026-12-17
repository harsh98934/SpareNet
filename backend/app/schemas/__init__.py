from app.schemas.auth import AuthResponse, ForgotPasswordRequest, LoginRequest, MessageResponse, RegisterRequest, UserOut
from app.schemas.common import CamelModel
from app.schemas.notification import NotificationListResponse, NotificationOut, SuccessResponse
from app.schemas.organization import (
    DashboardResponse,
    DashboardStats,
    OrganizationOut,
    ProfileUpdateRequest,
)
from app.schemas.part import (
    AdminPartOut,
    BulkUploadResponse,
    DeleteResponse,
    DiscoverPartsResponse,
    EnrichedPartOut,
    InventoryListResponse,
    PartCreate,
    PartOut,
    PartUpdate,
)
from app.schemas.report import (
    ActiveToggleRequest,
    AdminStatsOut,
    ReportCreate,
    ReportOut,
    ReportResolveRequest,
    VerificationUpdateRequest,
)
from app.schemas.request import RequestCreate, RequestHistoryOut, RequestOut, RequestStatusUpdate

__all__ = [
    "CamelModel",
    "LoginRequest",
    "RegisterRequest",
    "ForgotPasswordRequest",
    "MessageResponse",
    "UserOut",
    "AuthResponse",
    "OrganizationOut",
    "ProfileUpdateRequest",
    "DashboardStats",
    "DashboardResponse",
    "PartCreate",
    "PartUpdate",
    "PartOut",
    "EnrichedPartOut",
    "AdminPartOut",
    "InventoryListResponse",
    "DiscoverPartsResponse",
    "DeleteResponse",
    "BulkUploadResponse",
    "RequestCreate",
    "RequestStatusUpdate",
    "RequestHistoryOut",
    "RequestOut",
    "NotificationOut",
    "NotificationListResponse",
    "SuccessResponse",
    "ReportCreate",
    "ReportOut",
    "ReportResolveRequest",
    "VerificationUpdateRequest",
    "ActiveToggleRequest",
    "AdminStatsOut",
]
