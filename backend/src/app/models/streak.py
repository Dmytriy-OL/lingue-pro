from datetime import UTC, datetime, date
from typing import Optional, TYPE_CHECKING

from sqlalchemy import Date, DateTime, ForeignKey, Integer
from sqlalchemy.orm import Mapped, mapped_column, relationship

from ..core.db.database import Base

if TYPE_CHECKING:
    from .user import User
    from .lesson import Lesson


class Streak(Base):
    __tablename__ = "streaks"

    id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True, init=False)
    user_id: Mapped[int] = mapped_column(ForeignKey("user.id", ondelete="CASCADE"), unique=True)
    current_streak: Mapped[int] = mapped_column(Integer, default=0)
    longest_streak: Mapped[int] = mapped_column(Integer, default=0)
    
    # Останнє заняття, яке зарахувалося в серію
    last_lesson_id: Mapped[Optional[int]] = mapped_column(ForeignKey("lessons.id", ondelete="SET NULL"), default=None)
    
    # Дата останньої активності (потрібна для перевірки, чи не перервалася серія)
    last_activity_date: Mapped[Optional[date]] = mapped_column(Date, nullable=True, default=None)

    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), 
        default_factory=lambda: datetime.now(UTC),
        onupdate=lambda: datetime.now(UTC)
    )

    user: Mapped["User"] = relationship(back_populates="streak", init=False)
    last_lesson: Mapped[Optional["Lesson"]] = relationship(init=False)
