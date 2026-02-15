from datetime import datetime
from typing import Optional
from pydantic import BaseModel, Field


class SubscriptionPlanResponse(BaseModel):
    """구독 플랜 응답 스키마"""
    id: int
    name: str
    plan_type: str  # "monthly", "yearly"
    price: int
    duration_months: int
    description: Optional[str] = None
    features: Optional[str] = None
    is_active: bool
    
    class Config:
        from_attributes = True


class SubscriptionCreate(BaseModel):
    """구독 생성 스키마"""
    plan_id: int
    payment_id: Optional[str] = None
    payment_method: Optional[str] = None
    auto_renew: bool = True


class SubscriptionResponse(BaseModel):
    """구독 응답 스키마"""
    id: int
    user_id: int
    plan_id: Optional[int] = None
    plan_type: str
    status: str  # "active", "cancelled", "expired", "suspended"
    started_at: datetime
    expires_at: datetime
    cancelled_at: Optional[datetime] = None
    auto_renew: bool
    next_renewal_date: Optional[datetime] = None
    amount_paid: Optional[int] = None
    created_at: datetime
    updated_at: datetime
    plan: Optional[SubscriptionPlanResponse] = None
    
    class Config:
        from_attributes = True
