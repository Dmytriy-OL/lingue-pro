from datetime import UTC, datetime
from typing import Optional, TYPE_CHECKING

from sqlalchemy import DateTime, Enum as SAEnum, Float, ForeignKey, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from ..core.db.database import Base
from ..core.db.enams import LanguageLevel, StudyGoal
from .enums import CourseStatus
from .course_category_link import CourseCategoryLink

if TYPE_CHECKING:
    from .course_category import CourseCategory
    from .course_enrollment import CourseEnrollment
    from .course_favorite import CourseFavorite
    from .course_learning_outcome import CourseLearningOutcome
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
    image_url: Mapped[Optional[str]] = mapped_column(String(500), default=None)
    certificate_url: Mapped[Optional[str]] = mapped_column(String(500), nullable=True, default=None)
    status: Mapped[CourseStatus] = mapped_column(
        SAEnum(CourseStatus, name="course_status_enum"),
        default=CourseStatus.DRAFT,
    )
    estimated_hours: Mapped[int] = mapped_column(Integer, default=10)
    difficulty_score: Mapped[int] = mapped_column(Integer, default=1)
    price: Mapped[float] = mapped_column(Float, default=0.0)
    is_premium: Mapped[bool] = mapped_column(default=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default_factory=lambda: datetime.now(UTC))
    updated_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True),
        default=None,
        onupdate=lambda: datetime.now(UTC),
    )

    language: Mapped["Language"] = relationship(init=False)
    categories: Mapped[list["CourseCategory"]] = relationship(
        secondary=lambda: CourseCategoryLink.__table__,
        back_populates="courses",
        init=False,
    )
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
    learning_outcomes: Mapped[list["CourseLearningOutcome"]] = relationship(
        back_populates="course",
        cascade="all, delete-orphan",
        order_by="CourseLearningOutcome.position",
        init=False,
    )
    favorites: Mapped[list["CourseFavorite"]] = relationship(
        back_populates="course",
        cascade="all, delete-orphan",
        init=False,
    )

    def __str__(self) -> str:
        return f"{self.title} [{self.level.value}]"