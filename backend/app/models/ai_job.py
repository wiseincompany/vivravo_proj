from datetime import datetime
from enum import Enum
from typing import Optional
from sqlalchemy import Column, DateTime, Enum as SQLEnum, ForeignKey, Integer, String, Text, JSON
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func

from app.core.database import Base


class AIJobType(str, Enum):
    """AI 작업 타입"""
    TEXT_TO_VIDEO = "text_to_video"  # 텍스트 -> 비디오 (Shorts)
    AUDIO_TO_SUMMARY = "audio_to_summary"  # 오디오 -> 텍스트 요약
    TEXT_TO_AUDIO = "text_to_audio"  # 텍스트 -> 오디오 (TTS)
    AUDIO_TO_TEXT = "audio_to_text"  # 오디오 -> 텍스트 (STT)


class AIJobStatus(str, Enum):
    """AI 작업 상태"""
    PENDING = "pending"  # 대기 중
    PROCESSING = "processing"  # 처리 중
    COMPLETED = "completed"  # 완료
    FAILED = "failed"  # 실패
    CANCELLED = "cancelled"  # 취소됨


class AIJobProvider(str, Enum):
    """AI 작업 제공자 (AWS Bedrock 모델)"""
    BEDROCK_NOVA_REEL = "bedrock_nova_reel"
    BEDROCK_STABLE_VIDEO = "bedrock_stable_video"
    BEDROCK_CLAUDE = "bedrock_claude"  # 텍스트 요약용
    BEDROCK_AMAZON_TITAN = "bedrock_amazon_titan"  # TTS용


class AIJob(Base):
    """AI 작업 모델 (Text->Video, Audio->Summary 등 추적)"""
    __tablename__ = "ai_jobs"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True, index=True)
    content_id = Column(Integer, ForeignKey("contents.id", ondelete="SET NULL"), nullable=True, index=True)
    episode_id = Column(Integer, ForeignKey("episodes.id", ondelete="SET NULL"), nullable=True, index=True)
    
    # 작업 정보
    job_type = Column(SQLEnum(AIJobType), nullable=False, index=True)
    status = Column(SQLEnum(AIJobStatus), default=AIJobStatus.PENDING, nullable=False, index=True)
    provider = Column(SQLEnum(AIJobProvider), nullable=True)
    
    # 입력 데이터
    input_text = Column(Text, nullable=True)  # 텍스트 입력
    input_audio_url = Column(String(500), nullable=True)  # 오디오 입력 URL
    input_metadata = Column(JSON, nullable=True)  # 추가 입력 메타데이터 (JSON)
    
    # 출력 데이터
    output_video_url = Column(String(500), nullable=True)  # 생성된 비디오 URL
    output_audio_url = Column(String(500), nullable=True)  # 생성된 오디오 URL
    output_text = Column(Text, nullable=True)  # 생성된 텍스트 (요약 등)
    output_metadata = Column(JSON, nullable=True)  # 출력 메타데이터 (JSON)
    
    # 작업 추적
    aws_job_id = Column(String(255), nullable=True, index=True)  # AWS Bedrock Job ID
    error_message = Column(Text, nullable=True)  # 에러 메시지
    progress_percentage = Column(Integer, default=0, nullable=False)  # 진행률 (0-100)
    
    # 비용 추적
    estimated_cost = Column(Integer, nullable=True)  # 예상 비용 (원)
    actual_cost = Column(Integer, nullable=True)  # 실제 비용 (원)
    
    # 메타데이터
    started_at = Column(DateTime, nullable=True)
    completed_at = Column(DateTime, nullable=True)
    created_at = Column(DateTime, server_default=func.now(), nullable=False)
    updated_at = Column(DateTime, server_default=func.now(), onupdate=func.now(), nullable=False)
    
    # 관계
    user = relationship("User", back_populates="ai_jobs")
    
    def __repr__(self):
        return f"<AIJob(id={self.id}, job_type={self.job_type}, status={self.status})>"
