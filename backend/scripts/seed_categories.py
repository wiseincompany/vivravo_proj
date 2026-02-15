"""
카테고리 대분류/중분류 시드 데이터 삽입
이미지 기준: 카테고리 대분류 7개, 각 대분류별 중분류
"""
import asyncio
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent.parent))

from sqlalchemy import select
from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession
from sqlalchemy.orm import sessionmaker

from app.core.config import settings
from app.models.content import Category

engine = create_async_engine(settings.DATABASE_URL, echo=False)
AsyncSessionLocal = sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)

# 대분류 (카테고리 대분류) → 중분류 (카테고리 중분류) 목록
CATEGORY_DATA = [
    ("로맨스·로판", ["현대물", "판타지물", "역사시대물"]),
    ("BL·GL", ["현대물", "판타지물", "역사시대물"]),
    ("판타지·무협", ["현대판타지", "정통판타지", "퓨전판타지", "게임판타지", "역사시대물", "스포츠물", "무협물"]),
    ("드라마", ["일상·드라마·성장", "추리·공포·미스터리", "학원·스포츠", "액션·코믹"]),
    ("오리지널", ["현대물", "판타지물", "역사시대물"]),
    ("해외소설", ["할리퀸·하이틴", "라노벨·TL"]),
    ("섹슈얼", ["현대물", "판타지물", "역사시대물"]),
]


async def seed_categories():
    async with AsyncSessionLocal() as db:
        try:
            existing = await db.scalar(select(Category).where(Category.parent_id.is_(None)).limit(1))
            if existing:
                print("카테고리 데이터가 이미 존재합니다. 스킵합니다.")
                await db.commit()
                return

            for sort_order, (main_name, sub_names) in enumerate(CATEGORY_DATA, start=1):
                main = Category(name=main_name, parent_id=None, sort_order=sort_order)
                db.add(main)
                await db.flush()

                for sub_order, sub_name in enumerate(sub_names, start=1):
                    sub = Category(name=sub_name, parent_id=main.id, sort_order=sub_order)
                    db.add(sub)

            await db.commit()
            print("카테고리 시드 데이터 삽입 완료.")
        except Exception as e:
            await db.rollback()
            raise e


if __name__ == "__main__":
    asyncio.run(seed_categories())
