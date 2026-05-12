"""refactor_table

Revision ID: 7a72bb87904a
Revises: 97d4b843f3f5
Create Date: 2026-05-11 20:54:22.942732

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = '7a72bb87904a'
down_revision: Union[str, None] = '97d4b843f3f5'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    pass


def downgrade() -> None:
    pass
