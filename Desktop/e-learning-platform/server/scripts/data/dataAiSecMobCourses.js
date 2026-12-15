const { makeLesson, qMcq, qTf, qShort } = require("./webAndLangCourses");

const DATA_AI_SEC_MOB_COURSES = [
    // 7. MySQL Database Mastery
    {
        title: "MySQL Database Mastery",
        slug: "mysql-database-mastery",
        categorySlug: "database-management",
        difficulty: "beginner",
        duration_minutes: 210,
        thumbnail_url: "/images/courses/mysql-database.jpg",
        short_summary: "Design normalized relational schemas, write analytical SQL queries, join tables accurately, and optimize indexes in MySQL.",
        description:
            "Build rock-solid relational database foundations with MySQL. From crafting normalized tables with primary and foreign keys to aggregating metrics with GROUP BY, combining datasets with INNER and LEFT JOINs, and ensuring ACID safety with transactions, you will gain practical backend database confidence.",
        objectives: [
            "Design normalized tables using primary keys, foreign keys, and appropriate MySQL data types",
            "Filter, sort, and aggregate records accurately with SELECT, WHERE, GROUP BY, and HAVING",
            "Combine multi-table datasets using INNER JOIN, LEFT JOIN, and relational aliases",
            "Protect data consistency using B-Tree indexes and SQL transactions"
        ].join("\n"),
        prerequisites: "Basic familiarity with spreadsheets or web applications is helpful, though no prior SQL knowledge is required.",
        modules: [
            {
                title: "Relational Schema & Tables",
                description: "Model real-world entities as structured tables with keys and referential constraints.",
                lessons: [
                    makeLesson(
                        "Relational Tables, Primary & Foreign Keys",
                        20,
                        ["Distinguish primary keys from foreign keys", "Choose exact MySQL column types such as INT, VARCHAR, and DECIMAL"],
                        "Relational databases organize information into rows and columns inside tables. Every table defines a unique Primary Key (`id`), while Foreign Keys reference rows in related tables so duplicated data stays eliminated.",
                        "sql",
                        `CREATE TABLE courses (\n  id INT AUTO_INCREMENT PRIMARY KEY,\n  title VARCHAR(160) NOT NULL,\n  category_id INT NOT NULL,\n  FOREIGN KEY (category_id) REFERENCES categories(id)\n);`,
                        ["Primary keys uniquely identify every row", "Foreign keys enforce valid parent-child links across tables"]
                    ),
                    makeLesson(
                        "CRUD Queries with INSERT, SELECT, UPDATE & DELETE",
                        20,
                        ["Insert rows safely with explicit column lists", "Scope UPDATE and DELETE statements strictly with WHERE clauses"],
                        "CRUD represents the four core persistence operations. Always specify target columns on `INSERT` and attach selective `WHERE` filters before running `UPDATE` or `DELETE` so unintended records are never altered.",
                        "sql",
                        `INSERT INTO categories (name, slug)\nVALUES ('Database Management', 'database-management');\n\nUPDATE courses SET is_published = 1 WHERE id = 7;`,
                        ["Never run UPDATE or DELETE without verifying the WHERE predicate", "Parameterized queries prevent SQL injection vulnerabilities"]
                    ),
                    makeLesson(
                        "Constraints & Schema Normalization",
                        20,
                        ["Apply NOT NULL, UNIQUE, and DEFAULT constraints", "Eliminate repeating columns into child tables"],
                        "Database constraints enforce business rules directly at the storage layer. Normalizing schemas up to Third Normal Form (3NF) stores each fact once so updates never leave conflicting copies.",
                        "sql",
                        `ALTER TABLE students\n  ADD CONSTRAINT uq_student_email UNIQUE (email),\n  MODIFY status VARCHAR(20) NOT NULL DEFAULT 'active';`,
                        ["Let the database enforce uniqueness and nullability", "Normalize multi-value attributes into dedicated related tables"]
                    )
                ]
            },
            {
                title: "Joins, Filtering & Aggregations",
                description: "Combine normalized tables and summarize metrics accurately using SQL clauses.",
                lessons: [
                    makeLesson(
                        "Combining Tables with INNER and LEFT JOIN",
                        25,
                        ["Choose INNER JOIN vs LEFT JOIN appropriately", "Alias joined columns for readable API results"],
                        "`INNER JOIN` returns rows matching in both tables, whereas `LEFT JOIN` keeps every row from the left table even when the right table has zero matches (useful for counting 0-enrollment courses).",
                        "sql",
                        `SELECT c.title, COUNT(e.id) AS enrollment_count\nFROM courses c\nLEFT JOIN enrollments e ON e.course_id = c.id\nGROUP BY c.id, c.title;`,
                        ["Use LEFT JOIN when unmatched left rows still matter", "Always specify explicit ON join conditions"]
                    ),
                    makeLesson(
                        "Grouping & Aggregate Functions",
                        20,
                        ["Calculate COUNT, SUM, AVG, and MAX aggregates", "Distinguish WHERE row filters from HAVING group filters"],
                        "`WHERE` filters individual rows before grouping occurs, while `HAVING` filters summary groups after `GROUP BY` aggregates have been computed.",
                        "sql",
                        `SELECT category_id, COUNT(*) AS published_total\nFROM courses\nWHERE is_published = 1\nGROUP BY category_id\nHAVING COUNT(*) >= 2;`,
                        ["Filter raw rows early with WHERE for faster query plans", "Use HAVING strictly for aggregate group thresholds"]
                    ),
                    makeLesson(
                        "Sorting, Pagination & Subqueries",
                        20,
                        ["Order and paginate large tables cleanly", "Use scalar or IN subqueries when deriving sets dynamically"],
                        "Combine `ORDER BY` with deterministic tie-breakers (`id DESC`) and `LIMIT / OFFSET` to serve fast paginated tables without skipping duplicate timestamps.",
                        "sql",
                        `SELECT id, title, difficulty\nFROM courses\nWHERE id IN (SELECT DISTINCT course_id FROM enrollments)\nORDER BY created_at DESC, id DESC\nLIMIT 12 OFFSET 0;`,
                        ["Include a unique column in ORDER BY for deterministic pagination", "Keep subqueries selective to avoid full table scans"]
                    )
                ]
            },
            {
                title: "Indexes & Transactions",
                description: "Speed up frequent lookups and guarantee multi-step write integrity.",
                lessons: [
                    makeLesson(
                        "Designing Indexes & Reading EXPLAIN Plans",
                        25,
                        ["Create single and composite B-Tree indexes", "Read EXPLAIN type and key columns"],
                        "Without indexes, MySQL scans entire tables row by row. Adding B-Tree indexes on foreign keys, slugs, and frequent filter columns cuts lookup latency dramatically.",
                        "sql",
                        `CREATE INDEX idx_courses_cat_pub ON courses (category_id, is_published);\nEXPLAIN SELECT id, title FROM courses WHERE category_id = 3 AND is_published = 1;`,
                        ["Put high-selectivity equality columns first in composite indexes", "Avoid over-indexing rarely queried columns because writes slow down"]
                    ),
                    makeLesson(
                        "ACID Transactions & Rollback Safety",
                        20,
                        ["Wrap multi-table updates in START TRANSACTION ... COMMIT", "Roll back cleanly on validation errors"],
                        "Transactions group interdependent SQL statements into an all-or-nothing atomic unit. If issuing a certificate fails halfway, rolling back leaves enrollment and audit records completely intact.",
                        "sql",
                        `START TRANSACTION;\nUPDATE enrollments SET status = 'completed', progress_percent = 100 WHERE id = 14;\nINSERT INTO certificates (student_id, course_id, certificate_code) VALUES (5, 7, 'CERT-901');\nCOMMIT;`,
                        ["Always wrap ROLLBACK inside try/catch blocks", "Keep transactions short to minimize row lock contention"]
                    ),
                    makeLesson(
                        "Query Security & Parameterized Statements",
                        20,
                        ["Prevent SQL injection via prepared placeholders", "Validate dynamic sort and filter inputs against allow-lists"],
                        "Never concatenate user strings directly into SQL queries. Prepared placeholders (`?`) send query structure separately from literal user parameters.",
                        "javascript",
                        `const [rows] = await db.query(\n  "SELECT id, title FROM courses WHERE category_id = ? AND is_published = ?",\n  [categoryId, 1]\n);`,
                        ["Prepared statements neutralize SQL injection completely", "Allow-list dynamic column names before interpolating ORDER BY"]
                    )
                ]
            }
        ],
        exercises: [
            {
                lessonTitle: "Combining Tables with INNER and LEFT JOIN",
                title: "Build an Interactive SQL Join Query Builder",
                difficulty: "easy",
                marks: 15,
                hints: "Assign sqlQuery using LEFT JOIN courses with enrollments and GROUP BY c.id.",
                instructions:
                    "In the `<script>` block, complete `buildCourseReportQuery()` so it returns a SQL query string using `LEFT JOIN enrollments` and `GROUP BY` to count enrollments per course, then display it inside `#query-output`.",
                starter_code: `<pre id="query-output"></pre>\n<script>\nfunction buildCourseReportQuery() {\n  // Return a SQL string using LEFT JOIN and GROUP BY\n  const sql = "";\n  return sql;\n}\ndocument.getElementById("query-output").textContent = buildCourseReportQuery();\n</script>`,
                expected_output: "Renders a valid LEFT JOIN + GROUP BY reporting query.",
                test_cases: [
                    { type: "js_contains", expected: "LEFT JOIN" },
                    { type: "js_contains", expected: "GROUP BY" },
                    { type: "js_contains", expected: "enrollments" }
                ]
            },
            {
                lessonTitle: "Designing Indexes & Reading EXPLAIN Plans",
                title: "Index & Pagination Statement Formatter",
                difficulty: "medium",
                marks: 20,
                hints: "Include CREATE INDEX and LIMIT inside getOptimizationSql().",
                instructions:
                    "Complete `getOptimizationSql()` in JavaScript to compose both a `CREATE INDEX` statement on `courses` and a paginated `SELECT` query using `ORDER BY` and `LIMIT`.",
                starter_code: `<div id="sql-preview"></div>\n<script>\nfunction getOptimizationSql() {\n  return \`\n    -- Write CREATE INDEX and SELECT ... ORDER BY ... LIMIT\n  \`;\n}\ndocument.getElementById("sql-preview").textContent = getOptimizationSql();\n</script>`,
                expected_output: "Outputs valid index DDL and deterministic paginated SELECT SQL.",
                test_cases: [
                    { type: "js_contains", expected: "CREATE INDEX" },
                    { type: "js_contains", expected: "ORDER BY" },
                    { type: "js_contains", expected: "LIMIT" }
                ]
            }
        ],
        quizzes: [
            {
                title: "Module 1 Quiz: Relational Schema & CRUD",
                description: "Check primary keys, foreign keys, constraints, and safe SQL writes.",
                time_limit_minutes: 15,
                passing_score: 70,
                questions: [
                    qMcq("Which constraint prevents two students from registering the same email address in MySQL?", ["NOT NULL", "UNIQUE", "DEFAULT", "CHECK"], "UNIQUE", "UNIQUE guarantees no duplicate values exist in that column across rows."),
                    qMcq("What happens when a FOREIGN KEY points to a non-existent parent row during INSERT?", ["MySQL auto-creates the parent row", "MySQL rejects the statement with a constraint error", "MySQL converts it to NULL silently", "MySQL drops the table"], "MySQL rejects the statement with a constraint error", "Foreign key referential integrity prevents orphan child records."),
                    qTf("Running DELETE FROM courses without a WHERE clause removes every row in the table.", "true", "Without WHERE, DELETE operates across the entire table."),
                    qMcq("Which keyword automatically increments integer primary keys when inserting rows?", ["AUTO_SEQUENCE", "AUTO_INCREMENT", "SERIAL_KEY", "NEXT_ID"], "AUTO_INCREMENT", "AUTO_INCREMENT generates sequential integer IDs in MySQL."),
                    qShort("Write the acronym for Create, Read, Update, and Delete database operations.", "CRUD", "CRUD summarizes the four basic persistent data operations.")
                ]
            },
            {
                title: "Module 2 Quiz: Joins & Aggregations",
                description: "Assess INNER JOIN, LEFT JOIN, GROUP BY, HAVING, and sorting mastery.",
                time_limit_minutes: 15,
                passing_score: 70,
                questions: [
                    qMcq("Which join preserves every course row even if zero students have enrolled?", ["INNER JOIN", "CROSS JOIN", "LEFT JOIN", "RIGHT JOIN"], "LEFT JOIN", "LEFT JOIN keeps all rows from the left (courses) table with NULLs for missing right rows."),
                    qMcq("Which SQL clause filters summarized groups after COUNT() or SUM() runs?", ["WHERE", "HAVING", "ORDER BY", "LIMIT"], "HAVING", "WHERE filters individual rows first; HAVING filters aggregated groups."),
                    qTf("Including id in ORDER BY alongside created_at avoids duplicate or skipped rows across pages.", "true", "A unique tie-breaker guarantees deterministic sort ordering."),
                    qMcq("Which aggregate function calculates the mean numerical value across grouped rows?", ["MEAN()", "AVG()", "MEDIAN()", "CALC()"], "AVG()", "SQL uses AVG(column) to compute arithmetic averages."),
                    qShort("Write the SQL keyword used to cap the number of returned rows per page.", "LIMIT", "LIMIT restricts result set size.")
                ]
            },
            {
                title: "Module 3 Quiz: Indexes & Transactions",
                description: "Verify index optimization, ACID transactions, and prepared statements.",
                time_limit_minutes: 15,
                passing_score: 70,
                questions: [
                    qMcq("Which command inspects the execution plan and index usage of a SELECT query?", ["ANALYZE SCHEMA", "EXPLAIN", "DESCRIBE PLAN", "INSPECT"], "EXPLAIN", "EXPLAIN reveals whether MySQL performs a full scan or uses an index."),
                    qMcq("Which SQL statement reverts uncommitted changes inside an active transaction?", ["UNDO", "CANCEL", "ROLLBACK", "REVERT"], "ROLLBACK", "ROLLBACK aborts the transaction and restores prior state."),
                    qTf("Prepared statement placeholders (?) protect SQL queries from string-concatenation injection.", "true", "Database drivers bind parameters safely without interpreting them as SQL syntax."),
                    qMcq("Which transaction property ensures all steps succeed together or none take effect?", ["Atomicity", "Scalability", "Portability", "Partitioning"], "Atomicity", "Atomicity guarantees all-or-nothing execution across a transaction."),
                    qShort("What command permanently saves all pending changes in a MySQL transaction?", "COMMIT", "COMMIT persists transaction modifications durably.")
                ]
            },
            {
                title: "Final Assessment: MySQL Database Mastery",
                description: "Comprehensive exam covering schema modeling, analytical SQL, indexing, and safety.",
                time_limit_minutes: 25,
                passing_score: 70,
                questions: [
                    qMcq("When modeling a one-to-many relationship between modules and lessons, where is the foreign key stored?", ["On the parent modules table", "On the child lessons table", "On categories", "In a JSON array only"], "On the child lessons table", "The many side (lessons) holds module_id referencing modules(id)."),
                    qMcq("Why should published courses be indexed together with category_id for catalog queries?", ["To compress images", "To accelerate filtered catalog lookups without full table scans", "To allow duplicate slugs", "To bypass foreign keys"], "To accelerate filtered catalog lookups without full table scans", "Composite indexes match common multi-column WHERE predicates efficiently."),
                    qTf("Using LEFT JOIN with COUNT(e.id) counts enrolled students accurately while returning 0 for empty courses.", "true", "COUNT(column) ignores NULLs generated by LEFT JOIN, yielding 0 accurately."),
                    qMcq("Which clause executes logically first among WHERE, GROUP BY, HAVING, and LIMIT?", ["LIMIT", "HAVING", "WHERE", "GROUP BY"], "WHERE", "MySQL filters rows with WHERE before grouping with GROUP BY."),
                    qShort("Write the keyword that prevents duplicate values from appearing in a SELECT output list.", "DISTINCT", "SELECT DISTINCT deduplicates returned rows.")
                ]
            }
        ]
    },

    // 8. MongoDB for Developers
    {
        title: "MongoDB for Developers",
        slug: "mongodb-for-developers",
        categorySlug: "database-management",
        difficulty: "intermediate",
        duration_minutes: 200,
        thumbnail_url: "/images/courses/mongodb-developers.jpg",
        short_summary: "Model flexible JSON/BSON documents, build aggregation pipelines, index nested fields, and power Node.js APIs with MongoDB.",
        description:
            "Learn how document-oriented databases differ from relational schemas and when embedding beats referencing. You will write expressive MongoDB queries, compose multi-stage Aggregation Framework pipelines, tune compound indexes, and integrate schema validation cleanly into application workflows.",
        objectives: [
            "Model BSON documents deciding effectively between embedded subdocuments and references",
            "Execute expressive CRUD operations with query operators ($in, $gte, $elemMatch) and update operators ($set, $push)",
            "Transform analytics data using $match, $group, $project, and $lookup aggregation stages",
            "Accelerate nested array and text queries using compound and multikey indexes"
        ].join("\n"),
        prerequisites: "Familiarity with JSON objects and basic JavaScript or backend APIs.",
        modules: [
            {
                title: "Document Modeling & BSON",
                description: "Understand collections, documents, ObjectIds, and embedding vs referencing trade-offs.",
                lessons: [
                    makeLesson(
                        "Collections, Documents & BSON Types",
                        20,
                        ["Compare SQL rows to BSON documents", "Understand immutable _id ObjectIds"],
                        "MongoDB stores records as binary JSON (BSON) documents inside collections, adding rich types like `ObjectId`, `Date`, and 64-bit integers while allowing flexible evolving fields.",
                        "javascript",
                        `const courseDoc = {\n  title: "MongoDB for Developers",\n  tags: ["nosql", "aggregation", "indexes"],\n  metrics: { lessons: 9, durationMinutes: 200 },\n  publishedAt: new Date()\n};`,
                        ["Every document gets a unique _id automatically", "Related small arrays can live inline cleanly"]
                    ),
                    makeLesson(
                        "Embedding vs Referencing Patterns",
                        25,
                        ["Embed bounded 1-to-few data accessed together", "Reference unbounded or independently queried collections"],
                        "Embed child data when two entities are always loaded together and stay bounded (such as quiz options). Reference separate collections by ID when items grow without bound (like course reviews).",
                        "javascript",
                        `// Reference pattern avoids 16MB document bloat\nawait db.collection("reviews").insertOne({\n  courseId: course._id,\n  studentId: user._id,\n  rating: 5\n});`,
                        ["Watch the 16MB BSON document limit when embedding", "Design schema around how your API reads data"]
                    ),
                    makeLesson(
                        "Document Schema Validation Rules",
                        20,
                        ["Enforce JSON Schema validators inside MongoDB collections", "Catch invalid payloads cleanly at write time"],
                        "Flexible does not mean unstructured. `$jsonSchema` validators enforce required keys, enum values, and types directly inside MongoDB.",
                        "javascript",
                        `db.createCollection("courses", {\n  validator: {\n    $jsonSchema: {\n      bsonType: "object",\n      required: ["title", "difficulty"],\n      properties: { difficulty: { enum: ["beginner", "intermediate", "advanced"] } }\n    }\n  }\n});`,
                        ["Combine app validation with $jsonSchema for defense in depth", "Use enums for predictable category or difficulty fields"]
                    )
                ]
            },
            {
                title: "Queries, Updates & Aggregation",
                description: "Filter arrays cleanly and run server-side analytics with aggregation pipelines.",
                lessons: [
                    makeLesson(
                        "Query Operators & Array Matching",
                        20,
                        ["Combine $gte, $in, and logical operators", "Match single array elements precisely with $elemMatch"],
                        "Query operators inspect nested subdocuments cleanly. When multiple conditions must hold on the exact same object inside an array, wrap predicates in `$elemMatch`.",
                        "javascript",
                        `await db.collection("courses").find({\n  difficulty: { $in: ["beginner", "intermediate"] },\n  modules: { $elemMatch: { order: 1, published: true } }\n}).toArray();`,
                        ["$elemMatch ensures conditions apply to the same array element", "Project only needed fields to cut network payloads"]
                    ),
                    makeLesson(
                        "Atomic Update Operators ($set, $inc, $push)",
                        20,
                        ["Update single fields with $set without replacing documents", "Increment counters atomically with $inc"],
                        "Passing raw objects without update operators risks overwriting fields; `$set`, `$inc`, `$push`, and `$addToSet` mutate targeted paths atomically.",
                        "javascript",
                        `await db.collection("courses").updateOne(\n  { slug: "mongodb-for-developers" },\n  { $inc: { enrollmentCount: 1 }, $addToSet: { tags: "database" } }\n);`,
                        ["$addToSet appends only if the value is not already present", "$inc prevents lost counter updates under concurrency"]
                    ),
                    makeLesson(
                        "Aggregation Pipeline Stages ($match, $group, $lookup)",
                        25,
                        ["Filter early with $match before grouping", "Summarize metrics with $group and $sum"],
                        "An aggregation pipeline streams documents sequentially through transformative stages. Filtering early with `$match` allows MongoDB to use collection indexes before `$group` runs.",
                        "javascript",
                        `await db.collection("enrollments").aggregate([\n  { $match: { status: "completed" } },\n  { $group: { _id: "$courseId", completions: { $sum: 1 } } },\n  { $sort: { completions: -1 } }\n]).toArray();`,
                        ["Place $match and $sort as early as possible in pipelines", "$lookup performs left outer collection joins when needed"]
                    )
                ]
            },
            {
                title: "Indexing & Production Patterns",
                description: "Design compound indexes following Equality-Sort-Range rules cleanly.",
                lessons: [
                    makeLesson(
                        "Single, Compound & Multikey Indexes",
                        25,
                        ["Index array fields via multikey indexing", "Order compound keys using Equality-Sort-Range (ESR)"],
                        "MongoDB creates multikey indexes seamlessly when indexing an array field. Compound index key order follows Equality fields first, Sort fields second, and Range predicates last.",
                        "javascript",
                        `await db.collection("courses").createIndex(\n  { categorySlug: 1, createdAt: -1, durationMinutes: 1 }\n);`,
                        ["ESR ordering lets one compound index support filter + sort", "Monitor index size in memory with stats"]
                    ),
                    makeLesson(
                        "Cursor Pagination with Indexed Anchors",
                        20,
                        ["Avoid slow large skip() offsets", "Paginate smoothly using _id or timestamp cursors"],
                        "On huge collections, `.skip(10000)` still scans and discards 10,000 index keys. Keyset cursor pagination filters with `{ _id: { $lt: lastId } }` for constant-time paging.",
                        "javascript",
                        `const nextPage = await db.collection("courses")\n  .find({ _id: { $lt: lastSeenId } })\n  .sort({ _id: -1 })\n  .limit(12)\n  .toArray();`,
                        ["Cursor pagination scales linearly regardless of page depth", "Always pair cursor queries with matching sort indexes"]
                    ),
                    makeLesson(
                        "Multi-Document ACID Transactions in Replica Sets",
                        25,
                        ["Start a ClientSession for multi-collection writes", "Commit or abort transactions cleanly on failure"],
                        "When transferring progress across two separate collections requires strict atomicity, MongoDB sessions coordinate multi-document transactions across replica sets.",
                        "javascript",
                        `const session = client.startSession();\nawait session.withTransaction(async () => {\n  await enrollCol.updateOne({ _id }, { $set: { completed: true } }, { session });\n  await certCol.insertOne({ studentId, courseId }, { session });\n});`,
                        ["Keep embedded documents single-write first so transactions stay rare", "Pass { session } to every operation inside withTransaction"]
                    )
                ]
            }
        ],
        exercises: [
            {
                lessonTitle: "Aggregation Pipeline Stages ($match, $group, $lookup)",
                title: "Build a MongoDB Completion Pipeline",
                difficulty: "medium",
                marks: 20,
                hints: "Include $match, $group, and $sort objects inside buildCompletionPipeline().",
                instructions:
                    "Complete `buildCompletionPipeline()` in `<script>` so it returns a 3-stage MongoDB aggregation array filtering `status: \"completed\"`, grouping by `\"$courseId\"` with `$sum: 1`, and sorting descending.",
                starter_code: `<pre id="pipeline-json"></pre>\n<script>\nfunction buildCompletionPipeline() {\n  // Return array with $match, $group, and $sort stages\n  return [];\n}\ndocument.getElementById("pipeline-json").textContent = JSON.stringify(buildCompletionPipeline(), null, 2);\n</script>`,
                expected_output: "Prints a valid JSON MongoDB aggregation pipeline array.",
                test_cases: [
                    { type: "js_contains", expected: "$match" },
                    { type: "js_contains", expected: "$group" },
                    { type: "js_contains", expected: "$sort" }
                ]
            },
            {
                lessonTitle: "Atomic Update Operators ($set, $inc, $push)",
                title: "Compose an Atomic Enrollment Update",
                difficulty: "easy",
                marks: 15,
                hints: "Use $inc and $addToSet operators inside updatePayload().",
                instructions:
                    "Implement `updatePayload()` so it returns a MongoDB update document incrementing `views` with `$inc` and adding `\"featured\"` to `tags` without duplicates using `$addToSet`.",
                starter_code: `<pre id="update-doc"></pre>\n<script>\nfunction updatePayload() {\n  return {\n    // Add $inc and $addToSet\n  };\n}\ndocument.getElementById("update-doc").textContent = JSON.stringify(updatePayload(), null, 2);\n</script>`,
                expected_output: "Displays an atomic update object with $inc and $addToSet.",
                test_cases: [
                    { type: "js_contains", expected: "$inc" },
                    { type: "js_contains", expected: "$addToSet" }
                ]
            }
        ],
        quizzes: [
            {
                title: "Module 1 Quiz: Document Modeling & BSON",
                description: "Evaluate understanding of BSON types, embedding, referencing, and schema validators.",
                time_limit_minutes: 15,
                passing_score: 70,
                questions: [
                    qMcq("What is the maximum single BSON document size in MongoDB?", ["1 MB", "16 MB", "100 MB", "Unlimited"], "16 MB", "MongoDB caps individual documents at 16 MB; unbounded arrays should be referenced."),
                    qMcq("Which field is automatically created as the unique primary identifier for every MongoDB document?", ["uuid", "_id", "docKey", "pk"], "_id", "Every document requires a unique _id field indexed automatically."),
                    qTf("Embedding works best when child items are small, bounded, and almost always read with their parent.", "true", "Embedding avoids extra lookups for tightly coupled bounded data."),
                    qMcq("Which validator keyword defines allowed structural rules when creating a collection?", ["$sqlCheck", "$jsonSchema", "$strictType", "$enforce"], "$jsonSchema", "$jsonSchema enforces document field types and enums inside MongoDB."),
                    qShort("What binary JSON storage format does MongoDB use internally?", "BSON", "BSON extends JSON with dates, ObjectIds, and typed numbers.")
                ]
            },
            {
                title: "Module 2 Quiz: Queries & Aggregation",
                description: "Check query operators, atomic updates, and pipeline stage ordering.",
                time_limit_minutes: 15,
                passing_score: 70,
                questions: [
                    qMcq("Which array update operator adds a value only if it is not already present?", ["$push", "$append", "$addToSet", "$insert"], "$addToSet", "$addToSet treats the array like a unique set."),
                    qMcq("Why should $match appear as early as possible inside an aggregation pipeline?", ["It converts BSON to CSV", "It reduces documents early and leverages collection indexes", "It disables sorting", "It deletes old records"], "It reduces documents early and leverages collection indexes", "Early $match minimizes data flowing through downstream $group or $lookup stages."),
                    qTf("Using $elemMatch ensures multiple predicates must match the exact same subdocument element inside an array.", "true", "Without $elemMatch, separate elements in an array can satisfy different predicates independently."),
                    qMcq("Which operator safely increments a numeric view counter without overwriting other fields?", ["$plus", "$inc", "$set", "$sum"], "$inc", "$inc atomically adds the specified value to a numeric field."),
                    qShort("Which aggregation stage performs a left outer join with another collection?", "$lookup", "$lookup enriches documents by matching keys against another collection.")
                ]
            },
            {
                title: "Module 3 Quiz: Indexing & Production Patterns",
                description: "Test ESR compound indexing, cursor pagination, and session transactions.",
                time_limit_minutes: 15,
                passing_score: 70,
                questions: [
                    qMcq("What does ESR stand for when ordering compound MongoDB indexes?", ["Equal, Select, Return", "Equality, Sort, Range", "Embed, Sort, Reduce", "Execute, Scan, Read"], "Equality, Sort, Range", "Place equality match fields first, sort fields next, and range filters last."),
                    qMcq("Why is cursor pagination ({ _id: { $lt: lastId } }) preferred over large .skip() offsets?", ["skip() returns unsorted items", "skip() still scans and discards skipped index entries", "cursor queries do not need indexes", "skip() deletes documents"], "skip() still scans and discards skipped index entries", "Large skip offsets degrade linearly as offset grows."),
                    qTf("Indexes created on array fields are called multikey indexes in MongoDB.", "true", "MongoDB creates one index entry per distinct value inside the array."),
                    qMcq("What object must be passed into queries participating in a multi-document transaction?", ["{ lock: true }", "{ session }", "{ atomic: 1 }", "{ tx: true }"], "{ session }", "Passing the active ClientSession ties every read/write to the same ACID transaction."),
                    qShort("What kind of index lets MongoDB answer a query entirely from index keys without reading documents?", "covered", "A covered query inspects only index entries matching projected fields.")
                ]
            },
            {
                title: "Final Assessment: MongoDB for Developers",
                description: "Full evaluation covering schema modeling, aggregation, updates, and indexing.",
                time_limit_minutes: 25,
                passing_score: 70,
                questions: [
                    qMcq("Which data modeling choice prevents unbounded activity logs from hitting the 16 MB limit?", ["Storing logs as referenced documents in a dedicated logs collection", "Stringifying arrays into CSV inside the user doc", "Disabling _id indexes", "Using $set on startup"], "Storing logs as referenced documents in a dedicated logs collection", "Separating unbounded one-to-many series prevents document bloat."),
                    qMcq("Which update operator modifies specific fields on a document while preserving untouched fields?", ["$replace", "$set", "$put", "$assign"], "$set", "$set updates targeted fields safely."),
                    qTf("A single MongoDB document write operation is already atomic without needing a multi-document transaction.", "true", "MongoDB guarantees single-document atomicity out of the box."),
                    qMcq("In an aggregation pipeline, which stage reshapes, adds, or removes output fields?", ["$project", "$group", "$sort", "$limit"], "$project", "$project selects or computes fields passed to the next stage."),
                    qShort("Which MongoDB method shows query plan stages and winning index scans?", "explain", "Calling .explain() reveals IXSCAN vs COLLSCAN execution metrics.")
                ]
            }
        ]
    },

    // 9. Introduction to Artificial Intelligence
    {
        title: "Introduction to Artificial Intelligence",
        slug: "introduction-to-artificial-intelligence",
        categorySlug: "artificial-intelligence",
        difficulty: "beginner",
        duration_minutes: 180,
        thumbnail_url: "/images/courses/intro-ai.jpg",
        short_summary: "Explore intelligent agents, state-space search algorithms, knowledge representation, probabilistic reasoning, and ethical AI foundations.",
        description:
            "Demystify how Artificial Intelligence works beneath the buzzwords. You will study problem formulation, breadth-first and heuristic search algorithms (BFS, DFS, A*), logical reasoning, Markov decision concepts, and practical considerations around bias, safety, and responsible deployment.",
        objectives: [
            "Classify AI agent architectures and environment properties (deterministic, stochastic, observable)",
            "Trace uninformed and heuristic graph search algorithms such as BFS, DFS, and A*",
            "Understand propositional logic, uncertainty modeling, and Bayes rule intuition",
            "Identify fairness, transparency, and evaluation risks when deploying AI systems"
        ].join("\n"),
        prerequisites: "No prior AI background required. Helpful to understand basic high-school algebra and flowcharts.",
        modules: [
            {
                title: "Foundations of Intelligent Agents",
                description: "Define intelligence, rationality, task environments, and agent types.",
                lessons: [
                    makeLesson(
                        "What Is Artificial Intelligence & Rational Agents?",
                        20,
                        ["Define rational agent behavior via PEAS", "Distinguish narrow AI from general intelligence"],
                        "An intelligent agent perceives its environment through sensors and acts upon it through actuators to maximize an expected performance measure—formalized using Performance, Environment, Actuators, and Sensors (PEAS).",
                        "javascript",
                        `// Simple goal-based recommendation agent model\nfunction chooseNextLesson(completedIds, curriculum) {\n  return curriculum.find((lesson) => !completedIds.includes(lesson.id)) || null;\n}`,
                        ["Rationality chooses the best action given available observations", "Narrow AI excels at clearly bounded tasks"]
                    ),
                    makeLesson(
                        "Classifying Task Environments",
                        20,
                        ["Contrast fully observable vs partially observable worlds", "Distinguish deterministic vs stochastic transitions"],
                        "Chess is fully observable and deterministic; autonomous driving is partially observable, stochastic, dynamic, and continuous. Environment properties directly determine which algorithm fits.",
                        "javascript",
                        `const environments = [\n  { name: "Pathfinding Grid", observable: "full", deterministic: true },\n  { name: "Speech Assistant", observable: "partial", deterministic: false }\n];`,
                        ["Stochastic environments demand probabilistic models", "Real-time dynamic worlds require fast bounded decision loops"]
                    ),
                    makeLesson(
                        "Problem Formulation as States & Actions",
                        20,
                        ["Represent initial state, actions, transition model, and goal test", "Distinguish step costs from total path cost"],
                        "Formulating a problem mathematically—initial state, legal actions, transition model, goal test, and step costs—allows general-purpose search algorithms to solve puzzles, routes, and schedules identically.",
                        "javascript",
                        `const problem = {\n  initialState: "Home",\n  goalState: "Campus",\n  actions: { Home: ["BusStop", "BikeLane"] }\n};`,
                        ["Clear state representation simplifies complex planning problems", "Path cost accumulates individual step costs toward a goal"]
                    )
                ]
            },
            {
                title: "Search & Heuristic Problem Solving",
                description: "Navigate state graphs systematically with BFS, DFS, and admissible heuristics.",
                lessons: [
                    makeLesson(
                        "Uninformed Search: BFS vs DFS",
                        25,
                        ["Trace FIFO Queue behavior in Breadth-First Search", "Trace LIFO Stack behavior in Depth-First Search"],
                        "Breadth-First Search explores nodes level by level using a FIFO queue, guaranteeing the shortest step-count path. Depth-First Search dives along one branch via a stack, consuming far less memory.",
                        "javascript",
                        `function bfs(graph, start, goal) {\n  const queue = [[start]];\n  const seen = new Set([start]);\n  while (queue.length) {\n    const path = queue.shift();\n    const node = path[path.length - 1];\n    if (node === goal) return path;\n    for (const next of graph[node] || []) {\n      if (!seen.has(next)) { seen.add(next); queue.push([...path, next]); }\n    }\n  }\n  return null;\n}`,
                        ["BFS guarantees shallowest goal discovery", "Tracking visited states prevents infinite loops in cyclic graphs"]
                    ),
                    makeLesson(
                        "Informed Search & A* Heuristics",
                        25,
                        ["Combine path cost g(n) and heuristic estimate h(n)", "Explain why admissibility guarantees optimality"],
                        "A* search ranks frontier nodes using `f(n) = g(n) + h(n)`—known cost so far plus an optimistic estimate to the goal. An admissible heuristic never overestimates true remaining cost.",
                        "javascript",
                        `// Manhattan distance is admissible on a 4-direction grid\nconst manhattan = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);\nconst fScore = (gCost, current, goal) => gCost + manhattan(current, goal);`,
                        ["Admissible heuristics guarantee optimal paths in A*", "Manhattan and Euclidean distances estimate spatial proximity cleanly"]
                    ),
                    makeLesson(
                        "Game Trees & Minimax Intuition",
                        20,
                        ["Model adversarial turn-based play with MAX and MIN nodes", "Prune irrelevant branches conceptually with alpha-beta pruning"],
                        "In two-player zero-sum games, MAX maximizes utility while assuming MIN minimizes it. Alpha-beta pruning skips branches that cannot beat an already discovered best move.",
                        "javascript",
                        `const leafScores = [3, 5, 2, 9];\n// MIN picks min of each pair; MAX picks max of those choices\nconst maxScore = Math.max(Math.min(3, 5), Math.min(2, 9));`,
                        ["Minimax assumes optimal play from the opponent", "Alpha-beta pruning cuts search effort without changing the optimal move"]
                    )
                ]
            },
            {
                title: "Knowledge, Probability & Ethics",
                description: "Reason under uncertainty and address fairness, bias, and governance in AI.",
                lessons: [
                    makeLesson(
                        "Knowledge Representation & Inference",
                        20,
                        ["Represent domain facts using propositional logic rules", "Infer new truths safely using modus ponens"],
                        "Symbolic AI captures structured rules explicitly so systems can justify conclusions step by step—useful in configuration validators, compliance engines, and diagnostic guides.",
                        "javascript",
                        `const facts = { completedLessons: true, passedQuiz: true };\nconst eligibleForCertificate = facts.completedLessons && facts.passedQuiz;`,
                        ["Rule systems provide transparent audit trails", "Logical rules work cleanly alongside statistical predictors"]
                    ),
                    makeLesson(
                        "Uncertainty & Bayes Rule Fundamentals",
                        20,
                        ["Combine prior probability with new evidence", "Interpret likelihood vs posterior belief"],
                        "Real-world observations are noisy. Bayes rule updates prior probabilities whenever fresh evidence arrives, allowing spam filters and medical triage models to weigh false-positive risk.",
                        "javascript",
                        `function bayesPosterior(prior, sensitivity, falsePositiveRate) {\n  const evidence = sensitivity * prior + falsePositiveRate * (1 - prior);\n  return (sensitivity * prior) / evidence;\n}`,
                        ["Low base rates strongly affect false-positive ratios", "Bayesian updates refine belief incrementally as data arrives"]
                    ),
                    makeLesson(
                        "Responsible AI: Bias, Transparency & Safety",
                        20,
                        ["Spot dataset sampling bias early", "Design human-in-the-loop oversight for high-stakes decisions"],
                        "Models inherit distortions present in historical training data. Auditing subgroup error rates, documenting model limitations, and retaining human review prevent automated harm.",
                        "javascript",
                        `const subgroupAccuracy = { groupA: 0.94, groupB: 0.72 };\nconst disparity = Math.abs(subgroupAccuracy.groupA - subgroupAccuracy.groupB);`,
                        ["High overall accuracy can mask severe subgroup disparities", "High-stakes workflows require explainability and human appeal paths"]
                    )
                ]
            }
        ],
        exercises: [
            {
                lessonTitle: "Uninformed Search: BFS vs DFS",
                title: "Implement Shortest-Step Graph BFS",
                difficulty: "easy",
                marks: 15,
                hints: "Initialize a queue with [start], track visited nodes in a Set, and shift() from the front.",
                instructions:
                    "Complete `shortestPath(graph, start, goal)` using Breadth-First Search (`queue.shift()`, `Set`) so it returns the shortest path array between two nodes in `#bfs-result`.",
                starter_code: `<div id="bfs-result"></div>\n<script>\nconst graph = { A: ["B", "C"], B: ["D"], C: ["D", "E"], D: ["F"], E: [], F: [] };\nfunction shortestPath(graph, start, goal) {\n  const queue = [[start]];\n  const visited = new Set([start]);\n  // Complete BFS loop returning path array\n  return [];\n}\ndocument.getElementById("bfs-result").textContent = JSON.stringify(shortestPath(graph, "A", "F"));\n</script>`,
                expected_output: "Displays [\"A\",\"B\",\"D\",\"F\"] or equivalent shortest 4-node path.",
                test_cases: [
                    { type: "js_contains", expected: "queue.shift" },
                    { type: "js_contains", expected: "visited.has" },
                    { type: "js_contains", expected: "visited.add" }
                ]
            },
            {
                lessonTitle: "Informed Search & A* Heuristics",
                title: "Compute A* f(n) = g(n) + h(n) Scores",
                difficulty: "medium",
                marks: 20,
                hints: "Compute Manhattan distance using Math.abs and return g + h.",
                instructions:
                    "Write `manhattanHeuristic(a, b)` using `Math.abs` and `evaluateNode(gCost, node, goal)` returning `gCost + manhattanHeuristic(node, goal)`.",
                starter_code: `<div id="astar-score"></div>\n<script>\nfunction manhattanHeuristic(a, b) {\n  // Return |a.x - b.x| + |a.y - b.y|\n}\nfunction evaluateNode(gCost, node, goal) {\n  // Return gCost + heuristic\n}\ndocument.getElementById("astar-score").textContent = evaluateNode(4, { x: 1, y: 2 }, { x: 4, y: 6 });\n</script>`,
                expected_output: "Computes and displays f(n) = 11.",
                test_cases: [
                    { type: "js_contains", expected: "Math.abs" },
                    { type: "js_contains", expected: "manhattanHeuristic" }
                ]
            }
        ],
        quizzes: [
            {
                title: "Module 1 Quiz: Intelligent Agents",
                description: "Check PEAS definitions, environment types, and state-space formulation.",
                time_limit_minutes: 15,
                passing_score: 70,
                questions: [
                    qMcq("In the PEAS framework, what does the letter 'E' represent?", ["Energy", "Environment", "Evaluation", "Encoding"], "Environment", "PEAS stands for Performance measure, Environment, Actuators, Sensors."),
                    qMcq("Which environment property holds when random outcomes occur after taking the same action?", ["Deterministic", "Static", "Stochastic", "Discrete"], "Stochastic", "Stochastic transitions involve uncertainty or randomness."),
                    qTf("Breadth-First Search uses a LIFO stack rather than a FIFO queue.", "false", "BFS relies on a FIFO queue to expand shallowest states first; DFS uses a stack."),
                    qMcq("Which component of a search problem defines whether a target configuration has been reached?", ["Transition model", "Goal test", "Step cost", "Sensor array"], "Goal test", "The goal test evaluates whether a state satisfies completion conditions."),
                    qShort("Write the 4-letter acronym used to specify an AI agent's task environment.", "PEAS", "Performance, Environment, Actuators, Sensors.")
                ]
            },
            {
                title: "Module 2 Quiz: Search & Heuristics",
                description: "Assess BFS, DFS, A* admissibility, and Minimax understanding.",
                time_limit_minutes: 15,
                passing_score: 70,
                questions: [
                    qMcq("What condition makes a heuristic h(n) admissible in A* search?", ["It always equals zero", "It never overestimates the true remaining cost to the goal", "It doubles the actual edge cost", "It ignores step costs"], "It never overestimates the true remaining cost to the goal", "Admissibility guarantees A* never skips an optimal path."),
                    qMcq("In A*, what does g(n) represent?", ["Estimated future cost", "Actual path cost accumulated from start to node n", "Depth limit", "Branching factor"], "Actual path cost accumulated from start to node n", "f(n) = g(n) + h(n) sums true cost so far plus estimated remaining cost."),
                    qTf("Alpha-beta pruning finds the exact same optimal Minimax move while exploring fewer nodes.", "true", "Pruning discards branches guaranteed not to influence the final decision."),
                    qMcq("Which uninformed search guarantees the fewest-edge path in an unweighted graph?", ["Depth-First Search", "Breadth-First Search", "Random Walk", "Hill Climbing"], "Breadth-First Search", "BFS explores nodes strictly in non-decreasing edge depth order."),
                    qShort("What grid distance metric adds |x1 - x2| + |y1 - y2|?", "Manhattan", "Manhattan distance measures orthogonal grid steps.")
                ]
            },
            {
                title: "Module 3 Quiz: Reasoning, Probability & Ethics",
                description: "Verify propositional inference, Bayes intuition, and fairness principles.",
                time_limit_minutes: 15,
                passing_score: 70,
                questions: [
                    qMcq("Which rule updates the probability of a hypothesis after observing new evidence?", ["Pythagorean theorem", "Bayes rule", "De Morgan rule", "Gradient clipping"], "Bayes rule", "Bayes theorem combines prior belief with likelihood and evidence."),
                    qMcq("Why can high aggregate accuracy still be misleading in a deployed classifier?", ["Accuracy ignores storage size", "It can conceal severe error disparities across underrepresented subgroups", "Accuracy always exceeds 100%", "Computers cannot compute division"], "It can conceal severe error disparities across underrepresented subgroups", "Disaggregated subgroup evaluation exposes fairness gaps early."),
                    qTf("Symbolic rule-based systems make decision paths easier to inspect and explain than opaque black boxes.", "true", "Explicit logical predicates document exactly why an inference fired."),
                    qMcq("What is the starting probability assigned before observing test evidence called?", ["Posterior", "Prior", "Residual", "Margin"], "Prior", "Prior probability reflects baseline prevalence before incorporating fresh evidence."),
                    qShort("What term describes skewed training data that misrepresents the real population?", "bias", "Sampling or historical bias skews learned model behavior.")
                ]
            },
            {
                title: "Final Assessment: Introduction to AI",
                description: "Comprehensive check across agents, search, heuristics, uncertainty, and ethics.",
                time_limit_minutes: 25,
                passing_score: 70,
                questions: [
                    qMcq("Which formula evaluates nodes on the frontier of an A* search?", ["f(n) = g(n) - h(n)", "f(n) = g(n) + h(n)", "f(n) = h(n) / g(n)", "f(n) = g(n) * g(n)"], "f(n) = g(n) + h(n)", "A* balances path cost so far g(n) and estimated remaining cost h(n)."),
                    qMcq("Which data structure prevents revisiting explored states in cyclic graph search?", ["Random array", "Visited Set", "Timer", "Queue copy only"], "Visited Set", "Checking a Set in O(1) eliminates redundant cycle expansions."),
                    qTf("A chess board is considered partially observable because players cannot see opponent pieces.", "false", "Both players see every piece simultaneously, making chess fully observable."),
                    qMcq("What safeguards high-stakes AI applications such as credit or medical screening?", ["Hiding accuracy metrics", "Subgroup fairness audits and human-in-the-loop review", "Removing validation sets", "Using DFS instead of BFS"], "Subgroup fairness audits and human-in-the-loop review", "Human oversight and fairness auditing reduce harm from model errors."),
                    qShort("Which algorithm searches an adversarial game tree alternating maximizing and minimizing turns?", "Minimax", "Minimax models optimal opponent counter-play.")
                ]
            }
        ]
    },

    // 10. Machine Learning Fundamentals
    {
        title: "Machine Learning Fundamentals",
        slug: "machine-learning-fundamentals",
        categorySlug: "artificial-intelligence",
        difficulty: "intermediate",
        duration_minutes: 220,
        thumbnail_url: "/images/courses/machine-learning.jpg",
        short_summary: "Master supervised and unsupervised learning, feature scaling, gradient descent, cross-validation, and classification/regression metrics.",
        description:
            "Build practical intuition and engineering discipline for Machine Learning. You will prepare clean train/validation/test splits without data leakage, train regression and classification baselines, optimize loss functions with gradient descent, prevent overfitting with regularization, and evaluate models honestly using MSE, Precision, Recall, and F1.",
        objectives: [
            "Differentiate supervised, unsupervised, and reinforcement learning paradigms accurately",
            "Split datasets safely without data leakage and apply feature scaling inside pipelines",
            "Explain linear regression, logistic regression, decision trees, and k-means clustering",
            "Diagnose underfitting vs overfitting and select proper evaluation metrics"
        ].join("\n"),
        prerequisites: "Basic programming familiarity (Python or JavaScript) and comfort reading linear equations.",
        modules: [
            {
                title: "ML Workflow & Feature Engineering",
                description: "Prepare clean splits, scale numeric inputs, and prevent subtle data leakage.",
                lessons: [
                    makeLesson(
                        "Supervised vs Unsupervised Learning",
                        20,
                        ["Match labeled targets to regression or classification", "Use clustering when labels do not exist"],
                        "Supervised models learn mappings from labeled `(X, y)` pairs—predicting continuous scores (regression) or discrete labels (classification). Unsupervised learning discovers latent groups or structure directly in unlabeled features.",
                        "python",
                        `# Regression predicts continuous numbers; classification predicts discrete classes\ntask_examples = {\n  "house_price": "regression",\n  "spam_filter": "classification",\n  "customer_segments": "clustering"\n}`,
                        ["Identify whether targets are continuous, categorical, or absent first", "Start with clean interpretable baselines before complex models"]
                    ),
                    makeLesson(
                        "Train/Validation/Test Splits & Leakage Prevention",
                        25,
                        ["Separate final test evaluation from tuning decisions", "Fit scalers strictly on training folds only"],
                        "Computing normalization means across the entire dataset before splitting leaks test distribution statistics into training. Always split first, then fit preprocessing steps exclusively on training data.",
                        "python",
                        `# Safe standardization fit ONLY on train_vals\ntrain_mean = sum(train_vals) / len(train_vals)\nscaled_test = [(x - train_mean) / train_std for x in test_vals]`,
                        ["Never touch test features when choosing transformations or hyperparameters", "Keep class ratios balanced on imbalanced tasks via stratified splits"]
                    ),
                    makeLesson(
                        "Encoding Categories & Scaling Numeric Features",
                        20,
                        ["Apply one-hot encoding for nominal categories", "Apply z-score standardization vs min-max scaling"],
                        "Distance-based models and gradient descent converge slowly when one feature ranges from 0–1 and another spans 0–100,000. Standardization centers features around mean 0 and unit variance.",
                        "python",
                        `def min_max_scale(val, col_min, col_max):\n    return (val - col_min) / (col_max - col_min)`,
                        ["Never assign arbitrary integers (1, 2, 3) to unordered categories without reason", "Standardize inputs when weights penalize magnitude equally"]
                    )
                ]
            },
            {
                title: "Core Algorithms & Optimization",
                description: "Train linear models, understand gradient descent, and compare tree splits.",
                lessons: [
                    makeLesson(
                        "Linear Regression & Gradient Descent",
                        25,
                        ["Minimize Mean Squared Error iteratively", "Tune learning rate alpha safely"],
                        "Linear regression fits `y_hat = w*x + b`. Gradient descent repeatedly shifts weights opposite the loss gradient multiplied by learning rate `alpha` until MSE converges smoothly.",
                        "javascript",
                        `function stepLinearDescent(w, b, x, y, lr) {\n  const pred = w * x + b;\n  const err = pred - y;\n  return { w: w - lr * err * x, b: b - lr * err };\n}`,
                        ["Excessive learning rates overshoot and diverge", "Vectorized MSE calculations scale across millions of samples"]
                    ),
                    makeLesson(
                        "Logistic Regression & Decision Boundaries",
                        25,
                        ["Map real scores to probabilities via sigmoid", "Optimize cross-entropy log loss"],
                        "Logistic regression passes linear scores through the sigmoid curve `1 / (1 + e^-z)` to yield calibrated `[0, 1]` probabilities for binary classification.",
                        "javascript",
                        `const sigmoid = (z) => 1 / (1 + Math.exp(-z));\nconst predictLabel = (z, threshold = 0.5) => (sigmoid(z) >= threshold ? 1 : 0);`,
                        ["Adjust probability thresholds when false negatives carry higher cost", "Log loss penalizes confident wrong predictions heavily"]
                    ),
                    makeLesson(
                        "Decision Trees & K-Means Clustering",
                        25,
                        ["Understand Gini impurity / entropy tree splits", "Trace centroid assignment and update loops in K-Means"],
                        "Decision trees recursively split features to maximize class purity without requiring feature scaling. K-Means iteratively assigns unlabeled points to nearest centroids and updates centroid means.",
                        "python",
                        `def gini_impurity(p_positive):\n    p_neg = 1.0 - p_positive\n    return 1.0 - (p_positive ** 2 + p_neg ** 2)`,
                        ["Deep unpruned trees memorize training noise easily", "Random Forests average diverse trees to tame variance"]
                    )
                ]
            },
            {
                title: "Evaluation, Bias-Variance & Tuning",
                description: "Diagnose generalization errors and choose reliable evaluation metrics.",
                lessons: [
                    makeLesson(
                        "Overfitting, Underfitting & Regularization",
                        20,
                        ["Recognize high training error vs high validation gap", "Penalize large weights with L1/L2 regularization"],
                        "Underfitting fails even on training data (high bias); overfitting excels on training data but degrades sharply on validation sets (high variance). L2 regularization shrinks weight norms to smooth boundaries.",
                        "python",
                        `# L2 penalty adds lambda * sum(w^2) to objective loss\nl2_loss = mse_loss + reg_lambda * sum(w ** 2 for w in weights)`,
                        ["Compare train vs validation curves before tuning models", "Cross-validation gives sturdier variance estimates than one split"]
                    ),
                    makeLesson(
                        "Classification Metrics: Confusion Matrix, Precision & Recall",
                        25,
                        ["Calculate Precision, Recall, and F1 from TP/FP/FN", "Know why accuracy fails on rare classes"],
                        "When fraud occurs in 1% of records, predicting 'no fraud' always scores 99% accuracy yet catches 0 fraudsters. Precision measures positive predictive quality; Recall captures sensitivity to actual positives.",
                        "javascript",
                        `function f1Score(tp, fp, fn) {\n  const precision = tp / (tp + fp);\n  const recall = tp / (tp + fn);\n  return (2 * precision * recall) / (precision + recall);\n}`,
                        ["Use Recall when missing positives is dangerous", "F1 balances Precision and Recall via harmonic mean"]
                    ),
                    makeLesson(
                        "K-Fold Cross-Validation & Hyperparameter Search",
                        20,
                        ["Average generalization across K validation folds", "Tune hyperparameters systematically on validation metrics"],
                        "K-Fold Cross-Validation partitions training data into K equal folds, rotating the held-out validation fold K times so every sample validates once without overfitting to one lucky split.",
                        "python",
                        `avg_val_score = sum(fold_scores) / len(fold_scores)\nbest_params = max(candidates, key=lambda c: c["mean_cv_f1"])`,
                        ["Evaluate the untouched test set strictly once at project completion", "Prefer stratified folds for imbalanced classification targets"]
                    )
                ]
            }
        ],
        exercises: [
            {
                lessonTitle: "Logistic Regression & Decision Boundaries",
                title: "Build a Sigmoid Probability Evaluator",
                difficulty: "easy",
                marks: 15,
                hints: "Use Math.exp(-z) inside sigmoid(z) and compare >= 0.5.",
                instructions:
                    "Complete `sigmoid(z)` and `classify(z)` inside `<script>` using `Math.exp` so logistic regression outputs probability and binary class prediction into `#ml-out`.",
                starter_code: `<div id="ml-out"></div>\n<script>\nfunction sigmoid(z) {\n  // Return 1 / (1 + Math.exp(-z))\n}\nfunction classify(z) {\n  return sigmoid(z) >= 0.5 ? 1 : 0;\n}\ndocument.getElementById("ml-out").textContent = sigmoid(1.2).toFixed(4) + " -> " + classify(1.2);\n</script>`,
                expected_output: "Displays 0.7685 -> 1.",
                test_cases: [
                    { type: "js_contains", expected: "Math.exp" },
                    { type: "js_contains", expected: "sigmoid" }
                ]
            },
            {
                lessonTitle: "Classification Metrics: Confusion Matrix, Precision & Recall",
                title: "Compute Precision, Recall & F1 Metrics",
                difficulty: "medium",
                marks: 20,
                hints: "Compute precision = tp / (tp + fp), recall = tp / (tp + fn), and F1 harmonic mean.",
                instructions:
                    "Implement `computeMetrics(tp, fp, fn)` returning an object with `precision`, `recall`, and `f1` computed cleanly from confusion-matrix counts.",
                starter_code: `<pre id="metrics-out"></pre>\n<script>\nfunction computeMetrics(tp, fp, fn) {\n  // Calculate precision, recall, and f1\n  return { precision: 0, recall: 0, f1: 0 };\n}\ndocument.getElementById("metrics-out").textContent = JSON.stringify(computeMetrics(40, 10, 5), null, 2);\n</script>`,
                expected_output: "Displays precision 0.80, recall 0.8889, and f1 ~0.842.",
                test_cases: [
                    { type: "js_contains", expected: "precision" },
                    { type: "js_contains", expected: "recall" },
                    { type: "regex_match", expected: "tp\\s*/\\s*\\(\\s*tp\\s*\\+\\s*fp\\s*\\)" }
                ]
            }
        ],
        quizzes: [
            {
                title: "Module 1 Quiz: Workflow & Leakage",
                description: "Verify problem framing, data splitting, and feature scaling rules.",
                time_limit_minutes: 15,
                passing_score: 70,
                questions: [
                    qMcq("Why must feature scaling parameters be fitted strictly on the training split?", ["To increase file size", "To prevent test data statistics from leaking into training", "To reduce float precision", "To skip validation"], "To prevent test data statistics from leaking into training", "Data leakage artificially inflates validation performance and breaks production reliability."),
                    qMcq("Predicting whether an incoming email is spam or ham is which type of problem?", ["Clustering", "Regression", "Classification", "Dimensionality reduction"], "Classification", "Classification predicts discrete categorical labels."),
                    qTf("Predicting exact course completion minutes is a regression problem.", "true", "Regression outputs continuous real-valued predictions."),
                    qMcq("Which technique converts nominal text categories into binary indicator columns?", ["One-hot encoding", "Gradient clipping", "Pooling", "Backpropagation"], "One-hot encoding", "One-hot encoding avoids introducing false numeric ordering across unordered categories."),
                    qShort("What ML paradigm learns structural groups from unlabeled data without target outputs?", "unsupervised", "Unsupervised learning discovers clusters or patterns without labels.")
                ]
            },
            {
                title: "Module 2 Quiz: Core Algorithms",
                description: "Check linear regression, logistic regression, decision trees, and clustering.",
                time_limit_minutes: 15,
                passing_score: 70,
                questions: [
                    qMcq("Which activation curve squashes linear regression outputs into [0, 1] probabilities in logistic regression?", ["ReLU", "Sigmoid", "Cosine", "Step"], "Sigmoid", "The sigmoid function maps (-inf, +inf) cleanly to (0, 1)."),
                    qMcq("What happens if gradient descent uses a learning rate that is far too large?", ["Convergence becomes slower only", "Updates overshoot minima and loss diverges", "Weights freeze at zero", "Accuracy automatically hits 100%"], "Updates overshoot minima and loss diverges", "Oversized step sizes bounce wildly across valley walls."),
                    qTf("Decision trees typically require strict z-score feature scaling before splitting.", "false", "Axis-aligned threshold splits remain invariant to monotonic feature scaling."),
                    qMcq("What loss function does standard ordinary least squares linear regression minimize?", ["Hinge Loss", "Mean Squared Error", "Cross-Entropy", "Jaccard Distance"], "Mean Squared Error", "MSE averages squared prediction residuals."),
                    qShort("What iterative clustering algorithm assigns points to k nearest centroids?", "K-Means", "K-Means partitions unlabeled data around k mean centroids.")
                ]
            },
            {
                title: "Module 3 Quiz: Evaluation & Tuning",
                description: "Assess overfitting, regularization, Precision/Recall, and cross-validation.",
                time_limit_minutes: 15,
                passing_score: 70,
                questions: [
                    qMcq("A model achieves 99% accuracy on training data but 62% on validation data. What is happening?", ["Underfitting", "Overfitting", "Zero variance", "Perfect calibration"], "Overfitting", "The large train-validation gap signals high variance memorization of training noise."),
                    qMcq("Which metric measures the fraction of actual positive cases correctly identified by the model?", ["Precision", "Recall", "Specificity", "Support"], "Recall", "Recall = TP / (TP + FN) measures coverage of actual positives."),
                    qTf("K-Fold Cross-Validation keeps the held-out test set completely untouched until final evaluation.", "true", "Cross-validation tunes hyperparameters purely across training folds."),
                    qMcq("Which regularization term adds squared weight magnitudes to penalize extreme coefficients?", ["L0", "L2", "MinMax", "Dropout only"], "L2", "L2 regularization (Ridge penalty) smoothly shrinks oversized weights."),
                    qShort("What metric combines Precision and Recall via their harmonic mean?", "F1", "F1 score balances false positives and false negatives evenly.")
                ]
            },
            {
                title: "Final Assessment: Machine Learning Fundamentals",
                description: "Comprehensive exam covering preprocessing, optimization, trees, and honest metrics.",
                time_limit_minutes: 25,
                passing_score: 70,
                questions: [
                    qMcq("Which dataset metric is appropriate when positive fraud cases represent only 0.5% of rows?", ["Raw Accuracy alone", "Precision, Recall, and F1", "Number of columns", "Training time"], "Precision, Recall, and F1", "Accuracy rewards naive majority predictions on imbalanced data."),
                    qMcq("Which formula defines Precision from True Positives (TP) and False Positives (FP)?", ["TP / (TP + FN)", "TP / (TP + FP)", "FP / (TP + TN)", "TN / (TN + FP)"], "TP / (TP + FP)", "Precision checks how often positive predictions are genuinely positive."),
                    qTf("Ensemble models like Random Forests reduce variance by averaging predictions across many trees.", "true", "Bagging decorrelated trees tames single-tree overfitting."),
                    qMcq("What happens when an optimization step adds the gradient instead of subtracting it when minimizing loss?", ["Loss increases uphill", "Loss vanishes immediately", "Weights drop to NaN safely", "Learning stops cleanly"], "Loss increases uphill", "Gradient points uphill; gradient descent subtracts alpha * grad."),
                    qShort("What name describes evaluating on data statistics accidentally used before train/test splitting?", "leakage", "Data leakage invalidates honest offline accuracy benchmarks.")
                ]
            }
        ]
    },

    // 11. Cybersecurity Essentials
    {
        title: "Cybersecurity Essentials",
        slug: "cybersecurity-essentials",
        categorySlug: "cybersecurity",
        difficulty: "beginner",
        duration_minutes: 180,
        thumbnail_url: "/images/courses/cybersecurity-essentials.jpg",
        short_summary: "Apply the CIA triad, secure authentication & hashing, defend web apps against OWASP XSS/SQLi/CSRF, and harden transport security.",
        description:
            "Understand how modern web applications and networks stay protected against common attacks. You will examine the CIA security triad, strong password hashing with salted bcrypt, HTTPS/TLS encryption basics, and defensive coding patterns that defeat Cross-Site Scripting (XSS), SQL injection, and broken access control.",
        objectives: [
            "Evaluate threats using Confidentiality, Integrity, Availability (CIA) and least privilege",
            "Implement safe password storage principles using cryptographic hashing and unique salts",
            "Defend applications against OWASP top risks including XSS, SQL Injection, and Broken Access Control",
            "Apply TLS/HTTPS, secure cookies, and HTTP security headers across web services"
        ].join("\n"),
        prerequisites: "Basic understanding of web browsers, logins, and everyday internet applications.",
        modules: [
            {
                title: "Security Principles & Threat Modeling",
                description: "Build core security vocabulary around CIA triad, least privilege, and attack surfaces.",
                lessons: [
                    makeLesson(
                        "The CIA Triad & Least Privilege",
                        20,
                        ["Define Confidentiality, Integrity, and Availability", "Enforce role-based least privilege across APIs"],
                        "Security balances three pillars: keeping private data confidential, preventing unauthorized tampering (integrity), and keeping services reachable (availability). Every user and service should hold only the bare permissions needed for its job.",
                        "javascript",
                        `// Backend route guard enforcing role-based least privilege\nfunction requireInstructorOrAdmin(user) {\n  if (!user || !["instructor", "admin"].includes(user.role)) {\n    throw new Error("403 Forbidden: insufficient role privileges");\n  }\n}`,
                        ["Never rely on hiding frontend buttons as your security boundary", "Enforce ownership checks on every resource mutation"]
                    ),
                    makeLesson(
                        "Authentication vs Authorization",
                        20,
                        ["Distinguish identity verification from permission checking", "Protect bearer tokens with expiration and signing"],
                        "Authentication establishes who you are (`401 Unauthorized` when missing). Authorization determines what resources you can access (`403 Forbidden` when disallowed). Never trust client-supplied role claims without server verification.",
                        "javascript",
                        `// Always inspect verified JWT server payload—never req.body.role\nconst authenticatedRole = req.user.role;\nconst isOwner = Number(course.instructor_id) === Number(req.user.id);`,
                        ["401 means unauthenticated; 403 means forbidden", "Check record ownership before editing or deleting courses"]
                    ),
                    makeLesson(
                        "Password Storage, Salts & Cryptographic Hashing",
                        20,
                        ["Explain why plain-text passwords and fast MD5/SHA hashes fail", "Use adaptive salted hashing like bcrypt or Argon2"],
                        "Encryption is reversible; password hashing is deliberately one-way and computationally expensive (`bcrypt`) with random per-user salts so leaked databases defeat precomputed rainbow tables.",
                        "javascript",
                        `// Slow salted bcrypt hashing defends against GPU brute-force attacks\nconst salt = await bcrypt.genSalt(10);\nconst passwordHash = await bcrypt.hash(plainPassword, salt);`,
                        ["Never store, log, or email plain-text passwords", "Per-user salts ensure identical passwords produce distinct hashes"]
                    )
                ]
            },
            {
                title: "Web Application Defenses (OWASP)",
                description: "Spot and neutralize injection, XSS, and cross-origin request vulnerabilities.",
                lessons: [
                    makeLesson(
                        "Defending Against SQL Injection",
                        20,
                        ["Recognize dangerous string concatenation in SQL queries", "Apply parameterized placeholders consistently"],
                        "SQL injection happens when untrusted input alters SQL command syntax. Parameterized queries bind inputs strictly as literal values so SQL keywords inside inputs can never execute.",
                        "javascript",
                        `// SAFE: placeholders prevent input from altering SQL query grammar\nconst [users] = await db.query("SELECT id, role FROM users WHERE email = ?", [emailInput]);`,
                        ["Parameterize every user-influenced query parameter", "Validate types and numeric IDs before querying"]
                    ),
                    makeLesson(
                        "Cross-Site Scripting (XSS) & Output Escaping",
                        20,
                        ["Contrast innerHTML sinks against textContent", "Escape untrusted HTML entities before rendering"],
                        "XSS lets attackers inject executable JavaScript into victim browsers via unescaped user input. Always render plain text with `textContent` (or React JSX auto-escaping) and sanitize rich HTML strictly.",
                        "javascript",
                        `// Safe DOM update escapes <script> payloads automatically\nfunction renderSafeComment(el, userText) {\n  el.textContent = userText;\n}`,
                        ["Avoid innerHTML or dangerouslySetInnerHTML on untrusted content", "Sandboxed iframes isolate untrusted student code execution"]
                    ),
                    makeLesson(
                        "CSRF, CORS & Broken Access Control",
                        20,
                        ["Restrict cross-origin credentials cleanly with CORS allow-lists", "Prevent IDOR vulnerabilities with backend ownership lookups"],
                        "Insecure Direct Object Reference (IDOR) occurs when changing `?id=42` exposes another student's submission. Always filter queries by `student_id = req.user.id` or verify ownership on the backend.",
                        "javascript",
                        `// IDOR defense: scope query to authenticated req.user.id\nconst [subs] = await db.query(\n  "SELECT * FROM exercise_submissions WHERE id = ? AND student_id = ?",\n  [submissionId, req.user.id]\n);`,
                        ["Never accept arbitrary student_id from request body for student routes", "Configure strict CORS origins rather than wildcard credentials"]
                    )
                ]
            },
            {
                title: "Network Transport & Incident Hygiene",
                description: "Harden HTTPS/TLS transport, headers, rate limiting, and logging hygiene.",
                lessons: [
                    makeLesson(
                        "HTTPS, TLS & Certificate Trust",
                        20,
                        ["Understand confidentiality and integrity over TLS", "Use HSTS headers to force encrypted connections"],
                        "TLS encrypts HTTP traffic in transit and proves server identity via signed digital certificates, stopping eavesdroppers on public Wi-Fi from stealing passwords or JWT tokens.",
                        "javascript",
                        `// Production apps always serve APIs and logins over HTTPS\nconst securityHeaders = {\n  "Strict-Transport-Security": "max-age=31536000; includeSubDomains",\n  "X-Content-Type-Options": "nosniff"\n};`,
                        ["Sending login forms over plain HTTP leaks credentials immediately", "Helmet middleware sets defensive browser headers cleanly"]
                    ),
                    makeLesson(
                        "Rate Limiting & Input Validation",
                        20,
                        ["Throttle repeated login and password-reset endpoints", "Enforce strict length and schema checks on incoming payloads"],
                        "Rate limiting blunts automated credential-stuffing attacks while strict schema validation rejects malformed oversized requests early before expensive business logic runs.",
                        "javascript",
                        `function validatePasswordStrength(pwd) {\n  return typeof pwd === "string" && pwd.length >= 8;\n}`,
                        ["Rate-limit login, registration, and OTP endpoints", "Log failed login bursts cleanly without recording raw passwords"]
                    ),
                    makeLesson(
                        "Secrets Management & Secure Configuration",
                        20,
                        ["Separate environment secrets cleanly from source repositories", "Verify tokens and API keys strictly on the backend"],
                        "Secrets such as JWT signing keys, database passwords, and OAuth client secrets belong exclusively in ignored `.env` files or cloud secret vaults—never committed to Git or bundled into `VITE_*` client assets.",
                        "javascript",
                        `// Server-side only secret loading\nconst jwtSecret = process.env.JWT_SECRET;\nif (!jwtSecret) throw new Error("Missing JWT_SECRET configuration");`,
                        ["Never ship private secrets in Vite frontend bundles", "Rotate secrets promptly if accidentally exposed"]
                    )
                ]
            }
        ],
        exercises: [
            {
                lessonTitle: "Cross-Site Scripting (XSS) & Output Escaping",
                title: "Escape Untrusted HTML to Block XSS",
                difficulty: "easy",
                marks: 15,
                hints: "Replace < and > characters or render safely with element.textContent.",
                instructions:
                    "Complete `escapeHtml(str)` in `<script>` so `<` becomes `&lt;` and `>` becomes `&gt;`, and render the escaped result into `#safe-preview` safely using `textContent`.",
                starter_code: `<div id="safe-preview"></div>\n<script>\nfunction escapeHtml(str) {\n  return String(str)\n    // Replace < with &lt; and > with &gt;\n    ;\n}\nconst payload = "<script>alert(1)</script>";\ndocument.getElementById("safe-preview").textContent = escapeHtml(payload);\n</script>`,
                expected_output: "Displays escaped string safely without executing script tags.",
                test_cases: [
                    { type: "js_contains", expected: "&lt;" },
                    { type: "js_contains", expected: "&gt;" },
                    { type: "js_contains", expected: "textContent" }
                ]
            },
            {
                lessonTitle: "Authentication vs Authorization",
                title: "Implement Role & Ownership Access Guard",
                difficulty: "medium",
                marks: 20,
                hints: "Check user.role === 'admin' or Number(user.id) === Number(resourceOwnerId).",
                instructions:
                    "Implement `canModifyCourse(user, resourceOwnerId)` so it returns `true` strictly when `user.role === \"admin\"` or when `user.role === \"instructor\"` AND `user.id === resourceOwnerId`.",
                starter_code: `<div id="auth-check"></div>\n<script>\nfunction canModifyCourse(user, resourceOwnerId) {\n  if (!user) return false;\n  // Enforce admin OR matching instructor ownership\n  return false;\n}\ndocument.getElementById("auth-check").textContent = canModifyCourse({ id: 2, role: "instructor" }, 2);\n</script>`,
                expected_output: "Enforces least privilege accurately returning true only for authorized owners/admins.",
                test_cases: [
                    { type: "js_contains", expected: "admin" },
                    { type: "js_contains", expected: "instructor" },
                    { type: "js_contains", expected: "resourceOwnerId" }
                ]
            }
        ],
        quizzes: [
            {
                title: "Module 1 Quiz: CIA Triad & Auth",
                description: "Evaluate CIA concepts, authentication vs authorization, and password hashing.",
                time_limit_minutes: 15,
                passing_score: 70,
                questions: [
                    qMcq("In the CIA triad, which pillar ensures unauthorized parties cannot read confidential records?", ["Integrity", "Confidentiality", "Availability", "Auditability"], "Confidentiality", "Confidentiality restricts access strictly to authorized identities."),
                    qMcq("Which HTTP status code specifically indicates an authenticated user lacks permission for an action?", ["200", "401", "403", "404"], "403", "401 signals unauthenticated identity; 403 signals insufficient privileges."),
                    qTf("Using a unique per-user salt with bcrypt ensures two users sharing a password have different stored hashes.", "true", "Random per-user salts defeat precomputed rainbow tables."),
                    qMcq("Why should fast hashes like plain MD5 never store user passwords?", ["They are encrypted symmetrically", "Modern GPUs brute-force billions of plain hashes per second", "They exceed 1 MB", "They fail in SQL"], "Modern GPUs brute-force billions of plain hashes per second", "Deliberately slow key-stretching algorithms like bcrypt raise brute-force cost dramatically."),
                    qShort("Write the 3-letter security triad standing for Confidentiality, Integrity, and Availability.", "CIA", "The CIA triad anchors core security trade-offs.")
                ]
            },
            {
                title: "Module 2 Quiz: OWASP Web Defenses",
                description: "Test defenses against SQL injection, XSS, and broken object access.",
                time_limit_minutes: 15,
                passing_score: 70,
                questions: [
                    qMcq("What is the most reliable primary defense against SQL injection in Node.js + MySQL?", ["Hiding input boxes", "Parameterized prepared statements", "Client-side alerts only", "Uppercasing text"], "Parameterized prepared statements", "Placeholders bind inputs as data values rather than SQL commands."),
                    qMcq("Which DOM property inserts plain text safely without parsing HTML or executing scripts?", ["innerHTML", "outerHTML", "textContent", "eval"], "textContent", "textContent treats characters literally and blocks script injection."),
                    qTf("Scoping queries by student_id = req.user.id helps defeat Insecure Direct Object References (IDOR).", "true", "Never trust client-supplied IDs without checking ownership."),
                    qMcq("What risk occurs when a web server reflects untrusted `<script>` input directly inside HTML?", ["DDoS", "Cross-Site Scripting (XSS)", "DNS spoofing", "Port scan"], "Cross-Site Scripting (XSS)", "XSS executes attacker JavaScript inside the user's browser session."),
                    qShort("What HTML attribute restricts untrusted embedded preview iframes to minimal privileges?", "sandbox", "The iframe sandbox attribute isolates code execution cleanly.")
                ]
            },
            {
                title: "Module 3 Quiz: Transport & Secrets Hygiene",
                description: "Verify TLS transport, rate limiting, and environment variable boundaries.",
                time_limit_minutes: 15,
                passing_score: 70,
                questions: [
                    qMcq("Where must sensitive API secrets such as JWT_SECRET or OAuth client secrets live?", ["Frontend React components", "Server-only environment variables / secret vaults", "Public URL query parameters", "Committed readme examples"], "Server-only environment variables / secret vaults", "Frontend JS is downloaded by every visitor's browser."),
                    qMcq("Which response header instructs browsers to communicate strictly over HTTPS?", ["Cache-Control", "Strict-Transport-Security", "Accept-Encoding", "Content-Length"], "Strict-Transport-Security", "HSTS prevents downgrade attacks back to unencrypted HTTP."),
                    qTf("Prefixing a secret with VITE_ exposes its value inside compiled browser JavaScript bundles.", "true", "Only public identifiers like Google OAuth Client ID may use VITE_."),
                    qMcq("Why should authentication endpoints enforce rate limiting?", ["To speed up CSS downloads", "To throttle automated credential-stuffing and brute-force attempts", "To disable JWT verification", "To compress cookies"], "To throttle automated credential-stuffing and brute-force attempts", "Rate limits constrain attacker guess throughput cleanly."),
                    qShort("What protocol secures HTTP communications using TLS encryption?", "HTTPS", "HTTPS encrypts and authenticates HTTP payloads over TLS.")
                ]
            },
            {
                title: "Final Assessment: Cybersecurity Essentials",
                description: "Full examination covering CIA, hashing, OWASP defenses, and secure deployment.",
                time_limit_minutes: 25,
                passing_score: 70,
                questions: [
                    qMcq("A student passes role: \"admin\" inside a registration JSON body. What must the backend do?", ["Grant admin access automatically", "Ignore client-supplied privileged roles and assign student role", "Store plain password", "Return JWT secret"], "Ignore client-supplied privileged roles and assign student role", "Public sign-up routes must strictly enforce non-privileged roles on the backend."),
                    qMcq("Which principle states a user or microservice gets only minimal required access?", ["Maximum exposure", "Least privilege", "Implicit trust", "Security by obscurity"], "Least privilege", "Least privilege contains blast radius if an account is compromised."),
                    qTf("Sanitizing or escaping output prevents injected HTML tags from executing as browser scripts.", "true", "Context-aware escaping neutralizes XSS payloads cleanly."),
                    qMcq("Which OWASP issue occurs when modifying a URL parameter reveals another student's private record?", ["Broken Access Control / IDOR", "Broken CSS", "DNS caching", "Clickjacking"], "Broken Access Control / IDOR", "Ownership authorization checks must execute server-side on every object request."),
                    qShort("Which Node/npm library does LearnHub use to hash passwords with salted key stretching?", "bcryptjs", "bcryptjs hashes and compares passwords safely without storing plain text.")
                ]
            }
        ]
    },

    // 12. React Native Mobile Development
    {
        title: "React Native Mobile Development",
        slug: "react-native-mobile-development",
        categorySlug: "mobile-app-development",
        difficulty: "intermediate",
        duration_minutes: 210,
        thumbnail_url: "/images/courses/react-native-mobile.jpg",
        short_summary: "Build native iOS and Android mobile experiences using React Native core components, Flexbox layouts, stack navigation, and REST integration.",
        description:
            "Take your React knowledge onto smartphones. You will build native-feeling mobile screens using View, Text, ScrollView, FlatList, and StyleSheet, manage mobile Flexbox orientation safely with SafeAreaView, connect stack/tab navigation routes, and fetch remote course data with responsive loading and offline states.",
        objectives: [
            "Compose cross-platform UI using View, Text, Image, Pressable, and SafeAreaView",
            "Render performant virtualized course feeds using FlatList and KeyExtractors",
            "Style responsive mobile layouts with StyleSheet and column-first Flexbox defaults",
            "Integrate REST API data fetching, token storage patterns, and stack navigation"
        ].join("\n"),
        prerequisites: "Completed React fundamentals or solid understanding of React components, props, and hooks.",
        modules: [
            {
                title: "Mobile Primitives & Flexbox Layout",
                description: "Translate web React thinking into native iOS and Android UI primitives.",
                lessons: [
                    makeLesson(
                        "Core Mobile Components (View, Text, SafeAreaView)",
                        20,
                        ["Replace HTML div/p with View and Text", "Wrap top-level screens in SafeAreaView"],
                        "Unlike browsers, React Native renders real native UI views. Text strings must always live inside a `<Text>` component, and `SafeAreaView` keeps headers clear of notches and status bars.",
                        "jsx",
                        `import { SafeAreaView, View, Text, StyleSheet } from "react-native";\n\nexport default function WelcomeScreen() {\n  return (\n    <SafeAreaView style={styles.screen}>\n      <View style={styles.card}>\n        <Text style={styles.title}>LearnHub Mobile</Text>\n      </View>\n    </SafeAreaView>\n  );\n}`,
                        ["Every visible string must be wrapped inside Text", "SafeAreaView prevents notches from clipping navigation titles"]
                    ),
                    makeLesson(
                        "Column-First Flexbox & StyleSheet API",
                        20,
                        ["Remember flexDirection defaults to column in React Native", "Create structured style objects using StyleSheet.create"],
                        "Browser Flexbox defaults to `row`, whereas mobile Flexbox defaults to `column` because phone screens are tall. `StyleSheet.create` validates style properties cleanly at build time.",
                        "jsx",
                        `const styles = StyleSheet.create({\n  rowHeader: {\n    flexDirection: "row",\n    alignItems: "center",\n    justifyContent: "space-between",\n    paddingHorizontal: 16\n  }\n});`,
                        ["Default mobile flexDirection is column", "Use flex: 1 carefully so containers fill viewport height cleanly"]
                    ),
                    makeLesson(
                        "Handling Taps & Keyboard Avoidance",
                        20,
                        ["Use Pressable for accessible native touch feedback", "Keep forms visible above virtual keyboards"],
                        "`Pressable` supports visual pressed states cleanly without custom CSS hover heuristics (since fingers do not hover). Wrap login screens in `KeyboardAvoidingView` so inputs remain visible.",
                        "jsx",
                        `<Pressable\n  onPress={onEnroll}\n  style={({ pressed }) => [styles.btn, pressed && { opacity: 0.8 }]}\n>\n  <Text style={styles.btnText}>Continue Learning</Text>\n</Pressable>`,
                        ["Prefer Pressable over legacy Touchable wrappers", "Design 44pt+ tap targets for comfortable thumb reach"]
                    )
                ]
            },
            {
                title: "Lists, Navigation & Screen Flow",
                description: "Render long catalogs smoothly and wire multi-screen mobile navigation.",
                lessons: [
                    makeLesson(
                        "Virtualized Lists with FlatList",
                        25,
                        ["Choose FlatList over ScrollView for long dynamic catalogs", "Provide unique string keys via keyExtractor"],
                        "`ScrollView` mounts every child up front, wasting memory on long catalogs. `FlatList` lazily renders only visible cards around the viewport, keeping scrolling silky at 60fps.",
                        "jsx",
                        `<FlatList\n  data={courses}\n  keyExtractor={(item) => String(item.id)}\n  renderItem={({ item }) => <CourseRow course={item} />}\n/>`,
                        ["Always pass stable unique keyExtractor functions", "Use ListEmptyComponent for polished empty states"]
                    ),
                    makeLesson(
                        "Stack & Bottom Tab Navigation",
                        25,
                        ["Pass route params like courseId across stack screens", "Organize primary student tabs ergonomically"],
                        "Mobile apps commonly pair a Bottom Tab Navigator (Home, My Courses, Profile) with a Stack Navigator pushing deeper Course Details and Lesson Viewer screens.",
                        "jsx",
                        `<Pressable onPress={() => navigation.navigate("CourseDetails", { courseId: item.id })}>\n  <Text>{item.title}</Text>\n</Pressable>`,
                        ["Pass lightweight IDs across route params and fetch fresh details", "Bottom tabs place core destinations within easy thumb reach"]
                    ),
                    makeLesson(
                        "Platform-Specific Code (iOS vs Android)",
                        20,
                        ["Adapt elevation vs shadows using Platform.select", "Respect platform back-button expectations"],
                        "iOS renders `shadow*` props while Android uses material `elevation`. `Platform.select` and `Platform.OS` tune subtle details without maintaining separate repositories.",
                        "jsx",
                        `const cardShadow = Platform.select({\n  ios: { shadowColor: "#0f172a", shadowOpacity: 0.1, shadowRadius: 8 },\n  android: { elevation: 3 }\n});`,
                        ["Share 95%+ business logic while adapting native polish cleanly", "Test layouts on both iOS and Android aspect ratios"]
                    )
                ]
            },
            {
                title: "Networking, State & Storage",
                description: "Connect mobile views to REST APIs, load indicators, and secure token persistence.",
                lessons: [
                    makeLesson(
                        "Fetching LearnHub API Data cleanly in React Native",
                        25,
                        ["Track loading, error, and refresh states with hooks", "Add pull-to-refresh behavior seamlessly"],
                        "Mobile connections drop on trains and elevators. Always surface clean `ActivityIndicator` loading states, retry buttons on failures, and `refreshing` callbacks on `FlatList`.",
                        "jsx",
                        `const [refreshing, setRefreshing] = useState(false);\nasync function handleRefresh() {\n  setRefreshing(true);\n  await fetchCatalog();\n  setRefreshing(false);\n}`,
                        ["Handle offline errors gracefully with retry controls", "Avoid blocking whole screens unnecessarily during background refresh"]
                    ),
                    makeLesson(
                        "Persisting JWT Tokens Securely on Mobile",
                        20,
                        ["Contrast AsyncStorage vs Encrypted SecureStore", "Restore authenticated sessions smoothly on launch"],
                        "Mobile apps lack browser `localStorage`. Store non-sensitive UI preferences in AsyncStorage, and store authentication JWT tokens inside OS Keychain / Keystore via SecureStore.",
                        "javascript",
                        `// Store sensitive JWT in hardware-backed secure storage\nawait SecureStore.setItemAsync("learnhub_token", token);`,
                        ["Keep JWT credentials in encrypted SecureStore rather than plain storage", "Clear stored tokens cleanly during logout"]
                    ),
                    makeLesson(
                        "Debugging Performance & Release Readiness",
                        20,
                        ["Eliminate stale inline lambdas inside massive FlatList rows", "Validate bundle performance without dev warnings"],
                        "Profiling FPS drops early catches expensive inline re-renders in lists. Wrapping list rows with `React.memo` keeps scrolling responsive even on mid-range phones.",
                        "jsx",
                        `const CourseRow = React.memo(function CourseRow({ course }) {\n  return <Text>{course.title}</Text>;\n});`,
                        ["Disable console noise cleanly in production builds", "Test slow network conditions before publishing app releases"]
                    )
                ]
            }
        ],
        exercises: [
            {
                lessonTitle: "Column-First Flexbox & StyleSheet API",
                title: "Build a Mobile Course Card Layout Simulation",
                difficulty: "easy",
                marks: 15,
                hints: "Use display: flex, flex-direction: column, and render View-like mobile card text inside HTML.",
                instructions:
                    "Build a simulated mobile card layout `<div class=\"mobile-screen\">` styled with CSS `display: flex` and `flex-direction: column` (React Native's default mobile axis) displaying `LearnHub Mobile` in an `<h2>`.",
                starter_code: `<div class="mobile-screen">\n  <!-- Add mobile card content -->\n</div>\n<style>\n.mobile-screen {\n  max-width: 360px;\n  border: 2px solid #0f172a;\n  border-radius: 16px;\n  padding: 16px;\n}\n</style>`,
                expected_output: "Displays a column-first mobile preview card reading LearnHub Mobile.",
                test_cases: [
                    { type: "html_text", expected: "LearnHub Mobile" },
                    { type: "css_contains", expected: "display:flex" },
                    { type: "css_contains", expected: "flex-direction:column" }
                ]
            },
            {
                lessonTitle: "Virtualized Lists with FlatList",
                title: "Filter & Render Virtual List Items",
                difficulty: "medium",
                marks: 20,
                hints: "Filter courses matching query and map with keyExtractor-style id keys.",
                instructions:
                    "Complete `renderMobileCatalog(courses, search)` in `<script>` to filter `courses` by `title` (case-insensitive) and generate clean list item strings including each course `id` and `title` inside `#mobile-list`.",
                starter_code: `<ul id="mobile-list"></ul>\n<script>\nconst catalog = [{ id: 1, title: "HTML & CSS" }, { id: 2, title: "React Native" }];\nfunction renderMobileCatalog(courses, search) {\n  // Filter using .filter() and format with .map()\n  return [];\n}\ndocument.getElementById("mobile-list").innerHTML = renderMobileCatalog(catalog, "react").join("");\n</script>`,
                expected_output: "Renders matching list entries cleanly.",
                test_cases: [
                    { type: "js_contains", expected: ".filter(" },
                    { type: "js_contains", expected: ".map(" },
                    { type: "js_contains", expected: "toLowerCase" }
                ]
            }
        ],
        quizzes: [
            {
                title: "Module 1 Quiz: Mobile Primitives",
                description: "Check View, Text, SafeAreaView, and mobile Flexbox defaults.",
                time_limit_minutes: 15,
                passing_score: 70,
                questions: [
                    qMcq("In React Native, what is the default value of flexDirection?", ["row", "column", "row-reverse", "grid"], "column", "Mobile screens default to vertical column stacking unlike CSS row defaults."),
                    qMcq("Which component prevents top headers from colliding with device notches and status bars?", ["DivContainer", "SafeAreaView", "HeaderLock", "MarginBox"], "SafeAreaView", "SafeAreaView automatically insets content within safe hardware boundaries."),
                    qTf("Plain text strings can be placed directly inside a React Native <View> without a <Text> wrapper.", "false", "React Native throws an invariant violation error unless text sits inside <Text>."),
                    qMcq("Which component provides modern configurable touch press feedback?", ["HoverLink", "Pressable", "MouseArea", "ClickDiv"], "Pressable", "Pressable cleanly handles onPress and pressed styling."),
                    qShort("What React Native API validates and constructs optimized style objects?", "StyleSheet", "StyleSheet.create validates style rules ahead of rendering.")
                ]
            },
            {
                title: "Module 2 Quiz: Lists & Navigation",
                description: "Assess FlatList virtualization, route params, and Platform APIs.",
                time_limit_minutes: 15,
                passing_score: 70,
                questions: [
                    qMcq("Why should long dynamic lists use FlatList instead of ScrollView?", ["ScrollView cannot scroll vertically", "FlatList virtualizes off-screen rows to save memory and keep scrolling smooth", "FlatList requires no data prop", "ScrollView disables Touch events"], "FlatList virtualizes off-screen rows to save memory and keep scrolling smooth", "Virtualized rendering mounts only visible cards near the viewport."),
                    qMcq("Which FlatList prop provides stable unique identifiers for each item row?", ["itemKey", "keyExtractor", "uniqueId", "rowHash"], "keyExtractor", "keyExtractor maps each item to a unique string key."),
                    qTf("Android uses elevation whereas iOS uses shadow properties to render card drop shadows.", "true", "Platform.select adapts native visual details cleanly."),
                    qMcq("How do you pass a courseId when navigating from Catalog to CourseDetails?", ["window.location.hash", "navigation.navigate(\"CourseDetails\", { courseId })", "document.cookie", "alert()"], "navigation.navigate(\"CourseDetails\", { courseId })", "Route parameters pass structured navigation context across screens."),
                    qShort("Which React Native module checks whether the app runs on ios or android?", "Platform", "Platform.OS and Platform.select handle OS-specific code.")
                ]
            },
            {
                title: "Module 3 Quiz: Networking & Security",
                description: "Verify API states, secure JWT persistence, and memoization.",
                time_limit_minutes: 15,
                passing_score: 70,
                questions: [
                    qMcq("Where should sensitive JWT authentication tokens be saved on mobile devices?", ["Plain text global JS file", "OS Keychain / Keystore via SecureStore", "URL params", "Hardcoded state"], "OS Keychain / Keystore via SecureStore", "Hardware-backed encrypted storage safeguards tokens at rest."),
                    qMcq("Which built-in spinner component communicates loading states on iOS and Android?", ["ProgressCircle", "ActivityIndicator", "LoadBar", "WaitSpinner"], "ActivityIndicator", "ActivityIndicator renders native OS loading spinners."),
                    qTf("Wrapping pure FlatList row components in React.memo helps eliminate redundant re-renders during scroll.", "true", "Memoizing list items prevents unchanged rows from re-rendering unnecessarily."),
                    qMcq("Which FlatList prop shows a helpful message when search results return zero courses?", ["EmptyView", "ListEmptyComponent", "NullRenderer", "NoDataText"], "ListEmptyComponent", "ListEmptyComponent automatically renders whenever data is empty."),
                    qShort("Which React hook handles side-effect API loading on screen mount?", "useEffect", "useEffect triggers initial asynchronous fetches safely.")
                ]
            },
            {
                title: "Final Assessment: React Native Mobile Development",
                description: "Comprehensive exam covering UI primitives, FlatList, navigation, and secure API integration.",
                time_limit_minutes: 25,
                passing_score: 70,
                questions: [
                    qMcq("A new developer puts `<View>Course 1</View>` and the app crashes. Why?", ["Views cannot contain children", "Text nodes must be wrapped inside a <Text> component", "Numbers are banned in JSX", "SafeAreaView is missing"], "Text nodes must be wrapped inside a <Text> component", "Native text rendering requires explicit <Text> elements."),
                    qMcq("Which layout combination places two elements side by side horizontally in React Native?", ["display: block", "flexDirection: \"row\"", "flexDirection: \"column\"", "position: fixed"], "flexDirection: \"row\"", "Overriding mobile column default with row aligns elements horizontally."),
                    qTf("FlatList supports pull-to-refresh natively via its refreshing and onRefresh props.", "true", "Users expect native pull-to-refresh gestures on mobile feeds."),
                    qMcq("Why pass courseId via route params rather than massive duplicated course lesson arrays?", ["Params have size limits and fresh API fetches stay up to date", "Strings fail on Android", "JSON breaks FlatList", "Tags need XML"], "Params have size limits and fresh API fetches stay up to date", "Lightweight IDs keep navigation fast and state consistent."),
                    qShort("Which component wraps an input screen to prevent the mobile keyboard from covering text fields?", "KeyboardAvoidingView", "KeyboardAvoidingView adjusts padding when the soft keyboard opens.")
                ]
            }
        ]
    }
];

module.exports = { DATA_AI_SEC_MOB_COURSES };
