"""restore_course_difficulty_score

Revision ID: 8b6c1d2e3f40
Revises: 7a72bb87904a
Create Date: 2026-05-11 23:59:00.000000

"""
from typing import Sequence, Union

from alembic import op


revision: str = '8b6c1d2e3f40'
down_revision: Union[str, None] = '7a72bb87904a'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.execute("ALTER TABLE courses ADD COLUMN IF NOT EXISTS difficulty_score INTEGER NOT NULL DEFAULT 1")


def downgrade() -> None:
    op.execute("ALTER TABLE courses DROP COLUMN IF EXISTS difficulty_score")
