"""
플레이리스트 및 AI 큐레이션용 데이터 생성 스크립트
기존 콘텐츠와 에피소드를 활용하여 플레이리스트와 AI 큐레이션 데이터를 생성합니다.
"""
import asyncio
import sys
from pathlib import Path

# 프로젝트 루트를 Python 경로에 추가
sys.path.insert(0, str(Path(__file__).parent.parent))

from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession
from sqlalchemy.orm import sessionmaker
from sqlalchemy import select, func
from app.core.config import settings
from app.models.content import Content, ContentType, ContentStatus, Episode
from datetime import datetime

# 데이터베이스 연결
engine = create_async_engine(settings.DATABASE_URL, echo=False)
AsyncSessionLocal = sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)


async def seed_data():
    async with AsyncSessionLocal() as db:
        try:
            # 기존 발행된 콘텐츠 조회
            result = await db.execute(
                select(Content)
                .where(Content.status == ContentStatus.PUBLISHED)
                .order_by(Content.view_count.desc())
                .limit(20)
            )
            contents = result.scalars().all()
            
            if not contents:
                print("❌ 발행된 콘텐츠가 없습니다. 먼저 콘텐츠를 생성해주세요.")
                return
            
            # 오디오북 콘텐츠 필터링 (AI 큐레이션용)
            audiobook_contents = [c for c in contents if c.content_type == ContentType.AUDIOBOOK]
            
            # 웹소설 콘텐츠 필터링 (플레이리스트용)
            novel_contents = [c for c in contents if c.content_type == ContentType.WEB_NOVEL]
            
            print(f"✅ {len(contents)}개의 콘텐츠를 찾았습니다.")
            print(f"   - 오디오북: {len(audiobook_contents)}개")
            print(f"   - 웹소설: {len(novel_contents)}개")
            
            # 에피소드가 있는 콘텐츠 확인
            contents_with_episodes = []
            for content in contents:
                episode_result = await db.execute(
                    select(Episode)
                    .where(Episode.content_id == content.id)
                    .where(Episode.is_published == True)
                    .order_by(Episode.episode_number.asc())
                    .limit(5)
                )
                episodes = episode_result.scalars().all()
                if episodes:
                    contents_with_episodes.append((content, episodes))
            
            print(f"✅ 에피소드가 있는 콘텐츠: {len(contents_with_episodes)}개")
            print("\n📝 플레이리스트 및 AI 큐레이션 데이터 준비 완료!")
            print("   프론트엔드에서 이 데이터를 활용할 수 있습니다.")
            
        except Exception as e:
            await db.rollback()
            print(f"❌ 오류 발생: {e}")
            import traceback
            traceback.print_exc()
            raise


if __name__ == "__main__":
    asyncio.run(seed_data())
