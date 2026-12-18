from datetime import datetime

from pydantic import Field, field_validator, model_validator

from app.schemas.common import CamelModel
from app.utils.enums import PART_CATEGORIES, PartAvailability, PartVisibility
from app.utils.image_url import resolve_part_image_url


class SupplierSummaryOut(CamelModel):
    id: str
    name: str
    type: str
    city: str
    industrial_area: str
    address: str
    contact_person: str
    phone: str
    email: str
    lat: float
    lng: float
    verification_status: str


class PartBase(CamelModel):
    name: str = Field(min_length=1, max_length=255)
    part_number: str = Field(min_length=1, max_length=120)
    category: str = Field(min_length=1, max_length=100)
    brand: str = Field(min_length=1, max_length=120)
    model: str = Field(default="", max_length=120)
    specifications: str = Field(default="")
    quantity: int = Field(ge=0)
    price: float = Field(ge=0)
    visibility: PartVisibility = PartVisibility.PUBLIC
    description: str = Field(default="")
    image_url: str = Field(default="")

    @field_validator("category")
    @classmethod
    def validate_category(cls, value: str) -> str:
        if value not in PART_CATEGORIES:
            raise ValueError(f"Invalid category '{value}'.")
        return value


class PartCreate(PartBase):
    availability: PartAvailability | None = None


class PartUpdate(CamelModel):
    name: str | None = Field(default=None, min_length=1, max_length=255)
    part_number: str | None = Field(default=None, min_length=1, max_length=120)
    category: str | None = Field(default=None, min_length=1, max_length=100)
    brand: str | None = Field(default=None, min_length=1, max_length=120)
    model: str | None = Field(default=None, max_length=120)
    specifications: str | None = None
    quantity: int | None = Field(default=None, ge=0)
    price: float | None = Field(default=None, ge=0)
    availability: PartAvailability | None = None
    visibility: PartVisibility | None = None
    description: str | None = None
    image_url: str | None = None

    @field_validator("category")
    @classmethod
    def validate_category(cls, value: str | None) -> str | None:
        if value is not None and value not in PART_CATEGORIES:
            raise ValueError(f"Invalid category '{value}'.")
        return value


class PartOut(CamelModel):
    id: str
    name: str
    part_number: str
    category: str
    brand: str
    model: str
    specifications: str
    quantity: int
    reserved_quantity: int = 0
    available_quantity: int = 0
    price: float
    availability: str
    visibility: str
    description: str
    image_url: str | None = ""
    organization_id: str
    created_at: datetime
    updated_at: datetime

    @model_validator(mode="after")
    def ensure_resolved_image_url(self) -> "PartOut":
        self.image_url = resolve_part_image_url(
            self.image_url, category=self.category, name=self.name
        )
        return self


class EnrichedPartOut(PartOut):
    supplier: SupplierSummaryOut | None = None
    distance_km: float | None = None
    is_own_listing: bool = False


class AdminPartOut(PartOut):
    organization_name: str


class InventoryListResponse(CamelModel):
    items: list[PartOut]
    total: int
    page: int
    total_pages: int


class DiscoverPartsResponse(CamelModel):
    items: list[EnrichedPartOut]
    total: int
    page: int
    total_pages: int
    brands: list[str]
    locations: list[str]


class DeleteResponse(CamelModel):
    success: bool = True
    id: str


class BulkUploadResponse(CamelModel):
    imported_count: int
    failed_count: int
    items: list[PartOut]
