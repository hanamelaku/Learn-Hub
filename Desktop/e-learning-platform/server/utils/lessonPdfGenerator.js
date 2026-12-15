const PDFDocument = require("pdfkit");

const sanitizePdfText = (text) =>
    String(text ?? "")
        .replace(/[\u2192]/g, "->")
        .replace(/[\u2190]/g, "<-")
        .replace(/[\u2014]/g, "--")
        .replace(/[\u2013]/g, "-")
        .replace(/[\u2018\u2019]/g, "'")
        .replace(/[\u201C\u201D]/g, '"')
        .replace(/[\u2022]/g, "*")
        .replace(/[^\x09\x0A\x0D\x20-\xFF]/g, "");

const parseMarkdownBlocks = (content) => {
    const raw = String(content || "").trim();
    if (!raw) return [];

    const parts = [];
    const fenceRegex = /```([a-zA-Z0-9_-]*)\n([\s\S]*?)```/g;
    let lastIndex = 0;
    let match;

    while ((match = fenceRegex.exec(raw)) !== null) {
        if (match.index > lastIndex) {
            parts.push({ type: "text", value: raw.slice(lastIndex, match.index) });
        }
        parts.push({
            type: "code",
            language: (match[1] || "code").toUpperCase(),
            value: match[2].trimEnd()
        });
        lastIndex = fenceRegex.lastIndex;
    }

    if (lastIndex < raw.length) {
        parts.push({ type: "text", value: raw.slice(lastIndex) });
    }
    return parts;
};

const renderLessonPdfBuffer = async (lesson) => {
    return await new Promise((resolve, reject) => {
        const doc = new PDFDocument({
            layout: "portrait",
            size: "A4",
            margin: 48
        });

        const chunks = [];
        doc.on("data", (chunk) => chunks.push(chunk));
        doc.on("end", () => resolve(Buffer.concat(chunks)));
        doc.on("error", reject);

        const pageWidth = doc.page.width;
        const contentWidth = pageWidth - 96;

        // Top Midnight Navy Brand Header
        doc.rect(0, 0, pageWidth, 86).fill("#07172D");
        doc.rect(0, 86, pageWidth, 3).fill("#EAB308");

        doc.fillColor("#FACC15")
            .font("Helvetica-Bold")
            .fontSize(9.5)
            .text("LEARNHUB LESSON STUDY GUIDE", 48, 22, { characterSpacing: 1.2 });

        doc.fillColor("#FFFFFF")
            .font("Helvetica-Bold")
            .fontSize(17)
            .text(sanitizePdfText(lesson.title || "Lesson Material"), 48, 39, {
                width: contentWidth,
                ellipsis: true
            });

        // Metadata bar
        doc.y = 104;
        doc.fillColor("#475569")
            .font("Helvetica-Bold")
            .fontSize(9.5)
            .text(
                sanitizePdfText(
                    `Course: ${lesson.course_title || "LearnHub Course"}   |   Module: ${
                        lesson.module_title || "Lesson Module"
                    }   |   Duration: ${lesson.duration_minutes || 15} min`
                ),
                48,
                doc.y,
                { width: contentWidth }
            );

        doc.moveDown(0.5);
        doc.moveTo(48, doc.y).lineTo(pageWidth - 48, doc.y).lineWidth(0.75).stroke("#CBD5E1");
        doc.moveDown(0.8);

        const blocks = parseMarkdownBlocks(lesson.content);
        if (blocks.length === 0) {
            doc.fillColor("#334155")
                .font("Helvetica")
                .fontSize(11)
                .text("No written lesson notes were attached to this lesson.", { width: contentWidth });
        } else {
            for (const block of blocks) {
                if (block.type === "code") {
                    const codeText = sanitizePdfText(block.value);
                    const lines = codeText.split("\n");
                    const estHeight = Math.min(480, Math.max(46, lines.length * 13.5 + 32));
                    if (doc.y + estHeight > doc.page.height - 64) {
                        doc.addPage();
                    }
                    const startY = doc.y;
                    doc.roundedRect(48, startY, contentWidth, estHeight, 6).fill("#0F172A");
                    doc.fillColor("#FACC15")
                        .font("Helvetica-Bold")
                        .fontSize(8)
                        .text(`${sanitizePdfText(block.language)} EXAMPLE`, 60, startY + 9);
                    doc.fillColor("#E2E8F0")
                        .font("Courier")
                        .fontSize(9.2)
                        .text(codeText, 60, startY + 23, {
                            width: contentWidth - 24,
                            lineGap: 2
                        });
                    doc.y = Math.max(doc.y + 12, startY + estHeight + 12);
                    continue;
                }

                const lines = block.value.split("\n");
                for (const rawLine of lines) {
                    const trimmed = rawLine.trim();
                    if (!trimmed) {
                        doc.moveDown(0.35);
                        continue;
                    }

                    const cleanLine = sanitizePdfText(trimmed.replace(/\*\*([^*]+)\*\*/g, "$1").replace(/`([^`]+)`/g, "$1"));

                    if (trimmed.startsWith("### ")) {
                        doc.moveDown(0.3);
                        doc.fillColor("#0B1F3A")
                            .font("Helvetica-Bold")
                            .fontSize(12.5)
                            .text(cleanLine.slice(4), 48, doc.y, { width: contentWidth });
                        doc.moveDown(0.2);
                    } else if (trimmed.startsWith("## ")) {
                        doc.moveDown(0.45);
                        doc.fillColor("#07172D")
                            .font("Helvetica-Bold")
                            .fontSize(14)
                            .text(cleanLine.slice(3), 48, doc.y, { width: contentWidth });
                        doc.moveDown(0.25);
                    } else if (trimmed.startsWith("# ")) {
                        doc.moveDown(0.45);
                        doc.fillColor("#07172D")
                            .font("Helvetica-Bold")
                            .fontSize(16)
                            .text(cleanLine.slice(2), 48, doc.y, { width: contentWidth });
                        doc.moveDown(0.3);
                    } else if (trimmed.startsWith("- ") || trimmed.startsWith("* ")) {
                        doc.fillColor("#1E293B")
                            .font("Helvetica")
                            .fontSize(10.5)
                            .text(`*  ${cleanLine.slice(2)}`, 60, doc.y, {
                                width: contentWidth - 12,
                                lineGap: 2
                            });
                    } else {
                        doc.fillColor("#334155")
                            .font("Helvetica")
                            .fontSize(10.5)
                            .text(cleanLine, 48, doc.y, {
                                width: contentWidth,
                                lineGap: 3
                            });
                    }
                }
            }
        }

        // Footer on final page
        doc.moveDown(1.4);
        doc.fillColor("#64748B")
            .font("Helvetica")
            .fontSize(8.5)
            .text(
                `Generated by LearnHub Interactive E-Learning Platform on ${new Date().toLocaleDateString("en-US")}`,
                48,
                doc.page.height - 46,
                { width: contentWidth, align: "center" }
            );

        doc.end();
    });
};

module.exports = { renderLessonPdfBuffer };
