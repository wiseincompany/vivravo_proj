"""
초기 관리자 계정 생성 모듈
서버 시작 시 관리자 계정이 없으면 자동으로 생성합니다.
"""
import logging
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from app.core.database import AsyncSessionLocal
from app.core.security import get_password_hash
from app.models.user import User, UserRole, SocialProvider

logger = logging.getLogger(__name__)

ADMIN_EMAIL = "admin@vivravo.com"
ADMIN_PASSWORD = "admin1234"
ADMIN_USERNAME = "관리자"


async def init_admin_user():
    """
    초기 관리자 계정 생성
    관리자 계정이 없으면 자동으로 생성합니다.
    """
    async with AsyncSessionLocal() as session:
        try:
            # 관리자 계정 확인
            result = await session.execute(
                select(User).where(User.email == ADMIN_EMAIL)
            )
            admin_user = result.scalar_one_or_none()
            
            if admin_user:
                logger.info(f"Admin user already exists: {ADMIN_EMAIL}")
                return
            
            # 관리자 계정 생성
            hashed_password = get_password_hash(ADMIN_PASSWORD)
            admin_user = User(
                email=ADMIN_EMAIL,
                username=ADMIN_USERNAME,
                password_hash=hashed_password,
                role=UserRole.ADMIN,
                social_provider=SocialProvider.EMAIL,
                is_active=True,
                is_email_verified=True,  # 관리자는 이메일 인증 완료로 설정
            )
            
            session.add(admin_user)
            await session.commit()
            
            logger.info(f"✅ Admin user created successfully: {ADMIN_EMAIL}")
            logger.info(f"   Password: {ADMIN_PASSWORD}")
            logger.warning("⚠️  Please change the admin password after first login!")
            
        except Exception as e:
            logger.error(f"Error creating admin user: {e}")
            await session.rollback()
