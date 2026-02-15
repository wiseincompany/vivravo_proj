-- integrations 테이블 생성 (수동 마이그레이션용)
-- 실행: psql -U vivravo -d vivravo_new -f add_integrations_table.sql

CREATE TYPE integrationprovider AS ENUM ('youtube', 'x');
CREATE TYPE integrationstatus AS ENUM ('connected', 'disconnected', 'error');

CREATE TABLE IF NOT EXISTS integrations (
    id SERIAL PRIMARY KEY,
    provider integrationprovider NOT NULL UNIQUE,
    status integrationstatus NOT NULL DEFAULT 'disconnected',
    metadata JSONB,
    last_sync_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS ix_integrations_provider ON integrations (provider);
