"""
외부 서비스 연동 모델 (YouTube, X/Twitter 등)
"""
from datetime import datetime
from enum import Enum
from typing import Optional
from sqlalchemy import Column, DateTime, Enum as SQLEnum, Integer, String, Text, JSON
from sqlalchemy.sql import func

from app.core.database import Base


class IntegrationProvider(str, Enum):
    """연동 대상 서비스"""
    YOUTUBE = "youtube"
    X = "x"  # Twitter/X


class IntegrationStatus(str, Enum):
    """연동 상태"""
    CONNECTED = "connected"
    DISCONNECTED = "disconnected"
    ERROR = "error"


class Integration(Base):
    """외부 서비스 연동 모델"""
    __tablename__ = "integrations"

    id = Column(Integer, primary_key=True, index=True)
    provider = Column(SQLEnum(IntegrationProvider), nullable=False, unique=True, index=True)
    status = Column(SQLEnum(IntegrationStatus), default=IntegrationStatus.DISCONNECTED, nullable=False)
    # 메타데이터 (채널 ID, 계정명 등 - 토큰은 암호화하여 별도 저장 권장)
    metadata_ = Column("metadata", JSON, nullable=True)
    last_sync_at = Column(DateTime(timezone=True), nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now(), nullable=False)
