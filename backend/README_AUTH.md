# 인증 시스템 가이드

## 구현 완료 사항

### 1. DB 모델 (`models/user.py`)
✅ **User 테이블** - 다음 필드 포함:
- `email`: 이메일 (ID 역할, unique, indexed)
- `password_hash`: bcrypt로 해싱된 비밀번호
- `username`: 사용자 이름
- `role`: 역할 (USER/ADMIN)
- `created_at`: 가입일
- `last_login_at`: 최근 접속일

### 2. 보안 모듈 (`core/security.py`)
✅ **JWT 토큰 관리**:
- `create_access_token()`: Access Token 생성 (30분 유효)
- `create_refresh_token()`: Refresh Token 생성 (7일 유효)
- `decode_token()`: 토큰 검증 및 디코딩
- `verify_password()`: 비밀번호 검증
- `get_password_hash()`: bcrypt 비밀번호 해싱

### 3. 인증 API (`api/v1/endpoints/auth.py`)
✅ **엔드포인트**:
- `POST /api/v1/auth/register`: 회원가입
- `POST /api/v1/auth/login`: 로그인 (USER-REQ-001, ADMIN-REQ-001)
- `POST /api/v1/auth/refresh`: 토큰 갱신
- `POST /api/v1/auth/logout`: 로그아웃
- `GET /api/v1/auth/me`: 현재 사용자 정보

### 4. 의존성 (`core/dependencies.py`)
✅ **인증 의존성**:
- `get_current_user`: 현재 로그인한 사용자 조회
- `get_current_admin_user`: 관리자 권한 확인

### 5. 초기 관리자 생성 (`core/init_admin.py`)
✅ **자동 생성**:
- 서버 시작 시 자동 실행
- 이메일: `admin@vivravo.com`
- 비밀번호: `admin1234`
- 역할: ADMIN

## API 사용 예시

### 1. 회원가입

```bash
curl -X POST "http://localhost:8000/api/v1/auth/register" \
  -H "Content-Type: application/json" \
  -d '{
    "email": "user@example.com",
    "password": "password123",
    "username": "사용자"
  }'
```

**응답:**
```json
{
  "id": 1,
  "email": "user@example.com",
  "username": "사용자",
  "role": "user",
  "is_active": true,
  "created_at": "2024-01-11T12:00:00",
  ...
}
```

### 2. 로그인

```bash
curl -X POST "http://localhost:8000/api/v1/auth/login" \
  -H "Content-Type: application/json" \
  -d '{
    "email": "user@example.com",
    "password": "password123"
  }'
```

**응답:**
```json
{
  "access_token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "refresh_token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "token_type": "bearer"
}
```

### 3. 인증이 필요한 API 호출

```bash
curl -X GET "http://localhost:8000/api/v1/auth/me" \
  -H "Authorization: Bearer {access_token}"
```

**응답:**
```json
{
  "id": 1,
  "email": "user@example.com",
  "username": "사용자",
  "role": "user",
  ...
}
```

### 4. 관리자 로그인

```bash
curl -X POST "http://localhost:8000/api/v1/auth/login" \
  -H "Content-Type: application/json" \
  -d '{
    "email": "admin@vivravo.com",
    "password": "admin1234"
  }'
```

### 5. 토큰 갱신

```bash
curl -X POST "http://localhost:8000/api/v1/auth/refresh" \
  -H "Content-Type: application/json" \
  -d '{
    "refresh_token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
  }'
```

## 보호된 엔드포인트 사용

### 일반 사용자 전용

```python
from app.core.dependencies import get_current_user
from app.models.user import User

@router.get("/my-content")
async def get_my_content(
    current_user: User = Depends(get_current_user)
):
    # current_user는 자동으로 현재 로그인한 사용자
    return {"user_id": current_user.id}
```

### 관리자 전용

```python
from app.core.dependencies import get_current_admin_user
from app.models.user import User

@router.get("/admin/users")
async def get_all_users(
    admin: User = Depends(get_current_admin_user)
):
    # admin은 관리자 권한이 확인된 사용자
    return {"admin_id": admin.id}
```

## 초기 관리자 계정

서버 시작 시 자동으로 생성됩니다:

- **이메일**: `admin@vivravo.com`
- **비밀번호**: `admin1234`
- **역할**: ADMIN

⚠️ **중요**: 프로덕션 환경에서는 반드시 비밀번호를 변경하세요!

## 보안 특징

1. **비밀번호 해싱**: bcrypt 사용 (passlib)
2. **JWT 토큰**: 
   - Access Token: 30분 유효
   - Refresh Token: 7일 유효
3. **토큰 검증**: 모든 보호된 엔드포인트에서 자동 검증
4. **역할 기반 접근 제어**: USER/ADMIN 구분

## 테스트 방법

### 1. 서버 시작

```bash
cd backend
uvicorn app.main:app --reload
```

### 2. Swagger UI에서 테스트

브라우저에서 `http://localhost:8000/docs` 접속하여:
1. `/api/v1/auth/register` - 회원가입 테스트
2. `/api/v1/auth/login` - 로그인 테스트
3. 우측 상단 "Authorize" 버튼 클릭하여 토큰 입력
4. `/api/v1/auth/me` - 현재 사용자 정보 조회 테스트

### 3. curl로 테스트

```bash
# 1. 회원가입
curl -X POST "http://localhost:8000/api/v1/auth/register" \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","password":"test1234","username":"테스트"}'

# 2. 로그인
TOKEN=$(curl -s -X POST "http://localhost:8000/api/v1/auth/login" \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","password":"test1234"}' \
  | jq -r '.access_token')

# 3. 현재 사용자 정보 조회
curl -X GET "http://localhost:8000/api/v1/auth/me" \
  -H "Authorization: Bearer $TOKEN"
```

## 환경 변수

`.env` 파일에 다음 설정이 필요합니다:

```env
JWT_SECRET_KEY=your-secret-key-here
JWT_ALGORITHM=HS256
JWT_ACCESS_TOKEN_EXPIRE_MINUTES=600
JWT_REFRESH_TOKEN_EXPIRE_DAYS=7
```

## 주의사항

1. **프로덕션 환경**: 
   - `JWT_SECRET_KEY`를 강력한 랜덤 문자열로 변경
   - 관리자 비밀번호 즉시 변경
   - HTTPS 사용 필수

2. **토큰 저장**: 
   - 클라이언트에서 Access Token은 메모리 또는 세션 스토리지에 저장
   - Refresh Token은 httpOnly 쿠키에 저장 권장

3. **보안**: 
   - 비밀번호는 최소 8자 이상 권장
   - 정기적인 토큰 갱신
   - 로그아웃 시 클라이언트에서 토큰 삭제
