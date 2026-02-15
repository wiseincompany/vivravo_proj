"""마스터 데이터: 언어, 변경이력"""
from datetime import datetime
from sqlalchemy import Column, DateTime, Integer, String, Text
from sqlalchemy.sql import func

from app.core.database import Base


class Language(Base):
    """지원 언어"""
    __tablename__ = "languages"

    id = Column(Integer, primary_key=True, index=True)
    code = Column(String(20), unique=True, nullable=False, index=True)  # ko, en, ja
    name = Column(String(100), nullable=False)
    sort_order = Column(Integer, default=0, nullable=False)
    created_at = Column(DateTime, server_default=func.now(), nullable=False)
    updated_at = Column(DateTime, server_default=func.now(), onupdate=func.now(), nullable=False)


class MasterChangeLog(Base):
    """마스터 데이터 변경 이력 (장르/언어 등)"""
    __tablename__ = "master_change_logs"

    id = Column(Integer, primary_key=True, index=True)
    entity_type = Column(String(50), nullable=False, index=True)  # genre, language, category
    entity_id = Column(Integer, nullable=True)
    action = Column(String(20), nullable=False)  # create, update, delete
    field_name = Column(String(100), nullable=True)
    old_value = Column(Text, nullable=True)
    new_value = Column(Text, nullable=True)
    changed_by = Column(Integer, nullable=True)  # user id
    created_at = Column(DateTime, server_default=func.now(), nullable=False)
