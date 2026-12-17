-- ============================================================================
-- LEARNHUB PRODUCTION DATABASE REPAIR MIGRATION (TiDB Cloud Starter / MySQL)
-- File: database/migrations/20261217_tidb_restore_auto_increment.sql
--
-- Scope (Minimal Production Repair Only):
--   Restores missing AUTO_INCREMENT and missing PRIMARY KEY constraints on the
--   four affected production tables while preserving existing columns, types,
--   defaults, nullability, character sets, collations, indexes, and records.
--   No new foreign keys, no ON DELETE CASCADE rules, and no DROP TABLE ops:
--     1. lesson_progress : restore AUTO_INCREMENT on `id`
--     2. quiz_attempts   : add PRIMARY KEY (`id`) + restore AUTO_INCREMENT
--     3. quiz_answers    : add PRIMARY KEY (`id`) + restore AUTO_INCREMENT
--                          (Version B active: preserves original constraints
--                           without adding UNIQUE (`attempt_id`, `question_id`))
--     4. certificates    : restore AUTO_INCREMENT on `id`
--
-- Why staging tables + RENAME TABLE are used:
--   TiDB does NOT support adding AUTO_INCREMENT to an existing column via
--   `ALTER TABLE ... MODIFY COLUMN id ... AUTO_INCREMENT`.
--   Creating `<table>_new` with AUTO_INCREMENT declared up front, copying all
--   existing rows with their original IDs, verifying counts/max IDs, and
--   swapping atomically via `RENAME TABLE` preserves all data and retains
--   `*_backup` tables for non-destructive rollback.
--
-- Maintenance Window Requirement (Live Write Prevention):
--   TiDB does NOT enforce `LOCK TABLES` across distributed client connections
--   like standalone MySQL, and a row-count check alone cannot prevent inserts
--   during the copy-to-swap gap. You MUST suspend the Render backend service
--   BEFORE running Section 2 and keep it suspended until Section 5 passes.
-- ============================================================================


-- ============================================================================
-- SECTION 1: PRODUCTION READ-ONLY SCHEMA & DATA INTEGRITY AUDIT
-- Run BEFORE enabling the maintenance window and BEFORE Sections 2-4.
-- ============================================================================

-- 1A. Audit ALL base tables in production for missing PK or AUTO_INCREMENT
--     and verify table collations. If any other table reports != 'OK', STOP
--     and extend the repair before resuming Render.
SELECT
    t.TABLE_NAME,
    t.TABLE_COLLATION,
    c.COLUMN_NAME,
    c.COLUMN_TYPE,
    c.IS_NULLABLE,
    c.COLUMN_DEFAULT,
    c.COLUMN_KEY,
    c.EXTRA,
    CASE
        WHEN c.COLUMN_NAME IS NULL
            THEN 'NO_ID_COLUMN'
        WHEN COALESCE(c.COLUMN_KEY, '') <> 'PRI'
             AND LOWER(COALESCE(c.EXTRA, '')) NOT LIKE '%auto_increment%'
            THEN 'MISSING_PK_AND_AUTO_INCREMENT'
        WHEN COALESCE(c.COLUMN_KEY, '') <> 'PRI'
            THEN 'MISSING_PRIMARY_KEY'
        WHEN LOWER(COALESCE(c.EXTRA, '')) NOT LIKE '%auto_increment%'
            THEN 'MISSING_AUTO_INCREMENT'
        ELSE 'OK'
    END AS audit_status
FROM information_schema.TABLES t
LEFT JOIN information_schema.COLUMNS c
    ON c.TABLE_SCHEMA = t.TABLE_SCHEMA
   AND c.TABLE_NAME = t.TABLE_NAME
   AND c.COLUMN_NAME = 'id'
WHERE t.TABLE_SCHEMA = DATABASE()
  AND t.TABLE_TYPE = 'BASE TABLE'
ORDER BY (audit_status = 'OK'), t.TABLE_NAME;

-- 1B. Inspect current production DDL, indexes, and any incoming/outgoing FKs
SHOW CREATE TABLE lesson_progress;
SHOW CREATE TABLE quiz_attempts;
SHOW CREATE TABLE quiz_answers;
SHOW CREATE TABLE certificates;

SELECT
    TABLE_NAME,
    CONSTRAINT_NAME,
    COLUMN_NAME,
    REFERENCED_TABLE_NAME,
    REFERENCED_COLUMN_NAME
FROM information_schema.KEY_COLUMN_USAGE
WHERE TABLE_SCHEMA = DATABASE()
  AND REFERENCED_TABLE_NAME IS NOT NULL
  AND (
      TABLE_NAME IN ('lesson_progress', 'quiz_attempts', 'quiz_answers', 'certificates')
      OR REFERENCED_TABLE_NAME IN ('lesson_progress', 'quiz_attempts', 'quiz_answers', 'certificates')
  )
ORDER BY TABLE_NAME, CONSTRAINT_NAME;

-- 1C. Pre-check for NULL / non-positive IDs or duplicate IDs (ALL MUST BE 0 / EMPTY)
SELECT
    (SELECT COUNT(*) FROM lesson_progress WHERE id IS NULL OR id <= 0) AS lp_invalid_ids,
    (SELECT COUNT(*) FROM quiz_attempts   WHERE id IS NULL OR id <= 0) AS quiz_attempts_invalid_ids,
    (SELECT COUNT(*) FROM quiz_answers    WHERE id IS NULL OR id <= 0) AS quiz_answers_invalid_ids,
    (SELECT COUNT(*) FROM certificates    WHERE id IS NULL OR id <= 0) AS cert_invalid_ids;

SELECT id, COUNT(*) AS dup_count
FROM quiz_attempts
GROUP BY id
HAVING COUNT(*) > 1;

SELECT id, COUNT(*) AS dup_count
FROM quiz_answers
GROUP BY id
HAVING COUNT(*) > 1;

-- 1D. Pre-check for UNIQUE KEY conflicts (ALL MUST BE EMPTY before copy)
SELECT enrollment_id, lesson_id, COUNT(*) AS dup_count
FROM lesson_progress
GROUP BY enrollment_id, lesson_id
HAVING COUNT(*) > 1;

SELECT attempt_id, question_id, COUNT(*) AS dup_count
FROM quiz_answers
GROUP BY attempt_id, question_id
HAVING COUNT(*) > 1;

SELECT certificate_code, COUNT(*) AS dup_count
FROM certificates
GROUP BY certificate_code
HAVING COUNT(*) > 1;

SELECT student_id, course_id, COUNT(*) AS dup_count
FROM certificates
GROUP BY student_id, course_id
HAVING COUNT(*) > 1;


-- ============================================================================
-- MAINTENANCE WINDOW GATE:
--   1. Confirm all Section 1C checks returned 0 / empty rows, and all existing
--      unique key checks in Section 1D returned empty rows.
--   2. In Render Dashboard, SUSPEND the LearnHub backend service BEFORE
--      executing Section 2 and KEEP IT SUSPENDED until Section 5 verification
--      passes so no live writes occur between staging copy and RENAME TABLE.
-- ============================================================================


-- ============================================================================
-- SECTION 2: REPAIR `lesson_progress`
-- Restores AUTO_INCREMENT on `id` while preserving PRIMARY KEY (`id`),
-- UNIQUE KEY (`enrollment_id`, `lesson_id`), KEY (`lesson_id`), columns, and
-- `utf8mb4_general_ci` collation. No foreign keys introduced.
-- ============================================================================
CREATE TABLE lesson_progress_new (
    id INT NOT NULL AUTO_INCREMENT,
    enrollment_id INT NOT NULL,
    lesson_id INT NOT NULL,
    is_completed TINYINT(1) DEFAULT 0,
    completed_at TIMESTAMP NULL DEFAULT NULL,
    last_accessed_at DATETIME DEFAULT NULL,
    PRIMARY KEY (id),
    UNIQUE KEY enrollment_id (enrollment_id, lesson_id),
    KEY lesson_id (lesson_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

INSERT INTO lesson_progress_new (
    id, enrollment_id, lesson_id, is_completed, completed_at, last_accessed_at
)
SELECT
    id, enrollment_id, lesson_id, is_completed, completed_at, last_accessed_at
FROM lesson_progress;

SELECT
    (SELECT COUNT(*) FROM lesson_progress) AS original_count,
    (SELECT COUNT(*) FROM lesson_progress_new) AS staged_count,
    (SELECT COALESCE(MAX(id), 0) FROM lesson_progress) AS original_max_id,
    (SELECT COALESCE(MAX(id), 0) FROM lesson_progress_new) AS staged_max_id;

RENAME TABLE
    lesson_progress TO lesson_progress_backup,
    lesson_progress_new TO lesson_progress;


-- ============================================================================
-- SECTION 3: REPAIR `quiz_attempts` AND `quiz_answers`
-- Restores PRIMARY KEY (`id`) and AUTO_INCREMENT on both tables.
-- Preserves `quiz_attempts` on `DEFAULT CHARSET=utf8mb4` without forcing an
-- additional collation, and preserves `quiz_answers` on `utf8mb4_general_ci`
-- without adding new secondary indexes or foreign keys.
--
-- WHICH `quiz_answers_new` STATEMENT IS ACTIVE:
--   * VERSION B IS ACTIVE BELOW: restores PRIMARY KEY (`id`) and AUTO_INCREMENT
--     only, without adding a new UNIQUE constraint on `(attempt_id, question_id)`,
--     matching the inspected production `quiz_answers` table definition.
--   * VERSION A IS COMMENTED OUT: only switch to Version A if Section 1D
--     returned 0 duplicate `(attempt_id, question_id)` rows AND you explicitly
--     want database-level uniqueness added on `(attempt_id, question_id)`.
-- ============================================================================
CREATE TABLE quiz_attempts_new (
    id INT NOT NULL AUTO_INCREMENT,
    quiz_id INT NOT NULL,
    student_id INT NOT NULL,
    score DECIMAL(5,2) DEFAULT 0.00,
    total_points DECIMAL(7,2) DEFAULT 0.00,
    passed TINYINT(1) DEFAULT 0,
    started_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    submitted_at TIMESTAMP NULL DEFAULT NULL,
    PRIMARY KEY (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

INSERT INTO quiz_attempts_new (
    id, quiz_id, student_id, score, total_points, passed, started_at, submitted_at
)
SELECT
    id, quiz_id, student_id, score, total_points, passed, started_at, submitted_at
FROM quiz_attempts;

-- VERSION A (Commented out — optional alternative ONLY if Section 1D found 0 duplicates
-- on (attempt_id, question_id) and you explicitly approve adding that UNIQUE key):
/*
CREATE TABLE quiz_answers_new (
    id INT NOT NULL AUTO_INCREMENT,
    attempt_id INT NOT NULL,
    question_id INT NOT NULL,
    answer_text TEXT DEFAULT NULL,
    is_correct TINYINT(1) DEFAULT 0,
    points_awarded DECIMAL(5,2) DEFAULT 0.00,
    PRIMARY KEY (id),
    UNIQUE KEY attempt_id (attempt_id, question_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
*/

-- VERSION B (ACTIVE — preserves original production columns/collation with PK + AUTO_INCREMENT only):
CREATE TABLE quiz_answers_new (
    id INT NOT NULL AUTO_INCREMENT,
    attempt_id INT NOT NULL,
    question_id INT NOT NULL,
    answer_text TEXT DEFAULT NULL,
    is_correct TINYINT(1) DEFAULT 0,
    points_awarded DECIMAL(5,2) DEFAULT 0.00,
    PRIMARY KEY (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

INSERT INTO quiz_answers_new (
    id, attempt_id, question_id, answer_text, is_correct, points_awarded
)
SELECT
    id, attempt_id, question_id, answer_text, is_correct, points_awarded
FROM quiz_answers;

SELECT
    (SELECT COUNT(*) FROM quiz_attempts) AS attempts_original_count,
    (SELECT COUNT(*) FROM quiz_attempts_new) AS attempts_staged_count,
    (SELECT COALESCE(MAX(id), 0) FROM quiz_attempts) AS attempts_original_max_id,
    (SELECT COALESCE(MAX(id), 0) FROM quiz_attempts_new) AS attempts_staged_max_id,
    (SELECT COUNT(*) FROM quiz_answers) AS answers_original_count,
    (SELECT COUNT(*) FROM quiz_answers_new) AS answers_staged_count,
    (SELECT COALESCE(MAX(id), 0) FROM quiz_answers) AS answers_original_max_id,
    (SELECT COALESCE(MAX(id), 0) FROM quiz_answers_new) AS answers_staged_max_id;

-- Atomic parent + child table swap
RENAME TABLE
    quiz_answers TO quiz_answers_backup,
    quiz_answers_new TO quiz_answers,
    quiz_attempts TO quiz_attempts_backup,
    quiz_attempts_new TO quiz_attempts;


-- ============================================================================
-- SECTION 4: REPAIR `certificates`
-- Restores AUTO_INCREMENT on `id` while preserving PRIMARY KEY (`id`),
-- UNIQUE KEY (`certificate_code`), UNIQUE KEY (`student_id`, `course_id`),
-- KEY (`course_id`), columns, and `utf8mb4_general_ci` collation. No FKs added.
-- ============================================================================
CREATE TABLE certificates_new (
    id INT NOT NULL AUTO_INCREMENT,
    student_id INT NOT NULL,
    course_id INT NOT NULL,
    certificate_code VARCHAR(100) NOT NULL,
    certificate_file_url VARCHAR(500) DEFAULT NULL,
    status ENUM('valid', 'revoked') DEFAULT 'valid',
    issued_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY certificate_code (certificate_code),
    UNIQUE KEY student_id (student_id, course_id),
    KEY course_id (course_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

INSERT INTO certificates_new (
    id, student_id, course_id, certificate_code, certificate_file_url, status, issued_at
)
SELECT
    id, student_id, course_id, certificate_code, certificate_file_url, status, issued_at
FROM certificates;

SELECT
    (SELECT COUNT(*) FROM certificates) AS original_count,
    (SELECT COUNT(*) FROM certificates_new) AS staged_count,
    (SELECT COALESCE(MAX(id), 0) FROM certificates) AS original_max_id,
    (SELECT COALESCE(MAX(id), 0) FROM certificates_new) AS staged_max_id;

RENAME TABLE
    certificates TO certificates_backup,
    certificates_new TO certificates;


-- ============================================================================
-- SECTION 5: POST-MIGRATION VERIFICATION (Run BEFORE resuming Render)
-- ============================================================================

-- 5A. Verify PK, AUTO_INCREMENT, and table collations across all tables
SELECT
    t.TABLE_NAME,
    t.TABLE_COLLATION,
    c.COLUMN_NAME,
    c.COLUMN_TYPE,
    c.IS_NULLABLE,
    c.COLUMN_DEFAULT,
    c.COLUMN_KEY,
    c.EXTRA
FROM information_schema.TABLES t
JOIN information_schema.COLUMNS c
    ON c.TABLE_SCHEMA = t.TABLE_SCHEMA
   AND c.TABLE_NAME = t.TABLE_NAME
   AND c.COLUMN_NAME = 'id'
WHERE t.TABLE_SCHEMA = DATABASE()
  AND t.TABLE_TYPE = 'BASE TABLE'
ORDER BY t.TABLE_NAME;

-- 5B. Inspect final repaired CREATE TABLE definitions
SHOW CREATE TABLE lesson_progress;
SHOW CREATE TABLE quiz_attempts;
SHOW CREATE TABLE quiz_answers;
SHOW CREATE TABLE certificates;

-- 5C. Confirm next AUTO_INCREMENT value > MAX(id) on all 4 repaired tables
SHOW TABLE STATUS WHERE Name IN (
    'lesson_progress',
    'quiz_attempts',
    'quiz_answers',
    'certificates'
);

SELECT
    (SELECT COALESCE(MAX(id), 0) FROM lesson_progress) AS lp_max_id,
    (SELECT COALESCE(MAX(id), 0) FROM quiz_attempts)   AS quiz_attempts_max_id,
    (SELECT COALESCE(MAX(id), 0) FROM quiz_answers)    AS quiz_answers_max_id,
    (SELECT COALESCE(MAX(id), 0) FROM certificates)    AS cert_max_id;

-- 5D. Confirm 100% row parity with `*_backup` tables
SELECT
    (SELECT COUNT(*) FROM lesson_progress)        AS lp_live,
    (SELECT COUNT(*) FROM lesson_progress_backup) AS lp_backup,
    (SELECT COUNT(*) FROM quiz_attempts)          AS qa_attempts_live,
    (SELECT COUNT(*) FROM quiz_attempts_backup)   AS qa_attempts_backup,
    (SELECT COUNT(*) FROM quiz_answers)           AS qa_answers_live,
    (SELECT COUNT(*) FROM quiz_answers_backup)    AS qa_answers_backup,
    (SELECT COUNT(*) FROM certificates)           AS cert_live,
    (SELECT COUNT(*) FROM certificates_backup)    AS cert_backup;

-- Resume the Render backend service ONLY after all Section 5 checks pass.


-- ============================================================================
-- SECTION 6: SAFE ROLLBACK / RECOVERY PROCEDURE (Non-Destructive)
-- 1. Suspend the Render backend service before rolling back.
-- 2. Existing production SHOW CREATE TABLE outputs had no FKs on these four
--    tables, so atomic RENAME TABLE executes cleanly without FK errors.
-- 3. If Section 1B KEY_COLUMN_USAGE detected any incoming or outgoing FKs on
--    these tables, keep parent/child tables paired in the same RENAME TABLE
--    (`quiz_answers` + `quiz_attempts`) and verify whether any external child
--    table references one of the 4 tables; if needed, temporarily set session
--    `SET FOREIGN_KEY_CHECKS = 0;` during the rollback swap and re-enable
--    `SET FOREIGN_KEY_CHECKS = 1;` immediately afterward.
-- 4. Never DROP `*_backup` tables during rollback or automatically in migration.
-- ============================================================================
/*
-- Uncomment session toggle below ONLY if Section 1B reported existing FKs:
-- SET FOREIGN_KEY_CHECKS = 0;

-- Rollback lesson_progress:
RENAME TABLE
    lesson_progress TO lesson_progress_failed_attempt,
    lesson_progress_backup TO lesson_progress;

-- Rollback quiz_attempts + quiz_answers together in one atomic RENAME TABLE:
RENAME TABLE
    quiz_answers TO quiz_answers_failed_attempt,
    quiz_answers_backup TO quiz_answers,
    quiz_attempts TO quiz_attempts_failed_attempt,
    quiz_attempts_backup TO quiz_attempts;

-- Rollback certificates:
RENAME TABLE
    certificates TO certificates_failed_attempt,
    certificates_backup TO certificates;

-- SET FOREIGN_KEY_CHECKS = 1;
*/
