"""
출판사/CP(Content Provider) 모델
계약 및 작품 관리 시스템용
"""
from datetime import datetime
from sqlalchemy import Boolean, Column, DateTime, Integer, String, Text
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func

from app.core.database import Base


class Publisher(Base):
    """출판사/CP 모델"""
    __tablename__ = "publishers"

    id = Column(Integer, primary_key=True, index=True)
    # 식별 정보
    cp_name = Column(String(200), nullable=False, index=True)  # CP 사명
    imprint = Column(String(200), nullable=True)  # 임프린트
    publisher_name_ko = Column(String(200), nullable=True)  # 출판사명(한글)
    publisher_name_en = Column(String(200), nullable=True)  # 출판사명(영어)
    business_number = Column(String(20), nullable=True, index=True)  # 사업자등록번호
    # 정산/담당자
    settlement_publisher_name = Column(String(200), nullable=True)  # 정산 출판사명
    invoice_email = Column(String(255), nullable=True)  # 계산서 발행 이메일
    bank_name = Column(String(100), nullable=True)  # 은행명
    bank_account = Column(String(50), nullable=True)  # 계좌번호
    settlement_contact_name = Column(String(100), nullable=True)  # 정산 담당자 성명
    settlement_contact_phone = Column(String(30), nullable=True)  # 정산 담당자 전화
    settlement_contact_email = Column(String(255), nullable=True)  # 정산 담당자 이메일
    contract_contact_name = Column(String(100), nullable=True)  # 계약 담당자 성명
    contract_contact_phone = Column(String(30), nullable=True)  # 계약 담당자 전화
    contract_contact_email = Column(String(255), nullable=True)  # 계약 담당자 이메일
    is_active = Column(Boolean, default=True, nullable=False)  # 활성 여부
    created_at = Column(DateTime, server_default=func.now(), nullable=False)
    updated_at = Column(DateTime, server_default=func.now(), onupdate=func.now(), nullable=False)

    works = relationship("Work", back_populates="publisher")

    def __repr__(self):
        return f"<Publisher(id={self.id}, cp_name={self.cp_name})>"
