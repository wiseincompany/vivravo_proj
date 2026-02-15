from typing import Optional
from pydantic_settings import BaseSettings
from functools import lru_cache
from pathlib import Path


class Settings(BaseSettings):
    """애플리케이션 설정"""
    
    # 기본 설정
    APP_NAME: str = "Vivravo API"
    APP_ENV: str = "local"  # local, development, production
    DEBUG: bool = True
    API_V1_PREFIX: str = "/api/v1"
    
    # 데이터베이스
    DATABASE_URL: str = "postgresql+asyncpg://vivravo:vivravo_password@localhost:5432/vivravo_new"
    
    # Redis
    REDIS_URL: str = "redis://localhost:6379/0"
    
    # JWT 설정
    JWT_SECRET_KEY: str = "dev-secret-key-change-in-production"  # 기본값 (프로덕션에서는 반드시 변경)
    JWT_ALGORITHM: str = "HS256"
    JWT_ACCESS_TOKEN_EXPIRE_MINUTES: int = 600
    JWT_REFRESH_TOKEN_EXPIRE_DAYS: int = 7
    
    # AWS 설정
    AWS_ACCESS_KEY_ID: Optional[str] = None
    AWS_SECRET_ACCESS_KEY: Optional[str] = None
    AWS_REGION: str = "ap-northeast-2"
    AWS_S3_BUCKET: str = "vivravo-contents"
    AWS_S3_BACKUP_BUCKET: str = "vivravo-backups"
    
    # OAuth 설정 (소셜 로그인)
    NAVER_CLIENT_ID: Optional[str] = None
    NAVER_CLIENT_SECRET: Optional[str] = None
    NAVER_REDIRECT_URI: Optional[str] = None
    
    KAKAO_CLIENT_ID: Optional[str] = None
    KAKAO_CLIENT_SECRET: Optional[str] = None
    KAKAO_REDIRECT_URI: Optional[str] = None
    
    GOOGLE_CLIENT_ID: Optional[str] = None
    GOOGLE_CLIENT_SECRET: Optional[str] = None
    GOOGLE_REDIRECT_URI: Optional[str] = None
    
    # YouTube 연동 (Data API v3)
    YOUTUBE_API_KEY: Optional[str] = None  # API Key (공개 데이터 조회용)
    
    # X (Twitter) 연동
    X_API_KEY: Optional[str] = None
    X_API_SECRET: Optional[str] = None
    X_ACCESS_TOKEN: Optional[str] = None
    X_ACCESS_TOKEN_SECRET: Optional[str] = None
    X_BEARER_TOKEN: Optional[str] = None
    
    # 프론트엔드 URL
    FRONTEND_URL: str = "http://localhost:3000"
    
    # SMTP 설정 (이메일 발송)
    SMTP_HOST: Optional[str] = None
    SMTP_PORT: int = 587
    SMTP_USER: Optional[str] = None
    SMTP_PASSWORD: Optional[str] = None
    FROM_EMAIL: str = "noreply@vivravo.com"
    
    # AI 서비스
    OPENAI_API_KEY: Optional[str] = None
    ANTHROPIC_API_KEY: Optional[str] = None
    
    # 암호화
    ENCRYPTION_KEY: Optional[str] = None
    
    # 파일 업로드 설정
    UPLOAD_DIR: str = "uploads"
    MAX_UPLOAD_SIZE_MB: int = 10  # 최대 파일 크기 (MB)
    
    # PortOne 결제 설정
    PORTONE_API_KEY: Optional[str] = None  # PortOne REST API Key (V1)
    PORTONE_API_SECRET: Optional[str] = None  # PortOne REST API Secret (V1)
    PORTONE_API_URL: str = "https://api.iamport.kr"  # PortOne API URL (V1)
    # PortOne V2 API (선택). 설정 시 결제 검증에 V2 사용 (api.portone.io)
    PORTONE_V2_API_SECRET: Optional[str] = None
    PORTONE_V2_API_URL: str = "https://api.portone.io"
    
    class Config:
        # .env_local 파일 경로 (프로젝트 루트: backend의 상위 디렉토리)
        env_file = str(Path(__file__).parent.parent.parent.parent / ".env_local")
        env_file_encoding = "utf-8"
        case_sensitive = True
        extra = "ignore"  # PORTONE_WEBHOOK_SECRET, VITE_* 등 프론트엔드용 변수 무시


# 전역 설정 인스턴스 (캐싱 제거하여 .env 파일 변경 시 즉시 반영)
settings = Settings()
