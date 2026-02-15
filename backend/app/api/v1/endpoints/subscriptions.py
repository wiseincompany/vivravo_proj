from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, and_

from app.core.database import get_db
from app.core.dependencies import get_current_user
from app.models.subscription import SubscriptionPlan, SubscriptionPlanType, Subscription, SubscriptionStatus
from app.models.user import User

router = APIRouter()


@router.get("/plans")
async def list_subscription_plans(
    db: AsyncSession = Depends(get_db),
):
    """
    구독 플랜 목록 조회 (PAY-REQ-001)
    
    사용 가능한 구독 플랜 목록을 반환합니다.
    플랜이 없으면 기본 플랜(월간 9,900원, 연간 79,000원)을 생성합니다.
    
    Returns:
        구독 플랜 목록
    """
    result = await db.execute(
        select(SubscriptionPlan).where(SubscriptionPlan.is_active == True)
    )
    plans = result.scalars().all()
    
    if not plans:
        # 기본 플랜이 없으면 생성
        monthly_plan = SubscriptionPlan(
            name="베이직 월간",
            plan_type=SubscriptionPlanType.MONTHLY,
            price=9900,
            duration_months=1,
            description="월간 구독 플랜",
            features="무제한 콘텐츠 접근, 광고 제거, 오디오 요약",
        )
        yearly_plan = SubscriptionPlan(
            name="베이직 연간",
            plan_type=SubscriptionPlanType.YEARLY,
            price=79000,
            duration_months=12,
            description="연간 구독 플랜 (월 6,583원)",
            features="무제한 콘텐츠 접근, 광고 제거, 오디오 요약, 2개월 무료",
        )
        db.add(monthly_plan)
        db.add(yearly_plan)
        await db.commit()
        await db.refresh(monthly_plan)
        await db.refresh(yearly_plan)
        plans = [monthly_plan, yearly_plan]
    
    return {
        "plans": [
            {
                "id": plan.id,
                "name": plan.name,
                "plan_type": plan.plan_type.value,
                "price": plan.price,
                "duration_months": plan.duration_months,
                "description": plan.description,
                "features": plan.features.split(",") if plan.features else [],
            }
            for plan in plans
        ]
    }


@router.get("/my-subscription")
async def get_my_subscription(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """
    내 구독 정보 조회
    
    현재 로그인한 사용자의 활성 구독 정보를 반환합니다.
    
    Returns:
        구독 정보
    """
    result = await db.execute(
        select(Subscription).where(
            and_(
                Subscription.user_id == current_user.id,
                Subscription.status == SubscriptionStatus.ACTIVE
            )
        )
    )
    subscription = result.scalar_one_or_none()
    
    if not subscription:
        return {
            "has_subscription": False,
            "subscription": None,
        }
    
    return {
        "has_subscription": True,
        "subscription": {
            "id": subscription.id,
            "plan_type": subscription.plan_type.value,
            "status": subscription.status.value,
            "started_at": subscription.started_at.isoformat(),
            "expires_at": subscription.expires_at.isoformat(),
            "next_renewal_date": subscription.next_renewal_date.isoformat() if subscription.next_renewal_date else None,
            "auto_renew": subscription.auto_renew,
        },
    }


@router.post("/subscribe")
async def subscribe():
    """구독 시작 (추후 구현)"""
    return {"message": "Subscribe - to be implemented"}
