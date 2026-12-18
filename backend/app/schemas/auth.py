from datetime import datetime
from enum import Enum

from pydantic import EmailStr, Field, field_validator, model_validator

from app.schemas.common import CamelModel
from app.utils.distance import is_valid_coordinate_pair
from app.utils.enums import PartVisibility, UserRole, VerificationStatus


class PublicOrganizationType(str, Enum):
    FACTORY = "FACTORY"
    DEALER = "DEALER"
    REPAIR_SHOP = "REPAIR_SHOP"


class LoginRequest(CamelModel):
    email: EmailStr
    password: str = Field(min_length=1)


class RegisterRequest(CamelModel):
    name: str = Field(min_length=1, max_length=255)
    contact_person: str = Field(min_length=1, max_length=255)
    email: EmailStr
    phone: str = Field(min_length=5, max_length=50)
    password: str = Field(min_length=6, max_length=72)
    type: PublicOrganizationType
    address: str = Field(min_length=1, max_length=500)
    city: str = Field(min_length=1, max_length=120)
    industrial_area: str = Field(min_length=1, max_length=255)
    lat: float = Field(ge=-90, le=90)
    lng: float = Field(ge=-180, le=180)

    @field_validator("password")
    @classmethod
    def validate_password_byte_length(cls, value: str) -> str:
        if len(value.encode("utf-8")) > 72:
            raise ValueError("Password must not exceed 72 bytes when UTF-8 encoded.")
        return value

    @model_validator(mode="after")
    def validate_coordinates(self) -> "RegisterRequest":
        if not is_valid_coordinate_pair(self.lat, self.lng):
            raise ValueError("Please select a valid facility location on the map.")
        return self


class ForgotPasswordRequest(CamelModel):
    email: EmailStr


class MessageResponse(CamelModel):
    message: str


class UserOut(CamelModel):
    """Public/session representation of an authenticated Organization or Admin (no password_hash)."""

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
    role: UserRole | str
    default_visibility: PartVisibility | str
    created_at: datetime


class AuthResponse(CamelModel):
    token: str
    user: UserOut
