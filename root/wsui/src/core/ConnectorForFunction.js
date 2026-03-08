// wsui/src/core/ConnectorForFunction.js

import { Connector } from "./Connector.js";
import { Checkpoint } from "./Checkpoint.js";
import { BindContext } from "./BindContext.js";
import { ConnectorContext } from "./ConnectorContext.js";

/**
 * ConnectorForFunction
 *
 * Treats a function as a computed endpoint.
 *
 * Contract:
 * - write(context): sink → callable(value, context)
 * - read(context):  source → callable(undefined, context) unless caller provides value
 *
 * The callable always receives the merged execution context produced by Connection.
 */
export class ConnectorForFunction extends Connector {

    /**
     *
     * @param {function} callable
     * @param {BindContext} bindContext
     */
    constructor(callable, bindContext) {
        Checkpoint.invariant(
            typeof callable === "function",
            "ConnectorForFunction requires a function"
        );

        Checkpoint.invariant(
            bindContext instanceof BindContext,
            "ConnectorForFunction requires a BindContext"
        );

        super(bindContext);

        this.callable = callable;
    }

    // ------------------------------------------------------------------
    // SINK
    // ------------------------------------------------------------------

    /**
     * @param {ConnectorContext} connectorContext
     */
    write(connectorContext) {
        // Sink semantics: callable consumes (value, fullContext)
        this.callable(connectorContext.value, connectorContext);
    }

    // ------------------------------------------------------------------
    // SOURCE
    // ------------------------------------------------------------------

    /**
     * @param {ConnectorContext} connectorContext
     */
    read(connectorContext) {
        // Source semantics: callable computes from context
        return this.callable(undefined, connectorContext);
    }

    /**
     * @returns {(function())}
     */
    subscribe() {
        return () => {};
    }
}
