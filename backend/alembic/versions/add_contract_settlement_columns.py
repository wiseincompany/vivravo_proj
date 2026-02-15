"""add contract settlement columns (MG, RS, etc.)

Revision ID: add_contract_settlement
Revises: add_publisher_is_active
Create Date: 2025-02-06

"""
from alembic import op
import sqlalchemy as sa
from sqlalchemy import text


revision = 'add_contract_settlement'
down_revision = 'add_publisher_is_active'
branch_labels = None
depends_on = None


def _column_exists(connection, table: str, column: str) -> bool:
    result = connection.execute(
        text(
            "SELECT 1 FROM information_schema.columns "
            "WHERE table_name = :t AND column_name = :c"
        ),
        {"t": table, "c": column},
    )
    return result.scalar() is not None


def upgrade() -> None:
    conn = op.get_bind()
    cols = [
        ("mg", sa.String(50)),
        ("rs_percent", sa.String(50)),
        ("export_percent", sa.String(50)),
        ("secondary_rights_percent", sa.String(50)),
        ("other_percent", sa.String(50)),
    ]
    for name, col_type in cols:
        if not _column_exists(conn, "contracts", name):
            op.add_column("contracts", sa.Column(name, col_type, nullable=True))


def downgrade() -> None:
    conn = op.get_bind()
    for name in ("other_percent", "secondary_rights_percent", "export_percent", "rs_percent", "mg"):
        if _column_exists(conn, "contracts", name):
            op.drop_column("contracts", name)
