-- Safe, non-destructive migration to support Google OAuth registration & login on LearnHub
-- Preserves all existing user rows, roles, and passwords.

ALTER TABLE users
    MODIFY COLUMN password VARCHAR(255) NULL,
    ADD COLUMN IF NOT EXISTS google_id VARCHAR(255) NULL AFTER email,
    ADD COLUMN IF NOT EXISTS auth_provider ENUM('local', 'google', 'both') NOT NULL DEFAULT 'local' AFTER google_id;

-- Add unique index on google_id if it does not already exist
-- (Run only once or check INFORMATION_SCHEMA.STATISTICS in MySQL)
ALTER TABLE users
    ADD UNIQUE INDEX uq_users_google_id (google_id);
