from datetime import UTC, datetime
from typing import TYPE_CHECKING
from sqlalchemy import DateTime, ForeignKey, String
from sqlalchemy.orm import Mapped, mapped_column, relationship
from ..core.db.database import Base

if TYPE_CHECKING:
    from .post import Post
    from .user import User
    from .teacher import Teacher


class PostComment(Base):
    __tablename__ = "post_comments"

    id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True, init=False)
    post_id: Mapped[int] = mapped_column(ForeignKey("post.id", ondelete="CASCADE"), index=True)
    text: Mapped[str] = mapped_column(String(2000))
    created_by_user_id: Mapped[int | None] = mapped_column(ForeignKey("user.id", ondelete="CASCADE"), index=True, nullable=True, default=None)
    created_by_teacher_id: Mapped[int | None] = mapped_column(ForeignKey("teachers.id", ondelete="CASCADE"), index=True, nullable=True, default=None)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default_factory=lambda: datetime.now(UTC))

    post: Mapped["Post"] = relationship(foreign_keys=[post_id], init=False)
    created_by_user: Mapped["User"] = relationship(foreign_keys=[created_by_user_id], init=False)
    created_by_teacher: Mapped["Teacher"] = relationship(foreign_keys=[created_by_teacher_id], init=False)
