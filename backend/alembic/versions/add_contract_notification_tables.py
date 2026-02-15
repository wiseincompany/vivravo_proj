"""add contract notification pref, email template, notification log tables

Revision ID: add_contract_notif
Revises: add_categories
Create Date: 2026-02-06

"""
from alembic import op
import sqlalchemy as sa


revision = 'add_contract_notif'
down_revision = 'add_categories'
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        'contract_notification_prefs',
        sa.Column('id', sa.Integer(), autoincrement=True, nullable=False),
        sa.Column('work_id', sa.Integer(), nullable=False),
        sa.Column('notify_30', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('notify_90', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('email', sa.String(255), nullable=True),
        sa.Column('created_at', sa.DateTime(), server_default=sa.func.now(), nullable=False),
        sa.Column('updated_at', sa.DateTime(), server_default=sa.func.now(), nullable=False),
        sa.PrimaryKeyConstraint('id'),
        sa.ForeignKeyConstraint(['work_id'], ['works.id'], ondelete='CASCADE'),
    )
    op.create_index('ix_contract_notification_prefs_work_id', 'contract_notification_prefs', ['work_id'], unique=True)

    op.create_table(
        'contract_email_templates',
        sa.Column('id', sa.Integer(), autoincrement=True, nullable=False),
        sa.Column('template_type', sa.String(20), nullable=False),
        sa.Column('subject', sa.String(500), nullable=False),
        sa.Column('body', sa.Text(), nullable=False),
        sa.Column('created_at', sa.DateTime(), server_default=sa.func.now(), nullable=False),
        sa.Column('updated_at', sa.DateTime(), server_default=sa.func.now(), nullable=False),
        sa.PrimaryKeyConstraint('id'),
    )
    op.create_index('ix_contract_email_templates_template_type', 'contract_email_templates', ['template_type'], unique=True)

    op.create_table(
        'contract_notification_logs',
        sa.Column('id', sa.Integer(), autoincrement=True, nullable=False),
        sa.Column('work_id', sa.Integer(), nullable=False),
        sa.Column('contract_id', sa.Integer(), nullable=True),
        sa.Column('template_type', sa.String(20), nullable=False),
        sa.Column('recipient_email', sa.String(255), nullable=False),
        sa.Column('sent_at', sa.DateTime(), server_default=sa.func.now(), nullable=False),
        sa.Column('status', sa.String(20), nullable=False, server_default='sent'),
        sa.Column('error_message', sa.Text(), nullable=True),
        sa.PrimaryKeyConstraint('id'),
        sa.ForeignKeyConstraint(['work_id'], ['works.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['contract_id'], ['contracts.id'], ondelete='SET NULL'),
    )
    op.create_index('ix_contract_notification_logs_work_id', 'contract_notification_logs', ['work_id'])
    op.create_index('ix_contract_notification_logs_contract_id', 'contract_notification_logs', ['contract_id'])


def downgrade() -> None:
    op.drop_index('ix_contract_notification_logs_contract_id', 'contract_notification_logs')
    op.drop_index('ix_contract_notification_logs_work_id', 'contract_notification_logs')
    op.drop_table('contract_notification_logs')
    op.drop_index('ix_contract_email_templates_template_type', 'contract_email_templates')
    op.drop_table('contract_email_templates')
    op.drop_index('ix_contract_notification_prefs_work_id', 'contract_notification_prefs')
    op.drop_table('contract_notification_prefs')
