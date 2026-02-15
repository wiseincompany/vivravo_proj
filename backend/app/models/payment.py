from datetime import datetime
from enum import Enum
from sqlalchemy import Column, DateTime, Enum as SQLEnum, ForeignKey, Integer, String, Text
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func

from app.core.database import Base


class PaymentStatus(str, Enum):
    """결제 상태"""
    PAID = "paid"  # 결제 완료
    FAILED = "failed"  # 결제 실패
    CANCELLED = "cancelled"  # 결제 취소
    REFUNDED = "refunded"  # 환불됨
    PENDING = "pending"  # 결제 대기 중


class PaymentMethod(str, Enum):
    """결제 수단"""
    CARD = "card"  # 카드
    BANK_TRANSFER = "bank_transfer"  # 계좌이체
    VIRTUAL_ACCOUNT = "virtual_account"  # 가상계좌
    MOBILE = "mobile"  # 휴대폰 결제


class PaymentHistory(Base):
    """결제 내역 모델"""
    __tablename__ = "payment_histories"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    subscription_id = Column(Integer, ForeignKey("subscriptions.id", ondelete="SET NULL"), nullable=True, index=True)
    
    # PortOne 결제 정보
    imp_uid = Column(String(100), unique=True, nullable=False, index=True)  # PortOne 결제 고유 ID
    merchant_uid = Column(String(100), unique=True, nullable=False, index=True)  # 주문 ID (merchant_uid)
    
    # 결제 정보
    amount = Column(Integer, nullable=False)  # 결제 금액 (원)
    status = Column(SQLEnum(PaymentStatus), default=PaymentStatus.PENDING, nullable=False, index=True)
    payment_method = Column(SQLEnum(PaymentMethod), nullable=True)  # 결제 수단
    
    # 결제 상세 정보
    pg_provider = Column(String(50), nullable=True)  # PG사 (예: 'kcp', 'inicis', 'nice')
    pg_tid = Column(String(100), nullable=True)  # PG사 거래 ID
    card_name = Column(String(50), nullable=True)  # 카드사명
    card_number = Column(String(20), nullable=True)  # 카드번호 (마스킹된 번호)
    
    # 환불 정보
    refund_amount = Column(Integer, default=0, nullable=False)  # 환불 금액
    refund_reason = Column(Text, nullable=True)  # 환불 사유
    refunded_at = Column(DateTime, nullable=True)  # 환불 일시
    
    # 에러 정보
    error_code = Column(String(50), nullable=True)  # 에러 코드
    error_message = Column(Text, nullable=True)  # 에러 메시지
    
    # PortOne 응답 메타데이터 (JSON)
    portone_response = Column(Text, nullable=True)  # PortOne API 응답 전체 (JSON 문자열)
    
    # 메타데이터
    paid_at = Column(DateTime, nullable=True)  # 결제 완료 일시
    created_at = Column(DateTime, server_default=func.now(), nullable=False)
    updated_at = Column(DateTime, server_default=func.now(), onupdate=func.now(), nullable=False)
    
    # 관계
    user = relationship("User", back_populates="payment_histories")
    subscription = relationship("Subscription", back_populates="payment_histories")
    
    def __repr__(self):
        return f"<PaymentHistory(id={self.id}, imp_uid={self.imp_uid}, status={self.status}, amount={self.amount})>"
