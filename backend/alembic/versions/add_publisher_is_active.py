"""add is_active to publishers

Revision ID: add_publisher_is_active
Revises: add_author_fields
Create Date: 2026-02-06

"""
from alembic import op
import sqlalchemy as sa


revision = 'add_publisher_is_active'
down_revision = 'add_author_fields'
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column('publishers', sa.Column('is_active', sa.Boolean(), nullable=False, server_default='true'))


def downgrade() -> None:
    op.drop_column('publishers', 'is_active')
