export class CallSite {

    /** @type {string | undefined} */
    raw

    /** @type {string | undefined} */
    functionName

    /** @type {string | undefined} */
    className

    /** @type {string | undefined} */
    methodName

    /** @type {string | undefined} */
    source

    /** @type {string | undefined} */
    fileName

    /** @type {string | undefined} */
    lineNumber

    /** @type {string | undefined} */
    columnNumber

    /**
     * Captures a useful call site from an Error stack.
     *
     * Preference order:
     *  1) First non-WSUI-internal frame (i.e., user code calling into WSUI)
     *  2) Fallback: the *outermost* WSUI frame (last WSUI frame in the stack)
     *  3) Fallback: any parsed frame at all
     *
     * @param {Error | null | undefined} provided
     * @returns {CallSite | null}
     */
    static captureCallSite(provided) {
        try {
            const error = provided ?? new Error();
            const stackText = error.stack;

            if (!stackText || typeof stackText !== "string") {
                return null;
            }

            const stackLines = stackText
                .split("\n")
                .map(line => line.trim())
                .filter(Boolean);

            /** @type {CallSite[]} */
            const frames = [];

            for (const line of stackLines) {
                if (this.isCallSiteFrame(line)) {
                    continue;
                }

                const parsed = this.parseStackLine(line);
                if (parsed) {
                    frames.push(parsed);
                }
            }

            if (frames.length === 0) {
                return null;
            }

            // 1) Prefer first external (non-core) frame
            const external = frames.find(frame =>
                !this.isWsuiCoreInternalFrame(frame.raw ?? "")
            );
            if (external) {
                return external;
            }

            // 2) Fallback to outermost WSUI frame
            const wsuiFrames = frames.filter(frame =>
                this.looksLikeWsuiFrame(frame.raw ?? "")
            );
            if (wsuiFrames.length > 0) {
                return wsuiFrames[wsuiFrames.length - 1];
            }

            // 3) Final fallback
            return frames[0];

        } catch {
            return null;
        }
    }

    // ---------------------------------------------------------------------
    // Frame identification
    // ---------------------------------------------------------------------

    /**
     * @param {string} line
     * @returns {boolean}
     */
    static isCallSiteFrame(line) {
        return (
            line.includes("CallSite.captureCallSite")
            || line.includes("CallSite.parseStackLine")
            || line.includes(" CallSite.")
        );
    }

    /**
     * @param {string} line
     * @returns {boolean}
     */
    static isWsuiCoreInternalFrame(line) {
        return line.includes("/wsui/src/core/");
    }

    /**
     * @param {string} line
     * @returns {boolean}
     */
    static looksLikeWsuiFrame(line) {
        return line.includes("/wsui/");
    }

    // ---------------------------------------------------------------------
    // Stack parsing (V8 + Firefox + Safari)
    // ---------------------------------------------------------------------

    /**
     * @param {string} line
     * @returns {CallSite | null}
     */
    static parseStackLine(line) {

        let match = line.match(
            /^(?:at\s+)?(?:(.*?)\s+\()?(.+?):(\d+):(\d+)\)?$/
        );

        if (!match) {
            match = line.match(
                /^(?:(.*?)@)?(.+?):(\d+):(\d+)$/
            );
        }

        if (!match) {
            return null;
        }

        const functionNameRaw = match[1]?.trim() || undefined;
        const source = match[2] || undefined;
        const lineNumber = this.parsePositiveInteger(match[3]);
        const columnNumber = this.parsePositiveInteger(match[4]);

        const nameParts = this.parseFunctionName(functionNameRaw ?? "");
        const fileName = source ? this.fileNameFromSource(source) : undefined;

        return {
            raw: line,
            functionName: functionNameRaw,
            className: nameParts.className,
            methodName: nameParts.methodName,
            source,
            fileName,
            lineNumber,
            columnNumber
        };
    }

    // ---------------------------------------------------------------------
    // Name parsing
    // ---------------------------------------------------------------------

    /**
     * @param {string | null} functionName
     * @returns {{ className: string | undefined, methodName: string | undefined }}
     */
    static parseFunctionName(functionName) {
        if (!functionName) {
            return { className: undefined, methodName: undefined };
        }

        const normalized = functionName
            .replace(/^new\s+/, "")
            .replace(/^Object\./, "");

        const lastDot = normalized.lastIndexOf(".");
        if (lastDot === -1) {
            return { className: undefined, methodName: normalized };
        }

        return {
            className: normalized.slice(0, lastDot),
            methodName: normalized.slice(lastDot + 1)
        };
    }

    // ---------------------------------------------------------------------
    // Source helpers
    // ---------------------------------------------------------------------

    /**
     * @param {string} text
     * @returns {string | undefined}
     */
    static parsePositiveInteger(text) {
        const value = Number.parseInt(text, 10);
        return Number.isFinite(value) ? text : undefined;
    }

    /**
     * @param {string | null} source
     * @returns {string | undefined}
     */
    static fileNameFromSource(source) {
        if (!source) {
            return undefined;
        }

        const cutIndex = (() => {
            const q = source.indexOf("?");
            const h = source.indexOf("#");
            if (q === -1) return h;
            if (h === -1) return q;
            return Math.min(q, h);
        })();

        const clean = cutIndex === -1 ? source : source.slice(0, cutIndex);

        const lastSlash = Math.max(
            clean.lastIndexOf("/"),
            clean.lastIndexOf("\\")
        );

        return lastSlash === -1
            ? clean
            : clean.slice(lastSlash + 1);
    }
}
