// wsui/src/core/Connector.js

import { Checkpoint } from "./Checkpoint.js";
import { BindContext } from "./BindContext.js";
import { ConnectorContext } from "./ConnectorContext.js";

/**
 *
 */
export class Connector {

    /** @type {BindContext} */
    bindContext

    /**
     * @param {BindContext} bindContext
     */
    constructor(bindContext) {
        Checkpoint.invariant(
            bindContext instanceof BindContext,
            "Connector requires a BindContext"
        );

        this.bindContext = bindContext;
    }

    // ------------------------------------------------------------------
    // STANDARD API
    // ------------------------------------------------------------------

    /**
     * @param {ConnectorContext} connectionContext
     */
    read(connectionContext ) {
        throw new Error("not implemented");
    }

    /**
     * Write using a single execution context object.
     * Value semantics are connector-specific.
     * @param {ConnectorContext} connectionContext
     */
    write(connectionContext ) {
        throw new Error("not implemented");
    }

    /**
     *
     * @param {function} callback
     * @returns {(function())|*}
     */
    subscribe(callback = () => {}) {
        return callback;
    }
}
