from datetime import datetime
from typing import Optional, Any
from pydantic import BaseModel, Field


class AIJobCreate(BaseModel):
    """AI 작업 생성 스키마"""
    job_type: str  # "text_to_video", "audio_to_summary", "text_to_audio", "audio_to_text"
    content_id: Optional[int] = None
    episode_id: Optional[int] = None
    input_text: Optional[str] = None
    input_audio_url: Optional[str] = None
    input_metadata: Optional[dict[str, Any]] = None
    provider: Optional[str] = None  # "bedrock_nova_reel", "bedrock_stable_video", etc.


class AIJobResponse(BaseModel):
    """AI 작업 응답 스키마"""
    id: int
    user_id: Optional[int] = None
    content_id: Optional[int] = None
    episode_id: Optional[int] = None
    job_type: str
    status: str  # "pending", "processing", "completed", "failed", "cancelled"
    provider: Optional[str] = None
    input_text: Optional[str] = None
    input_audio_url: Optional[str] = None
    input_metadata: Optional[dict[str, Any]] = None
    output_video_url: Optional[str] = None
    output_audio_url: Optional[str] = None
    output_text: Optional[str] = None
    output_metadata: Optional[dict[str, Any]] = None
    aws_job_id: Optional[str] = None
    error_message: Optional[str] = None
    progress_percentage: int
    estimated_cost: Optional[int] = None
    actual_cost: Optional[int] = None
    started_at: Optional[datetime] = None
    completed_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime
    
    class Config:
        from_attributes = True
