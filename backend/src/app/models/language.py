from sqlalchemy.orm import Mapped, relationship
from ..core.db.database import Base
from .associations import teacher_language
from ..core.db.models import NamedEntityMixin


class Language(Base, NamedEntityMixin):
    __tablename__ = "languages"

    user_links: Mapped[list["UserLanguage"]] = relationship(
        back_populates="language",
        init=False
    )

    teacher_links: Mapped[list["TeacherLanguage"]] = relationship(
        back_populates="language",
        init=False
    )

    def __str__(self):
        return f"{self.id} — {self.name_uk} / {self.name_en} ({self.iso_code})"
