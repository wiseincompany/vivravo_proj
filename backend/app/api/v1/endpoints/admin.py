from datetime import datetime, timedelta
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, and_, or_

from app.core.database import get_db
from app.core.dependencies import get_current_active_superuser
from app.models.user import User, UserRole
from app.models.content import Content, ContentStatus
from app.models.ai_job import AIJob, AIJobStatus
from app.models.subscription import Subscription, SubscriptionStatus
from app.models.admin_log import AdminLog
from app.schemas.admin import (
    DashboardResponse,
    UserStats,
    ContentStats,
    SystemStatus,
    RecentActivity,
    UserTrendData,
    AdminUserListItem,
    AdminUserListResponse,
    AdminUserUpdate,
)

router = APIRouter()


@router.get("/dashboard", response_model=DashboardResponse)
async def get_dashboard(
    current_user: User = Depends(get_current_active_superuser),
    db: AsyncSession = Depends(get_db),
):
    """
    운영 대시보드 데이터 조회 (ADMIN-REQ-002)
    
    관리자 권한(Superuser)이 있는 유저만 호출 가능합니다.
    
    반환 데이터:
    - User Stats: 전체 사용자 수, 오늘 신규 가입자 수, 유료 구독자 수
    - Content Stats: 전체 콘텐츠 수, 검수 대기 중인 콘텐츠 수, AI 작업 대기 수
    - System Status: 시스템 상태 정보
    - Recent Activities: 최근 5건의 활동 로그
    """
    # 오늘 날짜 계산 (UTC 기준)
    today = datetime.utcnow()
    today_start = today.replace(hour=0, minute=0, second=0, microsecond=0)
    
    # 이번 달 1일
    this_month_start = today.replace(day=1, hour=0, minute=0, second=0, microsecond=0)
    
    # 지난 달 1일 계산
    if this_month_start.month == 1:
        last_month_start = datetime(this_month_start.year - 1, 12, 1, 0, 0, 0)
    else:
        last_month_start = datetime(this_month_start.year, this_month_start.month - 1, 1, 0, 0, 0)
    
    # 다음 달 1일 계산 (이번 달 마지막 날까지 포함하기 위해)
    if this_month_start.month == 12:
        next_month_start = datetime(this_month_start.year + 1, 1, 1, 0, 0, 0)
    else:
        next_month_start = datetime(this_month_start.year, this_month_start.month + 1, 1, 0, 0, 0)
    
    # 이번 주 시작 (월요일)
    days_since_monday = today.weekday()  # 0=월요일, 6=일요일
    this_week_start = today_start - timedelta(days=days_since_monday)
    
    # 지난 주 시작
    last_week_start = this_week_start - timedelta(days=7)
    last_week_end = this_week_start - timedelta(seconds=1)
    
    # 1. User Stats
    # 전체 사용자 수
    total_users_result = await db.execute(select(func.count(User.id)))
    total_users = total_users_result.scalar_one() or 0
    
    # 오늘 신규 가입자 수
    new_users_today_result = await db.execute(
        select(func.count(User.id)).where(User.created_at >= today_start)
    )
    new_users_today = new_users_today_result.scalar_one() or 0
    
    # 유료 구독자 수 (활성 구독 상태인 사용자)
    paid_subscribers_result = await db.execute(
        select(func.count(func.distinct(Subscription.user_id))).where(
            and_(
                Subscription.status == SubscriptionStatus.ACTIVE,
                Subscription.expires_at >= datetime.utcnow()
            )
        )
    )
    paid_subscribers = paid_subscribers_result.scalar_one() or 0
    
    # 총 사용자 증감률 계산 (이번 달 vs 지난 달)
    this_month_users_result = await db.execute(
        select(func.count(User.id)).where(
            and_(
                User.created_at >= this_month_start,
                User.created_at < next_month_start
            )
        )
    )
    this_month_users = this_month_users_result.scalar_one() or 0
    
    last_month_users_result = await db.execute(
        select(func.count(User.id)).where(
            and_(
                User.created_at >= last_month_start,
                User.created_at < this_month_start
            )
        )
    )
    last_month_users = last_month_users_result.scalar_one() or 0
    
    total_users_trend = None
    if last_month_users > 0:
        change_percent = ((this_month_users - last_month_users) / last_month_users) * 100
        sign = '+' if change_percent >= 0 else ''
        total_users_trend = f"{sign}{change_percent:.1f}% 이번 달"
    elif this_month_users > 0:
        total_users_trend = f"+100% 이번 달"
    
    user_stats = UserStats(
        total_users=total_users,
        new_users_today=new_users_today,
        paid_subscribers=paid_subscribers,
        total_users_trend=total_users_trend,
    )
    
    # 2. Content Stats
    # 전체 콘텐츠 수
    total_contents_result = await db.execute(select(func.count(Content.id)))
    total_contents = total_contents_result.scalar_one() or 0
    
    # 검수 대기 중인 콘텐츠 수 (DRAFT 상태)
    pending_review_result = await db.execute(
        select(func.count(Content.id)).where(Content.status == ContentStatus.DRAFT)
    )
    pending_review = pending_review_result.scalar_one() or 0
    
    # AI 작업 대기 수 (PENDING 또는 PROCESSING 상태)
    ai_jobs_pending_result = await db.execute(
        select(func.count(AIJob.id)).where(
            or_(
                AIJob.status == AIJobStatus.PENDING,
                AIJob.status == AIJobStatus.PROCESSING
            )
        )
    )
    ai_jobs_pending = ai_jobs_pending_result.scalar_one() or 0
    
    # 신규 콘텐츠 증감률 계산 (이번 주 vs 지난 주)
    this_week_contents_result = await db.execute(
        select(func.count(Content.id)).where(
            and_(
                Content.created_at >= this_week_start,
                Content.created_at < today_start + timedelta(days=1)
            )
        )
    )
    this_week_contents = this_week_contents_result.scalar_one() or 0
    
    last_week_contents_result = await db.execute(
        select(func.count(Content.id)).where(
            and_(
                Content.created_at >= last_week_start,
                Content.created_at < this_week_start
            )
        )
    )
    last_week_contents = last_week_contents_result.scalar_one() or 0
    
    total_contents_trend = None
    if last_week_contents > 0:
        change_count = this_week_contents - last_week_contents
        sign = '+' if change_count >= 0 else ''
        total_contents_trend = f"{sign}{change_count} 이번 주"
    elif this_week_contents > 0:
        total_contents_trend = f"+{this_week_contents} 이번 주"
    
    content_stats = ContentStats(
        total_contents=total_contents,
        pending_review=pending_review,
        ai_jobs_pending=ai_jobs_pending,
        total_contents_trend=total_contents_trend,
    )
    
    # 3. System Status
    # 간단한 시스템 상태 (향후 에러 로그나 배포 정보 추가 가능)
    system_status = SystemStatus(
        status="healthy",
        message="시스템 정상 운영 중",
        last_deployment=None,  # 향후 배포 정보 추가 가능
    )
    
    # 4. Recent Activities
    # 최근 5건의 활동 로그 조회 (AdminLog + 최근 가입자 + 최근 콘텐츠)
    activities = []
    
    # AdminLog에서 최근 활동 조회
    recent_logs_result = await db.execute(
        select(AdminLog)
        .order_by(AdminLog.created_at.desc())
        .limit(5)
    )
    recent_logs = recent_logs_result.scalars().all()
    
    for log in recent_logs:
        # 관리자 정보 조회
        username = None
        if log.admin_id:
            user_result = await db.execute(select(User).where(User.id == log.admin_id))
            user = user_result.scalar_one_or_none()
            if user:
                username = user.username
        
        activities.append(RecentActivity(
            id=log.id,
            action_type=log.action_type.value if hasattr(log.action_type, 'value') else str(log.action_type),
            user_id=log.admin_id,
            username=username,
            description=log.description or f"{log.action_type} 작업 수행",
            created_at=log.created_at,
        ))
    
    # AdminLog가 5개 미만인 경우, 최근 가입자와 콘텐츠 업로드로 보완
    if len(activities) < 5:
        # 최근 가입자 조회
        recent_users_result = await db.execute(
            select(User)
            .order_by(User.created_at.desc())
            .limit(5 - len(activities))
        )
        recent_users = recent_users_result.scalars().all()
        
        for user in recent_users:
            # 이미 AdminLog에 포함된 활동이 아닌 경우만 추가
            if not any(act.user_id == user.id and "가입" in act.description for act in activities):
                activities.append(RecentActivity(
                    id=user.id + 1000000,  # 임시 ID (AdminLog와 구분)
                    action_type="user_register",
                    user_id=user.id,
                    username=user.username,
                    description=f"{user.username}님이 가입했습니다",
                    created_at=user.created_at,
                ))
        
        # 최근 콘텐츠 업로드 조회
        if len(activities) < 5:
            recent_contents_result = await db.execute(
                select(Content)
                .order_by(Content.created_at.desc())
                .limit(5 - len(activities))
            )
            recent_contents = recent_contents_result.scalars().all()
            
            for content in recent_contents:
                # 작가 정보 조회
                author_name = content.author_name
                if content.author_id:
                    author_result = await db.execute(select(User).where(User.id == content.author_id))
                    author = author_result.scalar_one_or_none()
                    if author:
                        author_name = author.username
                
                activities.append(RecentActivity(
                    id=content.id + 2000000,  # 임시 ID (AdminLog와 구분)
                    action_type="content_create",
                    user_id=content.author_id,
                    username=author_name,
                    description=f"{author_name}님이 '{content.title}' 콘텐츠를 업로드했습니다",
                    created_at=content.created_at,
                ))
    
    # 최신순으로 정렬하고 5개만 반환
    activities.sort(key=lambda x: x.created_at, reverse=True)
    activities = activities[:5]
    
    # 5. 최근 7일간 가입자 추이 데이터
    user_trend = []
    days_kr = ['월', '화', '수', '목', '금', '토', '일']
    today = datetime.utcnow().replace(hour=0, minute=0, second=0, microsecond=0)
    
    for i in range(6, -1, -1):  # 6일 전부터 오늘까지 (7일)
        date_start = today - timedelta(days=i)
        date_end = date_start + timedelta(days=1)
        
        # 해당 일자에 가입한 사용자 수 조회
        users_count_result = await db.execute(
            select(func.count(User.id)).where(
                and_(
                    User.created_at >= date_start,
                    User.created_at < date_end
                )
            )
        )
        users_count = users_count_result.scalar_one() or 0
        
        # 요일 계산
        day_index = date_start.weekday()  # 0=월요일, 6=일요일
        day_name = days_kr[day_index]
        
        user_trend.append(UserTrendData(
            date=day_name,
            가입자=users_count
        ))
    
    return DashboardResponse(
        user_stats=user_stats,
        content_stats=content_stats,
        system_status=system_status,
        recent_activities=activities,
        user_trend=user_trend,
    )


@router.get("/logs")
async def list_admin_logs():
    """관리자 로그 목록 조회 (추후 구현)"""
    return {"message": "List admin logs - to be implemented"}


@router.get("/stats")
async def get_admin_stats():
    """관리자 대시보드 통계 (추후 구현)"""
    return {"message": "Get admin stats - to be implemented"}


@router.get("/users", response_model=AdminUserListResponse)
async def list_users(
    current_user: User = Depends(get_current_active_superuser),
    db: AsyncSession = Depends(get_db),
    page: int = Query(1, ge=1, description="페이지 번호"),
    page_size: int = Query(20, ge=1, le=100, description="페이지 크기"),
    search: Optional[str] = Query(None, description="이메일/이름 검색"),
    role: Optional[str] = Query(None, description="역할 필터: user, premium, admin"),
    is_active: Optional[bool] = Query(None, description="활성 여부 필터"),
):
    """
    관리자 회원 목록 조회 (페이지네이션, 검색, 필터)
    """
    q = select(User)
    count_q = select(func.count(User.id))

    if search and search.strip():
        term = f"%{search.strip()}%"
        q = q.where(or_(User.email.ilike(term), User.username.ilike(term)))
        count_q = count_q.where(or_(User.email.ilike(term), User.username.ilike(term)))

    if role and role.strip():
        try:
            role_enum = UserRole(role.strip().lower())
            q = q.where(User.role == role_enum)
            count_q = count_q.where(User.role == role_enum)
        except ValueError:
            pass

    if is_active is not None:
        q = q.where(User.is_active == is_active)
        count_q = count_q.where(User.is_active == is_active)

    total_result = await db.execute(count_q)
    total = total_result.scalar_one() or 0

    q = q.order_by(User.created_at.desc())
    q = q.offset((page - 1) * page_size).limit(page_size)
    result = await db.execute(q)
    users = result.scalars().all()

    items = [
        AdminUserListItem(
            id=u.id,
            email=u.email,
            username=u.username,
            role=u.role.value,
            is_active=u.is_active,
            is_adult_verified=u.is_adult_verified,
            has_active_subscription=u.has_active_subscription,
            social_provider=u.social_provider.value if u.social_provider else None,
            last_login_at=u.last_login_at,
            created_at=u.created_at,
        )
        for u in users
    ]

    return AdminUserListResponse(items=items, total=total)


@router.get("/users/{user_id}", response_model=AdminUserListItem)
async def get_user(
    user_id: int,
    current_user: User = Depends(get_current_active_superuser),
    db: AsyncSession = Depends(get_db),
):
    """관리자 회원 단건 조회"""
    result = await db.execute(select(User).where(User.id == user_id))
    user = result.scalar_one_or_none()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return AdminUserListItem(
        id=user.id,
        email=user.email,
        username=user.username,
        role=user.role.value,
        is_active=user.is_active,
        is_adult_verified=user.is_adult_verified,
        has_active_subscription=user.has_active_subscription,
        social_provider=user.social_provider.value if user.social_provider else None,
        last_login_at=user.last_login_at,
        created_at=user.created_at,
    )


@router.patch("/users/{user_id}", response_model=AdminUserListItem)
async def update_user(
    user_id: int,
    body: AdminUserUpdate,
    current_user: User = Depends(get_current_active_superuser),
    db: AsyncSession = Depends(get_db),
):
    """관리자 회원 수정 (활성 여부, 역할)"""
    result = await db.execute(select(User).where(User.id == user_id))
    user = result.scalar_one_or_none()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    if body.is_active is not None:
        user.is_active = body.is_active
    if body.role is not None:
        try:
            user.role = UserRole(body.role.strip().lower())
        except ValueError:
            raise HTTPException(status_code=400, detail="Invalid role")

    await db.commit()
    await db.refresh(user)

    return AdminUserListItem(
        id=user.id,
        email=user.email,
        username=user.username,
        role=user.role.value,
        is_active=user.is_active,
        is_adult_verified=user.is_adult_verified,
        has_active_subscription=user.has_active_subscription,
        social_provider=user.social_provider.value if user.social_provider else None,
        last_login_at=user.last_login_at,
        created_at=user.created_at,
    )
