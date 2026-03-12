from sqlalchemy.orm import Mapped, relationship
from ..core.db.database import Base
from .associations import teacher_language
from ..core.db.models import NamedEntityMixin


class Language(Base, NamedEntityMixin):
    __tablename__ = "languages"

    teachers: Mapped[list["Teacher"]] = relationship(
        secondary=teacher_language,
        back_populates="languages_spoken"
    )
