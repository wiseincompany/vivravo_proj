"""
연동관리 API (YouTube, X/Twitter)
"""
from typing import Optional
import httpx
from fastapi import APIRouter, Depends, HTTPException, status, Body
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from pydantic import BaseModel

from app.core.database import get_db
from app.core.dependencies import get_current_admin_user
from app.core.config import settings
from app.models.user import User
from app.models.integration import Integration, IntegrationProvider, IntegrationStatus

router = APIRouter()


class YoutubeConnectBody(BaseModel):
    api_key: str


class IntegrationResponse(BaseModel):
    id: int
    provider: str
    status: str
    metadata: Optional[dict] = None
    last_sync_at: Optional[str] = None
    created_at: str
    updated_at: str

    class Config:
        from_attributes = True


class ConnectOAuthUrlResponse(BaseModel):
    auth_url: str
    state: Optional[str] = None


@router.get("", response_model=list[IntegrationResponse])
async def list_integrations(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_admin_user),
):
    """연동 목록 조회 (YouTube, X 등)"""
    result = await db.execute(select(Integration).order_by(Integration.provider))
    rows = result.scalars().all()
    if not rows:
        # 초기 데이터: youtube, x 레코드 없으면 생성
        for provider in IntegrationProvider:
            r = await db.execute(select(Integration).where(Integration.provider == provider))
            if not r.scalar_one_or_none():
                integ = Integration(provider=provider, status=IntegrationStatus.DISCONNECTED)
                db.add(integ)
        await db.flush()
        result = await db.execute(select(Integration).order_by(Integration.provider))
        rows = result.scalars().all()
    def _safe_metadata(m: Optional[dict]) -> Optional[dict]:
        if not m:
            return m
        out = dict(m)
        if "api_key" in out:
            key = out["api_key"]
            out["api_key_masked"] = f"***{key[-4:]}" if len(key) >= 4 else "***"
            del out["api_key"]
        return out

    return [
        IntegrationResponse(
            id=r.id,
            provider=r.provider.value,
            status=r.status.value,
            metadata=_safe_metadata(r.metadata_),
            last_sync_at=r.last_sync_at.isoformat() if r.last_sync_at else None,
            created_at=r.created_at.isoformat() if r.created_at else "",
            updated_at=r.updated_at.isoformat() if r.updated_at else "",
        )
        for r in rows
    ]


async def _get_youtube_api_key(db: AsyncSession, prov: IntegrationProvider) -> Optional[str]:
    """DB 또는 env에서 YouTube API Key 조회"""
    r = await db.execute(select(Integration).where(Integration.provider == prov))
    integ = r.scalar_one_or_none()
    if integ and integ.metadata_ and isinstance(integ.metadata_.get("api_key"), str):
        return integ.metadata_["api_key"]
    return settings.YOUTUBE_API_KEY


def _validate_youtube_api_key(api_key: str) -> bool:
    """YouTube API Key 유효성 검사 (간단한 요청으로 확인)"""
    url = "https://www.googleapis.com/youtube/v3/search"
    params = {"part": "snippet", "q": "test", "type": "video", "key": api_key, "maxResults": 1}
    try:
        with httpx.Client(timeout=10.0) as client:
            r = client.get(url, params=params)
            if r.status_code == 200:
                return True
            return False
    except Exception:
        return False


@router.get("/youtube/test")
async def test_youtube_connection(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_admin_user),
):
    """저장된 YouTube API Key로 연결 테스트"""
    api_key = await _get_youtube_api_key(db, IntegrationProvider.YOUTUBE)
    if not api_key:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="YouTube API Key가 설정되지 않았습니다. 연동관리에서 API Key를 입력해주세요.",
        )
    if _validate_youtube_api_key(api_key):
        return {"success": True, "message": "YouTube API 연결이 정상입니다."}
    raise HTTPException(
        status_code=status.HTTP_400_BAD_REQUEST,
        detail="API Key 검증에 실패했습니다. Key가 유효한지, YouTube Data API v3가 활성화되었는지 확인해주세요.",
    )


@router.post("/youtube/connect")
async def connect_youtube_with_api_key(
    body: YoutubeConnectBody = Body(...),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_admin_user),
):
    """YouTube Data API v3 API Key로 연동"""
    api_key = (body.api_key or "").strip()
    if not api_key:
        raise HTTPException(status_code=400, detail="API Key를 입력해주세요.")
    if not _validate_youtube_api_key(api_key):
        raise HTTPException(
            status_code=400,
            detail="유효하지 않은 API Key입니다. Google Cloud Console에서 YouTube Data API v3가 활성화되어 있는지 확인해주세요.",
        )
    r = await db.execute(select(Integration).where(Integration.provider == IntegrationProvider.YOUTUBE))
    integ = r.scalar_one_or_none()
    if not integ:
        integ = Integration(
            provider=IntegrationProvider.YOUTUBE,
            status=IntegrationStatus.CONNECTED,
            metadata_={"api_key": api_key, "source": "api_key"},
        )
        db.add(integ)
    else:
        integ.status = IntegrationStatus.CONNECTED
        integ.metadata_ = {"api_key": api_key, "source": "api_key"}
    await db.flush()
    return {"message": "YouTube 연동이 완료되었습니다.", "provider": "youtube"}


@router.get("/x/auth-url", response_model=ConnectOAuthUrlResponse)
async def get_x_auth_url(
    current_user: User = Depends(get_current_admin_user),
):
    """X(Twitter) OAuth 2.0 PKCE 인증 URL 반환 (연동 시작)"""
    api_key = settings.X_API_KEY
    if not api_key:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="X 연동 설정이 완료되지 않았습니다. X_API_KEY를 설정해주세요.",
        )
    # X OAuth 2.0 PKCE: https://developer.twitter.com/en/docs/authentication/oauth-2-0
    redirect_uri = f"{settings.FRONTEND_URL}/admin/integrations/x/callback"
    auth_url = (
        f"https://twitter.com/i/oauth2/authorize"
        f"?response_type=code"
        f"&client_id={api_key}"
        f"&redirect_uri={redirect_uri}"
        f"&scope=tweet.read%20users.read%20offline.access"
        f"&code_challenge=challenge"
        f"&code_challenge_method=plain"
    )
    return ConnectOAuthUrlResponse(auth_url=auth_url)


@router.post("/{provider}/connect")
async def connect_integration(
    provider: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_admin_user),
):
    """연동 연결 (OAuth 콜백 처리 후 호출 - 토큰 저장)"""
    try:
        prov = IntegrationProvider(provider)
    except ValueError:
        raise HTTPException(status_code=400, detail=f"지원하지 않는 provider: {provider}")
    r = await db.execute(select(Integration).where(Integration.provider == prov))
    integ = r.scalar_one_or_none()
    if not integ:
        integ = Integration(provider=prov, status=IntegrationStatus.CONNECTED)
        db.add(integ)
    else:
        integ.status = IntegrationStatus.CONNECTED
    await db.flush()
    return {"message": "연동이 연결되었습니다.", "provider": provider}


@router.post("/{provider}/disconnect")
async def disconnect_integration(
    provider: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_admin_user),
):
    """연동 해제"""
    try:
        prov = IntegrationProvider(provider)
    except ValueError:
        raise HTTPException(status_code=400, detail=f"지원하지 않는 provider: {provider}")
    r = await db.execute(select(Integration).where(Integration.provider == prov))
    integ = r.scalar_one_or_none()
    if integ:
        integ.status = IntegrationStatus.DISCONNECTED
        integ.metadata_ = None
    return {"message": "연동이 해제되었습니다.", "provider": provider}


@router.get("/{provider}/status", response_model=IntegrationResponse)
async def get_integration_status(
    provider: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_admin_user),
):
    """특정 연동 상태 조회"""
    try:
        prov = IntegrationProvider(provider)
    except ValueError:
        raise HTTPException(status_code=400, detail=f"지원하지 않는 provider: {provider}")
    r = await db.execute(select(Integration).where(Integration.provider == prov))
    integ = r.scalar_one_or_none()
    if not integ:
        integ = Integration(provider=prov, status=IntegrationStatus.DISCONNECTED)
        db.add(integ)
        await db.flush()
    def _safe_metadata(m):
        if not m:
            return m
        out = dict(m)
        if "api_key" in out:
            key = out["api_key"]
            out["api_key_masked"] = f"***{key[-4:]}" if len(key) >= 4 else "***"
            del out["api_key"]
        return out

    return IntegrationResponse(
        id=integ.id,
        provider=integ.provider.value,
        status=integ.status.value,
        metadata=_safe_metadata(integ.metadata_),
        last_sync_at=integ.last_sync_at.isoformat() if integ.last_sync_at else None,
        created_at=integ.created_at.isoformat() if integ.created_at else "",
        updated_at=integ.updated_at.isoformat() if integ.updated_at else "",
    )
