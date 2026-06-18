from datetime import UTC, datetime
from typing import Optional, TYPE_CHECKING
import uuid as uuid_pkg
from uuid6 import uuid7
from sqlalchemy import DateTime, ForeignKey, String, Boolean, BigInteger
from sqlalchemy.dialects.postgresql import UUID
from ..core.db.database import Base
from sqlalchemy.orm import Mapped, mapped_column, relationship

if TYPE_CHECKING:
    from .course_enrollment import CourseEnrollment
    from .course_favorite import CourseFavorite
    from .exercise_attempt import ExerciseAttempt
    from .lesson_progress import LessonProgress
    from .user_tier_subscription import UserTierSubscription
    from .user_friendship import UserFriendship
    from .user_language import UserLanguage
    from .user_xp_balance import UserXpBalance
    from .streak import Streak
    from .user_certificate import UserCertificate



class User(Base):
    __tablename__ = "user"

    id: Mapped[int] = mapped_column(autoincrement=True, primary_key=True, init=False)
    email: Mapped[str] = mapped_column(String(50), unique=True, index=True)
    name: Mapped[Optional[str]] = mapped_column(String(30), nullable=True, default=None)
    surname: Mapped[Optional[str]] = mapped_column(String(30), nullable=True, default=None)
    hashed_password: Mapped[Optional[str]] = mapped_column(String, nullable=True, default=None)
    telegram_id: Mapped[Optional[int]] = mapped_column(BigInteger, unique=True, nullable=True, default=None)
    telegram_username: Mapped[Optional[str]] = mapped_column(String(50), nullable=True, default=None)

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

    languages: Mapped[list["UserLanguage"]] = relationship(
        back_populates="user",
        cascade="all, delete-orphan",
        init=False
    )
    course_enrollments: Mapped[list["CourseEnrollment"]] = relationship(
        back_populates="user",
        cascade="all, delete-orphan",
        init=False,
    )
    user_certificates: Mapped[list["UserCertificate"]] = relationship(
        back_populates="user",
        cascade="all, delete-orphan",
        init=False,
    )

    course_favorites: Mapped[list["CourseFavorite"]] = relationship(
        back_populates="user",
        cascade="all, delete-orphan",
        init=False,
    )
    lesson_progress: Mapped[list["LessonProgress"]] = relationship(
        back_populates="user",
        cascade="all, delete-orphan",
        init=False,
    )
    exercise_attempts: Mapped[list["ExerciseAttempt"]] = relationship(
        back_populates="user",
        cascade="all, delete-orphan",
        init=False,
    )
    xp_balance: Mapped[Optional["UserXpBalance"]] = relationship(
        back_populates="user",
        cascade="all, delete-orphan",
        uselist=False,
        init=False,
    )
    streak: Mapped[Optional["Streak"]] = relationship(
        back_populates="user",
        cascade="all, delete-orphan",
        uselist=False,
        init=False,
    )
    tier_subscriptions: Mapped[list["UserTierSubscription"]] = relationship(
        back_populates="user",
        cascade="all, delete-orphan",
        init=False,
    )
    friendships: Mapped[list["UserFriendship"]] = relationship(
        foreign_keys="UserFriendship.user_id",
        cascade="all, delete-orphan",
        init=False,
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default_factory=lambda: datetime.now(UTC)
    )
    updated_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True),
        default=None,
        onupdate=lambda: datetime.now(UTC)
    )
