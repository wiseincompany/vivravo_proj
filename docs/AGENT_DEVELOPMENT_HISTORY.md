# 이 에이전트 개발 이력 정리

이 문서는 현재 에이전트 세션에서 구현·수정·복구한 기능을 정리한 것입니다.

---

## 1. 배너 (Banner)

### 1.1 백엔드

| 구분 | 경로/내용 |
|------|-----------|
| 모델 | `backend/app/models/banner.py` — `Banner` (id, title, description, image_url, link, sort_order, is_active, created_at, updated_at) |
| 모델 등록 | `models/__init__.py`, `core/database.py`에 Banner import 추가 |
| 스키마 | `backend/app/schemas/banner.py` — BannerBase, BannerCreate, BannerUpdate, BannerResponse |
| 마이그레이션 | `alembic/versions/add_banners_table.py` — `banners` 테이블 생성 (이미 존재 시 스킵) |
| 공개 API | `endpoints/banners.py` — `GET /api/v1/banners` (활성 배너 목록, 비로그인 허용) |
| 관리자 API | `endpoints/admin_banners.py` — `GET/POST/PUT/DELETE /api/v1/admin/banners` (CRUD) |
| 라우터 | `api/v1/__init__.py` — `/banners`, `/admin/banners` 등록 |

### 1.2 프론트엔드

| 구분 | 경로/내용 |
|------|-----------|
| API | `frontend/src/services/bannerApi.ts` — getBanners(공개), listBanners, createBanner, updateBanner, deleteBanner(관리자) |
| 관리 페이지 | `frontend/src/pages/admin/BannerPage.tsx` — 목록 테이블, 추가/수정 모달, 삭제, 노출 여부 |
| 라우트 | `App.tsx` — `/admin/banners` (ProtectedRoute, requireAdmin) |
| 메뉴 | `AdminLayout.tsx` — 사이드바에 "배너 관리" (feather-image) 추가 |
| 홈 연동 | `Home.tsx` — 배너 데이터: `getBanners()` 우선 사용, 없으면 기존처럼 콘텐츠(오디오북) 기반 폴백, `DualBannerSlider`에 전달 |

---

## 2. 회원가입

| 구분 | 내용 |
|------|------|
| 백엔드 | `auth.py` — 이메일 중복 시 `detail="이미 가입된 이메일입니다."` (한글) |
| 프론트 | `authApi.ts` — register 실패 시 `error.detail \|\| '회원가입에 실패했습니다.'` |

---

## 3. 결제

- 기존 구현 유지 확인: `SubscriptionPage` → `requestPayment()` → PortOne 결제 → 성공 시 `POST /api/v1/payments/verify` (Bearer 토큰) 호출 후 구독 활성화.
- 코드 변경 없음. (환경 변수 설정 후 결제 플로우 테스트 권장.)

---

## 4. 성인인증

### 4.1 백엔드

| 구분 | 내용 |
|------|------|
| API | `users.py` — `POST /api/v1/users/adult-verification` 구현 |
| 동작 | Body: `verification_method: "birth_date"`, 선택 `birth_date` (미입력 시 회원 정보 생년월일 사용). 만 19세 이상이면 `is_adult_verified=True`, `adult_verified_at`, `adult_verification_method` 갱신 후 성공 응답 |
| 스키마 | `schemas/user.py` — AdultVerificationRequest (birth_date optional, verification_method 기본 "birth_date") |
| 기존 | `GET /api/v1/users/me` — 프로필 필드 반환 (이미 구현됨) |

### 4.2 프론트엔드

| 구분 | 내용 |
|------|------|
| API | `userApi.ts` — `requestAdultVerification(body)` |
| 사용자 타입 | `authApi.ts` UserResponse, `AuthContext` User — `is_adult_verified` 필드 추가 |
| 19세 게이트 | `ContentDetail.tsx` — `content.age_rating === '19'` 시: 비로그인 → "로그인 필요" 안내 + 로그인 링크; 로그인·미인증 → "성인 인증 필요" + [성인 인증하기] → 생년월일 입력 모달 → API 호출 후 `refreshUser()` |

---

## 5. 작품 개발 내역 문서

- `docs/WORK_DEVELOPMENT_SUMMARY.md` 작성 — 작품(Work) 및 계약·마스터·콘텐츠 연동 관련, 이전에 이 에이전트에서 복구·구현한 내용 정리 (백엔드 contracts/master, 프론트 WorkRegisterPage, ContractsPage, ContentEditPage, masterApi/contractsApi 등).

---

## 6. 마이페이지

### 6.1 백엔드

| 구분 | 내용 |
|------|------|
| API | `users.py` — `PUT /api/v1/users/me` 구현 (이전 스텁 제거) |
| 동작 | Body: UserUpdate (username, profile_image_url, phone_number, birth_date, gender). 전달된 필드만 갱신 후 갱신된 사용자 정보 반환 |
| 스키마 | `schemas/user.py` — UserUpdate에 birth_date(date), gender 추가, 필드 제약 정리 |

### 6.2 프론트엔드

| 구분 | 내용 |
|------|------|
| API | `userApi.ts` — `getProfile()` (GET /users/me), `updateProfile(body)` (PUT /users/me), ProfileResponse, ProfileUpdateRequest 타입 |
| 페이지 | `MypagePage.tsx` 전면 구현 |
| 구성 | ① **내 정보**: 프로필 요약(이름, 이메일, 연락처·생년월일 있으면 표시, 성인인증/구독 뱃지) + [수정] → 이름·이메일(읽기전용)·휴대폰·생년월일·성별 폼 → 저장 시 updateProfile → refreshUser 후 수정 모드 종료 ② **구독 정보**: getMySubscription, 만료일·구독하기/구독 관리 링크 ③ **성인 인증**: 미인증 시 안내 문구 ④ **결제 내역**: getMyPaymentHistory 최근 10건 ⑤ **로그아웃** 버튼 |
| 데이터 로딩 | 마운트 시 getProfile, getMySubscription, getMyPaymentHistory 병렬 호출; 비로그인 시 `/login` 리다이렉트 |

---

## 7. 파일 변경 목록 (요약)

### 신규 생성

- `backend/app/models/banner.py`
- `backend/app/schemas/banner.py`
- `backend/alembic/versions/add_banners_table.py`
- `backend/app/api/v1/endpoints/banners.py`
- `backend/app/api/v1/endpoints/admin_banners.py`
- `frontend/src/services/bannerApi.ts`
- `frontend/src/pages/admin/BannerPage.tsx`
- `frontend/src/services/userApi.ts` (성인인증·프로필 API 포함)
- `docs/WORK_DEVELOPMENT_SUMMARY.md`
- `docs/AGENT_DEVELOPMENT_HISTORY.md` (본 문서)

### 수정

- `backend/app/models/__init__.py` — Banner export
- `backend/app/core/database.py` — Banner import (init_db)
- `backend/app/schemas/user.py` — AdultVerificationRequest, UserUpdate 수정
- `backend/app/api/v1/__init__.py` — banners, admin_banners 라우터
- `backend/app/api/v1/endpoints/auth.py` — 회원가입 에러 메시지 한글
- `backend/app/api/v1/endpoints/users.py` — GET/PUT /me, POST adult-verification 구현
- `frontend/src/services/authApi.ts` — UserResponse 확장, register 에러 메시지
- `frontend/src/contexts/AuthContext.tsx` — User 타입에 is_adult_verified, has_active_subscription
- `frontend/src/App.tsx` — BannerPage import 및 /admin/banners 라우트
- `frontend/src/components/layout/AdminLayout.tsx` — 배너 관리 메뉴
- `frontend/src/pages/Home.tsx` — 배너: getBanners 우선, 폴백 콘텐츠
- `frontend/src/pages/ContentDetail.tsx` — 19세 이용가 로그인/성인인증 게이트 및 모달
- `frontend/src/pages/MypagePage.tsx` — 전면 구현 (프로필·구독·결제내역·로그아웃·프로필 수정)

---

## 8. 정리

| 영역 | 작업 요약 |
|------|-----------|
| 배너 | 전용 모델·API·관리 화면·홈 연동 (공개 GET + 관리자 CRUD) |
| 회원가입 | 에러 메시지 한글화 |
| 결제 | 기존 연동 유지 확인 |
| 성인인증 | API 구현 + 19세 콘텐츠 접근 시 인증 게이트·모달 |
| 작품 | 개발 내역 문서화 (WORK_DEVELOPMENT_SUMMARY.md) |
| 마이페이지 | 페이지 구현 + 프로필 조회/수정 (GET·PUT /users/me) |

위 내용이 이 에이전트에서 진행한 개발 이력입니다.

---

## 9. 구현 검증 (체크리스트)

| 항목 | 상태 | 비고 |
|------|------|------|
| 배너 모델·스키마·마이그레이션 | ✅ | `banner.py`, `add_banners_table.py`, 테이블 존재 시 스킵 |
| GET /banners, admin CRUD | ✅ | `banners.py`, `admin_banners.py`, 라우터 등록 |
| bannerApi, BannerPage, Home 연동 | ✅ | getBanners 우선·폴백, AdminLayout 메뉴 |
| 회원가입 에러 한글 | ✅ | auth.py, authApi.ts |
| 성인인증 API + 19세 게이트 | ✅ | users.py, userApi, ContentDetail 오버레이·모달 |
| GET/PUT /users/me, 프로필 수정 | ✅ | users.py, userApi getProfile/updateProfile |
| MypagePage 전면 구현 | ✅ | 내 정보·수정 폼, 구독, 결제내역, 로그아웃 |
| AuthContext refreshUser, is_adult_verified | ✅ | ContentDetail·MypagePage에서 사용 |

**검증일**: 문서 대조 및 코드 확인 완료. 미구현 항목 없음.

---

## 10. UI/UX 개선 및 페이지 리디자인 (최근 세션)

이 섹션은 동일 에이전트에서 진행한 UI·헤더·로그인·구독·배너 등 프론트엔드 개선 내역을 정리한 것입니다.

### 10.1 인프라·실행 환경

| 구분 | 내용 |
|------|------|
| 백엔드 실행 | Docker에서 `uvicorn` 실행 파일 PATH 이슈 → `python -m uvicorn`으로 변경 (`docker-compose.yml`, `backend/Dockerfile`) |
| 프록시 | Vite proxy가 Docker에서 백엔드 연결하도록 `VITE_PROXY_TARGET` 사용 (`vite.config.ts`) |
| 시드 스크립트 | `docker-compose.yml`에 `./backend/scripts` 볼륨 마운트 추가 |

### 10.2 홈·오디오북·웹소설

| 구분 | 내용 |
|------|------|
| 정렬 UI | 오디오북/웹소설 탭: 기존 카테고리 제거 → **장르**·**정렬** 드롭다운 (`GenreSortFilter.tsx`) |
| 정렬 영역 디자인 | width 1232, height 60, padding 14px 20px, border-radius 4px, gap 32px |
| 탭 헤더 | 오디오북/웹소설에서 "오디오북", "더보기" 등 제목·더보기 제거 (`ContentSection` `hideHeader`) |
| 그리드·페이지네이션 | 오디오북/웹소설: 5열 3행(15개/페이지), 페이지네이션 추가 (width 293, height 25, gap 30 등) |
| 배너 | 홈 메인 배너: 가로 배치 → **세로 배치**(flex-col), 이미지 비율 세로(2:3) |

### 10.3 콘텐츠 상세 페이지

| 구분 | 내용 |
|------|------|
| 탭 | 리뷰 탭 제거; **목차** ↔ **작품소개** 순서 변경(목차 먼저); 탭 앞 아이콘 제거 |
| 목차 표기 | 탭 라벨을 `목차 (n)` 형식으로 에피소드 개수 표시 |
| 탭 디자인 | width 1232, height 40, gap 21px, border-bottom 1px |
| 상단 헤더 | 2단: 왼쪽 커버 이미지, 오른쪽 정보(콘텐츠 타입 태그, 제목, 좋아요, 작가/성우/출판사, 상태·장르, 구독하기) |
| 연령 배지 | 커버 우측 상단: 19/15/12/전체 표시, size 18×18, opacity 1 |
| 콘텐츠 타입 태그 | pill 형태, 흰 배경; 오디오북 border·글자 #3758F9, 웹소설 #13C296 |
| 구독하기 버튼 | width 292, height 48, padding 12px 40px, border-radius 4px |

### 10.4 헤더(GNB)·푸터

| 구분 | 내용 |
|------|------|
| 탭 상시 노출 | 홈/오디오북/웹소설 탭을 `onTabChange` 없이 항상 표시, `Link`로 `/`, `/?tab=audiobook`, `/?tab=novel` |
| 콘텐츠 타입 강조 | 콘텐츠 상세 진입 시: 오디오북이면 오디오북 탭, 웹소설이면 웹소설 탭 진하게 (`ActiveContentTypeContext` + ContentDetail에서 설정) |
| 푸터 | 콘텐츠 상세, 탐색, 검색, 구독, 마이페이지에 푸터 추가 |
| 검색 영역 | width 312, height 36, justify-content space-between, padding 8px 14px, border-bottom 1px solid #020712 |

### 10.5 로그인 페이지

| 구분 | 내용 |
|------|------|
| SNS 회원가입 | "SNS 계정으로 회원가입" 영역(카카오·구글·네이버) 주석 처리 |
| 로그인/회원가입 선택 | width 314, height 48, padding 4px, border-radius 60px; 선택 배경 #BFDBFE, 비선택 #EFF6FF |
| 관리자 로그인 | 관리자 로그인 링크 주석 처리 |
| 하단 문구 | `ⓒ 2026. (주)비브라보 Co., Ltd. All rights reserved.` 추가 |

### 10.6 구독 페이지

| 구분 | 내용 |
|------|------|
| 디자인 | 제목 "구독 플랜", 부제 "모든 콘텐츠를 무제한으로 즐겨보세요!", 연한 파란 카드(#EFF6FF), 월간 구독, 큰 파란 가격(#2563EB), 파란 구독하기 버튼 |
| 연간 구독 | 연간 구독 노출 제거(월간만 표시) |

### 10.7 수정·추가된 파일 (최근 세션)

| 구분 | 경로 |
|------|------|
| 신규 | `frontend/src/components/content/GenreSortFilter.tsx`, `frontend/src/contexts/ActiveContentTypeContext.tsx` |
| 수정 | `docker-compose.yml`, `backend/Dockerfile`, `frontend/vite.config.ts`, `frontend/src/components/content/ContentSection.tsx`, `frontend/src/components/content/ContentCard.tsx`, `frontend/src/pages/Home.tsx`, `frontend/src/components/content/ContentTabs.tsx`, `frontend/src/components/content/ContentDetailHeader.tsx`, `frontend/src/components/content/DualBannerSlider.tsx`, `frontend/src/components/layout/GNB.tsx`, `frontend/src/App.tsx`, `frontend/src/pages/auth/LoginPage.tsx`, `frontend/src/pages/subscription/SubscriptionPage.tsx`, `frontend/src/pages/ContentDetail.tsx`, `frontend/src/pages/browse/BrowsePage.tsx`, `frontend/src/pages/search/SearchResultPage.tsx` |

---

## 11. 최근 세션 요약

| 영역 | 작업 요약 |
|------|-----------|
| Docker/실행 | uvicorn `python -m` 실행, Vite proxy `VITE_PROXY_TARGET`, scripts 볼륨 |
| 홈·오디오북·웹소설 | 장르/정렬 드롭다운, 5×3 그리드+페이지네이션, 배너 세로 배치, 탭 헤더 정리 |
| 콘텐츠 상세 | 목차/작품소개 순서·목차(n), 탭·헤더·연령배지·타입태그·구독 버튼 디자인 |
| GNB·푸터 | 탭 상시 표시·URL 기반, 콘텐츠 타입별 탭 강조, 푸터 공통, 검색 영역 스타일 |
| 로그인 | SNS·관리자 로그인 주석, 로그인/회원가입 선택 디자인, 저작권 문구 |
| 구독 | 구독 플랜 페이지 리디자인, 연간 구독 미노출 |
