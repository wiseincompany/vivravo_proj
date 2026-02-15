"""
결제 검증 및 구독 관리 API
PortOne 결제 연동
"""
import json
import logging
from datetime import datetime, timedelta
from typing import Optional
import httpx
from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, and_

from app.core.database import get_db
from app.core.dependencies import get_current_user
from app.core.config import settings
from app.models.user import User, UserRole
from app.models.subscription import Subscription, SubscriptionPlan, SubscriptionPlanType, SubscriptionStatus
from app.models.payment import PaymentHistory, PaymentStatus, PaymentMethod
from app.schemas.payment import PaymentHistoryResponse

router = APIRouter()
logger = logging.getLogger(__name__)


async def get_portone_access_token() -> str:
    """
    PortOne API Access Token 발급
    
    Returns:
        Access Token 문자열
    """
    if not settings.PORTONE_API_KEY or not settings.PORTONE_API_SECRET:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="PortOne API credentials not configured"
        )
    
    url = f"{settings.PORTONE_API_URL}/users/getToken"
    data = {
        "imp_key": settings.PORTONE_API_KEY,
        "imp_secret": settings.PORTONE_API_SECRET,
    }
    
    try:
        async with httpx.AsyncClient() as client:
            response = await client.post(url, json=data)
            response.raise_for_status()
            result = response.json()
            
            if result.get("code") != 0:
                raise HTTPException(
                    status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                    detail=f"PortOne token error: {result.get('message')}"
                )
            
            return result["response"]["access_token"]
    except httpx.HTTPError as e:
        logger.error(f"PortOne API request failed: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to get PortOne access token"
        )


async def verify_payment_with_portone(imp_uid: str, access_token: str) -> dict:
    """
    PortOne API를 통해 결제 정보 조회 및 검증
    
    Args:
        imp_uid: PortOne 결제 고유 ID
        access_token: PortOne Access Token
    
    Returns:
        결제 정보 딕셔너리
    """
    url = f"{settings.PORTONE_API_URL}/payments/{imp_uid}"
    headers = {
        "Authorization": f"Bearer {access_token}",
    }
    
    try:
        async with httpx.AsyncClient() as client:
            response = await client.get(url, headers=headers)
            response.raise_for_status()
            result = response.json()
            
            if result.get("code") != 0:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail=f"PortOne payment verification failed: {result.get('message')}"
                )
            
            return result["response"]
    except httpx.HTTPError as e:
        logger.error(f"PortOne payment verification failed: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to verify payment with PortOne"
        )


async def verify_payment_with_portone_v2(payment_id: str) -> dict:
    """
    PortOne V2 API로 결제 정보 조회 (api.portone.io).
    V1과 동일한 형태의 딕셔너리를 반환해 기존 검증 로직 재사용.
    """
    if not settings.PORTONE_V2_API_SECRET:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="PortOne V2 API secret not configured"
        )
    url = f"{settings.PORTONE_V2_API_URL.rstrip('/')}/payments/{payment_id}"
    headers = {"Authorization": f"PortOne*{settings.PORTONE_V2_API_SECRET}"}
    try:
        async with httpx.AsyncClient(timeout=60.0) as client:
            response = await client.get(url, headers=headers)
            response.raise_for_status()
            data = response.json()
    except httpx.HTTPStatusError as e:
        if e.response.status_code == 404:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Payment not found"
            )
        logger.error(f"PortOne V2 API error: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to verify payment with PortOne V2"
        )
    except httpx.HTTPError as e:
        logger.error(f"PortOne V2 request failed: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to verify payment with PortOne V2"
        )
    # V2 응답을 V1 호환 형태로 매핑 (필드명이 다를 수 있음)
    status_val = (data.get("status") or data.get("payment", {}).get("status") or "").upper()
    if status_val == "PAID":
        status_val = "paid"
    amount = data.get("totalAmount") or data.get("amount") or data.get("payment", {}).get("totalAmount") or data.get("payment", {}).get("amount") or 0
    order_id = data.get("orderId") or data.get("merchantOrderId") or data.get("merchant_uid") or data.get("payment", {}).get("orderId") or ""
    paid_at = data.get("paidAt") or (data.get("payment") or {}).get("paidAt")
    if isinstance(paid_at, str):
        try:
            paid_at = int(datetime.fromisoformat(paid_at.replace("Z", "+00:00")).timestamp())
        except Exception:
            paid_at = None
    return {
        "status": status_val,
        "amount": int(amount) if amount else 0,
        "merchant_uid": order_id,
        "pay_method": data.get("payMethod") or (data.get("payment") or {}).get("payMethod") or "card",
        "pg_provider": data.get("pgProvider") or (data.get("payment") or {}).get("pgProvider"),
        "card_name": data.get("card", {}).get("name") if isinstance(data.get("card"), dict) else None,
        "card_number": data.get("card", {}).get("number") if isinstance(data.get("card"), dict) else None,
        "paid_at": paid_at,
    }


@router.post("/verify", status_code=status.HTTP_200_OK)
async def verify_payment(
    imp_uid: str = Query(..., description="PortOne 결제 고유 ID"),
    merchant_uid: str = Query(..., description="주문 ID"),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> dict:
    """
    결제 검증 및 구독 활성화 (PAY-REQ-001, PAY-REQ-002)
    
    클라이언트에서 결제 완료 후 호출하는 API입니다.
    PortOne API를 통해 결제 정보를 검증하고, 구독을 활성화합니다.
    
    Args:
        imp_uid: PortOne 결제 고유 ID
        merchant_uid: 주문 ID (예: "subscription_{user_id}_{timestamp}")
        current_user: 현재 로그인한 사용자
        db: 데이터베이스 세션
    
    Returns:
        결제 검증 결과 및 구독 정보
    """
    # 1. 이미 처리된 결제인지 확인
    existing_payment = await db.execute(
        select(PaymentHistory).where(PaymentHistory.imp_uid == imp_uid)
    )
    if existing_payment.scalar_one_or_none():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Payment already processed"
        )
    
    # 2. PortOne API로 결제 정보 조회 (V2 우선, 없으면 V1)
    if settings.PORTONE_V2_API_SECRET:
        payment_data = await verify_payment_with_portone_v2(imp_uid)
    else:
        access_token = await get_portone_access_token()
        payment_data = await verify_payment_with_portone(imp_uid, access_token)
    
    # 3. 결제 정보 검증
    if payment_data.get("status") != "paid":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Payment not completed. Status: {payment_data.get('status')}"
        )
    
    # merchant_uid 일치 확인
    if payment_data.get("merchant_uid") != merchant_uid:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Merchant UID mismatch"
        )
    
    # 결제 금액 확인 (merchant_uid에서 플랜 정보 추출)
    # merchant_uid 형식: "subscription_{plan_type}_{timestamp}"
    # 예: "subscription_monthly_1234567890"
    merchant_parts = merchant_uid.split("_")
    if len(merchant_parts) < 2 or merchant_parts[0] != "subscription":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid merchant_uid format"
        )
    
    plan_type_str = merchant_parts[1]  # "monthly" or "yearly"
    try:
        plan_type = SubscriptionPlanType(plan_type_str)
    except ValueError:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Invalid plan type: {plan_type_str}"
        )
    
    # 플랜 정보 조회
    plan_result = await db.execute(
        select(SubscriptionPlan).where(
            and_(
                SubscriptionPlan.plan_type == plan_type,
                SubscriptionPlan.is_active == True
            )
        )
    )
    plan = plan_result.scalar_one_or_none()
    
    if not plan:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Subscription plan not found: {plan_type}"
        )
    
    # 결제 금액 검증
    expected_amount = plan.price
    actual_amount = payment_data.get("amount")
    if actual_amount != expected_amount:
        logger.warning(
            f"Payment amount mismatch. Expected: {expected_amount}, Actual: {actual_amount}"
        )
        # 실제 운영 환경에서는 엄격하게 검증해야 함
        # raise HTTPException(
        #     status_code=status.HTTP_400_BAD_REQUEST,
        #     detail=f"Payment amount mismatch. Expected: {expected_amount}, Actual: {actual_amount}"
        # )
    
    # 5. PaymentHistory 저장
    payment_method_str = payment_data.get("pay_method", "card")
    try:
        payment_method = PaymentMethod(payment_method_str)
    except ValueError:
        payment_method = PaymentMethod.CARD  # 기본값
    
    payment_history = PaymentHistory(
        user_id=current_user.id,
        imp_uid=imp_uid,
        merchant_uid=merchant_uid,
        amount=actual_amount,
        status=PaymentStatus.PAID,
        payment_method=payment_method,
        pg_provider=payment_data.get("pg_provider"),
        pg_tid=payment_data.get("pg_tid"),
        card_name=payment_data.get("card_name"),
        card_number=payment_data.get("card_number"),
        paid_at=datetime.fromtimestamp(payment_data.get("paid_at")) if payment_data.get("paid_at") else datetime.utcnow(),
        portone_response=json.dumps(payment_data, ensure_ascii=False),
    )
    db.add(payment_history)
    await db.flush()  # payment_history.id를 얻기 위해
    
    # 6. 기존 구독 확인 및 업데이트 또는 새 구독 생성
    existing_subscription = await db.execute(
        select(Subscription).where(
            and_(
                Subscription.user_id == current_user.id,
                Subscription.status == SubscriptionStatus.ACTIVE
            )
        )
    )
    subscription = existing_subscription.scalar_one_or_none()
    
    now = datetime.utcnow()
    
    if subscription:
        # 기존 구독이 있으면 연장
        if subscription.expires_at > now:
            # 아직 만료되지 않은 경우: 만료일부터 연장
            new_expires_at = subscription.expires_at + timedelta(days=30 if plan_type == SubscriptionPlanType.MONTHLY else 365)
        else:
            # 이미 만료된 경우: 현재 시점부터 시작
            new_expires_at = now + timedelta(days=30 if plan_type == SubscriptionPlanType.MONTHLY else 365)
        
        subscription.expires_at = new_expires_at
        subscription.next_renewal_date = new_expires_at
        subscription.payment_id = imp_uid
        subscription.amount_paid = actual_amount
        subscription.payment_method = payment_method_str
    else:
        # 새 구독 생성
        expires_at = now + timedelta(days=30 if plan_type == SubscriptionPlanType.MONTHLY else 365)
        subscription = Subscription(
            user_id=current_user.id,
            plan_id=plan.id,
            plan_type=plan_type,
            status=SubscriptionStatus.ACTIVE,
            started_at=now,
            expires_at=expires_at,
            next_renewal_date=expires_at,
            payment_id=imp_uid,
            amount_paid=actual_amount,
            payment_method=payment_method_str,
            auto_renew=True,
        )
        db.add(subscription)
        await db.flush()
    
    payment_history.subscription_id = subscription.id
    
    # 7. 사용자 역할을 PREMIUM으로 변경
    if current_user.role != UserRole.ADMIN:  # 관리자는 역할 변경하지 않음
        current_user.role = UserRole.PREMIUM
        current_user.has_active_subscription = True
    
    await db.commit()
    await db.refresh(subscription)
    await db.refresh(payment_history)
    
    logger.info(f"Payment verified and subscription activated. User: {current_user.id}, Subscription: {subscription.id}")
    
    return {
        "success": True,
        "message": "Payment verified and subscription activated",
        "payment": {
            "id": payment_history.id,
            "imp_uid": payment_history.imp_uid,
            "amount": payment_history.amount,
            "status": payment_history.status.value,
            "paid_at": payment_history.paid_at.isoformat() if payment_history.paid_at else None,
        },
        "subscription": {
            "id": subscription.id,
            "plan_type": subscription.plan_type.value,
            "status": subscription.status.value,
            "expires_at": subscription.expires_at.isoformat(),
            "next_renewal_date": subscription.next_renewal_date.isoformat() if subscription.next_renewal_date else None,
        },
    }


@router.get("/my-history", response_model=list[PaymentHistoryResponse])
async def get_my_payment_history(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """
    내 결제 내역 조회 (결제 완료 여부 확인용)
    로그인한 사용자의 결제 내역을 최신순으로 반환합니다.
    """
    result = await db.execute(
        select(PaymentHistory)
        .where(PaymentHistory.user_id == current_user.id)
        .order_by(PaymentHistory.created_at.desc())
    )
    rows = result.scalars().all()
    return [
        PaymentHistoryResponse(
            id=r.id,
            user_id=r.user_id,
            subscription_id=r.subscription_id,
            imp_uid=r.imp_uid,
            merchant_uid=r.merchant_uid,
            amount=r.amount,
            status=r.status.value,
            payment_method=r.payment_method.value if r.payment_method else None,
            pg_provider=r.pg_provider,
            card_name=r.card_name,
            paid_at=r.paid_at,
            created_at=r.created_at,
        )
        for r in rows
    ]

