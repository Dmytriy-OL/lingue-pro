from datetime import UTC, datetime
from typing import Optional
import uuid as uuid_pkg
from uuid6 import uuid7
from sqlalchemy import DateTime, ForeignKey, String, Boolean, Integer
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship
from .associations import teacher_language
from ..core.db.database import Base


class Teacher(Base):
    __tablename__ = "teachers"

    id: Mapped[int] = mapped_column(autoincrement=True, primary_key=True, init=False)
    email: Mapped[str] = mapped_column(String(50), unique=True, index=True)
    name: Mapped[Optional[str]] = mapped_column(String(30), nullable=True, default=None)
    surname: Mapped[Optional[str]] = mapped_column(String(30), nullable=True, default=None)
    hashed_password: Mapped[Optional[str]] = mapped_column(String, nullable=True, default=None)

    country_of_birth_id: Mapped[Optional[int]] = mapped_column(
        ForeignKey("countries.id"), nullable=True, default=None
    )

    country: Mapped[Optional["Country"]] = relationship(
        back_populates="teachers",
        init=False,
        lazy="selectin"
    )

    language_links: Mapped[list["TeacherLanguage"]] = relationship(
        back_populates="teacher",
        cascade="all, delete-orphan",
        init=False
    )
    certificates: Mapped[list["Certificate"]] = relationship(
        back_populates="teacher",
        cascade="all, delete-orphan",
        init=False
    )
    educations: Mapped[list["Education"]] = relationship(
        back_populates="teacher",
        cascade="all, delete-orphan",
        init=False
    )
    description: Mapped["Description"] = relationship(
        back_populates="teacher",
        uselist=False,
        init=False
    )
    prices: Mapped[list["Price"]] = relationship(
        back_populates="teacher",
        cascade="all, delete-orphan",
        init=False
    )
    registration_step: Mapped[Optional[int]] = mapped_column(Integer, default=1)

    verification_token: Mapped[Optional[str]] = mapped_column(String, nullable=True, index=True, default=None)
    token_expires_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True, default=None)

    is_email_verified: Mapped[bool] = mapped_column(Boolean, default=False)
    registration_completed_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), default=None)

    profile_image_url: Mapped[str] = mapped_column(String, default="https://profileimageurl.com")
    uuid: Mapped[uuid_pkg.UUID] = mapped_column(UUID(as_uuid=True), default_factory=uuid7, unique=True, init=False)

    is_deleted: Mapped[bool] = mapped_column(Boolean, default=False, index=True)
    deleted_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), default=None)
    is_superuser: Mapped[bool] = mapped_column(Boolean, default=False)

    tier_id: Mapped[Optional[int]] = mapped_column(ForeignKey("tier.id"), index=True, default=None)

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default_factory=lambda: datetime.now(UTC)
    )
    updated_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True),
        default=None,
        onupdate=lambda: datetime.now(UTC)
    )
