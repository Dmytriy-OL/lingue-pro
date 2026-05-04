from datetime import UTC, datetime
from typing import Optional, TYPE_CHECKING

from sqlalchemy import Boolean, DateTime, ForeignKey, Integer, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from ..core.db.database import Base

if TYPE_CHECKING:
    from .exercise import Exercise
    from .user import User


class ExerciseAttempt(Base):
    __tablename__ = "exercise_attempts"

    id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True, init=False)
    user_id: Mapped[int] = mapped_column(ForeignKey("user.id", ondelete="CASCADE"), index=True)
    exercise_id: Mapped[int] = mapped_column(ForeignKey("exercises.id", ondelete="CASCADE"), index=True)
    answer: Mapped[Optional[str]] = mapped_column(Text, nullable=True, default=None)
    is_correct: Mapped[Optional[bool]] = mapped_column(Boolean, nullable=True, default=None)
    score: Mapped[int] = mapped_column(Integer, default=0)
    time_spent_seconds: Mapped[Optional[int]] = mapped_column(Integer, nullable=True, default=None)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default_factory=lambda: datetime.now(UTC))

    user: Mapped["User"] = relationship(back_populates="exercise_attempts", init=False)
    exercise: Mapped["Exercise"] = relationship(back_populates="attempts", init=False)

    def __str__(self) -> str:
        return f"User {self.user_id} exercise {self.exercise_id}: {self.score}"
