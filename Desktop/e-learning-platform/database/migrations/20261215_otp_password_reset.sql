-- Non-destructive migration for secure Email OTP password reset & session invalidation
-- Target database: elearning_db

SET @db := DATABASE();

-- 1. Add token_version to users (preserves all existing users cleanly; default 1)
SET @sql_tv := (
    SELECT IF(
        EXISTS (
            SELECT 1 FROM information_schema.COLUMNS
            WHERE TABLE_SCHEMA = @db AND TABLE_NAME = 'users' AND COLUMN_NAME = 'token_version'
        ),
        'SELECT 1',
        'ALTER TABLE users ADD COLUMN token_version INT NOT NULL DEFAULT 1 AFTER role'
    )
);
PREPARE stmt_tv FROM @sql_tv;
EXECUTE stmt_tv;
DEALLOCATE PREPARE stmt_tv;

-- 2. Extend password_reset_tokens for OTP tracking, attempt caps, and purpose binding
SET @sql_purpose := (
    SELECT IF(
        EXISTS (
            SELECT 1 FROM information_schema.COLUMNS
            WHERE TABLE_SCHEMA = @db AND TABLE_NAME = 'password_reset_tokens' AND COLUMN_NAME = 'purpose'
        ),
        'SELECT 1',
        "ALTER TABLE password_reset_tokens ADD COLUMN purpose ENUM('password_reset_otp', 'password_reset_auth') NOT NULL DEFAULT 'password_reset_otp' AFTER user_id"
    )
);
PREPARE stmt_purpose FROM @sql_purpose;
EXECUTE stmt_purpose;
DEALLOCATE PREPARE stmt_purpose;

SET @sql_attempts := (
    SELECT IF(
        EXISTS (
            SELECT 1 FROM information_schema.COLUMNS
            WHERE TABLE_SCHEMA = @db AND TABLE_NAME = 'password_reset_tokens' AND COLUMN_NAME = 'attempts'
        ),
        'SELECT 1',
        'ALTER TABLE password_reset_tokens ADD COLUMN attempts INT NOT NULL DEFAULT 0 AFTER used_at'
    )
);
PREPARE stmt_attempts FROM @sql_attempts;
EXECUTE stmt_attempts;
DEALLOCATE PREPARE stmt_attempts;

SET @sql_max_attempts := (
    SELECT IF(
        EXISTS (
            SELECT 1 FROM information_schema.COLUMNS
            WHERE TABLE_SCHEMA = @db AND TABLE_NAME = 'password_reset_tokens' AND COLUMN_NAME = 'max_attempts'
        ),
        'SELECT 1',
        'ALTER TABLE password_reset_tokens ADD COLUMN max_attempts INT NOT NULL DEFAULT 5 AFTER attempts'
    )
);
PREPARE stmt_max_attempts FROM @sql_max_attempts;
EXECUTE stmt_max_attempts;
DEALLOCATE PREPARE stmt_max_attempts;

SET @sql_verified_at := (
    SELECT IF(
        EXISTS (
            SELECT 1 FROM information_schema.COLUMNS
            WHERE TABLE_SCHEMA = @db AND TABLE_NAME = 'password_reset_tokens' AND COLUMN_NAME = 'verified_at'
        ),
        'SELECT 1',
        'ALTER TABLE password_reset_tokens ADD COLUMN verified_at DATETIME NULL AFTER used_at'
    )
);
PREPARE stmt_verified_at FROM @sql_verified_at;
EXECUTE stmt_verified_at;
DEALLOCATE PREPARE stmt_verified_at;
