import api from "../services/api";

const parseFilenameFromHeader = (dispositionHeader, fallback) => {
    if (!dispositionHeader) return fallback;
    const utf8Match = dispositionHeader.match(/filename\*=UTF-8''([^;]+)/i);
    if (utf8Match && utf8Match[1]) {
        try {
            return decodeURIComponent(utf8Match[1]).replace(/[/\\?%*:|"<>]/g, "-");
        } catch {
            // fall through
        }
    }
    const asciiMatch = dispositionHeader.match(/filename="?([^";]+)"?/i);
    if (asciiMatch && asciiMatch[1]) {
        return asciiMatch[1].trim().replace(/[/\\?%*:|"<>]/g, "-");
    }
    return fallback;
};

const extractBlobErrorMessage = async (error) => {
    const raw = error?.response?.data;
    if (raw instanceof Blob) {
        try {
            const text = await raw.text();
            if (text) {
                try {
                    const parsed = JSON.parse(text);
                    if (parsed?.message) return parsed.message;
                } catch {
                    return text.slice(0, 220);
                }
            }
        } catch {
            // fall through
        }
    }
    return error?.response?.data?.message || error?.message || "Unable to download PDF file.";
};

export const downloadAuthenticatedPdf = async (endpoint, fallbackFilename) => {
    try {
        const response = await api.get(endpoint, {
            responseType: "blob",
            headers: {
                Accept: "application/pdf"
            }
        });

        const rawBlob =
            response.data instanceof Blob
                ? response.data
                : new Blob([response.data], { type: "application/pdf" });

        if (!rawBlob || rawBlob.size < 10) {
            throw new Error("The server returned an empty PDF document.");
        }

        const signature = await rawBlob.slice(0, 5).text();
        if (signature !== "%PDF-") {
            const payloadText = await rawBlob.text().catch(() => "");
            let serverMsg = "Server returned an invalid PDF response.";
            try {
                const parsed = JSON.parse(payloadText);
                if (parsed?.message) serverMsg = parsed.message;
            } catch {
                // use default serverMsg
            }
            throw new Error(serverMsg);
        }

        const pdfBlob =
            rawBlob.type === "application/pdf"
                ? rawBlob
                : new Blob([rawBlob], { type: "application/pdf" });

        const disposition =
            response.headers?.["content-disposition"] ||
            response.headers?.get?.("content-disposition");
        const filename = parseFilenameFromHeader(disposition, fallbackFilename);

        const objectUrl = window.URL.createObjectURL(pdfBlob);
        const link = document.createElement("a");
        link.href = objectUrl;
        link.download = filename;
        link.rel = "noopener";
        link.style.display = "none";
        document.body.appendChild(link);
        link.click();

        // Defer object URL revocation so browsers finish reading the Blob asynchronously
        window.setTimeout(() => {
            if (link.parentNode) {
                link.parentNode.removeChild(link);
            }
            window.URL.revokeObjectURL(objectUrl);
        }, 15000);

        return filename;
    } catch (error) {
        const message = await extractBlobErrorMessage(error);
        const wrapped = new Error(message);
        wrapped.cause = error;
        throw wrapped;
    }
};
