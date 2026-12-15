const path = require("path");
require("dotenv").config({ path: path.resolve(__dirname, "..", ".env") });
const db = require("../config/db");
const { WEB_AND_LANG_COURSES } = require("./data/webAndLangCourses");
const { DATA_AI_SEC_MOB_COURSES } = require("./data/dataAiSecMobCourses");

const SEED_CATEGORIES = [
    {
        name: "Web Development",
        slug: "web-development",
        image_url: "/images/categories/web-development.svg",
        description:
            "Build responsive websites and full-stack web applications using semantic HTML5, modern CSS, JavaScript, React, and Express APIs."
    },
    {
        name: "Programming Languages",
        slug: "programming-languages",
        image_url: "/images/categories/programming-languages.svg",
        description:
            "Strengthen algorithmic thinking, clean syntax mastery, and object-oriented design in Python, Java, and modern scripting languages."
    },
    {
        name: "Database Management",
        slug: "database-management",
        image_url: "/images/categories/database-management.svg",
        description:
            "Model normalized relational tables in MySQL and scalable document schemas in MongoDB with indexing, joins, and transactions."
    },
    {
        name: "Artificial Intelligence",
        slug: "artificial-intelligence",
        image_url: "/images/categories/artificial-intelligence.svg",
        description:
            "Understand search algorithms, probabilistic reasoning, supervised machine learning, and honest model evaluation."
    },
    {
        name: "Cybersecurity",
        slug: "cybersecurity",
        image_url: "/images/categories/cybersecurity.svg",
        description:
            "Apply the CIA triad, cryptographic password hashing, TLS transport safety, and OWASP application defenses."
    },
    {
        name: "Mobile App Development",
        slug: "mobile-app-development",
        image_url: "/images/categories/mobile-app-development.svg",
        description:
            "Create cross-platform iOS and Android interfaces using React Native layouts, virtualized lists, navigation, and REST APIs."
    }
];

const createCounters = () => ({
    categories: { inserted: 0, updated: 0, skipped: 0 },
    courses: { inserted: 0, updated: 0, skipped: 0 },
    modules: { inserted: 0, updated: 0, skipped: 0 },
    lessons: { inserted: 0, updated: 0, skipped: 0 },
    exercises: { inserted: 0, updated: 0, skipped: 0 },
    quizzes: { inserted: 0, updated: 0, skipped: 0 },
    questions: { inserted: 0, updated: 0, skipped: 0 }
});

async function seedCatalog() {
    const connection = await db.getConnection();
    const stats = createCounters();

    try {
        await connection.beginTransaction();

        // 1. Reuse existing instructor accounts safely without creating plain-text users
        const [instructors] = await connection.query(
            "SELECT id, name FROM users WHERE role = 'instructor' ORDER BY id ASC"
        );
        const [admins] = await connection.query(
            "SELECT id, name FROM users WHERE role = 'admin' ORDER BY id ASC"
        );

        if (instructors.length === 0) {
            throw new Error(
                "No instructor account found in users table. Create or assign at least one instructor before running seedContent.js."
            );
        }

        console.log(
            `Using ${instructors.length} existing instructor account(s) (primary ID=${instructors[0].id}${
                admins[0] ? `, admin ID=${admins[0].id}` : ""
            }).`
        );

        // 2. Seed Categories idempotently by slug or name
        const categoryIdBySlug = new Map();
        for (const cat of SEED_CATEGORIES) {
            const [existing] = await connection.query(
                "SELECT id, name, slug, description, image_url, is_active FROM categories WHERE slug = ? OR LOWER(name) = LOWER(?) LIMIT 1",
                [cat.slug, cat.name]
            );

            if (existing.length > 0) {
                const row = existing[0];
                categoryIdBySlug.set(cat.slug, row.id);

                const needsUpdate =
                    row.slug !== cat.slug ||
                    !row.image_url ||
                    !row.description ||
                    Number(row.is_active) !== 1;

                if (needsUpdate) {
                    await connection.query(
                        `UPDATE categories
                         SET slug = ?, description = ?, image_url = ?, is_active = 1
                         WHERE id = ?`,
                        [cat.slug, cat.description, cat.image_url, row.id]
                    );
                    stats.categories.updated += 1;
                } else {
                    stats.categories.skipped += 1;
                }
            } else {
                const [ins] = await connection.query(
                    `INSERT INTO categories (name, slug, description, image_url, is_active)
                     VALUES (?, ?, ?, ?, 1)`,
                    [cat.name, cat.slug, cat.description, cat.image_url]
                );
                categoryIdBySlug.set(cat.slug, ins.insertId);
                stats.categories.inserted += 1;
            }
        }

        // 3. Seed all 12 Courses + Modules + Lessons + Exercises + Quizzes + Questions
        const ALL_COURSES = [...WEB_AND_LANG_COURSES, ...DATA_AI_SEC_MOB_COURSES];

        for (let cIdx = 0; cIdx < ALL_COURSES.length; cIdx++) {
            const courseSpec = ALL_COURSES[cIdx];
            const categoryId = categoryIdBySlug.get(courseSpec.categorySlug);
            const assignedInstructor = instructors[cIdx % instructors.length];

            const [existingCourses] = await connection.query(
                "SELECT id, slug, short_summary, prerequisites, thumbnail_url, is_published, category_id FROM courses WHERE slug = ? OR LOWER(title) = LOWER(?) LIMIT 1",
                [courseSpec.slug, courseSpec.title]
            );

            let courseId;
            if (existingCourses.length > 0) {
                const row = existingCourses[0];
                courseId = row.id;

                const needsUpdate =
                    row.slug !== courseSpec.slug ||
                    !row.short_summary ||
                    !row.prerequisites ||
                    row.thumbnail_url !== courseSpec.thumbnail_url ||
                    Number(row.category_id) !== Number(categoryId) ||
                    Number(row.is_published) !== 1;

                if (needsUpdate) {
                    await connection.query(
                        `UPDATE courses
                         SET category_id = ?, slug = ?, short_summary = ?, description = ?, difficulty = ?,
                             thumbnail_url = ?, objectives = ?, prerequisites = ?, duration_minutes = ?, is_published = 1
                         WHERE id = ?`,
                        [
                            categoryId,
                            courseSpec.slug,
                            courseSpec.short_summary,
                            courseSpec.description,
                            courseSpec.difficulty,
                            courseSpec.thumbnail_url,
                            courseSpec.objectives,
                            courseSpec.prerequisites,
                            courseSpec.duration_minutes,
                            courseId
                        ]
                    );
                    stats.courses.updated += 1;
                } else {
                    stats.courses.skipped += 1;
                }
            } else {
                const [insCourse] = await connection.query(
                    `INSERT INTO courses
                     (category_id, instructor_id, title, slug, short_summary, description, difficulty,
                      thumbnail_url, objectives, prerequisites, duration_minutes, is_published)
                     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)`,
                    [
                        categoryId,
                        assignedInstructor.id,
                        courseSpec.title,
                        courseSpec.slug,
                        courseSpec.short_summary,
                        courseSpec.description,
                        courseSpec.difficulty,
                        courseSpec.thumbnail_url,
                        courseSpec.objectives,
                        courseSpec.prerequisites,
                        courseSpec.duration_minutes
                    ]
                );
                courseId = insCourse.insertId;
                stats.courses.inserted += 1;
            }

            // Modules & Lessons
            const lessonIdByTitle = new Map();
            for (let mIdx = 0; mIdx < courseSpec.modules.length; mIdx++) {
                const modSpec = courseSpec.modules[mIdx];
                const [existingMods] = await connection.query(
                    "SELECT id, description, module_order FROM modules WHERE course_id = ? AND LOWER(title) = LOWER(?) LIMIT 1",
                    [courseId, modSpec.title]
                );

                let moduleId;
                if (existingMods.length > 0) {
                    moduleId = existingMods[0].id;
                    if (!existingMods[0].description && modSpec.description) {
                        await connection.query(
                            "UPDATE modules SET description = ?, module_order = ? WHERE id = ?",
                            [modSpec.description, mIdx + 1, moduleId]
                        );
                        stats.modules.updated += 1;
                    } else {
                        stats.modules.skipped += 1;
                    }
                } else {
                    const [insMod] = await connection.query(
                        `INSERT INTO modules (course_id, title, description, module_order)
                         VALUES (?, ?, ?, ?)`,
                        [courseId, modSpec.title, modSpec.description || null, mIdx + 1]
                    );
                    moduleId = insMod.insertId;
                    stats.modules.inserted += 1;
                }

                for (let lIdx = 0; lIdx < modSpec.lessons.length; lIdx++) {
                    const lessonSpec = modSpec.lessons[lIdx];
                    const [existingLessons] = await connection.query(
                        "SELECT id, content, duration_minutes FROM lessons WHERE module_id = ? AND LOWER(title) = LOWER(?) LIMIT 1",
                        [moduleId, lessonSpec.title]
                    );

                    let lessonId;
                    if (existingLessons.length > 0) {
                        lessonId = existingLessons[0].id;
                        if (!existingLessons[0].content || existingLessons[0].content !== lessonSpec.content) {
                            await connection.query(
                                `UPDATE lessons
                                 SET content = ?, lesson_order = ?, duration_minutes = ?
                                 WHERE id = ?`,
                                [
                                    lessonSpec.content,
                                    lIdx + 1,
                                    lessonSpec.duration_minutes || 20,
                                    lessonId
                                ]
                            );
                            stats.lessons.updated += 1;
                        } else {
                            stats.lessons.skipped += 1;
                        }
                    } else {
                        const [insLesson] = await connection.query(
                            `INSERT INTO lessons (module_id, title, content, lesson_order, duration_minutes)
                             VALUES (?, ?, ?, ?, ?)`,
                            [
                                moduleId,
                                lessonSpec.title,
                                lessonSpec.content,
                                lIdx + 1,
                                lessonSpec.duration_minutes || 20
                            ]
                        );
                        lessonId = insLesson.insertId;
                        stats.lessons.inserted += 1;
                    }

                    lessonIdByTitle.set(lessonSpec.title.trim().toLowerCase(), lessonId);
                }
            }

            // Practical Coding Exercises linked to target lessons
            for (const exSpec of courseSpec.exercises || []) {
                const targetLessonId = lessonIdByTitle.get(
                    exSpec.lessonTitle.trim().toLowerCase()
                );
                if (!targetLessonId) {
                    throw new Error(
                        `Missing lesson "${exSpec.lessonTitle}" for exercise "${exSpec.title}" in course "${courseSpec.title}".`
                    );
                }

                const [existingEx] = await connection.query(
                    "SELECT id, marks, hints FROM exercises WHERE lesson_id = ? AND LOWER(title) = LOWER(?) LIMIT 1",
                    [targetLessonId, exSpec.title]
                );

                if (existingEx.length > 0) {
                    const row = existingEx[0];
                    if (row.hints !== (exSpec.hints || null) || Number(row.marks) !== Number(exSpec.marks || 10)) {
                        await connection.query(
                            `UPDATE exercises
                             SET instructions = ?, starter_code = ?, expected_output = ?, difficulty = ?,
                                 marks = ?, hints = ?, test_cases = ?
                             WHERE id = ?`,
                            [
                                exSpec.instructions,
                                exSpec.starter_code,
                                exSpec.expected_output || null,
                                exSpec.difficulty || "easy",
                                exSpec.marks || 10,
                                exSpec.hints || null,
                                JSON.stringify(exSpec.test_cases),
                                row.id
                            ]
                        );
                        stats.exercises.updated += 1;
                    } else {
                        stats.exercises.skipped += 1;
                    }
                } else {
                    await connection.query(
                        `INSERT INTO exercises
                         (lesson_id, title, instructions, starter_code, expected_output, difficulty, marks, hints, test_cases)
                         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
                        [
                            targetLessonId,
                            exSpec.title,
                            exSpec.instructions,
                            exSpec.starter_code,
                            exSpec.expected_output || null,
                            exSpec.difficulty || "easy",
                            exSpec.marks || 10,
                            exSpec.hints || null,
                            JSON.stringify(exSpec.test_cases)
                        ]
                    );
                    stats.exercises.inserted += 1;
                }
            }

            // Quizzes & Questions (Module quizzes + Final assessment)
            for (const quizSpec of courseSpec.quizzes || []) {
                const [existingQuizzes] = await connection.query(
                    "SELECT id, is_published, passing_score, time_limit_minutes FROM quizzes WHERE course_id = ? AND LOWER(title) = LOWER(?) LIMIT 1",
                    [courseId, quizSpec.title]
                );

                let quizId;
                if (existingQuizzes.length > 0) {
                    quizId = existingQuizzes[0].id;
                    if (Number(existingQuizzes[0].is_published) !== 1) {
                        await connection.query(
                            "UPDATE quizzes SET is_published = 1, description = ?, passing_score = ? WHERE id = ?",
                            [quizSpec.description || null, quizSpec.passing_score ?? 70, quizId]
                        );
                        stats.quizzes.updated += 1;
                    } else {
                        stats.quizzes.skipped += 1;
                    }
                } else {
                    const [insQuiz] = await connection.query(
                        `INSERT INTO quizzes
                         (course_id, title, description, time_limit_minutes, passing_score, is_published)
                         VALUES (?, ?, ?, ?, ?, 1)`,
                        [
                            courseId,
                            quizSpec.title,
                            quizSpec.description || null,
                            quizSpec.time_limit_minutes || 15,
                            quizSpec.passing_score ?? 70
                        ]
                    );
                    quizId = insQuiz.insertId;
                    stats.quizzes.inserted += 1;
                }

                for (let qIdx = 0; qIdx < (quizSpec.questions || []).length; qIdx++) {
                    const qSpec = quizSpec.questions[qIdx];
                    const [existingQ] = await connection.query(
                        "SELECT id, explanation, points FROM questions WHERE quiz_id = ? AND question_text = ? LIMIT 1",
                        [quizId, qSpec.question_text]
                    );

                    if (existingQ.length > 0) {
                        const qRow = existingQ[0];
                        if (!qRow.explanation && qSpec.explanation) {
                            await connection.query(
                                "UPDATE questions SET explanation = ?, points = ? WHERE id = ?",
                                [qSpec.explanation, qSpec.points || 20, qRow.id]
                            );
                            stats.questions.updated += 1;
                        } else {
                            stats.questions.skipped += 1;
                        }
                    } else {
                        await connection.query(
                            `INSERT INTO questions
                             (quiz_id, question_text, question_type, options, correct_answer, explanation, points, question_order)
                             VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
                            [
                                quizId,
                                qSpec.question_text,
                                qSpec.question_type,
                                qSpec.options ? JSON.stringify(qSpec.options) : null,
                                String(qSpec.correct_answer),
                                qSpec.explanation || null,
                                qSpec.points || 20,
                                qIdx + 1
                            ]
                        );
                        stats.questions.inserted += 1;
                    }
                }
            }
        }

        await connection.commit();
        console.log("\nLearnHub Catalog Seeding Report (Transactional & Idempotent):");
        console.table(stats);
    } catch (err) {
        await connection.rollback();
        console.error("Seeding failed and rolled back safely:", err.message);
        process.exitCode = 1;
    } finally {
        connection.release();
        await db.end();
    }
}

seedCatalog();
