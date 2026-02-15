from datetime import datetime
from typing import Optional, Any
from pydantic import BaseModel


class AdminLogResponse(BaseModel):
    """관리자 로그 응답 스키마"""
    id: int
    admin_id: int
    action_type: str  # "content_create", "user_ban", etc.
    description: Optional[str] = None
    target_type: Optional[str] = None
    target_id: Optional[int] = None
    changes: Optional[dict[str, Any]] = None
    ip_address: Optional[str] = None
    user_agent: Optional[str] = None
    created_at: datetime
    
    class Config:
        from_attributes = True
