"""
메인 페이지용 샘플 데이터 삽입 스크립트
"""
import asyncio
import sys
from pathlib import Path

# 프로젝트 루트를 Python 경로에 추가
sys.path.insert(0, str(Path(__file__).parent.parent))

from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession
from sqlalchemy.orm import sessionmaker
from app.core.config import settings
from app.models.content import (
    Content, ContentType, ContentStatus, ContentAgeRating,
    Episode, Genre, Tag, content_genres, content_tags
)
from datetime import datetime

# 데이터베이스 연결
engine = create_async_engine(settings.DATABASE_URL, echo=False)
AsyncSessionLocal = sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)


async def seed_data():
    async with AsyncSessionLocal() as db:
        try:
            # 기존 데이터 확인
            from sqlalchemy import select, func
            existing_count = await db.scalar(select(func.count(Content.id)))
            if existing_count > 2:  # 테스트 데이터 2개 제외
                print(f"이미 {existing_count}개의 콘텐츠가 있습니다. 스킵합니다.")
                return

            # 장르 생성
            genres_data = [
                {"name": "판타지", "name_en": "Fantasy"},
                {"name": "로맨스", "name_en": "Romance"},
                {"name": "액션", "name_en": "Action"},
                {"name": "무협", "name_en": "Martial Arts"},
                {"name": "일상", "name_en": "Slice of Life"},
                {"name": "코미디", "name_en": "Comedy"},
                {"name": "드라마", "name_en": "Drama"},
                {"name": "SF", "name_en": "Science Fiction"},
            ]
            
            genres_map = {}
            for genre_data in genres_data:
                existing = await db.scalar(
                    select(Genre).where(Genre.name == genre_data["name"])
                )
                if not existing:
                    genre = Genre(**genre_data)
                    db.add(genre)
                    await db.flush()
                    genres_map[genre_data["name"]] = genre
                else:
                    genres_map[genre_data["name"]] = existing

            # 태그 생성
            tags_data = [
                {"name": "베스트셀러"},
                {"name": "신작"},
                {"name": "완결"},
                {"name": "연재중"},
                {"name": "인기작"},
            ]
            
            tags_map = {}
            for tag_data in tags_data:
                existing = await db.scalar(
                    select(Tag).where(Tag.name == tag_data["name"])
                )
                if not existing:
                    tag = Tag(**tag_data)
                    db.add(tag)
                    await db.flush()
                    tags_map[tag_data["name"]] = tag
                else:
                    tags_map[tag_data["name"]] = existing

            # 콘텐츠 데이터
            contents_data = [
                {
                    "title": "글 안쓰는 천재작가",
                    "subtitle": "작가의 비밀",
                    "description": "천재 작가의 이야기",
                    "content_type": ContentType.WEB_NOVEL,
                    "author_name": "작가A",
                    "genres": ["판타지", "액션"],
                    "tags": ["베스트셀러", "인기작"],
                    "view_count": 125000,
                    "like_count": 8500,
                    "rating": 4.8,
                    "rating_count": 1200,
                    "thumbnail_url": "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=300&h=400&fit=crop",
                },
                {
                    "title": "탑스타 여배우와 하룻밤을 보냈다",
                    "subtitle": "로맨스 스토리",
                    "description": "로맨틱한 이야기",
                    "content_type": ContentType.WEB_NOVEL,
                    "author_name": "작가B",
                    "genres": ["로맨스"],
                    "tags": ["베스트셀러", "신작"],
                    "view_count": 98000,
                    "like_count": 7200,
                    "rating": 4.7,
                    "rating_count": 980,
                    "thumbnail_url": "https://images.unsplash.com/photo-1519682337058-a94d519337bc?w=300&h=400&fit=crop",
                },
                {
                    "title": "방구석 재민이",
                    "subtitle": "일상 코미디",
                    "description": "유쾌한 일상 이야기",
                    "content_type": ContentType.WEB_NOVEL,
                    "author_name": "작가C",
                    "genres": ["일상", "코미디"],
                    "tags": ["인기작"],
                    "view_count": 87000,
                    "like_count": 6500,
                    "rating": 4.6,
                    "rating_count": 850,
                    "thumbnail_url": "https://images.unsplash.com/photo-1518709268805-4e9042af2176?w=300&h=400&fit=crop",
                },
                {
                    "title": "전지적 독자시점",
                    "subtitle": "판타지 액션",
                    "description": "판타지 액션 소설",
                    "content_type": ContentType.WEB_NOVEL,
                    "author_name": "작가D",
                    "genres": ["판타지", "액션"],
                    "tags": ["베스트셀러", "완결"],
                    "view_count": 76000,
                    "like_count": 5800,
                    "rating": 4.5,
                    "rating_count": 720,
                    "thumbnail_url": "https://images.unsplash.com/photo-1518709268805-4e9042af2176?w=300&h=400&fit=crop",
                },
                {
                    "title": "표절의혹",
                    "subtitle": "드라마",
                    "description": "드라마틱한 이야기",
                    "content_type": ContentType.WEB_NOVEL,
                    "author_name": "작가E",
                    "genres": ["드라마"],
                    "tags": ["신작"],
                    "view_count": 68000,
                    "like_count": 5200,
                    "rating": 4.4,
                    "rating_count": 650,
                    "thumbnail_url": "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=300&h=400&fit=crop",
                },
                {
                    "title": "1조들고 시작하는 과학고 회귀생활",
                    "subtitle": "학원 판타지",
                    "description": "학원 판타지 소설",
                    "content_type": ContentType.WEB_NOVEL,
                    "author_name": "작가F",
                    "genres": ["판타지"],
                    "tags": ["신작"],
                    "view_count": 12000,
                    "like_count": 850,
                    "rating": 4.3,
                    "rating_count": 120,
                    "thumbnail_url": "https://images.unsplash.com/photo-1519682337058-a94d519337bc?w=300&h=400&fit=crop",
                },
                {
                    "title": "이세계 영주가 밥을 잘 먹임",
                    "subtitle": "이세계 판타지",
                    "description": "이세계 판타지 소설",
                    "content_type": ContentType.WEB_NOVEL,
                    "author_name": "작가G",
                    "genres": ["판타지"],
                    "tags": ["신작"],
                    "view_count": 9800,
                    "like_count": 720,
                    "rating": 4.2,
                    "rating_count": 98,
                    "thumbnail_url": "https://images.unsplash.com/photo-1518709268805-4e9042af2176?w=300&h=400&fit=crop",
                },
                {
                    "title": "조선왕자가 미국 갔다 안돌아옴",
                    "subtitle": "역사 판타지",
                    "description": "역사 판타지 소설",
                    "content_type": ContentType.WEB_NOVEL,
                    "author_name": "작가H",
                    "genres": ["판타지"],
                    "tags": ["신작"],
                    "view_count": 8700,
                    "like_count": 650,
                    "rating": 4.1,
                    "rating_count": 87,
                    "thumbnail_url": "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=300&h=400&fit=crop",
                },
                {
                    "title": "무한 방치보상으로 초월급 헌터",
                    "subtitle": "판타지 액션",
                    "description": "판타지 액션 소설",
                    "content_type": ContentType.WEB_NOVEL,
                    "author_name": "작가I",
                    "genres": ["판타지", "액션"],
                    "tags": ["신작"],
                    "view_count": 7600,
                    "like_count": 580,
                    "rating": 4.0,
                    "rating_count": 76,
                    "thumbnail_url": "https://images.unsplash.com/photo-1519682337058-a94d519337bc?w=300&h=400&fit=crop",
                },
                {
                    "title": "대심해의 크라켄이 되었다",
                    "subtitle": "판타지 모험",
                    "description": "판타지 모험 소설",
                    "content_type": ContentType.WEB_NOVEL,
                    "author_name": "작가J",
                    "genres": ["판타지"],
                    "tags": ["신작"],
                    "view_count": 6800,
                    "like_count": 520,
                    "rating": 3.9,
                    "rating_count": 68,
                    "thumbnail_url": "https://images.unsplash.com/photo-1518709268805-4e9042af2176?w=300&h=400&fit=crop",
                },
                # 오디오북 샘플
                {
                    "title": "혼불 네번째 밤",
                    "subtitle": "오디오북 : 홍블 네번째 방",
                    "description": "명작 오디오북",
                    "content_type": ContentType.AUDIOBOOK,
                    "author_name": "작가K",
                    "genres": ["판타지"],
                    "tags": ["베스트셀러"],
                    "view_count": 45000,
                    "like_count": 3200,
                    "rating": 4.7,
                    "rating_count": 450,
                    "thumbnail_url": "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=800&h=400&fit=crop",
                },
                {
                    "title": "맨해튼 로맨스 PART.1",
                    "subtitle": "(일반판) 맨해튼 로맨스 PART1",
                    "description": "로맨스 오디오북",
                    "content_type": ContentType.AUDIOBOOK,
                    "author_name": "작가L",
                    "genres": ["로맨스"],
                    "tags": ["베스트셀러"],
                    "view_count": 38000,
                    "like_count": 2800,
                    "rating": 4.6,
                    "rating_count": 380,
                    "thumbnail_url": "https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=800&h=400&fit=crop",
                },
            ]

            # 콘텐츠 생성
            created_contents = []
            for content_data in contents_data:
                genres = content_data.pop("genres")
                tags = content_data.pop("tags")
                
                content = Content(
                    **content_data,
                    status=ContentStatus.PUBLISHED,
                    age_rating=ContentAgeRating.ALL,
                    is_premium=False,
                    first_episode_free=True,
                    total_episodes=0,
                    published_at=datetime.utcnow(),
                )
                
                # 장르 연결
                content.genres = [genres_map[g] for g in genres if g in genres_map]
                # 태그 연결
                content.tags = [tags_map[t] for t in tags if t in tags_map]
                
                db.add(content)
                await db.flush()
                created_contents.append(content)

            # 에피소드 생성 (각 콘텐츠에 1-3개)
            for i, content in enumerate(created_contents):
                episode_count = (i % 3) + 1
                for ep_num in range(1, episode_count + 1):
                    episode = Episode(
                        content_id=content.id,
                        episode_number=ep_num,
                        title=f"{content.title} {ep_num}화",
                        content_text=f"{content.title}의 {ep_num}화 내용입니다." if content.content_type == ContentType.WEB_NOVEL else None,
                        is_free=ep_num == 1,  # 첫화는 무료
                        price=0,
                        word_count=1000 * ep_num if content.content_type == ContentType.WEB_NOVEL else None,
                        duration=300 * ep_num if content.content_type == ContentType.AUDIOBOOK else None,
                        is_published=True,
                        published_at=datetime.utcnow(),
                    )
                    db.add(episode)
                
                # 콘텐츠의 총 에피소드 수 업데이트
                content.total_episodes = episode_count
                if content.content_type == ContentType.WEB_NOVEL:
                    content.word_count = sum(range(1, episode_count + 1)) * 1000

            await db.commit()
            print(f"✅ {len(created_contents)}개의 콘텐츠와 에피소드가 생성되었습니다.")
            
        except Exception as e:
            await db.rollback()
            print(f"❌ 오류 발생: {e}")
            raise


if __name__ == "__main__":
    asyncio.run(seed_data())
