"""계약 알림 스키마"""
from datetime import datetime
from typing import Optional
from pydantic import BaseModel, Field


class ContractNotificationPrefResponse(BaseModel):
    work_id: int
    notify_30: bool
    notify_90: bool
    email: Optional[str] = None
    updated_at: datetime

    class Config:
        from_attributes = True


class ContractNotificationPrefUpdate(BaseModel):
    notify_30: Optional[bool] = None
    notify_90: Optional[bool] = None
    email: Optional[str] = Field(None, max_length=255)


class ContractEmailTemplateResponse(BaseModel):
    template_type: str  # '90' | '30'
    subject: str
    body: str
    updated_at: datetime

    class Config:
        from_attributes = True


class ContractEmailTemplateUpdate(BaseModel):
    subject: Optional[str] = Field(None, max_length=500)
    body: Optional[str] = None


class ContractNotificationLogResponse(BaseModel):
    id: int
    work_id: int
    work_title: Optional[str] = None
    template_type: str
    recipient_email: str
    sent_at: datetime
    status: str

    class Config:
        from_attributes = True
