from datetime import datetime
from typing import Optional, List
import json
import io
import pandas as pd
from fastapi import APIRouter, Depends, HTTPException, status, Query, UploadFile, File, Form
from fastapi.responses import FileResponse, StreamingResponse
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, and_, or_
from sqlalchemy.orm import selectinload

from app.core.database import get_db
from app.core.dependencies import (
    get_current_user,
    get_current_admin_user,
    get_current_user_optional,
    check_subscription_access,
)
from app.core.file_upload import save_upload_file, delete_file
from app.models.user import User, UserRole
from app.models.content import (
    Content, 
    ContentType, 
    ContentStatus, 
    ContentAgeRating,
    Episode,
    Genre,
    Tag,
    content_genres,
    content_tags
)
from app.schemas.content import (
    ContentCreate,
    ContentUpdate,
    ContentResponse,
    ContentListResponse,
    ContentAdminListResponse,
    ContentAdminItemResponse,
    LatestEpisodeInfo,
    EpisodeCreate,
    EpisodeResponse,
    GenreResponse,
    TagResponse,
)

router = APIRouter()


@router.post("/", response_model=ContentResponse, status_code=status.HTTP_201_CREATED)
async def create_content(
    title: str = Form(...),
    subtitle: Optional[str] = Form(None),
    description: Optional[str] = Form(None),
    content_type: str = Form(...),
    author_name: str = Form(...),
    narrator_name: Optional[str] = Form(None),  # 성우명 (오디오북용)
    publisher: Optional[str] = Form(None),  # 출판사
    author_id: Optional[int] = Form(None),
    author_detail_id: Optional[int] = Form(None),
    age_rating: str = Form("all"),
    is_premium: bool = Form(False),
    first_episode_free: bool = Form(True),
    genre_ids: Optional[str] = Form(None),  # JSON 문자열 또는 쉼표 구분
    tag_ids: Optional[str] = Form(None),  # JSON 문자열 또는 쉼표 구분
    thumbnail: Optional[UploadFile] = File(None),
    cover_image: Optional[UploadFile] = File(None),
    current_user: User = Depends(get_current_admin_user),
    db: AsyncSession = Depends(get_db),
):
    """
    콘텐츠 생성 (ADMIN-REQ-003)
    
    관리자 권한이 필요합니다.
    썸네일 및 커버 이미지 업로드를 지원합니다.
    """
    # 콘텐츠 타입 검증
    try:
        content_type_enum = ContentType(content_type)
    except ValueError:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Invalid content_type: {content_type}. Must be one of: {[e.value for e in ContentType]}"
        )
    
    # 연령 등급 검증
    try:
        age_rating_enum = ContentAgeRating(age_rating)
    except ValueError:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Invalid age_rating: {age_rating}"
        )
    
    # 썸네일 이미지 저장
    thumbnail_url = None
    if thumbnail:
        try:
            thumbnail_url = await save_upload_file(thumbnail, "thumbnails", prefix="thumb")
        except ValueError as e:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=str(e)
            )
    
    # 커버 이미지 저장
    cover_image_url = None
    if cover_image:
        try:
            cover_image_url = await save_upload_file(cover_image, "thumbnails", prefix="cover")
        except ValueError as e:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=str(e)
            )
    
    # 장르 ID 파싱
    genre_id_list = []
    if genre_ids:
        try:
            # 쉼표 구분 또는 JSON 배열
            if genre_ids.startswith("["):
                import json
                genre_id_list = json.loads(genre_ids)
            else:
                genre_id_list = [int(x.strip()) for x in genre_ids.split(",") if x.strip()]
        except (ValueError, json.JSONDecodeError):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Invalid genre_ids format"
            )
    
    # 태그 ID 파싱
    tag_id_list = []
    if tag_ids:
        try:
            if tag_ids.startswith("["):
                import json
                tag_id_list = json.loads(tag_ids)
            else:
                tag_id_list = [int(x.strip()) for x in tag_ids.split(",") if x.strip()]
        except (ValueError, json.JSONDecodeError):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Invalid tag_ids format"
            )
    
    # 콘텐츠 생성
    content = Content(
        title=title,
        subtitle=subtitle,
        description=description,
        thumbnail_url=thumbnail_url,
        cover_image_url=cover_image_url,
        content_type=content_type_enum,
        author_id=author_id or current_user.id,
        author_detail_id=author_detail_id,
        author_name=author_name,
        narrator_name=narrator_name,
        publisher=publisher,
        age_rating=age_rating_enum,
        is_premium=is_premium,
        first_episode_free=first_episode_free,
        status=ContentStatus.DRAFT,
    )
    
    db.add(content)
    await db.flush()  # ID를 얻기 위해 flush
    
    # 장르 연결
    if genre_id_list:
        genres_result = await db.execute(
            select(Genre).where(Genre.id.in_(genre_id_list))
        )
        genres = genres_result.scalars().all()
        content.genres = genres
    
    # 태그 연결
    if tag_id_list:
        tags_result = await db.execute(
            select(Tag).where(Tag.id.in_(tag_id_list))
        )
        tags = tags_result.scalars().all()
        content.tags = tags
    
    await db.commit()
    await db.refresh(content)
    
    # 관계 로드
    await db.execute(
        select(Content)
        .where(Content.id == content.id)
        .options(selectinload(Content.genres), selectinload(Content.tags))
    )
    
    return ContentResponse.model_validate(content)


@router.get("/", response_model=List[ContentResponse])
async def list_contents(
    content_type: Optional[str] = Query(None, description="콘텐츠 타입 필터 (web_novel, audiobook)"),
    status_filter: Optional[str] = Query(None, alias="status", description="상태 필터"),
    sort: Optional[str] = Query("latest", description="정렬 방식: latest(최신순), popular(인기순/조회수순)"),
    genre: Optional[int] = Query(None, description="장르 ID 필터"),
    search: Optional[str] = Query(None, description="검색 키워드 (제목/작가/태그)"),
    skip: int = Query(0, ge=0),
    limit: int = Query(20, ge=1, le=100),
    current_user: Optional[User] = Depends(get_current_user_optional),
    db: AsyncSession = Depends(get_db),
):
    """
    콘텐츠 목록 조회 (USER-REQ-005, USER-REQ-008)
    
    필터링 옵션:
    - content_type: web_novel, audiobook, shorts, audio_summary
    - status: draft, published, completed, suspended, hidden
    - sort: latest(최신순), popular(인기순/조회수순)
    - genre: 장르 ID
    - search: 제목/작가/태그 키워드 검색
    
    페이지네이션:
    - skip: 건너뛸 개수 (기본값: 0)
    - limit: 가져올 개수 (기본값: 20, 최대: 100)
    """
    query = select(Content).options(
        selectinload(Content.genres),
        selectinload(Content.tags)
    )
    
    # 필터 적용
    filters = []
    
    # 콘텐츠 타입 필터
    if content_type:
        try:
            content_type_enum = ContentType(content_type)
            filters.append(Content.content_type == content_type_enum)
        except ValueError:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Invalid content_type: {content_type}"
            )
    
    # 상태 필터 (기본적으로 published만 표시, 관리자는 모든 상태 조회 가능)
    if status_filter:
        try:
            status_enum = ContentStatus(status_filter)
            filters.append(Content.status == status_enum)
        except ValueError:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Invalid status: {status_filter}"
            )
    else:
        # 관리자인 경우 모든 상태 조회 가능, 일반 사용자는 published만 표시
        if current_user and current_user.role == UserRole.ADMIN:
            # 관리자는 상태 필터 없이 모든 상태 조회
            pass
        else:
            # 기본적으로 발행된 콘텐츠만 표시
            filters.append(Content.status == ContentStatus.PUBLISHED)
    
    # 장르 필터
    if genre:
        # 장르와 연결된 콘텐츠만 조회 (서브쿼리 사용)
        genre_subquery = select(content_genres.c.content_id).where(
            content_genres.c.genre_id == genre
        )
        filters.append(Content.id.in_(genre_subquery))
    
    # 검색 필터 (제목, 작가명, 태그명에서 검색)
    if search:
        search_term = f"%{search}%"
        search_filters = [
            Content.title.ilike(search_term),
            Content.author_name.ilike(search_term),
        ]
        
        # 태그 검색을 위한 서브쿼리
        tag_subquery = select(Tag.id).where(Tag.name.ilike(search_term))
        content_with_tag = select(content_tags.c.content_id).where(
            content_tags.c.tag_id.in_(tag_subquery)
        )
        search_filters.append(Content.id.in_(content_with_tag))
        
        filters.append(or_(*search_filters))
    
    if filters:
        query = query.where(and_(*filters))
    
    # 정렬
    if sort == "popular":
        # 인기순: 조회수 내림차순
        query = query.order_by(Content.view_count.desc(), Content.created_at.desc())
    else:
        # 최신순: 생성일 내림차순 (기본값)
        query = query.order_by(Content.created_at.desc())
    
    # 페이징
    query = query.offset(skip).limit(limit)
    
    result = await db.execute(query)
    contents = result.scalars().all()
    
    return [ContentResponse.model_validate(content) for content in contents]


@router.get("/admin", response_model=ContentAdminListResponse)
async def list_contents_admin(
    content_type: Optional[str] = Query(None, alias="content_type"),
    status_filter: Optional[str] = Query(None, alias="status"),
    search: Optional[str] = Query(None),
    skip: int = Query(0, ge=0),
    limit: int = Query(20, ge=1, le=100),
    current_user: User = Depends(get_current_admin_user),
    db: AsyncSession = Depends(get_db),
):
    """관리자용 콘텐츠 목록 (페이지네이션, total 포함)"""
    query = select(Content).options(
        selectinload(Content.genres),
        selectinload(Content.tags)
    )
    filters = []

    if content_type:
        try:
            content_type_enum = ContentType(content_type)
            filters.append(Content.content_type == content_type_enum)
        except ValueError:
            raise HTTPException(status_code=400, detail=f"Invalid content_type: {content_type}")

    if status_filter:
        try:
            status_enum = ContentStatus(status_filter)
            filters.append(Content.status == status_enum)
        except ValueError:
            raise HTTPException(status_code=400, detail=f"Invalid status: {status_filter}")

    if search:
        search_term = f"%{search}%"
        search_filters = [
            Content.title.ilike(search_term),
            Content.author_name.ilike(search_term),
            Content.publisher.ilike(search_term),
        ]
        tag_subquery = select(Tag.id).where(Tag.name.ilike(search_term))
        content_with_tag = select(content_tags.c.content_id).where(
            content_tags.c.tag_id.in_(tag_subquery)
        )
        search_filters.append(Content.id.in_(content_with_tag))
        filters.append(or_(*search_filters))

    if filters:
        query = query.where(and_(*filters))

    query = query.order_by(Content.created_at.desc())

    # Total count
    count_stmt = select(func.count()).select_from(Content)
    if filters:
        count_stmt = count_stmt.where(and_(*filters))
    total_result = await db.execute(count_stmt)
    total = total_result.scalar() or 0

    # Fetch page
    query = query.offset(skip).limit(limit)
    result = await db.execute(query)
    contents = result.scalars().all()
    content_ids = [c.id for c in contents]

    # 최근 에피소드 조회 (에피소드 번호 최대인 것)
    latest_episodes_map = {}
    if content_ids:
        subq = (
            select(Episode.content_id, func.max(Episode.episode_number).label("max_ep"))
            .where(Episode.content_id.in_(content_ids))
            .group_by(Episode.content_id)
        ).subquery()
        latest_ep_stmt = (
            select(Episode)
            .join(subq, (Episode.content_id == subq.c.content_id) & (Episode.episode_number == subq.c.max_ep))
            .where(Episode.content_id.in_(content_ids))
        )
        latest_result = await db.execute(latest_ep_stmt)
        for ep in latest_result.scalars().all():
            latest_episodes_map[ep.content_id] = LatestEpisodeInfo(
                episode_number=ep.episode_number,
                title=ep.title,
                updated_at=ep.updated_at,
            )

    items = []
    for c in contents:
        base = ContentResponse.model_validate(c)
        item = ContentAdminItemResponse(**base.model_dump(), latest_episode=latest_episodes_map.get(c.id))
        items.append(item)

    return ContentAdminListResponse(items=items, total=total)


@router.get("/{content_id}", response_model=ContentResponse)
async def get_content(
    content_id: int,
    current_user: Optional[User] = Depends(get_current_user_optional),
    db: AsyncSession = Depends(get_db),
):
    """
    콘텐츠 상세 조회 (PAY-REQ-004)
    
    유료 콘텐츠인 경우 활성 구독이 필요합니다.
    """
    result = await db.execute(
        select(Content)
        .where(Content.id == content_id)
        .options(
            selectinload(Content.genres),
            selectinload(Content.tags)
            # episodes는 별도 API로 조회하므로 여기서는 로드하지 않음
        )
    )
    content = result.scalar_one_or_none()
    
    if not content:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Content with id {content_id} not found"
        )
    
    # 유료 콘텐츠인 경우 구독 상태 확인 (PAY-REQ-004)
    if content.is_premium:
        has_access = await check_subscription_access(current_user, db)
        if not has_access:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="구독이 필요합니다. 프리미엄 콘텐츠는 구독 후 이용 가능합니다."
            )
    
    return ContentResponse.model_validate(content)


@router.put("/{content_id}", response_model=ContentResponse)
async def update_content(
    content_id: int,
    title: Optional[str] = Form(None),
    subtitle: Optional[str] = Form(None),
    description: Optional[str] = Form(None),
    narrator_name: Optional[str] = Form(None),  # 성우명 (오디오북용)
    publisher: Optional[str] = Form(None),  # 출판사
    status: Optional[str] = Form(None),  # "draft", "published", "completed", "suspended", "hidden"
    age_rating: Optional[str] = Form(None),
    is_premium: Optional[bool] = Form(None),
    first_episode_free: Optional[bool] = Form(None),
    genre_ids: Optional[str] = Form(None),  # JSON 문자열 또는 쉼표 구분
    tag_ids: Optional[str] = Form(None),  # JSON 문자열 또는 쉼표 구분
    thumbnail: Optional[UploadFile] = File(None),
    cover_image: Optional[UploadFile] = File(None),
    current_user: User = Depends(get_current_admin_user),
    db: AsyncSession = Depends(get_db),
):
    """
    콘텐츠 수정 (ADMIN-REQ-003)
    
    관리자 권한이 필요합니다.
    이미지 파일 업로드를 지원합니다.
    """
    result = await db.execute(
        select(Content)
        .where(Content.id == content_id)
        .options(selectinload(Content.genres), selectinload(Content.tags))
    )
    content = result.scalar_one_or_none()
    
    if not content:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Content with id {content_id} not found"
        )
    
    # 텍스트 필드 업데이트
    if title is not None:
        content.title = title
    if subtitle is not None:
        content.subtitle = subtitle
    if description is not None:
        content.description = description
    if narrator_name is not None:
        content.narrator_name = narrator_name
    if publisher is not None:
        content.publisher = publisher
    if age_rating is not None:
        content.age_rating = age_rating
    if is_premium is not None:
        content.is_premium = is_premium
    if first_episode_free is not None:
        content.first_episode_free = first_episode_free
    
    # 썸네일 이미지 업데이트
    if thumbnail:
        try:
            # 기존 썸네일 삭제 (있는 경우)
            if content.thumbnail_url:
                delete_file(content.thumbnail_url)
            thumbnail_url = await save_upload_file(thumbnail, "thumbnails", prefix="thumb")
            content.thumbnail_url = thumbnail_url
        except ValueError as e:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=str(e)
            )
    
    # 커버 이미지 업데이트
    if cover_image:
        try:
            # 기존 커버 이미지 삭제 (있는 경우)
            if content.cover_image_url:
                delete_file(content.cover_image_url)
            cover_image_url = await save_upload_file(cover_image, "thumbnails", prefix="cover")
            content.cover_image_url = cover_image_url
        except ValueError as e:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=str(e)
            )
    
    # 상태 변경 시 published_at 업데이트
    if status is not None:
        new_status = ContentStatus(status)
        if new_status == ContentStatus.PUBLISHED and content.status != ContentStatus.PUBLISHED:
            content.published_at = datetime.utcnow()
        content.status = new_status
    
    # 장르 업데이트
    if genre_ids is not None:
        try:
            if genre_ids.startswith("["):
                import json
                genre_id_list = json.loads(genre_ids)
            else:
                genre_id_list = [int(x.strip()) for x in genre_ids.split(",") if x.strip()]
            genres_result = await db.execute(
                select(Genre).where(Genre.id.in_(genre_id_list))
            )
            content.genres = genres_result.scalars().all()
        except (ValueError, json.JSONDecodeError):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Invalid genre_ids format"
            )
    
    # 태그 업데이트
    if tag_ids is not None:
        try:
            if tag_ids.startswith("["):
                import json
                tag_id_list = json.loads(tag_ids)
            else:
                tag_id_list = [int(x.strip()) for x in tag_ids.split(",") if x.strip()]
            tags_result = await db.execute(
                select(Tag).where(Tag.id.in_(tag_id_list))
            )
            content.tags = tags_result.scalars().all()
        except (ValueError, json.JSONDecodeError):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Invalid tag_ids format"
            )
    
    await db.commit()
    await db.refresh(content)
    
    return ContentResponse.model_validate(content)


@router.delete("/{content_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_content(
    content_id: int,
    current_user: User = Depends(get_current_admin_user),
    db: AsyncSession = Depends(get_db),
):
    """콘텐츠 삭제 (관리자 전용)"""
    result = await db.execute(
        select(Content).options(selectinload(Content.episodes)).where(Content.id == content_id)
    )
    content = result.scalar_one_or_none()
    if not content:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Content {content_id} not found",
        )
    for episode in content.episodes:
        if episode.audio_url:
            delete_file(episode.audio_url)
        if episode.video_url:
            delete_file(episode.video_url)
        if episode.thumbnail_url:
            delete_file(episode.thumbnail_url)
    if content.thumbnail_url:
        delete_file(content.thumbnail_url)
    if content.cover_image_url:
        delete_file(content.cover_image_url)
    await db.delete(content)
    await db.commit()


@router.post("/{content_id}/episodes", response_model=EpisodeResponse, status_code=status.HTTP_201_CREATED)
async def create_episode(
    content_id: int,
    episode_number: int = Form(...),
    title: str = Form(...),
    subtitle: Optional[str] = Form(None),
    content_text: Optional[str] = Form(None),
    is_free: bool = Form(False),
    price: int = Form(0, ge=0),
    content_file: Optional[UploadFile] = File(None),  # 웹소설 파일 (txt, hwp, doc, docx, pdf, epub)
    audio_file: Optional[UploadFile] = File(None),
    video_file: Optional[UploadFile] = File(None),
    thumbnail: Optional[UploadFile] = File(None),
    current_user: User = Depends(get_current_admin_user),
    db: AsyncSession = Depends(get_db),
):
    """
    에피소드 추가 (ADMIN-REQ-003)
    
    관리자 권한이 필요합니다.
    텍스트 본문 또는 오디오/비디오 파일 업로드를 지원합니다.
    """
    # 콘텐츠 존재 확인
    content_result = await db.execute(select(Content).where(Content.id == content_id))
    content = content_result.scalar_one_or_none()
    
    if not content:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Content with id {content_id} not found"
        )
    
    # 에피소드 번호 중복 확인
    existing_episode = await db.execute(
        select(Episode).where(
            and_(
                Episode.content_id == content_id,
                Episode.episode_number == episode_number
            )
        )
    )
    if existing_episode.scalar_one_or_none():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Episode {episode_number} already exists for content {content_id}"
        )
    
    # 파일 업로드 처리
    # 웹소설 파일 처리 (txt, hwp, doc, docx, pdf, epub)
    content_file_url = None
    if content_file:
        try:
            # 파일을 저장하고 URL 반환
            content_file_url = await save_upload_file(content_file, "episodes", prefix="ep_content", max_size_mb=50)
            # TODO: 파일 내용을 텍스트로 추출하여 content_text에 저장하는 로직 추가 가능
            # 현재는 파일만 저장 (텍스트 추출은 별도 작업으로 처리)
        except ValueError as e:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=str(e)
            )
    
    audio_url = None
    if audio_file:
        try:
            audio_url = await save_upload_file(audio_file, "audio", prefix="ep_audio", max_size_mb=50)
        except ValueError as e:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=str(e)
            )
    
    video_url = None
    if video_file:
        try:
            video_url = await save_upload_file(video_file, "video", prefix="ep_video", max_size_mb=100)
        except ValueError as e:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=str(e)
            )
    
    thumbnail_url = None
    if thumbnail:
        try:
            thumbnail_url = await save_upload_file(thumbnail, "thumbnails", prefix="ep_thumb")
        except ValueError as e:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=str(e)
            )
    
    # 글자 수 계산 (텍스트가 있는 경우)
    # content_file이 있으면 파일 크기로 대략 추정, 없으면 텍스트 길이 사용
    word_count = 0
    if content_text:
        word_count = len(content_text)
    # content_file_url이 있으면 나중에 파일 내용을 읽어서 계산 가능
    # 현재는 파일만 저장하고 텍스트 추출은 별도 작업으로 처리
    
    # 에피소드 생성
    # content_file_url은 별도로 저장하지 않고, 파일은 업로드만 함
    # 필요시 Episode 모델에 content_file_url 필드를 추가하여 저장 가능
    episode = Episode(
        content_id=content_id,
        episode_number=episode_number,
        title=title,
        subtitle=subtitle,
        content_text=content_text,
        audio_url=audio_url,
        video_url=video_url,
        thumbnail_url=thumbnail_url,
        is_free=is_free,
        price=price,
        word_count=word_count,
        is_published=False,
    )
    
    db.add(episode)
    await db.flush()  # 에피소드를 DB에 먼저 저장하여 ID 획득
    
    # 콘텐츠의 총 에피소드 수 업데이트
    episode_count = await db.scalar(
        select(func.count(Episode.id)).where(Episode.content_id == content_id)
    )
    content.total_episodes = episode_count
    
    # 콘텐츠의 총 글자 수 업데이트 (웹소설인 경우)
    if content.content_type == ContentType.WEB_NOVEL and content_text:
        total_word_count = await db.scalar(
            select(func.sum(Episode.word_count)).where(Episode.content_id == content_id)
        )
        content.word_count = total_word_count or 0
    
    await db.commit()
    await db.refresh(episode)
    
    return EpisodeResponse.model_validate(episode)


@router.post("/{content_id}/view", status_code=status.HTTP_200_OK)
async def increment_view_count(
    content_id: int,
    db: AsyncSession = Depends(get_db),
):
    """
    콘텐츠 조회수 증가 (USER-REQ-005)
    
    사용자가 콘텐츠를 클릭할 때 조회수를 1 증가시킵니다.
    인증이 필요하지 않습니다.
    """
    result = await db.execute(
        select(Content).where(Content.id == content_id)
    )
    content = result.scalar_one_or_none()
    
    if not content:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Content with id {content_id} not found"
        )
    
    # 조회수 증가
    content.view_count += 1
    await db.commit()
    await db.refresh(content)
    
    return {
        "content_id": content_id,
        "view_count": content.view_count,
        "message": "View count incremented"
    }


@router.get("/{content_id}/episodes", response_model=List[EpisodeResponse])
async def list_episodes(
    content_id: int,
    current_user: Optional[User] = Depends(get_current_user_optional),
    skip: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
):
    """
    콘텐츠의 에피소드 목록 조회 (PAY-REQ-004)
    
    유료 콘텐츠인 경우 활성 구독이 필요합니다.
    """
    # 콘텐츠 존재 확인
    content_result = await db.execute(select(Content).where(Content.id == content_id))
    content = content_result.scalar_one_or_none()
    
    if not content:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Content with id {content_id} not found"
        )
    
    # 유료 콘텐츠인 경우 구독 상태 확인 (PAY-REQ-004)
    if content.is_premium:
        has_access = await check_subscription_access(current_user, db)
        if not has_access:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="구독이 필요합니다. 프리미엄 콘텐츠는 구독 후 이용 가능합니다."
            )
    
    result = await db.execute(
        select(Episode)
        .where(Episode.content_id == content_id)
        .order_by(Episode.episode_number.asc())
        .offset(skip)
        .limit(limit)
    )
    episodes = result.scalars().all()
    
    return [EpisodeResponse.model_validate(episode) for episode in episodes]


@router.delete("/{content_id}/episodes/{episode_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_episode(
    content_id: int,
    episode_id: int,
    current_user: User = Depends(get_current_admin_user),
    db: AsyncSession = Depends(get_db),
):
    """
    에피소드 삭제 (ADMIN-REQ-003)
    
    관리자 권한이 필요합니다.
    """
    # 콘텐츠 존재 확인
    content_result = await db.execute(select(Content).where(Content.id == content_id))
    content = content_result.scalar_one_or_none()
    
    if not content:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Content with id {content_id} not found"
        )
    
    # 에피소드 존재 확인
    episode_result = await db.execute(
        select(Episode).where(
            and_(
                Episode.id == episode_id,
                Episode.content_id == content_id
            )
        )
    )
    episode = episode_result.scalar_one_or_none()
    
    if not episode:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Episode with id {episode_id} not found"
        )
    
    # 파일 삭제
    if episode.audio_url:
        delete_file(episode.audio_url)
    if episode.video_url:
        delete_file(episode.video_url)
    if episode.thumbnail_url:
        delete_file(episode.thumbnail_url)
    
    # 에피소드 삭제
    await db.delete(episode)
    
    # 콘텐츠의 총 에피소드 수 업데이트
    episode_count = await db.scalar(
        select(func.count(Episode.id)).where(Episode.content_id == content_id)
    )
    content.total_episodes = episode_count or 0
    
    # 콘텐츠의 총 글자 수 업데이트 (웹소설인 경우)
    if content.content_type == ContentType.WEB_NOVEL:
        total_word_count = await db.scalar(
            select(func.sum(Episode.word_count)).where(Episode.content_id == content_id)
        )
        content.word_count = total_word_count or 0
    
    await db.commit()
    
    return None


@router.post("/bulk-upload", status_code=status.HTTP_200_OK)
async def bulk_upload_contents(
    excel_file: UploadFile = File(...),
    current_user: User = Depends(get_current_admin_user),
    db: AsyncSession = Depends(get_db),
):
    """
    엑셀 파일로 콘텐츠 일괄 업로드 (ADMIN-REQ-003)
    
    관리자 권한이 필요합니다.
    엑셀 파일 형식:
    - 제목 (필수)
    - 부제목 (선택)
    - 설명 (선택)
    - 콘텐츠 타입 (필수: web_novel 또는 audiobook)
    - 작가명 (필수)
    - 출판사 (선택)
    - 성우명 (선택, 오디오북용)
    - 연령 등급 (선택: all, 12, 15, 19, 기본값: all)
    """
    # 파일 확장자 확인
    if not excel_file.filename.endswith(('.xlsx', '.xls')):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="엑셀 파일(.xlsx, .xls)만 업로드 가능합니다."
        )
    
    try:
        # 파일 읽기
        file_content = await excel_file.read()
        df = pd.read_excel(io.BytesIO(file_content))
        
        # 필수 컬럼 확인
        required_columns = ['제목', '콘텐츠 타입', '작가명']
        missing_columns = [col for col in required_columns if col not in df.columns]
        if missing_columns:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"필수 컬럼이 없습니다: {', '.join(missing_columns)}"
            )
        
        created_count = 0
        error_count = 0
        errors = []
        
        # 각 행 처리
        for index, row in df.iterrows():
            try:
                # 데이터 추출
                title = str(row['제목']).strip()
                if not title or title == 'nan':
                    errors.append(f"행 {index + 2}: 제목이 비어있습니다.")
                    error_count += 1
                    continue
                
                content_type_str = str(row['콘텐츠 타입']).strip().lower()
                if content_type_str not in ['web_novel', 'audiobook']:
                    errors.append(f"행 {index + 2}: 콘텐츠 타입이 올바르지 않습니다 (web_novel 또는 audiobook).")
                    error_count += 1
                    continue
                
                author_name = str(row['작가명']).strip()
                if not author_name or author_name == 'nan':
                    errors.append(f"행 {index + 2}: 작가명이 비어있습니다.")
                    error_count += 1
                    continue
                
                subtitle = str(row.get('부제목', '')).strip() if pd.notna(row.get('부제목')) else None
                if subtitle == 'nan':
                    subtitle = None
                
                description = str(row.get('설명', '')).strip() if pd.notna(row.get('설명')) else None
                if description == 'nan':
                    description = None
                
                publisher = str(row.get('출판사', '')).strip() if pd.notna(row.get('출판사')) else None
                if publisher == 'nan':
                    publisher = None
                
                narrator_name = str(row.get('성우명', '')).strip() if pd.notna(row.get('성우명')) else None
                if narrator_name == 'nan':
                    narrator_name = None
                
                age_rating_str = str(row.get('연령 등급', 'all')).strip().lower() if pd.notna(row.get('연령 등급')) else 'all'
                if age_rating_str not in ['all', '12', '15', '19']:
                    age_rating_str = 'all'
                
                # 콘텐츠 타입 검증
                try:
                    content_type_enum = ContentType(content_type_str)
                except ValueError:
                    errors.append(f"행 {index + 2}: 콘텐츠 타입이 올바르지 않습니다.")
                    error_count += 1
                    continue
                
                # 연령 등급 검증
                try:
                    age_rating_enum = ContentAgeRating(age_rating_str)
                except ValueError:
                    age_rating_enum = ContentAgeRating.ALL
                
                # 콘텐츠 생성
                content = Content(
                    title=title,
                    subtitle=subtitle,
                    description=description,
                    content_type=content_type_enum,
                    author_id=current_user.id,
                    author_name=author_name,
                    narrator_name=narrator_name,
                    publisher=publisher,
                    age_rating=age_rating_enum,
                    is_premium=False,
                    first_episode_free=True,
                    status=ContentStatus.DRAFT,
                )
                
                db.add(content)
                created_count += 1
                
            except Exception as e:
                errors.append(f"행 {index + 2}: {str(e)}")
                error_count += 1
                continue
        
        await db.commit()
        
        return {
            "message": "엑셀 파일 업로드 완료",
            "created_count": created_count,
            "error_count": error_count,
            "errors": errors[:10] if len(errors) > 10 else errors,  # 최대 10개 에러만 반환
        }
        
    except pd.errors.EmptyDataError:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="엑셀 파일이 비어있습니다."
        )
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"엑셀 파일 처리 중 오류가 발생했습니다: {str(e)}"
        )


@router.get("/excel-template")
async def download_excel_template(
    current_user: User = Depends(get_current_admin_user),
):
    """
    엑셀 업로드 템플릿 다운로드 (ADMIN-REQ-003)
    
    관리자 권한이 필요합니다.
    """
    # 템플릿 데이터 생성
    template_data = {
        '제목': ['예시 웹소설 제목', '예시 오디오북 제목'],
        '부제목': ['부제목 예시', ''],
        '설명': ['콘텐츠 설명을 입력하세요', '오디오북 설명을 입력하세요'],
        '콘텐츠 타입': ['web_novel', 'audiobook'],
        '작가명': ['작가명', '작가명'],
        '출판사': ['출판사명', '출판사명'],
        '성우명': ['', '성우명'],
        '연령 등급': ['all', '12'],
    }
    
    df = pd.DataFrame(template_data)
    
    # 엑셀 파일 생성
    output = io.BytesIO()
    with pd.ExcelWriter(output, engine='openpyxl') as writer:
        df.to_excel(writer, index=False, sheet_name='콘텐츠 목록')
    
    output.seek(0)
    
    return StreamingResponse(
        io.BytesIO(output.read()),
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        headers={
            "Content-Disposition": "attachment; filename=content_upload_template.xlsx"
        }
    )
