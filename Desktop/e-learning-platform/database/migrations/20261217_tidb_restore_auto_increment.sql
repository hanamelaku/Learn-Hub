-- ============================================================================
-- LEARNHUB PRODUCTION DATABASE REPAIR MIGRATION (TiDB Cloud Starter / MySQL)
-- File: database/migrations/20261217_tidb_restore_auto_increment.sql
-- Target Database: elearning_db (TiDB Cloud Production)
--
-- Scope — Minimal, Non-Destructive Schema Repair for All 14 Affected Tables:
--   Group A (Existing PRIMARY KEY, missing AUTO_INCREMENT — 10 tables):
--     1.  categories
--     2.  certificates
--     3.  course_reviews
--     4.  courses
--     5.  enrollments
--     6.  exercise_submissions
--     7.  exercises
--     8.  lesson_progress
--     9.  lessons
--     10. modules
--
--   Group B (Missing BOTH PRIMARY KEY and AUTO_INCREMENT — 4 tables):
--     11. quiz_attempts
--     12. quiz_answers
--     13. questions
--     14. password_reset_tokens
--
-- TiDB Migration Strategy:
--   TiDB does NOT support adding AUTO_INCREMENT to an existing column via
--   `ALTER TABLE ... MODIFY COLUMN id ... AUTO_INCREMENT`.
--   Each table is therefore repaired by:
--     1. Creating `<table>_new` with the exact production columns, types,
--        defaults, nullability, timestamp behavior, character sets, collations,
--        existing indexes/unique keys, PRIMARY KEY (`id`), and AUTO_INCREMENT.
--     2. Copying all existing rows preserving all original `id` values.
--     3. Verifying exact `COUNT(*)` and `MAX(id)` parity before swapping.
--     4. Atomically swapping via `RENAME TABLE <table> TO <table>_backup,
--        <table>_new TO <table>`.
--   No new foreign keys, cascade rules, or unnecessary unique indexes are added.
--   Specifically, `quiz_answers`, `quiz_attempts`, `questions`, and
--   `password_reset_tokens` keep PRIMARY KEY (`id`) only (no extra indexes).
--   No `DROP TABLE` statements are executed; all 14 `*_backup` tables remain.
--
-- CRITICAL SAFETY PROCEDURE:
--   * Execute SECTION 1 (Read-Only Audit, 1A-1E) FIRST while live traffic is normal.
--   * Verify EVERY STOP CONDITION (1-5) in Section 1 before any write operation.
--   * SUSPEND the Render backend service BEFORE running SECTION 2 (Group A)
--     or SECTION 3 (Group B). TiDB does not enforce `LOCK TABLES` across
--     distributed connections, so suspending Render is mandatory to prevent
--     concurrent writes between `INSERT ... SELECT` and `RENAME TABLE`.
--   * KEEP Render suspended throughout SECTION 2, SECTION 3, and ALL of
--     SECTION 4 (including the post-swap allocator rebase and verification checks).
--   * Keep all 14 `*_backup` tables in place; never run rollback or cleanup
--     automatically.
-- ============================================================================


-- ============================================================================
-- SECTION 1: READ-ONLY PRE-MIGRATION AUDIT & STOP CONDITIONS
-- Safe to run with zero writes. Execute and review completely before writes.
-- ============================================================================

-- 1A. Inspect ALL base tables in `elearning_db`
--     Expected:
--       * `users` and `quizzes` -> 'OK'
--       * 10 Group A tables     -> 'MISSING_AUTO_INCREMENT'
--       * 4 Group B tables      -> 'MISSING_PK_AND_AUTO_INCREMENT'
--     STOP CONDITION 1: If any table other than the 14 listed tables reports
--     != 'OK', STOP and add it to the plan before running any repair section.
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

-- 1B. Inspect exact production DDL, collations, indexes, and any existing FKs
--     STOP CONDITION 2: If any production `SHOW CREATE TABLE` reveals extra
--     columns, different column types (for example `exercises.test_cases` or
--     `questions.options`), different collations, or existing foreign keys,
--     STOP and align that `<table>_new` definition before running Sections 2-3.
SHOW CREATE TABLE categories;
SHOW CREATE TABLE certificates;
SHOW CREATE TABLE course_reviews;
SHOW CREATE TABLE courses;
SHOW CREATE TABLE enrollments;
SHOW CREATE TABLE exercise_submissions;
SHOW CREATE TABLE exercises;
SHOW CREATE TABLE lesson_progress;
SHOW CREATE TABLE lessons;
SHOW CREATE TABLE modules;
SHOW CREATE TABLE quiz_attempts;
SHOW CREATE TABLE quiz_answers;
SHOW CREATE TABLE questions;
SHOW CREATE TABLE password_reset_tokens;

SELECT
    TABLE_NAME,
    CONSTRAINT_NAME,
    COLUMN_NAME,
    REFERENCED_TABLE_NAME,
    REFERENCED_COLUMN_NAME
FROM information_schema.KEY_COLUMN_USAGE
WHERE TABLE_SCHEMA = DATABASE()
  AND REFERENCED_TABLE_NAME IS NOT NULL
ORDER BY TABLE_NAME, CONSTRAINT_NAME;

-- 1C. Verify IDs across ALL 14 tables are non-null, positive, and unique
--     STOP CONDITION 3: Every `*_invalid_ids` column MUST equal 0, and every
--     Group B duplicate-ID query MUST return 0 rows before adding PRIMARY KEYs.
SELECT
    (SELECT COUNT(*) FROM categories            WHERE id IS NULL OR id <= 0) AS categories_invalid_ids,
    (SELECT COUNT(*) FROM certificates          WHERE id IS NULL OR id <= 0) AS certificates_invalid_ids,
    (SELECT COUNT(*) FROM course_reviews        WHERE id IS NULL OR id <= 0) AS course_reviews_invalid_ids,
    (SELECT COUNT(*) FROM courses               WHERE id IS NULL OR id <= 0) AS courses_invalid_ids,
    (SELECT COUNT(*) FROM enrollments           WHERE id IS NULL OR id <= 0) AS enrollments_invalid_ids,
    (SELECT COUNT(*) FROM exercise_submissions  WHERE id IS NULL OR id <= 0) AS exercise_submissions_invalid_ids,
    (SELECT COUNT(*) FROM exercises             WHERE id IS NULL OR id <= 0) AS exercises_invalid_ids,
    (SELECT COUNT(*) FROM lesson_progress       WHERE id IS NULL OR id <= 0) AS lesson_progress_invalid_ids,
    (SELECT COUNT(*) FROM lessons               WHERE id IS NULL OR id <= 0) AS lessons_invalid_ids,
    (SELECT COUNT(*) FROM modules               WHERE id IS NULL OR id <= 0) AS modules_invalid_ids,
    (SELECT COUNT(*) FROM quiz_attempts         WHERE id IS NULL OR id <= 0) AS quiz_attempts_invalid_ids,
    (SELECT COUNT(*) FROM quiz_answers          WHERE id IS NULL OR id <= 0) AS quiz_answers_invalid_ids,
    (SELECT COUNT(*) FROM questions             WHERE id IS NULL OR id <= 0) AS questions_invalid_ids,
    (SELECT COUNT(*) FROM password_reset_tokens WHERE id IS NULL OR id <= 0) AS password_reset_tokens_invalid_ids;

SELECT 'quiz_attempts' AS table_name, id, COUNT(*) AS dup_count FROM quiz_attempts GROUP BY id HAVING COUNT(*) > 1;
SELECT 'quiz_answers' AS table_name, id, COUNT(*) AS dup_count FROM quiz_answers GROUP BY id HAVING COUNT(*) > 1;
SELECT 'questions' AS table_name, id, COUNT(*) AS dup_count FROM questions GROUP BY id HAVING COUNT(*) > 1;
SELECT 'password_reset_tokens' AS table_name, id, COUNT(*) AS dup_count FROM password_reset_tokens GROUP BY id HAVING COUNT(*) > 1;

-- 1D. Verify existing UNIQUE KEY values have zero conflicts before staging copy
--     STOP CONDITION 4: Every query below MUST return 0 rows.
SELECT name, COUNT(*) AS dup_count FROM categories GROUP BY name HAVING COUNT(*) > 1;
SELECT slug, COUNT(*) AS dup_count FROM categories WHERE slug IS NOT NULL GROUP BY slug HAVING COUNT(*) > 1;
SELECT slug, COUNT(*) AS dup_count FROM courses WHERE slug IS NOT NULL GROUP BY slug HAVING COUNT(*) > 1;
SELECT student_id, course_id, COUNT(*) AS dup_count FROM enrollments GROUP BY student_id, course_id HAVING COUNT(*) > 1;
SELECT course_id, student_id, COUNT(*) AS dup_count FROM course_reviews GROUP BY course_id, student_id HAVING COUNT(*) > 1;
SELECT enrollment_id, lesson_id, COUNT(*) AS dup_count FROM lesson_progress GROUP BY enrollment_id, lesson_id HAVING COUNT(*) > 1;
SELECT certificate_code, COUNT(*) AS dup_count FROM certificates GROUP BY certificate_code HAVING COUNT(*) > 1;
SELECT student_id, course_id, COUNT(*) AS dup_count FROM certificates GROUP BY student_id, course_id HAVING COUNT(*) > 1;

-- 1E. Check for existing `*_new` staging or `*_backup` table collisions
--     STOP CONDITION 5: This query MUST return 0 rows before running Section 2.
--     If ANY table name appears below, STOP IMMEDIATELY, report the exact
--     table name(s), and inspect them manually. NEVER automatically drop,
--     overwrite, or rename an existing staging or backup table.
SELECT
    TABLE_NAME AS existing_collision_table,
    TABLE_TYPE,
    CREATE_TIME
FROM information_schema.TABLES
WHERE TABLE_SCHEMA = DATABASE()
  AND TABLE_NAME IN (
      'categories_new', 'categories_backup',
      'certificates_new', 'certificates_backup',
      'course_reviews_new', 'course_reviews_backup',
      'courses_new', 'courses_backup',
      'enrollments_new', 'enrollments_backup',
      'exercise_submissions_new', 'exercise_submissions_backup',
      'exercises_new', 'exercises_backup',
      'lesson_progress_new', 'lesson_progress_backup',
      'lessons_new', 'lessons_backup',
      'modules_new', 'modules_backup',
      'quiz_attempts_new', 'quiz_attempts_backup',
      'quiz_answers_new', 'quiz_answers_backup',
      'questions_new', 'questions_backup',
      'password_reset_tokens_new', 'password_reset_tokens_backup'
  )
ORDER BY TABLE_NAME;


-- ============================================================================
-- MANDATORY MAINTENANCE WINDOW GATE BEFORE RUNNING ANY WRITE BELOW
--   1. Confirm ALL Stop Conditions 1-5 in Section 1 (1A-1E) passed cleanly.
--   2. Open Render Dashboard -> LearnHub backend service -> click SUSPEND.
--   3. Confirm no local dev script or worker is connected to production TiDB.
--   4. Execute Sections 2 and 3 one table block at a time:
--      - Verify EVERY explicit-column `INSERT INTO <table>_new (...) SELECT ...`
--        succeeds cleanly with ZERO errors and ZERO unexpected warnings before
--        proceeding.
--      - Run each table's `COUNT(*)` and `COALESCE(MAX(id), 0)` parity check
--        before executing its `RENAME TABLE`.
--      - Note: `COUNT(*)` and `MAX(id)` parity checks catch missing/extra rows
--        and ID truncation, but are NOT a complete mathematical proof of
--        row-by-row equality; clean zero-error, zero-warning execution of the
--        explicit-column `INSERT ... SELECT` is equally mandatory.
--      - Every original table MUST remain preserved as `<table>_backup`.
--      STOP CONDITION 6: If ANY `INSERT ... SELECT` produces an error or
--      unexpected warning, OR if `original_count <> staged_count` OR
--      `original_max_id <> staged_max_id`, STOP IMMEDIATELY, do NOT run
--      `RENAME TABLE` for that table, and inspect the discrepancy.
-- ============================================================================


-- ============================================================================
-- SECTION 2: GROUP A REPAIRS (Existing PRIMARY KEY, missing AUTO_INCREMENT)
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 2.1 `categories`
-- ----------------------------------------------------------------------------
CREATE TABLE categories_new (
    id INT NOT NULL AUTO_INCREMENT,
    name VARCHAR(100) NOT NULL,
    slug VARCHAR(120) DEFAULT NULL,
    description TEXT DEFAULT NULL,
    image_url VARCHAR(500) DEFAULT NULL,
    is_active TINYINT(1) NOT NULL DEFAULT 1,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY name (name),
    UNIQUE KEY slug (slug)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

INSERT INTO categories_new (id, name, slug, description, image_url, is_active, created_at)
SELECT id, name, slug, description, image_url, is_active, created_at
FROM categories;

SELECT
    (SELECT COUNT(*) FROM categories) AS original_count,
    (SELECT COUNT(*) FROM categories_new) AS staged_count,
    (SELECT COALESCE(MAX(id), 0) FROM categories) AS original_max_id,
    (SELECT COALESCE(MAX(id), 0) FROM categories_new) AS staged_max_id;

RENAME TABLE
    categories TO categories_backup,
    categories_new TO categories;

-- ----------------------------------------------------------------------------
-- 2.2 `courses`
-- ----------------------------------------------------------------------------
CREATE TABLE courses_new (
    id INT NOT NULL AUTO_INCREMENT,
    category_id INT DEFAULT NULL,
    instructor_id INT NOT NULL,
    title VARCHAR(200) NOT NULL,
    slug VARCHAR(200) DEFAULT NULL,
    short_summary VARCHAR(300) DEFAULT NULL,
    description TEXT DEFAULT NULL,
    difficulty ENUM('beginner', 'intermediate', 'advanced') DEFAULT 'beginner',
    thumbnail_url VARCHAR(255) DEFAULT NULL,
    objectives TEXT DEFAULT NULL,
    prerequisites TEXT DEFAULT NULL,
    duration_minutes INT DEFAULT 0,
    is_published TINYINT(1) DEFAULT 0,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY slug (slug),
    KEY category_id (category_id),
    KEY instructor_id (instructor_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

INSERT INTO courses_new (
    id, category_id, instructor_id, title, slug, short_summary, description,
    difficulty, thumbnail_url, objectives, prerequisites, duration_minutes,
    is_published, created_at
)
SELECT
    id, category_id, instructor_id, title, slug, short_summary, description,
    difficulty, thumbnail_url, objectives, prerequisites, duration_minutes,
    is_published, created_at
FROM courses;

SELECT
    (SELECT COUNT(*) FROM courses) AS original_count,
    (SELECT COUNT(*) FROM courses_new) AS staged_count,
    (SELECT COALESCE(MAX(id), 0) FROM courses) AS original_max_id,
    (SELECT COALESCE(MAX(id), 0) FROM courses_new) AS staged_max_id;

RENAME TABLE
    courses TO courses_backup,
    courses_new TO courses;

-- ----------------------------------------------------------------------------
-- 2.3 `modules`
-- ----------------------------------------------------------------------------
CREATE TABLE modules_new (
    id INT NOT NULL AUTO_INCREMENT,
    course_id INT NOT NULL,
    title VARCHAR(200) NOT NULL,
    description TEXT DEFAULT NULL,
    module_order INT DEFAULT 1,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    KEY course_id (course_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

INSERT INTO modules_new (id, course_id, title, description, module_order, created_at)
SELECT id, course_id, title, description, module_order, created_at
FROM modules;

SELECT
    (SELECT COUNT(*) FROM modules) AS original_count,
    (SELECT COUNT(*) FROM modules_new) AS staged_count,
    (SELECT COALESCE(MAX(id), 0) FROM modules) AS original_max_id,
    (SELECT COALESCE(MAX(id), 0) FROM modules_new) AS staged_max_id;

RENAME TABLE
    modules TO modules_backup,
    modules_new TO modules;

-- ----------------------------------------------------------------------------
-- 2.4 `lessons`
-- ----------------------------------------------------------------------------
CREATE TABLE lessons_new (
    id INT NOT NULL AUTO_INCREMENT,
    module_id INT NOT NULL,
    title VARCHAR(200) NOT NULL,
    content LONGTEXT DEFAULT NULL,
    lesson_order INT DEFAULT 1,
    duration_minutes INT DEFAULT 5,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    KEY module_id (module_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

INSERT INTO lessons_new (id, module_id, title, content, lesson_order, duration_minutes, created_at)
SELECT id, module_id, title, content, lesson_order, duration_minutes, created_at
FROM lessons;

SELECT
    (SELECT COUNT(*) FROM lessons) AS original_count,
    (SELECT COUNT(*) FROM lessons_new) AS staged_count,
    (SELECT COALESCE(MAX(id), 0) FROM lessons) AS original_max_id,
    (SELECT COALESCE(MAX(id), 0) FROM lessons_new) AS staged_max_id;

RENAME TABLE
    lessons TO lessons_backup,
    lessons_new TO lessons;

-- ----------------------------------------------------------------------------
-- 2.5 `enrollments`
-- ----------------------------------------------------------------------------
CREATE TABLE enrollments_new (
    id INT NOT NULL AUTO_INCREMENT,
    student_id INT NOT NULL,
    course_id INT NOT NULL,
    enrollment_date TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    status ENUM('enrolled', 'completed') DEFAULT 'enrolled',
    PRIMARY KEY (id),
    UNIQUE KEY student_id (student_id, course_id),
    KEY course_id (course_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

INSERT INTO enrollments_new (id, student_id, course_id, enrollment_date, status)
SELECT id, student_id, course_id, enrollment_date, status
FROM enrollments;

SELECT
    (SELECT COUNT(*) FROM enrollments) AS original_count,
    (SELECT COUNT(*) FROM enrollments_new) AS staged_count,
    (SELECT COALESCE(MAX(id), 0) FROM enrollments) AS original_max_id,
    (SELECT COALESCE(MAX(id), 0) FROM enrollments_new) AS staged_max_id;

RENAME TABLE
    enrollments TO enrollments_backup,
    enrollments_new TO enrollments;

-- ----------------------------------------------------------------------------
-- 2.6 `lesson_progress`
-- ----------------------------------------------------------------------------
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

-- ----------------------------------------------------------------------------
-- 2.7 `exercises`
-- ----------------------------------------------------------------------------
CREATE TABLE exercises_new (
    id INT NOT NULL AUTO_INCREMENT,
    lesson_id INT NOT NULL,
    title VARCHAR(200) NOT NULL,
    instructions TEXT NOT NULL,
    starter_code LONGTEXT DEFAULT NULL,
    expected_output TEXT DEFAULT NULL,
    hints TEXT DEFAULT NULL,
    difficulty ENUM('easy', 'medium', 'hard') DEFAULT 'easy',
    marks INT NOT NULL DEFAULT 10,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    test_cases LONGTEXT CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL,
    PRIMARY KEY (id),
    KEY lesson_id (lesson_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

INSERT INTO exercises_new (
    id, lesson_id, title, instructions, starter_code, expected_output,
    hints, difficulty, marks, created_at, test_cases
)
SELECT
    id, lesson_id, title, instructions, starter_code, expected_output,
    hints, difficulty, marks, created_at, test_cases
FROM exercises;

SELECT
    (SELECT COUNT(*) FROM exercises) AS original_count,
    (SELECT COUNT(*) FROM exercises_new) AS staged_count,
    (SELECT COALESCE(MAX(id), 0) FROM exercises) AS original_max_id,
    (SELECT COALESCE(MAX(id), 0) FROM exercises_new) AS staged_max_id;

RENAME TABLE
    exercises TO exercises_backup,
    exercises_new TO exercises;

-- ----------------------------------------------------------------------------
-- 2.8 `exercise_submissions`
-- ----------------------------------------------------------------------------
CREATE TABLE exercise_submissions_new (
    id INT NOT NULL AUTO_INCREMENT,
    exercise_id INT NOT NULL,
    student_id INT NOT NULL,
    submitted_code LONGTEXT NOT NULL,
    is_correct TINYINT(1) DEFAULT 0,
    feedback TEXT DEFAULT NULL,
    submitted_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    KEY exercise_id (exercise_id),
    KEY student_id (student_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

INSERT INTO exercise_submissions_new (
    id, exercise_id, student_id, submitted_code, is_correct, feedback, submitted_at
)
SELECT
    id, exercise_id, student_id, submitted_code, is_correct, feedback, submitted_at
FROM exercise_submissions;

SELECT
    (SELECT COUNT(*) FROM exercise_submissions) AS original_count,
    (SELECT COUNT(*) FROM exercise_submissions_new) AS staged_count,
    (SELECT COALESCE(MAX(id), 0) FROM exercise_submissions) AS original_max_id,
    (SELECT COALESCE(MAX(id), 0) FROM exercise_submissions_new) AS staged_max_id;

RENAME TABLE
    exercise_submissions TO exercise_submissions_backup,
    exercise_submissions_new TO exercise_submissions;

-- ----------------------------------------------------------------------------
-- 2.9 `certificates`
-- ----------------------------------------------------------------------------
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

-- ----------------------------------------------------------------------------
-- 2.10 `course_reviews` (preserves ON UPDATE CURRENT_TIMESTAMP on updated_at)
-- ----------------------------------------------------------------------------
CREATE TABLE course_reviews_new (
    id INT NOT NULL AUTO_INCREMENT,
    course_id INT NOT NULL,
    student_id INT NOT NULL,
    rating TINYINT UNSIGNED NOT NULL,
    comment TEXT DEFAULT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY course_id (course_id, student_id),
    KEY student_id (student_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin;

INSERT INTO course_reviews_new (
    id, course_id, student_id, rating, comment, created_at, updated_at
)
SELECT
    id, course_id, student_id, rating, comment, created_at, updated_at
FROM course_reviews;

SELECT
    (SELECT COUNT(*) FROM course_reviews) AS original_count,
    (SELECT COUNT(*) FROM course_reviews_new) AS staged_count,
    (SELECT COALESCE(MAX(id), 0) FROM course_reviews) AS original_max_id,
    (SELECT COALESCE(MAX(id), 0) FROM course_reviews_new) AS staged_max_id;

RENAME TABLE
    course_reviews TO course_reviews_backup,
    course_reviews_new TO course_reviews;


-- ============================================================================
-- SECTION 3: GROUP B REPAIRS (Missing BOTH PRIMARY KEY and AUTO_INCREMENT)
-- Run ONLY after confirming Section 1C invalid/duplicate ID checks = 0 / empty.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 3.1 `quiz_attempts` + `quiz_answers` (swapped atomically together)
--   * `quiz_attempts`: restores PRIMARY KEY (`id`) and AUTO_INCREMENT,
--     preserving DEFAULT CHARSET=utf8mb4.
--   * `quiz_answers`: restores PRIMARY KEY (`id`) and AUTO_INCREMENT,
--     preserving utf8mb4_general_ci. Does NOT add UNIQUE (attempt_id, question_id).
-- ----------------------------------------------------------------------------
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

RENAME TABLE
    quiz_answers TO quiz_answers_backup,
    quiz_answers_new TO quiz_answers,
    quiz_attempts TO quiz_attempts_backup,
    quiz_attempts_new TO quiz_attempts;

-- ----------------------------------------------------------------------------
-- 3.2 `questions`
-- ----------------------------------------------------------------------------
CREATE TABLE questions_new (
    id INT NOT NULL AUTO_INCREMENT,
    quiz_id INT NOT NULL,
    question_text TEXT NOT NULL,
    question_type ENUM('multiple_choice', 'true_false', 'short_answer') NOT NULL,
    options LONGTEXT CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL,
    correct_answer TEXT NOT NULL,
    explanation TEXT DEFAULT NULL,
    points DECIMAL(5,2) DEFAULT 1.00,
    question_order INT DEFAULT 1,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

INSERT INTO questions_new (
    id, quiz_id, question_text, question_type, options, correct_answer,
    explanation, points, question_order, created_at
)
SELECT
    id, quiz_id, question_text, question_type, options, correct_answer,
    explanation, points, question_order, created_at
FROM questions;

SELECT
    (SELECT COUNT(*) FROM questions) AS original_count,
    (SELECT COUNT(*) FROM questions_new) AS staged_count,
    (SELECT COALESCE(MAX(id), 0) FROM questions) AS original_max_id,
    (SELECT COALESCE(MAX(id), 0) FROM questions_new) AS staged_max_id;

RENAME TABLE
    questions TO questions_backup,
    questions_new TO questions;

-- ----------------------------------------------------------------------------
-- 3.3 `password_reset_tokens`
-- ----------------------------------------------------------------------------
CREATE TABLE password_reset_tokens_new (
    id INT NOT NULL AUTO_INCREMENT,
    user_id INT NOT NULL,
    purpose ENUM('password_reset_otp', 'password_reset_auth') NOT NULL DEFAULT 'password_reset_otp',
    token_hash VARCHAR(255) NOT NULL,
    expires_at DATETIME NOT NULL,
    used_at DATETIME DEFAULT NULL,
    verified_at DATETIME DEFAULT NULL,
    attempts INT NOT NULL DEFAULT 0,
    max_attempts INT NOT NULL DEFAULT 5,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

INSERT INTO password_reset_tokens_new (
    id, user_id, purpose, token_hash, expires_at, used_at,
    verified_at, attempts, max_attempts, created_at
)
SELECT
    id, user_id, purpose, token_hash, expires_at, used_at,
    verified_at, attempts, max_attempts, created_at
FROM password_reset_tokens;

SELECT
    (SELECT COUNT(*) FROM password_reset_tokens) AS original_count,
    (SELECT COUNT(*) FROM password_reset_tokens_new) AS staged_count,
    (SELECT COALESCE(MAX(id), 0) FROM password_reset_tokens) AS original_max_id,
    (SELECT COALESCE(MAX(id), 0) FROM password_reset_tokens_new) AS staged_max_id;

RENAME TABLE
    password_reset_tokens TO password_reset_tokens_backup,
    password_reset_tokens_new TO password_reset_tokens;


-- ============================================================================
-- SECTION 4: POST-SWAP ALLOCATOR REBASE & VERIFICATION
-- Execute ALL of Section 4 AFTER all 14 tables have been swapped cleanly and
-- WHILE Render remains SUSPENDED.
-- ============================================================================

-- 4A. Confirm ALL 16 application tables now have `COLUMN_KEY = 'PRI'`,
--     `EXTRA = 'auto_increment'`, and preserved collations.
SELECT
    t.TABLE_NAME,
    t.TABLE_COLLATION,
    c.COLUMN_TYPE,
    c.IS_NULLABLE,
    c.COLUMN_KEY,
    c.EXTRA
FROM information_schema.TABLES t
JOIN information_schema.COLUMNS c
    ON c.TABLE_SCHEMA = t.TABLE_SCHEMA
   AND c.TABLE_NAME = t.TABLE_NAME
   AND c.COLUMN_NAME = 'id'
WHERE t.TABLE_SCHEMA = DATABASE()
  AND t.TABLE_TYPE = 'BASE TABLE'
  AND t.TABLE_NAME NOT LIKE '%\_backup'
ORDER BY t.TABLE_NAME;

-- 4B. POST-SWAP TiDB ALLOCATOR REBASE & `NEXT_ROW_ID` VERIFICATION
--     Do NOT run these inside Sections 2 or 3; run ONLY after all 14 renames
--     have succeeded and while Render remains suspended.
--
--     Step 1: Clear cached auto-increment IDs and rebase TiDB's allocator after
--             explicit-ID copying (`INSERT ... SELECT`) on all 14 repaired tables:
ALTER TABLE categories AUTO_INCREMENT = 0;
ALTER TABLE certificates AUTO_INCREMENT = 0;
ALTER TABLE course_reviews AUTO_INCREMENT = 0;
ALTER TABLE courses AUTO_INCREMENT = 0;
ALTER TABLE enrollments AUTO_INCREMENT = 0;
ALTER TABLE exercise_submissions AUTO_INCREMENT = 0;
ALTER TABLE exercises AUTO_INCREMENT = 0;
ALTER TABLE lesson_progress AUTO_INCREMENT = 0;
ALTER TABLE lessons AUTO_INCREMENT = 0;
ALTER TABLE modules AUTO_INCREMENT = 0;
ALTER TABLE quiz_attempts AUTO_INCREMENT = 0;
ALTER TABLE quiz_answers AUTO_INCREMENT = 0;
ALTER TABLE questions AUTO_INCREMENT = 0;
ALTER TABLE password_reset_tokens AUTO_INCREMENT = 0;

--     Step 2: Capture current MAX(id) per table for direct comparison against Step 3:
SELECT
    'categories' AS tbl, COALESCE(MAX(id), 0) AS current_max_id FROM categories
    UNION ALL SELECT 'certificates',          COALESCE(MAX(id), 0) FROM certificates
    UNION ALL SELECT 'course_reviews',        COALESCE(MAX(id), 0) FROM course_reviews
    UNION ALL SELECT 'courses',               COALESCE(MAX(id), 0) FROM courses
    UNION ALL SELECT 'enrollments',           COALESCE(MAX(id), 0) FROM enrollments
    UNION ALL SELECT 'exercise_submissions',  COALESCE(MAX(id), 0) FROM exercise_submissions
    UNION ALL SELECT 'exercises',             COALESCE(MAX(id), 0) FROM exercises
    UNION ALL SELECT 'lesson_progress',       COALESCE(MAX(id), 0) FROM lesson_progress
    UNION ALL SELECT 'lessons',               COALESCE(MAX(id), 0) FROM lessons
    UNION ALL SELECT 'modules',               COALESCE(MAX(id), 0) FROM modules
    UNION ALL SELECT 'quiz_attempts',         COALESCE(MAX(id), 0) FROM quiz_attempts
    UNION ALL SELECT 'quiz_answers',          COALESCE(MAX(id), 0) FROM quiz_answers
    UNION ALL SELECT 'questions',             COALESCE(MAX(id), 0) FROM questions
    UNION ALL SELECT 'password_reset_tokens', COALESCE(MAX(id), 0) FROM password_reset_tokens;

--     Step 3: Inspect the live TiDB allocator state for each of the 14 tables.
--     OPERATOR INSPECTION CRITERIA FOR EACH `SHOW TABLE ... NEXT_ROW_ID` OUTPUT:
--       1. `COLUMN_NAME` must report `id` (and `ID_TYPE` must indicate the
--          `AUTO_INCREMENT` allocator rather than `_tidb_rowid`).
--       2. `NEXT_GLOBAL_ROW_ID` must be STRICTLY GREATER THAN that table's
--          `current_max_id` from Step 2 (and never NULL or `<= current_max_id`).
--       3. Do NOT expect `NEXT_GLOBAL_ROW_ID` to equal `MAX(id) + 1`: TiDB
--          allocates auto-increment IDs in distributed batches, so larger values
--          and gaps between inserted IDs are completely normal.
--       4. Do NOT run any synthetic test INSERT or delete test rows.
SHOW TABLE categories NEXT_ROW_ID;
SHOW TABLE certificates NEXT_ROW_ID;
SHOW TABLE course_reviews NEXT_ROW_ID;
SHOW TABLE courses NEXT_ROW_ID;
SHOW TABLE enrollments NEXT_ROW_ID;
SHOW TABLE exercise_submissions NEXT_ROW_ID;
SHOW TABLE exercises NEXT_ROW_ID;
SHOW TABLE lesson_progress NEXT_ROW_ID;
SHOW TABLE lessons NEXT_ROW_ID;
SHOW TABLE modules NEXT_ROW_ID;
SHOW TABLE quiz_attempts NEXT_ROW_ID;
SHOW TABLE quiz_answers NEXT_ROW_ID;
SHOW TABLE questions NEXT_ROW_ID;
SHOW TABLE password_reset_tokens NEXT_ROW_ID;

-- 4C. Confirm 100% row-count parity between every live table and its `*_backup`
SELECT
    'categories' AS tbl, (SELECT COUNT(*) FROM categories) AS live_cnt, (SELECT COUNT(*) FROM categories_backup) AS backup_cnt
UNION ALL SELECT 'certificates',          (SELECT COUNT(*) FROM certificates),          (SELECT COUNT(*) FROM certificates_backup)
UNION ALL SELECT 'course_reviews',        (SELECT COUNT(*) FROM course_reviews),        (SELECT COUNT(*) FROM course_reviews_backup)
UNION ALL SELECT 'courses',               (SELECT COUNT(*) FROM courses),               (SELECT COUNT(*) FROM courses_backup)
UNION ALL SELECT 'enrollments',           (SELECT COUNT(*) FROM enrollments),           (SELECT COUNT(*) FROM enrollments_backup)
UNION ALL SELECT 'exercise_submissions',  (SELECT COUNT(*) FROM exercise_submissions),  (SELECT COUNT(*) FROM exercise_submissions_backup)
UNION ALL SELECT 'exercises',             (SELECT COUNT(*) FROM exercises),             (SELECT COUNT(*) FROM exercises_backup)
UNION ALL SELECT 'lesson_progress',       (SELECT COUNT(*) FROM lesson_progress),       (SELECT COUNT(*) FROM lesson_progress_backup)
UNION ALL SELECT 'lessons',               (SELECT COUNT(*) FROM lessons),               (SELECT COUNT(*) FROM lessons_backup)
UNION ALL SELECT 'modules',               (SELECT COUNT(*) FROM modules),               (SELECT COUNT(*) FROM modules_backup)
UNION ALL SELECT 'quiz_attempts',         (SELECT COUNT(*) FROM quiz_attempts),         (SELECT COUNT(*) FROM quiz_attempts_backup)
UNION ALL SELECT 'quiz_answers',          (SELECT COUNT(*) FROM quiz_answers),          (SELECT COUNT(*) FROM quiz_answers_backup)
UNION ALL SELECT 'questions',             (SELECT COUNT(*) FROM questions),             (SELECT COUNT(*) FROM questions_backup)
UNION ALL SELECT 'password_reset_tokens', (SELECT COUNT(*) FROM password_reset_tokens), (SELECT COUNT(*) FROM password_reset_tokens_backup);

-- 4D. Verify exact production indexes across all 14 repaired tables.
--     Part 1 checks exact index names & counts (confirming PRIMARY only for
--     `questions`, `quiz_attempts`, `quiz_answers`, and `password_reset_tokens`).
--     Part 2 requires verifying exact `COLUMN_NAME`, `SEQ_IN_INDEX` (column
--     order, especially on composite indexes), and `NON_UNIQUE` (`0` for
--     PRIMARY/UNIQUE, `1` for non-unique KEY) against the Section 1B
--     confirmed production DDL. No new indexes or unique constraints may exist.
SELECT
    e.tbl AS table_name,
    e.expected_indexes,
    COALESCE(GROUP_CONCAT(DISTINCT s.INDEX_NAME ORDER BY LOWER(s.INDEX_NAME), s.INDEX_NAME SEPARATOR ', '), '') AS actual_indexes,
    COUNT(DISTINCT s.INDEX_NAME) AS index_count,
    CASE
        WHEN COALESCE(GROUP_CONCAT(DISTINCT s.INDEX_NAME ORDER BY LOWER(s.INDEX_NAME), s.INDEX_NAME SEPARATOR ', '), '') = e.expected_indexes
            THEN 'OK'
        ELSE 'MISMATCH'
    END AS index_audit_status
FROM (
    SELECT 'categories' AS tbl, 'name, PRIMARY, slug' AS expected_indexes
    UNION ALL SELECT 'certificates',          'certificate_code, course_id, PRIMARY, student_id'
    UNION ALL SELECT 'course_reviews',        'course_id, PRIMARY, student_id'
    UNION ALL SELECT 'courses',               'category_id, instructor_id, PRIMARY, slug'
    UNION ALL SELECT 'enrollments',           'course_id, PRIMARY, student_id'
    UNION ALL SELECT 'exercise_submissions',  'exercise_id, PRIMARY, student_id'
    UNION ALL SELECT 'exercises',             'lesson_id, PRIMARY'
    UNION ALL SELECT 'lesson_progress',       'enrollment_id, lesson_id, PRIMARY'
    UNION ALL SELECT 'lessons',               'module_id, PRIMARY'
    UNION ALL SELECT 'modules',               'course_id, PRIMARY'
    UNION ALL SELECT 'quiz_attempts',         'PRIMARY'
    UNION ALL SELECT 'quiz_answers',          'PRIMARY'
    UNION ALL SELECT 'questions',             'PRIMARY'
    UNION ALL SELECT 'password_reset_tokens', 'PRIMARY'
) e
LEFT JOIN information_schema.STATISTICS s
    ON s.TABLE_SCHEMA = DATABASE()
   AND s.TABLE_NAME = e.tbl
GROUP BY e.tbl, e.expected_indexes
ORDER BY (index_audit_status = 'OK'), e.tbl;

-- Part 2 — Operator MUST inspect every row below against Section 1B DDL:
--   * Verify `INDEX_NAME`
--   * Verify `NON_UNIQUE` (0 = UNIQUE/PRIMARY, 1 = non-unique KEY)
--   * Verify `SEQ_IN_INDEX` (column position inside multi-column indexes)
--   * Verify `COLUMN_NAME`
SELECT
    TABLE_NAME,
    INDEX_NAME,
    NON_UNIQUE,
    SEQ_IN_INDEX,
    COLUMN_NAME
FROM information_schema.STATISTICS
WHERE TABLE_SCHEMA = DATABASE()
  AND TABLE_NAME IN (
      'categories', 'certificates', 'course_reviews', 'courses', 'enrollments',
      'exercise_submissions', 'exercises', 'lesson_progress', 'lessons', 'modules',
      'quiz_attempts', 'quiz_answers', 'questions', 'password_reset_tokens'
  )
ORDER BY TABLE_NAME, INDEX_NAME, SEQ_IN_INDEX;

-- Resume the Render backend service ONLY after all Section 4 checks (4A-4D) pass.


-- ============================================================================
-- SECTION 5: SAFE ROLLBACK & POST-VERIFICATION CLEANUP PROCEDURE
--
-- ROLLBACK RULES:
--   1. Suspend the Render backend service before running any rollback.
--   2. Never DROP `*_backup` tables during rollback; move failed live tables
--      aside as `*_failed_attempt` so both states remain inspectable.
--   3. If Section 1B `KEY_COLUMN_USAGE` revealed any foreign keys on your live
--      database, wrap the rollback swaps in `SET FOREIGN_KEY_CHECKS = 0;` ...
--      `SET FOREIGN_KEY_CHECKS = 1;` or swap parent/child pairs together.
-- ============================================================================
/*
-- Uncomment if rolling back:
-- SET FOREIGN_KEY_CHECKS = 0;

RENAME TABLE
    categories TO categories_failed_attempt,
    categories_backup TO categories;

RENAME TABLE
    courses TO courses_failed_attempt,
    courses_backup TO courses;

RENAME TABLE
    modules TO modules_failed_attempt,
    modules_backup TO modules;

RENAME TABLE
    lessons TO lessons_failed_attempt,
    lessons_backup TO lessons;

RENAME TABLE
    enrollments TO enrollments_failed_attempt,
    enrollments_backup TO enrollments;

RENAME TABLE
    lesson_progress TO lesson_progress_failed_attempt,
    lesson_progress_backup TO lesson_progress;

RENAME TABLE
    exercises TO exercises_failed_attempt,
    exercises_backup TO exercises;

RENAME TABLE
    exercise_submissions TO exercise_submissions_failed_attempt,
    exercise_submissions_backup TO exercise_submissions;

RENAME TABLE
    certificates TO certificates_failed_attempt,
    certificates_backup TO certificates;

RENAME TABLE
    course_reviews TO course_reviews_failed_attempt,
    course_reviews_backup TO course_reviews;

RENAME TABLE
    quiz_answers TO quiz_answers_failed_attempt,
    quiz_answers_backup TO quiz_answers,
    quiz_attempts TO quiz_attempts_failed_attempt,
    quiz_attempts_backup TO quiz_attempts;

RENAME TABLE
    questions TO questions_failed_attempt,
    questions_backup TO questions;

RENAME TABLE
    password_reset_tokens TO password_reset_tokens_failed_attempt,
    password_reset_tokens_backup TO password_reset_tokens;

-- SET FOREIGN_KEY_CHECKS = 1;
*/

-- OPTIONAL BACKUP CLEANUP (DO NOT RUN DURING MIGRATION):
-- Run ONLY after production verification has passed and the platform has run
-- cleanly in production (all 14 live flows verified).
/*
DROP TABLE IF EXISTS categories_backup;
DROP TABLE IF EXISTS certificates_backup;
DROP TABLE IF EXISTS course_reviews_backup;
DROP TABLE IF EXISTS courses_backup;
DROP TABLE IF EXISTS enrollments_backup;
DROP TABLE IF EXISTS exercise_submissions_backup;
DROP TABLE IF EXISTS exercises_backup;
DROP TABLE IF EXISTS lesson_progress_backup;
DROP TABLE IF EXISTS lessons_backup;
DROP TABLE IF EXISTS modules_backup;
DROP TABLE IF EXISTS quiz_answers_backup;
DROP TABLE IF EXISTS quiz_attempts_backup;
DROP TABLE IF EXISTS questions_backup;
DROP TABLE IF EXISTS password_reset_tokens_backup;
*/
