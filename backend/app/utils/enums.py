from enum import Enum


class UserRole(str, Enum):
    ORGANIZATION = "ORGANIZATION"
    ADMIN = "ADMIN"


class OrganizationType(str, Enum):
    FACTORY = "FACTORY"
    DEALER = "DEALER"
    REPAIR_SHOP = "REPAIR_SHOP"
    ADMIN = "ADMIN"


class VerificationStatus(str, Enum):
    PENDING = "PENDING"
    VERIFIED = "VERIFIED"
    REJECTED = "REJECTED"


class PartVisibility(str, Enum):
    PUBLIC = "PUBLIC"
    NETWORK_ONLY = "NETWORK_ONLY"
    PRIVATE = "PRIVATE"


class PartAvailability(str, Enum):
    AVAILABLE = "AVAILABLE"
    LOW_STOCK = "LOW_STOCK"
    OUT_OF_STOCK = "OUT_OF_STOCK"


PART_CATEGORIES = [
    "Bearings",
    "Motors",
    "Sensors",
    "Belts",
    "Valves",
    "Electrical Components",
    "Pumps",
    "Mechanical Components",
    "Other",
]


class RequestStatus(str, Enum):
    PENDING = "PENDING"
    ACCEPTED = "ACCEPTED"
    REJECTED = "REJECTED"
    RESERVED = "RESERVED"
    IN_PROGRESS = "IN_PROGRESS"
    FULFILLED = "FULFILLED"
    CANCELLED = "CANCELLED"


SUPPLIER_NEXT_STATUSES = {
    RequestStatus.PENDING: [RequestStatus.ACCEPTED, RequestStatus.REJECTED],
    RequestStatus.ACCEPTED: [RequestStatus.RESERVED],
    RequestStatus.RESERVED: [RequestStatus.IN_PROGRESS],
    RequestStatus.IN_PROGRESS: [RequestStatus.FULFILLED],
    RequestStatus.REJECTED: [],
    RequestStatus.FULFILLED: [],
    RequestStatus.CANCELLED: [],
}

REQUESTER_CANCELLABLE_STATUSES = [
    RequestStatus.PENDING,
    RequestStatus.ACCEPTED,
    RequestStatus.RESERVED,
]

ACTIVE_REQUEST_STATUSES = [
    RequestStatus.PENDING,
    RequestStatus.ACCEPTED,
    RequestStatus.RESERVED,
    RequestStatus.IN_PROGRESS,
]

INACTIVE_REQUEST_STATUSES = [
    RequestStatus.REJECTED,
    RequestStatus.CANCELLED,
    RequestStatus.FULFILLED,
]


class UrgencyLevel(str, Enum):
    NORMAL = "NORMAL"
    HIGH = "HIGH"
    CRITICAL = "CRITICAL"


class ReportStatus(str, Enum):
    OPEN = "OPEN"
    RESOLVED = "RESOLVED"
    DISMISSED = "DISMISSED"


def compute_part_availability(quantity: int) -> str:
    """Compute part availability status from stock quantity."""
    qty = int(quantity or 0)
    if qty <= 0:
        return PartAvailability.OUT_OF_STOCK.value
    if qty <= 4:
        return PartAvailability.LOW_STOCK.value
    return PartAvailability.AVAILABLE.value
