// wsui/src/core/Checkpoint.js
import { Logger } from "./Logger.js";

/**
 * Wrapper for executing actions.
 * Provides trace and error logging and error handling
 */
export class Checkpoint {

    //------------------------------------------------------------------
    // Assertions
    //------------------------------------------------------------------

    /**
     * @param {boolean} condition
     * @param {string} message
     */
    static invariant(condition, message) {
        if (!condition) {
            this.throw(message);
        }
    }

    /**
     * @param {boolean} condition
     * @param {string} message
     *
     */
    static expectation(condition, message = `Failed expectation check ${condition}`) {
        if (!condition) {
            const error = new Error(message);
            this.absorb(message, error);
        }
    }

    //------------------------------------------------------------------
    // Lifecycle helpers
    //------------------------------------------------------------------

    /**
     * @param {string} message
     * @param {any} options
     */
    static lifecycle(message, options = {}) {
        Logger.singleton().info(message, options);
    }

    /**
     * @param {string} message
     * @param {any | Error} error
     */
    static absorb(message, error) {
        Logger.singleton().warn(`${message}: Absorbing exception:  ${error?.message}`, error);
    }

    /**
     * @param {string} message
     * @param {any | Error} error
     */
    static rethrow(message, error) {
        Logger.singleton().error(`${message}: Rethrowing exception: ${error?.message}`, error);
        throw error;
    }

    /**
     * @param {string} message
     */
    static throw(message) {
        const error = new Error(message);
        Logger.singleton().error(`Exception: ${error.message}`, error);
        throw error;
    }
}


