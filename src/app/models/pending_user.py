from datetime import UTC, datetime
from sqlalchemy import DateTime, String
from sqlalchemy.orm import Mapped, mapped_column
from ..core.db.database import Base


class PendingUser(Base):
    __tablename__ = "pending_user"

    id: Mapped[int] = mapped_column(autoincrement=True, primary_key=True, init=False)

    email: Mapped[str] = mapped_column(String(50), unique=True, index=True)
    verification_token: Mapped[str] = mapped_column(String, unique=True, index=True)
    token_expires_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))

    name: Mapped[str] = mapped_column(String(30), nullable=True)
    surname: Mapped[str] = mapped_column(String(30), nullable=True)
    username: Mapped[str] = mapped_column(String(20), unique=True, index=True, nullable=True)
    hashed_password: Mapped[str | None] = mapped_column(String)
    terms_accepted: Mapped[bool] = mapped_column(default=False, nullable=False)
    terms_accepted_at: Mapped[datetime] = mapped_column(DateTime(timezone=True),
                                                        default_factory=lambda: datetime.now(UTC))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default_factory=lambda: datetime.now(UTC))
