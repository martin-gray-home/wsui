// wsui/src/core/Connection.js

import { BindContext } from "./BindContext.js";
import { Checkpoint } from "./Checkpoint.js";
import { Connector } from "./Connector.js";
import { ConnectorContext } from "./ConnectorContext.js";
import { InvocationContext } from "./InvocationContext.js";

export class Connection {

    /** @type {Connector} */
    fromConnector

    /** @type {Connector} */
    intoConnector

    /** @type {any} */
    mapping

    /**
     * @typedef {object} ConnectionOptions
     * @property {Connector} fromConnector
     * @property {Connector} intoConnector
     * @property {any} [mapping]
     *
     * @param {ConnectionOptions} options
     */
    constructor(options) {
        const { fromConnector, intoConnector, mapping } = options;

        Checkpoint.invariant(!!fromConnector, "Connection requires fromConnector");
        Checkpoint.invariant(!!intoConnector, "Connection requires intoConnector");

        this.fromConnector = fromConnector;
        this.intoConnector = intoConnector;
        this.mapping = mapping;
    }

    /**
     * Transfer from source to sink.
     *
     * @param {InvocationContext} invocationContext - Dynamic invocation data (event/trigger/value/etc).
     * @param {BindContext} bindContext - Structural scope (row key/value/element).
     */
    transfer(invocationContext, bindContext) {

        Checkpoint.invariant(!!bindContext, "Connection requires bindContext");

        // Prefer connector-specific contexts (these may include elementPropertyPath)
        const fromBindContext = this.fromConnector?.bindContext ?? bindContext;
        const intoBindContext = this.intoConnector?.bindContext ?? bindContext;

        // ------------------------------------------------------------------
        // Read context (source connector scope)
        // ------------------------------------------------------------------

        const readContext =
            new ConnectorContext(
                fromBindContext,
                invocationContext
            );

        // ------------------------------------------------------------------
        // Read value (unless caller already provided one)
        // ------------------------------------------------------------------

        const value =
            invocationContext.value !== undefined
                ? invocationContext.value
                : this.fromConnector.read(readContext);

        // ------------------------------------------------------------------
        // Apply mapping (mapping sees full read context)
        // ------------------------------------------------------------------

        const mappedValue =
            this.mapping
                ? this.mapping(value, readContext)
                : value;

        // ------------------------------------------------------------------
        // Create derived invocation context (immutable)
        // ------------------------------------------------------------------

        const nextInvocationContext =
            new InvocationContext({
                ...invocationContext,
                value: mappedValue
            });

        // ------------------------------------------------------------------
        // Write context (sink connector scope)
        // ------------------------------------------------------------------

        const writeContext =
            new ConnectorContext(
                intoBindContext,
                nextInvocationContext
            );

        // ------------------------------------------------------------------
        // Write mapped value
        // ------------------------------------------------------------------

        try {
            this.intoConnector.write(writeContext);
        }
        catch (error) {
            Checkpoint.absorb("Write error:", error)
        }

    }
}
