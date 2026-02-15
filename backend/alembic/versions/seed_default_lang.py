"""seed default languages (ko, en, ja)

Revision ID: seed_default_lang
Revises: add_languages_logs
Create Date: 2026-02-06

"""
from alembic import op
import sqlalchemy as sa


revision = 'seed_default_lang'
down_revision = 'add_languages_logs'
branch_labels = None
depends_on = None


def upgrade() -> None:
    conn = op.get_bind()
    # 기본 언어가 없을 때만 삽입 (idempotent)
    r = conn.execute(sa.text("SELECT 1 FROM languages WHERE code = 'ko' LIMIT 1"))
    if r.fetchone() is None:
        op.execute(
            sa.text("""
                INSERT INTO languages (code, name, sort_order, created_at, updated_at)
                VALUES
                ('ko', '한국어', 0, NOW(), NOW()),
                ('en', 'English', 1, NOW(), NOW()),
                ('ja', '日本語', 2, NOW(), NOW())
            """)
        )


def downgrade() -> None:
    op.execute(sa.text("DELETE FROM languages WHERE code IN ('ko', 'en', 'ja')"))
