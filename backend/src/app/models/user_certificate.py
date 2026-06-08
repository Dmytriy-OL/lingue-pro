import uuid as uuid_pkg
from datetime import UTC, datetime
from typing import Optional, TYPE_CHECKING

from sqlalchemy import DateTime, ForeignKey, String
from sqlalchemy.orm import Mapped, mapped_column, relationship

from ..core.db.database import Base

if TYPE_CHECKING:
    from .course import Course
    from .user import User


class UserCertificate(Base):
    __tablename__ = "user_certificates"

    id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True, init=False)
    user_id: Mapped[int] = mapped_column(ForeignKey("user.id", ondelete="CASCADE"), index=True)
    course_id: Mapped[int] = mapped_column(ForeignKey("courses.id", ondelete="CASCADE"), index=True)
    
    certificate_code: Mapped[str] = mapped_column(
        String(100), 
        unique=True, 
        default_factory=lambda: str(uuid_pkg.uuid4())
    )
    awarded_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), 
        default_factory=lambda: datetime.now(UTC)
    )

    user: Mapped["User"] = relationship(back_populates="user_certificates", init=False)
    course: Mapped["Course"] = relationship(init=False)
