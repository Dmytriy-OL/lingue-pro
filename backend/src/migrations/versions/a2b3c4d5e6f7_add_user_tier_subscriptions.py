"""add_user_tier_subscriptions

Revision ID: a2b3c4d5e6f7
Revises: f9a1b2c3d4e5
Create Date: 2026-05-25 21:40:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "a2b3c4d5e6f7"
down_revision: Union[str, None] = "f9a1b2c3d4e5"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    bind = op.get_bind()
    inspector = sa.inspect(bind)
    if "user_tier_subscriptions" not in inspector.get_table_names():
        op.create_table(
            "user_tier_subscriptions",
            sa.Column("id", sa.Integer(), autoincrement=True, nullable=False),
            sa.Column("user_id", sa.Integer(), nullable=False),
            sa.Column("tier_id", sa.Integer(), nullable=False),
            sa.Column("payment_reference", sa.String(length=80), nullable=False),
            sa.Column("started_at", sa.DateTime(timezone=True), nullable=False),
            sa.Column("expires_at", sa.DateTime(timezone=True), nullable=False),
            sa.Column("status", sa.Enum("ACTIVE", "EXPIRED", "CANCELLED", name="subscription_status_enum"), nullable=False),
            sa.Column("payment_provider", sa.String(length=30), nullable=False),
            sa.Column("amount", sa.Float(), nullable=False),
            sa.Column("currency", sa.String(length=3), nullable=False),
            sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
            sa.Column("updated_at", sa.DateTime(timezone=True), nullable=True),
            sa.ForeignKeyConstraint(["tier_id"], ["tier.id"], ondelete="CASCADE"),
            sa.ForeignKeyConstraint(["user_id"], ["user.id"], ondelete="CASCADE"),
            sa.PrimaryKeyConstraint("id"),
        )
    indexes = {index["name"] for index in inspector.get_indexes("user_tier_subscriptions")}
    if "ix_user_tier_subscriptions_user_id" not in indexes:
        op.create_index(op.f("ix_user_tier_subscriptions_user_id"), "user_tier_subscriptions", ["user_id"], unique=False)
    if "ix_user_tier_subscriptions_tier_id" not in indexes:
        op.create_index(op.f("ix_user_tier_subscriptions_tier_id"), "user_tier_subscriptions", ["tier_id"], unique=False)
    if "ix_user_tier_subscriptions_status" not in indexes:
        op.create_index(op.f("ix_user_tier_subscriptions_status"), "user_tier_subscriptions", ["status"], unique=False)
    if "ix_user_tier_subscriptions_payment_reference" not in indexes:
        op.create_index(op.f("ix_user_tier_subscriptions_payment_reference"), "user_tier_subscriptions", ["payment_reference"], unique=True)
    if "ix_user_tier_subscriptions_expires_at" not in indexes:
        op.create_index(op.f("ix_user_tier_subscriptions_expires_at"), "user_tier_subscriptions", ["expires_at"], unique=False)


def downgrade() -> None:
    bind = op.get_bind()
    inspector = sa.inspect(bind)
    if "user_tier_subscriptions" in inspector.get_table_names():
        indexes = {index["name"] for index in inspector.get_indexes("user_tier_subscriptions")}
        for index_name in (
            "ix_user_tier_subscriptions_expires_at",
            "ix_user_tier_subscriptions_payment_reference",
            "ix_user_tier_subscriptions_status",
            "ix_user_tier_subscriptions_tier_id",
            "ix_user_tier_subscriptions_user_id",
        ):
            if index_name in indexes:
                op.drop_index(op.f(index_name), table_name="user_tier_subscriptions")
        op.drop_table("user_tier_subscriptions")
    op.execute("DROP TYPE IF EXISTS subscription_status_enum")
