"""add sort_order to languages table if missing

Revision ID: add_lang_sort_order
Revises: add_banners
Create Date: 2026-02-06

"""
from alembic import op
import sqlalchemy as sa


revision = 'add_lang_sort_order'
down_revision = 'add_banners'
branch_labels = None
depends_on = None


def upgrade() -> None:
    conn = op.get_bind()
    # PostgreSQL: add column only if it doesn't exist
    result = conn.execute(sa.text("""
        SELECT 1 FROM information_schema.columns
        WHERE table_name = 'languages' AND column_name = 'sort_order'
    """))
    if result.fetchone() is None:
        op.add_column(
            'languages',
            sa.Column('sort_order', sa.Integer(), nullable=False, server_default='0'),
        )


def downgrade() -> None:
    op.drop_column('languages', 'sort_order')
