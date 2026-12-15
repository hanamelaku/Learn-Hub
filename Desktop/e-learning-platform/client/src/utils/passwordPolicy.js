export const PASSWORD_RULES = [
    {
        id: "min_length",
        label: "At least 8 characters",
        test: (pwd) => pwd.length >= 8
    },
    {
        id: "uppercase",
        label: "At least one uppercase letter (A–Z)",
        test: (pwd) => /[A-Z]/.test(pwd)
    },
    {
        id: "lowercase",
        label: "At least one lowercase letter (a–z)",
        test: (pwd) => /[a-z]/.test(pwd)
    },
    {
        id: "number",
        label: "At least one number (0–9)",
        test: (pwd) => /[0-9]/.test(pwd)
    },
    {
        id: "special",
        label: "At least one special character (e.g. !@#$%^&*)",
        test: (pwd) => /[^A-Za-z0-9\s]/.test(pwd)
    }
];

export const evaluatePasswordPolicy = (password = "", confirmPassword) => {
    const value = typeof password === "string" ? password : "";
    const checks = PASSWORD_RULES.map((rule) => ({
        ...rule,
        met: rule.test(value)
    }));

    const passedCount = checks.filter((c) => c.met).length;
    const isValid = passedCount === PASSWORD_RULES.length;

    let strengthLabel = "Empty";
    let strengthTone = "neutral";
    let strengthSegments = 0;

    if (value.length > 0) {
        if (passedCount <= 2) {
            strengthLabel = "Weak";
            strengthTone = "danger";
            strengthSegments = 1;
        } else if (passedCount <= 3) {
            strengthLabel = "Fair";
            strengthTone = "warning";
            strengthSegments = 2;
        } else if (passedCount === 4) {
            strengthLabel = "Good";
            strengthTone = "info";
            strengthSegments = 3;
        } else {
            strengthLabel = value.length >= 12 ? "Very Strong" : "Strong";
            strengthTone = "success";
            strengthSegments = 4;
        }
    }

    const hasConfirm = confirmPassword !== undefined;
    const confirmValue = typeof confirmPassword === "string" ? confirmPassword : "";
    const passwordsMatch = hasConfirm ? confirmValue.length > 0 && value === confirmValue : true;

    const failedMessages = checks.filter((c) => !c.met).map((c) => c.label);
    let validationError = "";
    if (!value) {
        validationError = "Password is required.";
    } else if (!isValid) {
        validationError = `Password must include: ${failedMessages.join(", ")}.`;
    } else if (hasConfirm && !passwordsMatch) {
        validationError = "Passwords do not match.";
    }

    return {
        checks,
        passedCount,
        isValid,
        strengthLabel,
        strengthTone,
        strengthSegments,
        hasConfirm,
        passwordsMatch,
        validationError
    };
};
