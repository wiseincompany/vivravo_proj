from datetime import datetime
from typing import Optional
from pydantic import BaseModel


class PaymentVerifyRequest(BaseModel):
    """결제 검증 요청 스키마"""
    imp_uid: str  # PortOne 결제 고유 ID
    merchant_uid: str  # 주문 ID


class PaymentHistoryResponse(BaseModel):
    """결제 내역 응답 스키마"""
    id: int
    user_id: int
    subscription_id: Optional[int] = None
    imp_uid: str
    merchant_uid: str
    amount: int
    status: str  # "paid", "failed", "cancelled", "refunded", "pending"
    payment_method: Optional[str] = None
    pg_provider: Optional[str] = None
    card_name: Optional[str] = None
    paid_at: Optional[datetime] = None
    created_at: datetime
    
    class Config:
        from_attributes = True


class PaymentVerifyResponse(BaseModel):
    """결제 검증 응답 스키마"""
    success: bool
    message: str
    payment: dict
    subscription: dict
