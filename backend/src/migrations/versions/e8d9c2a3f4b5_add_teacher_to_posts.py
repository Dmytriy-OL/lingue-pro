"""add_teacher_to_posts

Revision ID: e8d9c2a3f4b5
Revises: c3d4e5f6a7b8
Create Date: 2026-05-27 00:16:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "e8d9c2a3f4b5"
down_revision: Union[str, None] = "c3d4e5f6a7b8"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    bind = op.get_bind()
    inspector = sa.inspect(bind)
    columns = [col["name"] for col in inspector.get_columns("post")]
    
    # 1. Make created_by_user_id nullable
    op.alter_column('post', 'created_by_user_id',
               existing_type=sa.INTEGER(),
               nullable=True)
               
    # 2. Add created_by_teacher_id if not present
    if "created_by_teacher_id" not in columns:
        op.add_column('post', sa.Column('created_by_teacher_id', sa.Integer(), nullable=True))
        
    # 3. Create index if not present
    indexes = {index["name"] for index in inspector.get_indexes("post")}
    if "ix_post_created_by_teacher_id" not in indexes:
        op.create_index(op.f('ix_post_created_by_teacher_id'), 'post', ['created_by_teacher_id'], unique=False)
        
    # 4. Create foreign key constraint if not present
    fks = [fk["name"] for fk in inspector.get_foreign_keys("post")]
    if 'fk_post_created_by_teacher_id_teachers' not in fks:
        op.create_foreign_key('fk_post_created_by_teacher_id_teachers', 'post', 'teachers', ['created_by_teacher_id'], ['id'])


def downgrade() -> None:
    bind = op.get_bind()
    inspector = sa.inspect(bind)
    columns = [col["name"] for col in inspector.get_columns("post")]
    
    fks = [fk["name"] for fk in inspector.get_foreign_keys("post")]
    if 'fk_post_created_by_teacher_id_teachers' in fks:
        op.drop_constraint('fk_post_created_by_teacher_id_teachers', 'post', type_='foreignkey')
        
    indexes = {index["name"] for index in inspector.get_indexes("post")}
    if "ix_post_created_by_teacher_id" in indexes:
        op.drop_index(op.f('ix_post_created_by_teacher_id'), table_name='post')
        
    if "created_by_teacher_id" in columns:
        op.drop_column('post', 'created_by_teacher_id')
        
    op.alter_column('post', 'created_by_user_id',
               existing_type=sa.INTEGER(),
               nullable=False)
