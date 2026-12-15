
const db = require("../config/db");
const bcrypt = require("bcryptjs");
const { validatePasswordStrength, hashPassword } = require("../utils/passwordPolicy");

// 1. Get my profile
const getMyProfile = async (req, res) => {
    try {
        const userId = req.user.id;

        const [users] = await db.query(
            `SELECT id, name, email, role, bio, profile_image_url, auth_provider, created_at,
                    CASE WHEN password IS NOT NULL THEN 1 ELSE 0 END AS has_password
             FROM users
             WHERE id = ?`,
            [userId]
        );

        if (users.length === 0) {
            return res.status(404).json({
                message: "User not found."
            });
        }

        res.status(200).json({
            message: "Profile retrieved successfully.",
            user: users[0]
        });

    } catch (error) {
        res.status(500).json({
            message: "Server error.",
            error: error.message
        });
    }
};


// 2. Update my profile
const updateMyProfile = async (req, res) => {
    try {
        const userId = req.user.id;

        const { name, bio, profile_image_url } = req.body;

        // Check required name
        if (!name || name.trim() === "") {
            return res.status(400).json({
                message: "Name is required."
            });
        }

        // Update user information
        await db.query(
            `UPDATE users
             SET name = ?, bio = ?, profile_image_url = ?
             WHERE id = ?`,
            [
                name.trim(),
                bio || null,
                profile_image_url || null,
                userId
            ]
        );

        res.status(200).json({
            message: "Profile updated successfully."
        });

    } catch (error) {
        res.status(500).json({
            message: "Server error.",
            error: error.message
        });
    }
};


const changePassword = async (req, res) => {
    try {
        const userId = req.user.id;

        const {
            currentPassword,
            newPassword,
            confirmPassword
        } = req.body;

        // Check required fields
        if (!newPassword || !confirmPassword) {
            return res.status(400).json({
                message: "New password and confirmation are required."
            });
        }

        // Enforce password policy before hashing
        const pwdCheck = validatePasswordStrength(newPassword);
        if (!pwdCheck.valid) {
            return res.status(400).json({
                message: pwdCheck.message,
                errors: pwdCheck.failedRules
            });
        }

        // Check password confirmation
        if (newPassword !== confirmPassword) {
            return res.status(400).json({
                message: "New passwords do not match."
            });
        }

        // Get the current hashed password
        const [users] = await db.query(
            "SELECT password, google_id FROM users WHERE id = ?",
            [userId]
        );

        if (users.length === 0) {
            return res.status(404).json({
                message: "User not found."
            });
        }

        if (users[0].password) {
            if (!currentPassword) {
                return res.status(400).json({
                    message: "Current password is required."
                });
            }

            const isMatch = await bcrypt.compare(
                currentPassword,
                users[0].password
            );

            if (!isMatch) {
                return res.status(401).json({
                    message: "Current password is incorrect."
                });
            }
        }

        // Hash the new password using consistent bcrypt work factor
        const hashedPassword = await hashPassword(newPassword);

        // Save the new password
        await db.query(
            `UPDATE users
             SET password = ?,
                 auth_provider = CASE WHEN google_id IS NOT NULL THEN 'both' ELSE 'local' END
             WHERE id = ?`,
            [hashedPassword, userId]
        );

        res.status(200).json({
            message: "Password changed successfully."
        });

    } catch (error) {
        res.status(500).json({
            message: "Server error.",
            error: error.message
        });
    }
};



module.exports = {
    getMyProfile,
    updateMyProfile,
    changePassword
};
