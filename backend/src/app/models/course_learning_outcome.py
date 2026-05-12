from typing import TYPE_CHECKING

from sqlalchemy import ForeignKey, Integer, String, Text, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column, relationship

from ..core.db.database import Base

if TYPE_CHECKING:
    from .course import Course


class CourseLearningOutcome(Base):
    __tablename__ = "course_learning_outcomes"
    __table_args__ = (
        UniqueConstraint("course_id", "position", name="uq_course_learning_outcomes_course_position"),
    )

    id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True, init=False)
    course_id: Mapped[int] = mapped_column(ForeignKey("courses.id", ondelete="CASCADE"), index=True)
    title: Mapped[str] = mapped_column(String(160))
    description: Mapped[str | None] = mapped_column(Text, default=None)
    position: Mapped[int] = mapped_column(Integer, default=1)

    course: Mapped["Course"] = relationship(back_populates="learning_outcomes", init=False)

    def __str__(self) -> str:
        return self.title
