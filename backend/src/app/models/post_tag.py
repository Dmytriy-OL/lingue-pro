from typing import TYPE_CHECKING
from sqlalchemy import ForeignKey, String, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column, relationship
from ..core.db.database import Base

if TYPE_CHECKING:
    from .post import Post


class PostTag(Base):
    __tablename__ = "post_tags"
    __table_args__ = (
        UniqueConstraint("post_id", "name", name="uq_post_tags_post_name"),
    )

    id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True, init=False)
    post_id: Mapped[int] = mapped_column(ForeignKey("post.id", ondelete="CASCADE"), index=True)
    name: Mapped[str] = mapped_column(String(50), index=True)

    post: Mapped["Post"] = relationship(foreign_keys=[post_id], init=False)
