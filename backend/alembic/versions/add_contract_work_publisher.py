"""add contract work publisher tables

Revision ID: add_contract_work
Revises: add_user_gender
Create Date: 2026-02-06

"""
from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision = 'add_contract_work'
down_revision = 'add_user_gender'
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        'publishers',
        sa.Column('id', sa.Integer(), autoincrement=True, nullable=False),
        sa.Column('cp_name', sa.String(200), nullable=False),
        sa.Column('imprint', sa.String(200), nullable=True),
        sa.Column('publisher_name_ko', sa.String(200), nullable=True),
        sa.Column('publisher_name_en', sa.String(200), nullable=True),
        sa.Column('business_number', sa.String(20), nullable=True),
        sa.Column('settlement_publisher_name', sa.String(200), nullable=True),
        sa.Column('invoice_email', sa.String(255), nullable=True),
        sa.Column('bank_name', sa.String(100), nullable=True),
        sa.Column('bank_account', sa.String(50), nullable=True),
        sa.Column('settlement_contact_name', sa.String(100), nullable=True),
        sa.Column('settlement_contact_phone', sa.String(30), nullable=True),
        sa.Column('settlement_contact_email', sa.String(255), nullable=True),
        sa.Column('contract_contact_name', sa.String(100), nullable=True),
        sa.Column('contract_contact_phone', sa.String(30), nullable=True),
        sa.Column('contract_contact_email', sa.String(255), nullable=True),
        sa.Column('created_at', sa.DateTime(), server_default=sa.func.now(), nullable=False),
        sa.Column('updated_at', sa.DateTime(), server_default=sa.func.now(), nullable=False),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index('ix_publishers_cp_name', 'publishers', ['cp_name'])
    op.create_index('ix_publishers_business_number', 'publishers', ['business_number'])

    op.create_table(
        'works',
        sa.Column('id', sa.Integer(), autoincrement=True, nullable=False),
        sa.Column('title_ko', sa.String(300), nullable=False),
        sa.Column('format', sa.Enum('web_novel', 'audiobook', 'webtoon', 'ebook', 'paperback', 'other', name='workformat'), nullable=False),
        sa.Column('country', sa.String(50), nullable=False),
        sa.Column('languages', sa.String(200), nullable=False),
        sa.Column('genre', sa.String(100), nullable=True),
        sa.Column('category', sa.String(100), nullable=True),
        sa.Column('is_adult', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('publication_type', sa.Enum('serial', 'complete', 'both', name='publicationtype'), nullable=True),
        sa.Column('total_volumes', sa.Integer(), nullable=True),
        sa.Column('total_episodes', sa.Integer(), nullable=True),
        sa.Column('subtitle', sa.String(300), nullable=True),
        sa.Column('logline', sa.Text(), nullable=True),
        sa.Column('description', sa.Text(), nullable=True),
        sa.Column('keywords', sa.String(500), nullable=True),
        sa.Column('first_publish_date', sa.Date(), nullable=True),
        sa.Column('isbn', sa.String(50), nullable=True),
        sa.Column('isbn_uci', sa.String(50), nullable=True),
        sa.Column('free_episodes', sa.Integer(), nullable=True),
        sa.Column('shorts_consent', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('events_info', sa.Text(), nullable=True),
        sa.Column('publisher_id', sa.Integer(), nullable=True),
        sa.Column('content_id', sa.Integer(), nullable=True),
        sa.Column('created_at', sa.DateTime(), server_default=sa.func.now(), nullable=False),
        sa.Column('updated_at', sa.DateTime(), server_default=sa.func.now(), nullable=False),
        sa.PrimaryKeyConstraint('id'),
        sa.ForeignKeyConstraint(['publisher_id'], ['publishers.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['content_id'], ['contents.id'], ondelete='SET NULL'),
    )
    op.create_index('ix_works_title_ko', 'works', ['title_ko'])
    op.create_index('ix_works_format', 'works', ['format'])
    op.create_index('ix_works_publisher_id', 'works', ['publisher_id'])
    op.create_index('ix_works_content_id', 'works', ['content_id'])

    op.create_table(
        'contracts',
        sa.Column('id', sa.Integer(), autoincrement=True, nullable=False),
        sa.Column('work_id', sa.Integer(), nullable=False),
        sa.Column('start_date', sa.Date(), nullable=False),
        sa.Column('end_date', sa.Date(), nullable=False),
        sa.Column('base_years', sa.Integer(), nullable=True),
        sa.Column('extension_years', sa.Integer(), nullable=True),
        sa.Column('status', sa.Enum('active', 'ended', name='contractstatus'), nullable=False, server_default='active'),
        sa.Column('contract_type', sa.Enum('exclusive', 'paid', 'free', name='contracttype'), nullable=True),
        sa.Column('platform_info', sa.String(255), nullable=True),
        sa.Column('launch_status', sa.Enum('not_launched', 'launched', 'pending', name='launchstatus'), nullable=True),
        sa.Column('launch_date', sa.Date(), nullable=True),
        sa.Column('created_at', sa.DateTime(), server_default=sa.func.now(), nullable=False),
        sa.Column('updated_at', sa.DateTime(), server_default=sa.func.now(), nullable=False),
        sa.PrimaryKeyConstraint('id'),
        sa.ForeignKeyConstraint(['work_id'], ['works.id'], ondelete='CASCADE'),
        sa.UniqueConstraint('work_id', name='uq_contracts_work_id'),
    )
    op.create_index('ix_contracts_work_id', 'contracts', ['work_id'])
    op.create_index('ix_contracts_status', 'contracts', ['status'])

    op.create_table(
        'work_authors',
        sa.Column('id', sa.Integer(), autoincrement=True, nullable=False),
        sa.Column('work_id', sa.Integer(), nullable=False),
        sa.Column('author_id', sa.Integer(), nullable=False),
        sa.Column('role', sa.Enum('writer', 'illustrator', 'original', 'adaptation', 'narrator', 'other', name='authorrole'), nullable=False),
        sa.PrimaryKeyConstraint('id'),
        sa.ForeignKeyConstraint(['work_id'], ['works.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['author_id'], ['authors.id'], ondelete='CASCADE'),
    )
    op.create_index('ix_work_authors_work_id', 'work_authors', ['work_id'])
    op.create_index('ix_work_authors_author_id', 'work_authors', ['author_id'])


def downgrade() -> None:
    op.drop_table('work_authors')
    op.drop_table('contracts')
    op.drop_table('works')
    op.drop_table('publishers')
    op.execute("DROP TYPE IF EXISTS authorrole CASCADE")
    op.execute("DROP TYPE IF EXISTS launchstatus CASCADE")
    op.execute("DROP TYPE IF EXISTS contracttype CASCADE")
    op.execute("DROP TYPE IF EXISTS contractstatus CASCADE")
    op.execute("DROP TYPE IF EXISTS publicationtype CASCADE")
    op.execute("DROP TYPE IF EXISTS workformat CASCADE")
