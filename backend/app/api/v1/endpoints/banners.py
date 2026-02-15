"""공개 배너 API (활성 배너 목록)"""
from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from app.core.database import get_db
from app.models.banner import Banner
from app.schemas.banner import BannerResponse

router = APIRouter()


@router.get("", response_model=list[BannerResponse])
async def list_active_banners(db: AsyncSession = Depends(get_db)):
    """활성 배너 목록 (비로그인 포함 전체 공개). sort_order 오름차순."""
    result = await db.execute(
        select(Banner).where(Banner.is_active.is_(True)).order_by(Banner.sort_order.asc())
    )
    banners = result.scalars().all()
    return list(banners)
