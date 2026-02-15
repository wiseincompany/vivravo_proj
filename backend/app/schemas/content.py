from datetime import datetime
from typing import Optional, List
from pydantic import BaseModel, Field


class GenreBase(BaseModel):
    """장르 기본 스키마"""
    name: str
    name_en: Optional[str] = None
    description: Optional[str] = None


class GenreResponse(GenreBase):
    """장르 응답 스키마"""
    id: int
    created_at: datetime
    
    class Config:
        from_attributes = True


class TagBase(BaseModel):
    """태그 기본 스키마"""
    name: str


class TagResponse(TagBase):
    """태그 응답 스키마"""
    id: int
    created_at: datetime
    
    class Config:
        from_attributes = True


class AuthorBase(BaseModel):
    """작가 기본 스키마"""
    name: str = Field(..., min_length=1, max_length=100)
    bio: Optional[str] = None
    profile_image_url: Optional[str] = None


class AuthorResponse(AuthorBase):
    """작가 응답 스키마"""
    id: int
    user_id: Optional[int] = None
    created_at: datetime
    updated_at: datetime
    
    class Config:
        from_attributes = True


class ContentBase(BaseModel):
    """콘텐츠 기본 스키마"""
    title: str = Field(..., min_length=1, max_length=255)
    subtitle: Optional[str] = Field(None, max_length=255)
    description: Optional[str] = None
    thumbnail_url: Optional[str] = None
    cover_image_url: Optional[str] = None
    content_type: str  # "web_novel", "audiobook", "shorts", "audio_summary"
    age_rating: str = "all"  # "all", "12", "15", "19"
    is_premium: bool = False
    first_episode_free: bool = True
    publisher: Optional[str] = Field(None, max_length=100)  # 출판사


class ContentCreate(ContentBase):
    """콘텐츠 생성 스키마"""
    author_id: Optional[int] = None
    author_detail_id: Optional[int] = None
    author_name: str = Field(..., min_length=1, max_length=100)
    narrator_name: Optional[str] = Field(None, max_length=100)  # 성우명 (오디오북용)
    genre_ids: List[int] = []
    tag_ids: List[int] = []


class ContentUpdate(BaseModel):
    """콘텐츠 수정 스키마"""
    title: Optional[str] = Field(None, min_length=1, max_length=255)
    subtitle: Optional[str] = Field(None, max_length=255)
    description: Optional[str] = None
    thumbnail_url: Optional[str] = None
    cover_image_url: Optional[str] = None
    status: Optional[str] = None  # "draft", "published", "completed", "suspended", "hidden"
    age_rating: Optional[str] = None
    is_premium: Optional[bool] = None
    first_episode_free: Optional[bool] = None
    narrator_name: Optional[str] = Field(None, max_length=100)  # 성우명 (오디오북용)
    publisher: Optional[str] = Field(None, max_length=100)  # 출판사
    genre_ids: Optional[List[int]] = None
    tag_ids: Optional[List[int]] = None


class ContentResponse(ContentBase):
    """콘텐츠 응답 스키마"""
    id: int
    author_id: Optional[int] = None
    author_detail_id: Optional[int] = None
    author_name: str
    narrator_name: Optional[str] = None  # 성우명 (오디오북용)
    status: str
    view_count: int
    like_count: int
    rating: float
    rating_count: int
    total_episodes: int
    word_count: Optional[int] = None
    estimated_duration: Optional[int] = None
    genres: List[GenreResponse] = []
    tags: List[TagResponse] = []
    created_at: datetime
    updated_at: datetime
    published_at: Optional[datetime] = None
    
    class Config:
        from_attributes = True


class LatestEpisodeInfo(BaseModel):
    """최근 에피소드 정보 (관리자 목록용)"""
    episode_number: int
    title: str
    updated_at: datetime


class ContentAdminItemResponse(ContentResponse):
    """관리자용 콘텐츠 목록 아이템 (최근 에피소드 포함)"""
    latest_episode: Optional[LatestEpisodeInfo] = None


class ContentListResponse(BaseModel):
    """콘텐츠 목록 페이지네이션 응답"""
    items: List[ContentResponse]
    total: int


class ContentAdminListResponse(BaseModel):
    """관리자용 콘텐츠 목록 페이지네이션 응답"""
    items: List[ContentAdminItemResponse]
    total: int


class EpisodeBase(BaseModel):
    """에피소드 기본 스키마"""
    episode_number: int = Field(..., gt=0)
    title: str = Field(..., min_length=1, max_length=255)
    subtitle: Optional[str] = Field(None, max_length=255)
    content_text: Optional[str] = None  # 웹소설 본문
    audio_url: Optional[str] = None
    video_url: Optional[str] = None
    thumbnail_url: Optional[str] = None
    is_free: bool = False
    price: int = Field(0, ge=0)  # 가격 (원)


class EpisodeCreate(EpisodeBase):
    """에피소드 생성 스키마"""
    content_id: int


class EpisodeUpdate(BaseModel):
    """에피소드 수정 스키마"""
    title: Optional[str] = Field(None, min_length=1, max_length=255)
    subtitle: Optional[str] = Field(None, max_length=255)
    content_text: Optional[str] = None
    audio_url: Optional[str] = None
    video_url: Optional[str] = None
    thumbnail_url: Optional[str] = None
    is_free: Optional[bool] = None
    price: Optional[int] = Field(None, ge=0)
    is_published: Optional[bool] = None


class EpisodeResponse(EpisodeBase):
    """에피소드 응답 스키마"""
    id: int
    content_id: int
    word_count: Optional[int] = None
    duration: Optional[int] = None
    view_count: int
    like_count: int
    is_published: bool
    published_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime
    
    class Config:
        from_attributes = True
