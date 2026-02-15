# Docker 환경 설정 가이드

## 개요

Vivravo 프로젝트는 Docker Compose를 사용하여 로컬 개발 환경과 프로덕션 배포를 지원합니다.

## 아키텍처

- **Backend**: FastAPI (Python 3.11-slim)
- **Frontend**: React + Vite (Node 20, Nginx)
- **Database**: PostgreSQL 15
- **Cache**: Redis 7

## 로컬 개발 환경

### 1. 환경 변수 설정

```bash
# backend/.env 파일 생성 (선택 사항)
# docker-compose.yml의 environment 섹션에서 기본값 사용 가능
```

### 2. 서비스 시작

```bash
# 모든 서비스 시작
docker-compose up -d

# 특정 서비스만 시작
docker-compose up -d postgres redis
docker-compose up -d backend frontend

# 로그 확인
docker-compose logs -f backend
docker-compose logs -f frontend
```

### 3. Hot-reload

- **Backend**: `uvicorn --reload`로 코드 변경 시 자동 재시작
- **Frontend**: Vite Dev Server로 실시간 HMR (Hot Module Replacement)
- 소스 코드는 볼륨 마운트되어 컨테이너 내부에 동기화됩니다.

### 4. 접속 주소

- Backend API: http://localhost:8000
  - Swagger UI: http://localhost:8000/docs
  - ReDoc: http://localhost:8000/redoc
- Frontend: http://localhost:3000
- PostgreSQL: localhost:5432
- Redis: localhost:6379

### 5. 데이터베이스 마이그레이션

```bash
# Backend 컨테이너에 접속
docker-compose exec backend bash

# 마이그레이션 실행
alembic upgrade head

# 또는 외부에서 실행
docker-compose exec backend alembic upgrade head
```

### 6. 서비스 재시작

```bash
# 특정 서비스 재시작
docker-compose restart backend

# 모든 서비스 재시작
docker-compose restart
```

### 7. 서비스 중지 및 제거

```bash
# 서비스 중지 (데이터 유지)
docker-compose stop

# 서비스 중지 및 컨테이너 제거 (데이터 유지)
docker-compose down

# 볼륨까지 제거 (데이터 삭제)
docker-compose down -v
```

## 프로덕션 배포

### 1. 프로덕션 빌드

```bash
# 프로덕션 설정 포함하여 빌드
docker-compose -f docker-compose.yml -f docker-compose.prod.yml build

# 또는 직접 빌드
docker-compose build --target production backend
docker-compose build frontend
```

### 2. 프로덕션 실행

```bash
# 프로덕션 설정으로 실행
docker-compose -f docker-compose.yml -f docker-compose.prod.yml up -d
```

### 3. AWS ECS 배포 준비

프로덕션 Dockerfile은 AWS ECS Fargate 배포에 최적화되어 있습니다:

- Multi-stage build로 이미지 크기 최적화
- 헬스체크 설정 포함
- 최소한의 시스템 의존성
- 보안 강화 (non-root user 권장)

## Docker Compose 파일 구조

### docker-compose.yml (기본 - 개발 모드)
- `development` 타겟 사용
- Hot-reload 활성화
- 볼륨 마운트로 소스 코드 동기화

### docker-compose.prod.yml (프로덕션 오버라이드)
- `production` 타겟 사용
- 볼륨 마운트 제거 (코드 포함)
- Worker 프로세스 사용 (Backend)
- Nginx 서빙 (Frontend)

## 볼륨 관리

### 개발 모드
- `postgres_data`: PostgreSQL 데이터 영구 저장
- `redis_data`: Redis 데이터 영구 저장
- `backend_packages`: Python 패키지 캐시 (성능 향상)
- `frontend_node_modules`: Node 모듈 캐시 (성능 향상)

### 볼륨 확인 및 정리

```bash
# 볼륨 목록 확인
docker volume ls

# 볼륨 상세 정보
docker volume inspect vivravo_proj_postgres_data

# 사용하지 않는 볼륨 제거
docker volume prune
```

## 네트워크

모든 서비스는 `vivravo_network` 브리지 네트워크에 연결되어 있습니다.

- 서비스 간 통신: 서비스 이름으로 접근 (예: `postgres`, `redis`, `backend`)
- 외부 접근: 포트 매핑을 통해 접근

## 트러블슈팅

### 1. 포트 충돌

```bash
# 포트 사용 확인
lsof -i :8000  # macOS/Linux
netstat -ano | findstr :8000  # Windows

# docker-compose.yml에서 포트 변경
ports:
  - "8001:8000"  # 호스트:컨테이너
```

### 2. 컨테이너 재빌드

```bash
# 캐시 없이 재빌드
docker-compose build --no-cache backend

# 특정 서비스만 재빌드
docker-compose up -d --build backend
```

### 3. 로그 확인

```bash
# 실시간 로그
docker-compose logs -f

# 특정 서비스 로그
docker-compose logs -f backend

# 마지막 100줄
docker-compose logs --tail=100 backend
```

### 4. 컨테이너 쉘 접속

```bash
# Backend 컨테이너 접속
docker-compose exec backend bash

# PostgreSQL 접속
docker-compose exec postgres psql -U vivravo_user -d vivravo_db

# Redis CLI 접속
docker-compose exec redis redis-cli
```

### 5. 데이터베이스 백업/복원

```bash
# PostgreSQL 백업
docker-compose exec postgres pg_dump -U vivravo_user vivravo_db > backup.sql

# PostgreSQL 복원
docker-compose exec -T postgres psql -U vivravo_user vivravo_db < backup.sql
```

## 성능 최적화

### 1. 개발 모드
- 볼륨 마운트 사용으로 빠른 파일 동기화
- 의존성 캐싱 (별도 볼륨)
- Hot-reload 활성화

### 2. 프로덕션 모드
- Multi-stage build로 이미지 크기 최소화
- 최소한의 레이어 수
- 정적 파일 캐싱 (Frontend Nginx)

## 보안 고려사항

1. **환경 변수**: 민감한 정보는 `.env` 파일이나 Secret Manager 사용
2. **네트워크**: 필요한 포트만 노출
3. **이미지**: 최신 베이스 이미지 사용 및 정기 업데이트
4. **권한**: 프로덕션에서는 non-root user 사용 권장

## 참고 자료

- [Docker Compose 공식 문서](https://docs.docker.com/compose/)
- [FastAPI 배포 가이드](https://fastapi.tiangolo.com/deployment/)
- [AWS ECS Fargate](https://docs.aws.amazon.com/ecs/latest/developerguide/AWS_Fargate.html)
