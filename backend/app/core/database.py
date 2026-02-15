from typing import AsyncGenerator
from sqlalchemy.ext.asyncio import AsyncSession, create_async_engine, async_sessionmaker
from sqlalchemy.orm import DeclarativeBase

from app.core.config import settings


# 비동기 데이터베이스 엔진 생성
engine = create_async_engine(
    settings.DATABASE_URL,
    echo=settings.DEBUG,  # SQL 쿼리 로깅 (개발 환경에서만)
    future=True,
    pool_pre_ping=True,  # 연결 상태 확인
    pool_size=10,
    max_overflow=20,
)

# 비동기 세션 팩토리
AsyncSessionLocal = async_sessionmaker(
    engine,
    class_=AsyncSession,
    expire_on_commit=False,
    autocommit=False,
    autoflush=False,
)


class Base(DeclarativeBase):
    """SQLAlchemy Base 클래스"""
    pass


async def get_db() -> AsyncGenerator[AsyncSession, None]:
    """
    비동기 데이터베이스 세션 의존성
    
    Usage:
        @app.get("/items")
        async def get_items(db: AsyncSession = Depends(get_db)):
            ...
    """
    async with AsyncSessionLocal() as session:
        try:
            yield session
            await session.commit()
        except Exception:
            await session.rollback()
            raise
        finally:
            await session.close()


async def init_db():
    """데이터베이스 초기화 (테이블 생성)"""
    async with engine.begin() as conn:
        # 모든 모델 import (테이블 메타데이터 등록)
        from app.models import (  # noqa: F401
            User,
            Content,
            Episode,
            Category,
            Genre,
            Tag,
            Author,
            Subscription,
            SubscriptionPlan,
            AIJob,
            AdminLog,
            Publisher,
            Work,
            WorkAuthor,
            Contract,
            Integration,
            ContractNotificationPref,
            ContractEmailTemplate,
            ContractNotificationLog,
            Language,
            MasterChangeLog,
            Banner,
        )
        # 테이블 생성
        await conn.run_sync(Base.metadata.create_all)


async def close_db():
    """데이터베이스 연결 종료"""
    await engine.dispose()
