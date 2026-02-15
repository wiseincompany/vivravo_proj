"""add author email phone is_active

Revision ID: add_author_fields
Revises: add_contract_work
Create Date: 2026-02-06

"""
from alembic import op
import sqlalchemy as sa


revision = 'add_author_fields'
down_revision = 'add_contract_work'
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column('authors', sa.Column('email', sa.String(255), nullable=True))
    op.add_column('authors', sa.Column('phone', sa.String(30), nullable=True))
    op.add_column('authors', sa.Column('is_active', sa.Boolean(), nullable=False, server_default='true'))
    op.create_index('ix_authors_email', 'authors', ['email'])


def downgrade() -> None:
    op.drop_index('ix_authors_email', table_name='authors')
    op.drop_column('authors', 'is_active')
    op.drop_column('authors', 'phone')
    op.drop_column('authors', 'email')
