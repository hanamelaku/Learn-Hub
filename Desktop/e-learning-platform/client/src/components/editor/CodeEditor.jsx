import { useEffect, useRef, useState } from "react";
import Editor from "@monaco-editor/react";
import {
    Play,
    RotateCcw,
    Send,
    Code2,
    Eye,
    Terminal,
    Sparkles,
    Trash2,
    AlertTriangle
} from "lucide-react";
import { WorkspaceToggleButton } from "../ui";

const DEFAULT_CODE = {
    html: `<h1>Hello, LearnHub!</h1>
<p>Start practicing your HTML, CSS, and JavaScript here.</p>
<button id="btn">Click me</button>
<p id="output"></p>`,
    css: `body {
    font-family: 'Segoe UI', Arial, sans-serif;
    padding: 24px;
    background: #f8fafc;
    color: #0f172a;
}

h1 {
    color: #2563eb;
    margin-bottom: 8px;
}

button {
    margin-top: 12px;
    padding: 10px 18px;
    border: none;
    border-radius: 8px;
    background: #2563eb;
    color: white;
    font-weight: 600;
    cursor: pointer;
}`,
    javascript: `const btn = document.getElementById("btn");
const output = document.getElementById("output");

btn?.addEventListener("click", () => {
    output.textContent = "Great job! JavaScript is working.";
    console.log("Button clicked at", new Date().toLocaleTimeString());
});`
};

const STARTER_EXAMPLES = [
    {
        id: "welcome",
        label: "Interactive Button",
        code: DEFAULT_CODE
    },
    {
        id: "card",
        label: "CSS Profile Card",
        code: {
            html: `<div class="card">
    <div class="badge">Web Developer</div>
    <h2>LearnHub Student</h2>
    <p>Building responsive user interfaces with HTML & CSS.</p>
    <button onclick="follow()">Connect</button>
</div>`,
            css: `body {
    font-family: system-ui, sans-serif;
    display: flex;
    justify-content: center;
    padding: 30px;
    background: #eff6ff;
}
.card {
    background: white;
    border-radius: 16px;
    padding: 24px;
    width: 280px;
    box-shadow: 0 10px 25px rgba(15, 23, 42, 0.08);
    text-align: center;
}
.badge {
    display: inline-block;
    background: #dbeafe;
    color: #1d4ed8;
    font-size: 12px;
    font-weight: 700;
    padding: 4px 10px;
    border-radius: 999px;
}
button {
    margin-top: 14px;
    background: #0f172a;
    color: white;
    border: none;
    padding: 10px 18px;
    border-radius: 8px;
    cursor: pointer;
}`,
            javascript: `function follow() {
    console.log("Connected with LearnHub Student!");
}`
        }
    },
    {
        id: "counter",
        label: "JavaScript Counter",
        code: {
            html: `<div class="box">
    <h2>Counter: <span id="count">0</span></h2>
    <button id="dec">-</button>
    <button id="inc">+</button>
</div>`,
            css: `body {
    font-family: system-ui, sans-serif;
    padding: 30px;
    text-align: center;
}
button {
    padding: 8px 18px;
    font-size: 18px;
    margin: 0 6px;
    border-radius: 8px;
    border: 1px solid #cbd5e1;
    cursor: pointer;
}`,
            javascript: `let count = 0;
const display = document.getElementById("count");

document.getElementById("inc").onclick = () => {
    count++;
    display.textContent = count;
    console.log("Count incremented:", count);
};

document.getElementById("dec").onclick = () => {
    count--;
    display.textContent = count;
    console.log("Count decremented:", count);
};`
        }
    }
];

const splitHtmlDocument = (raw) => {
    let html = raw;
    let css = "";
    let javascript = "";

    const styleMatches = [...html.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/gi)];
    if (styleMatches.length > 0) {
        css = styleMatches.map((m) => m[1].trim()).join("\n\n");
        html = html.replace(/<style[^>]*>[\s\S]*?<\/style>/gi, "");
    }

    const scriptMatches = [...html.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/gi)];
    if (scriptMatches.length > 0) {
        javascript = scriptMatches.map((m) => m[1].trim()).join("\n\n");
        html = html.replace(/<script[^>]*>[\s\S]*?<\/script>/gi, "");
    }

    const bodyMatch = html.match(/<body[^>]*>([\s\S]*?)<\/body>/i);
    if (bodyMatch) {
        html = bodyMatch[1];
    }

    return {
        html: html.trim(),
        css: css.trim(),
        javascript: javascript.trim()
    };
};

const normalizeCode = (starterCode) => {
    if (starterCode && typeof starterCode === "object") {
        return {
            html: starterCode.html ?? DEFAULT_CODE.html,
            css: starterCode.css ?? "",
            javascript: starterCode.javascript ?? ""
        };
    }

    if (typeof starterCode === "string" && starterCode.trim()) {
        if (
            /<style[\s>]/i.test(starterCode) ||
            /<script[\s>]/i.test(starterCode) ||
            /<body[\s>]/i.test(starterCode)
        ) {
            return splitHtmlDocument(starterCode);
        }
        return {
            html: starterCode.trim(),
            css: "",
            javascript: ""
        };
    }

    return { ...DEFAULT_CODE };
};

const CodeEditor = ({
    starterCode = "",
    onSubmit,
    isSubmitting = false,
    showExamples = false,
    autoRun = false,
    title = "Code Playground",
    isExpanded: controlledExpanded,
    onToggleExpand
}) => {
    const [code, setCode] = useState(() => normalizeCode(starterCode));
    const [activeTab, setActiveTab] = useState("html");
    const [previewDocument, setPreviewDocument] = useState("");
    const [hasRun, setHasRun] = useState(false);
    const [consoleLogs, setConsoleLogs] = useState([]);
    const [runtimeErrors, setRuntimeErrors] = useState([]);
    const [runCounter, setRunCounter] = useState(0);
    const [internalExpanded, setInternalExpanded] = useState(false);
    const latestSnapshotRef = useRef(null);
    const pendingSubmitResolveRef = useRef(null);

    const isExpanded =
        controlledExpanded !== undefined ? controlledExpanded : internalExpanded;
    const handleToggleExpand = () => {
        if (onToggleExpand) onToggleExpand();
        else setInternalExpanded((prev) => !prev);
    };

    useEffect(() => {
        if (!isExpanded) return;
        const handleKey = (e) => {
            if (e.key === "Escape") {
                if (onToggleExpand) onToggleExpand();
                else setInternalExpanded(false);
            }
        };
        window.addEventListener("keydown", handleKey);
        return () => window.removeEventListener("keydown", handleKey);
    }, [isExpanded, onToggleExpand]);

    const buildDocumentFrom = (source, currentRunId) => {
        const safeScriptSource = (source.javascript || "").replace(/<\/script/gi, "<\\/script");
        return `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <style>
        ${source.css}
    </style>
    <script>
        (function() {
            window.__learnhubRunId = ${Number(currentRunId)};
            window.__learnhubErrors = [];
            const send = (level, args) => {
                try {
                    const text = args.map((a) => {
                        if (typeof a === "object" && a !== null) {
                            try { return JSON.stringify(a); } catch { return String(a); }
                        }
                        return String(a);
                    }).join(" ");
                    window.parent.postMessage({
                        source: "learnhub-sandbox",
                        runId: window.__learnhubRunId,
                        level: level,
                        text: text
                    }, "*");
                } catch {}
            };
            const recordError = (msg) => {
                window.__learnhubErrors.push(msg);
                send("error", [msg]);
            };
            const origLog = console.log;
            const origWarn = console.warn;
            const origError = console.error;
            console.log = (...args) => { origLog.apply(console, args); send("log", args); };
            console.warn = (...args) => { origWarn.apply(console, args); send("warn", args); };
            console.error = (...args) => { origError.apply(console, args); send("error", args); };
            window.addEventListener("error", function(event) {
                const detail = (event.message || "Script error") + (event.lineno ? " (line " + event.lineno + ")" : "");
                recordError(detail);
            });
            window.addEventListener("unhandledrejection", function(event) {
                const reason = event.reason && event.reason.message ? event.reason.message : String(event.reason || "Unhandled promise rejection");
                recordError("Unhandled promise rejection: " + reason);
            });
        })();
    </script>
</head>
<body>
    ${source.html}
    <script>
        ${safeScriptSource}
    </script>
    <script>
        (function() {
            const emitSnapshot = () => {
                try {
                    const els = Array.from(document.body ? document.body.querySelectorAll("*") : []);
                    const renderedTags = Array.from(new Set(
                        els.filter((el) => el.tagName !== "SCRIPT" && el.tagName !== "STYLE")
                           .map((el) => el.tagName.toLowerCase())
                    ));
                    const renderedAttributes = [];
                    for (const el of els) {
                        if (el.tagName === "SCRIPT" || el.tagName === "STYLE") continue;
                        for (const attr of Array.from(el.attributes || [])) {
                            renderedAttributes.push(attr.name + "=" + attr.value);
                        }
                    }
                    const clone = document.body ? document.body.cloneNode(true) : null;
                    if (clone) {
                        clone.querySelectorAll("script, style").forEach((n) => n.remove());
                    }
                    const renderedText = clone ? (clone.innerText || clone.textContent || "") : "";
                    const parsedCssRules = [];
                    for (const sheet of Array.from(document.styleSheets || [])) {
                        try {
                            for (const rule of Array.from(sheet.cssRules || [])) {
                                parsedCssRules.push(rule.cssText || "");
                            }
                        } catch {}
                    }
                    window.parent.postMessage({
                        source: "learnhub-sandbox-snapshot",
                        runId: window.__learnhubRunId,
                        snapshot: {
                            executed: true,
                            runtimeErrors: window.__learnhubErrors || [],
                            renderedTags,
                            renderedAttributes,
                            renderedText,
                            parsedCssRules
                        }
                    }, "*");
                } catch {}
            };
            if (document.readyState === "complete") {
                setTimeout(emitSnapshot, 10);
            } else {
                window.addEventListener("load", () => setTimeout(emitSnapshot, 10));
            }
        })();
    </script>
</body>
</html>`;
    };

    useEffect(() => {
        const next = normalizeCode(starterCode);
        setCode(next);
        setConsoleLogs([]);
        setRuntimeErrors([]);
        latestSnapshotRef.current = null;
        if (autoRun) {
            setRunCounter((c) => {
                const nextId = c + 1;
                setPreviewDocument(buildDocumentFrom(next, nextId));
                setHasRun(true);
                return nextId;
            });
        } else {
            setPreviewDocument("");
            setHasRun(false);
        }
    }, [starterCode, autoRun]);

    useEffect(() => {
        const handleMessage = (event) => {
            if (event.data?.source === "learnhub-sandbox") {
                if (event.data.level === "error") {
                    setRuntimeErrors((prev) => [...prev, event.data.text || "Script error"]);
                }
                setConsoleLogs((prev) => [
                    ...prev.slice(-49),
                    {
                        level: event.data.level || "log",
                        text: event.data.text || ""
                    }
                ]);
            } else if (event.data?.source === "learnhub-sandbox-snapshot") {
                latestSnapshotRef.current = event.data.snapshot;
                if (pendingSubmitResolveRef.current && pendingSubmitResolveRef.current.runId === event.data.runId) {
                    const resolver = pendingSubmitResolveRef.current.resolve;
                    pendingSubmitResolveRef.current = null;
                    resolver(event.data.snapshot);
                }
            }
        };
        window.addEventListener("message", handleMessage);
        return () => window.removeEventListener("message", handleMessage);
    }, []);

    const updateCode = (value) => {
        latestSnapshotRef.current = null;
        setCode((previous) => ({
            ...previous,
            [activeTab]: value ?? ""
        }));
    };

    const buildSubmission = () => `
${code.html}

<style>
${code.css}
</style>

<script>
${code.javascript}
</script>
`;

    const triggerSandboxRun = (sourceObj) => {
        setConsoleLogs([]);
        setRuntimeErrors([]);
        latestSnapshotRef.current = null;
        const nextId = runCounter + 1;
        setRunCounter(nextId);
        setPreviewDocument(buildDocumentFrom(sourceObj, nextId));
        setHasRun(true);
        return nextId;
    };

    const runCode = () => {
        triggerSandboxRun(code);
    };

    const resetCode = () => {
        const next = normalizeCode(starterCode);
        setCode(next);
        setConsoleLogs([]);
        setRuntimeErrors([]);
        latestSnapshotRef.current = null;
        if (autoRun) {
            const nextId = runCounter + 1;
            setRunCounter(nextId);
            setPreviewDocument(buildDocumentFrom(next, nextId));
            setHasRun(true);
        } else {
            setPreviewDocument("");
            setHasRun(false);
        }
        setActiveTab("html");
    };

    const loadExample = (exampleId) => {
        const found = STARTER_EXAMPLES.find((ex) => ex.id === exampleId);
        if (!found) return;
        setCode({ ...found.code });
        triggerSandboxRun(found.code);
    };

    const submitCode = async () => {
        if (!onSubmit || isSubmitting) return;

        let snapshot = latestSnapshotRef.current;
        if (!snapshot) {
            const runId = triggerSandboxRun(code);
            snapshot = await new Promise((resolve) => {
                const timer = setTimeout(() => {
                    pendingSubmitResolveRef.current = null;
                    resolve(latestSnapshotRef.current);
                }, 600);
                pendingSubmitResolveRef.current = {
                    runId,
                    resolve: (snap) => {
                        clearTimeout(timer);
                        resolve(snap);
                    }
                };
            });
        }

        onSubmit(buildSubmission(), snapshot);
    };

    const tabs = [
        { id: "html", label: "HTML", language: "html" },
        { id: "css", label: "CSS", language: "css" },
        { id: "javascript", label: "JavaScript", language: "javascript" }
    ];

    const currentTab = tabs.find((tab) => tab.id === activeTab);

    const editorHeight = isExpanded ? "clamp(460px, 60vh, 660px)" : "380px";
    const previewHeightClass = isExpanded
        ? "min-h-[340px] h-[calc(clamp(460px,60vh,660px)-110px)]"
        : "h-[280px]";

    return (
        <div
            className={`overflow-hidden rounded-xl border bg-white transition-all duration-200 ${
                isExpanded
                    ? "border-[#0B1F3A]/40 shadow-lg ring-1 ring-[#FACC15]/50"
                    : "border-slate-200 shadow-sm"
            }`}
        >

            {/* Editor header */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 bg-[#07172D] px-4 py-3 text-white">
                <div className="flex items-center gap-2.5">
                    <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#122B4D] text-[#FACC15] ring-1 ring-white/10">
                        <Code2 size={18} />
                    </div>
                    <div>
                        <h3 className="text-sm font-bold text-white">{title}</h3>
                        <p className="text-xs text-slate-300">
                            Write HTML, CSS &amp; JavaScript and run safely in the browser sandbox.
                        </p>
                    </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                    {showExamples && (
                        <div className="flex items-center gap-1.5">
                            <Sparkles size={14} className="text-[#FACC15]" />
                            <select
                                onChange={(e) => {
                                    if (e.target.value) loadExample(e.target.value);
                                    e.target.value = "";
                                }}
                                defaultValue=""
                                className="rounded-lg border border-white/20 bg-[#0B1F3A] px-2.5 py-2 text-xs font-semibold text-white outline-none focus:border-[#FACC15]"
                            >
                                <option value="" disabled>
                                    Starter examples...
                                </option>
                                {STARTER_EXAMPLES.map((ex) => (
                                    <option key={ex.id} value={ex.id}>
                                        {ex.label}
                                    </option>
                                ))}
                            </select>
                        </div>
                    )}

                    <button
                        type="button"
                        onClick={resetCode}
                        className="flex items-center gap-1.5 rounded-lg border border-white/25 bg-white/5 px-3 py-2 text-xs font-semibold text-white transition hover:bg-white/12"
                    >
                        <RotateCcw size={14} />
                        Reset
                    </button>

                    <button
                        type="button"
                        onClick={runCode}
                        className="flex items-center gap-1.5 rounded-lg bg-[#FACC15] px-4 py-2 text-xs font-bold text-[#07172D] shadow-xs transition hover:bg-[#FDE047]"
                    >
                        <Play size={14} fill="currentColor" />
                        Run Code
                    </button>

                    <WorkspaceToggleButton
                        tone="dark"
                        isExpanded={isExpanded}
                        onToggle={handleToggleExpand}
                        showLabel={true}
                        label={isExpanded ? "Minimize Code Editor" : "Expand Code Editor"}
                    />
                </div>
            </div>

            {/* Split Layout: Editor + Live Preview */}
            <div className="grid lg:grid-cols-2">

                {/* Left: Language tabs + Monaco Editor */}
                <div className="flex flex-col border-b border-slate-200 lg:border-b-0 lg:border-r">
                    <div className="flex border-b border-slate-200 bg-slate-100">
                        {tabs.map((tab) => (
                            <button
                                key={tab.id}
                                type="button"
                                onClick={() => setActiveTab(tab.id)}
                                className={`border-b-2 px-5 py-3 text-sm font-semibold transition ${
                                    activeTab === tab.id
                                        ? "border-[#EAB308] bg-white font-bold text-[#07172D]"
                                        : "border-transparent text-slate-500 hover:text-slate-800"
                                }`}
                            >
                                {tab.label}
                            </button>
                        ))}
                    </div>

                    <div className="bg-[#1e1e1e]">
                        <Editor
                            height={editorHeight}
                            language={currentTab.language}
                            theme="vs-dark"
                            value={code[activeTab]}
                            onChange={updateCode}
                            options={{
                                fontSize: isExpanded ? 15 : 14,
                                minimap: { enabled: false },
                                automaticLayout: true,
                                scrollBeyondLastLine: false,
                                wordWrap: "on",
                                tabSize: 4,
                                insertSpaces: true,
                                detectIndentation: false,
                                autoIndent: "full",
                                padding: { top: 14 },
                                lineNumbers: "on"
                            }}
                        />
                    </div>
                </div>

                {/* Right: Live Preview + Console */}
                <div className="flex flex-col bg-white">
                    <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-4 py-3">
                        <div className="flex items-center gap-2">
                            <Eye size={17} className="text-[#0B1F3A]" />
                            <h3 className="text-sm font-bold text-slate-800">
                                Live Preview
                            </h3>
                        </div>
                        <span className="rounded bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">
                            Sandboxed iframe
                        </span>
                    </div>

                    <div className="flex-1 bg-white">
                        {runtimeErrors.length > 0 && (
                            <div className="flex items-start gap-2 border-b border-rose-200 bg-rose-50 px-3.5 py-2 text-xs text-rose-800">
                                <AlertTriangle size={14} className="mt-0.5 shrink-0 text-rose-600" />
                                <div>
                                    <p className="font-bold">JavaScript Execution Error</p>
                                    <p className="font-mono text-[11px]">{runtimeErrors[0]}</p>
                                </div>
                            </div>
                        )}
                        {hasRun ? (
                            <iframe
                                key={runCounter}
                                title="Code output preview"
                                srcDoc={previewDocument}
                                sandbox="allow-scripts"
                                className={`${previewHeightClass} w-full border-0 bg-white transition-all duration-200`}
                            />
                        ) : (
                            <div className={`${previewHeightClass} flex flex-col items-center justify-center px-5 text-center`}>
                                <Code2 size={32} className="mb-3 text-slate-300" />
                                <p className="font-medium text-slate-600">
                                    Your output will appear here.
                                </p>
                                <p className="mt-1 text-sm text-slate-400">
                                    Write code and click Run Code to preview.
                                </p>
                            </div>
                        )}
                    </div>

                    {/* Console Output */}
                    <div className="border-t border-slate-200 bg-slate-950 text-slate-200">
                        <div className="flex items-center justify-between border-b border-slate-800 px-3 py-1.5">
                            <span className="flex items-center gap-1.5 text-xs font-semibold text-slate-400">
                                <Terminal size={13} />
                                Console
                            </span>
                            {consoleLogs.length > 0 && (
                                <button
                                    type="button"
                                    onClick={() => setConsoleLogs([])}
                                    className="flex items-center gap-1 text-[11px] text-slate-400 hover:text-white"
                                >
                                    <Trash2 size={11} />
                                    Clear
                                </button>
                            )}
                        </div>
                        <div className="h-[90px] overflow-y-auto px-3 py-2 font-mono text-xs">
                            {consoleLogs.length === 0 ? (
                                <p className="text-slate-500">Console output will appear here...</p>
                            ) : (
                                consoleLogs.map((entry, idx) => (
                                    <p
                                        key={idx}
                                        className={
                                            entry.level === "error"
                                                ? "text-rose-400"
                                                : entry.level === "warn"
                                                ? "text-amber-300"
                                                : "text-emerald-300"
                                        }
                                    >
                                        &gt; {entry.text}
                                    </p>
                                ))
                            )}
                        </div>
                    </div>
                </div>
            </div>

            {/* Submit exercise */}
            {onSubmit && (
                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 bg-slate-50 p-4">
                    <p className="text-sm text-slate-500">
                        Ready? Submit your code for automatic checking and feedback.
                    </p>

                    <button
                        type="button"
                        onClick={submitCode}
                        disabled={isSubmitting}
                        className="flex items-center gap-2 rounded-lg bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                        <Send size={15} />
                        {isSubmitting ? "Checking..." : "Submit Exercise"}
                    </button>
                </div>
            )}
        </div>
    );
};

export default CodeEditor;
