"""
계약 및 작품 관리 API
- 계약 작품 목록 조회 (필터, 검색)
- 작품 등록
- 엑셀 벌크 업로드
"""
from datetime import date, datetime
from typing import Optional, List
import io
import pandas as pd
from pydantic import BaseModel
from fastapi import APIRouter, Depends, HTTPException, status, Query, UploadFile, File
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, delete, and_, or_, func
from sqlalchemy.orm import selectinload

from app.core.database import get_db
from app.core.dependencies import get_current_admin_user
from app.models.user import User
from app.models.publisher import Publisher
from app.models.work import Work, WorkAuthor, Contract
from app.models.content import Author
from app.schemas.publisher import PublisherCreate, PublisherUpdate, PublisherResponse
from app.schemas.work import (
    WorkCreate,
    WorkUpdate,
    WorkResponse,
    WorkAuthorCreate,
    WorkAuthorResponse,
    ContractCreate,
    ContractUpdate,
    ContractResponse,
)
from app.models.work import (
    WorkFormat,
    ContractStatus,
    ContractType,
    LaunchStatus,
    AuthorRole,
    PublicationType,
)
from app.models.contract_notification import (
    ContractNotificationPref,
    ContractEmailTemplate,
    ContractNotificationLog,
)
from app.schemas.contract_notification import (
    ContractNotificationPrefResponse,
    ContractNotificationPrefUpdate,
    ContractEmailTemplateResponse,
    ContractEmailTemplateUpdate,
    ContractNotificationLogResponse,
)

router = APIRouter()


def _end_date_from_period(start: date, base_years: int, extension_years: int = 0) -> date:
    """계약 종료일 계산: 시작일 + 기준년 + 추가년"""
    from dateutil.relativedelta import relativedelta
    return start + relativedelta(years=base_years) + relativedelta(years=extension_years)


# === Publisher APIs ===
class PublisherListResponse(BaseModel):
    items: List[PublisherResponse]
    total: int


@router.get("/publishers", response_model=PublisherListResponse)
async def list_publishers(
    search: Optional[str] = Query(None),
    skip: int = Query(0, ge=0),
    limit: int = Query(20, ge=1, le=500),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_admin_user),
):
    """출판사 목록 조회 (검색, 페이지네이션 지원)"""
    base_query = select(Publisher)
    if search:
        term = f"%{search}%"
        base_query = base_query.where(
            or_(
                Publisher.cp_name.ilike(term),
                Publisher.publisher_name_ko.ilike(term),
                Publisher.publisher_name_en.ilike(term),
            )
        )
    base_query = base_query.order_by(Publisher.cp_name.asc())

    # Count total (same filters)
    count_stmt = select(func.count()).select_from(Publisher)
    if search:
        count_stmt = count_stmt.where(
            or_(
                Publisher.cp_name.ilike(term),
                Publisher.publisher_name_ko.ilike(term),
                Publisher.publisher_name_en.ilike(term),
            )
        )
    total_result = await db.execute(count_stmt)
    total = total_result.scalar() or 0

    # Fetch page
    query = base_query.offset(skip).limit(limit)
    result = await db.execute(query)
    items = [PublisherResponse.model_validate(p) for p in result.scalars().all()]
    return PublisherListResponse(items=items, total=total)


@router.post("/publishers", response_model=PublisherResponse, status_code=status.HTTP_201_CREATED)
async def create_publisher(
    body: PublisherCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_admin_user),
):
    publisher = Publisher(**body.model_dump())
    db.add(publisher)
    await db.flush()
    await db.refresh(publisher)
    return PublisherResponse.model_validate(publisher)


@router.get("/publishers/{publisher_id}", response_model=PublisherResponse)
async def get_publisher(
    publisher_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_admin_user),
):
    result = await db.execute(select(Publisher).where(Publisher.id == publisher_id))
    p = result.scalar_one_or_none()
    if not p:
        raise HTTPException(status_code=404, detail="출판사를 찾을 수 없습니다.")
    return PublisherResponse.model_validate(p)


@router.put("/publishers/{publisher_id}", response_model=PublisherResponse)
async def update_publisher(
    publisher_id: int,
    body: PublisherUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_admin_user),
):
    result = await db.execute(select(Publisher).where(Publisher.id == publisher_id))
    p = result.scalar_one_or_none()
    if not p:
        raise HTTPException(status_code=404, detail="출판사를 찾을 수 없습니다.")
    for k, v in body.model_dump(exclude_unset=True).items():
        setattr(p, k, v)
    await db.flush()
    await db.refresh(p)
    return PublisherResponse.model_validate(p)


@router.patch("/publishers/{publisher_id}/status", response_model=PublisherResponse)
async def update_publisher_status(
    publisher_id: int,
    is_active: bool = Query(..., description="활성 여부"),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_admin_user),
):
    """출판사 활성/비활성 상태 변경"""
    result = await db.execute(select(Publisher).where(Publisher.id == publisher_id))
    p = result.scalar_one_or_none()
    if not p:
        raise HTTPException(status_code=404, detail="출판사를 찾을 수 없습니다.")
    p.is_active = is_active
    await db.flush()
    await db.refresh(p)
    return PublisherResponse.model_validate(p)


@router.delete("/publishers/{publisher_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_publisher(
    publisher_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_admin_user),
):
    """출판사 삭제. 연관 작품의 publisher_id는 SET NULL로 처리됨"""
    result = await db.execute(select(Publisher).where(Publisher.id == publisher_id))
    p = result.scalar_one_or_none()
    if not p:
        raise HTTPException(status_code=404, detail="출판사를 찾을 수 없습니다.")
    await db.delete(p)
    await db.flush()
    return None


# === Authors ===
class AuthorListResponse(BaseModel):
    items: List[dict]
    total: int


@router.get("/authors", response_model=AuthorListResponse)
async def list_authors(
    search: Optional[str] = Query(None),
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=500),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_admin_user),
):
    """작가 목록 조회 (작품 등록 폼용 및 작가 탭 목록용)"""
    base_query = select(Author)
    if search:
        term = f"%{search}%"
        base_query = base_query.where(or_(Author.name.ilike(term), Author.email.ilike(term)))
    base_query = base_query.order_by(Author.name.asc())

    # Count total
    count_stmt = select(func.count()).select_from(Author)
    if search:
        term = f"%{search}%"
        count_stmt = count_stmt.where(or_(Author.name.ilike(term), Author.email.ilike(term)))
    total_result = await db.execute(count_stmt)
    total = total_result.scalar() or 0

    query = base_query.offset(skip).limit(limit)
    result = await db.execute(query)
    authors = result.scalars().all()
    items = [
        {
            "id": a.id,
            "name": a.name,
            "email": a.email,
            "phone": a.phone,
            "bio": a.bio,
            "is_active": a.is_active,
            "created_at": a.created_at.isoformat() if a.created_at else None,
        }
        for a in authors
    ]
    return AuthorListResponse(items=items, total=total)


class AuthorCreateBody(BaseModel):
    name: str
    email: Optional[str] = None
    phone: Optional[str] = None
    bio: Optional[str] = None
    is_active: bool = True


class AuthorUpdateBody(BaseModel):
    name: Optional[str] = None
    email: Optional[str] = None
    phone: Optional[str] = None
    bio: Optional[str] = None
    is_active: Optional[bool] = None


@router.post("/authors", response_model=dict, status_code=status.HTTP_201_CREATED)
async def create_author(
    body: AuthorCreateBody,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_admin_user),
):
    """작가 등록"""
    name = body.name.strip()
    if not name:
        raise HTTPException(status_code=400, detail="실명을 입력해주세요.")
    author = Author(
        name=name,
        email=(body.email.strip() or None) if body.email else None,
        phone=(body.phone.strip() or None) if body.phone else None,
        bio=(body.bio.strip() or None) if body.bio else None,
        is_active=body.is_active,
    )
    db.add(author)
    await db.flush()
    await db.refresh(author)
    return {
        "id": author.id,
        "name": author.name,
        "email": author.email,
        "phone": author.phone,
        "bio": author.bio,
        "is_active": author.is_active,
        "created_at": author.created_at.isoformat() if author.created_at else None,
        "message": "작가가 등록되었습니다.",
    }


@router.patch("/authors/{author_id}/status", response_model=dict)
async def update_author_status(
    author_id: int,
    is_active: bool,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_admin_user),
):
    """작가 상태(활성/비활성) 수정"""
    result = await db.execute(select(Author).where(Author.id == author_id))
    author = result.scalar_one_or_none()
    if not author:
        raise HTTPException(status_code=404, detail="작가를 찾을 수 없습니다.")
    author.is_active = is_active
    await db.flush()
    await db.refresh(author)
    return {"id": author.id, "is_active": author.is_active, "message": "상태가 변경되었습니다."}


@router.put("/authors/{author_id}", response_model=dict)
async def update_author(
    author_id: int,
    body: AuthorUpdateBody,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_admin_user),
):
    """작가 정보 수정"""
    result = await db.execute(select(Author).where(Author.id == author_id))
    author = result.scalar_one_or_none()
    if not author:
        raise HTTPException(status_code=404, detail="작가를 찾을 수 없습니다.")
    data = body.model_dump(exclude_unset=True)
    if "name" in data and data["name"] is not None:
        author.name = data["name"].strip() or author.name
    if "email" in data:
        author.email = (data["email"].strip() or None) if data["email"] else None
    if "phone" in data:
        author.phone = (data["phone"].strip() or None) if data["phone"] else None
    if "bio" in data:
        author.bio = (data["bio"].strip() or None) if data["bio"] else None
    if "is_active" in data and data["is_active"] is not None:
        author.is_active = data["is_active"]
    await db.flush()
    await db.refresh(author)
    return {
        "id": author.id,
        "name": author.name,
        "email": author.email,
        "phone": author.phone,
        "bio": author.bio,
        "is_active": author.is_active,
        "created_at": author.created_at.isoformat() if author.created_at else None,
        "message": "작가 정보가 수정되었습니다.",
    }


@router.delete("/authors/{author_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_author(
    author_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_admin_user),
):
    """작가 삭제. 연관 work_authors는 CASCADE로 함께 삭제됩니다."""
    result = await db.execute(select(Author).where(Author.id == author_id))
    author = result.scalar_one_or_none()
    if not author:
        raise HTTPException(status_code=404, detail="작가를 찾을 수 없습니다.")
    await db.delete(author)


# === Works (계약 작품) ===
class WorkListResponse(BaseModel):
    items: List[dict]
    total: int


@router.get("/works", response_model=WorkListResponse)
async def list_contract_works(
    search: Optional[str] = Query(None, description="작품명, 출판사, CP사 통합 검색"),
    status_filter: Optional[str] = Query(None, description="all | active | ended"),
    skip: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_admin_user),
):
    """
    계약 작품 목록 조회
    - search: 작품명, 출판사/CP사 통합 검색
    - status_filter: 전체/진행중/종료
    """
    # 계약 상태 필터 (Work-Contract 1:1)
    status_enum = None
    if status_filter and status_filter != "all":
        try:
            status_enum = ContractStatus(status_filter)
        except ValueError:
            pass

    # Count total (same filters)
    count_query = select(func.count(Work.id))
    if status_enum is not None:
        count_query = count_query.join(Contract, Work.id == Contract.work_id).where(Contract.status == status_enum)
    if search:
        term = f"%{search}%"
        count_query = count_query.outerjoin(Publisher, Work.publisher_id == Publisher.id)
        count_query = count_query.where(
            or_(
                Work.title_ko.ilike(term),
                Publisher.cp_name.ilike(term),
                Publisher.publisher_name_ko.ilike(term),
                Publisher.publisher_name_en.ilike(term),
            )
        )
    total_result = await db.execute(count_query)
    total = total_result.scalar() or 0

    query = (
        select(Work)
        .options(
            selectinload(Work.publisher),
            selectinload(Work.contract),
            selectinload(Work.work_authors).selectinload(WorkAuthor.author),
        )
    )
    if status_enum is not None:
        query = query.join(Contract, Work.id == Contract.work_id).where(Contract.status == status_enum)
    if search:
        term = f"%{search}%"
        query = query.outerjoin(Publisher, Work.publisher_id == Publisher.id)
        query = query.where(
            or_(
                Work.title_ko.ilike(term),
                Publisher.cp_name.ilike(term),
                Publisher.publisher_name_ko.ilike(term),
                Publisher.publisher_name_en.ilike(term),
            )
        )

    query = query.order_by(Work.updated_at.desc()).offset(skip).limit(limit)
    result = await db.execute(query)
    works = result.unique().scalars().all()

    rows = []
    for w in works:
        pub_name = w.publisher.cp_name if w.publisher else None
        c = w.contract
        contract_info = None
        if c:
            contract_info = {
                "id": c.id,
                "start_date": c.start_date.isoformat() if c.start_date else None,
                "end_date": c.end_date.isoformat() if c.end_date else None,
                "base_years": c.base_years,
                "extension_years": c.extension_years,
                "status": c.status.value,
                "contract_type": c.contract_type.value if c.contract_type else None,
                "updated_at": c.updated_at.isoformat() if c.updated_at else None,
            }
        authors_str = ", ".join(
            wa.author.name for wa in w.work_authors if wa.author
        ) if w.work_authors else None
        rows.append({
            "id": w.id,
            "title_ko": w.title_ko,
            "format": w.format.value,
            "format_label": _format_label(w.format.value),
            "publisher_name": pub_name,
            "contract": contract_info,
            "authors": authors_str,
            "updated_at": w.updated_at.isoformat() if w.updated_at else None,
        })
    return WorkListResponse(items=rows, total=total)


def _format_label(fmt: str) -> str:
    labels = {
        "web_novel": "웹소설",
        "audiobook": "오디오북",
        "webtoon": "웹툰",
        "ebook": "전자도서",
        "paperback": "출판도서",
        "other": "기타",
    }
    return labels.get(fmt, fmt)


@router.post("/works", response_model=dict, status_code=status.HTTP_201_CREATED)
async def create_work(
    body: WorkCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_admin_user),
):
    """작품 등록 (계약 포함)"""
    # 출판사 존재 확인
    if body.publisher_id:
        r = await db.execute(select(Publisher).where(Publisher.id == body.publisher_id))
        if not r.scalar_one_or_none():
            raise HTTPException(status_code=400, detail="존재하지 않는 출판사입니다.")

    # Work 생성
    work_data = body.model_dump(exclude={"work_authors", "contract"})
    work_data["format"] = WorkFormat(work_data["format"])
    work_data["publication_type"] = PublicationType(work_data["publication_type"]) if work_data.get("publication_type") else None
    work = Work(**work_data)
    db.add(work)
    await db.flush()

    # Contract 생성
    contract_data = body.contract.model_dump()
    start = contract_data["start_date"]
    end = contract_data["end_date"]
    base_y = contract_data.get("base_years")
    ext_y = contract_data.get("extension_years")
    if base_y is not None and end is None:
        try:
            from dateutil.relativedelta import relativedelta
            end = start + relativedelta(years=base_y or 0) + relativedelta(years=ext_y or 0)
        except Exception:
            pass
    contract = Contract(
        work_id=work.id,
        start_date=start,
        end_date=end,
        base_years=base_y,
        extension_years=ext_y,
        status=ContractStatus(contract_data.get("status", "active")),
        contract_type=ContractType(contract_data["contract_type"]) if contract_data.get("contract_type") else None,
        platform_info=contract_data.get("platform_info"),
        launch_status=LaunchStatus(contract_data["launch_status"]) if contract_data.get("launch_status") else None,
        launch_date=contract_data.get("launch_date"),
        mg=contract_data.get("mg"),
        rs_percent=contract_data.get("rs_percent"),
        export_percent=contract_data.get("export_percent"),
        secondary_rights_percent=contract_data.get("secondary_rights_percent"),
        other_percent=contract_data.get("other_percent"),
    )
    db.add(contract)

    # WorkAuthors
    for wa in body.work_authors:
        r = await db.execute(select(Author).where(Author.id == wa.author_id))
        if not r.scalar_one_or_none():
            raise HTTPException(status_code=400, detail=f"작가 ID {wa.author_id}를 찾을 수 없습니다.")
        work_author = WorkAuthor(
            work_id=work.id,
            author_id=wa.author_id,
            role=AuthorRole(wa.role),
        )
        db.add(work_author)

    await db.flush()
    await db.refresh(work)
    await db.refresh(contract)

    return {
        "id": work.id,
        "title_ko": work.title_ko,
        "message": "작품이 등록되었습니다.",
    }


@router.get("/works/excel-template")
async def download_work_template(
    current_user: User = Depends(get_current_admin_user),
):
    """작품 등록 엑셀 템플릿 다운로드 (통합정보_공용 시트 컬럼 기준)"""
    from fastapi.responses import StreamingResponse
    import io as io_module

    cols = [
        "No.",
        "작품명(한글)",
        "포맷",
        "국가",
        "제공언어",
        "CP 사명 / 임프린트",
        "출판사명(한글)",
        "출판사명(영어)",
        "임프린트/레이블",
        "장르",
        "성인여부",
        "출판종류",
        "총 권종",
        "총 에피소드 수",
        "부제(한글)",
        "로그라인(한글)",
        "저자명(한글)",
        "저자소개(한글)",
        "작품소개(한글)",
        "키워드(#)",
        "최초출판일",
        "무료가능 회차",
        "기타 이벤트",
        "숏폼제작/배포 동의",
        "출판도서 ISBN",
        "전자도서 ISBN / UCI",
        "글작가명",
        "그림작가명",
        "기타 참여자",
        "정산 출판사명",
        "사업자등록번호",
        "계산서발행이메일",
        "은행",
        "계좌번호",
        "정산 담당자명",
        "정산 담당자 전화번호",
        "정산 담당자 이메일",
        "계약 담당자명",
        "계약 담당자 전화번호",
        "계약 담당자 이메일",
        "MG",
        "RS(%)",
        "수출(%)",
        "2차판권(%)",
        "기타 배분",
        "론칭 상태",
        "론칭일자",
        "계약일자",
        "계약 종료 일자",
        "플랫폼",
        "계약기간",
    ]
    df = pd.DataFrame(columns=cols)
    buf = io_module.BytesIO()
    df.to_excel(buf, index=False, sheet_name="통합정보_공용")
    buf.seek(0)
    return StreamingResponse(
        buf,
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        headers={"Content-Disposition": "attachment; filename=work_upload_template.xlsx"},
    )


# 엑셀 컬럼 인덱스 기반 테이블 매핑 (A=0, B=1, ..., AK=36, AL=37, ...)
# A~AK (0-36): 작품 | AL~AP (37-41): 정산 | AQ~BA (42-52): 출판사 | BB~BC (53-54): 작가
TABLE_COLUMN_RANGES = {
    "작품": [(0, 37)],       # A~AK
    "정산": [(37, 42)],      # AL~AP (MG, RS, 수출, 2차판권, 기타)
    "출판사": [(42, 53)],    # AQ~BA
    "작가": [(53, 55)],      # BB~BC (저자명, 저자소개)
}


def _parse_excel_to_df(content: bytes) -> "pd.DataFrame":
    """엑셀 파싱: 헤더 행 자동 감지 (작품명(한글) 또는 No. 포함 행)"""
    raw = pd.read_excel(io.BytesIO(content), header=None)
    header_row = None
    for i in range(min(5, len(raw))):
        row_vals = [str(v).strip() for v in raw.iloc[i].tolist() if pd.notna(v)]
        if "작품명(한글)" in row_vals or "No." in row_vals:
            header_row = i
            break
    if header_row is None:
        df = pd.read_excel(io.BytesIO(content))
    else:
        df = pd.read_excel(io.BytesIO(content), header=header_row)
    return df


@router.post("/works/bulk-upload/preview")
async def bulk_upload_preview(
    excel_file: UploadFile = File(...),
    current_user: User = Depends(get_current_admin_user),
):
    """엑셀 파일을 테이블별로 분리하여 미리보기"""
    if not excel_file.filename or not excel_file.filename.lower().endswith((".xlsx", ".xls")):
        raise HTTPException(status_code=400, detail="엑셀 파일(.xlsx, .xls)만 업로드 가능합니다.")

    content = await excel_file.read()
    try:
        df = _parse_excel_to_df(content)
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"엑셀 파싱 실패: {str(e)}")

    # 컬럼명 정규화 (공백 제거)
    df.columns = [str(c).strip() if pd.notna(c) else "" for c in df.columns]

    # 데이터 행만 (헤더 제외, 빈 행 제외) - 컬럼 인덱스 1(작품명) 또는 0(No.)로 판단
    title_col_idx = 1 if len(df.columns) > 1 else 0
    data_rows = []
    for idx, row in df.iterrows():
        title_val = ""
        if title_col_idx < len(df.columns):
            v = row.iloc[title_col_idx] if hasattr(row, "iloc") else row.get(df.columns[title_col_idx], "")
            title_val = str(v).strip() if pd.notna(v) else ""
        if not title_val or title_val.lower() in ("nan", "작품명(한글)", "작품명", ""):
            continue
        data_rows.append(row)

    if not data_rows:
        return {
            "message": "파싱된 데이터가 없습니다. 헤더 행 아래에 데이터를 입력해주세요.",
            "tables": {},
            "total_rows": 0,
        }

    # 컬럼 인덱스 기반 테이블별 분리 (A~AK, AL~AP, AQ~BA, BB~BC)
    result = {}
    for table_name, ranges in TABLE_COLUMN_RANGES.items():
        cols = []
        for start, end in ranges:
            for i in range(start, min(end, len(df.columns))):
                cols.append((i, str(df.columns[i]).strip() if i < len(df.columns) else f"Col{i}"))
        if not cols:
            continue
        rows = []
        for row in data_rows:
            item = {}
            for (idx, name) in cols:
                if idx < len(row):
                    v = row.iloc[idx] if hasattr(row, "iloc") else row.get(df.columns[idx] if idx < len(df.columns) else "", "")
                    if pd.notna(v):
                        s = str(v).strip()
                        if s and s.lower() != "nan":
                            item[name] = s
            if item:
                rows.append(item)
        result[table_name] = {
            "columns": [c[1] for c in cols],
            "rows": rows,
            "count": len(rows),
        }

    return {
        "message": "테이블별 분리 완료",
        "tables": result,
        "total_rows": len(data_rows),
    }


@router.post("/works/bulk-upload", response_model=dict)
async def bulk_upload_works(
    excel_file: UploadFile = File(...),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_admin_user),
):
    """엑셀 파일로 작품 데이터 일괄 업로드"""
    if not excel_file.filename or not excel_file.filename.lower().endswith((".xlsx", ".xls")):
        raise HTTPException(status_code=400, detail="엑셀 파일(.xlsx, .xls)만 업로드 가능합니다.")

    content = await excel_file.read()
    try:
        df = _parse_excel_to_df(content)
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"엑셀 파싱 실패: {str(e)}")

    df.columns = [str(c).strip() if c else "" for c in df.columns]

    # 컬럼 인덱스 기반 조회 (A=0, B=1, ...) - 엑셀 템플릿 구조 고정
    def _col_idx(row, idx: int):
        if idx < 0 or idx >= len(row):
            return ""
        v = row.iloc[idx] if hasattr(row, "iloc") else row.get(df.columns[idx] if idx < len(df.columns) else "", "")
        return str(v).strip() if pd.notna(v) else ""

    def _col_idx_any(row, idx: int):
        s = _col_idx(row, idx)
        if not s or s.lower() == "nan":
            return None
        return s

    # 컬럼명으로도 조회 (fallback, 다용도)
    def _col(row, *names):
        for n in names:
            if n in df.columns:
                v = row.get(n, "")
                return str(v).strip() if not pd.isna(v) else ""
        return ""

    def _col_any(row, *names):
        for n in names:
            if n in df.columns:
                v = row.get(n)
                if pd.notna(v) and v != "":
                    return v
        return None

    # 엑셀 템플릿 컬럼 인덱스 (A=0): 1=작품명, 2=포맷, 3=국가, ...
    IDX_TITLE, IDX_FORMAT, IDX_COUNTRY, IDX_LANG = 1, 2, 3, 4
    IDX_CP_NAME, IDX_PUB_KO, IDX_PUB_EN, IDX_IMPRINT = 5, 6, 7, 8
    IDX_GENRE, IDX_CATEGORY, IDX_ADULT, IDX_PUB_TYPE = 9, 10, 11, 12
    IDX_VOLUMES, IDX_EPISODES, IDX_SUBTITLE, IDX_LOGLINE = 13, 14, 15, 16
    IDX_DESC, IDX_KEYWORDS, IDX_FIRST_PUB, IDX_FREE_EP = 17, 18, 19, 20
    IDX_EVENTS, IDX_SHORTS, IDX_ISBN_BOOK, IDX_ISBN_ELEC = 21, 22, 23, 24
    IDX_WRITER, IDX_ILLUST, IDX_OTHER_AUTH = 25, 26, 27
    IDX_LAUNCH_STATUS, IDX_LAUNCH_DATE, IDX_START, IDX_END = 28, 29, 30, 31
    IDX_PLATFORM, IDX_PERIOD, IDX_ISBN_AUDIO, IDX_ORIGIN_MATCH, IDX_NARRATOR = 32, 33, 34, 35, 36
    IDX_MG, IDX_RS, IDX_EXPORT, IDX_SECONDARY, IDX_OTHER = 37, 38, 39, 40, 41
    IDX_SETTLE_PUB, IDX_BIZ_NO, IDX_INVOICE_EMAIL, IDX_BANK, IDX_ACCOUNT = 42, 43, 44, 45, 46
    IDX_SETTLE_NAME, IDX_SETTLE_PHONE, IDX_SETTLE_EMAIL = 47, 48, 49
    IDX_CONTRACT_NAME, IDX_CONTRACT_PHONE, IDX_CONTRACT_EMAIL = 50, 51, 52
    IDX_AUTHOR_NAME, IDX_AUTHOR_BIO = 53, 54

    if len(df.columns) <= IDX_TITLE:
        raise HTTPException(status_code=400, detail="엑셀 컬럼 수가 부족합니다. 템플릿 형식을 확인해주세요.")

    format_map = {
        "웹소설": "web_novel", "오디오북": "audiobook", "오디오드라마": "audiobook",
        "웹툰": "webtoon", "웹툰·만화": "webtoon", "전자도서": "ebook", "출판도서": "paperback", "기타": "other",
    }
    created = 0
    errors = []

    def _int_or_none(val):
        if pd.isna(val):
            return None
        try:
            return int(val)
        except (ValueError, TypeError):
            return None

    def _bool_val(val):
        if pd.isna(val):
            return False
        v = str(val).strip().lower()
        return v in ("y", "yes", "true", "1", "해당", "동의", "완료", "성인")

    for idx, row in df.iterrows():
        try:
            title = _col_idx(row, IDX_TITLE) or _col(row, "작품명(한글)", "작품명") or ""
            if not title:
                errors.append(f"행 {idx + 2}: 작품명(한글) 필수")
                continue
            fmt_val = _col_idx(row, IDX_FORMAT) or _col(row, "포맷") or "기타"
            fmt = format_map.get(fmt_val.strip(), "other")
            country = _col_idx(row, IDX_COUNTRY) or _col(row, "국가") or "KR"
            languages = _col_idx(row, IDX_LANG) or _col(row, "제공언어") or "ko"

            # 출판사 생성/조회 (AQ~BA: 42~52)
            publisher_id = None
            cp_name = _col_idx(row, IDX_CP_NAME) or _col(row, "CP 사명 / 임프린트")
            pub_ko = _col_idx(row, IDX_PUB_KO) or _col(row, "출판사명(한글)")
            settle_pub = _col_idx(row, IDX_SETTLE_PUB) or _col(row, "정산 출판사명")
            biz_no = _col_idx(row, IDX_BIZ_NO) or _col(row, "사업자등록번호")
            if cp_name or pub_ko or settle_pub or biz_no:
                pub_name = settle_pub or pub_ko or cp_name or "미지정"
                conditions = []
                if cp_name:
                    conditions.append(Publisher.cp_name == cp_name)
                if biz_no:
                    conditions.append(Publisher.business_number == biz_no)
                pub = None
                if conditions:
                    existing = await db.execute(select(Publisher).where(or_(*conditions)))
                    pub = existing.scalar_one_or_none()
                if not pub:
                    pub = Publisher(
                        cp_name=cp_name or pub_name,
                        publisher_name_ko=pub_ko or None,
                        publisher_name_en=_col_idx(row, IDX_PUB_EN) or _col(row, "출판사명(영어)") or None,
                        imprint=_col_idx(row, IDX_IMPRINT) or _col(row, "임프린트/레이블") or None,
                        business_number=biz_no or None,
                        settlement_publisher_name=settle_pub or None,
                        invoice_email=_col_idx(row, IDX_INVOICE_EMAIL) or _col(row, "계산서발행이메일") or None,
                        bank_name=_col_idx(row, IDX_BANK) or _col(row, "은행") or None,
                        bank_account=_col_idx(row, IDX_ACCOUNT) or _col(row, "계좌번호") or None,
                        settlement_contact_name=_col_idx(row, IDX_SETTLE_NAME) or _col(row, "정산 담당자명") or None,
                        settlement_contact_phone=_col_idx(row, IDX_SETTLE_PHONE) or _col(row, "정산 담당자 전화번호") or None,
                        settlement_contact_email=_col_idx(row, IDX_SETTLE_EMAIL) or _col(row, "정산 담당자 이메일") or None,
                        contract_contact_name=_col_idx(row, IDX_CONTRACT_NAME) or _col(row, "계약 담당자명") or None,
                        contract_contact_phone=_col_idx(row, IDX_CONTRACT_PHONE) or _col(row, "계약 담당자 전화번호") or None,
                        contract_contact_email=_col_idx(row, IDX_CONTRACT_EMAIL) or _col(row, "계약 담당자 이메일") or None,
                    )
                    db.add(pub)
                    await db.flush()
                publisher_id = pub.id

            work = Work(
                title_ko=title,
                format=WorkFormat(fmt),
                country=country,
                languages=languages,
                genre=_col_idx(row, IDX_GENRE) or _col(row, "장르") or None,
                category=_col_idx(row, IDX_CATEGORY) or _col(row, "세부카테고리") or None,
                is_adult=_bool_val(_col_idx_any(row, IDX_ADULT) or row.get("성인여부")),
                total_volumes=_int_or_none(_col_idx_any(row, IDX_VOLUMES) or _col_any(row, "총 권종", "총권수")),
                total_episodes=_int_or_none(_col_idx_any(row, IDX_EPISODES) or _col_any(row, "총 에피소드 수", "총에피소드")),
                subtitle=_col_idx(row, IDX_SUBTITLE) or _col(row, "부제(한글)", "부제") or None,
                logline=_col_idx(row, IDX_LOGLINE) or _col(row, "로그라인(한글)", "로그라인") or None,
                description=_col_idx(row, IDX_DESC) or _col(row, "작품소개(한글)", "작품소개") or None,
                keywords=_col_idx(row, IDX_KEYWORDS) or _col(row, "키워드(#)", "키워드") or None,
                free_episodes=_int_or_none(_col_idx_any(row, IDX_FREE_EP) or _col_any(row, "무료가능 회차", "무료회차")),
                shorts_consent=_bool_val(_col_idx_any(row, IDX_SHORTS) or _col_any(row, "숏폼제작/배포 동의", "숏폼동의")),
                events_info=_col_idx(row, IDX_EVENTS) or _col(row, "기타 이벤트") or None,
                isbn=_col_idx(row, IDX_ISBN_BOOK) or _col(row, "출판도서 ISBN") or None,
                isbn_uci=_col_idx(row, IDX_ISBN_ELEC) or _col_idx(row, IDX_ISBN_AUDIO) or _col(row, "전자도서 ISBN / UCI", "오디오북 ISBN") or None,
                publisher_id=publisher_id or _int_or_none(row.get("출판사ID")),
            )
            first_pub_str = _col_idx(row, IDX_FIRST_PUB) or _col(row, "최초출판일") or ""
            if first_pub_str:
                try:
                    work.first_publish_date = datetime.strptime(str(first_pub_str)[:10].replace(".", "-"), "%Y-%m-%d").date()
                except Exception:
                    pass
            db.add(work)
            await db.flush()

            start_str = _col_idx(row, IDX_START) or _col(row, "계약일자", "계약시작일") or ""
            end_str = _col_idx(row, IDX_END) or _col(row, "계약 종료 일자", "계약종료일") or ""
            base_y = _int_or_none(_col_idx_any(row, IDX_PERIOD) or row.get("기준기간")) or 1
            if start_str:
                try:
                    s = str(start_str)[:10].replace(".", "-")
                    start_date = datetime.strptime(s, "%Y-%m-%d").date()
                except Exception:
                    start_date = datetime.now().date()
            else:
                start_date = datetime.now().date()
            if end_str:
                try:
                    s = str(end_str)[:10].replace(".", "-")
                    end_date = datetime.strptime(s, "%Y-%m-%d").date()
                except Exception:
                    from dateutil.relativedelta import relativedelta
                    end_date = start_date + relativedelta(years=base_y)
            else:
                from dateutil.relativedelta import relativedelta
                end_date = start_date + relativedelta(years=base_y)

            launch_status_val = (_col_idx(row, IDX_LAUNCH_STATUS) or _col(row, "론칭 상태", "")).strip()
            launch_status_map = {"론칭": "launched", "론칭예정": "pending", "미론칭": "not_launched"}
            try:
                launch_status = LaunchStatus(launch_status_map.get(launch_status_val, "not_launched"))
            except ValueError:
                launch_status = LaunchStatus.NOT_LAUNCHED

            launch_date = None
            launch_str = _col_idx(row, IDX_LAUNCH_DATE) or _col(row, "론칭일자") or ""
            if launch_str:
                try:
                    launch_date = datetime.strptime(str(launch_str)[:10], "%Y-%m-%d").date()
                except Exception:
                    try:
                        launch_date = datetime.strptime(str(launch_str)[:10].replace(".", "-"), "%Y-%m-%d").date()
                    except Exception:
                        pass

            contract = Contract(
                work_id=work.id,
                start_date=start_date,
                end_date=end_date,
                base_years=base_y,
                status=ContractStatus.ACTIVE,
                platform_info=_col_idx(row, IDX_PLATFORM) or _col(row, "플랫폼") or None,
                launch_status=launch_status,
                launch_date=launch_date,
                mg=_col_idx(row, IDX_MG) or _col(row, "MG") or None,
                rs_percent=_col_idx(row, IDX_RS) or _col(row, "RS(%)") or None,
                export_percent=_col_idx(row, IDX_EXPORT) or _col(row, "수출(%)") or None,
                secondary_rights_percent=_col_idx(row, IDX_SECONDARY) or _col(row, "2차판권(%)") or None,
                other_percent=_col_idx(row, IDX_OTHER) or _col(row, "기타 배분") or None,
            )
            db.add(contract)

            # 작가 연결 (글작가, 그림작가, 기타 / 저자명)
            writer_name = _col_idx(row, IDX_WRITER) or _col(row, "글작가명")
            author_name = _col_idx(row, IDX_AUTHOR_NAME) or _col(row, "저자명(한글)") or writer_name
            if author_name:
                author_res = await db.execute(
                    select(Author).where(Author.name == author_name.strip()).limit(1)
                )
                author = author_res.scalar_one_or_none()
                if not author:
                    author = Author(
                        name=author_name.strip(),
                        bio=_col_idx(row, IDX_AUTHOR_BIO) or _col(row, "저자소개(한글)") or None,
                    )
                    db.add(author)
                    await db.flush()
                work_author = WorkAuthor(
                    work_id=work.id,
                    author_id=author.id,
                    role=AuthorRole.WRITER,
                )
                db.add(work_author)
            illust_name = _col_idx(row, IDX_ILLUST) or _col(row, "그림작가명")
            if illust_name:
                author_res = await db.execute(
                    select(Author).where(Author.name == illust_name.strip()).limit(1)
                )
                author = author_res.scalar_one_or_none()
                if not author:
                    author = Author(name=illust_name.strip())
                    db.add(author)
                    await db.flush()
                work_author = WorkAuthor(
                    work_id=work.id,
                    author_id=author.id,
                    role=AuthorRole.ILLUSTRATOR,
                )
                db.add(work_author)

            created += 1
        except Exception as e:
            errors.append(f"행 {idx + 2}: {str(e)}")

    return {"created_count": created, "error_count": len(errors), "errors": errors[:20]}


@router.get("/works/{work_id}", response_model=dict)
async def get_work(
    work_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_admin_user),
):
    result = await db.execute(
        select(Work)
        .where(Work.id == work_id)
        .options(
            selectinload(Work.publisher),
            selectinload(Work.contract),
            selectinload(Work.work_authors).selectinload(WorkAuthor.author),
        )
    )
    w = result.scalar_one_or_none()
    if not w:
        raise HTTPException(status_code=404, detail="작품을 찾을 수 없습니다.")

    pub = None
    if w.publisher:
        pub = PublisherResponse.model_validate(w.publisher)
    c = None
    if w.contract:
        c = ContractResponse.model_validate(w.contract)
    authors = []
    for wa in w.work_authors:
        authors.append({
            "id": wa.id,
            "author_id": wa.author_id,
            "author_name": wa.author.name if wa.author else None,
            "role": wa.role.value,
        })

    return {
        "id": w.id,
        "title_ko": w.title_ko,
        "format": w.format.value,
        "country": w.country,
        "languages": w.languages,
        "genre": w.genre,
        "category": w.category,
        "is_adult": w.is_adult,
        "publication_type": w.publication_type.value if w.publication_type else None,
        "total_volumes": w.total_volumes,
        "total_episodes": w.total_episodes,
        "subtitle": w.subtitle,
        "logline": w.logline,
        "description": w.description,
        "keywords": w.keywords,
        "first_publish_date": w.first_publish_date.isoformat() if w.first_publish_date else None,
        "isbn": w.isbn,
        "isbn_uci": w.isbn_uci,
        "free_episodes": w.free_episodes,
        "shorts_consent": w.shorts_consent,
        "events_info": w.events_info,
        "original_publisher_match": w.original_publisher_match,
        "publisher_id": w.publisher_id,
        "publisher": pub.model_dump() if pub else None,
        "contract": c.model_dump() if c else None,
        "work_authors": authors,
        "created_at": w.created_at.isoformat() if w.created_at else None,
        "updated_at": w.updated_at.isoformat() if w.updated_at else None,
    }


@router.put("/works/{work_id}", response_model=dict)
async def update_work(
    work_id: int,
    body: WorkUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_admin_user),
):
    result = await db.execute(
        select(Work).where(Work.id == work_id).options(selectinload(Work.contract))
    )
    w = result.scalar_one_or_none()
    if not w:
        raise HTTPException(status_code=404, detail="작품을 찾을 수 없습니다.")

    data = body.model_dump(exclude_unset=True)
    work_authors_data = data.pop("work_authors", None)
    if "format" in data and data["format"] is not None:
        data["format"] = WorkFormat(data["format"])
    if "publication_type" in data:
        data["publication_type"] = PublicationType(data["publication_type"]) if data.get("publication_type") else None
    for k, v in data.items():
        setattr(w, k, v)
    await db.flush()

    if work_authors_data is not None:
        await db.execute(delete(WorkAuthor).where(WorkAuthor.work_id == work_id))
        for wa in work_authors_data:
            r = await db.execute(select(Author).where(Author.id == wa["author_id"]))
            if not r.scalar_one_or_none():
                raise HTTPException(status_code=400, detail=f"작가 ID {wa['author_id']}를 찾을 수 없습니다.")
            work_author = WorkAuthor(
                work_id=work_id,
                author_id=wa["author_id"],
                role=AuthorRole(wa["role"]),
            )
            db.add(work_author)
        await db.flush()

    await db.refresh(w)
    return {"id": w.id, "message": "수정되었습니다."}


@router.delete("/works/{work_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_work(
    work_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_admin_user),
):
    """작품 삭제. 연관 계약(contract), work_authors는 CASCADE로 함께 삭제됩니다."""
    result = await db.execute(select(Work).where(Work.id == work_id))
    w = result.scalar_one_or_none()
    if not w:
        raise HTTPException(status_code=404, detail="작품을 찾을 수 없습니다.")
    await db.delete(w)


# === 계약 알림 (테이블: contract_notification_prefs, contract_email_templates, contract_notification_logs) ===
# - contract_notification_prefs: 작품별 30일/90일 알림 여부, 수신 이메일 (계약탭 > 계약현황 > 계약 목록)
# - contract_email_templates: 90일/30일 알림 메일 제목·본문 템플릿 (계약탭 > 알림 > 이메일 템플릿 설정)
# - contract_notification_logs: 알림 발송 이력 (계약탭 > 알림 > 알림 발송 이력)


@router.get("/notification-prefs", response_model=List[ContractNotificationPrefResponse])
async def list_notification_prefs(
    work_ids: Optional[str] = Query(None, description="쉼표 구분 work_id 목록"),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_admin_user),
):
    """작품별 계약 알림 설정 일괄 조회 (work_ids 생략 시 전체)"""
    q = select(ContractNotificationPref)
    if work_ids:
        try:
            ids = [int(x.strip()) for x in work_ids.split(",") if x.strip()]
        except ValueError:
            raise HTTPException(status_code=400, detail="work_ids must be comma-separated integers")
        if ids:
            q = q.where(ContractNotificationPref.work_id.in_(ids))
    result = await db.execute(q)
    prefs = result.scalars().all()
    return [
        ContractNotificationPrefResponse(
            work_id=p.work_id,
            notify_30=p.notify_30,
            notify_90=p.notify_90,
            email=p.email,
            updated_at=p.updated_at if p.updated_at is not None else datetime.utcnow(),
        )
        for p in prefs
    ]


@router.get("/works/{work_id}/notification-pref", response_model=ContractNotificationPrefResponse)
async def get_notification_pref(
    work_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_admin_user),
):
    """작품별 계약 알림 설정 조회 (없으면 기본값 반환)"""
    w = (await db.execute(select(Work).where(Work.id == work_id))).scalar_one_or_none()
    if not w:
        raise HTTPException(status_code=404, detail="작품을 찾을 수 없습니다.")
    result = await db.execute(
        select(ContractNotificationPref).where(ContractNotificationPref.work_id == work_id)
    )
    pref = result.scalar_one_or_none()
    if pref:
        return ContractNotificationPrefResponse(
            work_id=pref.work_id,
            notify_30=pref.notify_30,
            notify_90=pref.notify_90,
            email=pref.email,
            updated_at=pref.updated_at if pref.updated_at is not None else datetime.utcnow(),
        )
    return ContractNotificationPrefResponse(
        work_id=work_id,
        notify_30=False,
        notify_90=False,
        email=None,
        updated_at=datetime.utcnow(),
    )


@router.put("/works/{work_id}/notification-pref", response_model=ContractNotificationPrefResponse)
async def update_notification_pref(
    work_id: int,
    body: ContractNotificationPrefUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_admin_user),
):
    """작품별 계약 알림 설정 저장"""
    w = (await db.execute(select(Work).where(Work.id == work_id))).scalar_one_or_none()
    if not w:
        raise HTTPException(status_code=404, detail="작품을 찾을 수 없습니다.")
    result = await db.execute(
        select(ContractNotificationPref).where(ContractNotificationPref.work_id == work_id)
    )
    pref = result.scalar_one_or_none()
    data = body.model_dump(exclude_unset=True)
    if pref:
        for k, v in data.items():
            setattr(pref, k, v)
        await db.flush()
        await db.refresh(pref)
        return ContractNotificationPrefResponse(
            work_id=pref.work_id,
            notify_30=pref.notify_30,
            notify_90=pref.notify_90,
            email=pref.email,
            updated_at=pref.updated_at if pref.updated_at is not None else datetime.utcnow(),
        )
    pref = ContractNotificationPref(
        work_id=work_id,
        notify_30=data.get("notify_30", False),
        notify_90=data.get("notify_90", False),
        email=data.get("email"),
    )
    db.add(pref)
    await db.flush()
    await db.refresh(pref)
    return ContractNotificationPrefResponse(
        work_id=pref.work_id,
        notify_30=pref.notify_30,
        notify_90=pref.notify_90,
        email=pref.email,
        updated_at=pref.updated_at if pref.updated_at is not None else datetime.utcnow(),
    )


@router.get("/notification-templates", response_model=dict)
async def get_notification_templates(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_admin_user),
):
    """90일/30일 알림 이메일 템플릿 조회 (단일 행: template_90_*, template_30_*)"""
    default_90 = {
        "subject": "[계약 상기] {contract_title} 계약 종료 안내",
        "body": "안녕하세요,\n{contract_title} 계약이 90일 후 종료될 예정입니다.\n\n계약 정보:\n- 계약명: {contract_title}\n- 종료일: {contract_exp_date}\n- 남은 기간: 약 90일\n\n계약 연장 또는 변경이 필요하신 경우, 미리 연락 주시기 바랍니다.\n감사합니다.",
    }
    default_30 = {
        "subject": "[긴급] {contract_title} 계약 종료 30일 전 알림",
        "body": "안녕하세요,\n{contract_title} 계약이 30일 후 종료될 예정입니다.\n\n계약 정보:\n- 계약명: {contract_title}\n- 종료일: {contract_exp_date}\n- 남은 기간: 약 30일\n\n긴급한 사항이므로 빠른 조치를 부탁드립니다.\n감사합니다.",
    }
    result = await db.execute(select(ContractEmailTemplate).limit(1))
    row = result.scalar_one_or_none()
    return {
        "template90": {
            "subject": row.template_90_subject if row and row.template_90_subject else default_90["subject"],
            "body": row.template_90_body if row and row.template_90_body else default_90["body"],
            "updated_at": row.updated_at.isoformat() if row and row.updated_at else None,
        },
        "template30": {
            "subject": row.template_30_subject if row and row.template_30_subject else default_30["subject"],
            "body": row.template_30_body if row and row.template_30_body else default_30["body"],
            "updated_at": row.updated_at.isoformat() if row and row.updated_at else None,
        },
    }


@router.put("/notification-templates/{template_type}", response_model=dict)
async def update_notification_template(
    template_type: str,
    body: ContractEmailTemplateUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_admin_user),
):
    """90 또는 30 알림 템플릿 저장 (단일 행의 template_90_* 또는 template_30_* 업데이트)"""
    if template_type not in ("90", "30"):
        raise HTTPException(status_code=400, detail="template_type는 '90' 또는 '30'이어야 합니다.")
    result = await db.execute(select(ContractEmailTemplate).limit(1))
    row = result.scalar_one_or_none()
    data = body.model_dump(exclude_unset=True)
    if not row:
        row = ContractEmailTemplate(
            template_90_subject="",
            template_90_body="",
            template_30_subject="",
            template_30_body="",
        )
        db.add(row)
        await db.flush()
    if template_type == "90":
        if "subject" in data:
            row.template_90_subject = data["subject"] or ""
        if "body" in data:
            row.template_90_body = data["body"] or ""
        await db.flush()
        await db.refresh(row)
        return {
            "template_type": "90",
            "subject": row.template_90_subject,
            "body": row.template_90_body,
            "updated_at": row.updated_at.isoformat() if row.updated_at else None,
        }
    else:
        if "subject" in data:
            row.template_30_subject = data["subject"] or ""
        if "body" in data:
            row.template_30_body = data["body"] or ""
        await db.flush()
        await db.refresh(row)
        return {
            "template_type": "30",
            "subject": row.template_30_subject,
            "body": row.template_30_body,
            "updated_at": row.updated_at.isoformat() if row.updated_at else None,
        }


class NotificationLogListResponse(BaseModel):
    items: List[ContractNotificationLogResponse]
    total: int


@router.get("/notification-logs", response_model=NotificationLogListResponse)
async def list_notification_logs(
    work_id: Optional[int] = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_admin_user),
):
    """계약 알림 발송 이력 목록"""
    q = select(ContractNotificationLog).order_by(ContractNotificationLog.sent_at.desc())
    if work_id is not None:
        q = q.where(ContractNotificationLog.work_id == work_id)
    count_q = select(func.count()).select_from(ContractNotificationLog)
    if work_id is not None:
        count_q = count_q.where(ContractNotificationLog.work_id == work_id)
    total_r = await db.execute(count_q)
    total = total_r.scalar() or 0
    q = q.offset((page - 1) * page_size).limit(page_size)
    result = await db.execute(q)
    logs = result.scalars().all()
    work_ids = list({log.work_id for log in logs})
    work_titles = {}
    if work_ids:
        w_result = await db.execute(select(Work.id, Work.title_ko).where(Work.id.in_(work_ids)))
        for row in w_result:
            work_titles[row[0]] = row[1]
    items = [
        ContractNotificationLogResponse(
            id=log.id,
            work_id=log.work_id,
            work_title=work_titles.get(log.work_id),
            template_type=log.template_type,
            recipient_email=log.recipient_email,
            sent_at=log.sent_at,
            status="sent",
        )
        for log in logs
    ]
    return NotificationLogListResponse(items=items, total=total)


@router.put("/works/{work_id}/contract", response_model=dict)
async def update_contract(
    work_id: int,
    body: ContractUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_admin_user),
):
    result = await db.execute(
        select(Contract).where(Contract.work_id == work_id)
    )
    c = result.scalar_one_or_none()
    if not c:
        raise HTTPException(status_code=404, detail="계약을 찾을 수 없습니다.")

    data = body.model_dump(exclude_unset=True)
    if "base_years" in data or "extension_years" in data or "start_date" in data:
        start = data.get("start_date") or c.start_date
        base_y = data.get("base_years") if "base_years" in data else c.base_years
        ext_y = data.get("extension_years") if "extension_years" in data else c.extension_years
        if base_y is not None:
            try:
                from dateutil.relativedelta import relativedelta
                end = start + relativedelta(years=base_y or 0) + relativedelta(years=ext_y or 0)
                data["end_date"] = end
            except Exception:
                pass
    for k, v in data.items():
        setattr(c, k, v)
    await db.flush()
    await db.refresh(c)
    return {"message": "계약이 수정되었습니다."}
