const LEGACY_THUMBNAIL_MAP = {
    "/images/courses/javascript.svg": "/images/courses/javascript-basics.jpg",
    "/images/courses/html-css.svg": "/images/courses/html-css-fundamentals.jpg",
    "/images/courses/reactjs.svg": "/images/courses/reactjs-complete-guide.jpg",
    "/images/courses/nodejs-express.svg": "/images/courses/nodejs-express-backend.jpg",
    "/images/courses/python.svg": "/images/courses/python-programming.jpg",
    "/images/courses/java.svg": "/images/courses/java-programming.jpg",
    "/images/courses/mysql.svg": "/images/courses/mysql-database.jpg",
    "/images/courses/mongodb.svg": "/images/courses/mongodb-developers.jpg",
    "/images/courses/intro-ai.svg": "/images/courses/intro-ai.jpg",
    "/images/courses/machine-learning.svg": "/images/courses/machine-learning.jpg",
    "/images/courses/cybersecurity.svg": "/images/courses/cybersecurity-essentials.jpg",
    "/images/courses/react-native.svg": "/images/courses/react-native-mobile.jpg"
};

export const resolveCourseThumbnail = (thumbnailUrl) => {
    const clean = String(thumbnailUrl || "").trim();
    if (!clean) return "";
    return LEGACY_THUMBNAIL_MAP[clean] || clean;
};
