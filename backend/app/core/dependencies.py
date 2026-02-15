from typing import Optional
from datetime import datetime, timezone
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, and_

from app.core.database import get_db
from app.core.security import decode_token
from app.models.user import User, UserRole
from app.models.subscription import Subscription, SubscriptionStatus

security = HTTPBearer()


async def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(security),
    db: AsyncSession = Depends(get_db),
) -> User:
    """
    현재 로그인한 사용자 조회 (의존성)
    
    사용법:
        @router.get("/me")
        async def get_me(current_user: User = Depends(get_current_user)):
            return current_user
    """
    # 토큰 디코딩
    token = credentials.credentials
    payload = decode_token(token)
    
    if payload is None:
        # 디버깅을 위한 로깅
        import logging
        logger = logging.getLogger(__name__)
        logger.error(f"Token decode failed. Token: {token[:50]}...")
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Could not validate credentials: Token decode failed",
            headers={"WWW-Authenticate": "Bearer"},
        )
    
    # 토큰 타입 확인 (access token만 허용)
    token_type = payload.get("type")
    if token_type != "access":
        import logging
        logger = logging.getLogger(__name__)
        logger.error(f"Invalid token type: {token_type}, expected 'access'. Payload: {payload}")
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail=f"Could not validate credentials: Invalid token type '{token_type}'",
            headers={"WWW-Authenticate": "Bearer"},
        )
    
    # 사용자 ID 추출
    # JWT의 'sub' 필드는 문자열로 저장되므로 정수로 변환
    user_id_str = payload.get("sub")
    if user_id_str is None:
        import logging
        logger = logging.getLogger(__name__)
        logger.error(f"User ID not found in token. Payload: {payload}")
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Could not validate credentials: User ID not found in token",
            headers={"WWW-Authenticate": "Bearer"},
        )
    
    try:
        user_id = int(user_id_str)
    except (ValueError, TypeError):
        import logging
        logger = logging.getLogger(__name__)
        logger.error(f"Invalid user ID format in token: {user_id_str}")
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Could not validate credentials: Invalid user ID format",
            headers={"WWW-Authenticate": "Bearer"},
        )
    
    # 사용자 조회
    result = await db.execute(select(User).where(User.id == user_id))
    user = result.scalar_one_or_none()
    
    if user is None:
        import logging
        logger = logging.getLogger(__name__)
        logger.error(f"User not found in database. User ID: {user_id}")
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail=f"Could not validate credentials: User not found (ID: {user_id})",
            headers={"WWW-Authenticate": "Bearer"},
        )
    
    # 사용자 활성 상태 확인
    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Inactive user"
        )
    
    return user


async def get_current_admin_user(
    current_user: User = Depends(get_current_user),
) -> User:
    """
    현재 로그인한 관리자 사용자 조회 (의존성)
    
    사용법:
        @router.get("/admin/users")
        async def get_all_users(admin: User = Depends(get_current_admin_user)):
            ...
    """
    if current_user.role != UserRole.ADMIN:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Not enough permissions"
        )
    return current_user


async def get_current_active_superuser(
    current_user: User = Depends(get_current_user),
) -> User:
    """
    현재 로그인한 활성 관리자(Superuser) 사용자 조회 (의존성)
    
    ADMIN-REQ-002: 운영 대시보드는 Superuser 권한이 있는 관리자만 접근 가능
    
    사용법:
        @router.get("/admin/dashboard")
        async def get_dashboard(admin: User = Depends(get_current_active_superuser)):
            ...
    """
    if current_user.role != UserRole.ADMIN:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Not enough permissions: Admin access required"
        )
    
    if not current_user.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="User account is inactive"
        )
    
    return current_user


async def get_current_user_optional(
    credentials: Optional[HTTPAuthorizationCredentials] = Depends(HTTPBearer(auto_error=False)),
    db: AsyncSession = Depends(get_db),
) -> Optional[User]:
    """
    현재 로그인한 사용자 조회 (선택적, 로그인하지 않아도 됨)
    
    사용법:
        @router.get("/content/{id}")
        async def get_content(
            current_user: Optional[User] = Depends(get_current_user_optional)
        ):
            ...
    """
    if not credentials:
        return None
    
    try:
        return await get_current_user(credentials, db)
    except HTTPException:
        return None


async def check_subscription_access(
    user: Optional[User],
    db: AsyncSession,
) -> bool:
    """
    사용자의 구독 상태 확인
    
    Args:
        user: 사용자 객체 (None이면 False 반환)
        db: 데이터베이스 세션
    
    Returns:
        활성 구독이 있으면 True, 없으면 False
    """
    if not user:
        return False
    
    # 관리자는 항상 접근 가능
    if user.role == UserRole.ADMIN:
        return True
    
    # PREMIUM 역할이 있으면 구독 상태 확인
    if user.role == UserRole.PREMIUM:
        result = await db.execute(
            select(Subscription).where(
                and_(
                    Subscription.user_id == user.id,
                    Subscription.status == SubscriptionStatus.ACTIVE,
                    Subscription.expires_at > datetime.utcnow()
                )
            )
        )
        subscription = result.scalar_one_or_none()
        return subscription is not None
    
    return False
