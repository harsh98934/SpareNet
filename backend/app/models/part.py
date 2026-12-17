from datetime import datetime
from typing import TYPE_CHECKING

from sqlalchemy import CheckConstraint, DateTime, Float, ForeignKey, Integer, String, Text, func
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.session import Base
from app.utils.enums import PartAvailability, PartVisibility

if TYPE_CHECKING:
    from app.models.organization import Organization
    from app.models.report import Report
    from app.models.request import PartRequest


class Part(Base):
    """Spare part listing belonging to an organization's inventory."""

    __tablename__ = "parts"
    __table_args__ = (
        CheckConstraint("quantity >= 0", name="ck_parts_quantity_non_negative"),
        CheckConstraint("reserved_quantity >= 0", name="ck_parts_reserved_non_negative"),
        CheckConstraint("reserved_quantity <= quantity", name="ck_parts_reserved_lte_quantity"),
    )

    id: Mapped[str] = mapped_column(String(64), primary_key=True)
    organization_id: Mapped[str] = mapped_column(
        String(64), ForeignKey("organizations.id", ondelete="CASCADE"), nullable=False, index=True
    )
    name: Mapped[str] = mapped_column(String(255), nullable=False, index=True)
    part_number: Mapped[str] = mapped_column(String(120), nullable=False, index=True)
    category: Mapped[str] = mapped_column(String(100), nullable=False, index=True)
    brand: Mapped[str] = mapped_column(String(120), nullable=False, index=True)
    model: Mapped[str] = mapped_column(String(120), default="", nullable=False)
    specifications: Mapped[str] = mapped_column(Text, default="", nullable=False)
    quantity: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    reserved_quantity: Mapped[int] = mapped_column(
        Integer, default=0, server_default="0", nullable=False
    )
    price: Mapped[float] = mapped_column(Float, default=0.0, nullable=False)
    availability: Mapped[str] = mapped_column(
        String(32), default=PartAvailability.AVAILABLE.value, nullable=False, index=True
    )
    visibility: Mapped[str] = mapped_column(
        String(32), default=PartVisibility.PUBLIC.value, nullable=False, index=True
    )
    description: Mapped[str] = mapped_column(Text, default="", nullable=False)
    image_url: Mapped[str] = mapped_column(Text, default="", nullable=False)

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now(), nullable=False, index=True
    )

    organization: Mapped["Organization"] = relationship(back_populates="parts")
    requests: Mapped[list["PartRequest"]] = relationship(
        back_populates="part", passive_deletes=True
    )
    reports: Mapped[list["Report"]] = relationship(
        back_populates="part", passive_deletes=True
    )

    @property
    def available_quantity(self) -> int:
        """Unreserved stock available for new requests and reservations."""
        return max(0, self.quantity - self.reserved_quantity)
