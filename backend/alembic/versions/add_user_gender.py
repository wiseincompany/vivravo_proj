"""add user gender column

Revision ID: add_user_gender
Revises:
Create Date: 2026-02-06

"""
from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision = 'add_user_gender'
down_revision = None
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column('users', sa.Column('gender', sa.String(10), nullable=True))


def downgrade() -> None:
    op.drop_column('users', 'gender')
