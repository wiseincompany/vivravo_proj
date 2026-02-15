# 데이터베이스 확인 가이드

## Docker PostgreSQL 데이터베이스 확인

### 1. 컨테이너 상태 확인

```bash
docker-compose ps
```

### 2. PostgreSQL에 직접 접속

```bash
# psql로 접속
docker-compose exec postgres psql -U vivravo_user -d vivravo_db

# 또는 한 줄 명령으로 실행
docker-compose exec postgres psql -U vivravo_user -d vivravo_db -c "SELECT version();"
```

### 3. 데이터베이스 목록 확인

```bash
docker-compose exec postgres psql -U vivravo_user -d vivravo_db -c "\l"
```

### 4. 테이블 목록 확인

```bash
docker-compose exec postgres psql -U vivravo_user -d vivravo_db -c "\dt"
```

### 5. 특정 테이블 구조 확인

```bash
# users 테이블 구조
docker-compose exec postgres psql -U vivravo_user -d vivravo_db -c "\d users"

# contents 테이블 구조
docker-compose exec postgres psql -U vivravo_user -d vivravo_db -c "\d contents"
```

### 6. 데이터 확인

```bash
# users 테이블 데이터 확인
docker-compose exec postgres psql -U vivravo_user -d vivravo_db -c "SELECT * FROM users LIMIT 10;"

# contents 테이블 데이터 확인
docker-compose exec postgres psql -U vivravo_user -d vivravo_db -c "SELECT id, title, author_name FROM contents LIMIT 10;"
```

### 7. 스크립트 사용 (자동 확인)

```bash
./scripts/check_db.sh
```

## 데이터베이스 연결 정보

- **호스트**: localhost (또는 postgres 컨테이너 이름)
- **포트**: 5432
- **데이터베이스**: vivravo_db
- **사용자**: vivravo_user
- **비밀번호**: vivravo_pass

## 로컬에서 직접 연결 (Docker 외부)

```bash
psql -h localhost -p 5432 -U vivravo_user -d vivravo_db
```

## Alembic 마이그레이션 확인

```bash
# 백엔드 컨테이너에서 마이그레이션 상태 확인
docker-compose exec backend alembic current

# 마이그레이션 히스토리 확인
docker-compose exec backend alembic history

# 마이그레이션 실행
docker-compose exec backend alembic upgrade head
```
