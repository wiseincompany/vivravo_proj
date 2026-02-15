from datetime import datetime
from enum import Enum
from sqlalchemy import Column, DateTime, Enum as SQLEnum, ForeignKey, Integer, String, Text, JSON
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func

from app.core.database import Base


class AdminActionType(str, Enum):
    """관리자 작업 타입"""
    CONTENT_CREATE = "content_create"
    CONTENT_UPDATE = "content_update"
    CONTENT_DELETE = "content_delete"
    CONTENT_PUBLISH = "content_publish"
    CONTENT_SUSPEND = "content_suspend"
    
    USER_BAN = "user_ban"
    USER_UNBAN = "user_unban"
    USER_ROLE_CHANGE = "user_role_change"
    
    SUBSCRIPTION_CREATE = "subscription_create"
    SUBSCRIPTION_CANCEL = "subscription_cancel"
    SUBSCRIPTION_REFUND = "subscription_refund"
    
    SYSTEM_CONFIG_UPDATE = "system_config_update"
    ADMIN_LOGIN = "admin_login"
    ADMIN_LOGOUT = "admin_logout"
    
    OTHER = "other"  # 기타 작업


class AdminLog(Base):
    """관리자 로그 모델"""
    __tablename__ = "admin_logs"

    id = Column(Integer, primary_key=True, index=True)
    admin_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=False, index=True)
    
    # 작업 정보
    action_type = Column(SQLEnum(AdminActionType), nullable=False, index=True)
    description = Column(Text, nullable=True)  # 작업 설명
    
    # 대상 리소스
    target_type = Column(String(50), nullable=True)  # 'user', 'content', 'episode' 등
    target_id = Column(Integer, nullable=True, index=True)  # 대상 리소스 ID
    
    # 변경 사항 추적 (Before/After)
    changes = Column(JSON, nullable=True)  # 변경 전/후 데이터 (JSON)
    ip_address = Column(String(45), nullable=True)  # IPv4 또는 IPv6
    user_agent = Column(String(500), nullable=True)
    
    # 메타데이터
    created_at = Column(DateTime, server_default=func.now(), nullable=False, index=True)
    
    # 관계
    admin = relationship("User", foreign_keys=[admin_id])
    
    def __repr__(self):
        return f"<AdminLog(id={self.id}, admin_id={self.admin_id}, action={self.action_type}, created_at={self.created_at})>"
