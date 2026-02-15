from fastapi import APIRouter

from app.api.v1.endpoints import auth, users, contents, episodes, subscriptions, payment, ai_jobs, admin, health, contracts, integrations, master, banners, admin_banners

api_router = APIRouter()

# 엔드포인트 등록
api_router.include_router(health.router, tags=["헬스체크"])
api_router.include_router(auth.router, prefix="/auth", tags=["인증"])
api_router.include_router(users.router, prefix="/users", tags=["사용자"])
api_router.include_router(contents.router, prefix="/contents", tags=["콘텐츠"])
api_router.include_router(episodes.router, prefix="/episodes", tags=["에피소드"])
api_router.include_router(subscriptions.router, prefix="/subscriptions", tags=["구독"])
api_router.include_router(payment.router, prefix="/payments", tags=["결제"])
api_router.include_router(ai_jobs.router, prefix="/ai", tags=["AI 작업"])
api_router.include_router(admin.router, prefix="/admin", tags=["관리자"])
api_router.include_router(contracts.router, prefix="/admin/contracts", tags=["계약관리"])
api_router.include_router(master.router, prefix="/admin/master", tags=["마스터관리"])
api_router.include_router(integrations.router, prefix="/admin/integrations", tags=["연동관리"])
api_router.include_router(banners.router, prefix="/banners", tags=["배너"])
api_router.include_router(admin_banners.router, prefix="/admin/banners", tags=["관리자-배너"])