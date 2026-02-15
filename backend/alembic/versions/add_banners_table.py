"""add banners table

Revision ID: add_banners
Revises: seed_default_lang
Create Date: 2026-02-06

"""
from alembic import op
import sqlalchemy as sa


revision = 'add_banners'
down_revision = 'seed_default_lang'
branch_labels = None
depends_on = None


def upgrade() -> None:
    conn = op.get_bind()
    if conn.execute(
        sa.text("SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'banners'")
    ).fetchone():
        return
    op.create_table(
        'banners',
        sa.Column('id', sa.Integer(), autoincrement=True, nullable=False),
        sa.Column('title', sa.String(200), nullable=False),
        sa.Column('description', sa.Text(), nullable=True),
        sa.Column('image_url', sa.String(500), nullable=False),
        sa.Column('link', sa.String(500), nullable=True),
        sa.Column('sort_order', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('is_active', sa.Boolean(), nullable=False, server_default='true'),
        sa.Column('created_at', sa.DateTime(), server_default=sa.func.now(), nullable=False),
        sa.Column('updated_at', sa.DateTime(), server_default=sa.func.now(), nullable=False),
        sa.PrimaryKeyConstraint('id'),
    )
    op.create_index('ix_banners_is_active', 'banners', ['is_active'])


def downgrade() -> None:
    op.drop_index('ix_banners_is_active', 'banners')
    op.drop_table('banners')
