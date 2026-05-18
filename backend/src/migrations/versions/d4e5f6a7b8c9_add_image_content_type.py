"""add_image_content_type

Revision ID: d4e5f6a7b8c9
Revises: 8b6c1d2e3f40
Create Date: 2026-05-13 18:10:00.000000

"""
from typing import Sequence, Union

from alembic import op


# revision identifiers, used by Alembic.
revision: str = "d4e5f6a7b8c9"
down_revision: Union[str, None] = "8b6c1d2e3f40"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.execute("ALTER TYPE lesson_content_type_enum ADD VALUE IF NOT EXISTS 'IMAGE'")
    op.execute("ALTER TYPE exercise_content_type_enum ADD VALUE IF NOT EXISTS 'IMAGE'")


def downgrade() -> None:
    pass
