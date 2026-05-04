from datetime import UTC, datetime
from typing import Optional, TYPE_CHECKING

from sqlalchemy import DateTime, Enum as SAEnum, Float, ForeignKey, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from ..core.db.database import Base
from ..core.db.enams import LanguageLevel, StudyGoal
from .enums import CourseStatus

if TYPE_CHECKING:
    from .course_enrollment import CourseEnrollment
    from .course_unit import CourseUnit
    from .language import Language
    from .lesson import Lesson


class Course(Base):
    __tablename__ = "courses"

    id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True, init=False)
    language_id: Mapped[int] = mapped_column(ForeignKey("languages.id", ondelete="CASCADE"), index=True)
    title: Mapped[str] = mapped_column(String(120))
    description: Mapped[str] = mapped_column(Text)
    level: Mapped[LanguageLevel] = mapped_column(SAEnum(LanguageLevel, name="course_level_enum"))
    study_goal: Mapped[StudyGoal] = mapped_column(SAEnum(StudyGoal, name="course_study_goal_enum"))
    status: Mapped[CourseStatus] = mapped_column(
        SAEnum(CourseStatus, name="course_status_enum"),
        default=CourseStatus.DRAFT,
    )
    estimated_hours: Mapped[int] = mapped_column(Integer, default=10)
    price: Mapped[float] = mapped_column(Float, default=0.0)
    is_premium: Mapped[bool] = mapped_column(default=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default_factory=lambda: datetime.now(UTC))
    updated_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True),
        default=None,
        onupdate=lambda: datetime.now(UTC),
    )

    language: Mapped["Language"] = relationship(init=False)
    units: Mapped[list["CourseUnit"]] = relationship(
        back_populates="course",
        cascade="all, delete-orphan",
        order_by="CourseUnit.position",
        init=False,
    )
    lessons: Mapped[list["Lesson"]] = relationship(
        back_populates="course",
        cascade="all, delete-orphan",
        order_by="Lesson.position",
        init=False,
    )
    enrollments: Mapped[list["CourseEnrollment"]] = relationship(
        back_populates="course",
        cascade="all, delete-orphan",
        init=False,
    )

    def __str__(self) -> str:
        return f"{self.title} [{self.level.value}]"