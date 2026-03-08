// wsui/src/core/Logger.js

import { Singleton } from "./Singleton.js";
import { CallSite } from "./CallSite.js";

/**
 * @typedef {"error"|"warn"|"info"|"debug"|"trace"} LogLevel
 */

export class Logger extends Singleton {

    /**
     * @typedef {Object} LogOptions
     * @property {any} [data]
     */
    constructor() {
        super();

        /** @type {LogLevel[]} */
        this.levelOrder = ["error", "warn", "info", "debug", "trace"];

        /** @type {LogLevel} */
        this.globalLevel = "trace";

        /** @type {boolean} */
        this.productionMode = false;

        this.logFormat =
            "[WSUI][%timestamp][%class.%method][%file] %message";

        this.internalFramePattern = /\/wsui\/src\//;
    }

    /**
     * @param {LogLevel} level
     */
    setLevel(level) {
        if (!this.levelOrder.includes(level)) {
            throw new Error(`[Logger] Invalid level: ${level}`);
        }
        this.globalLevel = level;
    }

    /**
     * @param {string} format
     */
    setLogFormat(format) {
        this.logFormat = format;
    }

    /**
     * @param {boolean} [enabled]
     */
    setProductionMode(enabled = true) {
        this.productionMode = !!enabled;
    }

    /**
     * @param {LogLevel} level
     * @returns {boolean}
     */
    shouldLog(level) {
        if (this.productionMode) return false;

        const incoming = this.levelOrder.indexOf(level);
        const current = this.levelOrder.indexOf(this.globalLevel);
        return incoming <= current;
    }

    /**
     * @returns {string}
     */
    timestamp() {
        const d = new Date();

        /** @param {number} x */
        const pad = (x) => x.toString().padStart(2, "0");

        const ms = d.getMilliseconds().toString().padStart(3, "0");

        return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} `
            + `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}.${ms}`;
    }

    // -----------------------------------------
    // Core logging
    // -----------------------------------------

    /**
     * @param {LogLevel} level
     * @param {string} message
     * @param {Error|any} [options]
     */
    log(level, message, options = {}) {
        if (!this.shouldLog(level)) return;

        const error = options instanceof Error ? options : undefined;
        const parameters = options instanceof Error ? undefined : options;

        /** @type {CallSite|null} */
        let callSite = CallSite.captureCallSite(error);

        if (!callSite) {
            callSite = CallSite.captureCallSite(new Error());
        }

        // CallSite is guaranteed here
        /** @type {CallSite | null} */
        const resolvedCallSite = callSite;

        const timestamp = this.timestamp();

        const formatted = this.logFormat
            .replace("%timestamp", timestamp)
            .replace(
                "%file",
                resolvedCallSite?.fileName + ":" + resolvedCallSite?.lineNumber
            )
            .replace("%class", resolvedCallSite?.className ?? "")
            .replace("%method", resolvedCallSite?.methodName ?? "")
            .replace("%message", message);

        /** @type {any} */
        const consoleAny = console;

        if (error) {
            consoleAny[level](formatted, error);
        } else if (parameters) {
            consoleAny[level](formatted, parameters);
        } else {
            consoleAny[level](formatted);
        }
    }

    // -----------------------------------------
    // Public API
    // -----------------------------------------

    /** @param {string} message @param {any} [options]
     * @param options
     */
    error(message, options) { this.log("error", message, options); }

    /** @param {string} message @param {any} [options]
     * @param options
     */
    warn(message, options) { this.log("warn", message, options); }

    /** @param {string} message @param {any} [options]
     * @param options
     */
    info(message, options) { this.log("info", message, options); }

    /** @param {string} message @param {any} [options]
     * @param options
     */
    debug(message, options) { this.log("debug", message, options); }

    /** @param {string} message @param {any} [options]
     * @param options
     */
    trace(message, options) { this.log("trace", message, options); }
}
