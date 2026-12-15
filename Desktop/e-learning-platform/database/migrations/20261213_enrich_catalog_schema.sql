-- Safe, non-destructive schema enhancement for LearnHub catalog, quiz explanations, and exercise hints
-- Preserves all existing tables, records, foreign keys, and user accounts.

ALTER TABLE categories
    ADD COLUMN slug VARCHAR(120) NULL UNIQUE AFTER name,
    ADD COLUMN image_url VARCHAR(500) NULL AFTER description,
    ADD COLUMN is_active TINYINT(1) NOT NULL DEFAULT 1 AFTER image_url;

ALTER TABLE courses
    ADD COLUMN slug VARCHAR(200) NULL UNIQUE AFTER title,
    ADD COLUMN short_summary VARCHAR(300) NULL AFTER slug,
    ADD COLUMN prerequisites TEXT NULL AFTER objectives;

ALTER TABLE questions
    ADD COLUMN explanation TEXT NULL AFTER correct_answer;

ALTER TABLE exercises
    ADD COLUMN marks INT NOT NULL DEFAULT 10 AFTER difficulty,
    ADD COLUMN hints TEXT NULL AFTER expected_output;
