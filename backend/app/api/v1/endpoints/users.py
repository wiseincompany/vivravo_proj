from datetime import datetime, date
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.dependencies import get_current_user
from app.models.user import User
from app.schemas.user import AdultVerificationRequest, UserUpdate

router = APIRouter()


def _age_from_birth(birth: date) -> int:
    today = date.today()
    age = today.year - birth.year
    if (today.month, today.day) < (birth.month, birth.day):
        age -= 1
    return age


@router.get("/me")
async def get_current_user_info(
    current_user: User = Depends(get_current_user),
):
    """현재 로그인 사용자 정보 조회 (기본 필드)"""
    return {
        "id": current_user.id,
        "email": current_user.email,
        "username": current_user.username,
        "role": current_user.role.value,
        "is_adult_verified": current_user.is_adult_verified,
        "is_active": current_user.is_active,
        "has_active_subscription": current_user.has_active_subscription,
        "phone_number": current_user.phone_number,
        "birth_date": current_user.birth_date.date() if current_user.birth_date else None,
        "gender": current_user.gender,
    }


@router.put("/me")
async def update_current_user(
    body: UserUpdate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """현재 사용자 정보 수정 (마이페이지 프로필)"""
    data = body.model_dump(exclude_unset=True)
    for key, value in data.items():
        if key == "birth_date" and value is not None:
            current_user.birth_date = datetime.combine(value, datetime.min.time())
        else:
            setattr(current_user, key, value)
    await db.commit()
    await db.refresh(current_user)
    return {
        "id": current_user.id,
        "email": current_user.email,
        "username": current_user.username,
        "role": current_user.role.value,
        "is_adult_verified": current_user.is_adult_verified,
        "is_active": current_user.is_active,
        "has_active_subscription": current_user.has_active_subscription,
        "phone_number": current_user.phone_number,
        "birth_date": current_user.birth_date.date() if current_user.birth_date else None,
        "gender": current_user.gender,
    }


@router.post("/adult-verification")
async def verify_adult(
    body: AdultVerificationRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """
    성인인증 (만 19세 이상 확인).
    verification_method "birth_date" 시 생년월일로 연령 검증 후 인증 처리합니다.
    """
    if body.verification_method != "birth_date":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="현재는 생년월일 인증만 지원합니다.",
        )

    birth = body.birth_date
    if birth is None:
        if current_user.birth_date is None:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="생년월일을 입력해 주세요. 회원정보에 생년월일이 없습니다.",
            )
        birth = current_user.birth_date.date()

    age = _age_from_birth(birth)
    if age < 19:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="만 19세 이상만 이용 가능합니다.",
        )

    current_user.is_adult_verified = True
    current_user.adult_verified_at = datetime.utcnow()
    current_user.adult_verification_method = "birth_date"
    await db.commit()
    await db.refresh(current_user)

    return {
        "success": True,
        "is_adult_verified": True,
        "message": "성인 인증이 완료되었습니다.",
    }
