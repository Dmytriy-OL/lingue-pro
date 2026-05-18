from datetime import UTC, datetime
from typing import Optional, TYPE_CHECKING

from sqlalchemy import DateTime, Enum as SAEnum, ForeignKey, Integer, String, Text, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column, relationship

from ..core.db.database import Base
from .enums import ContentType, ExerciseType

if TYPE_CHECKING:
    from .exercise_attempt import ExerciseAttempt
    from .lesson import Lesson


class Exercise(Base):
    __tablename__ = "exercises"
    __table_args__ = (
        UniqueConstraint("lesson_id", "position", name="uq_exercises_lesson_position"),
    )

    id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True, init=False)
    lesson_id: Mapped[int] = mapped_column(ForeignKey("lessons.id", ondelete="CASCADE"), index=True)
    title: Mapped[str] = mapped_column(String(120))
    prompt: Mapped[str] = mapped_column(Text)
    exercise_type: Mapped[ExerciseType] = mapped_column(SAEnum(ExerciseType, name="exercise_type_enum"))
    content_type: Mapped[ContentType] = mapped_column(
        SAEnum(ContentType, name="exercise_content_type_enum"),
        default=ContentType.TEXT,
    )
    audio_url: Mapped[Optional[str]] = mapped_column(String(512), nullable=True, default=None)
    video_url: Mapped[Optional[str]] = mapped_column(String(512), nullable=True, default=None)
    image_url: Mapped[Optional[str]] = mapped_column(String(512), nullable=True, default=None)
    options_json: Mapped[Optional[str]] = mapped_column(Text, nullable=True, default=None)
    correct_answer: Mapped[Optional[str]] = mapped_column(Text, nullable=True, default=None)
    explanation: Mapped[Optional[str]] = mapped_column(Text, nullable=True, default=None)
    time_limit_seconds: Mapped[Optional[int]] = mapped_column(Integer, nullable=True, default=None)
    points: Mapped[int] = mapped_column(Integer, default=10)
    position: Mapped[int] = mapped_column(Integer, default=1)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default_factory=lambda: datetime.now(UTC))

    lesson: Mapped["Lesson"] = relationship(back_populates="exercises", init=False)
    attempts: Mapped[list["ExerciseAttempt"]] = relationship(
        back_populates="exercise",
        cascade="all, delete-orphan",
        init=False,
    )

    def __str__(self) -> str:
        return f"{self.exercise_type.value}: {self.title}"
