from datetime import datetime, date
from typing import Optional
from pydantic import BaseModel, EmailStr, Field


class UserBase(BaseModel):
    """사용자 기본 스키마"""
    email: Optional[EmailStr] = None
    username: str = Field(..., min_length=2, max_length=100)
    profile_image_url: Optional[str] = None
    phone_number: Optional[str] = None


class UserCreate(UserBase):
    """사용자 생성 스키마 (회원가입)"""
    email: EmailStr = Field(..., description="이메일 주소")
    password: str = Field(..., min_length=8, max_length=100, description="비밀번호 (최소 8자)")
    username: str = Field(..., min_length=2, max_length=100, description="사용자 이름")
    gender: Optional[str] = Field(None, description="성별 (male, female, other)")
    birth_date: Optional[date] = Field(None, description="생년월일 (YYYY-MM-DD)")
    phone_number: Optional[str] = Field(None, max_length=20, description="휴대폰 번호")
    social_provider: Optional[str] = None  # "naver", "kakao", "google", "email"
    social_id: Optional[str] = None


class UserLogin(BaseModel):
    """로그인 스키마"""
    email: EmailStr = Field(..., description="이메일 주소")
    password: str = Field(..., description="비밀번호")


class UserUpdate(BaseModel):
    """사용자 수정 스키마 (마이페이지 프로필 수정)"""
    username: Optional[str] = Field(None, min_length=2, max_length=100)
    profile_image_url: Optional[str] = Field(None, max_length=500)
    phone_number: Optional[str] = Field(None, max_length=20)
    birth_date: Optional[date] = Field(None, description="생년월일 YYYY-MM-DD")
    gender: Optional[str] = Field(None, max_length=10, description="male, female, other")


class AdultVerificationRequest(BaseModel):
    """성인인증 요청 스키마 (생년월일로 만 19세 이상 확인)"""
    birth_date: Optional[date] = Field(None, description="생년월일 (YYYY-MM-DD). 미입력 시 회원 정보의 생년월일 사용")
    verification_method: str = Field("birth_date", description="인증 방식: birth_date 등")


class TokenResponse(BaseModel):
    """토큰 응답 스키마"""
    access_token: str
    refresh_token: str
    token_type: str = "bearer"


class UserResponse(UserBase):
    """사용자 응답 스키마"""
    id: int
    email: Optional[str] = None
    role: str
    is_adult_verified: bool
    is_active: bool
    is_email_verified: bool
    has_active_subscription: bool
    last_login_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime
    
    class Config:
        from_attributes = True
