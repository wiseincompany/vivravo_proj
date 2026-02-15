"""계약 알림 설정·이메일 템플릿·발송 이력"""
from datetime import datetime
from sqlalchemy import Boolean, Column, DateTime, ForeignKey, Integer, String, Text
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func

from app.core.database import Base


class ContractNotificationPref(Base):
    """작품별 계약 알림 설정 (30일/90일 알림, 수신 이메일)"""
    __tablename__ = "contract_notification_prefs"

    id = Column(Integer, primary_key=True, index=True)
    work_id = Column(Integer, ForeignKey("works.id", ondelete="CASCADE"), nullable=False, unique=True, index=True)
    notify_30 = Column(Boolean, default=False, nullable=False)
    notify_90 = Column(Boolean, default=False, nullable=False)
    email = Column("notification_email", String(255), nullable=True)  # DB 컬럼명: notification_email
    created_at = Column(DateTime, server_default=func.now(), nullable=False)
    updated_at = Column(DateTime, server_default=func.now(), onupdate=func.now(), nullable=False)

    work = relationship("Work", backref="notification_pref")


class ContractEmailTemplate(Base):
    """계약 알림 이메일 템플릿 (90일/30일 전) - 단일 행에 90/30 컬럼으로 저장"""
    __tablename__ = "contract_email_templates"

    id = Column(Integer, primary_key=True, index=True)
    template_90_subject = Column(String(500), nullable=False, server_default="")
    template_90_body = Column(Text, nullable=False, server_default="")
    template_30_subject = Column(String(500), nullable=False, server_default="")
    template_30_body = Column(Text, nullable=False, server_default="")
    created_at = Column(DateTime, server_default=func.now(), nullable=False)
    updated_at = Column(DateTime, server_default=func.now(), onupdate=func.now(), nullable=False)


class ContractNotificationLog(Base):
    """계약 알림 발송 이력"""
    __tablename__ = "contract_notification_logs"

    id = Column(Integer, primary_key=True, index=True)
    work_id = Column(Integer, ForeignKey("works.id", ondelete="CASCADE"), nullable=False, index=True)
    template_type = Column("notification_type", String(20), nullable=False)  # DB: notification_type
    recipient_email = Column(String(255), nullable=False)
    subject = Column(String(500), nullable=True)
    body_preview = Column(Text, nullable=True)
    sent_at = Column(DateTime, server_default=func.now(), nullable=False)
