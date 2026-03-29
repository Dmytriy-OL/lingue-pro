from sqlalchemy.orm import Mapped, mapped_column, relationship
from sqlalchemy import ForeignKey, String, Text, Integer
from ..core.db.database import Base
from typing import Optional


class Certificate(Base):
    __tablename__ = "certificates"

    id: Mapped[int] = mapped_column(primary_key=True, init=False)
    teacher_id: Mapped[int] = mapped_column(ForeignKey("teachers.id", ondelete="CASCADE"), index=True)

    title: Mapped[str] = mapped_column(String(255))
    description: Mapped[Optional[str]] = mapped_column(Text, nullable=True)

    year_of_receipt: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)

    certificate_file: Mapped[Optional[str]] = mapped_column(String(500), nullable=True)

    teacher: Mapped["Teacher"] = relationship(back_populates="certificates", init=False)
