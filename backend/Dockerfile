# Multi-stage build for production optimization

# Stage 1: Base stage (공통 설정)
FROM python:3.11-slim as base

WORKDIR /app

# 시스템 의존성 설치
RUN apt-get update && apt-get install -y \
    gcc \
    postgresql-client \
    libpq-dev \
    curl \
    && rm -rf /var/lib/apt/lists/*

# Python 환경 변수
ENV PYTHONUNBUFFERED=1
ENV PYTHONDONTWRITEBYTECODE=1
ENV PATH="/usr/local/bin:$PATH"
ENV PYTHONPATH="/usr/local/lib/python3.11/site-packages:$PYTHONPATH"

# Stage 2: Builder stage (의존성 설치용)
FROM base as builder

# Python 의존성 설치
COPY requirements.txt .
RUN pip install --no-cache-dir --upgrade pip && \
    pip install --no-cache-dir -r requirements.txt

# Stage 3: Development stage (개발 모드 - Hot-reload)
FROM base as development

# 의존성 복사 (빌더 스테이지에서)
COPY --from=builder /usr/local/lib/python3.11/site-packages /usr/local/lib/python3.11/site-packages

# 포트 노출
EXPOSE 8000

# 개발 모드: 소스 코드는 볼륨 마운트
# 실행 명령은 docker-compose.yml에서 지정 (python -m uvicorn으로 실행 파일 PATH 이슈 회피)
CMD ["python", "-m", "uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000", "--reload"]

# Stage 4: Production stage (프로덕션 모드)
FROM base as production

# 의존성 복사 (빌더 스테이지에서)
COPY --from=builder /root/.local /root/.local

# 애플리케이션 코드 복사
COPY ./app /app/app

# 포트 노출
EXPOSE 8000

# 헬스체크
HEALTHCHECK --interval=30s --timeout=10s --start-period=40s --retries=3 \
    CMD curl -f http://localhost:8000/health || exit 1

# 실행 명령 (프로덕션)
CMD ["python", "-m", "uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]
