from sqlalchemy.orm import Mapped, relationship
from sqlalchemy import DateTime, ForeignKey, String
from ..core.db.database import Base
from sqlalchemy.orm import Mapped, mapped_column, relationship
from .associations import teacher_language
from ..core.db.models import NamedEntityMixin


class TeacherLanguage(Base):
    __tablename__ = "teacher_languages"

    teacher_id: Mapped[int] = mapped_column(ForeignKey("teachers.id"), primary_key=True)
    language_id: Mapped[int] = mapped_column(ForeignKey("languages.id"), primary_key=True)
    proficiency_level: Mapped[str] = mapped_column(String(20))

    # ДОДАЙ init=False СЮДИ
    teacher: Mapped["Teacher"] = relationship(back_populates="language_links", init=False)
    language: Mapped["Language"] = relationship(back_populates="teacher_links", init=False)
