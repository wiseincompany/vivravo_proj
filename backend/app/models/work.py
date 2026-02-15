"""
작품(Work) 모델
계약 및 작품 관리 시스템용 - 웹소설/오디오북/웹툰 등
"""
from datetime import date, datetime
from enum import Enum
from sqlalchemy import Boolean, Column, Date, DateTime, Enum as SQLEnum, ForeignKey, Integer, String, Text
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func

from app.core.database import Base


class WorkFormat(str, Enum):
    """작품 포맷"""
    WEB_NOVEL = "web_novel"  # 웹소설
    AUDIOBOOK = "audiobook"  # 오디오북
    WEBTOON = "webtoon"  # 웹툰
    EBOOK = "ebook"  # 전자도서
    PAPERBACK = "paperback"  # 출판도서
    OTHER = "other"  # 기타


class PublicationType(str, Enum):
    """출판종류"""
    SERIAL = "serial"  # 연재
    COMPLETE = "complete"  # 완결
    BOTH = "both"  # 둘 다


class ContractStatus(str, Enum):
    """계약 상태"""
    ACTIVE = "active"  # 진행중
    ENDED = "ended"  # 종료


class ContractType(str, Enum):
    """계약 유형"""
    EXCLUSIVE = "exclusive"  # 단독
    PAID = "paid"  # 유료
    FREE = "free"  # 무료


class LaunchStatus(str, Enum):
    """론칭 상태"""
    NOT_LAUNCHED = "not_launched"  # 미론칭
    LAUNCHED = "launched"  # 론칭
    PENDING = "pending"  # 대기중


class AuthorRole(str, Enum):
    """작가 역할"""
    WRITER = "writer"  # 글 작가
    ILLUSTRATOR = "illustrator"  # 그림 작가
    ORIGINAL = "original"  # 원작 작가
    ADAPTATION = "adaptation"  # 각색 작가
    NARRATOR = "narrator"  # 성우
    OTHER = "other"  # 기타


class Work(Base):
    """작품 모델"""
    __tablename__ = "works"

    id = Column(Integer, primary_key=True, index=True)
    # 기본 정보
    title_ko = Column(String(300), nullable=False, index=True)  # 작품명(한글)
    format = Column(SQLEnum(WorkFormat), nullable=False, index=True)  # 포맷
    country = Column(String(50), nullable=False)  # 국가
    languages = Column(String(200), nullable=False)  # 제공언어 (쉼표 구분: ko,en,ja)
    # 콘텐츠 상세
    genre = Column(String(100), nullable=True)  # 장르
    category = Column(String(100), nullable=True)  # 세부 카테고리
    is_adult = Column(Boolean, default=False, nullable=False)  # 성인여부
    publication_type = Column(SQLEnum(PublicationType), nullable=True)  # 출판종류
    total_volumes = Column(Integer, nullable=True)  # 총 권수
    total_episodes = Column(Integer, nullable=True)  # 총 에피소드 수
    subtitle = Column(String(300), nullable=True)  # 부제
    logline = Column(Text, nullable=True)  # 로그라인
    description = Column(Text, nullable=True)  # 작품소개
    keywords = Column(String(500), nullable=True)  # 키워드 (#)
    # 유통/인증
    first_publish_date = Column(Date, nullable=True)  # 최초출판일
    isbn = Column(String(50), nullable=True)  # ISBN (출판도서/전자도서)
    isbn_uci = Column(String(50), nullable=True)  # ISBN/UCI (오디오북)
    free_episodes = Column(Integer, nullable=True)  # 무료가능 회차
    # 기타
    shorts_consent = Column(Boolean, default=False, nullable=False)  # 숏폼제작/배포 동의
    events_info = Column(Text, nullable=True)  # 기타 이벤트 정보
    original_publisher_match = Column(Boolean, default=False, nullable=False)  # 원작 출판사 일치여부 (오디오북용)
    # 연동
    publisher_id = Column(Integer, ForeignKey("publishers.id", ondelete="SET NULL"), nullable=True, index=True)
    content_id = Column(Integer, ForeignKey("contents.id", ondelete="SET NULL"), nullable=True, index=True)  # 플랫폼 콘텐츠 연결

    created_at = Column(DateTime, server_default=func.now(), nullable=False)
    updated_at = Column(DateTime, server_default=func.now(), onupdate=func.now(), nullable=False)

    publisher = relationship("Publisher", back_populates="works")
    contract = relationship("Contract", back_populates="work", uselist=False, cascade="all, delete-orphan")
    work_authors = relationship("WorkAuthor", back_populates="work", cascade="all, delete-orphan")

    def __repr__(self):
        return f"<Work(id={self.id}, title={self.title_ko})>"


class WorkAuthor(Base):
    """작품-작가 연결 (역할 포함)"""
    __tablename__ = "work_authors"

    id = Column(Integer, primary_key=True, index=True)
    work_id = Column(Integer, ForeignKey("works.id", ondelete="CASCADE"), nullable=False, index=True)
    author_id = Column(Integer, ForeignKey("authors.id", ondelete="CASCADE"), nullable=False, index=True)
    role = Column(SQLEnum(AuthorRole), nullable=False)  # 역할

    work = relationship("Work", back_populates="work_authors")
    author = relationship("Author", back_populates="work_authors")

    def __repr__(self):
        return f"<WorkAuthor(work_id={self.work_id}, author_id={self.author_id}, role={self.role})>"


class Contract(Base):
    """계약 모델"""
    __tablename__ = "contracts"

    id = Column(Integer, primary_key=True, index=True)
    work_id = Column(Integer, ForeignKey("works.id", ondelete="CASCADE"), nullable=False, index=True, unique=True)
    # 기간
    start_date = Column(Date, nullable=False)  # 계약일자
    end_date = Column(Date, nullable=False)  # 계약 종료 일자
    base_years = Column(Integer, nullable=True)  # 기준 계약 기간(년)
    extension_years = Column(Integer, nullable=True)  # 추가 계약 기간(년)
    # 조건
    status = Column(SQLEnum(ContractStatus), nullable=False, default=ContractStatus.ACTIVE, index=True)
    contract_type = Column(SQLEnum(ContractType), nullable=True)  # 유형
    platform_info = Column(String(255), nullable=True)  # 플랫폼 정보
    launch_status = Column(SQLEnum(LaunchStatus), nullable=True)  # 론칭 상태
    launch_date = Column(Date, nullable=True)  # 론칭 일자
    # 정산 조건 (AL~AP)
    mg = Column(String(50), nullable=True)  # MG
    rs_percent = Column(String(50), nullable=True)  # RS(%)
    export_percent = Column(String(50), nullable=True)  # 수출(%)
    secondary_rights_percent = Column(String(50), nullable=True)  # 2차판권(%)
    other_percent = Column(String(50), nullable=True)  # 기타 배분

    created_at = Column(DateTime, server_default=func.now(), nullable=False)
    updated_at = Column(DateTime, server_default=func.now(), onupdate=func.now(), nullable=False)

    work = relationship("Work", back_populates="contract")

    def __repr__(self):
        return f"<Contract(id={self.id}, work_id={self.work_id}, status={self.status})>"
