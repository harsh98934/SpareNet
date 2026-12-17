from datetime import datetime
from typing import TYPE_CHECKING

from sqlalchemy import DateTime, ForeignKey, String, Text, func
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.session import Base
from app.utils.enums import ReportStatus

if TYPE_CHECKING:
    from app.models.organization import Organization
    from app.models.part import Part


class Report(Base):
    """Moderation report submitted by an organization against a part listing."""

    __tablename__ = "reports"

    id: Mapped[str] = mapped_column(String(64), primary_key=True)
    part_id: Mapped[str | None] = mapped_column(
        String(64), ForeignKey("parts.id", ondelete="SET NULL"), nullable=True, index=True
    )
    part_name: Mapped[str] = mapped_column(String(255), nullable=False)
    part_number: Mapped[str] = mapped_column(String(120), default="", nullable=False)
    supplier_org_id: Mapped[str] = mapped_column(
        String(64), ForeignKey("organizations.id", ondelete="CASCADE"), nullable=False, index=True
    )
    reported_by_org_id: Mapped[str] = mapped_column(
        String(64), ForeignKey("organizations.id", ondelete="CASCADE"), nullable=False, index=True
    )
    reason: Mapped[str] = mapped_column(String(255), nullable=False)
    details: Mapped[str] = mapped_column(Text, default="", nullable=False)
    status: Mapped[str] = mapped_column(
        String(32), default=ReportStatus.OPEN.value, nullable=False, index=True
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False, index=True
    )

    part: Mapped["Part | None"] = relationship(back_populates="reports")
    supplier_org: Mapped["Organization"] = relationship(foreign_keys=[supplier_org_id])
    reporter_org: Mapped["Organization"] = relationship(foreign_keys=[reported_by_org_id])
