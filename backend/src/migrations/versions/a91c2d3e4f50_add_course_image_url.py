"""add_course_image_url

Revision ID: a91c2d3e4f50
Revises: f7287f8da2aa
Create Date: 2026-05-11 22:05:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'a91c2d3e4f50'
down_revision: Union[str, None] = 'f7287f8da2aa'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column('courses', sa.Column('image_url', sa.String(length=500), nullable=True))


def downgrade() -> None:
    op.drop_column('courses', 'image_url')
