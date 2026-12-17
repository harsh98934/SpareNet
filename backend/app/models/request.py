from datetime import datetime
from typing import TYPE_CHECKING

from sqlalchemy import Boolean, DateTime, ForeignKey, Integer, String, Text, func
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.session import Base
from app.utils.enums import RequestStatus, UrgencyLevel

if TYPE_CHECKING:
    from app.models.organization import Organization
    from app.models.part import Part


class PartRequest(Base):
    """Spare part request between a requester organization and an optional supplier organization."""

    __tablename__ = "part_requests"

    id: Mapped[str] = mapped_column(String(64), primary_key=True)
    part_id: Mapped[str | None] = mapped_column(
        String(64), ForeignKey("parts.id", ondelete="SET NULL"), nullable=True, index=True
    )
    requester_org_id: Mapped[str] = mapped_column(
        String(64), ForeignKey("organizations.id", ondelete="CASCADE"), nullable=False, index=True
    )
    supplier_org_id: Mapped[str | None] = mapped_column(
        String(64), ForeignKey("organizations.id", ondelete="SET NULL"), nullable=True, index=True
    )

    part_name: Mapped[str] = mapped_column(String(255), nullable=False)
    part_number: Mapped[str] = mapped_column(String(120), default="", nullable=False)
    category: Mapped[str] = mapped_column(String(100), nullable=False)
    quantity: Mapped[int] = mapped_column(Integer, default=1, nullable=False)
    preferred_brand: Mapped[str] = mapped_column(String(120), default="", nullable=False)
    specifications: Mapped[str] = mapped_column(Text, default="", nullable=False)
    urgency: Mapped[str] = mapped_column(
        String(32), default=UrgencyLevel.NORMAL.value, nullable=False, index=True
    )
    required_date: Mapped[str] = mapped_column(String(32), nullable=False)
    description: Mapped[str] = mapped_column(Text, default="", nullable=False)

    status: Mapped[str] = mapped_column(
        String(32), default=RequestStatus.PENDING.value, nullable=False, index=True
    )
    has_active_reservation: Mapped[bool] = mapped_column(
        Boolean, default=False, server_default="false", nullable=False
    )
    supplier_response: Mapped[str] = mapped_column(Text, default="", nullable=False)
    alternative_suggestion: Mapped[str | None] = mapped_column(Text, nullable=True)

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False, index=True
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now(), nullable=False
    )

    requester: Mapped["Organization"] = relationship(
        foreign_keys=[requester_org_id], back_populates="outgoing_requests"
    )
    supplier: Mapped["Organization | None"] = relationship(
        foreign_keys=[supplier_org_id], back_populates="incoming_requests"
    )
    part: Mapped["Part | None"] = relationship(back_populates="requests")
    history: Mapped[list["RequestStatusHistory"]] = relationship(
        back_populates="request",
        order_by="RequestStatusHistory.timestamp.asc()",
        cascade="all, delete-orphan",
    )


class RequestStatusHistory(Base):
    """Audit trail entry for a part request's status transitions."""

    __tablename__ = "request_status_history"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    request_id: Mapped[str] = mapped_column(
        String(64), ForeignKey("part_requests.id", ondelete="CASCADE"), nullable=False, index=True
    )
    status: Mapped[str] = mapped_column(String(32), nullable=False)
    timestamp: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )
    note: Mapped[str] = mapped_column(Text, default="", nullable=False)

    request: Mapped["PartRequest"] = relationship(back_populates="history")
