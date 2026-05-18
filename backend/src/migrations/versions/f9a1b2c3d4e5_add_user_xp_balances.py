"""add_user_xp_balances

Revision ID: f9a1b2c3d4e5
Revises: e7f8a9b0c1d2
Create Date: 2026-05-18 15:40:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "f9a1b2c3d4e5"
down_revision: Union[str, None] = "e7f8a9b0c1d2"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    bind = op.get_bind()
    inspector = sa.inspect(bind)
    if "user_xp_balances" not in inspector.get_table_names():
        op.create_table(
            "user_xp_balances",
            sa.Column("id", sa.Integer(), autoincrement=True, nullable=False),
            sa.Column("user_id", sa.Integer(), nullable=False),
            sa.Column("total_xp", sa.Integer(), nullable=False),
            sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
            sa.Column("updated_at", sa.DateTime(timezone=True), nullable=True),
            sa.ForeignKeyConstraint(["user_id"], ["user.id"], ondelete="CASCADE"),
            sa.PrimaryKeyConstraint("id"),
            sa.UniqueConstraint("user_id"),
        )
    indexes = {index["name"] for index in inspector.get_indexes("user_xp_balances")}
    if "ix_user_xp_balances_user_id" not in indexes:
        op.create_index(op.f("ix_user_xp_balances_user_id"), "user_xp_balances", ["user_id"], unique=False)


def downgrade() -> None:
    bind = op.get_bind()
    inspector = sa.inspect(bind)
    if "user_xp_balances" in inspector.get_table_names():
        indexes = {index["name"] for index in inspector.get_indexes("user_xp_balances")}
        if "ix_user_xp_balances_user_id" in indexes:
            op.drop_index(op.f("ix_user_xp_balances_user_id"), table_name="user_xp_balances")
        op.drop_table("user_xp_balances")
