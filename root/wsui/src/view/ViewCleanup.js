// wsui/src/view/ViewCleanup.js

import { Checkpoint } from "../core/Checkpoint.js";

/**
 * @typedef {object} CleanupEntry
 * @property {function|{ dispose: Function }} disposable
 * @property {object} diagnostic
 */

/**
 * ViewCleanup
 *
 * Deterministic cleanup runner for views and binders.
 *
 * Guarantees:
 * - Cleanup functions are run in registration order
 * - Cleanup never throws
 * - Diagnostics are preserved where possible
 */
export class ViewCleanup {

    /**
     * @typedef {object} ViewCleanupOptions
     * @property {string} viewName
     * @property {string} binderName
     *
     * @param {ViewCleanupOptions} options
     */
    constructor(options) {
        const { viewName, binderName } = options;

        /** @type {string} */
        this.viewName = viewName;

        /** @type {string} */
        this.binderName = binderName;

        /** @type {CleanupEntry[]} */
        this.entries = [];
    }

    /**
     * Register a disposable cleanup function.
     *
     * Disposable may be either:
     * - a function
     * - an object with dispose()
     *
     * @param {Function|{ dispose: Function }} disposable
     * @param {Object} [diagnostic]
     */
    register(disposable, diagnostic = {}) {
        this.entries.push({ disposable, diagnostic });
    }

    /**
     * Run all registered cleanup entries.
     *
     * @param {string} [reason]
     */
    run(reason = "cleanup") {
        Checkpoint.lifecycle( `Cleanup run for view:${this.viewName} reason:${reason}`, this.entries  );
        for (const entry of this.entries) {
            const { disposable, diagnostic } = entry;

            try {
                if (typeof disposable === "function") {
                    disposable();
                }
                else if (
                    disposable &&
                    typeof disposable.dispose === "function"
                ) {
                    disposable.dispose();
                }
            }
            catch (error) {
                // Cleanup must never throw
                Checkpoint.absorb(
                    `[Cleanup:${this.viewName}:${this.binderName}:${reason}]`,
                    {
                        diagnostic,
                        error
                    }
                );
            }
        }

        // Ensure cleanup only runs once
        this.entries.length = 0;
    }
}
