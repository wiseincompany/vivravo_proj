#!/bin/bash

# Docker PostgreSQL 데이터베이스 확인 스크립트

echo "=== Docker 컨테이너 상태 확인 ==="
docker-compose ps

echo -e "\n=== PostgreSQL 컨테이너에 접속하여 데이터베이스 목록 확인 ==="
docker-compose exec postgres psql -U vivravo_user -d vivravo_db -c "\l"

echo -e "\n=== 테이블 목록 확인 ==="
docker-compose exec postgres psql -U vivravo_user -d vivravo_db -c "\dt"

echo -e "\n=== 사용자 테이블 확인 (예시) ==="
docker-compose exec postgres psql -U vivravo_user -d vivravo_db -c "SELECT COUNT(*) as user_count FROM users;" 2>/dev/null || echo "users 테이블이 아직 생성되지 않았습니다."

echo -e "\n=== 콘텐츠 테이블 확인 (예시) ==="
docker-compose exec postgres psql -U vivravo_user -d vivravo_db -c "SELECT COUNT(*) as content_count FROM contents;" 2>/dev/null || echo "contents 테이블이 아직 생성되지 않았습니다."
