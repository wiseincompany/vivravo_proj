# 테스트 가이드

## 백엔드 테스트

### 1. Swagger UI 접속
- URL: http://localhost:8000/docs
- FastAPI 자동 생성 문서에서 API 테스트 가능

### 2. 로그인 테스트 (Swagger)
1. `/api/v1/auth/login` 엔드포인트 선택
2. "Try it out" 클릭
3. Request body 입력:
```json
{
  "email": "admin@vivravo.com",
  "password": "admin1234"
}
```
4. "Execute" 클릭
5. Response에서 `access_token`과 `refresh_token` 확인

### 3. 현재 사용자 정보 조회
1. `/api/v1/auth/me` 엔드포인트 선택
2. "Authorize" 버튼 클릭
3. `Bearer {access_token}` 형식으로 토큰 입력
4. "Authorize" 클릭 후 "Try it out" → "Execute"
5. 사용자 정보 확인 (role이 "admin"인지 확인)

## 프론트엔드 테스트

### 1. 일반 로그인 페이지
- URL: http://localhost:3000/login 또는 http://localhost:3000/auth
- 테스트 계정:
  - 이메일: `admin@vivravo.com`
  - 비밀번호: `admin1234`

**테스트 시나리오:**
1. 로그인 페이지 접속
2. 이메일과 비밀번호 입력
3. "로그인" 버튼 클릭
4. 로그인 성공 시 메인 페이지로 리다이렉트
5. GNB 우측 상단 확인:
   - "로그인" 버튼이 사라지고
   - 사용자명(또는 "내 프로필") 표시
   - "관리자" 링크 표시 (관리자인 경우)
   - "로그아웃" 버튼 표시

### 2. 관리자 로그인 페이지
- URL: http://localhost:3000/admin/login
- 테스트 계정: 동일 (admin@vivravo.com / admin1234)

**테스트 시나리오:**
1. 관리자 로그인 페이지 접속
2. 다크 테마 디자인 확인
3. 로그인 성공 시 `/admin` 페이지로 리다이렉트

### 3. GNB (Global Navigation Bar) 테스트

**로그인 전:**
- 우측 상단에 "로그인" 버튼 표시

**로그인 후:**
- 우측 상단에 다음이 표시되어야 함:
  - 사용자명 (또는 "내 프로필") 링크 → `/mypage`로 이동
  - "관리자" 링크 (관리자인 경우) → `/admin`으로 이동
  - "로그아웃" 버튼 → 클릭 시 로그아웃 및 메인 페이지로 이동

### 4. 보호된 라우트 테스트

**마이페이지 (`/mypage`):**
- 로그인하지 않은 상태에서 접근 시 `/login`으로 리다이렉트
- 로그인한 상태에서 접근 시 페이지 표시

**관리자 페이지 (`/admin`):**
- 로그인하지 않은 상태에서 접근 시 `/login`으로 리다이렉트
- 일반 사용자로 로그인한 상태에서 접근 시 "접근 권한이 없습니다" 메시지 표시
- 관리자로 로그인한 상태에서 접근 시 페이지 표시

## 문제 해결

### 백엔드가 실행되지 않는 경우
```bash
cd backend
python -m uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
```

### 프론트엔드가 실행되지 않는 경우
```bash
cd frontend
npm run dev
```

### 데이터베이스 연결 오류
```bash
# Docker 컨테이너 확인
docker-compose ps

# PostgreSQL 컨테이너가 실행 중인지 확인
docker-compose up -d postgres
```

### 로그인은 되지만 GNB가 업데이트되지 않는 경우
1. 브라우저 개발자 도구 콘솔 확인
2. `localStorage`에 `access_token`이 저장되었는지 확인
3. `AuthContext`의 `isAuthenticated` 상태 확인
4. 페이지 새로고침 (F5)

## 체크리스트

- [ ] 백엔드가 http://localhost:8000 에서 실행 중
- [ ] 프론트엔드가 http://localhost:3000 에서 실행 중
- [ ] Swagger UI에서 로그인 API 테스트 성공
- [ ] 일반 로그인 페이지 접속 및 로그인 성공
- [ ] 관리자 로그인 페이지 접속 및 로그인 성공
- [ ] 로그인 후 GNB에 사용자 정보 표시
- [ ] 로그아웃 기능 정상 작동
- [ ] 보호된 라우트 접근 제어 정상 작동
