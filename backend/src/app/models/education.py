from sqlalchemy.orm import Mapped, mapped_column, relationship
from sqlalchemy import ForeignKey, String
from ..core.db.database import Base
from typing import Optional


class Education(Base):
    __tablename__ = "educations"

    id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True, init=False)
    teacher_id: Mapped[int] = mapped_column(ForeignKey("teachers.id", ondelete="CASCADE"), index=True)

    university: Mapped[str] = mapped_column(String(255))
    degree: Mapped[str] = mapped_column(String(255))
    specialty: Mapped[str] = mapped_column(String(300))

    start_year: Mapped[Optional[int]] = mapped_column(nullable=True, default=None)
    end_year: Mapped[Optional[int]] = mapped_column(nullable=True, default=None)
    is_current: Mapped[bool] = mapped_column(default=False)

    diploma_file: Mapped[Optional[str]] = mapped_column(String(500), nullable=True, default=None)

    teacher: Mapped["Teacher"] = relationship(back_populates="educations", init=False)
