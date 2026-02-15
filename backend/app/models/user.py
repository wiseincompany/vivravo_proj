from datetime import datetime
from enum import Enum
from typing import Optional
from sqlalchemy import Boolean, Column, DateTime, Enum as SQLEnum, Integer, String, Text
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func

from app.core.database import Base


class UserRole(str, Enum):
    """사용자 역할"""
    USER = "user"  # 일반 사용자
    PREMIUM = "premium"  # 프리미엄 구독자
    ADMIN = "admin"  # 관리자


class SocialProvider(str, Enum):
    """소셜 로그인 제공자"""
    NAVER = "naver"
    KAKAO = "kakao"
    GOOGLE = "google"
    EMAIL = "email"  # 일반 이메일 로그인


class User(Base):
    """사용자 모델"""
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    email = Column(String(255), unique=True, index=True, nullable=True)
    username = Column(String(100), nullable=False)
    password_hash = Column(String(255), nullable=True)  # 소셜 로그인인 경우 NULL
    
    # 소셜 로그인 정보
    social_provider = Column(SQLEnum(SocialProvider), default=SocialProvider.EMAIL)
    social_id = Column(String(255), nullable=True, index=True)  # 소셜 제공자의 사용자 ID
    social_email = Column(String(255), nullable=True)  # 소셜 제공자에서 받은 이메일
    
    # 사용자 정보
    profile_image_url = Column(String(500), nullable=True)
    phone_number = Column(String(20), nullable=True)
    birth_date = Column(DateTime, nullable=True)  # 생년월일 (성인인증용)
    gender = Column(String(10), nullable=True)  # male, female, other
    
    # 성인인증 정보
    is_adult_verified = Column(Boolean, default=False, nullable=False)
    adult_verified_at = Column(DateTime, nullable=True)
    adult_verification_method = Column(String(50), nullable=True)  # 'phone', 'id_card', 'bank_account' 등
    
    # 역할 및 상태
    role = Column(SQLEnum(UserRole), default=UserRole.USER, nullable=False)
    is_active = Column(Boolean, default=True, nullable=False)
    is_email_verified = Column(Boolean, default=False, nullable=False)
    
    # 구독 정보 (간단한 참조, 자세한 내용은 Subscription 모델 참조)
    has_active_subscription = Column(Boolean, default=False, nullable=False)
    
    # 메타데이터
    last_login_at = Column(DateTime, nullable=True)
    created_at = Column(DateTime, server_default=func.now(), nullable=False)
    updated_at = Column(DateTime, server_default=func.now(), onupdate=func.now(), nullable=False)
    
    # 관계
    subscriptions = relationship("Subscription", back_populates="user", cascade="all, delete-orphan")
    payment_histories = relationship("PaymentHistory", back_populates="user", cascade="all, delete-orphan")
    created_contents = relationship("Content", back_populates="author", foreign_keys="Content.author_id")
    ai_jobs = relationship("AIJob", back_populates="user", cascade="all, delete-orphan")
    
    def __repr__(self):
        return f"<User(id={self.id}, email={self.email}, username={self.username}, role={self.role})>"
