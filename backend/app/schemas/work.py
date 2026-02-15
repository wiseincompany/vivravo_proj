from datetime import date, datetime
from typing import Optional, List
from pydantic import BaseModel, Field, model_validator


class WorkAuthorBase(BaseModel):
    author_id: int
    role: str  # writer, illustrator, original, adaptation, narrator, other


class WorkAuthorCreate(WorkAuthorBase):
    pass


class WorkAuthorResponse(BaseModel):
    id: int
    work_id: int
    author_id: int
    author_name: Optional[str] = None
    role: str

    class Config:
        from_attributes = True


class ContractBase(BaseModel):
    start_date: date
    end_date: date
    base_years: Optional[int] = None
    extension_years: Optional[int] = None
    status: str = "active"  # active, ended
    contract_type: Optional[str] = None  # exclusive, paid, free
    platform_info: Optional[str] = Field(None, max_length=255)
    launch_status: Optional[str] = None  # not_launched, launched, pending
    launch_date: Optional[date] = None
    mg: Optional[str] = Field(None, max_length=50)
    rs_percent: Optional[str] = Field(None, max_length=50)
    export_percent: Optional[str] = Field(None, max_length=50)
    secondary_rights_percent: Optional[str] = Field(None, max_length=50)
    other_percent: Optional[str] = Field(None, max_length=50)


class ContractCreate(ContractBase):
    pass


class ContractUpdate(BaseModel):
    start_date: Optional[date] = None
    end_date: Optional[date] = None
    base_years: Optional[int] = None
    extension_years: Optional[int] = None
    status: Optional[str] = None
    contract_type: Optional[str] = None
    platform_info: Optional[str] = Field(None, max_length=255)
    launch_status: Optional[str] = None
    launch_date: Optional[date] = None
    mg: Optional[str] = Field(None, max_length=50)
    rs_percent: Optional[str] = Field(None, max_length=50)
    export_percent: Optional[str] = Field(None, max_length=50)
    secondary_rights_percent: Optional[str] = Field(None, max_length=50)
    other_percent: Optional[str] = Field(None, max_length=50)


class ContractResponse(ContractBase):
    id: int
    work_id: int
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


class WorkBase(BaseModel):
    title_ko: str = Field(..., min_length=1, max_length=300)
    format: str  # web_novel, audiobook, webtoon, ebook, paperback, other
    country: str = Field(..., min_length=1, max_length=50)
    languages: str = Field(..., min_length=1, max_length=200)  # 쉼표 구분: ko,en,ja
    genre: Optional[str] = Field(None, max_length=100)
    category: Optional[str] = Field(None, max_length=100)
    is_adult: bool = False
    publication_type: Optional[str] = None  # serial, complete, both
    total_volumes: Optional[int] = None
    total_episodes: Optional[int] = None
    subtitle: Optional[str] = Field(None, max_length=300)
    logline: Optional[str] = None
    description: Optional[str] = None
    keywords: Optional[str] = Field(None, max_length=500)
    first_publish_date: Optional[date] = None
    isbn: Optional[str] = Field(None, max_length=50)
    isbn_uci: Optional[str] = Field(None, max_length=50)
    free_episodes: Optional[int] = None
    shorts_consent: bool = False
    events_info: Optional[str] = None
    original_publisher_match: bool = False  # 원작 출판사 일치여부 (오디오북용)
    publisher_id: Optional[int] = None


class WorkCreate(WorkBase):
    work_authors: List[WorkAuthorCreate] = []
    contract: ContractCreate


class WorkUpdate(BaseModel):
    work_authors: Optional[List[WorkAuthorCreate]] = None  # 제공 시 기존 작가 목록 교체
    title_ko: Optional[str] = Field(None, min_length=1, max_length=300)
    format: Optional[str] = None
    country: Optional[str] = Field(None, min_length=1, max_length=50)
    languages: Optional[str] = Field(None, min_length=1, max_length=200)
    genre: Optional[str] = Field(None, max_length=100)
    category: Optional[str] = Field(None, max_length=100)
    is_adult: Optional[bool] = None
    publication_type: Optional[str] = None
    total_volumes: Optional[int] = None
    total_episodes: Optional[int] = None
    subtitle: Optional[str] = Field(None, max_length=300)
    logline: Optional[str] = None
    description: Optional[str] = None
    keywords: Optional[str] = Field(None, max_length=500)
    first_publish_date: Optional[date] = None
    isbn: Optional[str] = Field(None, max_length=50)
    isbn_uci: Optional[str] = Field(None, max_length=50)
    free_episodes: Optional[int] = None
    shorts_consent: Optional[bool] = None
    events_info: Optional[str] = None
    original_publisher_match: Optional[bool] = None
    publisher_id: Optional[int] = None


class WorkResponse(WorkBase):
    id: int
    content_id: Optional[int] = None
    created_at: datetime
    updated_at: datetime
    publisher: Optional["PublisherResponse"] = None
    contract: Optional[ContractResponse] = None
    work_authors: List[WorkAuthorResponse] = []

    class Config:
        from_attributes = True


# 순환 참조 해결
from app.schemas.publisher import PublisherResponse  # noqa: E402
WorkResponse.model_rebuild()
