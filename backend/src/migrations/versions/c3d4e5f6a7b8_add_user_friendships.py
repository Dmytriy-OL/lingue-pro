"""add_user_friendships

Revision ID: c3d4e5f6a7b8
Revises: a2b3c4d5e6f7
Create Date: 2026-05-26 19:10:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "c3d4e5f6a7b8"
down_revision: Union[str, None] = "a2b3c4d5e6f7"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    bind = op.get_bind()
    inspector = sa.inspect(bind)
    if "user_friendships" not in inspector.get_table_names():
        op.create_table(
            "user_friendships",
            sa.Column("id", sa.Integer(), autoincrement=True, nullable=False),
            sa.Column("user_id", sa.Integer(), nullable=False),
            sa.Column("friend_id", sa.Integer(), nullable=False),
            sa.Column("status", sa.String(length=20), nullable=False),
            sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
            sa.Column("updated_at", sa.DateTime(timezone=True), nullable=True),
            sa.CheckConstraint("user_id <> friend_id", name="ck_user_friendships_not_self"),
            sa.ForeignKeyConstraint(["friend_id"], ["user.id"], ondelete="CASCADE"),
            sa.ForeignKeyConstraint(["user_id"], ["user.id"], ondelete="CASCADE"),
            sa.PrimaryKeyConstraint("id"),
            sa.UniqueConstraint("user_id", "friend_id", name="uq_user_friendships_user_friend"),
        )
    indexes = {index["name"] for index in inspector.get_indexes("user_friendships")}
    if "ix_user_friendships_user_id" not in indexes:
        op.create_index(op.f("ix_user_friendships_user_id"), "user_friendships", ["user_id"], unique=False)
    if "ix_user_friendships_friend_id" not in indexes:
        op.create_index(op.f("ix_user_friendships_friend_id"), "user_friendships", ["friend_id"], unique=False)
    if "ix_user_friendships_status" not in indexes:
        op.create_index(op.f("ix_user_friendships_status"), "user_friendships", ["status"], unique=False)


def downgrade() -> None:
    bind = op.get_bind()
    inspector = sa.inspect(bind)
    if "user_friendships" in inspector.get_table_names():
        indexes = {index["name"] for index in inspector.get_indexes("user_friendships")}
        for index_name in (
            "ix_user_friendships_status",
            "ix_user_friendships_friend_id",
            "ix_user_friendships_user_id",
        ):
            if index_name in indexes:
                op.drop_index(op.f(index_name), table_name="user_friendships")
        op.drop_table("user_friendships")
