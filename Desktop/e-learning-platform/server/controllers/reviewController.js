
const db = require("../config/db");

const addOrUpdateReview = async (req, res) => {
    try {
        const studentId = req.user.id;
        const { courseId, rating, comment } = req.body;

        if (!courseId || !rating) {
            return res.status(400).json({
                message: "Course ID and rating are required."
            });
        }

        if (!Number.isInteger(Number(rating)) || rating < 1 || rating > 5) {
            return res.status(400).json({
                message: "Rating must be between 1 and 5."
            });
        }

        const [enrollment] = await db.query(
            "SELECT id FROM enrollments WHERE student_id = ? AND course_id = ?",
            [studentId, courseId]
        );

        if (enrollment.length === 0) {
            return res.status(403).json({
                message: "You must enroll in this course before reviewing it."
            });
        }

        await db.query(
            `INSERT INTO course_reviews (course_id, student_id, rating, comment)
             VALUES (?, ?, ?, ?)
             ON DUPLICATE KEY UPDATE
             rating = VALUES(rating),
             comment = VALUES(comment),
             updated_at = CURRENT_TIMESTAMP`,
            [courseId, studentId, rating, comment || null]
        );

        res.status(200).json({
            message: "Review submitted successfully."
        });

    } catch (error) {
        res.status(500).json({
            message: "Server error.",
            error: error.message
        });
    }
};


// 2. Get all reviews for a course
const getCourseReviews = async (req, res) => {
    try {
        const { courseId } = req.params;

        // Get reviews and student names
        const [reviews] = await db.query(
            `SELECT 
                course_reviews.id,
                course_reviews.student_id,
                course_reviews.rating,
                course_reviews.comment,
                course_reviews.created_at,
                course_reviews.updated_at,
                users.name AS student_name
             FROM course_reviews
             JOIN users ON course_reviews.student_id = users.id
             WHERE course_reviews.course_id = ?
             ORDER BY course_reviews.created_at DESC`,
            [courseId]
        );

        // Calculate average rating and total reviews
        const [summary] = await db.query(
            `SELECT 
                AVG(rating) AS average_rating,
                COUNT(*) AS total_reviews
             FROM course_reviews
             WHERE course_id = ?`,
            [courseId]
        );

        res.status(200).json({
            reviews,
            summary: summary[0]
        });

    } catch (error) {
        res.status(500).json({
            message: "Server error.",
            error: error.message
        });
    }
};


// 3. Delete your own review
const deleteMyReview = async (req, res) => {
    try {
        const studentId = req.user.id;
        const { courseId } = req.params;

        const [result] = await db.query(
            "DELETE FROM course_reviews WHERE course_id = ? AND student_id = ?",
            [courseId, studentId]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({
                message: "Review not found."
            });
        }

        res.status(200).json({
            message: "Review deleted successfully."
        });

    } catch (error) {
        res.status(500).json({
            message: "Server error.",
            error: error.message
        });
    }
};


module.exports = {
    addOrUpdateReview,
    getCourseReviews,
    deleteMyReview
};
