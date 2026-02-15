"""배너 스키마"""
from datetime import datetime
from pydantic import BaseModel, Field


class BannerBase(BaseModel):
    title: str = Field(..., max_length=200)
    description: str | None = None
    image_url: str = Field(..., max_length=500)
    link: str | None = Field(None, max_length=500)
    sort_order: int = 0
    is_active: bool = True


class BannerCreate(BannerBase):
    pass


class BannerUpdate(BaseModel):
    title: str | None = Field(None, max_length=200)
    description: str | None = None
    image_url: str | None = Field(None, max_length=500)
    link: str | None = Field(None, max_length=500)
    sort_order: int | None = None
    is_active: bool | None = None


class BannerResponse(BannerBase):
    id: int
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}
