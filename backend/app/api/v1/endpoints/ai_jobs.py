from datetime import datetime
from typing import Optional, List
from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, and_, or_
from sqlalchemy.orm import selectinload

from app.core.database import get_db
from app.core.dependencies import get_current_user, get_current_admin_user
from app.models.user import User
from app.models.ai_job import AIJob, AIJobType, AIJobStatus, AIJobProvider
from app.models.content import Content, ContentType, Episode
from app.schemas.ai_job import AIJobCreate, AIJobResponse
from app.services.ai_video import get_ai_video_service

router = APIRouter()


async def process_ai_job(
    db: AsyncSession,
    job_id: int,
    job_type: str,
    content_id: Optional[int] = None,
    episode_id: Optional[int] = None,
):
    """
    백그라운드에서 AI 작업을 처리하는 함수
    
    Args:
        db: 데이터베이스 세션
        job_id: AI 작업 ID
        job_type: 작업 타입 (text_to_video, audio_to_summary 등)
        content_id: 콘텐츠 ID
        episode_id: 에피소드 ID
    """
    try:
        # AI Job 조회
        result = await db.execute(select(AIJob).where(AIJob.id == job_id))
        ai_job = result.scalar_one_or_none()
        
        if not ai_job:
            raise ValueError(f"AI Job {job_id} not found")
        
        # 작업 타입에 따라 처리
        if job_type == AIJobType.TEXT_TO_VIDEO.value or job_type == "SHORTS_GEN":
            # 숏폼 영상 생성
            await process_shorts_generation(db, ai_job, content_id, episode_id)
        elif job_type == AIJobType.AUDIO_TO_SUMMARY.value or job_type == "SUMMARY_GEN":
            # 오디오 요약 생성
            await process_audio_summary(db, ai_job, content_id, episode_id)
        else:
            raise ValueError(f"Unsupported job type: {job_type}")
            
    except Exception as e:
        # 에러 발생 시 AI Job 상태 업데이트
        result = await db.execute(select(AIJob).where(AIJob.id == job_id))
        ai_job = result.scalar_one_or_none()
        if ai_job:
            ai_job.status = AIJobStatus.FAILED
            ai_job.error_message = str(e)
            ai_job.completed_at = datetime.utcnow()
            await db.commit()


async def process_shorts_generation(
    db: AsyncSession,
    ai_job: AIJob,
    content_id: Optional[int],
    episode_id: Optional[int],
):
    """
    숏폼 영상 생성 처리
    
    Args:
        db: 데이터베이스 세션
        ai_job: AI 작업 객체
        content_id: 콘텐츠 ID
        episode_id: 에피소드 ID
    """
    try:
        # 콘텐츠 또는 에피소드 정보 조회
        text_prompt = None
        image_url = None
        
        if episode_id:
            # 에피소드에서 텍스트와 이미지 가져오기
            episode_result = await db.execute(
                select(Episode).where(Episode.id == episode_id)
            )
            episode = episode_result.scalar_one_or_none()
            
            if not episode:
                raise ValueError(f"Episode {episode_id} not found")
            
            text_prompt = episode.content_text or episode.title
            image_url = episode.thumbnail_url
            
            # 콘텐츠 정보도 가져오기
            content_result = await db.execute(
                select(Content).where(Content.id == episode.content_id)
            )
            content = content_result.scalar_one_or_none()
            
            if content and not image_url:
                image_url = content.thumbnail_url or content.cover_image_url
                
        elif content_id:
            # 콘텐츠에서 텍스트와 이미지 가져오기
            content_result = await db.execute(
                select(Content).where(Content.id == content_id)
            )
            content = content_result.scalar_one_or_none()
            
            if not content:
                raise ValueError(f"Content {content_id} not found")
            
            text_prompt = content.description or content.title
            image_url = content.thumbnail_url or content.cover_image_url
        
        # 입력 데이터가 없는 경우
        if not text_prompt:
            raise ValueError("No text prompt available for video generation")
        
        if not image_url:
            raise ValueError("No image available for video generation")
        
        # AI Video Service 호출
        ai_video_service = get_ai_video_service()
        
        # 모델 제공자 결정 (기본값: nova_reel)
        model_provider = "nova_reel"
        if ai_job.provider == AIJobProvider.BEDROCK_STABLE_VIDEO:
            model_provider = "stable_video"
        
        # 비디오 생성
        await ai_video_service.create_video_from_text_and_image(
            db=db,
            ai_job_id=ai_job.id,
            text_prompt=text_prompt[:500],  # 프롬프트 길이 제한
            image_s3_url=image_url,
            model_provider=model_provider,
            user_id=ai_job.user_id,
        )
        
    except Exception as e:
        # 에러 발생 시 상태 업데이트
        ai_job.status = AIJobStatus.FAILED
        ai_job.error_message = str(e)
        ai_job.completed_at = datetime.utcnow()
        await db.commit()
        raise


async def process_audio_summary(
    db: AsyncSession,
    ai_job: AIJob,
    content_id: Optional[int],
    episode_id: Optional[int],
):
    """
    오디오 요약 생성 처리 (추후 구현)
    
    Args:
        db: 데이터베이스 세션
        ai_job: AI 작업 객체
        content_id: 콘텐츠 ID
        episode_id: 에피소드 ID
    """
    # TODO: 오디오 요약 서비스 구현
    ai_job.status = AIJobStatus.FAILED
    ai_job.error_message = "Audio summary generation not yet implemented"
    ai_job.completed_at = datetime.utcnow()
    await db.commit()
    raise NotImplementedError("Audio summary generation not yet implemented")


@router.post("/jobs", response_model=AIJobResponse, status_code=status.HTTP_201_CREATED)
async def create_ai_job(
    job_data: AIJobCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """
    AI 작업 생성 요청 (ADMIN-REQ-008)
    
    작업이 생성되면 백그라운드 태스크로 실제 AI 서비스를 호출합니다.
    
    지원하는 작업 타입:
    - text_to_video (SHORTS_GEN): 텍스트+이미지 → 숏폼 영상
    - audio_to_summary (SUMMARY_GEN): 오디오 → 텍스트 요약
    """
    # 작업 타입 검증
    try:
        # 요구사항의 SHORTS_GEN, SUMMARY_GEN을 기존 타입으로 매핑
        if job_data.job_type.upper() == "SHORTS_GEN":
            job_type_enum = AIJobType.TEXT_TO_VIDEO
        elif job_data.job_type.upper() == "SUMMARY_GEN":
            job_type_enum = AIJobType.AUDIO_TO_SUMMARY
        else:
            job_type_enum = AIJobType(job_data.job_type)
    except ValueError:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Invalid job_type: {job_data.job_type}. Must be one of: {[e.value for e in AIJobType]} or SHORTS_GEN, SUMMARY_GEN"
        )
    
    # 콘텐츠 또는 에피소드 존재 확인
    if job_data.content_id:
        content_result = await db.execute(
            select(Content).where(Content.id == job_data.content_id)
        )
        content = content_result.scalar_one_or_none()
        if not content:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Content with id {job_data.content_id} not found"
            )
    
    if job_data.episode_id:
        episode_result = await db.execute(
            select(Episode).where(Episode.id == job_data.episode_id)
        )
        episode = episode_result.scalar_one_or_none()
        if not episode:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Episode with id {job_data.episode_id} not found"
            )
    
    # Provider 검증
    provider_enum = None
    if job_data.provider:
        try:
            provider_enum = AIJobProvider(job_data.provider)
        except ValueError:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Invalid provider: {job_data.provider}"
            )
    
    # AI Job 생성
    ai_job = AIJob(
        user_id=current_user.id,
        content_id=job_data.content_id,
        episode_id=job_data.episode_id,
        job_type=job_type_enum,
        status=AIJobStatus.PENDING,
        provider=provider_enum,
        input_text=job_data.input_text,
        input_audio_url=job_data.input_audio_url,
        input_metadata=job_data.input_metadata,
    )
    
    db.add(ai_job)
    await db.commit()
    await db.refresh(ai_job)
    
    # 백그라운드 태스크로 AI 작업 처리 시작
    # FastAPI의 BackgroundTasks는 비동기 함수를 직접 지원하지 않으므로,
    # 별도의 비동기 태스크 실행 방법을 사용합니다.
    # 프로덕션에서는 Celery, RQ, 또는 별도 워커 프로세스를 사용하는 것을 권장합니다.
    
    from app.core.database import AsyncSessionLocal
    import asyncio
    
    async def run_ai_job_task():
        """비동기 AI 작업 실행 (별도 세션 사용)"""
        async with AsyncSessionLocal() as session:
            try:
                await process_ai_job(
                    db=session,
                    job_id=ai_job.id,
                    job_type=job_data.job_type,
                    content_id=job_data.content_id,
                    episode_id=job_data.episode_id,
                )
            except Exception as e:
                # 에러 로깅
                import logging
                logger = logging.getLogger(__name__)
                logger.error(f"Error processing AI job {ai_job.id}: {e}", exc_info=True)
    
    # 백그라운드에서 실행
    asyncio.create_task(run_ai_job_task())
    
    return AIJobResponse.model_validate(ai_job)


@router.get("/jobs", response_model=List[AIJobResponse])
async def list_ai_jobs(
    job_type: Optional[str] = Query(None, description="작업 타입 필터"),
    status_filter: Optional[str] = Query(None, alias="status", description="상태 필터"),
    content_id: Optional[int] = Query(None, description="콘텐츠 ID 필터"),
    user_id: Optional[int] = Query(None, description="사용자 ID 필터"),
    skip: int = Query(0, ge=0),
    limit: int = Query(20, ge=1, le=100),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """
    AI 작업 목록 및 상태 조회 (ADMIN-REQ-008)
    
    필터링 옵션:
    - job_type: text_to_video, audio_to_summary 등
    - status: pending, processing, completed, failed, cancelled
    - content_id: 특정 콘텐츠의 작업만 조회
    - user_id: 특정 사용자의 작업만 조회 (관리자만 가능)
    """
    query = select(AIJob)
    
    # 필터 적용
    filters = []
    
    # 일반 사용자는 자신의 작업만 조회 가능
    if current_user.role.value != "admin":
        filters.append(AIJob.user_id == current_user.id)
    elif user_id:
        # 관리자는 특정 사용자의 작업 조회 가능
        filters.append(AIJob.user_id == user_id)
    
    if job_type:
        try:
            # SHORTS_GEN, SUMMARY_GEN 매핑
            if job_type.upper() == "SHORTS_GEN":
                job_type_enum = AIJobType.TEXT_TO_VIDEO
            elif job_type.upper() == "SUMMARY_GEN":
                job_type_enum = AIJobType.AUDIO_TO_SUMMARY
            else:
                job_type_enum = AIJobType(job_type)
            filters.append(AIJob.job_type == job_type_enum)
        except ValueError:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Invalid job_type: {job_type}"
            )
    
    if status_filter:
        try:
            status_enum = AIJobStatus(status_filter)
            filters.append(AIJob.status == status_enum)
        except ValueError:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Invalid status: {status_filter}"
            )
    
    if content_id:
        filters.append(AIJob.content_id == content_id)
    
    if filters:
        query = query.where(and_(*filters))
    
    # 정렬 및 페이징
    query = query.order_by(AIJob.created_at.desc()).offset(skip).limit(limit)
    
    result = await db.execute(query)
    jobs = result.scalars().all()
    
    return [AIJobResponse.model_validate(job) for job in jobs]


@router.get("/jobs/{job_id}", response_model=AIJobResponse)
async def get_ai_job(
    job_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """
    AI 작업 상세 조회
    
    일반 사용자는 자신의 작업만 조회 가능합니다.
    """
    result = await db.execute(select(AIJob).where(AIJob.id == job_id))
    job = result.scalar_one_or_none()
    
    if not job:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"AI Job with id {job_id} not found"
        )
    
    # 권한 확인: 일반 사용자는 자신의 작업만 조회 가능
    if current_user.role.value != "admin" and job.user_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Not enough permissions to view this job"
        )
    
    return AIJobResponse.model_validate(job)
