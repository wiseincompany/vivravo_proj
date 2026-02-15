from datetime import datetime, timedelta, timezone
from typing import Optional, Dict
from jose import JWTError, jwt
import bcrypt
import time
from app.core.config import settings


def verify_password(plain_password: str, hashed_password: str) -> bool:
    """비밀번호 검증 (bcrypt 직접 사용)"""
    try:
        # bcrypt를 직접 사용하여 passlib의 자동 감지 문제 회피
        return bcrypt.checkpw(
            plain_password.encode('utf-8'),
            hashed_password.encode('utf-8')
        )
    except Exception as e:
        # 에러 발생 시 False 반환
        import logging
        logger = logging.getLogger(__name__)
        logger.error(f"Password verification error: {e}")
        return False


def get_password_hash(password: str) -> str:
    """비밀번호 해싱 (bcrypt 직접 사용)"""
    # 비밀번호를 바이트로 인코딩
    password_bytes = password.encode('utf-8')
    # bcrypt로 해싱 (salt 자동 생성)
    hashed = bcrypt.hashpw(password_bytes, bcrypt.gensalt(rounds=12))
    # 문자열로 반환
    return hashed.decode('utf-8')


def create_access_token(data: Dict, expires_delta: Optional[timedelta] = None) -> str:
    """Access Token 생성"""
    to_encode = data.copy()

    now = datetime.now(timezone.utc)
    if expires_delta:
        expire = now + expires_delta
    else:
        expire = now + timedelta(
            minutes=settings.JWT_ACCESS_TOKEN_EXPIRE_MINUTES
        )

    # Unix timestamp for exp claim
    to_encode.update({
        "exp": int(expire.timestamp()),
        "iat": int(now.timestamp()),
        "type": "access"
    })
    encoded_jwt = jwt.encode(
        to_encode, settings.JWT_SECRET_KEY, algorithm=settings.JWT_ALGORITHM
    )
    return encoded_jwt


def create_refresh_token(data: Dict) -> str:
    """Refresh Token 생성"""
    to_encode = data.copy()
    now = datetime.now(timezone.utc)
    expire = now + timedelta(days=settings.JWT_REFRESH_TOKEN_EXPIRE_DAYS)
    to_encode.update({
        "exp": int(expire.timestamp()),
        "iat": int(now.timestamp()),
        "type": "refresh"
    })
    encoded_jwt = jwt.encode(
        to_encode, settings.JWT_SECRET_KEY, algorithm=settings.JWT_ALGORITHM
    )
    return encoded_jwt


def create_password_reset_token(user_id: int, email: str) -> str:
    """비밀번호 재설정용 토큰 생성 (15분 유효)"""
    to_encode = {
        "sub": str(user_id),
        "email": email,
        "type": "password_reset",
    }
    now = datetime.now(timezone.utc)
    expire = now + timedelta(minutes=15)
    to_encode.update({
        "exp": int(expire.timestamp()),
        "iat": int(now.timestamp()),
    })
    return jwt.encode(
        to_encode, settings.JWT_SECRET_KEY, algorithm=settings.JWT_ALGORITHM
    )


def decode_token(token: str) -> Optional[Dict]:
    """JWT 토큰 디코딩 및 검증"""
    try:
        # 디버깅: 토큰 생성 시 사용한 키와 동일한지 확인
        if settings.DEBUG:
            import logging
            logger = logging.getLogger(__name__)
            logger.debug(f"Decoding token with JWT_SECRET_KEY length: {len(settings.JWT_SECRET_KEY)}")
            logger.debug(f"JWT_ALGORITHM: {settings.JWT_ALGORITHM}")
        
        payload = jwt.decode(
            token, settings.JWT_SECRET_KEY, algorithms=[settings.JWT_ALGORITHM]
        )
        return payload
    except JWTError as e:
        # 디버깅을 위한 로깅 (개발 환경에서만)
        if settings.DEBUG:
            import logging
            logger = logging.getLogger(__name__)
            logger.error(f"JWT decode error: {e}")
            logger.error(f"Token (first 50 chars): {token[:50]}...")
            logger.error(f"JWT_SECRET_KEY length: {len(settings.JWT_SECRET_KEY)}")
            logger.error(f"JWT_SECRET_KEY (first 20 chars): {settings.JWT_SECRET_KEY[:20]}...")
            logger.error(f"JWT_ALGORITHM: {settings.JWT_ALGORITHM}")
        return None
