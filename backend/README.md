# Backend - FastAPI

## 프로젝트 구조

```
backend/
├── app/
│   ├── __init__.py
│   ├── main.py                  # FastAPI 애플리케이션 진입점
│   ├── api/                     # API 라우터
│   │   ├── __init__.py
│   │   └── v1/
│   │       ├── __init__.py      # API 라우터 통합
│   │       └── endpoints/       # 엔드포인트 모듈
│   │           ├── auth.py      # 인증 (로그인, 소셜 로그인)
│   │           ├── users.py     # 사용자 관리
│   │           ├── contents.py  # 콘텐츠 관리
│   │           ├── episodes.py  # 에피소드 관리
│   │           ├── subscriptions.py  # 구독 관리
│   │           ├── ai_jobs.py   # AI 작업 관리
│   │           └── admin.py     # 관리자 기능
│   ├── models/                  # SQLAlchemy 모델
│   │   ├── __init__.py
│   │   ├── user.py              # User 모델 (소셜 로그인, 성인인증)
│   │   ├── content.py           # Content, Episode, Genre, Tag, Author
│   │   ├── subscription.py      # Subscription, SubscriptionPlan
│   │   ├── ai_job.py            # AIJob 모델
│   │   └── admin_log.py         # AdminLog 모델
│   ├── schemas/                 # Pydantic 스키마
│   │   ├── __init__.py
│   │   ├── user.py              # User 관련 스키마
│   │   ├── content.py           # Content, Episode 관련 스키마
│   │   ├── subscription.py      # Subscription 관련 스키마
│   │   ├── ai_job.py            # AIJob 관련 스키마
│   │   └── admin_log.py         # AdminLog 관련 스키마
│   ├── services/                # 비즈니스 로직
│   ├── core/                    # 핵심 설정
│   │   ├── __init__.py
│   │   ├── config.py            # 설정 관리 (Pydantic Settings)
│   │   └── database.py          # 데이터베이스 연결 (Async)
│   └── tests/                   # 테스트 코드
├── alembic/                     # 데이터베이스 마이그레이션
│   ├── versions/                # 마이그레이션 파일
│   ├── env.py                   # Alembic 환경 설정
│   └── script.py.mako           # 마이그레이션 템플릿
├── requirements.txt             # Python 의존성
├── Dockerfile                   # Docker 이미지 빌드
├── alembic.ini                  # Alembic 설정 파일
└── README.md
```

## DB 스키마 개요

### 주요 테이블

1. **users** - 사용자
   - 소셜 로그인 (Naver, Kakao, Google)
   - 성인인증 정보
   - 역할 (USER, ADMIN)

2. **contents** - 콘텐츠 (웹소설/오디오북)
   - 콘텐츠 타입 (WEB_NOVEL, AUDIOBOOK, SHORTS, AUDIO_SUMMARY)
   - 장르, 태그 (다대다 관계)
   - 작가 정보 (User 또는 Author)

3. **episodes** - 에피소드 (회차)
   - Content와 1:N 관계
   - 복합 유니크 제약: (content_id, episode_number)
   - 첫화 무료 로직

4. **subscriptions** - 구독
   - 플랜 타입 (MONTHLY, YEARLY)
   - 자동 갱신
   - 결제 정보 연동

5. **ai_jobs** - AI 작업 추적
   - Text -> Video (Shorts)
   - Audio -> Text Summary
   - 작업 상태 및 진행률 추적

6. **admin_logs** - 관리자 로그
   - 작업 타입별 추적
   - 변경 사항 기록 (Before/After)

### 관계 테이블
- **content_genres** - 콘텐츠-장르 다대다
- **content_tags** - 콘텐츠-태그 다대다

## 환경 설정

- **Python:** 3.11+
- **웹 프레임워크:** FastAPI
- **ORM:** SQLAlchemy (Async)
- **스키마 검증:** Pydantic v2
- **데이터베이스:** PostgreSQL (Async via asyncpg)
- **캐싱:** Redis
- **마이그레이션:** Alembic

## 시작하기

### 1. 가상환경 설정

```bash
python -m venv venv
source venv/bin/activate  # Windows: venv\Scripts\activate
```

### 2. 의존성 설치

```bash
pip install -r requirements.txt
```

### 3. 환경 변수 설정

`.env` 파일을 생성하고 필요한 환경 변수를 설정하세요.
(예시는 `.env.example` 참조)

### 4. 데이터베이스 마이그레이션

```bash
# 초기 마이그레이션 생성
alembic revision --autogenerate -m "Initial migration"

# 마이그레이션 실행
alembic upgrade head
```

### 5. 서버 실행

```bash
# 개발 모드
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000

# 또는 Python 직접 실행
python -m app.main
```

### 6. API 문서 확인

- Swagger UI: http://localhost:8000/docs
- ReDoc: http://localhost:8000/redoc

## Docker 실행

```bash
docker-compose up backend
```

## API 엔드포인트 구조

모든 API는 `/api/v1` 접두사를 사용합니다.

- `/api/v1/auth/*` - 인증 (로그인, 소셜 로그인)
- `/api/v1/users/*` - 사용자 관리
- `/api/v1/contents/*` - 콘텐츠 관리
- `/api/v1/episodes/*` - 에피소드 관리
- `/api/v1/subscriptions/*` - 구독 관리
- `/api/v1/ai-jobs/*` - AI 작업 관리
- `/api/v1/admin/*` - 관리자 기능
