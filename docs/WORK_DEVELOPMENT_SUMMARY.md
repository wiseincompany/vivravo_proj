# 작품(Work) 관련 개발 내역 요약

이 문서는 Vivravo 프로젝트에서 **작품(Work)** 및 계약·마스터·콘텐츠 연동에 대해 이번 에이전트에서 개발·복구한 내역을 정리한 것입니다.

---

## 1. 백엔드

### 1.1 계약/작품 API (`backend/app/api/v1/endpoints/contracts.py`)

- **작품(Work) CRUD**
  - `GET /admin/contracts/works` — 작품 목록 (페이지네이션, 검색)
  - `GET /admin/contracts/works/{id}` — 작품 단건 조회
  - `POST /admin/contracts/works` — 작품 등록
  - `PUT /admin/contracts/works/{id}` — 작품 수정
  - `DELETE /admin/contracts/works/{id}` — 작품 삭제
- **계약 알림**
  - 알림 설정 조회/수정, 이메일 템플릿 조회/수정, 발송 이력 목록 (API 연동)
- **출판사·작가**
  - 출판사/임프린트 CRUD, 작가 CRUD (기존 유지)

### 1.2 마스터 API (`backend/app/api/v1/endpoints/master.py`)

- **카테고리(장르)**
  - 대분류(parent) 목록, 세부 카테고리 CRUD
- **언어**
  - `GET/POST /admin/master/languages`, `PUT/DELETE /admin/master/languages/{id}`
- **변경 이력**
  - `GET /admin/master/change-logs` — 장르/언어 생성·수정·삭제 시 `MasterChangeLog` 자동 기록

### 1.3 모델·마이그레이션

- `ContractNotificationPref`, `ContractEmailTemplate`, `ContractNotificationLog` (계약 알림)
- `Language`, `MasterChangeLog` (마스터)
- 마이그레이션: `add_contract_notification_tables`, `add_languages_and_change_logs`, `seed_default_lang`

---

## 2. 프론트엔드

### 2.1 작품 등록/수정 (`WorkRegisterPage.tsx`)

- **경로**: `/admin/contracts/works/new`, `/admin/contracts/works/:id/edit`
- **기능**
  - 장르(대분류) 선택 → `masterApi.getCategoriesForSelect`로 세부 카테고리 연동
  - 출판사·임프린트 선택 (`contractsApi` 출판사 목록)
  - 숏폼 동의 여부, 계약 시작/종료일, 작가(복수) 등 메타 정보
  - 등록/수정 시 `contractsApi.createWork` / `updateWork` 호출

### 2.2 계약관리 페이지 (`ContractsPage.tsx`)

- **탭**
  - **계약**: 알림 설정·템플릿·발송 이력 전부 API 연동 (localStorage 제거)
  - **작품**: 작품 목록 테이블, 페이지네이션, **관리** 컬럼
    - 수정 버튼 → `/admin/contracts/works/:id/edit`
    - 삭제 버튼 → `deleteWork(id)` 후 목록 재조회, 마지막 페이지에서 마지막 항목 삭제 시 이전 페이지로 이동

### 2.3 콘텐츠 등록 시 작품 연동 (`ContentEditPage.tsx`)

- **등록 모드**
  - 상단 **작품 선택** (드롭다운): `getWorks(limit: 100)` 목록
  - 작품 선택 시 `getWork(workId)`로 제목·설명·작가·출판사·content_type 자동 입력
  - 기본정보 필드는 작품 선택 후에만 표시, 제출 시 작품 미선택이면 에러

### 2.4 마스터관리 (`MasterPage.tsx`)

- 장르(카테고리) CRUD, 언어 탭(CRUD), 변경이력 탭(목록 API 연동)

### 2.5 API 서비스

- **contractsApi.ts**: `getWorks`, `getWork`, `createWork`, `updateWork`, `deleteWork`, 알림 설정/템플릿/발송 이력, `authFetch` export
- **masterApi.ts**: `getParentCategories`, `getCategoriesForSelect`, 언어 CRUD, `getChangeLogs`

---

## 3. 정리

| 구분 | 내용 |
|------|------|
| 작품 CRUD | 백엔드 contracts.py + 프론트 WorkRegisterPage, ContractsPage(작품 탭) |
| 작품 삭제 | ContractsPage 테이블에서 삭제 버튼 → `deleteWork` 후 목록/페이지 보정 |
| 콘텐츠 ↔ 작품 | ContentEditPage 등록 시 작품 선택 → getWork로 기본정보 자동 입력 |
| 장르/언어 | masterApi + MasterPage + WorkRegisterPage 장르 연동 |
| 변경 이력 | MasterChangeLog 기록 및 MasterPage 변경이력 탭 |

이번 에이전트에서 복구·구현한 작품 관련 핵심은 **작품 등록/수정/삭제**, **계약 알림 API 연동**, **콘텐츠 등록 시 작품 선택 연동**, **마스터(장르·언어·변경이력)** 입니다.
