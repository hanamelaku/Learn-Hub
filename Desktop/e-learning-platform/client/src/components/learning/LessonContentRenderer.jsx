import { useState } from "react";
import { Check, Copy, Play } from "lucide-react";

const LessonContentRenderer = ({ content, onTryCode }) => {
    const [copiedIndex, setCopiedIndex] = useState(null);

    if (!content || !content.trim()) {
        return (
            <p className="text-slate-500">
                No lesson content has been added yet.
            </p>
        );
    }

    // Split content into fenced code blocks and prose sections
    const parts = [];
    const regex = /```([a-zA-Z0-9_-]*)\n([\s\S]*?)```/g;
    let lastIndex = 0;
    let match;

    while ((match = regex.exec(content)) !== null) {
        if (match.index > lastIndex) {
            parts.push({
                type: "text",
                value: content.slice(lastIndex, match.index)
            });
        }
        parts.push({
            type: "code",
            language: match[1] || "html",
            value: match[2].trimEnd()
        });
        lastIndex = regex.lastIndex;
    }

    if (lastIndex < content.length) {
        parts.push({
            type: "text",
            value: content.slice(lastIndex)
        });
    }

    const handleCopy = async (text, idx) => {
        try {
            await navigator.clipboard.writeText(text);
            setCopiedIndex(idx);
            setTimeout(() => setCopiedIndex(null), 1500);
        } catch {
            // ignore clipboard failure
        }
    };

    const renderInlineText = (line) => {
        // Render inline `code` spans and **bold** spans safely without dangerouslySetInnerHTML
        const tokens = line.split(/(`[^`]+`|\*\*[^*]+\*\*)/g);
        return tokens.map((tok, i) => {
            if (tok.startsWith("`") && tok.endsWith("`") && tok.length > 2) {
                return (
                    <code
                        key={i}
                        className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[0.88em] text-blue-700"
                    >
                        {tok.slice(1, -1)}
                    </code>
                );
            }
            if (tok.startsWith("**") && tok.endsWith("**") && tok.length > 4) {
                return (
                    <strong key={i} className="font-bold text-slate-900">
                        {tok.slice(2, -2)}
                    </strong>
                );
            }
            return tok;
        });
    };

    const renderTextSection = (text, keyPrefix) => {
        const lines = text.split("\n");
        return lines.map((line, i) => {
            const trimmed = line.trim();
            if (!trimmed) {
                return <div key={`${keyPrefix}-${i}`} className="h-3" />;
            }

            // Image syntax: ![alt](url)
            const imgMatch = trimmed.match(/^!\[([^\]]*)\]\((https?:\/\/[^\s)]+|\/[^\s)]+)\)$/);
            if (imgMatch) {
                return (
                    <figure key={`${keyPrefix}-${i}`} className="my-5 overflow-hidden rounded-xl border border-slate-200 bg-slate-50">
                        <img
                            src={imgMatch[2]}
                            alt={imgMatch[1] || "Lesson illustration"}
                            className="max-h-96 w-full object-contain"
                        />
                        {imgMatch[1] && (
                            <figcaption className="px-4 py-2 text-center text-xs text-slate-500">
                                {imgMatch[1]}
                            </figcaption>
                        )}
                    </figure>
                );
            }

            if (trimmed.startsWith("### ")) {
                return (
                    <h3 key={`${keyPrefix}-${i}`} className="mt-6 mb-2 text-lg font-bold text-slate-900">
                        {renderInlineText(trimmed.slice(4))}
                    </h3>
                );
            }
            if (trimmed.startsWith("## ")) {
                return (
                    <h2 key={`${keyPrefix}-${i}`} className="mt-7 mb-3 text-xl font-extrabold text-slate-900">
                        {renderInlineText(trimmed.slice(3))}
                    </h2>
                );
            }
            if (trimmed.startsWith("# ")) {
                return (
                    <h2 key={`${keyPrefix}-${i}`} className="mt-7 mb-3 text-2xl font-extrabold text-slate-900">
                        {renderInlineText(trimmed.slice(2))}
                    </h2>
                );
            }
            if (trimmed.startsWith("- ") || trimmed.startsWith("* ")) {
                return (
                    <li key={`${keyPrefix}-${i}`} className="ml-5 list-disc leading-7 text-slate-700">
                        {renderInlineText(trimmed.slice(2))}
                    </li>
                );
            }
            return (
                <p key={`${keyPrefix}-${i}`} className="leading-8 text-slate-700">
                    {renderInlineText(line)}
                </p>
            );
        });
    };

    return (
        <div className="space-y-2">
            {parts.map((part, idx) => {
                if (part.type === "text") {
                    return <div key={idx}>{renderTextSection(part.value, idx)}</div>;
                }

                const lang = part.language.toLowerCase();
                const isWebCode = ["html", "css", "js", "javascript", ""].includes(lang);

                return (
                    <div
                        key={idx}
                        className="my-5 overflow-hidden rounded-xl border border-slate-800 bg-slate-950 shadow-sm"
                    >
                        <div className="flex items-center justify-between border-b border-white/10 bg-[#07172D] px-4 py-2">
                            <span className="font-mono text-xs font-semibold uppercase tracking-wider text-[#FACC15]">
                                {part.language || "code"}
                            </span>
                            <div className="flex items-center gap-2">
                                {isWebCode && onTryCode && (
                                    <button
                                        type="button"
                                        onClick={() => onTryCode(part.value, lang)}
                                        className="inline-flex items-center gap-1 rounded-md bg-[#FACC15] px-2.5 py-1 text-xs font-bold text-[#07172D] hover:bg-[#FDE047]"
                                    >
                                        <Play size={12} fill="currentColor" />
                                        Try in Playground
                                    </button>
                                )}
                                <button
                                    type="button"
                                    onClick={() => handleCopy(part.value, idx)}
                                    className="inline-flex items-center gap-1 rounded-md border border-slate-700 px-2.5 py-1 text-xs font-medium text-slate-300 hover:bg-slate-800"
                                >
                                    {copiedIndex === idx ? (
                                        <>
                                            <Check size={12} className="text-emerald-400" />
                                            Copied
                                        </>
                                    ) : (
                                        <>
                                            <Copy size={12} />
                                            Copy
                                        </>
                                    )}
                                </button>
                            </div>
                        </div>
                        <pre className="overflow-x-auto p-4 font-mono text-sm leading-6 text-slate-100">
                            <code>{part.value}</code>
                        </pre>
                    </div>
                );
            })}
        </div>
    );
};

export default LessonContentRenderer;
