"""마스터 관리 API - 장르(카테고리), 언어, 변경이력"""
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from pydantic import BaseModel, Field

from app.core.database import get_db
from app.core.dependencies import get_current_admin_user
from app.models.user import User
from app.models.content import Category
from app.models.master import Language, MasterChangeLog

router = APIRouter()

DEFAULT_PAGE_SIZE = 10
MAX_PAGE_SIZE = 100


class CategoryResponse(BaseModel):
    id: int
    name: str
    parent_id: Optional[int] = None
    parent_name: Optional[str] = None
    sort_order: int
    children_count: int = 0

    class Config:
        from_attributes = True


class CategoryListResponse(BaseModel):
    items: List[CategoryResponse]
    total: int


class CategoryCreate(BaseModel):
    name: str = Field(..., min_length=1, max_length=100)
    parent_id: Optional[int] = None
    sort_order: int = 0


class CategoryUpdate(BaseModel):
    name: Optional[str] = Field(None, min_length=1, max_length=100)
    parent_id: Optional[int] = None
    sort_order: Optional[int] = None


@router.get("/categories", response_model=CategoryListResponse)
async def list_categories(
    page: int = Query(1, ge=1, description="페이지 번호"),
    page_size: int = Query(DEFAULT_PAGE_SIZE, ge=1, le=MAX_PAGE_SIZE, description="페이지당 개수"),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_admin_user),
):
    """카테고리 목록 (대분류·중분류 통합, 페이지네이션)"""
    result = await db.execute(
        select(Category)
        .order_by(Category.parent_id.asc().nulls_first(), Category.sort_order.asc(), Category.id.asc())
    )
    rows = result.scalars().all()

    parent_map = {c.id: c.name for c in rows}
    children_count = {}
    for c in rows:
        if c.parent_id is not None:
            children_count[c.parent_id] = children_count.get(c.parent_id, 0) + 1

    out = []
    for c in rows:
        out.append(CategoryResponse(
            id=c.id,
            name=c.name,
            parent_id=c.parent_id,
            parent_name=parent_map.get(c.parent_id) if c.parent_id else None,
            sort_order=c.sort_order,
            children_count=children_count.get(c.id, 0),
        ))

    total = len(out)
    start = (page - 1) * page_size
    end = start + page_size
    items = out[start:end]
    return CategoryListResponse(items=items, total=total)


@router.get("/categories/parents", response_model=List[CategoryResponse])
async def list_parent_categories(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_admin_user),
):
    """대분류만 조회"""
    result = await db.execute(
        select(Category)
        .where(Category.parent_id.is_(None))
        .order_by(Category.sort_order.asc(), Category.id.asc())
    )
    rows = result.scalars().all()
    return [
        CategoryResponse(
            id=c.id,
            name=c.name,
            parent_id=None,
            parent_name=None,
            sort_order=c.sort_order,
            children_count=0,
        )
        for c in rows
    ]


@router.post("/categories", response_model=CategoryResponse, status_code=status.HTTP_201_CREATED)
async def create_category(
    body: CategoryCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_admin_user),
):
    """카테고리(장르) 추가"""
    if body.parent_id is not None:
        r = await db.execute(select(Category).where(Category.id == body.parent_id))
        if not r.scalar_one_or_none():
            raise HTTPException(status_code=400, detail="존재하지 않는 대분류입니다.")
    cat = Category(
        name=body.name.strip(),
        parent_id=body.parent_id,
        sort_order=body.sort_order,
    )
    db.add(cat)
    await db.flush()
    await db.refresh(cat)
    log = MasterChangeLog(
        entity_type="category",
        entity_id=cat.id,
        action="create",
        new_value=cat.name,
        changed_by=current_user.id,
    )
    db.add(log)
    return CategoryResponse(
        id=cat.id,
        name=cat.name,
        parent_id=cat.parent_id,
        parent_name=None,
        sort_order=cat.sort_order,
        children_count=0,
    )


@router.put("/categories/{category_id}", response_model=CategoryResponse)
async def update_category(
    category_id: int,
    body: CategoryUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_admin_user),
):
    """카테고리(장르) 수정"""
    result = await db.execute(select(Category).where(Category.id == category_id))
    cat = result.scalar_one_or_none()
    if not cat:
        raise HTTPException(status_code=404, detail="카테고리를 찾을 수 없습니다.")
    data = body.model_dump(exclude_unset=True)
    if "name" in data and data["name"] is not None:
        old_name = cat.name
        cat.name = data["name"].strip()
        db.add(MasterChangeLog(entity_type="category", entity_id=cat.id, action="update", field_name="name", old_value=old_name, new_value=cat.name, changed_by=current_user.id))
    if "parent_id" in data:
        pid = data["parent_id"]
        old_pid = cat.parent_id
        if pid is None:
            cat.parent_id = None
        else:
            if pid == category_id:
                raise HTTPException(status_code=400, detail="자기 자신을 상위로 지정할 수 없습니다.")
            r = await db.execute(select(Category).where(Category.id == pid))
            if not r.scalar_one_or_none():
                raise HTTPException(status_code=400, detail="존재하지 않는 대분류입니다.")
            cat.parent_id = pid
        db.add(MasterChangeLog(entity_type="category", entity_id=cat.id, action="update", field_name="parent_id", old_value=str(old_pid) if old_pid else None, new_value=str(pid) if pid else None, changed_by=current_user.id))
    if "sort_order" in data and data["sort_order"] is not None:
        old_so = cat.sort_order
        cat.sort_order = data["sort_order"]
        db.add(MasterChangeLog(entity_type="category", entity_id=cat.id, action="update", field_name="sort_order", old_value=str(old_so), new_value=str(cat.sort_order), changed_by=current_user.id))
    await db.flush()
    await db.refresh(cat)
    parent_map = {}
    if cat.parent_id:
        r2 = await db.execute(select(Category).where(Category.id == cat.parent_id))
        p = r2.scalar_one_or_none()
        if p:
            parent_map[cat.parent_id] = p.name
    return CategoryResponse(
        id=cat.id,
        name=cat.name,
        parent_id=cat.parent_id,
        parent_name=parent_map.get(cat.parent_id) if cat.parent_id else None,
        sort_order=cat.sort_order,
        children_count=0,
    )


@router.delete("/categories/{category_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_category(
    category_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_admin_user),
):
    """카테고리(장르) 삭제"""
    result = await db.execute(select(Category).where(Category.id == category_id))
    cat = result.scalar_one_or_none()
    if not cat:
        raise HTTPException(status_code=404, detail="카테고리를 찾을 수 없습니다.")
    deleted_name = cat.name
    await db.delete(cat)
    db.add(MasterChangeLog(entity_type="category", entity_id=category_id, action="delete", old_value=deleted_name, changed_by=current_user.id))


# === 언어 ===


class LanguageResponse(BaseModel):
    id: int
    code: str
    name: str
    sort_order: int

    class Config:
        from_attributes = True


class LanguageCreate(BaseModel):
    code: str = Field(..., min_length=1, max_length=20)
    name: str = Field(..., min_length=1, max_length=100)
    sort_order: int = 0


class LanguageUpdate(BaseModel):
    code: Optional[str] = Field(None, min_length=1, max_length=20)
    name: Optional[str] = Field(None, min_length=1, max_length=100)
    sort_order: Optional[int] = None


@router.get("/languages", response_model=List[LanguageResponse])
async def list_languages(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_admin_user),
):
    """언어 목록 (languages 테이블에서 조회)"""
    try:
        result = await db.execute(
            select(Language).order_by(Language.sort_order.asc(), Language.id.asc())
        )
        rows = result.scalars().all()
        return [LanguageResponse(id=r.id, code=r.code, name=r.name, sort_order=r.sort_order) for r in rows]
    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=f"언어 목록 조회 실패: {e!s}. languages 테이블이 있는지 확인하고, 마이그레이션(alembic upgrade head)을 실행했는지 확인하세요.",
        ) from e


@router.post("/languages", response_model=LanguageResponse, status_code=status.HTTP_201_CREATED)
async def create_language(
    body: LanguageCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_admin_user),
):
    """언어 추가"""
    r = await db.execute(select(Language).where(Language.code == body.code))
    if r.scalar_one_or_none():
        raise HTTPException(status_code=400, detail="이미 존재하는 언어 코드입니다.")
    lang = Language(code=body.code.strip(), name=body.name.strip(), sort_order=body.sort_order)
    db.add(lang)
    await db.flush()
    await db.refresh(lang)
    db.add(MasterChangeLog(entity_type="language", entity_id=lang.id, action="create", new_value=lang.name, changed_by=current_user.id))
    return LanguageResponse(id=lang.id, code=lang.code, name=lang.name, sort_order=lang.sort_order)


@router.put("/languages/{language_id}", response_model=LanguageResponse)
async def update_language(
    language_id: int,
    body: LanguageUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_admin_user),
):
    """언어 수정"""
    result = await db.execute(select(Language).where(Language.id == language_id))
    lang = result.scalar_one_or_none()
    if not lang:
        raise HTTPException(status_code=404, detail="언어를 찾을 수 없습니다.")
    data = body.model_dump(exclude_unset=True)
    if "code" in data and data["code"] is not None:
        old_v = lang.code
        lang.code = data["code"].strip()
        db.add(MasterChangeLog(entity_type="language", entity_id=lang.id, action="update", field_name="code", old_value=old_v, new_value=lang.code, changed_by=current_user.id))
    if "name" in data and data["name"] is not None:
        old_v = lang.name
        lang.name = data["name"].strip()
        db.add(MasterChangeLog(entity_type="language", entity_id=lang.id, action="update", field_name="name", old_value=old_v, new_value=lang.name, changed_by=current_user.id))
    if "sort_order" in data and data["sort_order"] is not None:
        old_v = lang.sort_order
        lang.sort_order = data["sort_order"]
        db.add(MasterChangeLog(entity_type="language", entity_id=lang.id, action="update", field_name="sort_order", old_value=str(old_v), new_value=str(lang.sort_order), changed_by=current_user.id))
    await db.flush()
    await db.refresh(lang)
    return LanguageResponse(id=lang.id, code=lang.code, name=lang.name, sort_order=lang.sort_order)


@router.delete("/languages/{language_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_language(
    language_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_admin_user),
):
    """언어 삭제"""
    result = await db.execute(select(Language).where(Language.id == language_id))
    lang = result.scalar_one_or_none()
    if not lang:
        raise HTTPException(status_code=404, detail="언어를 찾을 수 없습니다.")
    deleted_name = lang.name
    await db.delete(lang)
    db.add(MasterChangeLog(entity_type="language", entity_id=language_id, action="delete", old_value=deleted_name, changed_by=current_user.id))


# === 변경이력 ===


class ChangeLogResponse(BaseModel):
    id: int
    entity_type: str
    entity_id: Optional[int] = None
    action: str
    field_name: Optional[str] = None
    old_value: Optional[str] = None
    new_value: Optional[str] = None
    created_at: str

    class Config:
        from_attributes = True


class ChangeLogListResponse(BaseModel):
    items: List[ChangeLogResponse]
    total: int


@router.get("/change-logs", response_model=ChangeLogListResponse)
async def list_change_logs(
    entity_type: Optional[str] = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(10, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_admin_user),
):
    """마스터 변경이력 목록"""
    from sqlalchemy import func
    q = select(MasterChangeLog).order_by(MasterChangeLog.created_at.desc())
    count_q = select(func.count()).select_from(MasterChangeLog)
    if entity_type:
        q = q.where(MasterChangeLog.entity_type == entity_type)
        count_q = count_q.where(MasterChangeLog.entity_type == entity_type)
    total_r = await db.execute(count_q)
    total = total_r.scalar() or 0
    q = q.offset((page - 1) * page_size).limit(page_size)
    result = await db.execute(q)
    logs = result.scalars().all()
    items = [
        ChangeLogResponse(
            id=log.id,
            entity_type=log.entity_type,
            entity_id=log.entity_id,
            action=log.action,
            field_name=log.field_name,
            old_value=log.old_value,
            new_value=log.new_value,
            created_at=log.created_at.isoformat() if log.created_at else "",
        )
        for log in logs
    ]
    return ChangeLogListResponse(items=items, total=total)