from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from app.core.database import get_db
from app.core.security import (
    verify_password,
    get_password_hash,
    create_access_token,
    create_refresh_token,
    create_password_reset_token,
    decode_token,
)
from app.core.dependencies import get_current_user
from app.models.user import User, UserRole, SocialProvider
from app.schemas.user import UserLogin, UserCreate, UserResponse, TokenResponse
from app.schemas.auth import (
    RefreshTokenRequest,
    FindEmailRequest,
    FindEmailResponse,
    RequestPasswordResetRequest,
    RequestPasswordResetResponse,
    ResetPasswordRequest,
)

router = APIRouter()


@router.post("/register", response_model=UserResponse, status_code=status.HTTP_201_CREATED)
async def register(
    user_data: UserCreate,
    db: AsyncSession = Depends(get_db),
):
    """
    회원가입 (USER-REQ-001)
    
    - 이메일과 비밀번호로 신규 회원가입
    - 기본 역할은 'USER'
    - 비밀번호는 bcrypt로 해싱하여 저장
    """
    # 이메일 중복 확인
    result = await db.execute(select(User).where(User.email == user_data.email))
    existing_user = result.scalar_one_or_none()
    
    if existing_user:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="이미 가입된 이메일입니다."
        )
    
    # 사용자 생성
    hashed_password = get_password_hash(user_data.password)
    birth_dt = None
    if user_data.birth_date:
        birth_dt = datetime.combine(user_data.birth_date, datetime.min.time())
    new_user = User(
        email=user_data.email,
        username=user_data.username,
        password_hash=hashed_password,
        phone_number=user_data.phone_number,
        birth_date=birth_dt,
        gender=user_data.gender,
        role=UserRole.USER,  # 기본 역할은 USER
        social_provider=SocialProvider.EMAIL,
        is_active=True,
        is_email_verified=False,  # 이메일 인증은 별도로 처리
    )
    
    db.add(new_user)
    await db.commit()
    await db.refresh(new_user)
    
    return new_user


@router.post("/login", response_model=TokenResponse)
async def login(
    credentials: UserLogin,
    db: AsyncSession = Depends(get_db),
):
    """
    로그인 (USER-REQ-001, ADMIN-REQ-001)
    
    - 이메일과 비밀번호로 로그인
    - Access Token과 Refresh Token 발급
    - 최근 접속일 업데이트
    """
    # 사용자 조회
    result = await db.execute(select(User).where(User.email == credentials.email))
    user = result.scalar_one_or_none()
    
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password"
        )
    
    # 비밀번호 검증
    if not user.password_hash or not verify_password(credentials.password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password"
        )
    
    # 사용자 활성 상태 확인
    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="User account is inactive"
        )
    
    # 최근 접속일 업데이트 (timezone-naive UTC)
    user.last_login_at = datetime.utcnow()
    await db.commit()
    
    # 토큰 생성
    # JWT의 'sub' 필드는 문자열이어야 함
    token_data = {"sub": str(user.id), "email": user.email, "role": user.role.value}
    access_token = create_access_token(token_data)
    refresh_token = create_refresh_token(token_data)
    
    return {
        "access_token": access_token,
        "refresh_token": refresh_token,
        "token_type": "bearer",
    }


@router.post("/refresh", response_model=TokenResponse)
async def refresh_token(
    request: RefreshTokenRequest,
    db: AsyncSession = Depends(get_db),
):
    """
    Refresh Token으로 새로운 Access Token 발급
    """
    from app.core.security import decode_token
    
    # Refresh Token 검증
    payload = decode_token(request.refresh_token)
    if not payload or payload.get("type") != "refresh":
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid refresh token"
        )
    
    # 사용자 조회
    user_id = payload.get("sub")
    result = await db.execute(select(User).where(User.id == user_id))
    user = result.scalar_one_or_none()
    
    if not user or not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="User not found or inactive"
        )
    
    # 새로운 토큰 발급
    # JWT의 'sub' 필드는 문자열이어야 함
    token_data = {"sub": str(user.id), "email": user.email, "role": user.role.value}
    access_token = create_access_token(token_data)
    new_refresh_token = create_refresh_token(token_data)
    
    return {
        "access_token": access_token,
        "refresh_token": new_refresh_token,
        "token_type": "bearer",
    }


@router.post("/logout")
async def logout(
    current_user: User = Depends(get_current_user),
):
    """
    로그아웃
    
    클라이언트에서 토큰을 삭제하면 됩니다.
    서버 측에서는 별도 처리가 필요 없지만, 향후 토큰 블랙리스트 기능 추가 가능
    """
    return {"message": "Successfully logged out"}


@router.get("/me", response_model=UserResponse)
async def get_current_user_info(
    current_user: User = Depends(get_current_user),
):
    """현재 로그인한 사용자 정보 조회"""
    # UserResponse 스키마에 맞게 role을 문자열로 변환
    user_dict = {
        "id": current_user.id,
        "email": current_user.email,
        "username": current_user.username,
        "role": current_user.role.value if hasattr(current_user.role, 'value') else str(current_user.role),
        "is_adult_verified": current_user.is_adult_verified,
        "is_active": current_user.is_active,
        "is_email_verified": current_user.is_email_verified,
        "has_active_subscription": current_user.has_active_subscription,
        "profile_image_url": current_user.profile_image_url,
        "phone_number": current_user.phone_number,
        "last_login_at": current_user.last_login_at,
        "created_at": current_user.created_at,
        "updated_at": current_user.updated_at,
    }
    return UserResponse(**user_dict)


@router.post("/find-email", response_model=FindEmailResponse)
async def find_email(
    request: FindEmailRequest,
    db: AsyncSession = Depends(get_db),
):
    """
    아이디(이메일) 찾기
    
    - 가입 시 등록한 이름과 휴대폰 번호로 본인 확인
    - 일치하는 사용자가 있으면 마스킹된 이메일 반환 (예: u***@example.com)
    - 소셜 로그인 전용 계정(email 없음)은 제외
    """
    import re

    # 휴대폰 번호 정규화 (숫자만 추출)
    phone_digits = re.sub(r"\D", "", request.phone_number)
    if len(phone_digits) < 10:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="올바른 휴대폰 번호를 입력해주세요",
        )

    result = await db.execute(
        select(User).where(
            User.username == request.username.strip(),
            User.email.isnot(None),
            User.social_provider == SocialProvider.EMAIL,
        )
    )
    users = result.scalars().all()

    for user in users:
        if not user.phone_number:
            continue
        user_phone_digits = re.sub(r"\D", "", user.phone_number)
        if user_phone_digits == phone_digits:
            # 이메일 마스킹: user@example.com -> u***@example.com
            email = user.email or ""
            if "@" in email:
                local, domain = email.split("@", 1)
                if len(local) <= 2:
                    masked_local = local[0] + "***"
                else:
                    masked_local = local[0] + "***" + local[-1]
                masked_email = f"{masked_local}@{domain}"
            else:
                masked_email = "***"
            return FindEmailResponse(masked_email=masked_email)

    raise HTTPException(
        status_code=status.HTTP_400_BAD_REQUEST,
        detail="일치하는 회원 정보를 찾을 수 없습니다. 이름과 휴대폰 번호를 확인해주세요.",
    )


@router.post("/request-password-reset", response_model=RequestPasswordResetResponse)
async def request_password_reset(
    request: RequestPasswordResetRequest,
    db: AsyncSession = Depends(get_db),
):
    """
    비밀번호 재설정 요청
    
    - 가입 시 등록한 이메일, 이름, 휴대폰 번호로 본인 확인
    - 일치하면 15분 유효한 재설정 토큰 발급
    """
    import re

    phone_digits = re.sub(r"\D", "", request.phone_number)
    if len(phone_digits) < 10:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="올바른 휴대폰 번호를 입력해주세요",
        )

    result = await db.execute(
        select(User).where(
            User.email == request.email.strip(),
            User.username == request.username.strip(),
            User.email.isnot(None),
            User.social_provider == SocialProvider.EMAIL,
            User.password_hash.isnot(None),
        )
    )
    user = result.scalar_one_or_none()
    if not user or not user.phone_number:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="일치하는 회원 정보를 찾을 수 없습니다. 입력 정보를 확인해주세요.",
        )

    user_phone_digits = re.sub(r"\D", "", user.phone_number)
    if user_phone_digits != phone_digits:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="일치하는 회원 정보를 찾을 수 없습니다. 입력 정보를 확인해주세요.",
        )

    reset_token = create_password_reset_token(user.id, user.email or "")
    return RequestPasswordResetResponse(reset_token=reset_token)


@router.post("/reset-password")
async def reset_password(
    request: ResetPasswordRequest,
    db: AsyncSession = Depends(get_db),
):
    """
    비밀번호 재설정 실행
    
    - 재설정 토큰 검증 후 새 비밀번호로 변경
    """
    from app.core.security import decode_token

    payload = decode_token(request.reset_token)
    if not payload or payload.get("type") != "password_reset":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="유효하지 않거나 만료된 링크입니다. 비밀번호 찾기를 다시 시도해주세요.",
        )

    user_id = payload.get("sub")
    result = await db.execute(select(User).where(User.id == int(user_id)))
    user = result.scalar_one_or_none()
    if not user:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="유효하지 않거나 만료된 링크입니다. 비밀번호 찾기를 다시 시도해주세요.",
        )

    user.password_hash = get_password_hash(request.new_password)
    await db.commit()
    return {"message": "비밀번호가 변경되었습니다. 새 비밀번호로 로그인해주세요."}


@router.post("/social/{provider}")
async def social_login(provider: str):
    """소셜 로그인 (Naver, Kakao, Google) - 추후 구현"""
    return {"message": f"Social login for {provider} - to be implemented"}
