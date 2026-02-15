from datetime import datetime
from enum import Enum
from sqlalchemy import Boolean, Column, DateTime, Enum as SQLEnum, ForeignKey, Integer, String
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func

from app.core.database import Base


class SubscriptionPlanType(str, Enum):
    """구독 플랜 타입"""
    MONTHLY = "monthly"  # 월간
    YEARLY = "yearly"  # 연간


class SubscriptionStatus(str, Enum):
    """구독 상태"""
    ACTIVE = "active"  # 활성
    CANCELLED = "cancelled"  # 취소됨
    EXPIRED = "expired"  # 만료됨
    SUSPENDED = "suspended"  # 일시 중지


class SubscriptionPlan(Base):
    """구독 플랜 모델"""
    __tablename__ = "subscription_plans"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100), nullable=False)  # 플랜 이름 (예: "베이직 월간")
    plan_type = Column(SQLEnum(SubscriptionPlanType), nullable=False, index=True)
    price = Column(Integer, nullable=False)  # 가격 (원)
    duration_months = Column(Integer, nullable=False)  # 기간 (개월)
    
    # 플랜 혜택
    description = Column(String(500), nullable=True)
    features = Column(String(1000), nullable=True)  # JSON 문자열 또는 쉼표 구분 문자열
    
    # 상태
    is_active = Column(Boolean, default=True, nullable=False)
    created_at = Column(DateTime, server_default=func.now(), nullable=False)
    updated_at = Column(DateTime, server_default=func.now(), onupdate=func.now(), nullable=False)
    
    # 관계
    subscriptions = relationship("Subscription", back_populates="plan")
    
    def __repr__(self):
        return f"<SubscriptionPlan(id={self.id}, name={self.name}, type={self.plan_type}, price={self.price})>"


class Subscription(Base):
    """구독 모델"""
    __tablename__ = "subscriptions"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    plan_id = Column(Integer, ForeignKey("subscription_plans.id", ondelete="SET NULL"), nullable=True)
    
    # 구독 정보
    plan_type = Column(SQLEnum(SubscriptionPlanType), nullable=False)  # 플랜 삭제되어도 유지
    status = Column(SQLEnum(SubscriptionStatus), default=SubscriptionStatus.ACTIVE, nullable=False, index=True)
    
    # 구독 기간
    started_at = Column(DateTime, nullable=False)
    expires_at = Column(DateTime, nullable=False, index=True)
    cancelled_at = Column(DateTime, nullable=True)
    
    # 결제 정보
    payment_id = Column(String(255), nullable=True, index=True)  # PortOne 결제 ID
    payment_method = Column(String(50), nullable=True)  # 'card', 'bank_transfer' 등
    amount_paid = Column(Integer, nullable=True)  # 실제 결제 금액
    
    # 자동 갱신
    auto_renew = Column(Boolean, default=True, nullable=False)
    next_renewal_date = Column(DateTime, nullable=True)
    
    # 메타데이터
    created_at = Column(DateTime, server_default=func.now(), nullable=False)
    updated_at = Column(DateTime, server_default=func.now(), onupdate=func.now(), nullable=False)
    
    # 관계
    user = relationship("User", back_populates="subscriptions")
    plan = relationship("SubscriptionPlan", back_populates="subscriptions")
    payment_histories = relationship("PaymentHistory", back_populates="subscription")
    
    def __repr__(self):
        return f"<Subscription(id={self.id}, user_id={self.user_id}, status={self.status}, expires_at={self.expires_at})>"
