from datetime import datetime
from typing import Optional
from pydantic import BaseModel, Field


class PublisherBase(BaseModel):
    cp_name: str = Field(..., min_length=1, max_length=200)
    is_active: bool = Field(True, description="활성 여부")
    imprint: Optional[str] = Field(None, max_length=200)
    publisher_name_ko: Optional[str] = Field(None, max_length=200)
    publisher_name_en: Optional[str] = Field(None, max_length=200)
    business_number: Optional[str] = Field(None, max_length=20)
    settlement_publisher_name: Optional[str] = Field(None, max_length=200)
    invoice_email: Optional[str] = Field(None, max_length=255)
    bank_name: Optional[str] = Field(None, max_length=100)
    bank_account: Optional[str] = Field(None, max_length=50)
    settlement_contact_name: Optional[str] = Field(None, max_length=100)
    settlement_contact_phone: Optional[str] = Field(None, max_length=30)
    settlement_contact_email: Optional[str] = Field(None, max_length=255)
    contract_contact_name: Optional[str] = Field(None, max_length=100)
    contract_contact_phone: Optional[str] = Field(None, max_length=30)
    contract_contact_email: Optional[str] = Field(None, max_length=255)


class PublisherCreate(PublisherBase):
    pass


class PublisherUpdate(BaseModel):
    cp_name: Optional[str] = Field(None, min_length=1, max_length=200)
    is_active: Optional[bool] = Field(None, description="활성 여부")
    imprint: Optional[str] = Field(None, max_length=200)
    publisher_name_ko: Optional[str] = Field(None, max_length=200)
    publisher_name_en: Optional[str] = Field(None, max_length=200)
    business_number: Optional[str] = Field(None, max_length=20)
    settlement_publisher_name: Optional[str] = Field(None, max_length=200)
    invoice_email: Optional[str] = Field(None, max_length=255)
    bank_name: Optional[str] = Field(None, max_length=100)
    bank_account: Optional[str] = Field(None, max_length=50)
    settlement_contact_name: Optional[str] = Field(None, max_length=100)
    settlement_contact_phone: Optional[str] = Field(None, max_length=30)
    settlement_contact_email: Optional[str] = Field(None, max_length=255)
    contract_contact_name: Optional[str] = Field(None, max_length=100)
    contract_contact_phone: Optional[str] = Field(None, max_length=30)
    contract_contact_email: Optional[str] = Field(None, max_length=255)


class PublisherResponse(PublisherBase):
    id: int
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True
