// wsui/src/platform/parsers/CsvPayloadParser.js

/**
 * @typedef {object} CsvParserOptions
 * @property {boolean} [autoType] Automatically coerce numbers/booleans/dates
 */

export class CsvPayloadParser {

    /**
     * @param {CsvParserOptions} [options]
     */
    constructor(options = {}) {
        this.autoType = options.autoType ?? false;
    }

    /**
     * @param {string} contentType
     * @returns {boolean}
     */
    supports(contentType) {
        if (!contentType) return false;

        const lower = contentType.toLowerCase();

        return (
            lower.includes("text/csv") ||
            lower.includes("application/csv") ||
            lower.includes("text/plain") // some Sheets endpoints return this
        );
    }

    /**
     * @param {Response} response
     * @returns {Promise<Record<string, unknown>[]>}
     */
    async parse(response) {
        const text = await response.text();
        return this.parseCsv(text);
    }

    /**
     * Robust CSV parser.
     * @param {string} text
     * @returns {Record<string, unknown>[]}
     */
    parseCsv(text) {
        const rows = [];
        let current = [];
        let value = "";
        let inQuotes = false;

        for (let i = 0; i < text.length; i++) {
            const char = text[i];
            const next = text[i + 1];

            if (char === '"' && inQuotes && next === '"') {
                value += '"';
                i++;
            } else if (char === '"') {
                inQuotes = !inQuotes;
            } else if (char === "," && !inQuotes) {
                current.push(value);
                value = "";
            } else if ((char === "\n" || char === "\r") && !inQuotes) {
                if (value !== "" || current.length > 0) {
                    current.push(value);
                    rows.push(current);
                    current = [];
                    value = "";
                }
            } else {
                value += char;
            }
        }

        if (value !== "" || current.length > 0) {
            current.push(value);
            rows.push(current);
        }

        if (rows.length === 0) {
            return [];
        }

        const headers = rows.shift()?.map(h => h.trim());

        return rows
            .filter(row => row.length === headers?.length)
            .map(row => {
                /** @type {Record<string, unknown>} */
                const object = {};
                headers?.forEach((header, index) => {
                    const raw = row[index]?.trim() ?? "";
                    object[header] = this.autoType
                        ? this.coerce(raw)
                        : raw;
                });
                return object;
            });
    }

    /**
     * Optional light type coercion.
     * @param {string} value
     * @returns {unknown}
     */
    coerce(value) {

        if (value === "") return "";

        // Boolean
        if (value === "TRUE") return true;
        if (value === "FALSE") return false;

        // Number
        if (!isNaN(parseInt(value)) && value.trim() !== "") {
            return Number(value);
        }

        // ISO date (simple detection)
        if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
            return new Date(value);
        }

        return value;
    }
}