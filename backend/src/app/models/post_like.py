from datetime import UTC, datetime
from typing import TYPE_CHECKING
from sqlalchemy import DateTime, ForeignKey, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column, relationship
from ..core.db.database import Base

if TYPE_CHECKING:
    from .post import Post
    from .user import User
    from .teacher import Teacher


class PostLike(Base):
    __tablename__ = "post_likes"
    __table_args__ = (
        UniqueConstraint("post_id", "user_id", name="uq_post_likes_post_user"),
        UniqueConstraint("post_id", "teacher_id", name="uq_post_likes_post_teacher"),
    )

    id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True, init=False)
    post_id: Mapped[int] = mapped_column(ForeignKey("post.id", ondelete="CASCADE"), index=True)
    user_id: Mapped[int | None] = mapped_column(ForeignKey("user.id", ondelete="CASCADE"), index=True, nullable=True, default=None)
    teacher_id: Mapped[int | None] = mapped_column(ForeignKey("teachers.id", ondelete="CASCADE"), index=True, nullable=True, default=None)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default_factory=lambda: datetime.now(UTC))

    post: Mapped["Post"] = relationship(foreign_keys=[post_id], init=False)
    user: Mapped["User"] = relationship(foreign_keys=[user_id], init=False)
    teacher: Mapped["Teacher"] = relationship(foreign_keys=[teacher_id], init=False)
