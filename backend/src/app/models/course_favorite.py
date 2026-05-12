from datetime import UTC, datetime
from typing import TYPE_CHECKING

from sqlalchemy import DateTime, ForeignKey, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column, relationship

from ..core.db.database import Base

if TYPE_CHECKING:
    from .course import Course
    from .user import User


class CourseFavorite(Base):
    __tablename__ = "course_favorites"
    __table_args__ = (
        UniqueConstraint("user_id", "course_id", name="uq_course_favorites_user_course"),
    )

    id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True, init=False)
    user_id: Mapped[int] = mapped_column(ForeignKey("user.id", ondelete="CASCADE"), index=True)
    course_id: Mapped[int] = mapped_column(ForeignKey("courses.id", ondelete="CASCADE"), index=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default_factory=lambda: datetime.now(UTC))

    user: Mapped["User"] = relationship(back_populates="course_favorites", init=False)
    course: Mapped["Course"] = relationship(back_populates="favorites", init=False)
