from pydantic import BaseModel, Field, EmailStr


class RefreshTokenRequest(BaseModel):
    """Refresh Token 요청 스키마"""
    refresh_token: str


class FindEmailRequest(BaseModel):
    """아이디(이메일) 찾기 요청 스키마"""
    username: str = Field(..., min_length=2, max_length=100, description="가입 시 등록한 이름")
    phone_number: str = Field(..., min_length=10, max_length=20, description="가입 시 등록한 휴대폰 번호")


class FindEmailResponse(BaseModel):
    """아이디(이메일) 찾기 응답 스키마"""
    masked_email: str = Field(..., description="마스킹된 이메일 (예: u***@example.com)")


class RequestPasswordResetRequest(BaseModel):
    """비밀번호 재설정 요청 스키마"""
    email: EmailStr = Field(..., description="가입 이메일")
    username: str = Field(..., min_length=2, max_length=100, description="가입 시 등록한 이름")
    phone_number: str = Field(..., min_length=10, max_length=20, description="가입 시 등록한 휴대폰 번호")


class RequestPasswordResetResponse(BaseModel):
    """비밀번호 재설정 요청 응답 스키마"""
    reset_token: str = Field(..., description="비밀번호 재설정 토큰 (15분 유효)")


class ResetPasswordRequest(BaseModel):
    """비밀번호 재설정 실행 스키마"""
    reset_token: str = Field(..., description="비밀번호 재설정 토큰")
    new_password: str = Field(..., min_length=8, max_length=100, description="새 비밀번호 (최소 8자)")
