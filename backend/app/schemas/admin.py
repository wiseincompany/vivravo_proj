from datetime import datetime
from typing import List, Optional
from pydantic import BaseModel, Field


class UserTrendData(BaseModel):
    """일별 가입자 추이 데이터"""
    date: str = Field(..., description="날짜 (요일)")
    가입자: int = Field(..., description="해당 일자 가입자 수")


class UserStats(BaseModel):
    """사용자 통계"""
    total_users: int = Field(..., description="전체 사용자 수")
    new_users_today: int = Field(..., description="오늘 신규 가입자 수")
    paid_subscribers: int = Field(..., description="유료 구독자 수")
    total_users_trend: Optional[str] = Field(None, description="총 사용자 증감률 (예: +12% 이번 달)")


class ContentStats(BaseModel):
    """콘텐츠 통계"""
    total_contents: int = Field(..., description="전체 콘텐츠 수")
    pending_review: int = Field(..., description="검수 대기 중인 콘텐츠 수")
    ai_jobs_pending: int = Field(..., description="AI 작업 대기 수 (숏폼/요약)")
    total_contents_trend: Optional[str] = Field(None, description="신규 콘텐츠 증감률 (예: +5 이번 주)")


class SystemStatus(BaseModel):
    """시스템 상태"""
    status: str = Field(default="healthy", description="시스템 상태 (healthy/warning/error)")
    message: Optional[str] = Field(None, description="상태 메시지")
    last_deployment: Optional[datetime] = Field(None, description="최근 배포 시간")


class RecentActivity(BaseModel):
    """최근 활동 로그"""
    id: int
    action_type: str = Field(..., description="작업 타입")
    user_id: Optional[int] = Field(None, description="사용자 ID")
    username: Optional[str] = Field(None, description="사용자 이름")
    description: str = Field(..., description="활동 설명")
    created_at: datetime = Field(..., description="생성 시간")


class DashboardResponse(BaseModel):
    """대시보드 응답 스키마"""
    user_stats: UserStats = Field(..., description="사용자 통계")
    content_stats: ContentStats = Field(..., description="콘텐츠 통계")
    system_status: SystemStatus = Field(..., description="시스템 상태")
    recent_activities: List[RecentActivity] = Field(default_factory=list, description="최근 활동 로그")
    user_trend: List[UserTrendData] = Field(default_factory=list, description="최근 7일간 가입자 추이")

    class Config:
        from_attributes = True


class AdminUserListItem(BaseModel):
    """관리자 회원 목록 아이템"""
    id: int
    email: Optional[str] = None
    username: str
    role: str
    is_active: bool
    is_adult_verified: bool
    has_active_subscription: bool
    social_provider: Optional[str] = None
    last_login_at: Optional[datetime] = None
    created_at: datetime

    class Config:
        from_attributes = True


class AdminUserListResponse(BaseModel):
    """관리자 회원 목록 응답"""
    items: List[AdminUserListItem] = Field(default_factory=list)
    total: int = Field(..., description="전체 건수")


class AdminUserUpdate(BaseModel):
    """관리자 회원 수정 (역할/활성 여부)"""
    is_active: Optional[bool] = None
    role: Optional[str] = Field(None, description="user, premium, admin")
