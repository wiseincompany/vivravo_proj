from datetime import datetime
from enum import Enum
from typing import Optional
from sqlalchemy import Boolean, Column, DateTime, Enum as SQLEnum, ForeignKey, Integer, String, Text, Float, Table, UniqueConstraint
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func

from app.core.database import Base


class ContentType(str, Enum):
    """콘텐츠 유형"""
    WEB_NOVEL = "web_novel"  # 웹소설
    AUDIOBOOK = "audiobook"  # 오디오북
    SHORTS = "shorts"  # 숏폼 비디오
    AUDIO_SUMMARY = "audio_summary"  # 오디오 요약


class ContentStatus(str, Enum):
    """콘텐츠 상태"""
    DRAFT = "draft"  # 임시 저장
    PUBLISHED = "published"  # 발행
    COMPLETED = "completed"  # 완결
    SUSPENDED = "suspended"  # 연재 중단
    HIDDEN = "hidden"  # 숨김


class ContentAgeRating(str, Enum):
    """콘텐츠 연령 등급"""
    ALL = "all"  # 전체 이용가
    R12 = "12"  # 12세 이용가
    R15 = "15"  # 15세 이용가
    R19 = "19"  # 19세 이용가 (성인)


# 다대다 관계 테이블
content_genres = Table(
    "content_genres",
    Base.metadata,
    Column("content_id", Integer, ForeignKey("contents.id", ondelete="CASCADE"), primary_key=True),
    Column("genre_id", Integer, ForeignKey("genres.id", ondelete="CASCADE"), primary_key=True),
)

content_tags = Table(
    "content_tags",
    Base.metadata,
    Column("content_id", Integer, ForeignKey("contents.id", ondelete="CASCADE"), primary_key=True),
    Column("tag_id", Integer, ForeignKey("tags.id", ondelete="CASCADE"), primary_key=True),
)


class Category(Base):
    """카테고리 모델 (대분류·중분류 계층)"""
    __tablename__ = "categories"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100), nullable=False, index=True)
    parent_id = Column(Integer, ForeignKey("categories.id", ondelete="CASCADE"), nullable=True, index=True)
    sort_order = Column(Integer, default=0, nullable=False)

    parent = relationship("Category", remote_side="Category.id", back_populates="children")
    children = relationship("Category", back_populates="parent", cascade="all, delete-orphan")

    def __repr__(self):
        return f"<Category(id={self.id}, name={self.name}, parent_id={self.parent_id})>"


class Genre(Base):
    """장르 모델"""
    __tablename__ = "genres"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(50), unique=True, nullable=False, index=True)
    name_en = Column(String(50), nullable=True)  # 영어 이름
    description = Column(Text, nullable=True)
    created_at = Column(DateTime, server_default=func.now(), nullable=False)

    def __repr__(self):
        return f"<Genre(id={self.id}, name={self.name})>"


class Tag(Base):
    """태그 모델"""
    __tablename__ = "tags"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(50), unique=True, nullable=False, index=True)
    created_at = Column(DateTime, server_default=func.now(), nullable=False)

    def __repr__(self):
        return f"<Tag(id={self.id}, name={self.name})>"


class Author(Base):
    """작가 모델 (별도 관리용)"""
    __tablename__ = "authors"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100), nullable=False, index=True)
    email = Column(String(255), nullable=True, index=True)
    phone = Column(String(30), nullable=True)
    bio = Column(Text, nullable=True)
    is_active = Column(Boolean, default=True, nullable=False)
    profile_image_url = Column(String(500), nullable=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)  # User와 연결 (옵션)
    created_at = Column(DateTime, server_default=func.now(), nullable=False)
    updated_at = Column(DateTime, server_default=func.now(), onupdate=func.now(), nullable=False)

    # 관계
    contents = relationship("Content", back_populates="author_detail", foreign_keys="Content.author_detail_id")
    work_authors = relationship("WorkAuthor", back_populates="author")

    def __repr__(self):
        return f"<Author(id={self.id}, name={self.name})>"


class Content(Base):
    """콘텐츠 모델 (웹소설/오디오북)"""
    __tablename__ = "contents"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String(255), nullable=False, index=True)
    subtitle = Column(String(255), nullable=True)
    description = Column(Text, nullable=True)
    thumbnail_url = Column(String(500), nullable=True)
    cover_image_url = Column(String(500), nullable=True)
    
    # 콘텐츠 타입 및 상태
    content_type = Column(SQLEnum(ContentType), nullable=False, index=True)
    status = Column(SQLEnum(ContentStatus), default=ContentStatus.DRAFT, nullable=False, index=True)
    age_rating = Column(SQLEnum(ContentAgeRating), default=ContentAgeRating.ALL, nullable=False)
    
    # 작가 정보 (User 또는 Author)
    author_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True, index=True)
    author_detail_id = Column(Integer, ForeignKey("authors.id", ondelete="SET NULL"), nullable=True)
    author_name = Column(String(100), nullable=False)  # 작가 이름 (정규화되지 않음, 빠른 조회용)
    narrator_name = Column(String(100), nullable=True)  # 성우명 (오디오북용)
    publisher = Column(String(100), nullable=True)  # 출판사
    
    # 통계 및 평가
    view_count = Column(Integer, default=0, nullable=False)
    like_count = Column(Integer, default=0, nullable=False)
    rating = Column(Float, default=0.0, nullable=False)  # 평균 평점
    rating_count = Column(Integer, default=0, nullable=False)
    
    # 구독/구매 관련
    is_premium = Column(Boolean, default=False, nullable=False)  # 프리미엄 콘텐츠 여부
    first_episode_free = Column(Boolean, default=True, nullable=False)  # 첫화 무료 여부
    
    # 메타데이터
    total_episodes = Column(Integer, default=0, nullable=False)
    word_count = Column(Integer, default=0, nullable=True)  # 총 글자 수 (웹소설용)
    estimated_duration = Column(Integer, nullable=True)  # 예상 재생 시간 (초, 오디오북/비디오용)
    
    created_at = Column(DateTime, server_default=func.now(), nullable=False)
    updated_at = Column(DateTime, server_default=func.now(), onupdate=func.now(), nullable=False)
    published_at = Column(DateTime, nullable=True)
    
    # 관계
    author = relationship("User", back_populates="created_contents", foreign_keys=[author_id])
    author_detail = relationship("Author", back_populates="contents", foreign_keys=[author_detail_id])
    episodes = relationship("Episode", back_populates="content", cascade="all, delete-orphan", order_by="Episode.episode_number")
    genres = relationship("Genre", secondary=content_genres, backref="contents")
    tags = relationship("Tag", secondary=content_tags, backref="contents")
    
    def __repr__(self):
        return f"<Content(id={self.id}, title={self.title}, type={self.content_type})>"


class Episode(Base):
    """에피소드 모델 (콘텐츠의 각 화/회차)"""
    __tablename__ = "episodes"

    id = Column(Integer, primary_key=True, index=True)
    content_id = Column(Integer, ForeignKey("contents.id", ondelete="CASCADE"), nullable=False, index=True)
    episode_number = Column(Integer, nullable=False, index=True)  # 회차 번호
    title = Column(String(255), nullable=False)
    subtitle = Column(String(255), nullable=True)
    content_text = Column(Text, nullable=True)  # 웹소설 본문
    audio_url = Column(String(500), nullable=True)  # 오디오 파일 URL
    video_url = Column(String(500), nullable=True)  # 비디오 파일 URL
    
    # 에피소드 정보
    word_count = Column(Integer, default=0, nullable=True)  # 글자 수
    duration = Column(Integer, nullable=True)  # 재생 시간 (초)
    thumbnail_url = Column(String(500), nullable=True)
    
    # 구독/구매 관련
    is_free = Column(Boolean, default=False, nullable=False, index=True)  # 무료 여부
    price = Column(Integer, default=0, nullable=False)  # 개별 구매 가격
    
    # 통계
    view_count = Column(Integer, default=0, nullable=False)
    like_count = Column(Integer, default=0, nullable=False)
    
    # 상태
    is_published = Column(Boolean, default=False, nullable=False, index=True)
    published_at = Column(DateTime, nullable=True)
    created_at = Column(DateTime, server_default=func.now(), nullable=False)
    updated_at = Column(DateTime, server_default=func.now(), onupdate=func.now(), nullable=False)
    
    # 관계
    content = relationship("Content", back_populates="episodes")
    
    # 복합 유니크 제약: content_id + episode_number
    __table_args__ = (
        UniqueConstraint("content_id", "episode_number", name="uq_episode_content_episode_number"),
        {"comment": "에피소드는 content_id와 episode_number 조합이 유니크해야 함"}
    )
    
    def __repr__(self):
        return f"<Episode(id={self.id}, content_id={self.content_id}, episode={self.episode_number}, title={self.title})>"
