"""add languages and master_change_logs tables

Revision ID: add_languages_logs
Revises: add_contract_notif
Create Date: 2026-02-06

"""
from alembic import op
import sqlalchemy as sa


revision = 'add_languages_logs'
down_revision = 'add_contract_notif'
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        'languages',
        sa.Column('id', sa.Integer(), autoincrement=True, nullable=False),
        sa.Column('code', sa.String(20), nullable=False),
        sa.Column('name', sa.String(100), nullable=False),
        sa.Column('sort_order', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('created_at', sa.DateTime(), server_default=sa.func.now(), nullable=False),
        sa.Column('updated_at', sa.DateTime(), server_default=sa.func.now(), nullable=False),
        sa.PrimaryKeyConstraint('id'),
    )
    op.create_index('ix_languages_code', 'languages', ['code'], unique=True)

    op.create_table(
        'master_change_logs',
        sa.Column('id', sa.Integer(), autoincrement=True, nullable=False),
        sa.Column('entity_type', sa.String(50), nullable=False),
        sa.Column('entity_id', sa.Integer(), nullable=True),
        sa.Column('action', sa.String(20), nullable=False),
        sa.Column('field_name', sa.String(100), nullable=True),
        sa.Column('old_value', sa.Text(), nullable=True),
        sa.Column('new_value', sa.Text(), nullable=True),
        sa.Column('changed_by', sa.Integer(), nullable=True),
        sa.Column('created_at', sa.DateTime(), server_default=sa.func.now(), nullable=False),
        sa.PrimaryKeyConstraint('id'),
    )
    op.create_index('ix_master_change_logs_entity_type', 'master_change_logs', ['entity_type'])


def downgrade() -> None:
    op.drop_index('ix_master_change_logs_entity_type', 'master_change_logs')
    op.drop_table('master_change_logs')
    op.drop_index('ix_languages_code', 'languages')
    op.drop_table('languages')
