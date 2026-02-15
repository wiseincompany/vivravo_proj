"""관리자 배너 CRUD API"""
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from app.core.database import get_db
from app.core.dependencies import get_current_active_superuser
from app.models.user import User
from app.models.banner import Banner
from app.schemas.banner import BannerCreate, BannerUpdate, BannerResponse

router = APIRouter()


@router.get("", response_model=list[BannerResponse])
async def list_banners(
    current_user: User = Depends(get_current_active_superuser),
    db: AsyncSession = Depends(get_db),
):
    """배너 전체 목록 (관리용). sort_order 오름차순."""
    result = await db.execute(select(Banner).order_by(Banner.sort_order.asc()))
    banners = result.scalars().all()
    return list(banners)


@router.post("", response_model=BannerResponse, status_code=201)
async def create_banner(
    body: BannerCreate,
    current_user: User = Depends(get_current_active_superuser),
    db: AsyncSession = Depends(get_db),
):
    """배너 등록."""
    banner = Banner(
        title=body.title,
        description=body.description,
        image_url=body.image_url,
        link=body.link,
        sort_order=body.sort_order,
        is_active=body.is_active,
    )
    db.add(banner)
    await db.commit()
    await db.refresh(banner)
    return banner


@router.get("/{banner_id}", response_model=BannerResponse)
async def get_banner(
    banner_id: int,
    current_user: User = Depends(get_current_active_superuser),
    db: AsyncSession = Depends(get_db),
):
    """배너 단건 조회."""
    result = await db.execute(select(Banner).where(Banner.id == banner_id))
    banner = result.scalar_one_or_none()
    if not banner:
        raise HTTPException(status_code=404, detail="배너를 찾을 수 없습니다.")
    return banner


@router.put("/{banner_id}", response_model=BannerResponse)
async def update_banner(
    banner_id: int,
    body: BannerUpdate,
    current_user: User = Depends(get_current_active_superuser),
    db: AsyncSession = Depends(get_db),
):
    """배너 수정."""
    result = await db.execute(select(Banner).where(Banner.id == banner_id))
    banner = result.scalar_one_or_none()
    if not banner:
        raise HTTPException(status_code=404, detail="배너를 찾을 수 없습니다.")
    data = body.model_dump(exclude_unset=True)
    for key, value in data.items():
        setattr(banner, key, value)
    await db.commit()
    await db.refresh(banner)
    return banner


@router.delete("/{banner_id}", status_code=204)
async def delete_banner(
    banner_id: int,
    current_user: User = Depends(get_current_active_superuser),
    db: AsyncSession = Depends(get_db),
):
    """배너 삭제."""
    result = await db.execute(select(Banner).where(Banner.id == banner_id))
    banner = result.scalar_one_or_none()
    if not banner:
        raise HTTPException(status_code=404, detail="배너를 찾을 수 없습니다.")
    await db.delete(banner)
    await db.commit()
    return None
