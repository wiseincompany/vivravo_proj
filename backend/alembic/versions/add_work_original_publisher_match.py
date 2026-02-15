"""add original_publisher_match to works

Revision ID: add_work_orig_pub
Revises: add_integrations
Create Date: 2026-02-06

"""
from alembic import op
import sqlalchemy as sa
from sqlalchemy import text


def _column_exists(connection, table: str, column: str) -> bool:
    result = connection.execute(
        text(
            "SELECT 1 FROM information_schema.columns "
            "WHERE table_name = :t AND column_name = :c"
        ),
        {"t": table, "c": column},
    )
    return result.scalar() is not None


revision = 'add_work_orig_pub'
down_revision = 'add_integrations'
branch_labels = None
depends_on = None


def upgrade() -> None:
    conn = op.get_bind()
    if not _column_exists(conn, "works", "original_publisher_match"):
        op.add_column(
            "works",
            sa.Column("original_publisher_match", sa.Boolean(), nullable=False, server_default="false"),
        )


def downgrade() -> None:
    conn = op.get_bind()
    if _column_exists(conn, "works", "original_publisher_match"):
        op.drop_column("works", "original_publisher_match")
