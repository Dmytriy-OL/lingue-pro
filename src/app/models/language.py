from sqlalchemy.orm import Mapped, relationship
from ..core.db.database import Base
from .associations import teacher_language
from ..core.db.models import NamedEntityMixin


class Language(Base, NamedEntityMixin):
    __tablename__ = "languages"

    teacher_links: Mapped[list["TeacherLanguage"]] = relationship(
        back_populates="language",
        init=False
    )