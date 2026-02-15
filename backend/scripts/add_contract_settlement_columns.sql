-- contracts 테이블에 정산 컬럼 추가 (mg, rs_percent 등)
-- 실행: psql -U <user> -d <database> -f add_contract_settlement_columns.sql
-- 또는 docker: docker exec -i <postgres_container> psql -U <user> -d <database> < add_contract_settlement_columns.sql

ALTER TABLE contracts ADD COLUMN IF NOT EXISTS mg VARCHAR(50);
ALTER TABLE contracts ADD COLUMN IF NOT EXISTS rs_percent VARCHAR(50);
ALTER TABLE contracts ADD COLUMN IF NOT EXISTS export_percent VARCHAR(50);
ALTER TABLE contracts ADD COLUMN IF NOT EXISTS secondary_rights_percent VARCHAR(50);
ALTER TABLE contracts ADD COLUMN IF NOT EXISTS other_percent VARCHAR(50);
