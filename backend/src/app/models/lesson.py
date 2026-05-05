from datetime import UTC, datetime
from typing import Optional, TYPE_CHECKING

from sqlalchemy import DateTime, Enum as SAEnum, ForeignKey, Integer, String, Text, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column, relationship

from ..core.db.database import Base
from .enums import ContentType

if TYPE_CHECKING:
    from .course import Course
    from .course_unit import CourseUnit
    from .exercise import Exercise
    from .lesson_progress import LessonProgress


class Lesson(Base):
    __tablename__ = "lessons"
    __table_args__ = (
        UniqueConstraint("course_id", "position", name="uq_lessons_course_position"),
    )

    id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True, init=False)
    course_id: Mapped[int] = mapped_column(ForeignKey("courses.id", ondelete="CASCADE"), index=True)
    title: Mapped[str] = mapped_column(String(120))
    objective: Mapped[str] = mapped_column(Text)
    unit_id: Mapped[Optional[int]] = mapped_column(ForeignKey("course_units.id", ondelete="SET NULL"), index=True, default=None)
    summary: Mapped[Optional[str]] = mapped_column(String(500), nullable=True, default=None)
    theory_text: Mapped[Optional[str]] = mapped_column(Text, nullable=True, default=None)
    rules_text: Mapped[Optional[str]] = mapped_column(Text, nullable=True, default=None)
    examples_text: Mapped[Optional[str]] = mapped_column(Text, nullable=True, default=None)
    content_type: Mapped[ContentType] = mapped_column(
        SAEnum(ContentType, name="lesson_content_type_enum"),
        default=ContentType.MIXED,
    )
    image_url: Mapped[Optional[str]] = mapped_column(String(512), nullable=True, default=None)
    video_url: Mapped[Optional[str]] = mapped_column(String(512), nullable=True, default=None)
    audio_url: Mapped[Optional[str]] = mapped_column(String(512), nullable=True, default=None)
    transcript: Mapped[Optional[str]] = mapped_column(Text, nullable=True, default=None)
    materials_json: Mapped[Optional[str]] = mapped_column(Text, nullable=True, default=None)
    position: Mapped[int] = mapped_column(Integer, default=1)
    xp_reward: Mapped[int] = mapped_column(Integer, default=30)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default_factory=lambda: datetime.now(UTC))

    course: Mapped["Course"] = relationship(back_populates="lessons", init=False)
    unit: Mapped[Optional["CourseUnit"]] = relationship(back_populates="lessons", init=False)
    exercises: Mapped[list["Exercise"]] = relationship(
        back_populates="lesson",
        cascade="all, delete-orphan",
        order_by="Exercise.position",
        init=False,
    )
    progress_entries: Mapped[list["LessonProgress"]] = relationship(
        back_populates="lesson",
        cascade="all, delete-orphan",
        init=False,
    )

    def __str__(self) -> str:
        return f"Lesson {self.position}: {self.title}"
