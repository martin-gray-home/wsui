// wsui/src/core/ConnectorForBindable.js

import { Bindable } from "./Bindable.js";
import { Connector } from "./Connector.js";
import { Checkpoint } from "./Checkpoint.js";
import { BindContext } from "./BindContext.js";
import { BindableNotification } from "./BindableNotification.js";
import { ConnectorContext } from "./ConnectorContext.js";

/**
 * ConnectorForBindable
 *
 * Connects to a Bindable as a source and/or sink.
 *
 * IMPORTANT CONTRACT:
 * - read/write operate using the provided execution context
 * - subscribe emits notifications only
 * - structural scope (row key/value/etc) is owned by Connection/binders
 * @inheritDoc
 */
export class ConnectorForBindable extends Connector {

    /**
     *
     * @param {Bindable<any>} bindable
     * @param {BindContext} bindContext
     */
    constructor(bindable, bindContext) {
        Checkpoint.invariant(
            !!bindable,
            "ConnectorForBindable requires a bindable"
        );

        Checkpoint.invariant(
            bindContext instanceof BindContext,
            "ConnectorForBindable requires a BindContext"
        );

        super(bindContext);

        this.bindable = bindable;
    }

    // ------------------------------------------------------------------
    // EXECUTION
    // ------------------------------------------------------------------

    /**
     *
     * @param {ConnectorContext} connectorContext
     * @returns {*}
     */
    read(connectorContext) {

        // If triggered by a BindableNotification, the value is already current
        if (connectorContext.trigger instanceof BindableNotification) {
            return this.bindable.value;
        }

        return this.bindable.get();
    }

    /**
     * @param {ConnectorContext} connectorContext
     */
    write(connectorContext) {
        Checkpoint.invariant(
            connectorContext.value !== undefined,
            "Bindable write requires a value"
        );

        this.bindable.set(connectorContext.value);
    }

    // ------------------------------------------------------------------
    // SUBSCRIBE
    // ------------------------------------------------------------------

    /**
     * Subscribe to Bindable notifications.
     *
     * Callback signature: callback(notification)
     *
     * Note: we intentionally do NOT pass bindContext here.
     * Structural scope is supplied by the binder/connection.
     *
     * @param {function} callback
     */
    subscribe(callback) {
        return this.bindable.subscribe((notification) => {
            callback(notification);
        });
    }
}
