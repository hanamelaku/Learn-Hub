const bcrypt = require("bcryptjs");

const BCRYPT_SALT_ROUNDS = 12;

const PASSWORD_RULES = [
    {
        id: "min_length",
        message: "At least 8 characters",
        test: (pwd) => pwd.length >= 8
    },
    {
        id: "uppercase",
        message: "At least one uppercase letter (A-Z)",
        test: (pwd) => /[A-Z]/.test(pwd)
    },
    {
        id: "lowercase",
        message: "At least one lowercase letter (a-z)",
        test: (pwd) => /[a-z]/.test(pwd)
    },
    {
        id: "number",
        message: "At least one number (0-9)",
        test: (pwd) => /[0-9]/.test(pwd)
    },
    {
        id: "special",
        message: "At least one special character (e.g. !@#$%^&*)",
        test: (pwd) => /[^A-Za-z0-9\s]/.test(pwd)
    }
];

const validatePasswordStrength = (password) => {
    if (typeof password !== "string" || password.length === 0) {
        return {
            valid: false,
            failedRules: PASSWORD_RULES.map((r) => r.message),
            message: "Password is required."
        };
    }

    const failedRules = PASSWORD_RULES.filter((rule) => !rule.test(password)).map(
        (rule) => rule.message
    );

    if (failedRules.length > 0) {
        return {
            valid: false,
            failedRules,
            message:
                "Password does not meet security requirements: " +
                failedRules.join("; ") +
                "."
        };
    }

    return {
        valid: true,
        failedRules: [],
        message: ""
    };
};

const hashPassword = async (plainPassword) => {
    return bcrypt.hash(plainPassword, BCRYPT_SALT_ROUNDS);
};

module.exports = {
    BCRYPT_SALT_ROUNDS,
    PASSWORD_RULES,
    validatePasswordStrength,
    hashPassword
};
