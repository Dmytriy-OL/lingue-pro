from sqlalchemy.orm import Mapped, relationship
from ..core.db.database import Base
from ..core.db.models import NamedEntityMixin


class Country(Base, NamedEntityMixin):
    __tablename__ = "countries"

    teachers: Mapped[list["Teacher"]] = relationship(back_populates="country",lazy="selectin")
