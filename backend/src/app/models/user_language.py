from sqlalchemy.orm import Mapped, relationship
from sqlalchemy import DateTime, ForeignKey, String
from ..core.db.database import Base
from sqlalchemy.orm import Mapped, mapped_column, relationship
from .associations import teacher_language
from ..core.db.models import NamedEntityMixin
import enum
from sqlalchemy import Column, Integer, String, ForeignKey, DateTime, Enum
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from typing import Optional
from datetime import UTC, datetime


class UserLanguage(Base):
    __tablename__ = "user_languages"

    # 1. Поля БЕЗ дефолтів (спочатку)
    user_id: Mapped[int] = mapped_column(ForeignKey("user.id", ondelete="CASCADE"), primary_key=True)
    language_id: Mapped[int] = mapped_column(ForeignKey("languages.id", ondelete="CASCADE"), primary_key=True)
    level: Mapped[str] = mapped_column(String(20), nullable=False)

    # 2. Поля З дефолтами (потім)
    study_goal: Mapped[Optional[str]] = mapped_column(String, nullable=True, default=None)
    preferred_hours_per_week: Mapped[int] = mapped_column(Integer, default=2)

    # 3. Поля, виключені з ініціалізації (init=False)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        init=False
    )

    user: Mapped["User"] = relationship(back_populates="languages", init=False)
    language: Mapped["Language"] = relationship(back_populates="user_links", init=False)

    def __str__(self):
        try:
            # Спробуємо вивести красиво, якщо зв'язки завантажені
            return f"{self.user.name} studies {self.language.name} ({self.level})"
        except Exception:
            # Якщо зв'язки не підтягнулися, виводимо ID (безпечний варіант)
            return f"User ID {self.user_id} studies Language ID {self.language_id}"
