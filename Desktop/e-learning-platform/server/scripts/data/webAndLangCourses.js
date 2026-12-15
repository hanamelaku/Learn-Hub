const makeLesson = (title, duration_minutes, objectives, explanation, codeLang, codeSample, takeaways) => ({
    title,
    duration_minutes,
    content: `# ${title}

## Learning Objectives
${objectives.map((o) => `- ${o}`).join("\n")}

## Concept Overview
${explanation}

## Example
\`\`\`${codeLang}
${codeSample}
\`\`\`

## Key Takeaways
${takeaways.map((t) => `- ${t}`).join("\n")}`
});

const qMcq = (question_text, options, correct_answer, explanation, points = 20) => ({
    question_text,
    question_type: "multiple_choice",
    options,
    correct_answer,
    explanation,
    points
});

const qTf = (question_text, correct_answer, explanation, points = 20) => ({
    question_text,
    question_type: "true_false",
    options: ["true", "false"],
    correct_answer,
    explanation,
    points
});

const qShort = (question_text, correct_answer, explanation, points = 20) => ({
    question_text,
    question_type: "short_answer",
    options: null,
    correct_answer,
    explanation,
    points
});

const WEB_AND_LANG_COURSES = [
    // 1. HTML & CSS Fundamentals
    {
        title: "HTML & CSS Fundamentals",
        slug: "html-css-fundamentals",
        categorySlug: "web-development",
        difficulty: "beginner",
        duration_minutes: 180,
        thumbnail_url: "/images/courses/html-css-fundamentals.jpg",
        short_summary: "Build accessible, responsive web pages from scratch using semantic HTML5 elements and modern CSS3 layouts.",
        description:
            "Master the foundational building blocks of the web. You will structure content cleanly with semantic HTML5 elements, craft readable layouts with the CSS Box Model and Flexbox, and style interactive components that adapt smoothly across desktop and mobile screens.",
        objectives: [
            "Structure web pages using semantic HTML5 tags such as header, main, section, and footer",
            "Build accessible forms, links, lists, and media embeds with proper attributes",
            "Control spacing, borders, and alignment with the CSS Box Model and Flexbox",
            "Create responsive multi-column page layouts using CSS Grid and media queries"
        ].join("\n"),
        prerequisites: "No prior coding experience required. All code exercises run directly inside your browser.",
        modules: [
            {
                title: "HTML5 Document Structure",
                description: "Understand how browsers parse HTML tags, headings, links, and semantic landmarks.",
                lessons: [
                    makeLesson(
                        "Anatomy of an HTML Document",
                        15,
                        ["Identify doctype, head, and body elements", "Write valid opening and closing HTML tags"],
                        "HTML defines the structural skeleton of every web page. Every element wraps content with a tag name and optional attributes so browsers and assistive screen readers understand hierarchy cleanly.",
                        "html",
                        `<main>\n  <h1>LearnHub Web Foundations</h1>\n  <p>Semantic tags clarify the role of every section.</p>\n</main>`,
                        ["Every page should declare one main content landmark", "Use semantic tags over generic containers wherever meaningful"]
                    ),
                    makeLesson(
                        "Headings, Paragraphs & Links",
                        15,
                        ["Order h1 through h3 headings logically", "Create navigation links using href attributes"],
                        "Headings create a scannable outline (`<h1>` down to `<h6>`). Hyperlinks connect documents and page sections using `<a href=\"...\">` with descriptive visible text.",
                        "html",
                        `<article>\n  <h2>Getting Started with Hyperlinks</h2>\n  <p>Visit the catalog to browse available courses.</p>\n  <a href="/courses">Explore Courses</a>\n</article>`,
                        ["Never skip heading levels unnecessarily", "Descriptive link labels improve accessibility"]
                    ),
                    makeLesson(
                        "Lists, Images & Attributes",
                        20,
                        ["Organize navigation and steps using ul and ol lists", "Provide descriptive alt text on images"],
                        "Ordered lists (`<ol>`) communicate sequence while unordered lists (`<ul>`) group items. Images require `src` and meaningful `alt` attributes for accessibility and fallback resilience.",
                        "html",
                        `<section>\n  <h3>Core Web Skills</h3>\n  <ul>\n    <li>Semantic Markup</li>\n    <li>Responsive CSS</li>\n  </ul>\n</section>`,
                        ["Always include alt attributes on img tags", "Attributes modify element behavior inside opening tags"]
                    )
                ]
            },
            {
                title: "CSS Styling & Box Model",
                description: "Style typography, colors, padding, borders, and margins cleanly.",
                lessons: [
                    makeLesson(
                        "Selectors, Specificity & Colors",
                        20,
                        ["Target elements by tag, class, and ID selectors", "Apply consistent foreground and background contrast"],
                        "CSS rules match HTML nodes via selectors and apply key-value style declarations. Class selectors (`.card`) encourage reusable styling without over-nesting.",
                        "css",
                        `.lesson-banner {\n  background-color: #07172d;\n  color: #ffffff;\n  padding: 24px;\n}`,
                        ["Prefer reusable class selectors for UI styling", "Maintain high text contrast for readability"]
                    ),
                    makeLesson(
                        "Understanding the Box Model",
                        20,
                        ["Distinguish content, padding, border, and margin", "Use box-sizing: border-box predictably"],
                        "Every rendered box consists of inner content, internal padding, a border perimeter, and external margin spacing. Setting `box-sizing: border-box` ensures widths include padding and borders.",
                        "css",
                        `.card {\n  box-sizing: border-box;\n  padding: 20px;\n  border: 1px solid #cbd5e1;\n  border-radius: 12px;\n}`,
                        ["Padding separates content from its border", "Margin controls spacing between neighboring boxes"]
                    ),
                    makeLesson(
                        "Typography & Button States",
                        15,
                        ["Configure line-height, font weights, and visual hierarchy", "Style hover and focus-visible states cleanly"],
                        "Readable interfaces pair comfortable `line-height` (`1.5–1.7`) with clear hover and keyboard focus indicators so users can interact reliably.",
                        "css",
                        `.cta-btn {\n  background-color: #facc15;\n  color: #07172d;\n  font-weight: 700;\n  padding: 10px 18px;\n  border-radius: 8px;\n}`,
                        ["Always keep focus states visible for keyboard navigation", "Consistent spacing beats decorative clutter"]
                    )
                ]
            },
            {
                title: "Modern Layouts with Flexbox & Responsive CSS",
                description: "Arrange navigation bars, card grids, and mobile views smoothly.",
                lessons: [
                    makeLesson(
                        "Flexbox Alignment Fundamentals",
                        25,
                        ["Align items along main and cross axes", "Distribute navigation links evenly with justify-content"],
                        "Flexbox excels at one-dimensional rows and columns. Setting `display: flex`, `justify-content: space-between`, and `align-items: center` aligns toolbars effortlessly.",
                        "css",
                        `.navbar {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  gap: 16px;\n}`,
                        ["Use gap instead of fragile margins between flex items", "flex-wrap: wrap lets items flow cleanly on small screens"]
                    ),
                    makeLesson(
                        "CSS Grid Card Galleries",
                        25,
                        ["Define responsive multi-column grids", "Combine grid-template-columns with gap"],
                        "CSS Grid handles two-dimensional card layouts cleanly using `display: grid` and `repeat(auto-fit, minmax(...))`.",
                        "css",
                        `.course-grid {\n  display: grid;\n  grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));\n  gap: 20px;\n}`,
                        ["auto-fit with minmax builds responsive grids with minimal code", "Consistent card padding preserves rhythm across rows"]
                    ),
                    makeLesson(
                        "Responsive Breakpoints & Mobile Design",
                        20,
                        ["Write mobile-first CSS rules", "Adjust spacing and columns using @media queries"],
                        "Mobile-first CSS begins with clean single-column defaults and uses `@media (min-width: 768px)` rules to expand layouts on tablets and desktops.",
                        "css",
                        `@media (min-width: 768px) {\n  .split-layout {\n    display: grid;\n    grid-template-columns: 1fr 1fr;\n  }\n}`,
                        ["Test pages at both 390px mobile and 1280px desktop widths", "Avoid fixed pixel widths that cause horizontal scrolling"]
                    )
                ]
            }
        ],
        exercises: [
            {
                lessonTitle: "Headings, Paragraphs & Links",
                title: "Build a LearnHub Welcome Card",
                difficulty: "easy",
                marks: 15,
                hints: "Include an <h1> tag containing the exact heading text, a <p> description, and an <a> link with href.",
                instructions:
                    "Build a semantic welcome section containing an `<h1>` element with the text `LearnHub Course Catalog`, a `<p>` summary paragraph, and an `<a>` link pointing to `/courses`.",
                starter_code: `<section>\n  <!-- Add your h1, paragraph, and link below -->\n  \n</section>`,
                expected_output: "Displays a semantic heading, paragraph, and clickable course catalog link.",
                test_cases: [
                    { type: "html_element", expected: "h1" },
                    { type: "html_text", expected: "LearnHub Course Catalog" },
                    { type: "html_element", expected: "p" },
                    { type: "html_attribute", expected: "href=" }
                ]
            },
            {
                lessonTitle: "Understanding the Box Model",
                title: "Style a Responsive Feature Card",
                difficulty: "medium",
                marks: 20,
                hints: "Give the .feature-card CSS rule both padding and border-radius declarations.",
                instructions:
                    "Create a `<div class=\"feature-card\">` with an `<h2>` titled `Box Model Practice`, and apply CSS rules for `padding` and `border-radius` inside `<style>`.",
                starter_code: `<div class="feature-card">\n  <h2>Box Model Practice</h2>\n  <p>Clean padding creates breathing room.</p>\n</div>\n\n<style>\n.feature-card {\n  background: #ffffff;\n  border: 1px solid #cbd5e1;\n}\n</style>`,
                expected_output: "A padded white feature card with crisp rounded corners.",
                test_cases: [
                    { type: "html_attribute", expected: "feature-card" },
                    { type: "html_text", expected: "Box Model Practice" },
                    { type: "css_contains", expected: "padding" },
                    { type: "css_contains", expected: "border-radius" }
                ]
            }
        ],
        quizzes: [
            {
                title: "Module 1 Quiz: HTML5 Structure",
                description: "Test semantic tags, heading hierarchy, links, and attributes.",
                time_limit_minutes: 15,
                passing_score: 70,
                questions: [
                    qMcq("Which element defines the primary content landmark of a document?", ["<main>", "<style>", "<meta>", "<script>"], "<main>", "<main> marks the dominant content area for browsers and screen readers."),
                    qMcq("Which attribute specifies the destination URL inside an <a> tag?", ["src", "href", "alt", "title"], "href", "The href attribute defines the target link destination on anchor elements."),
                    qMcq("Which attribute provides alternative text when an image fails to load?", ["alt", "caption", "label", "name"], "alt", "The alt attribute describes the image for screen readers and fallback rendering."),
                    qTf("Every web page should preserve logical heading levels without skipping randomly.", "true", "Logical heading hierarchy (h1 -> h2 -> h3) improves accessibility and SEO."),
                    qShort("Write the HTML tag name used for an unordered bullet list (two letters).", "ul", "<ul> creates an unordered bullet list containing <li> items.")
                ]
            },
            {
                title: "Module 2 Quiz: CSS Box Model",
                description: "Evaluate understanding of CSS selectors, spacing, and contrast.",
                time_limit_minutes: 15,
                passing_score: 70,
                questions: [
                    qMcq("Which Box Model layer sits immediately between the content and the border?", ["Margin", "Padding", "Outline", "Shadow"], "Padding", "Padding provides internal spacing between element content and its border."),
                    qMcq("Which CSS property rounds the corners of an HTML element?", ["corner-style", "border-radius", "edge-curve", "box-round"], "border-radius", "border-radius sets the corner radius of an element's outer border edge."),
                    qMcq("Which selector targets elements with class=\"card\"?", ["#card", ".card", "card()", "*card"], ".card", "A leading dot (.) selects HTML elements matching that class name."),
                    qTf("Setting box-sizing: border-box includes padding and border inside an element's specified width.", "true", "border-box prevents padding from unexpectedly expanding total element width."),
                    qShort("Which CSS property adds space outside an element's border?", "margin", "margin controls the outer spacing separating adjacent elements.")
                ]
            },
            {
                title: "Module 3 Quiz: Flexbox & Responsive Grid",
                description: "Verify one-dimensional and multi-column responsive CSS skills.",
                time_limit_minutes: 15,
                passing_score: 70,
                questions: [
                    qMcq("Which CSS declaration activates Flexbox on a container?", ["layout: flex", "display: flex", "align: flex", "flex: container"], "display: flex", "display: flex turns a container into a flex formatting context."),
                    qMcq("Which Flexbox property spaces items evenly from left edge to right edge?", ["justify-content: space-between", "align-content: stretch", "flex-direction: row", "gap: auto"], "justify-content: space-between", "space-between pushes the first and last flex children to the edges and distributes space between them."),
                    qMcq("Which CSS at-rule applies layout styles only when the viewport matches a width threshold?", ["@keyframes", "@media", "@import", "@supports"], "@media", "@media queries adapt layout rules cleanly across mobile, tablet, and desktop sizes."),
                    qTf("CSS Grid uses display: grid to define rows and columns simultaneously.", "true", "CSS Grid provides full two-dimensional row and column track control."),
                    qShort("Which short CSS property defines spacing between Grid or Flex children without margins?", "gap", "gap cleanly controls row and column gutters between Flex or Grid items.")
                ]
            },
            {
                title: "Final Course Assessment: HTML & CSS Fundamentals",
                description: "Comprehensive check covering HTML5 semantics, Box Model, Flexbox, and responsive CSS.",
                time_limit_minutes: 25,
                passing_score: 70,
                questions: [
                    qMcq("Which semantic HTML element is best suited for a site navigation bar?", ["<nav>", "<span>", "<hr>", "<label>"], "<nav>", "<nav> identifies major navigation blocks across a website."),
                    qMcq("What does a CSS selector prefixed with a dot (.) match?", ["An HTML tag", "A class attribute", "An ID attribute", "A pseudo-element"], "A class attribute", "Class selectors begin with a period (.), allowing reuse across multiple elements."),
                    qMcq("Which value of display enables multi-column CSS Grid tracks?", ["grid", "inline", "table-row", "block"], "grid", "display: grid lets you define columns using grid-template-columns."),
                    qTf("Responsive mobile-first design starts with narrow-screen styles and scales up via min-width media queries.", "true", "Mobile-first stylesheets define compact base styles and layer desktop enhancements cleanly."),
                    qShort("Which HTML attribute makes an input field mandatory before form submission?", "required", "The boolean required attribute enforces non-empty submission in HTML forms.")
                ]
            }
        ]
    },

    // 2. JavaScript from Zero to Hero
    {
        title: "JavaScript from Zero to Hero",
        slug: "javascript-from-zero-to-hero",
        categorySlug: "web-development",
        difficulty: "beginner",
        duration_minutes: 240,
        thumbnail_url: "/images/courses/javascript-zero-to-hero.jpg",
        short_summary: "Learn modern JavaScript from variables and functions to DOM manipulation, events, and building interactive web apps.",
        description:
            "Build a rock-solid foundation in modern JavaScript. Starting from core syntax, strings, and control flow, you will progress through reusable functions, arrays, objects, DOM manipulation, event listeners, and a complete interactive browser project.",
        objectives: [
            "Declare variables safely with const and let and manipulate primitive data types",
            "Write conditional branches, loops, and well-scoped reusable functions",
            "Store and transform structured data using arrays and JavaScript objects",
            "Build interactive browser interfaces with DOM selectors and event listeners"
        ].join("\n"),
        prerequisites: "Basic familiarity with HTML tags and CSS styling is helpful.",
        modules: [
            {
                title: "Module 1: JavaScript Basics",
                description: "Variables, primitive types, operators, and string manipulation.",
                lessons: [
                    makeLesson(
                        "Introduction to JavaScript",
                        15,
                        ["Understand JavaScript's role in browser interactivity", "Log values cleanly with console.log"],
                        "JavaScript turns static web documents into interactive applications. Running inside browser engines, it reacts to user input, updates text, validates forms, and communicates with REST APIs.",
                        "javascript",
                        `const platform = "LearnHub";\nconsole.log("Running JavaScript on", platform);`,
                        ["Use console.log to inspect runtime values while learning", "Modern JavaScript runs directly inside <script> tags"]
                    ),
                    makeLesson(
                        "Variables and Data Types",
                        20,
                        ["Choose between const and let appropriately", "Recognize strings, numbers, booleans, null, and undefined"],
                        "Declare immutable bindings with `const` by default and use `let` only when reassignment is needed. Core primitive types include strings, numbers, booleans, `null`, and `undefined`.",
                        "javascript",
                        `const courseName = "JavaScript from Zero to Hero";\nlet completedLessons = 1;\nconst isEnrolled = true;\ncompletedLessons += 1;`,
                        ["Prefer const over let unless a binding changes", "Avoid legacy var declarations to prevent hoisting bugs"]
                    ),
                    makeLesson(
                        "Operators and Expressions",
                        20,
                        ["Apply arithmetic and logical operators", "Compare values strictly using === and !=="],
                        "JavaScript evaluates arithmetic (`+`, `-`, `*`, `/`, `%`), logical (`&&`, `||`, `!`), and comparison operators. Always use strict equality (`===`) to avoid unexpected type coercion.",
                        "javascript",
                        `const score = 85;\nconst passed = score >= 70 && score <= 100;\nconsole.log("Passed:", passed === true);`,
                        ["Use === instead of == for predictable comparisons", "Combine conditions cleanly with && and ||"]
                    ),
                    makeLesson(
                        "Working with Strings",
                        15,
                        ["Build readable strings with template literals", "Use trim(), toLowerCase(), and includes()"],
                        "Template literals wrapped in backticks allow clean `${expression}` interpolation. Built-in methods like `.trim()` and `.toLowerCase()` help normalize user input.",
                        "javascript",
                        `const learner = "  Amina  ";\nconst clean = learner.trim();\nconsole.log(\`Welcome back, \${clean}!\`);`,
                        ["Template literals avoid messy string concatenation", "Normalize input before searching or comparing"]
                    )
                ]
            },
            {
                title: "Module 2: Control Flow",
                description: "Direct program execution using conditionals, loops, functions, and lexical scope.",
                lessons: [
                    makeLesson(
                        "Conditional Statements",
                        20,
                        ["Branch logic with if, else if, and else", "Return early to keep conditionals shallow"],
                        "Conditional statements execute code only when boolean expressions evaluate to true. Early returns keep validation logic easy to read.",
                        "javascript",
                        `function getGradeStatus(percent) {\n  if (percent >= 70) return "Passed";\n  return "Needs Review";\n}`,
                        ["Keep branches flat using early returns", "Check invalid edge cases first"]
                    ),
                    makeLesson(
                        "Loops",
                        20,
                        ["Iterate over sequences with for and for...of loops", "Avoid infinite loops with clear termination"],
                        "Loops repeat operations across items or ranges. `for...of` iterates directly over array values cleanly without manual index errors.",
                        "javascript",
                        `const topics = ["Variables", "Loops", "DOM"];\nfor (const topic of topics) {\n  console.log("Studying:", topic);\n}`,
                        ["for...of cleanly reads array elements", "Always ensure loop counters progress toward exit"]
                    ),
                    makeLesson(
                        "Functions",
                        25,
                        ["Define reusable functions with parameters and return values", "Compare declarations and arrow functions"],
                        "Functions package reusable logic behind clear inputs and return values so you never duplicate calculations.",
                        "javascript",
                        `const calcPercentage = (done, total) => {\n  if (total <= 0) return 0;\n  return Math.round((done / total) * 100);\n};`,
                        ["Single-purpose functions are easier to test and reuse", "Guard against division by zero"]
                    ),
                    makeLesson(
                        "Scope",
                        15,
                        ["Understand block scope with const/let vs function scope", "Avoid unintended global variables"],
                        "Variables declared inside `{ ... }` blocks stay local to that block. Understanding lexical scope prevents accidental state collisions across functions.",
                        "javascript",
                        `function buildGreeting(name) {\n  const prefix = "Hello";\n  return \`\${prefix}, \${name}\`;\n}`,
                        ["Block scoping isolates temporary variables safely", "Pass inputs via parameters instead of mutating globals"]
                    )
                ]
            },
            {
                title: "Module 3: Arrays, Objects and DOM",
                description: "Manage collections, model structured data, and wire live browser events.",
                lessons: [
                    makeLesson(
                        "Arrays",
                        20,
                        ["Store ordered collections in arrays", "Transform arrays with map and filter"],
                        "Arrays hold ordered lists and provide immutable helpers like `.map()` and `.filter()` to derive transformed collections without mutating originals.",
                        "javascript",
                        `const scores = [55, 82, 91];\nconst passing = scores.filter((s) => s >= 70);\nconsole.log(passing);`,
                        ["filter returns a new array of matching items", "map transforms each element 1-to-1"]
                    ),
                    makeLesson(
                        "Objects",
                        20,
                        ["Model entities with key-value properties", "Extract fields cleanly using destructuring"],
                        "Objects group related attributes such as a course title, category, and duration into a single structured record.",
                        "javascript",
                        `const course = { title: "JavaScript Hero", difficulty: "beginner" };\nconst { title, difficulty } = course;`,
                        ["Object destructuring keeps property reads concise", "JSON mirrors JavaScript object literal syntax"]
                    ),
                    makeLesson(
                        "DOM Manipulation",
                        25,
                        ["Query DOM nodes with document.getElementById and querySelector", "Update textContent safely"],
                        "JavaScript connects to HTML through the Document Object Model (DOM). Use `textContent` instead of `innerHTML` when displaying untrusted strings to stay safe from XSS.",
                        "javascript",
                        `const titleEl = document.getElementById("lesson-title");\nif (titleEl) titleEl.textContent = "DOM Updated!";`,
                        ["textContent updates visible text safely without parsing HTML", "Always check that a queried element exists"]
                    ),
                    makeLesson(
                        "Events and Event Listeners",
                        25,
                        ["Register click and input listeners with addEventListener", "Prevent unintended form reloads cleanly"],
                        "Calling `element.addEventListener(\"click\", handler)` lets you respond immediately to clicks, typing, and form submissions.",
                        "javascript",
                        `const btn = document.getElementById("runBtn");\nbtn?.addEventListener("click", () => {\n  console.log("Button clicked!");\n});`,
                        ["Prefer addEventListener over inline onclick HTML attributes", "Use event.preventDefault() inside form submit handlers"]
                    )
                ]
            },
            {
                title: "Module 4: Practical Project",
                description: "Combine JS state, DOM updates, and testing to ship a working browser mini-app.",
                lessons: [
                    makeLesson(
                        "Project Planning",
                        15,
                        ["Break an interactive widget into state, events, and DOM views", "Define test edge cases before coding"],
                        "Before writing code, identify the data state (e.g. a checklist array), user actions (add item, toggle complete), and DOM rendering function.",
                        "javascript",
                        `// State -> Action -> Render pattern\nconst tasks = [];\nfunction addTask(label) {\n  if (label.trim()) tasks.push({ label, done: false });\n}`,
                        ["Keep application state separate from DOM text", "Validate empty inputs before updating state"]
                    ),
                    makeLesson(
                        "Building an Interactive Application",
                        25,
                        ["Combine HTML markup, CSS styles, and JS event listeners", "Update live UI feedback without page reloads"],
                        "Tie input reading, state updates, and DOM rendering together into one cohesive interactive experience.",
                        "html",
                        `<button id="inc">+1</button> <span id="val">0</span>\n<script>\nlet n = 0;\ndocument.getElementById("inc").addEventListener("click", () => {\n  document.getElementById("val").textContent = String(++n);\n});\n</script>`,
                        ["Small focused render helpers keep UI updates consistent", "Test zero, empty, and repeated-click states"]
                    ),
                    makeLesson(
                        "Testing and Debugging",
                        20,
                        ["Inspect console errors and verify edge cases", "Refactor repeated DOM updates into a helper"],
                        "Use browser DevTools console logs and guard conditions to catch null references and off-by-one counts early.",
                        "javascript",
                        `function safeText(selector, value) {\n  const el = document.querySelector(selector);\n  if (el) el.textContent = value;\n}`,
                        ["Eliminate console errors before considering a feature finished", "Verify keyboard and click interactions cleanly"]
                    )
                ]
            }
        ],
        exercises: [
            {
                lessonTitle: "DOM Manipulation",
                title: "Dynamic Welcome Banner Updater",
                difficulty: "easy",
                marks: 15,
                hints: "Use document.getElementById('banner') and assign banner.textContent = 'JavaScript Ready!'.",
                instructions:
                    "Given `<h2 id=\"banner\">Loading...</h2>`, write JavaScript that selects `#banner` via `document.getElementById` and updates its `textContent` to `JavaScript Ready!`.",
                starter_code: `<h2 id="banner">Loading...</h2>\n\n<script>\n// Write your JavaScript below\n\n</script>`,
                expected_output: "The heading text updates dynamically from Loading... to JavaScript Ready!.",
                test_cases: [
                    { type: "html_attribute", expected: "banner" },
                    { type: "js_contains", expected: "getElementById" },
                    { type: "js_contains", expected: "textContent" },
                    { type: "js_contains", expected: "JavaScript Ready!" }
                ]
            },
            {
                lessonTitle: "Events and Event Listeners",
                title: "Interactive Click Counter",
                difficulty: "medium",
                marks: 20,
                hints: "Select #clickBtn, call addEventListener('click', ...), and update #counter textContent.",
                instructions:
                    "Build a `<button id=\"clickBtn\">Click Me</button>` and `<span id=\"counter\">0</span>`, and attach an `addEventListener(\"click\", ...)` handler that increments and updates `#counter`.",
                starter_code: `<button id="clickBtn">Click Me</button>\n<p>Clicks: <span id="counter">0</span></p>\n\n<script>\nlet count = 0;\n// Attach click listener to clickBtn\n\n</script>`,
                expected_output: "Clicking the button increments the displayed click count inside the preview.",
                test_cases: [
                    { type: "html_element", expected: "button" },
                    { type: "html_attribute", expected: "clickBtn" },
                    { type: "js_contains", expected: "addEventListener" },
                    { type: "js_contains", expected: "textContent" }
                ]
            }
        ],
        quizzes: [
            {
                title: "Module 1 Quiz: JavaScript Basics",
                description: "Check variables, strict equality, operators, and template literals.",
                time_limit_minutes: 15,
                passing_score: 70,
                questions: [
                    qMcq("Which keyword declares a JavaScript variable that cannot be reassigned?", ["var", "let", "const", "static"], "const", "const creates a read-only binding that cannot be reassigned."),
                    qMcq("Which operator checks both value AND data type equality?", ["==", "===", "=", "!="], "===", "=== performs strict equality checking without implicit type coercion."),
                    qMcq("Which string method removes leading and trailing whitespace?", [".clean()", ".strip()", ".trim()", ".cut()"], ".trim()", ".trim() strips whitespace from both ends of a JavaScript string."),
                    qTf("Template literals wrapped in backticks (`...`) support ${expression} interpolation.", "true", "Template literals allow clean multi-line strings and embedded expressions."),
                    qShort("What keyword declares a block-scoped variable whose value may be reassigned later?", "let", "let allows reassignment within its enclosing block scope.")
                ]
            },
            {
                title: "Module 2 Quiz: Control Flow & Functions",
                description: "Verify conditionals, loops, functions, and lexical scope.",
                time_limit_minutes: 15,
                passing_score: 70,
                questions: [
                    qMcq("Which loop iterates directly over the values of an array?", ["for...in", "for...of", "switch", "try...catch"], "for...of", "for...of loops cleanly over iterable values such as arrays."),
                    qMcq("What happens immediately after a function executes a return statement?", ["It continues looping", "It exits the function and returns the value", "It restarts the script", "It throws an error"], "It exits the function and returns the value", "return ends function execution and hands back the result to the caller."),
                    qMcq("Where is a const variable declared inside an if (...) { ... } block accessible?", ["Anywhere globally", "Only inside that if block", "Only in the browser console", "Across all scripts"], "Only inside that if block", "const and let follow block scoping rules."),
                    qTf("Early return statements can simplify nested if/else conditional logic.", "true", "Returning early on invalid or base cases reduces nesting and clarifies intent."),
                    qShort("What keyword defines a classic named JavaScript function?", "function", "The function keyword creates a reusable function declaration.")
                ]
            },
            {
                title: "Module 3 Quiz: Arrays, Objects & DOM",
                description: "Assess array methods, objects, safe DOM updates, and events.",
                time_limit_minutes: 15,
                passing_score: 70,
                questions: [
                    qMcq("Which Array method creates a new array containing only items passing a test callback?", [".map()", ".filter()", ".push()", ".join()"], ".filter()", ".filter() keeps elements for which the predicate returns true."),
                    qMcq("Which DOM property updates plain text safely without interpreting HTML tags?", ["innerHTML", "textContent", "outerHTML", "srcDoc"], "textContent", "textContent inserts literal text and protects against HTML/script injection."),
                    qMcq("Which method registers a click handler without overwriting existing listeners?", ["onclick", "addEventListener", "bindClick", "emit"], "addEventListener", "addEventListener attaches one or more event callbacks cleanly."),
                    qTf("Array.prototype.map transforms every element and returns a new array of the same length.", "true", "map applies the transform callback to each item without modifying the source array."),
                    qShort("Which browser global method selects an element matching a CSS selector (first match)?", "querySelector", "document.querySelector returns the first element matching a CSS selector.")
                ]
            },
            {
                title: "Final Course Assessment: JavaScript from Zero to Hero",
                description: "End-to-end JavaScript evaluation spanning basics, control flow, arrays, and DOM events.",
                time_limit_minutes: 25,
                passing_score: 70,
                questions: [
                    qMcq("What does event.preventDefault() accomplish inside a form submit handler?", ["Deletes the form", "Stops the browser from reloading/submitting the page", "Clears all cookies", "Compiles JavaScript"], "Stops the browser from reloading/submitting the page", "preventDefault() cancels default browser form navigation so JS can handle submission cleanly."),
                    qMcq("Which value does \"hello\".toUpperCase() return?", ["\"hello\"", "\"HELLO\"", "\"Hello\"", "undefined"], "\"HELLO\"", "toUpperCase() returns a new uppercase string."),
                    qMcq("What will `[10, 20, 30].length` evaluate to?", ["2", "3", "30", "0"], "3", "length counts the total elements stored in the array."),
                    qTf("Using strict equality (===) is recommended over loose equality (==) in JavaScript.", "true", "Strict equality avoids surprising implicit type conversions."),
                    qShort("Which method prints diagnostic output to the browser developer console?", "console.log", "console.log outputs values and messages to the developer console.")
                ]
            }
        ]
    },

    // 3. React.js Complete Guide
    {
        title: "React.js Complete Guide",
        slug: "reactjs-complete-guide",
        categorySlug: "web-development",
        difficulty: "intermediate",
        duration_minutes: 220,
        thumbnail_url: "/images/courses/reactjs-complete-guide.jpg",
        short_summary: "Build modular, stateful single-page web applications with React components, hooks, routing, and API integration.",
        description:
            "Take your frontend skills to production grade with React.js. Learn JSX composition, props and reusable UI components, state management with useState, side effects with useEffect, client-side routing, and real REST API loading/error handling.",
        objectives: [
            "Design modular, reusable UI components with clear props and composition",
            "Manage interactive component state cleanly with React hooks",
            "Synchronize components with REST APIs while handling loading and error states",
            "Structure multi-page applications with React Router protected routes"
        ].join("\n"),
        prerequisites: "Solid understanding of HTML, CSS, and JavaScript ES6+ fundamentals.",
        modules: [
            {
                title: "Components, JSX & Props",
                description: "Think in components and pass immutable data cleanly down the UI tree.",
                lessons: [
                    makeLesson("Thinking in React Components", 20, ["Break UI layouts into single-responsibility components", "Write valid JSX expressions"], "React applications compose small reusable functions that return declarative UI descriptions in JSX.", "javascript", `function CourseBadge({ label }) {\n  return <span className="badge">{label}</span>;\n}`, ["Component names always start with an uppercase letter", "Return one parent element or React Fragment"]),
                    makeLesson("Props & Conditional Rendering", 20, ["Pass read-only data via props", "Render loading and empty states cleanly"], "Props pass data and callbacks from parent to child. Short-circuit (`&&`) and ternary operators keep conditional rendering clear.", "javascript", `function StatusPill({ published }) {\n  return <span>{published ? "Published" : "Draft"}</span>;\n}`, ["Never mutate props directly inside a child", "Provide clean fallbacks when optional props are omitted"]),
                    makeLesson("Rendering Lists & Keys", 20, ["Transform arrays into JSX elements using .map()", "Supply stable unique keys"], "Every list item returned from `.map()` needs a unique `key` attribute (such as database `id`) so React reconciles DOM updates accurately.", "javascript", `{categories.map((cat) => (\n  <li key={cat.id}>{cat.name}</li>\n))}`, ["Use stable IDs as keys rather than array indexes when items reorder", "Keep list item markup focused and readable"])
                ]
            },
            {
                title: "State & Lifecycle Hooks",
                description: "Handle user input, forms, and asynchronous API fetches cleanly.",
                lessons: [
                    makeLesson("Managing State with useState", 25, ["Initialize and update state immutably", "Build controlled form inputs"], "Calling `const [value, setValue] = useState(initial)` lets React track interactive values and re-render cleanly when `setValue` is called.", "javascript", `const [query, setQuery] = useState("");\n<input value={query} onChange={(e) => setQuery(e.target.value)} />`, ["Never mutate arrays or objects directly in state", "Controlled inputs keep React state as single source of truth"]),
                    makeLesson("Fetching Data with useEffect", 25, ["Fetch REST endpoints on mount or dependency change", "Always render loading and error states cleanly"], "`useEffect` synchronizes components with external systems like Axios HTTP requests. Wrap fetches in `try/catch/finally`.", "javascript", `useEffect(() => {\n  courseService.getCourses().then((d) => setCourses(d.courses || []));\n}, []);`, ["Include reactive dependencies in the dependency array", "Always clean up timers or listeners inside the effect return function"]),
                    makeLesson("Custom Hooks & Derived State with useMemo", 20, ["Avoid redundant state for filtered/sorted lists", "Extract shared logic into custom hooks"], "Deriving filtered arrays with `useMemo` avoids extra renders and keeps component state minimal.", "javascript", `const filtered = useMemo(() => courses.filter((c) => c.title.includes(q)), [courses, q]);`, ["Derive computed values during render instead of duplicating state", "Prefix custom hooks with use"])
                ]
            },
            {
                title: "Routing, Context & Architecture",
                description: "Connect pages with React Router and share authentication context globally.",
                lessons: [
                    makeLesson("Client-Side Routing with React Router", 20, ["Configure BrowserRouter, Routes, Route, and Link", "Read dynamic URL params with useParams"], "React Router renders matching page components without full page reloads using `<Routes>` and `<Link>`.", "javascript", `const { id } = useParams();\n<Link to={\`/courses/\${id}\`}>Course Details</Link>`, ["Use <Link> instead of <a> for internal app navigation", "Register fallback routes cleanly"]),
                    makeLesson("Global State with Context API", 25, ["Share auth state across Navbar and ProtectedRoute", "Consume context with useContext"], "React Context avoids passing props through every intermediate layout component.", "javascript", `const AuthContext = createContext(null);\nexport const useAuth = () => useContext(AuthContext);`, ["Keep context focused on truly cross-cutting state like auth or theme", "Wrap provider around the root app"]),
                    makeLesson("Protected Role Routes & Production Builds", 20, ["Guard routes by authentication and role", "Bundle React apps cleanly with Vite build"], "A ProtectedRoute wrapper inspects the current user role and redirects unauthorized visitors cleanly before rendering restricted dashboards.", "javascript", `if (!isAuthenticated) return <Navigate to="/login" replace />;`, ["Always enforce authorization on the backend API too, never only in React", "Run vite build to verify bundle cleanliness"])
                ]
            }
        ],
        exercises: [
            {
                lessonTitle: "Thinking in React Components",
                title: "Create a CourseCard Component Snippet",
                difficulty: "easy",
                marks: 15,
                hints: "Declare a CourseCard function component accepting { title, level } props and returning JSX with <h3>.",
                instructions:
                    "Write a JavaScript/JSX snippet defining a function component named `CourseCard` that accepts `{ title, level }` props and renders an `<h3>` showing `{title}` and a `<span>` showing `{level}`.",
                starter_code: `// Define your CourseCard React component below\nfunction CourseCard(props) {\n  return (\n    <article>\n      \n    </article>\n  );\n}`,
                expected_output: "A valid CourseCard function returning JSX with h3 title and level badge.",
                test_cases: [
                    { type: "js_contains", expected: "function CourseCard" },
                    { type: "js_contains", expected: "return" },
                    { type: "html_element", expected: "h3" },
                    { type: "js_contains", expected: "title" }
                ]
            },
            {
                lessonTitle: "Managing State with useState",
                title: "Controlled Search Input State",
                difficulty: "medium",
                marks: 20,
                hints: "Use useState('') for query state and update it inside an onChange handler.",
                instructions:
                    "Write a React component `CourseSearch` using `useState(\"\")` for `query`, rendering an `<input>` with `value={query}` and `onChange` updating the state.",
                starter_code: `import { useState } from "react";\n\nfunction CourseSearch() {\n  // Add useState and controlled input below\n  return <input placeholder="Search courses..." />;\n}`,
                expected_output: "Controlled React search input driven by useState.",
                test_cases: [
                    { type: "js_contains", expected: "useState" },
                    { type: "js_contains", expected: "onChange" },
                    { type: "js_contains", expected: "value=" }
                ]
            }
        ],
        quizzes: [
            {
                title: "Module 1 Quiz: Components & Props",
                description: "Test JSX rules, props flow, and list keys.",
                time_limit_minutes: 15,
                passing_score: 70,
                questions: [
                    qMcq("Why must React list items rendered via .map() include a unique key prop?", ["For CSS styling", "So React can efficiently identify added, updated, or removed elements", "To send keys to the SQL database", "To enable TypeScript"], "So React can efficiently identify added, updated, or removed elements", "Keys give sibling elements a stable identity during reconciliation."),
                    qMcq("How does data normally flow between React parent and child components?", ["Bottom-up through props", "Top-down from parent to child via props", "Through global DOM events only", "Via CSS variables"], "Top-down from parent to child via props", "React enforces unidirectional data flow via immutable props."),
                    qMcq("What must a React component function name begin with?", ["A lowercase letter", "An uppercase letter", "An underscore", "A dollar sign"], "An uppercase letter", "Uppercase names tell JSX to render a component rather than a built-in HTML tag."),
                    qTf("A child component should never directly mutate the props object passed to it.", "true", "Props are read-only inputs owned by the parent component."),
                    qShort("What syntax lets JavaScript files describe HTML-like React UI trees?", "JSX", "JSX compiles into React element creation calls.")
                ]
            },
            {
                title: "Module 2 Quiz: State & Effects",
                description: "Evaluate useState, controlled inputs, and useEffect.",
                time_limit_minutes: 15,
                passing_score: 70,
                questions: [
                    qMcq("Which React hook stores local reactive component state?", ["useRef", "useState", "useNavigate", "useParams"], "useState", "useState returns the current state value and a setter function that triggers re-render."),
                    qMcq("What happens if you pass an empty dependency array [] to useEffect?", ["It never runs", "It runs after the initial mount (and cleans up on unmount)", "It runs on every keystroke", "It blocks rendering"], "It runs after the initial mount (and cleans up on unmount)", "An empty dependency array tells React the effect has no reactive dependencies."),
                    qMcq("What makes a React <input> a controlled component?", ["CSS width", "Its value is bound to React state and updated via onChange", "Putting defaultValue only", "Disabling autocomplete"], "Its value is bound to React state and updated via onChange", "Controlled inputs keep form state synchronized inside React."),
                    qTf("Updating React state directly without calling its setter function triggers a re-render automatically.", "false", "React only schedules a re-render when you invoke the state setter."),
                    qShort("Which React hook caches derived calculations between renders based on dependencies?", "useMemo", "useMemo recomputes expensive derived data only when dependencies change.")
                ]
            },
            {
                title: "Module 3 Quiz: Routing & Context",
                description: "Test React Router and shared auth context patterns.",
                time_limit_minutes: 15,
                passing_score: 70,
                questions: [
                    qMcq("Which React Router hook reads dynamic segments like :id from the URL?", ["useState", "useParams", "useEffect", "useContext"], "useParams", "useParams returns an object of key/value pairs from dynamic URL parameters."),
                    qMcq("Which component prevents full browser page reloads when navigating internally?", ["<a>", "<Link>", "<button>", "<div>"], "<Link>", "<Link> intercepts clicks to update history client-side without full reloads."),
                    qMcq("Does frontend ProtectedRoute alone secure private backend data?", ["Yes, completely", "No—the backend must also enforce JWT authentication and role authorization", "Only in Firefox", "Only with Tailwind"], "No—the backend must also enforce JWT authentication and role authorization", "Client routes improve UX, while server middleware actually secures endpoints and data."),
                    qTf("React Context lets deeply nested components read auth state without prop drilling.", "true", "Context provides shared state cleanly to any descendant consumer."),
                    qShort("Which React Router component redirects declaratively inside JSX?", "Navigate", "<Navigate to=\"/login\" replace /> redirects during render.")
                ]
            },
            {
                title: "Final Course Assessment: React.js Complete Guide",
                description: "Comprehensive React evaluation across components, hooks, routing, and security.",
                time_limit_minutes: 25,
                passing_score: 70,
                questions: [
                    qMcq("What does a React state update do if you pass an object without copying previous fields?", ["Automatically deep merges it", "Replaces the state value with the new object", "Throws a network error", "Deletes localStorage"], "Replaces the state value with the new object", "useState replaces state rather than merging, so spread previous properties when updating objects."),
                    qMcq("Where should asynchronous API fetches typically live in a function component?", ["Inside render return JSX", "Inside useEffect or event handlers", "Inside CSS files", "Inside index.html"], "Inside useEffect or event handlers", "Side effects belong in event handlers or useEffect hooks."),
                    qMcq("Which hook reads values provided by AuthContext.Provider?", ["useContext", "useCallback", "useMemo", "useId"], "useContext", "useContext subscribes the component to the nearest matching Context Provider."),
                    qTf("Always render clear loading and error states when fetching remote API data in React.", "true", "Explicit loading and error states give learners immediate, reliable feedback."),
                    qShort("Which build tool bundles LearnHub's React frontend?", "Vite", "Vite serves fast HMR in development and bundles production assets.")
                ]
            }
        ]
    },

    // 4. Node.js & Express Backend Development
    {
        title: "Node.js & Express Backend Development",
        slug: "nodejs-express-backend-development",
        categorySlug: "web-development",
        difficulty: "intermediate",
        duration_minutes: 210,
        thumbnail_url: "/images/courses/nodejs-express-backend.jpg",
        short_summary: "Build secure REST APIs with Node.js, Express, JWT authentication, role authorization, and parameterized MySQL queries.",
        description:
            "Learn how real backend services work under the hood. You will structure Express routes and controllers, validate incoming requests, hash passwords with bcryptjs, issue JSON Web Tokens, enforce role-based access control, and query MySQL safely.",
        objectives: [
            "Design clean RESTful routes and modular Express controller functions",
            "Authenticate users with bcryptjs password hashing and JWT bearer tokens",
            "Enforce role authorization and ownership checks on protected routes",
            "Write parameterized SQL queries and handle errors with proper HTTP status codes"
        ].join("\n"),
        prerequisites: "Comfort with JavaScript fundamentals and basic relational database concepts.",
        modules: [
            {
                title: "Express Architecture & REST APIs",
                description: "Set up Express apps, JSON middleware, status codes, and modular routing.",
                lessons: [
                    makeLesson("Node.js Runtime & Express App Setup", 20, ["Initialize an Express app and parse JSON bodies", "Configure CORS safely with environment variables"], "Express structures HTTP endpoints cleanly on top of Node.js. Applying `express.json()` and `cors()` middleware prepares incoming API requests for controllers.", "javascript", `const express = require("express");\nconst app = express();\napp.use(express.json());\napp.get("/api/health", (req, res) => res.json({ ok: true }));`, ["Never hardcode ports or secrets in source files", "Separate route definitions from controller logic"]),
                    makeLesson("REST Endpoints & HTTP Status Codes", 20, ["Choose proper GET, POST, PUT, PATCH, and DELETE methods", "Return accurate 2xx and 4xx status codes"], "Semantic status codes tell clients immediately whether a request succeeded (`200`/`201`), failed validation (`400`), lacked auth (`401`), or was forbidden (`403`).", "javascript", `if (!title?.trim()) {\n  return res.status(400).json({ message: "Title is required." });\n}`, ["201 indicates resource creation; 409 marks duplicate conflicts", "Always return structured JSON error messages"]),
                    makeLesson("Connecting Express to MySQL", 25, ["Use a connection pool with mysql2/promise", "Prevent SQL injection via parameterized placeholders"], "Connection pools reuse database connections efficiently. Parameterized queries (`?`) isolate user values from SQL syntax.", "javascript", `const [rows] = await db.execute("SELECT id, title FROM courses WHERE id = ?", [courseId]);`, ["Never concatenate req.body or req.params into SQL strings", "Use transactions for multi-table writes"])
                ]
            },
            {
                title: "Authentication & Role Authorization",
                description: "Hash passwords securely and guard protected routes with JWT middleware.",
                lessons: [
                    makeLesson("Password Hashing with bcryptjs", 20, ["Hash passwords with salt rounds before INSERT", "Verify login attempts with bcrypt.compare"], "Plain-text passwords must never be saved or logged. `bcryptjs` applies per-user salting and adaptive hashing.", "javascript", `const hash = await bcrypt.hash(password, 10);\nconst ok = await bcrypt.compare(inputPassword, hash);`, ["Always exclude password columns from SELECT responses", "Enforce minimum password length validation"]),
                    makeLesson("JWT Authentication Middleware", 25, ["Sign JWT payloads with JWT_SECRET", "Verify Bearer Authorization headers in middleware"], "Authentication middleware verifies the `Authorization: Bearer <token>` header, attaches `req.user`, and rejects invalid tokens with `401`.", "javascript", `const token = req.headers.authorization?.split(" ")[1];\nconst decoded = jwt.verify(token, process.env.JWT_SECRET);`, ["Keep JWT secrets out of version control using .env", "Set explicit token expiration lifetimes"]),
                    makeLesson("Role Authorization & Ownership Checks", 20, ["Restrict admin and instructor routes cleanly", "Verify resource ownership before updates/deletes"], "Authentication proves who you are; authorization verifies what you can do (`student` vs `instructor` vs `admin`) plus resource ownership.", "javascript", `if (req.user.role !== "admin" && course.instructor_id !== req.user.id) {\n  return res.status(403).json({ message: "Forbidden." });\n}`, ["Return 403 Forbidden when an authenticated user lacks role permissions", "Check ownership inside every edit/delete controller"])
                ]
            },
            {
                title: "Error Handling, File Generation & Deployment",
                description: "Handle failures cleanly, stream PDFs, and prepare servers for production.",
                lessons: [
                    makeLesson("Structured Validation & Error Handling", 20, ["Catch async errors without crashing the server", "Avoid leaking internal stack traces to clients"], "Wrap database operations in `try/catch`, log diagnostics on the server, and send clean error responses.", "javascript", `try {\n  // query\n} catch (err) {\n  console.error(err.message);\n  return res.status(500).json({ message: "Server error." });\n}`, ["Validate numeric route params before querying", "Check Express app.listen(port, err) errors cleanly"]),
                    makeLesson("Streaming PDF Credentials & Files", 20, ["Generate PDF buffers dynamically with PDFKit", "Set Content-Type and Content-Disposition headers"], "Express endpoints can stream generated PDF certificates directly to authenticated learners with proper MIME headers.", "javascript", `res.setHeader("Content-Type", "application/pdf");\nres.setHeader("Content-Disposition", 'attachment; filename="certificate.pdf"');`, ["Verify authorization before streaming any user document", "Check revocation status before serving certificates"]),
                    makeLesson("Production Environment Security", 20, ["Separate .env configuration from repository code", "Configure CORS and .gitignore properly"], "Use `.env.example` templates for team onboarding while keeping `.env` secrets ignored by Git.", "javascript", `app.use(cors({ origin: process.env.CLIENT_URL }));`, ["Never expose server secrets via frontend environment prefixes", "Validate startup dependencies cleanly"])
                ]
            }
        ],
        exercises: [
            {
                lessonTitle: "REST Endpoints & HTTP Status Codes",
                title: "Build an Express Health & Status Route",
                difficulty: "easy",
                marks: 15,
                hints: "Use app.get('/api/status', ...) and respond with res.status(200).json({ status: 'ok' }).",
                instructions:
                    "Write an Express GET route handler for `'/api/status'` that responds with HTTP status `200` and JSON `{ status: \"ok\" }`.",
                starter_code: `// Write an Express GET route below\napp.get("/api/status", (req, res) => {\n  \n});`,
                expected_output: "An Express GET endpoint returning HTTP 200 JSON status.",
                test_cases: [
                    { type: "js_contains", expected: "app.get" },
                    { type: "js_contains", expected: "/api/status" },
                    { type: "js_contains", expected: "res.status(200)" },
                    { type: "js_contains", expected: "json" }
                ]
            },
            {
                lessonTitle: "Role Authorization & Ownership Checks",
                title: "Write a Role Guard Middleware Function",
                difficulty: "medium",
                marks: 20,
                hints: "Check if !allowedRoles.includes(req.user.role) and return res.status(403).json(...).",
                instructions:
                    "Complete the `authorizeRoles` middleware function so that if `req.user` does not have an allowed role, it returns `res.status(403).json(...)`, otherwise calls `next()`.",
                starter_code: `function authorizeRoles(...allowedRoles) {\n  return (req, res, next) => {\n    // Check req.user.role against allowedRoles\n    \n  };\n}`,
                expected_output: "Role guard returning 403 on unauthorized roles and calling next() when permitted.",
                test_cases: [
                    { type: "js_contains", expected: "allowedRoles.includes" },
                    { type: "js_contains", expected: "403" },
                    { type: "js_contains", expected: "next()" }
                ]
            }
        ],
        quizzes: [
            {
                title: "Module 1 Quiz: Express & REST APIs",
                description: "Test HTTP methods, status codes, and parameterized SQL.",
                time_limit_minutes: 15,
                passing_score: 70,
                questions: [
                    qMcq("Which HTTP status code indicates that a new resource was successfully created?", ["200", "201", "401", "404"], "201", "201 Created signals successful creation of a new server resource."),
                    qMcq("Why must SQL queries use ? placeholders instead of string concatenation?", ["Faster CSS rendering", "To prevent SQL injection attacks", "To shorten URLs", "To enable CORS"], "To prevent SQL injection attacks", "Prepared statement placeholders treat input strictly as data rather than SQL syntax."),
                    qMcq("Which Express middleware parses incoming application/json request bodies?", ["express.static()", "express.json()", "cors()", "dotenv()"], "express.json()", "express.json() populates req.body from JSON payloads."),
                    qTf("A REST endpoint returning 409 Conflict indicates a duplicate or conflicting resource state.", "true", "409 is standard for duplicate emails, enrollments, or category names."),
                    qShort("Which Node library manages MySQL connections with Promises in LearnHub?", "mysql2", "mysql2/promise provides async/await connection pools.")
                ]
            },
            {
                title: "Module 2 Quiz: Auth & Security",
                description: "Verify bcrypt password hashing, JWT verification, and RBAC.",
                time_limit_minutes: 15,
                passing_score: 70,
                questions: [
                    qMcq("Which status code means an authenticated user lacks permission for a resource?", ["400", "401", "403", "500"], "403", "401 means unauthenticated; 403 Forbidden means authenticated without permission."),
                    qMcq("Should hashed passwords ever be returned in GET /api/profile/me responses?", ["Yes, for debugging", "No, never expose password hashes in API responses", "Only for admins", "Only over HTTP"], "No, never expose password hashes in API responses", "API responses must explicitly select safe non-sensitive user fields."),
                    qMcq("Which method verifies an incoming JWT signature on the server?", ["jwt.sign()", "jwt.verify()", "bcrypt.hash()", "crypto.randomBytes()"], "jwt.verify()", "jwt.verify decodes and validates the cryptographic signature and expiration."),
                    qTf("Frontend role checks alone are sufficient to prevent unauthorized API calls.", "false", "Attackers can call APIs directly via HTTP clients; authorization must run on the server."),
                    qShort("Which package hashes passwords with salt before storing them in MySQL?", "bcryptjs", "bcryptjs hashes and compares passwords safely.")
                ]
            },
            {
                title: "Module 3 Quiz: Error Handling & Production",
                description: "Assess server error handling, file streaming, and environment security.",
                time_limit_minutes: 15,
                passing_score: 70,
                questions: [
                    qMcq("Which HTTP Content-Type header tells the browser a response is a downloadable PDF?", ["application/json", "text/html", "application/pdf", "image/svg+xml"], "application/pdf", "application/pdf identifies PDF binary streams cleanly."),
                    qMcq("Should `.env` files containing JWT_SECRET be committed to GitHub?", ["Yes", "No—keep .env ignored in .gitignore and commit .env.example templates only", "Only in public repos", "Only on Windows"], "No—keep .env ignored in .gitignore and commit .env.example templates only", "Secrets belong strictly in environment configuration outside source control."),
                    qMcq("In Express 5, why should app.listen(port, callback) check `if (err)`?", ["To reload CSS", "Because bind failures like EADDRINUSE pass err into the callback", "To parse cookies", "To start MySQL"], "Because bind failures like EADDRINUSE pass err into the callback", "Checking err ensures failed server binds exit cleanly with diagnostics rather than swallowing errors."),
                    qTf("Environment variables like CORS CLIENT_URL allow deploying the same code across local and production hosts.", "true", "Externalizing configuration keeps environment-specific URLs flexible."),
                    qShort("Which Node library does LearnHub use to generate landscape A4 PDF certificates?", "pdfkit", "PDFKit builds programmatic vector PDF documents on Node.js.")
                ]
            },
            {
                title: "Final Course Assessment: Node.js & Express Backend",
                description: "End-to-end backend engineering evaluation.",
                time_limit_minutes: 25,
                passing_score: 70,
                questions: [
                    qMcq("What must a controller do before executing an UPDATE across multiple dependent tables?", ["Start a database transaction and commit/rollback cleanly", "Disable foreign keys", "Skip validation", "Clear browser cache"], "Start a database transaction and commit/rollback cleanly", "Transactions guarantee all-or-nothing integrity."),
                    qMcq("What status code is returned when a required Authorization header is missing?", ["200", "304", "401", "404"], "401", "401 Unauthorized indicates missing or invalid authentication credentials."),
                    qMcq("Where should untrusted student HTML/JS code always execute?", ["Using eval() in Node.js", "In a sandboxed browser iframe on the client", "Inside MySQL triggers", "Via child_process.exec"], "In a sandboxed browser iframe on the client", "Executing untrusted code on the backend exposes the server; isolate it client-side."),
                    qTf("Ownership checks ensure an instructor cannot modify another instructor's course.", "true", "Comparing course.instructor_id against req.user.id protects instructor-owned data."),
                    qShort("Which standard HTTP header carries a JWT from React to Express?", "Authorization", "Clients send `Authorization: Bearer <token>`.")
                ]
            }
        ]
    },

    // 5. Python Programming for Beginners
    {
        title: "Python Programming for Beginners",
        slug: "python-programming-for-beginners",
        categorySlug: "programming-languages",
        difficulty: "beginner",
        duration_minutes: 170,
        thumbnail_url: "/images/courses/python-programming.jpg",
        short_summary: "Learn Python syntax, data structures, functions, and problem-solving patterns from the ground up.",
        description:
            "Start your programming journey with Python's clear, readable syntax. Explore variables, strings, lists, dictionaries, loops, and reusable functions while solving structured programming exercises and quizzes.",
        objectives: [
            "Write clean, properly indented Python scripts using variables and expressions",
            "Control program flow with if/elif/else statements and for/while loops",
            "Organize data using Python lists, tuples, sets, and dictionaries",
            "Decompose problems into testable functions with return values"
        ].join("\n"),
        prerequisites: "No prior programming background needed.",
        modules: [
            {
                title: "Python Syntax & Data Types",
                description: "Indentation, variables, numbers, strings, and console formatting.",
                lessons: [
                    makeLesson("Writing Your First Python Program", 15, ["Understand indentation-driven syntax", "Display formatted output with print()"], "Python uses whitespace indentation rather than curly braces to group code blocks, emphasizing readability and clean structure.", "python", `name = "LearnHub Student"\nprint(f"Welcome to Python, {name}!")`, ["Consistent 4-space indentation is mandatory in Python", "f-strings provide clean variable formatting"]),
                    makeLesson("Numbers, Strings & Type Conversion", 20, ["Work with int, float, and str types", "Convert strings safely with int() and float()"], "Python dynamically infers variable types, while explicit functions like `int()` and `str()` let you convert values safely during calculations.", "python", `lessons = 12\ncompleted = 9\npercent = round((completed / lessons) * 100)\nprint(f"Progress: {percent}%")`, ["Use float division / vs integer floor division // deliberately", "Type names clarify conversion"]),
                    makeLesson("Lists & Tuples", 20, ["Create ordered sequences with lists", "Slice lists and append new elements"], "Lists store mutable ordered collections, whereas tuples represent fixed sequences that should not change.", "python", `topics = ["Variables", "Loops", "Functions"]\ntopics.append("Dictionaries")\nprint(topics[0], len(topics))`, ["List indexing starts at 0", "len() returns the item count of sequences"])
                ]
            },
            {
                title: "Conditionals, Loops & Functions",
                description: "Write decision-making code and clean reusable functions.",
                lessons: [
                    makeLesson("if, elif & else Decisions", 20, ["Evaluate boolean conditions with and, or, not", "Handle multiple branches cleanly"], "Python checks conditions from top to bottom and runs the first matching indented block.", "python", `score = 78\nif score >= 70:\n    status = "Passed"\nelse:\n    status = "Retry"`, ["Order specific conditions before fallback else clauses", "Python booleans are capitalized: True and False"]),
                    makeLesson("Iterating with for & while Loops", 20, ["Iterate ranges using range(start, stop)", "Loop directly over list elements"], "Python's `for` loop iterates cleanly over lists, strings, and `range()` sequences.", "python", `total = 0\nfor mark in [80, 90, 85]:\n    total += mark\nprint(total / 3)`, ["Prefer for loops over manual index counters when iterating collections", "Always update while-loop conditions"]),
                    makeLesson("Defining Functions with def", 20, ["Declare parameters and default values", "Return computed outputs with return"], "Functions defined via `def` encapsulate reusable logic and make complex programs easy to maintain.", "python", `def is_passing(score, minimum=70):\n    return score >= minimum`, ["Default parameters keep common calls simple", "Return values rather than only printing inside helpers"])
                ]
            },
            {
                title: "Dictionaries, Files & Clean Problem Solving",
                description: "Work with key-value mappings and handle exceptions safely.",
                lessons: [
                    makeLesson("Working with Dictionaries", 20, ["Store key-value pairs using dict", "Safely look up optional keys with .get()"], "Dictionaries map unique keys to values in constant average time, making them ideal for structured records.", "python", `student = {"name": "Amina", "role": "student"}\nprint(student.get("role", "guest"))`, ["dict.get(key, fallback) prevents KeyError crashes", "Iterate key/value pairs using .items()"]),
                    makeLesson("List Comprehensions", 15, ["Transform and filter lists concisely", "Keep comprehensions readable"], "List comprehensions combine iteration and optional filtering into one expressive expression.", "python", `scores = [50, 72, 95, 64]\npassing = [s for s in scores if s >= 70]`, ["Keep comprehensions short; use regular loops for multi-step logic", "Readability counts"]),
                    makeLesson("Handling Errors with try & except", 20, ["Catch ValueError on invalid user input", "Prevent unexpected script termination"], "Anticipate invalid inputs or missing files using `try` and specific `except` handlers.", "python", `try:\n    age = int("abc")\nexcept ValueError:\n    print("Please enter a whole number.")`, ["Catch specific exceptions instead of bare except:", "Provide clear corrective error messages"])
                ]
            }
        ],
        exercises: [
            {
                lessonTitle: "Defining Functions with def",
                title: "Python Average Calculator Function",
                difficulty: "easy",
                marks: 15,
                hints: "Define `def calculate_average(scores):` and return `sum(scores) / len(scores)`.",
                instructions:
                    "Write a Python function named `calculate_average(scores)` that returns the arithmetic mean of a non-empty list of numbers using `def` and `return`.",
                starter_code: `def calculate_average(scores):\n    # Compute and return the average\n    pass\n\nprint(calculate_average([80, 90, 100]))`,
                expected_output: "Returns 90.0 for [80, 90, 100].",
                test_cases: [
                    { type: "regex_match", expected: "def\\s+calculate_average\\s*\\(" },
                    { type: "js_contains", expected: "return" },
                    { type: "js_contains", expected: "len(" }
                ]
            },
            {
                lessonTitle: "Working with Dictionaries",
                title: "Build a Course Record Dictionary",
                difficulty: "easy",
                marks: 15,
                hints: "Create a dictionary named `course` with keys 'title' and 'published' set to True.",
                instructions:
                    "Create a Python dictionary named `course` containing `'title': 'Python Basics'` and `'published': True`, and print the title using `.get()`.",
                starter_code: `# Define the course dictionary below\ncourse = {}\nprint(course.get("title"))`,
                expected_output: "Prints 'Python Basics' safely from the course dictionary.",
                test_cases: [
                    { type: "js_contains", expected: "course =" },
                    { type: "js_contains", expected: "True" },
                    { type: "js_contains", expected: ".get(" }
                ]
            }
        ],
        quizzes: [
            {
                title: "Module 1 Quiz: Python Syntax",
                description: "Check Python indentation, types, lists, and f-strings.",
                time_limit_minutes: 15,
                passing_score: 70,
                questions: [
                    qMcq("How does Python group statements inside loops and functions?", ["Curly braces {}", "Consistent indentation", "Semicolons ;", "begin/end keywords"], "Consistent indentation", "Python uses indentation to denote code block boundaries."),
                    qMcq("What index selects the first element of a Python list?", ["1", "0", "-1", "first"], "0", "Python uses zero-based indexing."),
                    qMcq("Which built-in function returns the number of items in a Python list?", ["size()", "count()", "len()", "length()"], "len()", "len(sequence) returns item length."),
                    qTf("A Python tuple can be modified in place after creation using .append().", "false", "Tuples are immutable sequences."),
                    qShort("Which built-in Python function prints text to standard output?", "print", "print() writes values to standard output.")
                ]
            },
            {
                title: "Module 2 Quiz: Control Flow & Functions",
                description: "Evaluate Python branching, loops, and def functions.",
                time_limit_minutes: 15,
                passing_score: 70,
                questions: [
                    qMcq("Which keyword introduces an else-if branch in Python?", ["elseif", "else if", "elif", "switch"], "elif", "Python shortens else if to elif."),
                    qMcq("What sequence of numbers does range(3) produce?", ["1, 2, 3", "0, 1, 2", "0, 1, 2, 3", "1, 2"], "0, 1, 2", "range(n) starts at 0 and stops before n."),
                    qMcq("Which keyword defines a function in Python?", ["function", "fn", "def", "func"], "def", "Python functions are declared with def."),
                    qTf("Boolean values in Python are written as True and False with capital initial letters.", "true", "True and False are capitalized keywords in Python."),
                    qShort("Which keyword exits a Python function and passes a result back?", "return", "return hands back a function's result.")
                ]
            },
            {
                title: "Module 3 Quiz: Dictionaries & Exceptions",
                description: "Assess dictionary lookups, comprehensions, and try/except.",
                time_limit_minutes: 15,
                passing_score: 70,
                questions: [
                    qMcq("Which dictionary method safely avoids a KeyError when a key might be missing?", [".find()", ".get()", ".fetch()", ".has()"], ".get()", "dict.get(key, default) returns None or default if absent."),
                    qMcq("Which construct handles runtime exceptions gracefully in Python?", ["try / catch", "try / except", "check / fail", "handle / rescue"], "try / except", "Python handles exceptions with try and except blocks."),
                    qMcq("What does `{x for x in [1, 2, 2, 3]}` create?", ["A list", "A set of unique elements {1, 2, 3}", "A tuple", "An integer"], "A set of unique elements {1, 2, 3}", "Curly braces without key:value colons build a unique set."),
                    qTf("Dictionary keys in Python must be unique.", "true", "Assigning an existing key overwrites its previous value."),
                    qShort("Which method returns both keys and values when looping over a Python dictionary?", "items", "for k, v in d.items(): iterates over key-value tuples.")
                ]
            },
            {
                title: "Final Course Assessment: Python Programming",
                description: "Comprehensive check of Python fundamentals.",
                time_limit_minutes: 25,
                passing_score: 70,
                questions: [
                    qMcq("Which symbol begins a single-line comment in Python?", ["//", "/*", "#", "--"], "#", "Python uses # for comments."),
                    qMcq("What is the output of `len(\"LearnHub\")`?", ["7", "8", "9", "0"], "8", "LearnHub has 8 characters."),
                    qMcq("Which operator checks equality in Python?", ["=", "===", "==", ":="], "==", "== compares value equality in Python."),
                    qTf("A Python function with no return statement returns None implicitly.", "true", "Functions without an explicit return value yield None."),
                    qShort("Which built-in function returns the total sum of a list of numbers?", "sum", "sum(iterable) computes numeric totals cleanly.")
                ]
            }
        ]
    },

    // 6. Java Programming Fundamentals
    {
        title: "Java Programming Fundamentals",
        slug: "java-programming-fundamentals",
        categorySlug: "programming-languages",
        difficulty: "beginner",
        duration_minutes: 195,
        thumbnail_url: "/images/courses/java-programming.jpg",
        short_summary: "Learn object-oriented programming in Java—classes, methods, collections, encapsulation, and exception safety.",
        description:
            "Build strong object-oriented software engineering habits with Java. Learn static typing, control flow, classes and constructors, encapsulation, interfaces, ArrayLists, and clean exception handling.",
        objectives: [
            "Write strongly typed Java methods and control flow statements",
            "Model real-world entities using Java classes, fields, and constructors",
            "Apply encapsulation, inheritance, and interface polymorphism",
            "Work with Java ArrayLists and try-catch exception handling"
        ].join("\n"),
        prerequisites: "Basic familiarity with computers and logical problem solving.",
        modules: [
            {
                title: "Java Basics & Strong Typing",
                description: "Main method entrypoint, primitive types, and control flow.",
                lessons: [
                    makeLesson("Structure of a Java Program", 20, ["Recognize class wrappers and main entrypoint", "Print formatted console lines"], "Every standalone Java application runs inside a `class` containing `public static void main(String[] args)`.", "java", `public class Main {\n  public static void main(String[] args) {\n    System.out.println("Hello, LearnHub Java!");\n  }\n}`, ["Java requires explicit types on variables and method signatures", "Statements end with semicolons"]),
                    makeLesson("Primitives, Strings & Conditionals", 20, ["Choose int, double, boolean, and String", "Write type-safe if/else conditions"], "Java distinguishes primitive values (`int`, `double`, `boolean`) from reference objects like `String`. Use `.equals()` when comparing strings.", "java", `String role = "student";\nif (role.equals("student")) {\n  System.out.println("Student portal enabled");\n}`, ["Compare Java Strings with .equals(), never ==", "Use double for decimal values"]),
                    makeLesson("Loops & Methods", 20, ["Use for and enhanced for-each loops", "Write typed helper methods"], "Declaring explicit parameter and return types helps the Java compiler catch type mismatches before code runs.", "java", `public static int square(int n) {\n  return n * n;\n}`, ["Declare void when a method returns nothing", "Keep methods focused"])
                ]
            },
            {
                title: "Object-Oriented Design in Java",
                description: "Classes, constructors, encapsulation, and interfaces.",
                lessons: [
                    makeLesson("Classes & Constructors", 25, ["Define instance fields and constructors", "Instantiate objects with new"], "Classes act as blueprints bundling fields and behaviors; constructors initialize fields cleanly on `new Course(...)`.", "java", `public class Course {\n  private String title;\n  public Course(String title) { this.title = title; }\n}`, ["Keep fields private to protect invariants", "this resolves field vs parameter names"]),
                    makeLesson("Encapsulation & Getters/Setters", 20, ["Protect internal object state with private fields", "Validate updates inside setter methods"], "Encapsulation prevents callers from placing objects in invalid states such as negative course durations.", "java", `public void setDuration(int minutes) {\n  if (minutes >= 0) this.durationMinutes = minutes;\n}`, ["Validate invariants inside constructors and setters", "Expose read-only getters when modification isn't needed"]),
                    makeLesson("Interfaces & Polymorphism", 20, ["Define contracts using interface", "Implement multiple behaviors cleanly"], "Interfaces specify what methods a class must provide without dictating its internal implementation.", "java", `public interface Gradable {\n  double calculateScore();\n}`, ["Program to interfaces where flexible implementations matter", "Use @Override on implemented methods"])
                ]
            },
            {
                title: "Collections & Exception Handling",
                description: "Dynamic lists and robust runtime error handling.",
                lessons: [
                    makeLesson("ArrayList & Generic Types", 20, ["Store typed objects in ArrayList<Course>", "Iterate cleanly with enhanced for loops"], "Generics (`<String>`, `<Course>`) ensure compile-time type safety on dynamic lists.", "java", `ArrayList<String> topics = new ArrayList<>();\ntopics.add("OOP");\ntopics.add("Collections");`, ["Always specify generic type arguments", "Use .size() instead of .length on ArrayList"]),
                    makeLesson("HashMap Key-Value Lookups", 15, ["Map unique keys to values with HashMap<K, V>", "Check keys safely using containsKey or getOrDefault"], "HashMap provides fast key-based lookups for catalogs, counts, and caches.", "java", `HashMap<String, Integer> scores = new HashMap<>();\nscores.put("quiz1", 90);`, ["Remember HashMap keys are unique", "Prefer wrapper classes like Integer inside generics"]),
                    makeLesson("Checked vs Unchecked Exceptions", 20, ["Handle recoverable errors with try/catch", "Throw IllegalArgumentException on invalid inputs"], "Explicit exception handling keeps applications stable and informs callers of exact failure reasons.", "java", `try {\n  int num = Integer.parseInt(input);\n} catch (NumberFormatException ex) {\n  System.out.println("Invalid integer input.");\n}`, ["Never ignore caught exceptions silently", "Throw clear error messages on invalid arguments"])
                ]
            }
        ],
        exercises: [
            {
                lessonTitle: "Classes & Constructors",
                title: "Define a Java Student Class",
                difficulty: "easy",
                marks: 15,
                hints: "Declare `public class Student` with `private String name;` and a constructor setting `this.name = name;`.",
                instructions:
                    "Write a Java class named `Student` with a `private String name;` field, a constructor `public Student(String name)`, and a `getName()` getter method.",
                starter_code: `public class Student {\n    // Add private field, constructor, and getName() below\n    \n}`,
                expected_output: "Valid encapsulated Student class with constructor and getter.",
                test_cases: [
                    { type: "regex_match", expected: "class\\s+Student" },
                    { type: "js_contains", expected: "private String name" },
                    { type: "js_contains", expected: "getName" }
                ]
            },
            {
                lessonTitle: "ArrayList & Generic Types",
                title: "Collect Course Titles in an ArrayList",
                difficulty: "medium",
                marks: 20,
                hints: "Use `ArrayList<String>` and `.add(...)` inside `main`.",
                instructions:
                    "Write a Java `main` method creating an `ArrayList<String>` named `courses`, adding two course titles with `.add(...)`, and printing `courses.size()`.",
                starter_code: `import java.util.ArrayList;\n\npublic class Catalog {\n    public static void main(String[] args) {\n        // Create ArrayList<String> and add two titles\n        \n    }\n}`,
                expected_output: "Prints 2 from an ArrayList<String> collection.",
                test_cases: [
                    { type: "js_contains", expected: "ArrayList<String>" },
                    { type: "js_contains", expected: ".add(" },
                    { type: "js_contains", expected: ".size()" }
                ]
            }
        ],
        quizzes: [
            {
                title: "Module 1 Quiz: Java Basics",
                description: "Check Java main signature, types, String comparison, and loops.",
                time_limit_minutes: 15,
                passing_score: 70,
                questions: [
                    qMcq("How should two Java String values be compared for equal text content?", ["s1 == s2", "s1.equals(s2)", "s1 === s2", "s1.match(s2)"], "s1.equals(s2)", "== compares object references; .equals() compares characters."),
                    qMcq("Which keyword indicates a Java method returns no value?", ["null", "empty", "void", "none"], "void", "void specifies no return value."),
                    qMcq("Which primitive type holds true or false values in Java?", ["bool", "BooleanInt", "boolean", "bit"], "boolean", "Java uses lowercase boolean for primitives."),
                    qTf("Java statements must end with a semicolon (;).", "true", "Semicolons terminate Java statements cleanly."),
                    qShort("Which method prints a line followed by a newline to stdout in Java?", "System.out.println", "System.out.println prints output and moves to a new line.")
                ]
            },
            {
                title: "Module 2 Quiz: Object-Oriented Java",
                description: "Assess classes, constructors, encapsulation, and interfaces.",
                time_limit_minutes: 15,
                passing_score: 70,
                questions: [
                    qMcq("Which visibility modifier restricts a field so only its own class can access it directly?", ["public", "protected", "private", "static"], "private", "private hides internal fields to support safe encapsulation."),
                    qMcq("Which keyword instantiates a new object from a Java class?", ["create", "new", "make", "init"], "new", "new allocates and invokes the class constructor."),
                    qMcq("Which keyword implements a Java interface on a class?", ["extends", "inherits", "implements", "uses"], "implements", "Classes implement interfaces and extend parent classes."),
                    qTf("A constructor in Java has the same name as its class and no return type.", "true", "Constructors share the class name and return the new instance implicitly."),
                    qShort("Which keyword inside a Java method refers to the current object instance?", "this", "this disambiguates instance fields from local parameters.")
                ]
            },
            {
                title: "Module 3 Quiz: Collections & Exceptions",
                description: "Verify Java ArrayList, HashMap, and exception safety.",
                time_limit_minutes: 15,
                passing_score: 70,
                questions: [
                    qMcq("Which method returns the element count of an ArrayList?", [".length", ".size()", ".count()", ".len()"], ".size()", "Collection classes use .size() while raw arrays use .length."),
                    qMcq("Which collection stores unique key-to-value associations in Java?", ["ArrayList", "HashMap", "LinkedQueue", "Vector"], "HashMap", "HashMap associates unique keys with values."),
                    qMcq("Which block catches errors thrown inside a try block?", ["except", "rescue", "catch", "handle"], "catch", "Java pairs try { ... } with catch (ExceptionType e) { ... }."),
                    qTf("Java generics like ArrayList<String> enforce type checking at compile time.", "true", "Generics prevent mixing incompatible element types."),
                    qShort("Which keyword explicitly throws an exception inside a Java method?", "throw", "throw signals an error object immediately.")
                ]
            },
            {
                title: "Final Course Assessment: Java Fundamentals",
                description: "Comprehensive Java OOP, collections, and safety evaluation.",
                time_limit_minutes: 25,
                passing_score: 70,
                questions: [
                    qMcq("Which method signature is the standard JVM entrypoint?", ["public void main()", "public static void main(String[] args)", "static int start()", "main(args)"], "public static void main(String[] args)", "The JVM searches for public static void main(String[] args)."),
                    qMcq("Why use @Override when implementing an interface method?", ["Makes code faster", "Asks the compiler to verify the method signature actually matches", "Imports packages", "Allocates memory"], "Asks the compiler to verify the method signature actually matches", "@Override catches subtle signature typos at compile time."),
                    qMcq("Can an ArrayList hold primitive `int` directly without wrapper `Integer`?", ["Yes", "No, Java collections require reference types like Integer", "Only in Java 8", "Only static lists"], "No, Java collections require reference types like Integer", "Use ArrayList<Integer> for boxed integer collections."),
                    qTf("Encapsulation keeps fields private and exposes controlled getters/setters.", "true", "Controlled access enforces data validation and clean APIs."),
                    qShort("Which Java block always executes after try/catch whether an exception occurred or not?", "finally", "finally runs cleanup logic reliably.")
                ]
            }
        ]
    }
];

module.exports = {
    WEB_AND_LANG_COURSES,
    makeLesson,
    qMcq,
    qTf,
    qShort
};
