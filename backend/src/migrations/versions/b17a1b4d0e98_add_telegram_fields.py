"""add_telegram_fields

Revision ID: b17a1b4d0e98
Revises: a573a9cfc774
Create Date: 2026-06-08 17:30:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = 'b17a1b4d0e98'
down_revision: Union[str, None] = 'a573a9cfc774'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    bind = op.get_bind()
    inspector = sa.inspect(bind)
    columns = [col["name"] for col in inspector.get_columns("user")]
    
    if "telegram_id" not in columns:
        op.add_column('user', sa.Column('telegram_id', sa.BigInteger(), nullable=True))
        op.create_unique_constraint('uq_user_telegram_id', 'user', ['telegram_id'])
        
    if "telegram_username" not in columns:
        op.add_column('user', sa.Column('telegram_username', sa.String(length=50), nullable=True))


def downgrade() -> None:
    bind = op.get_bind()
    inspector = sa.inspect(bind)
    columns = [col["name"] for col in inspector.get_columns("user")]
    
    if "telegram_id" in columns:
        op.drop_constraint('uq_user_telegram_id', 'user', type_='unique')
        op.drop_column('user', 'telegram_id')
        
    if "telegram_username" in columns:
        op.drop_column('user', 'telegram_username')
