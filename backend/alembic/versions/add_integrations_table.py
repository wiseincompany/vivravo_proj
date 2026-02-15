"""add integrations table

Revision ID: add_integrations
Revises: add_contract_settlement
Create Date: 2026-02-06

"""
from alembic import op
import sqlalchemy as sa
from sqlalchemy import inspect


revision = 'add_integrations'
down_revision = 'add_contract_settlement'
branch_labels = None
depends_on = None


def upgrade() -> None:
    conn = op.get_bind()
    insp = inspect(conn)
    # ENUM 타입이 이미 있으면 생성 스킵 (PostgreSQL)
    conn.execute(sa.text(
        "DO $$ BEGIN CREATE TYPE integrationprovider AS ENUM ('youtube', 'x'); "
        "EXCEPTION WHEN duplicate_object THEN NULL; END $$"
    ))
    conn.execute(sa.text(
        "DO $$ BEGIN CREATE TYPE integrationstatus AS ENUM ('connected', 'disconnected', 'error'); "
        "EXCEPTION WHEN duplicate_object THEN NULL; END $$"
    ))
    if not insp.has_table("integrations"):
        op.create_table(
            'integrations',
            sa.Column('id', sa.Integer(), autoincrement=True, nullable=False),
            sa.Column('provider', sa.Enum('youtube', 'x', name='integrationprovider'), nullable=False),
            sa.Column('status', sa.Enum('connected', 'disconnected', 'error', name='integrationstatus'), nullable=False, server_default='disconnected'),
            sa.Column('metadata', sa.JSON(), nullable=True),
            sa.Column('last_sync_at', sa.DateTime(timezone=True), nullable=True),
            sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
            sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
            sa.PrimaryKeyConstraint('id')
        )
        op.create_index('ix_integrations_provider', 'integrations', ['provider'], unique=True)


def downgrade() -> None:
    op.drop_index('ix_integrations_provider', table_name='integrations')
    op.drop_table('integrations')
    op.execute("DROP TYPE IF EXISTS integrationstatus")
    op.execute("DROP TYPE IF EXISTS integrationprovider")
