from datetime import UTC, datetime
from typing import Optional, TYPE_CHECKING

from sqlalchemy import DateTime, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from ..core.db.database import Base

from .course_category_link import CourseCategoryLink

if TYPE_CHECKING:
    from .course import Course


class CourseCategory(Base):
    __tablename__ = "course_categories"

    id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True, init=False)
    name: Mapped[str] = mapped_column(String(80), unique=True, index=True)
    slug: Mapped[str] = mapped_column(String(100), unique=True, index=True)
    description: Mapped[Optional[str]] = mapped_column(Text, default=None)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default_factory=lambda: datetime.now(UTC))
    updated_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True),
        default=None,
        onupdate=lambda: datetime.now(UTC),
    )

    courses: Mapped[list["Course"]] = relationship(
        secondary=lambda: CourseCategoryLink.__table__,
        back_populates="categories",
        init=False,
    )

    def __str__(self) -> str:
        return self.name
