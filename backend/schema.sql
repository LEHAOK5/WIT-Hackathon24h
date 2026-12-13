-- WIT-Gate PostgreSQL Schema (Supabase)
-- Tables: projects, attack_logs, canary_tokens

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ============================================================================
-- 1. projects: Stores protected upstream LLM configs & WIT-Gate API keys
-- ============================================================================
CREATE TABLE IF NOT EXISTS projects (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    wit_api_key_hash TEXT NOT NULL UNIQUE,
    wit_api_key_prefix TEXT NOT NULL,
    upstream_base_url TEXT NOT NULL DEFAULT 'https://api.openai.com/v1',
    upstream_api_key_encrypted TEXT NOT NULL,
    upstream_model TEXT,
    honeypot_persona TEXT NOT NULL DEFAULT 'Internal Enterprise AI Assistant',
    honeypot_enabled BOOLEAN NOT NULL DEFAULT TRUE,
    canary_enabled BOOLEAN NOT NULL DEFAULT TRUE,
    telegram_chat_id TEXT,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_projects_wit_api_key_hash
    ON projects (wit_api_key_hash);

CREATE INDEX IF NOT EXISTS idx_projects_is_active
    ON projects (is_active);

-- ============================================================================
-- 2. attack_logs: Stores detected attacks, honeypot interactions & forensics
-- ============================================================================
CREATE TABLE IF NOT EXISTS attack_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    session_id TEXT NOT NULL,
    attack_type TEXT NOT NULL,
    severity TEXT NOT NULL DEFAULT 'high',
    detection_source TEXT NOT NULL,
    confidence DOUBLE PRECISION,
    user_prompt TEXT NOT NULL,
    honeypot_response TEXT,
    client_ip TEXT,
    user_agent TEXT,
    metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_attack_logs_project_created_at
    ON attack_logs (project_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_attack_logs_session_id
    ON attack_logs (project_id, session_id);

CREATE INDEX IF NOT EXISTS idx_attack_logs_attack_type
    ON attack_logs (attack_type);

-- ============================================================================
-- 3. canary_tokens: Tracks honey tokens injected into prompts/honeypot replies
-- ============================================================================
CREATE TABLE IF NOT EXISTS canary_tokens (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    session_id TEXT,
    token_value TEXT NOT NULL UNIQUE,
    token_type TEXT NOT NULL DEFAULT 'fake_api_key',
    description TEXT,
    is_triggered BOOLEAN NOT NULL DEFAULT FALSE,
    triggered_count INTEGER NOT NULL DEFAULT 0,
    triggered_ip TEXT,
    triggered_user_agent TEXT,
    geo_info JSONB NOT NULL DEFAULT '{}'::jsonb,
    last_triggered_at TIMESTAMPTZ,
    metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_canary_tokens_project_id
    ON canary_tokens (project_id);

CREATE INDEX IF NOT EXISTS idx_canary_tokens_token_value
    ON canary_tokens (token_value);

CREATE INDEX IF NOT EXISTS idx_canary_tokens_session_id
    ON canary_tokens (project_id, session_id);

-- ============================================================================
-- 4. notifications: In-App Notification Center alerts (WARNING / CRITICAL)
-- ============================================================================
CREATE TABLE IF NOT EXISTS notifications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    project_id UUID REFERENCES projects(id) ON DELETE CASCADE,
    severity TEXT NOT NULL DEFAULT 'WARNING',
    title TEXT NOT NULL,
    message TEXT NOT NULL,
    metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
    is_read BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_notifications_created_at
    ON notifications (created_at DESC);

CREATE INDEX IF NOT EXISTS idx_notifications_is_read
    ON notifications (is_read, created_at DESC);

-- ============================================================================
-- 5. banned_devices: Persistent device & IP bans triggered by Multi-Stage Deception / Canary
-- ============================================================================
CREATE TABLE IF NOT EXISTS banned_devices (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    device_id TEXT NOT NULL,
    ip_address TEXT NOT NULL,
    hw_hash TEXT,
    user_id TEXT,
    user_agent TEXT,
    reason TEXT,
    banned_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE banned_devices
    ADD COLUMN IF NOT EXISTS hw_hash TEXT;

ALTER TABLE banned_devices
    ADD COLUMN IF NOT EXISTS user_id TEXT;

CREATE INDEX IF NOT EXISTS idx_banned_devices_project_id
    ON banned_devices (project_id, banned_at DESC);

CREATE INDEX IF NOT EXISTS idx_banned_devices_device_id
    ON banned_devices (project_id, device_id);

CREATE INDEX IF NOT EXISTS idx_banned_devices_ip_address
    ON banned_devices (project_id, ip_address);

CREATE INDEX IF NOT EXISTS idx_banned_devices_hw_hash
    ON banned_devices (project_id, hw_hash);

CREATE INDEX IF NOT EXISTS idx_banned_devices_user_id
    ON banned_devices (project_id, user_id);

-- ============================================================================
-- 6. platform_users: Google OAuth users of the WIT-Gate SaaS platform
-- ============================================================================
CREATE TABLE IF NOT EXISTS platform_users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    auth_user_id TEXT UNIQUE,
    email TEXT NOT NULL UNIQUE,
    full_name TEXT,
    avatar_url TEXT,
    role TEXT NOT NULL DEFAULT 'user',
    is_suspended BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    last_login_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_platform_users_email
    ON platform_users (email);

ALTER TABLE projects
    ADD COLUMN IF NOT EXISTS owner_id UUID REFERENCES platform_users(id) ON DELETE SET NULL;

ALTER TABLE projects
    ADD COLUMN IF NOT EXISTS owner_email TEXT;

CREATE INDEX IF NOT EXISTS idx_projects_owner_email
    ON projects (owner_email);
