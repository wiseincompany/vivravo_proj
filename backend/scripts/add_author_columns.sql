-- authors 테이블에 email, phone, is_active 컬럼 추가
-- 실행: psql -U <user> -d <database> -f scripts/add_author_columns.sql
-- 또는 Docker: docker exec -i <postgres_container> psql -U postgres -d vivravo < backend/scripts/add_author_columns.sql

ALTER TABLE authors ADD COLUMN IF NOT EXISTS email VARCHAR(255);
ALTER TABLE authors ADD COLUMN IF NOT EXISTS phone VARCHAR(30);
ALTER TABLE authors ADD COLUMN IF NOT EXISTS is_active BOOLEAN NOT NULL DEFAULT true;

CREATE INDEX IF NOT EXISTS ix_authors_email ON authors (email);
