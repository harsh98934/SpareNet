from datetime import datetime
from typing import TYPE_CHECKING

from sqlalchemy import Boolean, DateTime, Float, String, func
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.session import Base
from app.utils.enums import PartVisibility, UserRole, VerificationStatus

if TYPE_CHECKING:
    from app.models.notification import Notification
    from app.models.part import Part
    from app.models.request import PartRequest


class Organization(Base):
    """Registered industrial organization (Factory, Dealer, Repair Shop) or Admin."""

    __tablename__ = "organizations"

    id: Mapped[str] = mapped_column(String(64), primary_key=True)
    name: Mapped[str] = mapped_column(String(255), nullable=False)
    type: Mapped[str] = mapped_column(String(32), nullable=False, index=True)
    contact_person: Mapped[str] = mapped_column(String(255), nullable=False)
    email: Mapped[str] = mapped_column(String(255), unique=True, index=True, nullable=False)
    phone: Mapped[str] = mapped_column(String(50), nullable=False)
    password_hash: Mapped[str] = mapped_column(String(255), nullable=False)

    address: Mapped[str] = mapped_column(String(500), nullable=False)
    city: Mapped[str] = mapped_column(String(120), nullable=False, index=True)
    industrial_area: Mapped[str] = mapped_column(String(255), nullable=False, index=True)
    lat: Mapped[float] = mapped_column(Float, nullable=False)
    lng: Mapped[float] = mapped_column(Float, nullable=False)

    verification_status: Mapped[str] = mapped_column(
        String(32), default=VerificationStatus.PENDING.value, nullable=False, index=True
    )
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False, index=True)
    role: Mapped[str] = mapped_column(
        String(32), default=UserRole.ORGANIZATION.value, nullable=False, index=True
    )
    default_visibility: Mapped[str] = mapped_column(
        String(32), default=PartVisibility.PUBLIC.value, nullable=False
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )

    parts: Mapped[list["Part"]] = relationship(
        back_populates="organization", cascade="all, delete-orphan"
    )
    outgoing_requests: Mapped[list["PartRequest"]] = relationship(
        foreign_keys="PartRequest.requester_org_id", back_populates="requester"
    )
    incoming_requests: Mapped[list["PartRequest"]] = relationship(
        foreign_keys="PartRequest.supplier_org_id", back_populates="supplier"
    )
    notifications: Mapped[list["Notification"]] = relationship(
        back_populates="organization", cascade="all, delete-orphan"
    )
