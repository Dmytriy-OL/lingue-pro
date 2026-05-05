"""add rich lesson content fields

Revision ID: b2a7c9d4e1f0
Revises: 7d30c9df0a44
Create Date: 2026-05-05 21:42:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "b2a7c9d4e1f0"
down_revision: Union[str, None] = "7d30c9df0a44"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column("lessons", sa.Column("summary", sa.String(length=500), nullable=True))
    op.add_column("lessons", sa.Column("rules_text", sa.Text(), nullable=True))
    op.add_column("lessons", sa.Column("examples_text", sa.Text(), nullable=True))
    op.add_column("lessons", sa.Column("image_url", sa.String(length=512), nullable=True))
    op.add_column("lessons", sa.Column("materials_json", sa.Text(), nullable=True))


def downgrade() -> None:
    op.drop_column("lessons", "materials_json")
    op.drop_column("lessons", "image_url")
    op.drop_column("lessons", "examples_text")
    op.drop_column("lessons", "rules_text")
    op.drop_column("lessons", "summary")
