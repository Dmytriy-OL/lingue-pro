from datetime import UTC, datetime
from typing import TYPE_CHECKING

from sqlalchemy import CheckConstraint, DateTime, ForeignKey, String, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column, relationship

from ..core.db.database import Base

if TYPE_CHECKING:
    from .user import User


class UserFriendship(Base):
    __tablename__ = "user_friendships"

    id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True, init=False)
    user_id: Mapped[int] = mapped_column(ForeignKey("user.id", ondelete="CASCADE"), index=True)
    friend_id: Mapped[int] = mapped_column(ForeignKey("user.id", ondelete="CASCADE"), index=True)
    status: Mapped[str] = mapped_column(String(20), default="accepted", index=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default_factory=lambda: datetime.now(UTC))
    updated_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True),
        default=None,
        onupdate=lambda: datetime.now(UTC),
    )

    user: Mapped["User"] = relationship(foreign_keys=[user_id], init=False)
    friend: Mapped["User"] = relationship(foreign_keys=[friend_id], init=False)

    __table_args__ = (
        UniqueConstraint("user_id", "friend_id", name="uq_user_friendships_user_friend"),
        CheckConstraint("user_id <> friend_id", name="ck_user_friendships_not_self"),
    )
