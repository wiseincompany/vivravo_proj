# Vivravo

Smart Service Platform for Web Novels & Audiobooks

## 프로젝트 구조

```
/
├── backend/            # FastAPI (Python)
│   └── app/
│       ├── api/        # API 라우터
│       ├── models/     # SQLAlchemy 모델
│       ├── schemas/    # Pydantic 스키마
│       ├── services/   # 비즈니스 로직
│       ├── core/       # 설정, 의존성, 보안
│       └── tests/      # 테스트 코드
├── frontend/           # React + Vite + TailwindCSS
│   └── src/
│       ├── components/ # 재사용 가능한 컴포넌트
│       ├── pages/      # 페이지 컴포넌트
│       ├── hooks/      # 커스텀 훅
│       ├── services/   # API 호출 로직
│       ├── assets/     # 이미지, 폰트 등
│       └── styles/     # 전역 스타일
├── infra/              # Docker, Nginx 설정
│   └── nginx/
│       ├── nginx.conf
│       └── conf.d/
├── doc/                # 프로젝트 문서
├── .cursorrules        # 프로젝트 헌법
├── docker-compose.yml  # 로컬 개발 오케스트레이션
└── README.md
```

## 기술 스택

- **Frontend:** React (Vite), TypeScript, TailwindCSS, Lucide React, Shadcn/UI
- **Backend:** FastAPI (Python 3.11+), SQLAlchemy (Async), Pydantic v2
- **Database:** PostgreSQL (Primary), Redis (Caching/Sessions)
- **AI:** AWS Bedrock (Boto3) for Video Generation & Text Summarization
- **Infrastructure:** Docker Compose (Local), AWS ECS Fargate (Production)

## 시작하기

### 사전 요구사항

- Docker & Docker Compose
- Node.js 18+ (프론트엔드 개발시)
- Python 3.11+ (백엔드 개발시)

### 로컬 개발 환경 실행

```bash
# 모든 서비스 시작
docker-compose up -d

# 서비스 상태 확인
docker-compose ps

# 로그 확인
docker-compose logs -f
```

### 개별 서비스 개발

#### Backend
```bash
cd backend
# 가상환경 설정 및 의존성 설치 필요
```

#### Frontend
```bash
cd frontend
# npm install 필요
```

## API 엔드포인트

모든 API는 `/api/v1` 접두사를 사용합니다.

## 디자인 시스템

- **Primary Color:** Purple `#7C3AED`
- **Point Color:** Yellow `#FBBF24`

## 라이선스

Private Project
