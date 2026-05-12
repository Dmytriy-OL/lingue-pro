from typing import TYPE_CHECKING

from sqlalchemy import ForeignKey, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column, relationship

from ..core.db.database import Base

if TYPE_CHECKING:
    from .course import Course
    from .course_category import CourseCategory


class CourseCategoryLink(Base):
    __tablename__ = "course_category_links"
    __table_args__ = (
        UniqueConstraint("course_id", "category_id", name="uq_course_category_links_course_category"),
    )

    id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True, init=False)
    course_id: Mapped[int] = mapped_column(ForeignKey("courses.id", ondelete="CASCADE"), index=True)
    category_id: Mapped[int] = mapped_column(ForeignKey("course_categories.id", ondelete="CASCADE"), index=True)

    course: Mapped["Course"] = relationship(init=False)
    category: Mapped["CourseCategory"] = relationship(init=False)

    def __str__(self) -> str:
        return f"Course {self.course_id} → Category {self.category_id}"
