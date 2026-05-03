from sqlalchemy import String, ForeignKey, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship
from ..core.db.database import Base


class Description(Base):
    __tablename__ = "descriptions"

    id: Mapped[int] = mapped_column(primary_key=True, init=False)
    teacher_id: Mapped[int] = mapped_column(
        ForeignKey("teachers.id", ondelete="CASCADE"),
        unique=True,
        index=True
    )

    title: Mapped[str] = mapped_column(String(255))
    about_me: Mapped[str] = mapped_column(Text)
    experience: Mapped[str] = mapped_column(Text)
    motivation: Mapped[str] = mapped_column(Text)

    teacher: Mapped["Teacher"] = relationship(back_populates="description", init=False)
